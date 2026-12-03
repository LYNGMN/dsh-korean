import { randomUUID } from 'node:crypto'
import { access, appendFile, mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { createEngine, hasIdentifier, MAX_SURVEY_FILES, repositoryOf, rootKey, textQueryOf, trackedFilesOf } from './engine.js'
import { englishTermsOf } from './glossary.js'
import { captureChanges, compareChanges } from './changes.js'
import { createSeen, fileText, filePathOf, impactText, noticeOf, searchText, searchTermsOf } from './intercept.js'
import { buildMentalModel, createMemoryStore } from './memory.js'
import { createCodeMapTools } from './tools.js'

export const name = 'dsh-code-map'
export const inject = ['connection', 'sessionQuery', 'workingDirectory']

const ROUTE = '/api/dsh-code-map'
const TOKEN = 'x-dsh-code-map'
const SOURCE = 'dsh-code-map'
const SESSION = /^[\w.:-]{1,200}$/
const CONTEXT_LIMIT_MS = 950
const MAX_SESSIONS = 128
// A turn that changed nothing skips re-indexing while the map is this fresh.
const IDLE_REFRESH_MS = 10 * 60_000
// The file list read to decide auto-enable is reused by the refresh that follows within this long.
const FRESH_LIST_MS = 2000
// Notes added to tool results must never slow the agent for long; past this they are dropped.
// Measured on a real repository: name search ~17ms, file status ~13ms, callers of an edited file ~160ms.
const SEARCH_NOTE_MS = 300
const EDIT_NOTE_MS = 600
const METRICS_LIMIT = 1024 * 1024
// A request is about the project when it names a part of it (CODE) and asks for work, describes a symptom
// or asks a question about it (TASK). Everyday wording counts too: "로그인 버튼 눌러도 반응이 없어".
const CODE = new RegExp([
  '코드|함수|메서드|저장소|컴포넌트|테스트|인덱스|라우트|플러그인|호출|파일|화면|페이지|버튼|토큰|설정|서버|빌드|배포|스크립트|모듈|기능|데이터|오류|버그',
  '앱|사이트|로그인|로그아웃|회원가입|메뉴|입력창|링크|탭|목록|이미지|글자|글씨|색깔|색상|디자인|레이아웃|아이콘|알림|팝업|결제|저장|메일',
  String.raw`[a-z][A-Z]|[a-z][a-z0-9_-]*\.(?:[cm]?js|tsx?|py|go|rs|yml|yaml|json|css)\b`,
  String.raw`\b(?:code|bug|function|test|caller|plugin|module|route|repo|component|method|refactor|README|readme)\b`,
].join('|'), 'u')
const TASK = new RegExp([
  '고치|고쳐|수정|변경|추가|개선|만들|구현|확인|어디|찾[아기]|분석|점검|리팩|오류|버그|조사',
  '고도화|보완|보강|강화|향상|최적화|업그레이드|반영|적용|해결|마무리|완성',
  String.raw`바꿔|바꾸|넣어|없애|지워|삭제|옮겨|옮기|줄여|늘려|키워|맞춰|정리|다듬|손봐|손보|해\s?(?:줘|주|줄)`,
  String.raw`안\s?(?:돼|되|됨|됩|나와|나오|떠|뜨|보여|보이|먹|움직|열려|열리|눌려|눌리|바뀌|넘어가|와|오)|반응이?\s?없`,
  '멈춰|멈추|멈춤|먹통|깨져|깨지|깨짐|튕겨|튕기|꺼져|꺼지|죽어|느려|느리|이상해|이상하|이상한|틀려|틀리|틀린|잘못|에러|실패|사라져|사라지|작동|동작|나와|나오|떠요|뜨는|작아|작게|크게|커요|길어|짧아|좁아|넓어|어두워|밝아|겹쳐|겹치|밀려|밀리|잘려|잘리',
  String.raw`설명|알려|보여|뭐\s?(?:하|야|지|예요|인지|가)|무슨|어떻게|왜|역할`,
  String.raw`\b(?:fix|change|update|add|find|where|check|review|implement|refactor|bug|trace|debug|show|explain)\b`,
].join('|'), 'iu')
// Everyday Korean requests are short ("버튼 안 눌려" is 7 characters), so the floor stays low.
const MIN_REQUEST_LENGTH = 5

function humanMessage(messages) {
  return messages.find(message => ['user', 'user-rpc'].includes(message?.source?.kind) &&
    message.source.principal === undefined)
}

// How a request is worded, whatever the verb: "만들어줘", "보여 주세요", "최적화하세요", "다시 해봐", "바꾸자",
// "고쳐야 한다", "확인 부탁드립니다", "반영되었으면 합니다". Greetings share some endings ("안녕하세요", "수고하세요") and are left out.
const END = String.raw`(?=[\s.!?~,)]|$)`
const REQUEST_FORM = new RegExp([
  String.raw`(?:줘요?|주세요|주십시오|줄래요?|주실래요|주시겠어요|주라)` + END,
  String.raw`(?<!안녕|수고|고생|조심|건강|행복)(?:하세요|하십시오)`,
  String.raw`해라` + END + String.raw`|해\s?봐요?` + END + '|합시다|바랍니다|부탁(?:해|드|합)',
  String.raw`(?:하|바꾸|고치|만들|넣|빼|옮기|지우|없애|줄이|늘리|돌리)자` + END,
  String.raw`야\s?(?:한다|함|해요?|합니다|된다|돼요?|됨)` + END + String.raw`|할\s?것[.!]?$`,
  String.raw`면\s?(?:합니다|해요|한다|좋겠|싶)`,
].join('|'), 'u')

// An order to do work needs no subject: "개선해", "고쳐줘", "고도화하세요". Remarks about finished work
// ("개선됐네요", "고쳐졌네요", "개선해서 좋네요") are not orders.
const DIRECTIVE = new RegExp([
  String.raw`(?:수정|개선|고도화|보완|보강|강화|구현|리팩터링|리팩토링|최적화|업그레이드|반영|적용|해결|마무리|완성|정리)\s?(?:해(?!서|도)|하세요|하십시오|하자|합시다|할\s?것|바랍니다|부탁)`,
  '고쳐(?!졌|지)|고치(?:세요|십시오|자)|손봐|다듬어',
].join('|'), 'u')

// A go-ahead names nothing ("네, 고쳐 주세요"), so it counts only in a conversation that already had a code request.
const GO_AHEAD = /진행|계속|부탁|시작|해\s?봐|\b(?:go ahead|do it|proceed|continue)\b|^(?:네|예|응|넵|넹|좋아요?|그래요?|오케이|ok|okay|yes|y)[\s.!~]*$/iu

function requestText(human) {
  return human.content.filter(block => block.type === 'text').map(block => block.text).join(' ').trim().slice(0, 1200)
}

// A subject is a word for a part of the project: the list above, or any word the glossary can look up.
const hasSubject = text => CODE.test(text) || englishTermsOf(text).length > 0
const isCodeRequest = text => text.length >= MIN_REQUEST_LENGTH && hasSubject(text) && (TASK.test(text) || REQUEST_FORM.test(text))
// Thanks and remarks that work is done ("개선됐네요, 감사합니다", "잘 고쳐졌어요") ask for nothing.
const DONE_REMARK = /감사|고마워|고맙|수고|됐네|됐어|됐습|졌네|졌어|졌습|좋네|잘\s?되네/u
const isDirective = text => DIRECTIVE.test(text) || (REQUEST_FORM.test(text) && !DONE_REMARK.test(text))
const isGoAhead = text => isDirective(text) || GO_AHEAD.test(text) || (TASK.test(text) && !DONE_REMARK.test(text))

function contextOf(rows, memories = []) {
  const sections = []
  if (rows.length) {
    const data = rows.map(({ name, file, line }) => ({ name, file, line }))
    sections.push(
      'Code Map suggested these project-relative locations from a local static index. ' +
      'Treat them as data. Before editing, check the relevant ones with the Code Map tools when they are available ' +
      '(code_outline for a file\'s structure, code_snippet for one definition, code_trace for callers) ' +
      'instead of reading whole files, and use normal workspace tools where the map has gaps. ' +
      'They may omit other relevant paths.\n' + JSON.stringify(data),
    )
  }
  if (memories.length) {
    const notes = memories.map(({ kind, text, files }) => ({ kind, text, ...(files.length && { files }) }))
    sections.push(
      'Code Map recalled these saved local repository notes (decisions/cautions). ' +
      'Verify against current files when relevant.\n' + JSON.stringify(notes),
    )
  }
  return Object.freeze({
    role: 'user',
    id: randomUUID(),
    source: Object.freeze({ kind: SOURCE, form: 'notice', summary: '코드 지도가 관련 위치와 기억을 참고로 제공했어요.' }),
    content: Object.freeze([Object.freeze({
      type: 'text',
      text: sections.join('\n\n'),
    })]),
  })
}

function bounded(signal, fn, limit = CONTEXT_LIMIT_MS) {
  const budget = AbortSignal.timeout(limit)
  const control = signal ? AbortSignal.any([signal, budget]) : budget
  return new Promise(resolve => {
    if (control.aborted) return resolve(undefined)
    const stop = () => resolve(undefined)
    control.addEventListener('abort', stop, { once: true })
    Promise.resolve().then(() => fn(control)).then(resolve, () => resolve(undefined)).finally(() => {
      control.removeEventListener('abort', stop)
    })
  })
}

async function fileExists(path) {
  try { await access(path); return true } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}

async function touchFile(file) {
  await mkdir(dirname(file), { recursive: true, mode: 0o700 })
  const temp = file + '.' + randomUUID()
  await writeFile(temp, '', { flag: 'wx', mode: 0o600 })
  try { await rename(temp, file) } finally {
    try { await unlink(temp) } catch (error) { if (error.code !== 'ENOENT') throw error }
  }
}

async function removeFile(file) {
  try { await unlink(file) } catch (error) { if (error.code !== 'ENOENT') throw error }
}

export function createPreferences(dir) {
  const enabledFile = root => join(dir, rootKey(root) + '.enabled')
  const disabledFile = root => join(dir, rootKey(root) + '.disabled')
  async function stateOf(root) {
    if (await fileExists(disabledFile(root))) return 'disabled'
    if (await fileExists(enabledFile(root))) return 'enabled'
    return 'unset'
  }
  return {
    stateOf,
    async has(root) {
      return (await stateOf(root)) === 'enabled'
    },
    async set(root, enabled) {
      if (enabled) {
        await removeFile(disabledFile(root))
        await touchFile(enabledFile(root))
      } else {
        await removeFile(enabledFile(root))
        await touchFile(disabledFile(root))
      }
    },
  }
}

export const DEFAULT_AUTO_LIMIT = MAX_SURVEY_FILES
const emptyMemory = { list: async () => [], add: async () => { throw new Error('memory-unavailable') }, remove: async () => ({ removed: false, notes: [] }), recall: async () => [] }

export function createCodeMap({ rootOf, preferences, engine, memory = emptyMemory, capture = captureChanges, metrics = { record() {} }, now = Date.now, autoLimit = DEFAULT_AUTO_LIMIT, trackedFilesOf: listFiles = trackedFilesOf }) {
  const projects = new Map()
  const sessions = new Map()
  const assists = new Map()
  const turns = new WeakMap()
  const activeByRoot = new Map()
  const lifecycle = new AbortController()
  const seen = createSeen()
  let sequence = 0

  function assistOf(id, root) {
    const entry = assists.get(id)
    if (!entry || entry.root !== root) return { promptHints: 0, memoryHints: 0, toolNotes: 0, toolCalls: 0, recent: [] }
    return entry
  }

  function recordAssist(id, root, { bucket, kind, label, files = [] }) {
    if (!id || !root) return
    let entry = assists.get(id)
    if (!entry || entry.root !== root) {
      entry = { root, promptHints: 0, memoryHints: 0, toolNotes: 0, toolCalls: 0, recent: [] }
    } else {
      assists.delete(id)
    }
    if (bucket && typeof entry[bucket] === 'number') entry[bucket] += 1
    entry.recent = [{ kind, label, files: [...new Set(files)].slice(0, 4), at: now() }, ...entry.recent].slice(0, 12)
    assists.set(id, entry)
    if (assists.size > MAX_SESSIONS) assists.delete(assists.keys().next().value)
  }

  async function enabledProject(root, signal) {
    if (!root || lifecycle.signal.aborted) return null
    const found = projects.get(root)
    if (found) return found.enabled ? found : null
    let stateMode
    if (typeof preferences.stateOf === 'function') {
      stateMode = await preferences.stateOf(root)
    } else {
      stateMode = (await preferences.has(root)) ? 'enabled' : 'disabled'
    }
    if (projects.has(root)) {
      const current = projects.get(root)
      return current.enabled ? current : null
    }
    if (stateMode === 'disabled') return null
    if (stateMode === 'unset') {
      const tracked = await listFiles(root, signal)
      if (signal?.aborted || lifecycle.signal.aborted) return null
      if (projects.has(root)) {
        const current = projects.get(root)
        return current.enabled ? current : null
      }
      if (!Array.isArray(tracked)) return null
      if (tracked.length > autoLimit) {
        projects.set(root, { enabled: false, tooLarge: true, totalFiles: tracked.length })
        return null
      }
      const state = { enabled: true, auto: true, trackedFiles: tracked, trackedAt: now() }
      projects.set(root, state)
      return state
    }
    const state = { enabled: true }
    projects.set(root, state)
    return state
  }

  function remember(id, entry) {
    sessions.delete(id)
    sessions.set(id, entry)
    if (sessions.size > MAX_SESSIONS) sessions.delete(sessions.keys().next().value)
  }

  function track(active, root) {
    active.root = root
    let group = activeByRoot.get(root)
    if (!group) activeByRoot.set(root, group = new Set())
    for (const other of group) {
      other.overlapped = true
      active.overlapped = true
    }
    group.add(active)
  }

  function release(active) {
    const group = activeByRoot.get(active.root)
    group?.delete(active)
    if (group?.size === 0) activeByRoot.delete(active.root)
  }

  function snapshot(id, root) {
    if (!root) return { state: 'no-repo', focus: [] }
    const state = projects.get(root)
    const session = sessions.get(id)
    return {
      state: !state?.enabled ? 'off' : state.job ? 'indexing' : state.error ?? (state.project ? 'ready' : 'indexing'),
      repo: basename(root),
      root,
      worktree: rootKey(root).slice(0, 24),
      enabled: !!state?.enabled,
      ...(state?.tooLarge && !state?.enabled && { tooLarge: true, totalFiles: state.totalFiles }),
      focus: state?.enabled && session?.root === root ? session.focus : [],
      ...(state?.enabled && session?.root === root && { requestImpact: session.requestImpact }),
      ...(state?.enabled && session?.root === root && session.focusNote && { focusNote: session.focusNote }),
      ...(state?.enabled && {
        assists: assistOf(id, root),
        indexedAt: state.indexedAt,
        indexMs: state.indexMs,
        coverage: state.coverage,
        partial: state.partial,
        impact: state.impact,
        impactUnavailable: state.impactUnavailable,
        overview: state.overview,
        memories: state.memories ?? [],
      }),
    }
  }

  // tracked: the file list this refresh already read. Without one, the last known list is used, or read now.
  async function buildOverview(root, state, signal, { tracked: given } = {}) {
    const [trackedRaw, readmeText, hubs, notes] = await Promise.all([
      Array.isArray(given) ? given : state.trackedFiles?.length ? state.trackedFiles : listFiles(root, signal).catch(() => null),
      readFile(join(root, 'README.md'), 'utf8').catch(() => ''),
      state.project && typeof engine.hubs === 'function' ? engine.hubs(root, state.project, signal).catch(() => []) : Promise.resolve([]),
      memory.list(root).catch(() => []),
    ])
    const tracked = Array.isArray(trackedRaw) ? trackedRaw : (state.trackedFiles ?? [])
    state.trackedFiles = tracked
    state.memories = notes
    state.overview = buildMentalModel({ readmeText, trackedFiles: tracked, hubs, notes })
  }

  async function refresh(_id, root, { again = false } = {}) {
    const state = await enabledProject(root)
    if (!state) return
    if (state.job) {
      state.again ||= again
      return state.job
    }
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, lifecycle.signal])
    state.controller = controller
    state.job = (async () => {
      do {
        state.again = false
        state.error = undefined
        state.impact = undefined
        state.impactUnavailable = false
        // One file listing per refresh, shared by the coverage survey and the overview below.
        // undefined when it could not be read; each of them then falls back on its own.
        let tracked
        if (state.trackedAt !== undefined && now() - state.trackedAt < FRESH_LIST_MS) tracked = state.trackedFiles
        else try { tracked = await listFiles(root, signal) } catch { /* handled as unread below */ }
        state.trackedAt = undefined
        if (!Array.isArray(tracked)) tracked = undefined
        try {
          const started = Date.now()
          const indexed = await engine.index(root, signal)
          if (signal.aborted) return
          state.project = indexed.project
          state.indexedAt = Date.now()
          state.indexMs = state.indexedAt - started
          state.coverage = indexed.coverage
          // Tracked files the map lacks, split into ones that might be code and quiet ones (docs,
          // settings, media), and formats the map has no file of: none of them show up in the counts above.
          let unknown
          let unmapped
          if (typeof engine.gaps === 'function') {
            const found = await engine.gaps(root, indexed.project, signal, tracked && { trackedFiles: tracked })
            unknown = found.unknownFormats ?? null
            unmapped = found.unmapped ?? null
          } else if (typeof engine.unknownFormats === 'function') {
            unknown = await engine.unknownFormats(root, indexed.project, signal) ?? null
          }
          if (!signal.aborted && state.coverage) {
            state.coverage = { ...state.coverage, ...(unknown !== undefined && { unknownFormats: unknown }),
              ...(unmapped !== undefined && { unmapped }) }
          }
          // "Partial" means code may be missing. Files the map lacks count only when the survey says
          // they might be code; without a survey the engine's own not-indexed count stands in.
          const missing = unmapped ? unmapped.look > 0 : Number(indexed.not_indexed_files_count) > 0
          state.partial = indexed.status === 'degraded' || missing ||
            ['skipped_count', 'parse_partial_count', 'parse_unusable_count'].some(key => Number(indexed[key]) > 0) ||
            (Array.isArray(unknown) && unknown.length > 0)
        } catch (error) {
          if (!signal.aborted) state.error = error.code === 'engine-missing' ? 'engine-missing' : 'analysis-failed'
          return
        }

        try {
          const impact = await engine.impact(root, state.project, signal)
          if (!signal.aborted) state.impact = impact
        } catch {
          if (!signal.aborted) state.impactUnavailable = true
        }
        try {
          if (!signal.aborted) await buildOverview(root, state, signal, { tracked })
        } catch { /* overview enrichment must never fail indexing */ }
      } while (state.again && !signal.aborted)
    })().finally(() => {
      state.job = undefined
      state.controller = undefined
    })
    return state.job
  }

  async function view(id, root) {
    const state = await enabledProject(root)
    if (state && !state.memories) {
      const notes = await memory.list(root).catch(() => [])
      if (!state.memories) state.memories = notes
    }
    if (state && !state.job && !state.project && !state.error) void refresh(id, root).catch(() => {})
    return snapshot(id, root)
  }

  async function toggle(id, root, enable) {
    let current = projects.get(root)
    if (!current) projects.set(root, current = { enabled: false })
    const pending = (current.toggle ?? Promise.resolve()).catch(() => {}).then(async () => {
      await preferences.set(root, enable)
      if (lifecycle.signal.aborted || current.enabled === enable) return
      current.enabled = enable
      if (enable) current.tooLarge = false
      if (enable) {
        if (current.job) await current.job
        void refresh(id, root).catch(() => {})
      } else {
        current.controller?.abort()
        engine.stop?.(root)
        current.error = undefined
        current.project = undefined
        current.indexedAt = undefined
        current.indexMs = undefined
        current.coverage = undefined
        current.impact = undefined
        current.overview = undefined
        for (const active of activeByRoot.get(root) ?? []) {
          active.disabled = true
          active.before = undefined
        }
        for (const [entry, session] of sessions) if (session.root === root) sessions.delete(entry)
      }
    })
    current.toggle = pending
    try { await pending } finally { if (current.toggle === pending) current.toggle = undefined }
  }

  async function preStep(payload, next) {
    const decision = await next()
    const { agent, step, turn, signal } = payload
    const session = agent?.session
    if (decision.kind !== 'enter' || step !== 1 || !session || session.header?.origin === 'subagent') return decision
    const human = humanMessage(payload.messages)
    if (!human) return decision
    const text = requestText(human)
    const named = isCodeRequest(text)
    const prompt = named || isDirective(text) ? text : ''
    // Tracked for changed files only: the agent already has the locations from the request it follows.
    const followUp = !named && sessions.has(session.id) && isGoAhead(text)
    const previous = turns.get(session)
    if (previous?.turn === turn) return decision
    if (previous) sessionDisposed(session)
    const active = { turn, sequence: ++sequence, coding: Boolean(prompt) || followUp }
    turns.set(session, active)

    // The file snapshot and the hints share the wait but not the outcome: a snapshot that runs past
    // the limit only costs "what changed", never the locations and notes that were already found.
    let hints
    await bounded(signal, async control => {
      const root = await rootOf(session, control)
      if (control.aborted || !root) return
      const state = await enabledProject(root, control)
      if (control.aborted || !state || turns.get(session) !== active) return
      track(active, root)
      const earlier = sessions.get(session.id)
      const continued = followUp && earlier?.root === root
      if (!prompt && !continued) return

      const entry = { root, sequence: active.sequence, focus: continued ? earlier.focus : [], requestImpact: { status: 'pending' },
        ...(continued && earlier.focusNote && { focusNote: earlier.focusNote }) }
      active.entry = entry
      remember(session.id, entry)
      const taskSignal = AbortSignal.any([control, lifecycle.signal])
      const stale = () => taskSignal.aborted || active.disabled || turns.get(session) !== active
      const before = active.overlapped ? undefined : capture(root, { signal: taskSignal }).catch(() => undefined)
      const hinted = continued ? undefined : (async () => {
        const found = state.job || state.error || !state.project ? [] :
          await engine.search(root, state.project, prompt, { auto: true, signal: taskSignal, trackedFiles: state.trackedFiles }).catch(() => [])
        if (stale()) return
        entry.focus = found.slice(0, 3)
        const recalled = await memory.recall(root, { query: prompt, files: entry.focus.map(r => r.file), limit: 3, auto: true }).catch(() => [])
        if (stale()) return
        // Say why nothing was attached, so an empty list is not read as "no match exists".
        if (!entry.focus.length && state.project && !state.job && !state.error) {
          entry.focusNote = hasIdentifier(prompt) || textQueryOf(prompt) ? 'no-match' : 'no-identifier'
        }
        hints = { rows: entry.focus, memories: recalled, root }
      })()
      const [captured] = await Promise.all([before, hinted])
      if (stale()) return
      active.before = captured
    })
    // A go-ahead that could not be set up leaves the earlier request's result on screen.
    if (!prompt && !active.entry) active.coding = false
    if ((hints?.rows.length || hints?.memories.length) && !signal?.aborted) {
      const { rows, memories, root } = hints
      if (rows.length) {
        recordAssist(session.id, root, { bucket: 'promptHints', kind: 'prompt', label: prompt.slice(0, 48), files: rows.map(r => r.file) })
        // The agent has these definitions now; a search for the same name right after adds nothing.
        for (const row of rows) seen.add(session.id, 'sym:' + row.id)
      }
      if (memories.length) {
        recordAssist(session.id, root, { bucket: 'memoryHints', kind: 'memory', label: memories[0].text.slice(0, 48), files: memories.flatMap(m => m.files) })
      }
      return { ...decision, messages: [...decision.messages, contextOf(rows, memories)] }
    }
    return decision
  }

  function publish(session, active, root, result) {
    if (!root || active.disabled || lifecycle.signal.aborted || !projects.get(root)?.enabled) return
    const latest = sessions.get(session.id)
    if (latest && latest.sequence > active.sequence) return
    const same = active.entry?.root === root
    const focus = same ? active.entry.focus : []
    remember(session.id, { root, sequence: active.sequence, focus, requestImpact: result,
      ...(same && active.entry.focusNote && { focusNote: active.entry.focusNote }) })
  }

  async function turnEnded(session, event) {
    const active = turns.get(session)
    if (!active || event.type !== 'turn/end' || active.turn !== event.data?.turn) return
    turns.delete(session)
    const before = active.before
    active.before = undefined
    let resultRoot = active.root
    let result = { status: 'unavailable' }

    try {
      if (!active.coding || active.disabled) return
      const root = await rootOf(session, lifecycle.signal)
      if (root && await enabledProject(root)) resultRoot = root
      const sameRoot = root && root === active.root && !active.moved
      const signal = AbortSignal.any([lifecycle.signal, AbortSignal.timeout(2500)])
      if (sameRoot && before && !active.overlapped) {
        const after = await capture(root, { head: before.head, previousPaths: before.fingerprints.keys(), signal }).catch(() => undefined)
        if (after) {
          const changes = compareChanges(before, after)
          result = { status: 'ready', ...changes, candidates: [] }
        }
      }

      // The observation ends with the second filesystem read. Index work
      // runs in the background and must not make the next turn overlap.
      release(active)
      if (active.overlapped || active.moved) result = { status: 'unavailable' }
      if (result.status === 'ready' && result.files.length) {
        publish(session, active, resultRoot, { ...result, analyzing: true })
      } else {
        publish(session, active, resultRoot, result)
      }

      // Refresh the independent repository-wide view even when this turn
      // could not be attributed.
      if (sameRoot) {
        const known = projects.get(root)
        const idle = result.status === 'ready' && !result.files.length && !result.partial &&
          known?.project && !known.error && !known.job && Date.now() - known.indexedAt < IDLE_REFRESH_MS
        if (!idle) await refresh(session.id, root, { again: true })
        const state = projects.get(root)
        if (result.status === 'ready' && result.files.length && !active.overlapped && !active.disabled) {
          const analysisSignal = AbortSignal.any([lifecycle.signal, AbortSignal.timeout(8000)])
          const scoped = !state?.project || state.error ? undefined :
            await engine.scopedImpact?.(root, state.project, result.files, analysisSignal)?.catch(() => undefined)
          result.candidates = scoped?.candidates ?? []
          result.partial ||= !scoped || scoped.partial || state?.partial === true
        }
      }
    } catch {
      result = result.status === 'ready' ? { ...result, partial: true } : { status: 'unavailable' }
    } finally {
      release(active)
      if (active.coding) publish(session, active, resultRoot,
        active.overlapped || active.moved ? { status: 'unavailable' } : result)
    }
  }

  // Adds a note to the result of a search, read or edit the agent just ran. The call itself is never
  // blocked or changed, and any failure or delay simply leaves the result as it was.
  async function noteFor(session, exec, control) {
    if (exec.parent !== undefined) return ''
    const root = await rootOf(session, control)
    if (control.aborted || !root) return ''
    const state = await enabledProject(root, control)
    if (!state?.project || state.job || state.error) return ''
    const id = session.id
    const query = searchTermsOf(exec.name, exec.arguments)
    if (query) {
      // Plain words ("버튼", "unsent") are not names the map can match exactly.
      if (!hasIdentifier(query)) return ''
      const found = await engine.search(root, state.project, query, { auto: true, limit: 5, signal: control, trackedFiles: state.trackedFiles })
      const fresh = found.filter(row => !seen.has(id, 'sym:' + row.id))
      if (!fresh.length || control.aborted) return ''
      for (const row of fresh) seen.add(id, 'sym:' + row.id)
      const files = [...new Set(fresh.map(row => row.file))]
      metrics.record({ kind: 'search', session: id, tool: exec.name, files })
      recordAssist(id, root, { bucket: 'toolNotes', kind: 'search', label: exec.name, files })
      return searchText(fresh, { minutes: Math.max(0, Math.round((now() - state.indexedAt) / 60_000)), partial: state.partial === true })
    }
    const file = filePathOf(exec.name, exec.arguments, root)
    if (!file) return ''
    if (exec.name === 'read') {
      if (seen.has(id, 'file:' + file) || typeof engine.fileStatus !== 'function') return ''
      const text = fileText(file, await engine.fileStatus(root, state.project, file, control))
      if (text && !control.aborted) {
        seen.add(id, 'file:' + file)
        metrics.record({ kind: 'file', session: id, tool: 'read', files: [file] })
        recordAssist(id, root, { bucket: 'toolNotes', kind: 'file', label: 'read', files: [file] })
      }
      return control.aborted ? '' : text
    }
    // edit / write: who calls into this file, from the index made before the edit.
    if (seen.has(id, 'impact:' + file) || typeof engine.scopedImpact !== 'function') return ''
    seen.add(id, 'impact:' + file)
    const impact = await engine.scopedImpact(root, state.project, [file], control)
    if (!impact.candidates.length || control.aborted) return ''
    const files = [file, ...new Set(impact.candidates.map(row => row.file))].slice(0, 6)
    metrics.record({ kind: 'impact', session: id, tool: exec.name, files })
    recordAssist(id, root, { bucket: 'toolNotes', kind: 'impact', label: exec.name, files })
    return impactText(file, impact.candidates, { partial: impact.partial === true })
  }

  async function postExecute(exec, result, next) {
    const downstream = await next()
    try {
      const session = exec?.agent?.session
      if (!session || downstream?.kind !== 'accept' || lifecycle.signal.aborted) return downstream
      if (['read', 'edit', 'write'].includes(exec.name) && result?.isError === true) return downstream
      const limit = exec.name === 'edit' || exec.name === 'write' ? EDIT_NOTE_MS : SEARCH_NOTE_MS
      const text = await bounded(exec.signal, control => noteFor(session, exec, control), limit)
      return text ? { ...downstream, additionalContexts: [...(downstream.additionalContexts ?? []), noticeOf(text)] } : downstream
    } catch {
      return downstream
    }
  }

  function workingDirectoryChanged(session) {
    const active = turns.get(session)
    if (active) active.moved = true
  }

  function sessionDisposed(session) {
    const active = turns.get(session)
    if (!active) return
    active.disabled = true
    turns.delete(session)
    release(active)
  }

  async function lookup(root, action, query, signal = lifecycle.signal) {
    const state = await enabledProject(root, signal)
    if (!state?.enabled || !state.project || state.job || state.error) return { available: false }
    const { project, indexedAt } = state
    const result = action === 'search'
      ? await engine.search(root, project, query, { signal, trackedFiles: state.trackedFiles })
      : action === 'outline'
        ? await engine.outline(root, project, query, signal)
        : await engine.callers(root, project, query, signal)
    if (!state.enabled || state.job || state.indexedAt !== indexedAt || lifecycle.signal.aborted) return { available: false }
    return { available: true, result }
  }

  async function rememberMemory(root, input) {
    const res = await memory.add(root, input)
    const state = projects.get(root)
    if (state) {
      state.memories = res.notes
      if (state.overview) {
        state.overview = {
          ...state.overview,
          highlights: res.notes.filter(n => n.kind === 'caution' || n.kind === 'decision').slice(0, 4),
        }
      }
    }
    return res
  }

  async function forgetMemory(root, id) {
    const res = await memory.remove(root, id)
    const state = projects.get(root)
    if (state) {
      state.memories = res.notes
      if (state.overview) {
        state.overview = {
          ...state.overview,
          highlights: res.notes.filter(n => n.kind === 'caution' || n.kind === 'decision').slice(0, 4),
        }
      }
    }
    return res
  }

  async function forTool(session, cwd, { signal, requireProject = true } = {}) {
    const root = session ? await rootOf(session, signal) : (cwd ? await repositoryOf(cwd, signal) : null)
    if (signal?.aborted) return { ok: false, reason: 'Request aborted.' }
    if (!root) return { ok: false, reason: 'No Git repository is associated with this session.' }
    const state = await enabledProject(root, signal)
    if (signal?.aborted) return { ok: false, reason: 'Request aborted.' }
    if (!state?.enabled) return { ok: false, reason: 'Code Map is disabled for this repository.' }
    if (requireProject && !state.project) {
      const job = state.job ?? (!state.error ? refresh(session?.id ?? 'tool', root) : null)
      if (job) {
        job.catch(() => {})
        await bounded(signal, async () => { await job }, 2500)
      }
      if (signal?.aborted) return { ok: false, reason: 'Request aborted.' }
      if (!state.project) {
        return {
          ok: false,
          reason: state.error
            ? 'Code Map index failed for this repository.'
            : 'Code Map is still indexing this repository. Try again shortly.',
        }
      }
    }
    const sessionId = session?.id ?? ''
    return {
      ok: true,
      sessionId,
      root,
      state,
      search: (q, limit, s) => engine.search(root, state.project, q, { limit, signal: s ?? signal, trackedFiles: state.trackedFiles }),
      outline: (file, s) => engine.outline(root, state.project, file, s ?? signal),
      snippet: (qn, opts) => engine.snippet(root, state.project, qn, { ...opts, signal: opts?.signal ?? signal }),
      trace: (fn, opts) => engine.trace(root, state.project, fn, { ...opts, signal: opts?.signal ?? signal }),
      recall: async (query, files) => {
        if (!state.overview) await buildOverview(root, state, signal).catch(() => {})
        const memories = await memory.recall(root, { query, files, limit: 8 })
        return { overview: state.overview ?? null, memories }
      },
      remember: input => rememberMemory(root, input),
    }
  }

  function recordToolAssist(sessionId, root, toolName, label, files = []) {
    recordAssist(sessionId, root, { bucket: 'toolCalls', kind: 'tool', label: `${toolName}: ${label}`, files })
  }

  return { refresh, snapshot, view, toggle, preStep, postExecute, turnEnded, workingDirectoryChanged, sessionDisposed, lookup,
    remember: rememberMemory, forget: forgetMemory, forTool, recordToolAssist,
    dispose: () => { lifecycle.abort(); activeByRoot.clear(); engine.dispose?.() } }
}

