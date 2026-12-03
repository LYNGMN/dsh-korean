/**
 * The record of repaired and failed tool calls, and the rules learned from it.
 *
 * Kept at $DSH_HOME/dsh-tool-arg-hints/stats.json. An event holds only the
 * day, the tool name, whether it was repaired or failed, and a short code with
 * a field name (`description-filled`, `missing:old_string`). Commands, file
 * contents and argument values are never written.
 *
 * Learned rules are read once when DSH starts, so the system prompt does not
 * change during a run and the KV cache stays warm.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const DATA_FOLDER = 'dsh-tool-arg-hints'
export const MAX_EVENTS = 2000
export const MAX_DIAGNOSTICS = 100
export const FIX_THRESHOLD = 5
const SAVE_DELAY_MS = 1000
const DAY_MS = 24 * 60 * 60 * 1000

/** Where the record lives. */
export function statsFile(env = process.env) {
  const home = env.DSH_HOME && env.DSH_HOME.length > 0 ? env.DSH_HOME : path.join(os.homedir(), '.dsh')
  return path.join(home, DATA_FOLDER, 'stats.json')
}

/** Local calendar day, `YYYY-MM-DD`. */
export function dayOf(date) {
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const NAME = /^[\w.:-]{1,120}$/u

function validEvent(event) {
  return event !== null && typeof event === 'object' &&
    typeof event.day === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(event.day) &&
    typeof event.tool === 'string' && NAME.test(event.tool) &&
    (event.kind === 'repaired' || event.kind === 'failed') &&
    typeof event.what === 'string' && NAME.test(event.what)
}

/** Key names only, never values. */
export function sentKeysOf(args) {
  if (args === null || typeof args !== 'object' || Array.isArray(args)) return []
  return Object.keys(args).filter((key) => NAME.test(key)).slice(0, 12)
}

/**
 * Scrub URLs, filesystem paths and trailing `got ...` values from an error
 * message so diagnostic summaries preserve structure without leaking values.
 */
export function sanitizeErrorPattern(text) {
  if (typeof text !== 'string') return ''
  let clean = text.replace(/\s+/gu, ' ').trim().replace(/^Error:\s*/u, '')
  if (clean === '') return ''
  clean = clean
    .replace(/https?:\/\/\S+/gu, '<url>')
    .replace(/(?:~|\/Users|\/home|\/tmp|\/var|\/etc|\/opt|\/Applications)(?:\/[^\s'",;)]+)+/gu, '<path>')
    .replace(/\bgot\s+.+$/u, 'got <value>')
    .replace(/"([^"]{41,})"/gu, '"<value>"')
  return clean.length > 160 ? `${clean.slice(0, 159)}…` : clean
}

function validDiagnostic(entry) {
  return validEvent(entry) &&
    Array.isArray(entry.sentKeys) &&
    entry.sentKeys.every((key) => typeof key === 'string' && NAME.test(key)) &&
    typeof entry.pattern === 'string' &&
    entry.pattern.length <= 200 &&
    Number.isInteger(entry.count) &&
    entry.count >= 1
}

/**
 * An in-memory record that saves itself shortly after each change.
 * A broken or missing file starts an empty record; a failed save is dropped
 * silently, because the record must never get in the way of a tool call.
 */
export function createStore({ file = statsFile(), now = () => new Date(), maxEvents = MAX_EVENTS, maxDiagnostics = MAX_DIAGNOSTICS } = {}) {
  let events = []
  let diagnostics = []
  let timer
  let dirty = false

  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (Array.isArray(parsed?.events)) events = parsed.events.filter(validEvent).slice(-maxEvents)
    if (Array.isArray(parsed?.diagnostics)) diagnostics = parsed.diagnostics.filter(validDiagnostic).slice(-maxDiagnostics)
  } catch {
    events = []
    diagnostics = []
  }

  function saveNow() {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    if (!dirty) return
    dirty = false
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true })
      const temp = `${file}.${process.pid}.tmp`
      const payload = diagnostics.length > 0 ? { version: 1, events, diagnostics } : { version: 1, events }
      fs.writeFileSync(temp, `${JSON.stringify(payload, null, 1)}\n`, { mode: 0o600 })
      fs.renameSync(temp, file)
    } catch {
      // Losing a few counts is fine; a tool call must never fail because of this.
    }
  }

  function schedule() {
    dirty = true
    if (timer !== undefined) return
    timer = setTimeout(saveNow, SAVE_DELAY_MS)
    timer.unref?.()
  }

  function recordDiagnostic(day, tool, kind, what, meta) {
    if (meta === undefined) return
    const sentKeys = Array.isArray(meta.sentKeys) ? meta.sentKeys.filter((k) => typeof k === 'string' && NAME.test(k)).slice(0, 12) : []
    const pattern = typeof meta.pattern === 'string' ? sanitizeErrorPattern(meta.pattern) : ''
    if (sentKeys.length === 0 && pattern === '') return
    const existing = diagnostics.find((entry) =>
      entry.day === day &&
      entry.tool === tool &&
      entry.kind === kind &&
      entry.what === what &&
      entry.pattern === pattern &&
      entry.sentKeys.join('\u0000') === sentKeys.join('\u0000')
    )
    if (existing !== undefined) {
      existing.count += 1
      return
    }
    const candidate = { day, tool, kind, what, sentKeys, pattern, count: 1 }
    if (!validDiagnostic(candidate)) return
    diagnostics.push(candidate)
    if (diagnostics.length > maxDiagnostics) diagnostics = diagnostics.slice(-maxDiagnostics)
  }

  return {
    file,
    /** Add events for one call: `kind` is 'repaired' or 'failed', with optional structural diagnostics. */
    record(tool, kind, codes, meta) {
      const day = dayOf(now())
      const added = codes.map((what) => ({ day, tool, kind, what })).filter(validEvent)
      if (added.length === 0) return
      events.push(...added)
      if (events.length > maxEvents) events = events.slice(-maxEvents)
      for (const item of added) recordDiagnostic(day, item.tool, item.kind, item.what, meta)
      schedule()
    },
    events() {
      return events.slice()
    },
    diagnostics() {
      return diagnostics.map((entry) => ({ ...entry, sentKeys: entry.sentKeys.slice() }))
    },
    reset() {
      events = []
      diagnostics = []
      schedule()
      saveNow()
    },
    flush: saveNow
  }
}

