// Everything phones share: Host connection status, the session list, the
// unanswered approvals and questions, one SessionFeed per watched session, and
// the moments worth a push notification. Speaks only gateway shapes.
import { EventEmitter } from 'node:events'
import { SessionFeed } from './feed.js'
import { createGitReader } from './git-read.js'

const SESSION_REFRESH_MS = 300
const WORKSPACE_RETRY_MS = 5_000
const MAX_IDLE_FEEDS = 30
const MAX_WATCHES_PER_CONN = 4
const NOTIFIED_MEMORY = 200

// Subagent conversations are read through the gateway but never written to.
const isSubagent = (sessionId) => typeof sessionId === 'string' && sessionId.startsWith('sub~')

export class HubError extends Error {
  constructor(code, message, status = 400) {
    super(message)
    this.code = code
    this.status = status
  }
}

export class Hub extends EventEmitter {
  /**
   * @param {object} options
   * @param {import('../dsh/api.js').DshApi} options.api
   * @param {number} [options.cacheBytes]
   * @param {number} [options.idleFollowMs]
   * @param {{info?: Function, warn?: Function}} [options.logger]
   * @param {{read: (cwd: string|null) => Promise<object>}} [options.gitReader]
   */
  constructor({ api, cacheBytes, idleFollowMs, logger = console, gitReader = createGitReader() }) {
    super()
    this.api = api
    this.gitReader = gitReader
    this.cacheBytes = cacheBytes
    this.idleFollowMs = idleFollowMs
    this.logger = logger
    this.conns = new Set()
    this.feeds = new Map()
    this.pending = new Map()
    this.rows = null
    this.workspaceCatalog = null
    this.workspaceFollow = null
    this.workspaceRetry = null
    this.refreshAgain = false
    this.notified = []
    this.refreshTimer = null
    this.refreshing = null
    this.unsubscribe = null
  }

  get upstream() {
    return this.api.state
  }

  start() {
    this.unsubscribe = this.api.subscribe({
      state: (state, detail) => this.#broadcast({ type: 'status', upstream: state, detail: detail ?? null }),
      reconnected: () => {
        this.pending.clear()
        this.#broadcastPending()
        this.#scheduleRefresh(0)
        this.#followWorkspaces()
        for (const feed of this.feeds.values()) feed.restart()
      },
      pending: (item) => {
        this.pending.set(item.id, item)
        this.#broadcastPending()
        this.#notifyPending(item)
      },
      settled: (id) => {
        if (this.pending.delete(id)) this.#broadcastPending()
      },
      sessionsChanged: () => this.#scheduleRefresh(SESSION_REFRESH_MS),
    })
  }

  stop() {
    this.unsubscribe?.()
    clearTimeout(this.refreshTimer)
    clearTimeout(this.workspaceRetry)
    const follow = this.workspaceFollow
    this.workspaceFollow = null
    follow?.stop()
    this.refreshAgain = false
    for (const feed of this.feeds.values()) feed.stop()
    this.feeds.clear()
  }

  /**
   * A phone connected. `conn.send(frame)` delivers one live frame.
   * @returns {{watch(sessionId: string, since: number|null): Promise<void>, unwatch(sessionId: string): void, close(): void}}
   */
  connect(conn) {
    this.conns.add(conn)
    const watched = new Set()
    conn.send({ type: 'status', upstream: this.upstream, detail: null })
    if (this.rows) conn.send({ type: 'sessions', rows: this.rows })
    this.#scheduleRefresh(0)
    if (this.workspaceCatalog) conn.send({ type: 'workspaces', ...this.workspaceCatalog })
    conn.send({ type: 'pending', items: this.pendingList() })
    return {
      watch: async (sessionId, since) => {
        if (typeof sessionId !== 'string' || !/^[A-Za-z0-9._:~-]{1,400}$/.test(sessionId)) {
          throw new HubError('watch/bad-session', 'sessionId required')
        }
        if (!this.feeds.has(sessionId) && this.feeds.size >= 200) {
          for (const [id, feed] of this.feeds) {
            if (!feed.watched) this.feeds.delete(id)
            if (this.feeds.size < 200) break
          }
          if (this.feeds.size >= 200) throw new HubError('watch/too-many-feeds', 'too many active session feeds')
        }
        if (!watched.has(sessionId) && watched.size >= MAX_WATCHES_PER_CONN) {
          const oldest = watched.values().next().value
          watched.delete(oldest)
          this.feeds.get(oldest)?.unwatch(conn)
        }
        watched.add(sessionId)
        return this.#feed(sessionId).watch(conn, typeof since === 'number' ? since : null)
      },
      unwatch: (sessionId) => {
        watched.delete(sessionId)
        this.feeds.get(sessionId)?.unwatch(conn)
      },
      close: () => {
        this.conns.delete(conn)
        for (const sessionId of watched) this.feeds.get(sessionId)?.unwatch(conn)
        watched.clear()
      },
    }
  }

