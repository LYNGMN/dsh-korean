/**
 * Tool call repair for DSH.
 *
 * 1. Repair: when the model finishes a tool call, the finished tool-call block
 *    (`llm/stream` `block-end`) is checked against that tool's schema from the
 *    same request, and only certain mistakes are fixed (see repair.js). The
 *    host logs, shows, reviews, runs and replays the fixed block, so the record
 *    and what ran never differ, and the conversation stops teaching the broken
 *    shape. Real values the model left out are never made up.
 * 2. Error hints: a call that still fails on its arguments gets a concrete fix
 *    appended (required fields, what was sent, what is missing); the same
 *    mistake twice in a row gets a firmer one.
 * 3. Learning: repairs and failures are counted by tool and field (never
 *    values) in $DSH_HOME/dsh-tool-arg-hints/stats.json. At start, mistakes
 *    seen at least `learnThreshold` times become short prompt rules.
 *    `/tool-repairs` shows the record; `/tool-repairs reset` clears it.
 *
 * Nothing is approved or run by this plugin, and commands are never changed.
 */
import { randomUUID } from 'node:crypto'
import {
  FALLBACK_ORDER,
  SECTION_NAME,
  SECTION_OFFSET,
  classify,
  errorText,
  hintFor,
  mistakeKey,
  normalizeConfig,
  promptText,
  withHint
} from './core.js'
import { createText, registerLocalized } from './host-locale.js'
import { FIX_THRESHOLD, buildFixPrompt, createStore, diagnoseFindings, learnedRules, sentKeysOf, tally } from './learn.js'
import { repairBlock, schemaFor } from './repair.js'

export const name = 'tool-arg-hints'

/** The prompt registry; the model stream and tool events need no service. */
export const inject = ['systemPrompt']

/** Order right after the host's bash section, with a fixed fallback. */
function sectionOrder(systemPrompt) {
  const base = systemPrompt.getSectionOrder?.('TOOL_BASH')
  return Number.isFinite(base) ? base + SECTION_OFFSET : FALLBACK_ORDER
}

/**
 * Pass every chunk through, replacing only a finished tool-call block that
 * needs repair. The host builds the message from `block-end` blocks, so the
 * streamed deltas may stay as the model wrote them.
 */
function rawSentKeys(raw) {
  if (typeof raw !== 'string') return []
  try {
    return sentKeysOf(JSON.parse(raw))
  } catch {
    return []
  }
}

async function* repairStream(tools, next, onRepair, seenSchemas) {
  if (Array.isArray(tools) && seenSchemas !== undefined) {
    for (const tool of tools) {
      if (typeof tool?.name === 'string' && tool.parameters !== undefined) {
        seenSchemas.set(tool.name, tool.parameters)
      }
    }
  }
  for await (const chunk of next()) {
    if (chunk !== null && typeof chunk === 'object' && chunk.type === 'block-end') {
      const repaired = repairBlock(chunk.block, tools)
      if (repaired !== undefined) {
        onRepair?.(repaired.block.name, repaired.changes, { sentKeys: rawSentKeys(chunk.block.arguments) })
        yield { ...chunk, block: repaired.block }
        continue
      }
    }
    yield chunk
  }
}

/** Calls without an agent share one bucket for repeat counting. */
const NO_AGENT = {}

/**
 * Count the same mistake made by the same agent with the same tool:
 * both consecutive repeats (reset on success) and session-wide totals.
 */
function createRepeats() {
  const byAgent = new WeakMap()
  const totalsByAgent = new WeakMap()
  return {
    observe(exec, codes) {
      const agent = exec?.agent ?? NO_AGENT
      const tool = String(exec?.name ?? '')
      let tools = byAgent.get(agent)
      if (tools === undefined) {
        tools = new Map()
        byAgent.set(agent, tools)
      }
      if (codes === undefined) {
        tools.delete(tool)
        return { consecutive: 0, sessionTotal: 0 }
      }
      const key = mistakeKey(exec, codes)
      const last = tools.get(tool)
      const consecutive = last?.key === key ? last.count + 1 : 1
      tools.set(tool, { key, count: consecutive })

      let totals = totalsByAgent.get(agent)
      if (totals === undefined) {
        totals = new Map()
        totalsByAgent.set(agent, totals)
      }
      const sessionTotal = (totals.get(key) ?? 0) + 1
      totals.set(key, sessionTotal)
      return { consecutive, sessionTotal }
    }
  }
}