/** Events within the last `days` days, counted by tool, kind and code. */
export function tally(events, { now = new Date(), days = 14 } = {}) {
  const since = dayOf(new Date(now.getTime() - (days - 1) * DAY_MS))
  const counts = new Map()
  for (const event of events) {
    if (!validEvent(event) || event.day < since) continue
    const key = `${event.tool}\u0000${event.kind}\u0000${event.what}`
    const row = counts.get(key) ?? { tool: event.tool, kind: event.kind, what: event.what, count: 0, last: event.day }
    row.count += 1
    if (event.day > row.last) row.last = event.day
    counts.set(key, row)
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.tool.localeCompare(b.tool) || a.what.localeCompare(b.what))
}

const FIRST_FIELDS = new Set(['description', 'file_path', 'query'])

/** The model-facing rule a repeated mistake teaches, or undefined. */
export function ruleFor(tool, what, schema) {
  if (what === 'description-filled' || what === 'description-from-justification' || what === 'missing:description') {
    return `\`${tool}\`: always write \`description\` first.`
  }
  if (what === 'justification-dropped' || what === 'justification-lone') {
    return `\`${tool}\`: send \`justification\` only with \`sandbox_permissions\`.`
  }
  if (what === 'justification-missing') return `\`${tool}\`: \`sandbox_permissions\` always needs \`justification\`.`
  if (what === 'justification-empty') return `\`${tool}\`: \`justification\` must be a non-empty sentence.`
  if (what === 'escalation-not-wider') return `\`${tool}\`: omit \`sandbox_permissions\` and \`justification\` when already in \`danger-full-access\`.`
  if (what === 'sandbox-default-dropped') return `\`${tool}\`: omit \`sandbox_permissions\` for default permissions.`
  if (what.startsWith('missing:')) {
    const field = what.slice(8)
    return FIRST_FIELDS.has(field) ? `\`${tool}\`: always write \`${field}\` first.` : `\`${tool}\`: always include \`${field}\`.`
  }
  if (what.startsWith('empty:')) return `\`${tool}\`: always provide a non-empty \`${what.slice(6)}\`.`
  if (what.startsWith('enum:')) {
    const field = what.slice(5)
    const allowed = schema?.properties?.[field]?.enum
    if (Array.isArray(allowed) && allowed.length > 0 && allowed.length <= 8) {
      const omitNote = field === 'sandbox_permissions' ? ' (or omit it for default permissions)' : ''
      return `\`${tool}\`: \`${field}\` must be one of ${allowed.map((v) => JSON.stringify(v)).join(', ')}${omitNote}.`
    }
    return `\`${tool}\`: use only an allowed option for \`${field}\`.`
  }
  if (what.startsWith('type:')) {
    const field = what.slice(5)
    const expected = schema?.properties?.[field]?.type
    if (typeof expected === 'string' && expected !== '') {
      const note = expected === 'array' || expected === 'object' ? ', not a JSON string' : ''
      return `\`${tool}\`: send \`${field}\` as a ${expected}${note}.`
    }
    return `\`${tool}\`: check the expected type for \`${field}\`.`
  }
  if (what.startsWith('invalid:')) return `\`${tool}\`: check the value constraints for \`${what.slice(8)}\`.`
  if (what.startsWith('unknown:') || what.startsWith('dropped:')) return `\`${tool}\`: \`${what.slice(what.indexOf(':') + 1)}\` is not an argument; leave it out.`
  if (what.startsWith('parsed:')) return `\`${tool}\`: send \`${what.slice(7)}\` as a JSON value, not as a string.`
  return undefined
}

