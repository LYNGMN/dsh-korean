import { isAbsolute } from 'node:path'
import { documentLink } from '../../shared/document-path.js'
import { readDocument } from './document.js'
import { DshError } from './errors.js'
// Gateway operations expressed as DSH calls. Outside server/dsh/ nobody sees
// DSH endpoint names, argument wrappers or event names.
import { randomUUID } from 'node:crypto'
import { commandsOf, modelChoiceOf, normalizeEvent, parseSubagentRef, planItemOf, StreamAssembler, subagentsOf, summarizeSession, workStateOf } from './normalize.js'

const HISTORY_PAGE_MESSAGES = 20
const WORK_HISTORY_MESSAGES = 30

function sessionAddress(sessionId) {
  const sub = parseSubagentRef(sessionId)
  if (sub) return { kind: 'subagent', parentSessionId: sub.parentId, childSessionId: sub.childId, mode: sub.mode }
  return { kind: 'session', sessionId }
}

function itemsOf(records) {
  return (records ?? []).map((r) => r?.event).filter(Boolean).map(normalizeEvent).filter(Boolean)
}

function seqRange(records, through) {
  const seqs = (records ?? []).map((r) => r?.event?.seq).filter((n) => typeof n === 'number')
  if (seqs.length === 0) return null
  return { from: Math.min(...seqs), through: Math.max(through ?? -1, ...seqs) }
}

const workspaceView = (w) => ({ id: w.workspaceId, title: w.title, path: w.path, sessionIds: w.sessionIds ?? [] })

function workspaceSnapshot(frame, snapshot) {
  if (frame?.type === 'baseline' || frame?.type === 'replace') {
    return { items: (frame.value.items ?? []).map(workspaceView) }
  }
  if (!snapshot) return null
  const { items } = snapshot
  switch (frame?.type) {
    case 'upsert': {
      const added = workspaceView(frame.workspace)
      return { ...snapshot, items: items.some((w) => w.id === added.id) ? items.map((w) => w.id === added.id ? added : w) : [...items, added] }
    }
    case 'remove':
      return { ...snapshot, items: items.filter((w) => w.id !== frame.workspaceId) }
    case 'order': {
      const order = new Map(frame.workspaceIds.map((id, index) => [id, index]))
      const at = (w) => order.get(w.id) ?? Infinity
      return { ...snapshot, items: [...items].sort((a, b) => at(a) - at(b)) }
    }
    default:
      return snapshot
  }
}

const optionLabels = (q) => (q.options ?? []).map((o) => (typeof o === 'string' ? o : o?.label)).filter(Boolean)

/** Per-language strings of a DSH display text, or undefined when it is not one. */
function textsByLang(value) {
  if (!value || typeof value !== 'object') return undefined
  const entries = Object.entries(value).filter(([, text]) => typeof text === 'string' && text)
  return entries.length > 0 ? Object.fromEntries(entries) : undefined
}

/**
 * DSH asks for a plan review as a question with two options whose labels are also the
 * answer values (`intent.kind: 'plan-review'`); the plan itself is the question's detail.
 */
function reviewOf(q) {
  if (q.intent?.kind !== 'plan-review' || typeof q.intent.approve !== 'string') return {}
  const revise = optionLabels(q).find((label) => label !== q.intent.approve)
  return revise ? { review: { approve: q.intent.approve, revise } } : {}
}

/** Approval or question waterfall -> Pending (server/protocol.js), or null for others. */
export function pendingFromWaterfall(frame, now = Date.now()) {
  const base = { id: frame.eventId, sessionId: frame.agentId, at: now }
  if (frame.event === 'approval/request') {
    const r = frame.request ?? {}
    const reason = r.displayReason?.ko ?? r.displayReason?.en ?? r.reason
    const reasons = textsByLang(r.displayReason)
    return { ...base, kind: 'approval', tool: r.toolName, reason: typeof reason === 'string' ? reason : undefined, ...(reasons ? { reasons } : {}), callId: r.callId }
  }
  if (frame.event === 'user-questions/request') {
    const questions = (frame.request?.questions ?? []).map((q) => ({
      id: q.id,
      question: q.question,
      header: q.header,
      detail: q.detail,
      options: optionLabels(q),
      multiSelect: q.multiSelect === true,
      ...reviewOf(q),
    }))
    return { ...base, kind: 'question', questions }
  }
  return null
}

