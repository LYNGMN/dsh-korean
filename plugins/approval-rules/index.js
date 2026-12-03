/**
 * Approval rules for DSH.
 *
 * DSH asks the user once per tool call and keeps no "always allow" for tools.
 * This plugin answers an approval request itself when the call matches a rule
 * the user saved, or the read-only preset, and otherwise lets the ordinary
 * prompt appear. It answers at the approval seam (`approval/request`), so the
 * request and its outcome stay in the session's audit log, Auto review and
 * every other pre-execute listener still run, and both Auto review denials
 * and sandbox escalations are covered.
 *
 * It also adds one permission preset, `ask-risky` ("위험만 묻기"): full access
 * with no model review, where only a call on the danger list is held for
 * approval. The preset row itself is declared in `cordis.patch.yml`.
 *
 * It also lets skills write their own folders under `workspace-write` (see
 * `skill-roots.js`), so running a skill does not ask for an escalation.
 *
 * It never passes a command on the danger list (deletes, pushes to the default
 * branch, merges, deploys, secrets, external writes), and it never answers
 * `rejected`: a call without a matching rule is always the user's decision.
 */
import os from 'node:os'
import path from 'node:path'
import { evaluate, GUARD_PRESET, GUARDED_PRESETS, guardReason, normalizeConfig, normalizeRules, splitCommand, suggestRule, VIBE_PRESET } from './core.js'
import { createText, registerLocalized } from './host-locale.js'
import { createMcpServerResolver } from './mcp-servers.js'
import { createRootSync, readOnlySkillRoots, skillRoots } from './skill-roots.js'
import { loadState, rulesFile, saveState } from './store.js'

const MAX_CALLS = 300
const MAX_RECENT = 10

const DENIED = /^Auto review denied this call(?:\.|: ([\s\S]*))$/u

export const TEXT = Object.freeze({
  en: {
    description: 'Keep allowing approved commands (list, last, add, remove, on, off)',
    hint: '[last [here] | add <command> | remove <number> | on | off]',
    paused: 'Approval rules are paused. Every approval asks you. Turn them back on with /allow on.',
    presetOn: 'Read-only checks (git status/log/diff/fetch, gh pr view, GitHub API GET) pass without asking.',
    presetOff: 'The read-only preset is off.',
    noRules: 'No saved rules yet. After approving a command, run /allow last to keep allowing it.',
    rulesTitle: 'Saved rules:',
    recentTitle: 'Recently asked:',
    scopeAll: 'everywhere',
    scopeIn: 'in {scope}',
    added: 'Saved: commands starting with "{prefix}" ({scope}) no longer ask.',
    exists: 'That rule is already saved.',
    removed: 'Removed rule {number}: "{prefix}".',
    badNumber: 'There is no rule {number}. Run /allow to see the numbers.',
    noLast: 'There is no recent approval to save. Approve a command first.',
    notSavable: 'That command cannot be kept allowed: it is on the always-ask list or is too complex to match safely.',
    danger: '"{prefix}" is on the always-ask list (deletes, pushes to the default branch, merges, deploys, secrets), so it keeps asking.',
    usage: 'Usage: /allow, /allow last [here], /allow add <command>, /allow remove <number>, /allow on, /allow off',
    on: 'Approval rules are on.',
    off: 'Approval rules are paused.',
    outcomeRule: 'passed by rule',
    outcomeUser: 'you allowed',
    outcomeOther: 'not allowed'
  },
  ko: {
    description: '승인한 명령 계속 허용하기 (목록, last, add, remove, on, off)',
    hint: '[last [here] | add <명령> | remove <번호> | on | off]',
    paused: '승인 규칙이 잠시 꺼져 있어요. 모든 승인을 직접 물어봐요. /allow on 으로 다시 켜요.',
    presetOn: '읽기 전용 조회(git status/log/diff/fetch, gh pr view, GitHub API GET)는 묻지 않고 통과해요.',
    presetOff: '읽기 전용 기본 묶음은 꺼져 있어요.',
    noRules: '저장한 규칙이 아직 없어요. 명령을 승인한 뒤 /allow last 를 실행하면 계속 허용돼요.',
    rulesTitle: '저장한 규칙:',
    recentTitle: '최근에 물어본 명령:',
    scopeAll: '모든 폴더',
    scopeIn: '{scope} 안에서',
    added: '저장했어요: "{prefix}"(으)로 시작하는 명령은 {scope} 다시 묻지 않아요.',
    exists: '이미 저장된 규칙이에요.',
    removed: '{number}번 규칙 "{prefix}"을(를) 지웠어요.',
    badNumber: '{number}번 규칙이 없어요. /allow 로 번호를 확인해 주세요.',
    noLast: '저장할 최근 승인이 없어요. 먼저 명령을 승인해 주세요.',
    notSavable: '이 명령은 계속 허용으로 저장할 수 없어요. 항상 묻는 목록에 있거나, 안전하게 비교하기에는 너무 복잡해요.',
    danger: '"{prefix}"은(는) 항상 묻는 목록(삭제, 기본 브랜치 Push, 병합, 배포, 비밀값)에 있어서 계속 물어봐요.',
    usage: '사용법: /allow, /allow last [here], /allow add <명령>, /allow remove <번호>, /allow on, /allow off',
    on: '승인 규칙을 켰어요.',
    off: '승인 규칙을 잠시 껐어요.',
    outcomeRule: '규칙으로 통과',
    outcomeUser: '직접 허용',
    outcomeOther: '허용 안 함'
  }
})