  pendingList() {
    return [...this.pending.values()].sort((a, b) => a.at - b.at)
  }

  async sessions() {
    if (!this.rows) await this.#refresh()
    return this.rows ?? []
  }

  subagents(sessionId) {
    return this.api.subagents(sessionId)
  }

  /**
   * Git facts of the session's working folder plus its todo list, for the work-stage strip.
   * Reads only; the folder comes from DSH, never from the phone.
   */
  /** @param {string | null} [pick] 작업 폴더가 저장소 묶음일 때 고른 저장소 이름(리더가 찾은 목록에 있을 때만 씀). */
  async stages(sessionId, pick = null) {
    const state = await this.api.workState(sessionId)
    const cwd = state.cwd ?? (await this.sessions()).find((r) => r.id === state.sessionId)?.cwd ?? null
    return { facts: await this.gitReader.read(cwd, { pick, commands: state.commands ?? [] }), todos: state.todos }
  }

  history(sessionId, beforeSeq) {
    return this.api.history(sessionId, { beforeSeq })
  }

  prompt(sessionId, text, mode, requestId) {
    if (typeof text !== 'string' || text.trim().length === 0) throw new HubError('prompt/empty', '보낼 글이 비어 있습니다')
    if (text.length > 100_000) throw new HubError('prompt/too-long', '글이 너무 깁니다')
    if (isSubagent(sessionId)) throw new HubError('prompt/view-only', '하위 에이전트 대화는 보기만 할 수 있습니다')
    if (requestId !== undefined && (typeof requestId !== 'string' || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(requestId))) {
      throw new HubError('prompt/bad-id', '전송 요청 번호가 올바르지 않습니다')
    }
    return this.api.prompt(sessionId, text, { mode: mode === 'steer' ? 'steer' : 'queue', requestId }).then(async () => {
      const activity = requestId ? await this.api.activity(sessionId).catch(() => null) : null
      return activity ? { ok: true, activity } : { ok: true }
    })
  }

  /**
   * Edit, remove or steer one waiting message. The queue itself comes from the activity frames;
   * this only asks DSH to change an item and answers with the fresh activity.
   * @param {'edit' | 'remove' | 'steer'} action
   */
  async updateQueue(sessionId, itemId, action, text) {
    if (isSubagent(sessionId)) throw new HubError('queue/view-only', '하위 에이전트 대화는 보기만 할 수 있습니다')
    if (typeof itemId !== 'string' || itemId.length === 0 || itemId.length > 200) throw new HubError('queue/bad-item', '대기 중인 메시지를 찾지 못했습니다')
    if (action !== 'edit' && action !== 'remove' && action !== 'steer') throw new HubError('queue/bad-action', '할 수 없는 동작입니다')
    if (action === 'edit') {
      if (typeof text !== 'string' || text.trim().length === 0) throw new HubError('queue/empty', '보낼 글이 비어 있습니다')
      if (text.length > 100_000) throw new HubError('prompt/too-long', '글이 너무 깁니다')
    }
    try {
      await this.api.updateQueue(sessionId, itemId, action === 'edit' ? { kind: 'edit', text } : { kind: action })
    } catch (error) {
      // DSH may already have started the message, or the agent may be stopping.
      if (error?.code === 'session/queue-item-not-found') {
        throw new HubError('queue/gone', '이 메시지는 이미 보내기 시작했거나 사라졌어요', 409)
      }
      if (error?.code === 'session/steer-unavailable') {
        throw new HubError('queue/steer-unavailable', '끼어들기는 에이전트가 실행 중일 때만 쓸 수 있어요', 409)
      }
      throw error
    }
    const activity = await this.api.activity(sessionId).catch(() => null)
    return activity ? { ok: true, activity } : { ok: true }
  }