function normalizeActivity(snapshot) {
  return {
    cursor: snapshot.cursor,
    running: snapshot.running === true,
    queue: (snapshot.queue ?? []).filter((item) => item.placement === 'queued' || item.placement === 'steering')
      .map((item) => ({
        id: item.id, requestId: item.rpcId, placement: item.placement,
        text: item.content.filter((part) => part.type === 'text' && typeof part.text === 'string').map((part) => part.text).join(''),
        attachments: item.content.filter((part) => part.type === 'image' || part.type === 'file').length,
      })),
  }
}

export class DshApi {
  /** @param {import('./client.js').DshClient} client */
  constructor(client) {
    this.client = client
  }

  /** 'connected' | 'connecting' | 'down' */
  get state() {
    return this.client.state
  }

  /**
   * Host notifications in gateway terms. `reconnected` means a new connection
   * generation: the Host re-sends every unanswered approval, so drop the old list.
   * @returns {() => void} unsubscribe
   */
  subscribe({ state, reconnected, pending, settled, sessionsChanged }) {
    const handlers = {
      state: (value, detail) => state?.(value, detail),
      generation: () => reconnected?.(),
      waterfall: (frame) => {
        const item = pendingFromWaterfall(frame)
        if (item) pending?.(item)
      },
      cancel: (eventId) => settled?.(eventId),
      emit: (event) => {
        if (typeof event === 'string' && event.startsWith('api-session/')) sessionsChanged?.()
      },
    }
    for (const [name, fn] of Object.entries(handlers)) this.client.on(name, fn)
    return () => {
      for (const [name, fn] of Object.entries(handlers)) this.client.off(name, fn)
    }
  }

  /** Conversations a session started for its subagents, oldest first. */
  async subagents(sessionId) {
    if (parseSubagentRef(sessionId)) return []
    const [projections, rows] = await Promise.all([
      // Older Hosts may not answer this; the list rows alone still name the children.
      this.client.rpc('session/projections', { request: { sessionId } }).catch(() => null),
      this.#listRows(),
    ])
    return subagentsOf(sessionId, projections, rows)
  }

  /**
   * Working folder and todo list of a session, for the work-stage strip. A subagent
   * conversation reads its parent's folder and todos.
   * Also the shell commands of its recent history, so a folder holding many repositories can follow
   * the one the session worked in.
   * @returns {Promise<{sessionId: string, cwd: string|null, todos: Array<{content: string, status: string}>|null, commands: Array<{command: string, cwd: string|null}>}>}
   */
  async workState(sessionId) {
    const own = parseSubagentRef(sessionId)?.parentId ?? sessionId
    const [projections, page] = await Promise.all([
      this.client.rpc('session/projections', { request: { sessionId: own } }).catch(() => null),
      this.client.rpc('session/events', { request: { address: sessionAddress(own), maxMessages: WORK_HISTORY_MESSAGES } }).catch(() => null),
    ])
    return { sessionId: own, ...workStateOf(projections), commands: commandsOf(page?.records) }
  }

  async listSessions() {
    return (await this.#listRows()).map(summarizeSession).filter((r) => !r.parentId)
  }

  async #listRows() {
    const rows = []
    let cursor
    for (let page = 0; page < 10; page += 1) {
      const result = await this.client.rpc('session/list', { _request: cursor ? { cursor } : {} })
      rows.push(...(result.items ?? []))
      cursor = result.nextCursor ?? result.cursor
      if (!cursor || (result.items ?? []).length === 0) break
    }
    return rows
  }

  async workspaces() {
    const stream = this.client.open('workspace/follow', {})
    try {
      const first = await stream.next()
      return workspaceSnapshot(first.value, null)?.items ?? []
    } finally {
      stream.cancel()
    }
  }