/** Add Korean to Auto review's approval text, which ships without it. */
export function withKorean(decision) {
  if (decision === null || typeof decision !== 'object' || decision.kind !== 'ask') return decision
  const display = decision.displayReason
  if (display === null || typeof display !== 'object' || typeof display.en !== 'string' || typeof display.ko === 'string') return decision
  const match = DENIED.exec(display.en)
  if (match === null) return decision
  const ko = match[1] === undefined ? '자동 검토가 이 호출을 거부했어요.' : `자동 검토가 이 호출을 거부했어요: ${match[1]}`
  return { ...decision, displayReason: { ...display, ko } }
}

function optional(ctx, name) {
  try {
    return typeof ctx?.get === 'function' ? ctx.get(name) : undefined
  } catch {
    return undefined
  }
}

/** The mutable heart of the plugin, separate from DSH wiring so tests can drive it. */
export function createRules({ file, config, resolveMcpServers }) {
  let state = loadState(file)
  const calls = new Map()
  const recent = []

  const persist = () => saveState(file, state)
  const sameRule = (a, b) => a.scope === b.scope && a.prefix.join('\u0000') === b.prefix.join('\u0000')

  return {
    get rules() {
      return state.rules
    },
    get paused() {
      return state.paused
    },
    recent,
    remember(callId, call) {
      if (typeof callId !== 'string') return
      calls.delete(callId)
      calls.set(callId, call)
      if (calls.size > MAX_CALLS) calls.delete(calls.keys().next().value)
    },
    callOf(callId) {
      return calls.get(callId)
    },
    forget(callId) {
      calls.delete(callId)
    },
    note(entry) {
      recent.unshift(entry)
      recent.length = Math.min(recent.length, MAX_RECENT)
    },
    decide(call) {
      if (state.paused) return { allow: false, why: 'paused' }
      const enriched = {
        ...call,
        ...(config.skillReadPreset && call?.readRoots === undefined ? { readRoots: readOnlySkillRoots() } : {}),
        ...(config.allowInstalledMcp && call?.trustedMcpServers === undefined && typeof resolveMcpServers === 'function'
          ? { trustedMcpServers: resolveMcpServers() }
          : {})
      }
      return evaluate(enriched, state.rules, config)
    },
    suggest(call) {
      return suggestRule(call, state.rules, config)
    },
    /** @returns 'added' | 'exists' | 'danger' | 'invalid' */
    add(rule) {
      const [clean] = normalizeRules([rule])
      if (clean === undefined) return 'invalid'
      const probe = { name: 'bash', arguments: { command: clean.prefix.map((word) => `'${word.replace(/'/gu, `'\\''`)}'`).join(' ') } }
      if (!config.allowDangerRules && evaluate(probe, [{ prefix: clean.prefix, scope: '*' }], config).why.startsWith('danger:')) return 'danger'
      if (state.rules.some((seen) => sameRule(seen, clean))) return 'exists'
      state = { ...state, rules: [...state.rules, clean] }
      persist()
      return 'added'
    },
    remove(index) {
      const rule = state.rules[index]
      if (rule === undefined) return undefined
      state = { ...state, rules: state.rules.filter((_, i) => i !== index) }
      persist()
      return rule
    },
    setPaused(paused) {
      state = { ...state, paused }
      persist()
    }
  }
}

async function cwdOf(ctx, exec) {
  try {
    const service = optional(ctx, 'workingDirectory')
    if (exec.agent === undefined || typeof service?.ensure !== 'function') return undefined
    const cwd = await service.ensure(exec.agent, exec.signal)
    return typeof cwd === 'string' ? cwd : undefined
  } catch {
    return undefined
  }
}

/** What the user reads when the vibe-coding or ask-risky preset stops a call. */
const GUARD_LABELS = Object.freeze({
  'system-or-delete': { en: 'it deletes files or changes the system', ko: '파일을 지우거나 시스템을 바꾸는 명령이에요' },
  'outside-workspace': { en: 'it edits a file outside the current workspace', ko: '현재 작업 공간 밖의 파일을 수정해요' },
  'git-push': { en: 'it pushes to the default branch, force-pushes, or names no branch', ko: '기본 브랜치 Push, 강제 Push, 또는 대상 브랜치가 없는 Push예요' },
  'git-history': { en: 'it discards local Git work or history', ko: 'Git 작업이나 기록을 버리는 명령이에요' },
  merge: { en: 'it merges a pull request', ko: 'PR을 병합하는 명령이에요' },
  deploy: { en: 'it deploys or publishes', ko: '배포하거나 공개하는 명령이에요' },
  secret: { en: 'it changes secrets or sign-in', ko: '비밀값이나 로그인을 바꾸는 명령이에요' },
  'secret-file': { en: 'it touches a file that holds secrets', ko: '비밀값이 든 파일을 다뤄요' },
  'external-write': { en: 'it sends data to an outside service', ko: '바깥 서비스로 데이터를 보내요' },
  'mcp-tool': { en: 'it calls a connected outside tool', ko: '연결된 바깥 도구를 불러요' }
})

/** The approval request of a guarded preset for one risky call. */
export function guardAsk(why, preset = GUARD_PRESET) {
  const label = GUARD_LABELS[why] ?? { en: 'it is on the always-ask list', ko: '항상 묻는 목록에 있어요' }
  return {
    kind: 'ask',
    reason: `Approval rules (${preset} preset) held this call: ${label.en}.`,
    displayReason: {
      en: `This call needs your approval: ${label.en}.`,
      ko: `확인이 필요한 호출이에요: ${label.ko}`
    }
  }
}

function presetOf(ctx, exec) {
  try {
    const session = exec?.agent?.session
    if (session === undefined) return undefined
    return optional(ctx, 'permissionPresets')?.current(session)
  } catch {
    return undefined
  }
}

/**
 * Remember the call so the approval seam, which carries no arguments, can find
 * it. Under guarded presets (`vibe-coding`, `ask-risky`), also hold a risky
 * call for approval once every other listener has let it through.
 */
async function observe(ctx, book, config, exec, next, syncRoots, resolveMcpServers) {
  if (syncRoots !== undefined) {
    try {
      syncRoots(exec?.agent?.session)
    } catch {
      // Without the grants the call still runs; it may only ask for an escalation.
    }
  }
  const cwdPromise = cwdOf(ctx, exec)
  if (typeof exec?.callId === 'string') {
    book.remember(exec.callId, { name: exec.name, arguments: exec.arguments, cwd: cwdPromise })
  }
  const decision = withKorean(await next())
  if (decision?.kind === 'ask' && typeof decision.reason === 'string' && decision.reason.startsWith('Auto review was unavailable after ')) {
    book.forget(exec?.callId)
    return decision
  }
  const preset = presetOf(ctx, exec)
  if (decision?.kind !== 'allow' || !GUARDED_PRESETS.includes(preset)) return decision
  const cwd = preset === VIBE_PRESET ? await cwdPromise : undefined
  const home = os.homedir()
  const extraRoots = (config.extraWritableRoots ?? []).map((dir) => (dir === '~' ? home : dir.startsWith('~/') ? `${home}/${dir.slice(2)}` : dir))
  const allowedRoots = preset === VIBE_PRESET
    ? [...(config.skillFolders ? skillRoots() : []), ...extraRoots]
    : []
  const trustedMcpServers = config.allowInstalledMcp && typeof exec?.name === 'string' && exec.name.startsWith('mcp__') && typeof resolveMcpServers === 'function'
    ? resolveMcpServers()
    : undefined
  const why = guardReason({ name: exec.name, arguments: exec.arguments, cwd, allowedRoots, trustedMcpServers, rules: book.rules }, config, preset)
  return why === '' ? decision : guardAsk(why, preset)
}

/** Answer from a rule, or hand the request to the ordinary prompt. */
async function answer(book, logger, req, next) {
  const remembered = typeof req?.callId === 'string' ? book.callOf(req.callId) : undefined
  if (remembered === undefined || remembered.name !== req.toolName) return next()

  const call = { ...remembered, cwd: await remembered.cwd }
  const entry = { call, at: Date.now(), outcome: 'pending' }
  const verdict = book.decide(call)
  if (verdict.allow) {
    entry.outcome = 'rule'
    book.note(entry)
    logger?.info?.(`[dsh-approval-rules] passed by rule: ${req.toolName} ${req.callId}`)
    return 'allowed-once'
  }
  book.note(entry)
  const outcome = await next()
  entry.outcome = outcome
  return outcome
}

function firstLine(call) {
  const command = call?.arguments?.command
  if (typeof command !== 'string') return call?.name ?? ''
  const line = command.trim().split('\n')[0]
  return line.length > 100 ? `${line.slice(0, 99)}…` : line
}

/** `/allow` — list, save, remove and pause rules. */
export function runCommand(book, config, t, rawInput) {
  const words = String(rawInput ?? '').trim().split(/\s+/u).filter(Boolean)
  const scopeText = (scope) => (scope === '*' ? t('scopeAll') : t('scopeIn', { scope }))
  const ok = (text) => ({ kind: 'success', text })
  const fail = (text) => ({ kind: 'error', text })
  const save = (rule) => {
    const prefix = rule.prefix.join(' ')
    const result = book.add(rule)
    if (result === 'added') return ok(t('added', { prefix, scope: scopeText(rule.scope) }))
    if (result === 'exists') return ok(t('exists'))
    if (result === 'danger') return fail(t('danger', { prefix }))
    return fail(t('usage'))
  }

  const [sub, ...rest] = words
  if (sub === undefined) {
    const lines = []
    if (book.paused) lines.push(t('paused'))
    lines.push(config.readOnlyPreset ? t('presetOn') : t('presetOff'))
    if (book.rules.length === 0) lines.push(t('noRules'))
    else {
      lines.push('', t('rulesTitle'))
      book.rules.forEach((rule, i) => lines.push(`${i + 1}. ${rule.prefix.join(' ')} — ${scopeText(rule.scope)}`))
    }
    if (book.recent.length > 0) {
      lines.push('', t('recentTitle'))
      for (const entry of book.recent) {
        const outcome = entry.outcome === 'rule' ? t('outcomeRule') : entry.outcome === 'allowed-once' ? t('outcomeUser') : t('outcomeOther')
        lines.push(`- ${firstLine(entry.call)} (${outcome})`)
      }
    }
    return ok(lines.join('\n'))
  }
  if (sub === 'on' || sub === 'off') {
    book.setPaused(sub === 'off')
    return ok(t(sub))
  }
  if (sub === 'last') {
    const entry = book.recent.find((item) => item.outcome === 'allowed-once')
    if (entry === undefined) return fail(t('noLast'))
    const rule = book.suggest(entry.call)
    if (rule === null) return fail(t('notSavable'))
    if (rest[0] === 'here') {
      const cwd = entry.call.arguments?.workdir ?? entry.call.cwd
      if (typeof cwd === 'string' && path.isAbsolute(cwd)) rule.scope = cwd
    }
    return save(rule)
  }
  if (sub === 'add') {
    const parts = splitCommand(rest.join(' '))
    if (parts === null || parts.length !== 1) return fail(t('usage'))
    return save({ prefix: parts[0], scope: '*' })
  }
  if (sub === 'remove') {
    const number = Number.parseInt(rest[0], 10)
    const rule = Number.isInteger(number) ? book.remove(number - 1) : undefined
    if (rule === undefined) return fail(t('badNumber', { number: rest[0] ?? '' }))
    return ok(t('removed', { number, prefix: rule.prefix.join(' ') }))
  }
  return fail(t('usage'))
}

/** A headless profile has nobody to read a prompt; leave its approvals alone. */
function isHeadless(ctx) {
  const dir = optional(ctx, 'profileContext')?.dir
  return typeof dir === 'string' && path.basename(dir) === 'headless'
}

export function apply(ctx, config = {}) {
  const settings = normalizeConfig(config)
  if (!settings.enabled || isHeadless(ctx)) return

  const resolveMcpServers = settings.allowInstalledMcp ? createMcpServerResolver({ ctx }) : undefined
  const book = createRules({ file: rulesFile(), config: settings, resolveMcpServers })
  const logger = ctx.logger

  // Skill folders are granted per session, right before each call, from what
  // is on disk now: DSH refuses every sandboxed call while a granted folder is
  // missing, so a grant must leave as soon as its folder does.
  // The policy service is looked up at each call: it may not be mounted yet
  // while this plugin is being applied.
  const syncRoots = settings.skillFolders
    ? createRootSync({
        register: (session, dir) => {
          const policy = optional(ctx, 'sandboxPolicy')
          if (typeof policy?.registerWritableRoot !== 'function') throw new Error('sandbox policy is not mounted')
          return policy.registerWritableRoot(session, dir)
        }
      })
    : undefined

  // Installed after Auto review, so this prepended listener wraps it: the call
  // is remembered before the review, and the review's `ask` passes back through.
  ctx.effect(
    () => ctx.on('tools/pre-execute', (exec, next) => observe(ctx, book, settings, exec, next, syncRoots, resolveMcpServers), { prepend: true }),
    'approval-rules: remember calls'
  )
  ctx.effect(
    () => ctx.on('approval/request', (req, next) => answer(book, logger, req, next), { prepend: true }),
    'approval-rules: answer by rule'
  )

  if (typeof ctx.inject === 'function') {
    const t = createText(ctx, TEXT)
    ctx.inject(['commands'], (scope) => {
      // Settings are read from the plugin context; the language listener lives
      // in this scope so it leaves together with the command it re-registers.
      const host = {
        get: (name) => ctx.get(name),
        on: (event, listener) => (typeof scope.on === 'function' ? scope.on(event, listener) : ctx.on(event, listener))
      }
      registerLocalized(host, (locale) => scope.commands.register({
        name: 'allow',
        description: t('description', undefined, locale),
        input: { hint: t('hint', undefined, locale) },
        handler: (invocation) => runCommand(book, settings, t, invocation?.rawInput)
      }))
    })
  }
  return book
}

export const _internals = { observe, answer, presetOf }