  async document(sessionId, href) {
    const owner = isSubagent(sessionId) ? sessionId.split('~')[1] : sessionId
    const row = (await this.api.listSessions()).find((item) => item.id === owner)
    if (!row) throw new HubError('document/missing', '해당 대화를 찾을 수 없습니다', 404)
    return this.api.document(owner, row.cwd, href, sessionId)
  }

  /** Commands of a session; a subagent conversation is view-only and has none. */
  commands(sessionId) {
    if (isSubagent(sessionId)) return Promise.resolve([])
    return this.api.commands(sessionId)
  }

  /** Runs a slash command line. Only called from a request a person made. */
  runCommand(sessionId, line) {
    if (typeof line !== 'string' || !/^\/\S/.test(line.trim())) throw new HubError('command/bad-line', '명령어는 /로 시작해야 합니다')
    if (line.length > 100_000) throw new HubError('prompt/too-long', '글이 너무 깁니다')
    if (isSubagent(sessionId)) throw new HubError('command/view-only', '하위 에이전트 대화는 보기만 할 수 있습니다')
    return this.api.runCommand(sessionId, line.trim())
  }

  cancel(sessionId) {
    if (isSubagent(sessionId)) throw new HubError('cancel/view-only', '하위 에이전트는 부모 세션에서 중단해 주세요')
    return this.api.cancel(sessionId)
  }

  async createSession(opts) {
    const id = await this.api.createSession(opts)
    this.#scheduleRefresh(0)
    return id
  }

  async forkSession(sessionId, atSeq) {
    if (isSubagent(sessionId)) throw new HubError('fork/view-only', '하위 에이전트 대화는 보기만 할 수 있습니다')
    const id = await this.api.forkSession(sessionId, atSeq)
    this.#scheduleRefresh(0)
    return id
  }

  workspaces() {
    return this.workspaceCatalog?.items ?? this.api.workspaces()
  }

  latestPlan(sessionId) {
    return this.api.latestPlan(sessionId)
  }

  models(sessionId) {
    if (isSubagent(sessionId)) throw new HubError('model/view-only', '하위 에이전트 대화는 보기만 할 수 있습니다')
    return this.api.models(sessionId)
  }

  selectModel(sessionId, provider, model) {
    if (isSubagent(sessionId)) throw new HubError('model/view-only', '하위 에이전트 대화는 보기만 할 수 있습니다')
    return this.api.selectModel(sessionId, provider, model)
  }

  /**
   * Answer one pending approval or question. Only called from a request a person made.
   * @param {string} id
   * @param {{decision?: 'allow'|'reject', answers?: Array<{id: string, selected: string[], custom?: string}>}} body
   */
  async answer(id, body) {
    const item = this.pending.get(id)
    if (!item) throw new HubError('answer/gone', '이미 답했거나 사라진 요청입니다', 409)
    if (item.kind === 'approval') {
      if (body.decision !== 'allow' && body.decision !== 'reject') throw new HubError('answer/bad-decision', 'decision must be allow or reject')
      await this.api.answerApproval(id, body.decision)
    } else {
      if (!Array.isArray(body.answers)) throw new HubError('answer/bad-answers', 'answers required')
      await this.api.answerQuestion(id, body.answers)
    }
    if (this.pending.delete(id)) this.#broadcastPending()
  }