/** Append the fix to a failed result and record the mistake; pass everything else through. */
async function addHint(exec, result, next, { hints = true, repeats, store, resolveSchema } = {}) {
  const decision = await next()
  if (result?.isError !== true) {
    repeats?.observe(exec, undefined)
    return decision
  }
  const codes = classify(exec, result)
  if (codes === undefined) return decision
  const observed = repeats?.observe(exec, codes)
  const consecutive = observed?.consecutive ?? 1
  const sessionTotal = observed?.sessionTotal ?? 1
  store?.record(String(exec?.name ?? 'unknown'), 'failed', codes, {
    sentKeys: sentKeysOf(exec?.arguments),
    pattern: errorText(result)
  })
  if (!hints) return decision
  if (decision === null || typeof decision !== 'object' || decision.kind !== 'accept') return decision
  if (Object.hasOwn(decision, 'value')) return decision
  const hint = hintFor(exec, result, consecutive, { schema: resolveSchema?.(exec), sessionTotal })
  if (hint === undefined) return decision
  const content = withHint(decision.content ?? result.content, hint)
  if (content === undefined) return decision
  return { ...decision, content }
}

const TEXT = {
  en: {
    commandDescription: 'Show tool calls this plugin repaired or saw fail, learned rules, and code-fix prompts',
    commandHint: '[prompt|fix|reset]',
    off: 'Recording is off (learn: false in this plugin\'s settings).',
    title: 'Tool call repair, last {days} days',
    repaired: 'Repaired automatically: {count}',
    failed: 'Failed on arguments: {count}',
    nothing: 'Nothing yet.',
    active: 'Rules the AI gets now (learned at start):',
    pending: 'Rules for the next start (mistakes seen {threshold}+ times):',
    none: '(none)',
    codeFixes: 'Needs a real code or schema fix (not just a prompt rule):',
    modelHabits: 'Model habits, no code fix (the automatic repair, error hints and rules keep them down):',
    onlyModel: 'Nothing a code fix can remove. These are model habits on built-in DSH tools; another model or a fix on the provider side removes them:',
    fixHint: 'Run /tool-repairs fix to ask the agent here to fix these directly, or /tool-repairs prompt to copy the instructions.',
    nothingToFix: 'Nothing needs a code fix yet (no uncategorized errors or repeated workarounds above threshold).',
    fixStarted: 'Sent {count} diagnostic finding(s) to this chat to investigate and fix directly.',
    fixManual: 'Could not start an agent turn here. Copy this fix prompt into a coding session:',
    fixFailed: 'Could not start the fix turn: {message}',
    file: 'Record: {file}',
    resetHint: '/tool-repairs reset clears the record. Rules leave the prompt at the next start.',
    resetDone: 'Cleared the record. Learned rules leave the prompt at the next start.',
    unknownArg: 'Unknown option "{arg}". Use /tool-repairs, /tool-repairs prompt, /tool-repairs fix, or /tool-repairs reset.',
    statuses: {
      uncategorized: 'uncategorized',
      'recurring-failure': 'recurring failure',
      'workaround-heavy': 'frequent auto-repair'
    },
    labels: {
      'description-filled': 'description filled',
      'description-from-justification': 'justification moved to description',
      'justification-dropped': 'justification removed',
      'justification-lone': 'justification without sandbox_permissions',
      'justification-missing': 'justification missing',
      'justification-empty': 'empty justification',
      'escalation-not-wider': 'unnecessary sandbox_permissions',
      'sandbox-default-dropped': 'default sandbox_permissions removed',
      invalid: 'invalid arguments',
      'parsed:': '{field} parsed from text',
      'dropped:': '{field} removed',
      'missing:': '{field} missing',
      'empty:': '{field} empty',
      'enum:': '{field} invalid option',
      'type:': '{field} wrong type',
      'invalid:': '{field} invalid value',
      'unknown:': '{field} not accepted'
    }
  },
  ko: {
    commandDescription: '복구·실패 기록과 배운 규칙을 보고, 반복 원인의 코드 수정까지 바로 요청해요',
    commandHint: '[prompt|fix|reset]',
    off: '기록이 꺼져 있어요(플러그인 설정 learn: false).',
    title: '도구 호출 복구 기록 (최근 {days}일)',
    repaired: '자동으로 고친 호출 {count}건',
    failed: '인자 오류로 실패한 호출 {count}건',
    nothing: '아직 없어요.',
    active: '지금 AI에게 주는 규칙 (DSH를 켤 때 배운 것):',
    pending: '다음에 켤 때 적용될 규칙 ({threshold}번 이상 반복된 실수):',
    none: '(없음)',
    codeFixes: '프롬프트 임시 대응을 넘어 코드·스키마를 직접 고쳐야 할 항목:',
    modelHabits: '모델 버릇이라 코드로 못 고치는 항목 (자동 수정·오류 안내·규칙으로 줄이는 중):',
    onlyModel: '코드로 원인을 없앨 항목이 없어요. 아래는 DSH 내장 도구에서 나온 모델 버릇이라, 다른 모델을 쓰거나 모델·공급자 쪽에서 고쳐야 없어져요:',
    fixHint: '이 대화에서 바로 고치려면 /tool-repairs fix, 다른 곳에 옮겨 쓰려면 /tool-repairs prompt를 입력하세요.',
    nothingToFix: '아직 코드·스키마를 직접 고쳐야 할 누적 항목이 없어요.',
    fixStarted: '진단 항목 {count}건의 근본 원인 수정을 이 대화 에이전트에 요청했어요.',
    fixManual: '여기서는 바로 대화를 시작할 수 없어요. 아래 수정 지시문을 코딩 세션에 붙여 넣어 주세요:',
    fixFailed: '수정 요청을 보내지 못했어요: {message}',
    file: '기록 파일: {file}',
    resetHint: '/tool-repairs reset으로 기록을 지워요. 배운 규칙은 다음에 켤 때 빠져요.',
    resetDone: '기록을 지웠어요. 배운 규칙은 다음에 DSH를 켤 때 빠져요.',
    unknownArg: '모르는 옵션 "{arg}"예요. /tool-repairs, /tool-repairs prompt, /tool-repairs fix, /tool-repairs reset을 쓰세요.',
    statuses: {
      uncategorized: '미분류 사각지대',
      'recurring-failure': '반복 실패',
      'workaround-heavy': '임시 복구 반복'
    },
    labels: {
      'description-filled': '설명 채움',
      'description-from-justification': 'justification을 설명으로 옮김',
      'justification-dropped': 'justification 뺌',
      'justification-lone': 'sandbox_permissions 없이 justification만 보냄',
      'justification-missing': 'justification 빠짐',
      'justification-empty': '빈 justification',
      'escalation-not-wider': '불필요한 sandbox_permissions',
      'sandbox-default-dropped': '기본 sandbox_permissions 뺌',
      invalid: '인자 오류',
      'parsed:': '{field} 글자열 풀기',
      'dropped:': '{field} 뺌',
      'missing:': '{field} 빠짐',
      'empty:': '{field} 비어 있음',
      'enum:': '{field} 허용값 아님',
      'type:': '{field} 형식 다름',
      'invalid:': '{field} 값 오류',
      'unknown:': '모르는 칸 {field}'
    }
  }
}