/**
 * Rules for mistakes seen at least `threshold` times in the window, most
 * frequent first, at most `max`. Repairs count too: a mistake the plugin keeps
 * fixing is still worth teaching.
 */
export function learnedRules(events, { now = new Date(), days = 14, threshold = 2, max = 5, schemaForTool } = {}) {
  const totals = new Map()
  for (const row of tally(events, { now, days })) {
    const rule = ruleFor(row.tool, row.what, schemaForTool?.(row.tool))
    if (rule === undefined) continue
    const entry = totals.get(rule) ?? { count: 0, last: row.last }
    entry.count += row.count
    if (row.last > entry.last) entry.last = row.last
    totals.set(rule, entry)
  }
  return [...totals.entries()]
    .filter(([, entry]) => entry.count >= threshold)
    .sort((a, b) => b[1].count - a[1].count || b[1].last.localeCompare(a[1].last) || a[0].localeCompare(b[0]))
    .slice(0, max)
    .map(([rule]) => rule)
}

const STATUS_PRIORITY = { uncategorized: 0, 'recurring-failure': 1, 'workaround-heavy': 2 }

const BUILTIN_TOOLS = new Set(['bash', 'pwsh', 'write', 'edit', 'read', 'grep', 'glob', 'run_code', 'web_search', 'web_fetch', 'ask_user_question'])

/**
 * Who can remove the cause of one recorded mistake.
 * - 'code': a code or schema change can remove it: this plugin cannot classify
 *   the error yet (`invalid`), or the tool belongs to a plugin whose schema and
 *   descriptions can be changed.
 * - 'model': a built-in DSH tool. Its schema lives in DSH itself and already
 *   declares the field (required, short fields first); the prompt rule and the
 *   automatic repair are already in place. The model still gets it wrong, so
 *   no code change here removes the cause: only another model or a fix on the
 *   provider side does. These are left out of the fix prompt's targets.
 */
export function causeOf(tool, what) {
  if (what === 'invalid') return 'code'
  return BUILTIN_TOOLS.has(tool) ? 'model' : 'code'
}

const MODEL_HABIT = {
  ko: 'DSH 내장 도구라 스키마는 DSH 본체에 있고, 필수 칸·순서·프롬프트 규칙·자동 수정이 이미 들어가 있어요. 그래도 모델이 틀리는 버릇이라 코드로는 원인을 없앨 수 없어요. 다른 모델을 쓰거나 모델·공급자 쪽에 알리는 것이 근본 해결이에요.',
  en: 'A built-in DSH tool: its schema lives in DSH itself and already declares this field, and the prompt rule and automatic repair are in place. The model still gets it wrong, so no code change here removes the cause; another model or a fix on the model/provider side does.'
}