  #feed(sessionId) {
    let feed = this.feeds.get(sessionId)
    if (!feed) {
      this.#evictIdleFeeds()
      feed = new SessionFeed({ sessionId, api: this.api, cacheBytes: this.cacheBytes, idleMs: this.idleFollowMs, logger: this.logger })
      this.feeds.set(sessionId, feed)
    }
    return feed
  }

  #evictIdleFeeds() {
    if (this.feeds.size < MAX_IDLE_FEEDS) return
    const idle = [...this.feeds.values()].filter((f) => !f.watched).sort((a, b) => a.lastUsed - b.lastUsed)
    for (const feed of idle.slice(0, this.feeds.size - MAX_IDLE_FEEDS + 1)) {
      feed.stop()
      this.feeds.delete(feed.sessionId)
    }
  }

  #broadcast(frame) {
    for (const conn of this.conns) conn.send(frame)
  }

  #broadcastPending() {
    this.#broadcast({ type: 'pending', items: this.pendingList() })
  }

  #followWorkspaces() {
    clearTimeout(this.workspaceRetry)
    this.workspaceFollow?.stop()
    const follow = this.api.followWorkspaces((snapshot) => {
      if (this.workspaceFollow !== follow) return
      this.workspaceCatalog = snapshot
      this.#broadcast({ type: 'workspaces', ...snapshot })
    })
    this.workspaceFollow = follow
    void follow.done.catch((error) => {
      if (this.workspaceFollow === follow) this.logger.warn?.('[dsh-handheld] workspace follow ended (' + (error.code ?? 'unknown') + ')')
    }).finally(() => {
      if (this.workspaceFollow !== follow) return
      this.workspaceFollow = null
      this.workspaceRetry = setTimeout(() => {
        if (this.upstream === 'connected') this.#followWorkspaces()
      }, WORKSPACE_RETRY_MS)
      this.workspaceRetry.unref?.()
    })
  }

  #scheduleRefresh(delay) {
    if (this.refreshTimer) return
    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = null
      if (this.refreshing) this.refreshAgain = true
      else void this.#refresh()
    }, delay)
    this.refreshTimer.unref?.()
  }

  async #refresh() {
    if (this.refreshing) return this.refreshing
    this.refreshing = (async () => {
      try {
        const rows = (await this.api.listSessions()).sort((a, b) => b.updatedAt - a.updatedAt)
        const before = this.rows
        this.rows = rows
        this.#broadcast({ type: 'sessions', rows })
        if (before) this.#notifyTurnEnds(before, rows)
      } catch (error) {
        this.logger.warn?.(`[dsh-handheld] session list refresh failed (${error.code ?? error.message})`)
      } finally {
        this.refreshing = null
        if (this.refreshAgain) {
          this.refreshAgain = false
          this.#scheduleRefresh(0)
        }
      }
    })()
    return this.refreshing
  }

  #title(sessionId) {
    return this.rows?.find((r) => r.id === sessionId)?.title
  }

  #remember(key) {
    if (this.notified.includes(key)) return false
    this.notified.push(key)
    if (this.notified.length > NOTIFIED_MEMORY) this.notified.shift()
    return true
  }

  #notifyPending(item) {
    // The Host re-sends unanswered requests after a reconnect; notify once per request.
    const key = `${item.kind}:${item.sessionId}:${item.callId ?? item.questions?.map((q) => q.id).join(',') ?? item.id}`
    if (!this.#remember(key)) return
    const title = this.#title(item.sessionId)
    if (item.kind === 'approval') {
      this.emit('notify', { kind: 'approval', sessionId: item.sessionId, pendingId: item.id, session: title, tool: item.tool, reason: item.reason, reasons: item.reasons })
    } else {
      const first = item.questions?.[0]
      const review = Boolean(first?.review)
      const plan = review ? /^#{1,6}\s+(.+?)\s*$/m.exec(first.detail ?? '')?.[1] : undefined
      this.emit('notify', { kind: 'question', sessionId: item.sessionId, pendingId: item.id, session: title, question: first?.question, review, plan })
    }
  }

  #notifyTurnEnds(before, after) {
    const wasRunning = new Set(before.filter((r) => r.running).map((r) => r.id))
    for (const row of after) {
      if (!wasRunning.has(row.id) || row.running) continue
      this.emit('notify', { kind: 'turnEnd', sessionId: row.id, session: row.title })
    }
  }
}