  followWorkspaces(onChange) {
    const stream = this.client.open('workspace/follow', {})
    const done = (async () => {
      let snapshot = null
      for await (const frame of stream) {
        const next = workspaceSnapshot(frame, snapshot)
        if (next && next !== snapshot) onChange(next)
        snapshot = next
      }
    })()
    return { done, stop: () => stream.cancel() }
  }

  /** Read the latest plan and checklist even when both predate the visible history. */
  async latestPlan(sessionId) {
    const address = sessionAddress(sessionId)
    let plan = null
    let checklist = null
    let beforeSeq
    let throughSeq
    while (!plan || !checklist) {
      const page = await this.client.rpc('session/events', { request: { address, maxMessages: 100, beforeSeq, throughSeq } })
      const records = page.records ?? []
      for (let i = records.length - 1; i >= 0; i -= 1) {
        if (!records[i]?.event) continue
        const item = planItemOf(records[i].event)
        if (item?.kind === 'plan') plan ??= item
        if (item?.kind === 'checklist') checklist ??= item
        if (plan && checklist) break
      }
      const range = seqRange(records)
      if (!page.hasMore || !range || range.from <= 0 || range.from === beforeSeq) break
      beforeSeq = range.from
      throughSeq ??= page.cursor
    }
    return { plan, checklist }
  }

  async models(sessionId) {
    const [catalog, projections] = await Promise.all([
      this.client.rpc('session/modelCatalog', {}),
      this.client.rpc('session/projections', { request: { sessionId } }),
    ])
    // Publish only ids and display names, never provider failures or configuration.
    const groups = (catalog.groups ?? []).map(({ id, name, models }) => ({
      id, name, models: models.map(({ id, name }) => ({ id, name })),
    }))
    return { groups, current: modelChoiceOf(projections.values?.modelSelection?.next ?? catalog.default) }
  }

  async selectModel(sessionId, provider, model) {
    const result = await this.client.rpc('session/selectModel', { request: { sessionId, provider, model } })
    return { current: modelChoiceOf(result.selected) }
  }

  /** Older items strictly before `beforeSeq` (or the newest page when omitted). */
  async history(sessionId, { beforeSeq, maxMessages = HISTORY_PAGE_MESSAGES } = {}) {
    const request = { address: sessionAddress(sessionId), maxMessages }
    if (typeof beforeSeq === 'number') request.beforeSeq = beforeSeq
    const page = await this.client.rpc('session/events', { request })
    return { items: itemsOf(page.records), range: seqRange(page.records), hasMore: page.hasMore === true, cursor: page.cursor }
  }

  /**
   * Follow one session. Handlers receive gateway shapes only.
   * @param {string} sessionId
   * @param {object} on
   * @param {(s: {items, range, hasMore}) => void} on.snapshot
   * @param {(item: object, seq: number) => void} on.item - item may be null for silent events (seq still advances)
   * @param {(u: {attemptId, text, reasoning, tool}) => void} on.stream
   * @param {(e: {attemptId, committedSeq}) => void} on.streamEnd
   * @returns {{ done: Promise<void>, stop: () => void }}
   */
  follow(sessionId, on) {
    const stream = this.client.open('session/follow', { request: { address: sessionAddress(sessionId), maxMessages: HISTORY_PAGE_MESSAGES, assistantStream: true } })
    const assembler = new StreamAssembler()
    const done = (async () => {
      for await (const frame of stream) {
        if (frame?.type === 'snapshot') {
          const range = seqRange(frame.records, frame.cursor) ?? { from: (frame.cursor ?? -1) + 1, through: frame.cursor ?? -1 }
          if (frame.hasMore !== true) range.from = 0
          const initial = assembler.seed(frame.assistantStream?.activeAttempt)
          if (initial) on.stream(initial)
          on.snapshot({ items: itemsOf(frame.records), range, hasMore: frame.hasMore === true })
        } else if (frame?.type === 'event' && frame.event) {
          on.item(normalizeEvent(frame.event), frame.event.seq)
        } else if (frame?.type === 'assistant-stream') {
          const out = assembler.push(frame.frame)
          if (out?.type === 'update') on.stream(out)
          else if (out?.type === 'end') on.streamEnd(out)
        }
      }
    })()
    return { done, stop: () => stream.cancel() }
  }