function suggestionFor(tool, what) {
  const target = BUILTIN_TOOLS.has(tool)
    ? 'DSH 내장 도구라면 tool-arg-hints(core.js·repair.js)에서 순서 안내·폴백 스키마·안전 복구를 보강하세요.'
    : `${tool} 플러그인의 도구·파라미터 설명과 스키마를 직접 보강하세요.`
  const targetEn = BUILTIN_TOOLS.has(tool)
    ? `If ${tool} is a built-in DSH tool, strengthen its ordering guidance, fallback schema, or safe repair in tool-arg-hints (core.js, repair.js).`
    : `Update ${tool}'s own plugin tool/parameter descriptions and schema directly.`

  if (what === 'invalid') {
    return {
      ko: 'tool-arg-hints(core.js)의 오류 분류가 이 오류 패턴을 아직 못 읽어요. classify·hintFor·learnedRules를 넓혀 주세요.',
      en: 'tool-arg-hints (core.js) does not classify this error pattern yet; extend classify, hintFor and learnedRules.'
    }
  }
  if (what === 'description-filled' || what === 'description-from-justification' || what === 'missing:description') {
    return {
      ko: `${target} description을 먼저 짧은 요약으로 쓰게 하고, [auto] 자동 채움 의존도를 줄이세요.`,
      en: `${targetEn} Guide it to write a short summary first and rely less on [auto] filling.`
    }
  }
  if (what.startsWith('missing:') || what.startsWith('empty:')) {
    const field = what.slice(what.indexOf(':') + 1)
    return {
      ko: `${target} '${field}'를 긴 내용보다 먼저 비어 있지 않게 쓰도록 안내와 힌트를 보강하세요.`,
      en: `${targetEn} Ensure non-empty "${field}" is written before long text.`
    }
  }
  if (what.startsWith('enum:') || what === 'sandbox-default-dropped') {
    const field = what === 'sandbox-default-dropped' ? 'sandbox_permissions' : what.slice(5)
    return {
      ko: `${tool}의 '${field}' 허용값 안내를 보강하고 repair.js에서 안전한 기본값 정리가 가능한지 점검하세요.`,
      en: `Clarify allowed options for "${field}" on ${tool} and check whether repair.js can safely normalize harmless defaults.`
    }
  }
  if (what.startsWith('type:') || what.startsWith('parsed:')) {
    const field = what.slice(what.indexOf(':') + 1)
    return {
      ko: `${tool}의 '${field}' 타입 안내를 보강하고 repair.js에서 문자열→값 변환이 빠졌는지 확인하세요.`,
      en: `Clarify the expected type for "${field}" on ${tool} and check type parsing in repair.js.`
    }
  }
  return {
    ko: `${tool}의 '${what}' 반복 원인을 확인해 도구 스키마·안내 또는 tool-arg-hints 코드를 직접 개선하세요.`,
    en: `Inspect "${what}" on ${tool} and fix the underlying tool schema, guidance, or tool-arg-hints code.`
  }
}

/**
 * Summarize mistakes that call for direct code/schema/plugin fixes rather than
 * relying solely on prompt rules or runtime band-aids.
 */
export function diagnoseFindings({ events = [], diagnostics = [], now = new Date(), days = 14, learnThreshold = 2, fixThreshold = FIX_THRESHOLD } = {}) {
  const since = dayOf(new Date(now.getTime() - (days - 1) * DAY_MS))
  const byRow = new Map()
  for (const entry of diagnostics) {
    if (!validDiagnostic(entry) || entry.day < since) continue
    const key = `${entry.tool}\u0000${entry.kind}\u0000${entry.what}`
    const bucket = byRow.get(key) ?? { keys: new Map(), patterns: new Map() }
    const keysLabel = entry.sentKeys.length > 0 ? entry.sentKeys.join(', ') : '(none)'
    bucket.keys.set(keysLabel, (bucket.keys.get(keysLabel) ?? 0) + entry.count)
    if (entry.pattern !== '') bucket.patterns.set(entry.pattern, (bucket.patterns.get(entry.pattern) ?? 0) + entry.count)
    byRow.set(key, bucket)
  }

  const findings = []
  for (const row of tally(events, { now, days })) {
    let status
    if (row.what === 'invalid') status = 'uncategorized'
    else if (row.kind === 'failed' && row.count >= learnThreshold) status = 'recurring-failure'
    else if (row.kind === 'repaired' && row.count >= fixThreshold) status = 'workaround-heavy'
    else continue

    const key = `${row.tool}\u0000${row.kind}\u0000${row.what}`
    const diag = byRow.get(key)
    const top = (map, limit) => map === undefined
      ? []
      : [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([item]) => item)

    findings.push({
      tool: row.tool,
      kind: row.kind,
      what: row.what,
      count: row.count,
      last: row.last,
      status,
      sentKeys: top(diag?.keys, 3),
      patterns: top(diag?.patterns, 2),
      cause: causeOf(row.tool, row.what),
      suggestion: causeOf(row.tool, row.what) === 'model' ? MODEL_HABIT : suggestionFor(row.tool, row.what)
    })
  }

  return findings.sort((a, b) =>
    STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status] ||
    b.count - a.count ||
    b.last.localeCompare(a.last) ||
    a.tool.localeCompare(b.tool)
  )
}