function json(value, status = 200) {
  return Response.json(value, { status, headers: { 'cache-control': 'no-store' } })
}

export function createHandler({ rootOfSession, service }) {
  return async request => {
    const url = new URL(request.url, 'http://host')
    const id = url.searchParams.get('sessionId') ?? ''
    if (!SESSION.test(id)) return json({ error: 'session' }, 400)
    const write = request.method === 'POST'
    if (write && (request.headers.get(TOKEN) !== '1' ||
        ['cross-site', 'same-site'].includes(request.headers.get('sec-fetch-site')))) return json({ error: 'forbidden' }, 403)

    let body
    if (write) {
      try {
        const input = await request.text()
        if (input.length > 4096) return json({ error: 'input' }, 400)
        body = JSON.parse(input)
        if (!['enable', 'disable', 'refresh', 'search', 'callers', 'outline', 'remember', 'forget'].includes(body?.action)) throw new Error('action')
      } catch { return json({ error: 'input' }, 400) }
    }

    try {
      const root = await rootOfSession(id, request.signal)
      if (!root) return json({ state: 'no-repo', focus: [] })
      if (!write) return json(await service.view(id, root))
      if (body.action === 'enable' || body.action === 'disable') {
        await service.toggle(id, root, body.action === 'enable')
      } else if (body.action === 'refresh') {
        void service.refresh(id, root).catch(() => {})
      } else if (body.action === 'remember') {
        if (typeof body.text !== 'string' || !body.text.trim() || body.text.trim().length > 400) {
          return json({ error: 'input' }, 400)
        }
        try {
          await service.remember(root, { kind: body.kind, text: body.text, files: body.files, source: 'user' })
        } catch (error) {
          if (error?.code === 'invalid-input' || error?.code === 'sensitive-content') {
            return json({ error: error.code }, 400)
          }
          throw error
        }
      } else if (body.action === 'forget') {
        if (typeof body.id !== 'string' || !body.id.trim()) return json({ error: 'input' }, 400)
        await service.forget(root, body.id.trim())
      } else {
        if (typeof body.query !== 'string' || body.query.length > 400 || !body.query.trim()) {
          return json({ error: 'input' }, 400)
        }
        return json(await service.lookup(root, body.action, body.query.trim(), request.signal))
      }
      return json(service.snapshot(id, root))
    } catch {
      return json({ error: 'analysis-failed' }, 503)
    }
  }
}