/** One record code in the user's language. */
function label(what, locale) {
  const labels = (TEXT[locale] ?? TEXT.en).labels
  if (Object.hasOwn(labels, what)) return labels[what]
  const colon = what.indexOf(':')
  if (colon > 0) {
    const template = labels[what.slice(0, colon + 1)]
    if (template !== undefined) return template.replace('{field}', what.slice(colon + 1))
  }
  return what
}

/** Lines of one kind, grouped by tool: `- bash: description filled 3 · justification removed 1`. */
function groupLines(rows, locale) {
  const byTool = new Map()
  for (const row of rows) {
    const parts = byTool.get(row.tool) ?? []
    parts.push(`${label(row.what, locale)} ${row.count}`)
    byTool.set(row.tool, parts)
  }
  return [...byTool.entries()].map(([tool, parts]) => `- ${tool}: ${parts.join(' · ')}`)
}

function habitLines(habits, locale) {
  return habits.map((item) => `- ${item.tool}: ${label(item.what, locale)} ${item.count}`)
}

function steerMessage(text) {
  return Object.freeze({
    role: 'user',
    id: randomUUID(),
    content: Object.freeze([Object.freeze({ type: 'text', text })]),
    source: Object.freeze({ kind: 'user' })
  })
}

function findingsFor({ store, settings, now }) {
  return diagnoseFindings({
    events: store.events(),
    diagnostics: store.diagnostics?.() ?? [],
    now,
    days: settings.learnWindowDays,
    learnThreshold: settings.learnThreshold,
    fixThreshold: FIX_THRESHOLD
  })
}