/**
 * Build a concrete prompt that asks a coding agent to fix the root causes
 * directly. Only findings a code change can fix are targets; model habits are
 * listed apart, marked as not to be changed, so the agent does not chase them.
 */
export function buildFixPrompt(findings, { locale = 'en', note = '', statsFilePath = '' } = {}) {
  const ko = locale === 'ko'
  const targets = findings.filter((item) => item.cause !== 'model')
  const habits = findings.filter((item) => item.cause === 'model')
  const lines = ko
    ? [
        '도구 호출 복구 기록(dsh-tool-arg-hints)에 임시 대응이나 프롬프트 규칙만으로 끝내지 말고 코드·스키마를 직접 고쳐야 할 문제가 모였습니다.',
        '아래 진단 항목마다 원인이 된 도구/플러그인 코드(예: dsh-korean의 해당 플러그인 또는 tool-arg-hints의 repair.js·core.js·learn.js)를 찾아 근본 원인을 수정하고 회귀 테스트를 추가한 뒤 검증해 주세요.',
        '(자동 승인 코드나 인자 값 추측은 넣지 마세요.)',
        '',
        '진단 항목:'
      ]
    : [
        'Tool call repair diagnostics (dsh-tool-arg-hints) show recurring issues that need direct code, schema, or plugin fixes rather than prompt-only workarounds.',
        'For each item below, inspect the owning tool/plugin code (or tool-arg-hints repair.js, core.js, learn.js), fix the root cause, add regression tests, and run the test suite.',
        '(Never add auto-approval or invent missing argument values.)',
        '',
        'Findings:'
      ]

  for (const item of targets) {
    const statusText = ko
      ? { uncategorized: '미분류 사각지대', 'recurring-failure': '반복 실패', 'workaround-heavy': '임시 복구 반복' }[item.status]
      : { uncategorized: 'uncategorized gap', 'recurring-failure': 'recurring failure', 'workaround-heavy': 'frequent auto-repair' }[item.status]
    lines.push(`- [${statusText}] ${item.tool} (${item.kind}: ${item.what}, ${item.count}x)`)
    if (item.sentKeys.length > 0) lines.push(`  - ${ko ? '모델이 보낸 키' : 'Sent keys'}: ${item.sentKeys.join(' | ')}`)
    if (item.patterns.length > 0) lines.push(`  - ${ko ? '오류 패턴' : 'Error pattern'}: ${item.patterns.join(' | ')}`)
    lines.push(`  - ${ko ? '개선 방향' : 'Direction'}: ${item.suggestion[ko ? 'ko' : 'en']}`)
  }

  if (habits.length > 0) {
    lines.push('', ko
      ? '고치지 말 것 — 모델 버릇(코드로 못 고침):'
      : 'Do not change — model habits (no code fix removes them):')
    for (const item of habits) lines.push(`- ${item.tool} (${item.kind}: ${item.what}, ${item.count}x)`)
    lines.push(ko
      ? '  - 이 항목들은 DSH 내장 도구라 스키마가 이미 맞고, 자동 수정·오류 안내·프롬프트 규칙으로 줄이고 있어요. 코드·스키마·규칙을 더하지 마세요.'
      : '  - These are built-in DSH tools whose schema is already right; the automatic repair, error hints and prompt rule keep them down. Do not add code, schema changes or rules for them.')
  }

  if (statsFilePath) {
    lines.push('', `${ko ? '참고 기록 파일' : 'Stats file'}: ${statsFilePath}`)
  }
  const extra = String(note ?? '').trim()
  if (extra !== '') {
    lines.push('', `${ko ? '추가 요청' : 'Additional request'}: ${extra}`)
  }
  return lines.join('\n')
}