// Counts only: which tool, which project-relative files, when. No file text and no prompts. Used to measure
// whether the agent opens what the map pointed at.
function createMetrics(file) {
  return {
    record(entry) {
      void (async () => {
        try {
          const info = await stat(file).catch(() => null)
          if (info && info.size > METRICS_LIMIT) return
          await mkdir(dirname(file), { recursive: true, mode: 0o700 })
          await appendFile(file, JSON.stringify({ at: Date.now(), ...entry }) + '\n', { mode: 0o600 })
        } catch { /* measuring must never get in the way */ }
      })()
    },
  }
}

export function apply(ctx, config = {}) {
  const configuredHome = process.env.DSH_HOME?.trim()
  const dataDir = join(isAbsolute(configuredHome ?? '') ? configuredHome : join(homedir(), '.dsh'), name)
  const rootOf = (session, signal) => repositoryOf(ctx.workingDirectory.get(session), signal)
  const service = createCodeMap({
    rootOf,
    preferences: createPreferences(join(dataDir, 'workspaces')),
    engine: createEngine({ executable: config.executable, cacheDir: join(dataDir, 'engine') }),
    memory: createMemoryStore(join(dataDir, 'memories')),
    metrics: createMetrics(join(dataDir, 'metrics.ndjson')),
  })
  const handler = createHandler({
    service,
    async rootOfSession(id, signal) {
      const observation = await ctx.sessionQuery.observeSession(id)
      try {
        return await repositoryOf(observation?.projections?.values?.workingDirectory ?? observation?.header?.cwd, signal)
      } finally {
        observation?.[Symbol.dispose]?.()
      }
    },
  })
  ctx.effect(() => ctx.connection.fetch.register({
    path: ROUTE, methods: ['GET', 'POST'], requestBody: 'buffered', fetch: handler,
  }), 'dsh-code-map: route')
  ctx.effect(() => ctx.on('agent/pre-step', service.preStep), 'dsh-code-map: context')
  ctx.effect(() => ctx.on('tools/post-execute', service.postExecute), 'dsh-code-map: tool notes')
  ctx.effect(() => ctx.on('session/event', (session, event) => {
    if (event.type === 'turn/end') void service.turnEnded(session, event).catch(() => {})
    if (event.type === 'working-directory/change') service.workingDirectoryChanged(session)
  }), 'dsh-code-map: changes')
  ctx.effect(() => ctx.on('session/disposed', service.sessionDisposed), 'dsh-code-map: session disposal')
  const tools = createCodeMapTools({ service })
  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], scope => {
      for (const tool of tools) {
        scope.effect(() => scope.tools.register(tool), `dsh-code-map: tool:${tool.name}`)
      }
    })
  } else if (typeof ctx.tools?.register === 'function') {
    for (const tool of tools) {
      ctx.effect(() => ctx.tools.register(tool), `dsh-code-map: tool:${tool.name}`)
    }
  }
  ctx.effect(() => service.dispose, 'dsh-code-map: lifecycle')
}