  async document(sessionId, cwd, href, addressId = sessionId) {
    const target = documentLink(href, addressId)
    let workingDirectory = null
    if (target && !isAbsolute(target) && !href.startsWith('dsh-resource:')) {
      const projections = await this.client.rpc('session/projections', { request: { sessionId } })
      workingDirectory = workStateOf(projections).cwd
    }
    return readDocument(this.client, sessionId, cwd, target, workingDirectory)
  }

  async activity(sessionId) {
    return normalizeActivity(await this.client.rpc('session/state', { request: { sessionId } }, { signal: AbortSignal.timeout(1500) }))
  }

  observeActivity(sessionId, publish) {
    if (parseSubagentRef(sessionId)) return null
    const stream = this.client.open('session/observeState', { request: { sessionId } })
    const done = (async () => {
      for await (const snapshot of stream) publish(normalizeActivity(snapshot))
    })()
    return { done, stop: () => stream.cancel() }
  }

  /**
   * Edit, remove or steer one still-pending queue item (what Desktop's queue dock does).
   * @param {{ kind: 'edit', text: string } | { kind: 'remove' } | { kind: 'steer' }} action
   */
  async updateQueue(sessionId, itemId, action) {
    const wire = action.kind === 'edit' ? { kind: 'edit', content: [{ type: 'text', text: action.text }] } : { kind: action.kind }
    const result = await this.client.rpc('session/updateQueue', { request: { sessionId, itemId, action: wire } })
    // A business refusal may come back as a value instead of a thrown error; both reach the hub as an error with a code.
    if (typeof result?.error?.code === 'string') throw new DshError(result.error.code, result.error.message ?? 'queue update refused')
    return result
  }

  prompt(sessionId, text, { mode = 'queue', requestId = randomUUID(), timeZone } = {}) {
    const request = { requestId, sessionId, mode, content: [{ type: 'text', text }] }
    if (typeof timeZone === 'string' && timeZone) request.clientTimeZone = timeZone
    return this.client.rpc('session/prompt', { request })
  }

  cancel(sessionId) {
    return this.client.rpc('session/cancel', { request: { sessionId } })
  }

  createSession({ workspaceId, cwd }) {
    return this.client.rpc('session/create', { request: workspaceId ? { workspaceId } : { cwd } }).then((r) => r.sessionId)
  }

  forkSession(sessionId, atSeq) {
    return this.client.rpc('session/fork', { request: { sessionId, atSeq } }).then((r) => r.sessionId)
  }

  /** @param {'allow' | 'reject'} decision */
  answerApproval(pendingId, decision) {
    return this.client.answer(pendingId, decision === 'allow' ? 'allowed-once' : 'rejected')
  }

  /** Slash commands this session accepts -> Command[] (server/protocol.js). */
  async commands(sessionId) {
    const list = await this.client.rpc('commands/list', { agentId: sessionId })
    return (Array.isArray(list) ? list : [])
      .filter((c) => typeof c?.name === 'string' && c.name)
      .map((c) => ({
        name: c.name,
        description: typeof c.description === 'string' ? c.description : '',
        ...(typeof c.input?.hint === 'string' ? { hint: c.input.hint } : {}),
      }))
  }

  /**
   * Runs one complete command line ("/plan fix the login") without sending it to the model.
   * `ran: false` means DSH knows no such command; the caller may send the line as a message.
   * @returns {Promise<{ran: boolean, ok?: boolean, text?: string}>}
   */
  async runCommand(sessionId, line) {
    const execution = await this.client.rpc('commands/execute', { agentId: sessionId, line, submittedAttachments: [] })
    if (!execution?.result) return { ran: false }
    const { kind, text } = execution.result
    return { ran: true, ok: kind !== 'error', ...(typeof text === 'string' && text ? { text } : {}) }
  }

  /** @param {Array<{id: string, selected: string[], custom?: string}>} answers */
  answerQuestion(pendingId, answers) {
    return this.client.answer(pendingId, { answers })
  }
}