/** The `/tool-repairs` report. */
export function report({ store, settings, activeRules, locale, now = new Date(), schemaForTool, t }) {
  const rows = tally(store.events(), { now, days: settings.learnWindowDays })
  const repaired = rows.filter((row) => row.kind === 'repaired')
  const failed = rows.filter((row) => row.kind === 'failed')
  const sum = (list) => list.reduce((total, row) => total + row.count, 0)
  const pending = learnedRules(store.events(), {
    now,
    days: settings.learnWindowDays,
    threshold: settings.learnThreshold,
    max: settings.learnMaxRules,
    schemaForTool
  })
  const findings = findingsFor({ store, settings, now })
  const statuses = (TEXT[locale] ?? TEXT.en).statuses
  const rules = (list) => (list.length > 0 ? list.map((rule) => `- ${rule}`) : [t('none')])
  const lines = [t('title', { days: settings.learnWindowDays })]
  if (rows.length === 0) lines.push(t('nothing'))
  else {
    lines.push(t('repaired', { count: sum(repaired) }), ...groupLines(repaired, locale))
    lines.push(t('failed', { count: sum(failed) }), ...groupLines(failed, locale))
  }
  lines.push('', t('active'), ...rules(activeRules))
  if (pending.join('\n') !== activeRules.join('\n')) {
    lines.push('', t('pending', { threshold: settings.learnThreshold }), ...rules(pending))
  }
  const fixable = findings.filter((item) => item.cause !== 'model')
  const habits = findings.filter((item) => item.cause === 'model')
  if (fixable.length > 0) {
    lines.push('', t('codeFixes'))
    for (const item of fixable) {
      const keys = item.sentKeys.length > 0 ? ` · ${item.sentKeys[0]}` : ''
      lines.push(`- ${item.tool}: ${label(item.what, locale)} ${item.count} (${statuses[item.status]}${keys})`)
    }
    lines.push(t('fixHint'))
  }
  if (habits.length > 0) {
    lines.push('', t('modelHabits'), ...habitLines(habits, locale))
  }
  lines.push('', t('file', { file: store.file }), t('resetHint'))
  return lines.join('\n')
}

export function apply(ctx, config = {}, deps = {}) {
  const settings = normalizeConfig(config)
  if (!settings.enabled) return

  const seenSchemas = new Map()
  const toolsService = () => ctx.get?.('tools')
  const schemaForTool = (tool) => toolsService()?.get?.(tool)?.parameters ?? seenSchemas.get(tool) ?? schemaFor(tool, undefined)
  const resolveSchema = (exec) =>
    exec?.schema?.parameters
    ?? toolsService()?.get?.(exec?.name, exec?.agent, exec?.toolSet)?.parameters
    ?? seenSchemas.get(exec?.name)
    ?? schemaFor(exec?.name, undefined)

  const store = settings.learn ? (deps.store ?? createStore()) : undefined
  const now = deps.now ?? (() => new Date())
  const activeRules = store === undefined
    ? []
    : learnedRules(store.events(), {
        now: now(),
        days: settings.learnWindowDays,
        threshold: settings.learnThreshold,
        max: settings.learnMaxRules,
        schemaForTool
      })
  if (store !== undefined) ctx.effect(() => () => store.flush(), 'tool-arg-hints: save record')

  if (settings.repairArgs) {
    const onRepair = store === undefined ? undefined : (tool, changes, meta) => store.record(tool, 'repaired', changes, meta)
    // global: every agent's model stream (main agent and subagents), like the
    // spare-key failover hook.
    ctx.effect(
      () => ctx.on('llm/stream', (options, next) => repairStream(options?.tools, next, onRepair, seenSchemas), { global: true }),
      'tool-arg-hints: argument repair'
    )
  }

  if (settings.promptGuide) {
    // Read once at start: the prompt stays the same for the whole run.
    ctx.systemPrompt.section({
      name: SECTION_NAME,
      order: sectionOrder(ctx.systemPrompt),
      interpolate: false,
      text: promptText(activeRules)
    })
  }

  if (settings.errorHints || store !== undefined) {
    const repeats = createRepeats()
    const options = { hints: settings.errorHints, repeats, store, resolveSchema }
    ctx.effect(
      () => ctx.on('tools/post-execute', (exec, result, next) => addHint(exec, result, next, options)),
      'tool-arg-hints: error hints'
    )
  }

  const localized = createText(ctx, TEXT)
  if (typeof ctx.inject !== 'function') return
  ctx.inject(['commands'], (scope) => {
    const host = {
      get: (key) => ctx.get?.(key),
      on: (event, listener) => (typeof scope.on === 'function' ? scope.on(event, listener) : ctx.on(event, listener))
    }
    registerLocalized(host, (locale) => scope.commands.register({
      name: 'tool-repairs',
      description: localized('commandDescription', undefined, locale),
      input: { hint: localized('commandHint', undefined, locale) },
      recordInput: false,
      handler: (invocation) => {
        // registerLocalized registers the command again when the language changes.
        const t = (key, params) => localized(key, params, locale)
        const raw = String(invocation?.rawInput ?? '').trim()
        if (store === undefined) return { kind: 'success', text: t('off') }
        if (raw === '') {
          return { kind: 'success', text: report({ store, settings, activeRules, locale, now: now(), schemaForTool, t }) }
        }
        const match = /^(\S+)(?:\s+([\s\S]*))?$/u.exec(raw)
        const sub = match[1].toLowerCase()
        const rest = (match[2] ?? '').trim()
        if (sub === 'reset' && rest === '') {
          store.reset()
          return { kind: 'success', text: t('resetDone') }
        }
        if (sub === 'prompt' || sub === 'fix') {
          const findings = findingsFor({ store, settings, now: now() })
          if (findings.length === 0) return { kind: 'success', text: t('nothingToFix') }
          const fixable = findings.filter((item) => item.cause !== 'model')
          // Model habits alone: nothing for an agent to fix, so nothing is sent.
          if (fixable.length === 0) return { kind: 'success', text: [t('onlyModel'), ...habitLines(findings, locale)].join('\n') }
          const fixPrompt = buildFixPrompt(findings, { locale, note: rest, statsFilePath: store.file })
          if (sub === 'prompt') return { kind: 'success', text: fixPrompt }
          if (typeof invocation?.agent?.steer !== 'function') {
            return { kind: 'success', text: `${t('fixManual')}\n\n${fixPrompt}` }
          }
          try {
            invocation.agent.steer(steerMessage(fixPrompt))
          } catch (error) {
            return { kind: 'error', text: t('fixFailed', { message: error instanceof Error ? error.message : String(error) }) }
          }
          return { kind: 'success', text: t('fixStarted', { count: fixable.length }) }
        }
        return { kind: 'error', text: t('unknownArg', { arg: raw }) }
      }
    }))
  })
}

export const _internals = { addHint, createRepeats, label, repairStream, sectionOrder }
