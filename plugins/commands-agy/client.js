/**
 * Browser half of the Antigravity Commands (@dsh-korean/commands-agy).
 *
 * The `/` menu's Antigravity group: plan, goal, requirements interview, boost,
 * teamwork, learn, debug, review agent and deep agent, each with a Korean title, the Antigravity mark and its command
 * name. Picking a row (or typing `/agy-boost` and Space or Enter) puts a command
 * chip in the composer. Space after `/agy` turns it into `/agy-` so the nine rows
 * stay open, and a subcommand or Korean word (`/agy-부스트`, `/agy 계획 …`) names
 * the same command. On send the Host route turns the line into either a
 * built-in `/plan` or `/goal` line, which runs here as that DSH command, or the
 * steering message, which goes into the chat's queue so running work is not
 * interrupted. The commands live here, not in the Host command list, because
 * only a menu source can give its rows an icon and a translated title.
 */
window.__ModuleLoader__.load({
  id: '@dsh-korean/commands-agy',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'agyCommands'
    /** The group heading is the source name as it is (the menu does not translate it). */
    const SOURCE = 'Antigravity'
    const ROUTE = 'api/dsh-agy-commands'
    /** Right after the menu's command group (1), above Search (1.4). */
    const ORDER = 1.3
    /**
     * Menu order; plan and goal take attachments because /plan and /goal do.
     * `words` are what may follow `/agy ` or `/agy-` for the command: the bare
     * subcommand and Korean words, in any GUI language. A word's spaces are optional.
     */
    const COMMANDS = [
      { name: 'agy-plan', key: 'plan', attachments: true, words: ['plan', '계획', '플랜'] },
      { name: 'agy-goal', key: 'goal', attachments: true, words: ['goal', '목표', '골'] },
      { name: 'agy-grill-me', key: 'grill', words: ['grill-me', 'grill', '요구사항 인터뷰', '인터뷰', '요구사항', '그릴미'] },
      { name: 'agy-boost', key: 'boost', words: ['boost', '심층 추론', '심층', '추론', '부스트'] },
      { name: 'agy-teamwork', key: 'teamwork', words: ['teamwork', '팀 프로젝트', '팀워크', '프로젝트', '팀'] },
      { name: 'agy-learn', key: 'learn', words: ['learn', '학습', '배우기'] },
      { name: 'agy-debug', key: 'debug', words: ['debug', '디버깅', '디버그'] },
      { name: 'agy-review-agent', key: 'review', words: ['review-agent', 'review', '코드 리뷰', '리뷰'] },
      { name: 'agy-deepagent', key: 'deepagent', words: ['deepagent', 'deep', '딥 에이전트', '딥'] },
    ]
    const BY_NAME = new Map(COMMANDS.map((command) => [command.name, command]))
    const BASE = 'agy'

    const ko = {
      'plan.label': '계획',
      'plan.description': '조사·합의 뒤 계획 승인을 받고 실행 (/plan)',
      'plan.hint': '[off|메시지]',
      'goal.label': '목표',
      'goal.description': '장기 목표 생성·관리 — /goal과 동일',
      'goal.hint': '[<목표>|clear|edit <목표>|pause|resume]',
      'grill.label': '요구사항 인터뷰',
      'grill.description': '시작 전 요구사항 인터뷰 (한 번에 질문 하나)',
      'grill.hint': '[할 일]',
      'boost.label': '심층 추론',
      'boost.description': '복잡한 작업을 다중 에이전트 오케스트레이터로 처리',
      'boost.hint': '<할 일>',
      'teamwork.label': '팀 프로젝트',
      'teamwork.description': '인터뷰 뒤 다중 에이전트 팀이 명세·구현·검증까지',
      'teamwork.hint': '[할 일]',
      'learn.label': '학습',
      'learn.description': '바로잡힌 점을 규칙·스킬로 남기자고 제안 (승인 뒤 반영)',
      'learn.hint': '[남길 점]',
      'debug.label': '디버깅',
      'debug.description': '디버깅 도움 요청으로 표시해서 보내기',
      'debug.hint': '[문제]',
      'review.label': '코드 리뷰',
      'review.description': '읽기 전용 리뷰 에이전트가 변경을 검증해 보고 (실험)',
      'review.hint': '[대상]',
      'deepagent.label': '딥 에이전트',
      'deepagent.description': '끝까지 검증하는 심층 작업 에이전트에 맡기기 (실험)',
      'deepagent.hint': '<할 일>',
      usage: '/{command} 뒤에 할 일을 적어 주세요.',
      pick: '/agy 뒤에 고를 명령을 적어 주세요: 계획(plan), 목표(goal), 인터뷰(grill-me), 심층 추론(boost), 팀 프로젝트(teamwork), 학습(learn), 디버깅(debug), 코드 리뷰(review-agent), 딥 에이전트(deepagent).',
      missing: '/{command} 명령이 이 세션의 에이전트 프리셋에 없어요. 표준 프리셋으로 바꾼 뒤 다시 해 주세요.',
      attachments: '이 명령은 첨부를 받지 않아요. 첨부를 빼고 다시 보내 주세요.',
      failed: '/{command} 실패: {message}',
    }
    const en = {
      'plan.label': 'Plan',
      'plan.description': 'Research, align and get the plan approved before acting (/plan)',
      'plan.hint': '[off|message]',
      'goal.label': 'Goal',
      'goal.description': 'Create and manage a long-running goal — same as /goal',
      'goal.hint': '[<objective>|clear|edit <objective>|pause|resume]',
      'grill.label': 'Grill me',
      'grill.description': 'Requirements interview before starting (one question at a time)',
      'grill.hint': '[task]',
      'boost.label': 'Boost',
      'boost.description': 'Hand a complex task to the multi-agent orchestrator',
      'boost.hint': '<task>',
      'teamwork.label': 'Teamwork',
      'teamwork.description': 'Interview, then a multi-agent team specs, builds and verifies',
      'teamwork.hint': '[task]',
      'learn.label': 'Learn',
      'learn.description': 'Propose rules or skills from corrections, applied after approval',
      'learn.hint': '[what to keep]',
      'debug.label': 'Debug',
      'debug.description': 'Send the request marked as a call for debugging help',
      'debug.hint': '[problem]',
      'review.label': 'Review agent',
      'review.description': 'A read-only review agent verifies the changes and reports (experimental)',
      'review.hint': '[target]',
      'deepagent.label': 'Deep agent',
      'deepagent.description': 'Hand the task to a deep-work agent that verifies to the end (experimental)',
      'deepagent.hint': '<task>',
      usage: 'Add a task after /{command}.',
      pick: 'Add a command after /agy: plan, goal, grill-me, boost, teamwork, learn, debug, review-agent or deepagent.',
      missing: "/{command} is not available in this session's agent preset. Switch to the standard preset and try again.",
      attachments: 'This command takes no attachments. Remove them and send again.',
      failed: '/{command} failed: {message}',
    }

    // Hangul is compared letter by letter, so a syllable still being typed matches ("팀ㅍ" → 팀 프로젝트).
    const INITIAL = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
    const MEDIAL = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ']
    const FINAL = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
    function fold(value) {
      let out = ''
      for (const ch of String(value ?? '').normalize('NFC').toLowerCase()) {
        const code = ch.codePointAt(0) - 0xac00
        out += code >= 0 && code < 11172 ? INITIAL[Math.floor(code / 588)] + MEDIAL[Math.floor((code % 588) / 28)] + FINAL[code % 28] : ch
      }
      return out
    }
    /** Whether a row's name, any word of its title or the title without spaces holds the query ("팀프" → 팀 프로젝트). */
    function matches(query, ...keys) {
      const q = fold(query).replace(/\s+/gu, '')
      if (q === '') return true
      return keys.flatMap((key) => [key, String(key ?? '').replace(/\s+/gu, ''), ...String(key ?? '').split(/[\s·,()+/]+/u)]).map(fold).some((key) => key !== '' && key.includes(q))
    }

    /** `/agy-boost` (any case) → its command, or undefined for any other token. */
    const commandOfToken = (token) => BY_NAME.get(String(token ?? '').trim().toLowerCase().replace(/^\//u, ''))

    const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
    /** Every command word, longest first so `심층 추론` wins over `심층`, as a pattern whose spaces are optional. */
    const WORDS = COMMANDS
      .flatMap((command) => command.words.map((word) => ({ command, word, pattern: new RegExp(`^${word.split(/\s+/u).map(escapeRegExp).join('\\s*')}(?=\\s|$)`, 'iu') })))
      .sort((a, b) => b.word.length - a.word.length)
    const HEAD = new RegExp(`^/${BASE}(?=[-\\s]|$)`, 'iu')

    /**
     * The command an `/agy` line asks for and the spelling that names it, so the
     * composer can cut the task off after it: `/agy-boost`, `/agy 계획 …`, `/agy-부스트 …`.
     * @returns {{ command: object, spelling: string } | null | undefined} undefined
     * for a line that is not `/agy`, null for `/agy` without a known command.
     */
    function parseLine(line) {
      const text = String(line ?? '').trim()
      const head = HEAD.exec(text)
      if (head === null) return undefined
      const space = text.search(/\s/u)
      const first = space === -1 ? text : text.slice(0, space)
      const exact = commandOfToken(first)
      if (exact !== undefined) return { command: exact, spelling: first }
      let at = head[0].length
      at += text[at] === '-' ? 1 : /^\s*/u.exec(text.slice(at))[0].length
      const rest = text.slice(at)
      for (const { command, pattern } of WORDS) {
        const found = pattern.exec(rest)
        if (found !== null) return { command, spelling: text.slice(0, at + found[0].length) }
      }
      return null
    }
    const messageOf = (error) => (error instanceof Error ? error.message : String(error))

    /** The Antigravity mark (lobe-icons, MIT) as one shape in the text colour, on the menu's 16-unit grid. */
    function AgyIcon({ size = 16, className }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, className, 'aria-hidden': true, focusable: 'false', fill: 'currentColor' },
        h('path', { transform: 'translate(8 8) scale(0.64) translate(-12 -12)', d: 'M21.751 22.607c1.34 1.005 3.35.335 1.508-1.508C17.73 15.74 18.904 1 12.037 1 5.17 1 6.342 15.74.815 21.1c-2.01 2.009.167 2.511 1.507 1.506 5.192-3.517 4.857-9.714 9.715-9.714 4.857 0 4.522 6.197 9.714 9.715z' }))
    }

    async function postPrepare(body) {
      const response = await fetch(`${ROUTE}/prepare`, {
        method: 'POST',
        cache: 'no-store',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      const value = await response.json().catch(() => null)
      if (!response.ok || value === null) throw new Error(value?.error ?? `HTTP ${response.status}`)
      return value
    }

    /**
     * The `/` menu's Antigravity group.
     * @param {{ t: Function, prepare: (body: object) => Promise<any>,
     *   execute: (sessionId: string, line: string, attachments: any[]) => Promise<any>,
     *   send: (sessionId: string, text: string) => Promise<void> }} deps
     */
    function createSource({ t, prepare, execute, send }) {
      const rowOf = (command) => ({
        name: command.name,
        label: t(`${command.key}.label`),
        description: t(`${command.key}.description`),
        hint: t(`${command.key}.hint`),
        icon: AgyIcon,
      })

      /** Run a prepared built-in line the way the menu runs a Host command: only an error with attachments stays. */
      async function runLine(session, command, line, attachments) {
        const result = await execute(session.sessionId, line, attachments)
        if (result?.ok !== true) return { kind: 'error', text: t('failed', { command: command.name, message: result?.error?.message ?? 'refused' }) }
        if (result.value === undefined) return { kind: 'error', text: t('missing', { command: line.slice(1).split(/\s/u)[0] }) }
        if (attachments.length > 0 && result.value.result?.kind === 'error') return { kind: 'error', text: result.value.result.text }
        return { kind: 'success' }
      }

      /** `spelling` is what the draft names the command with (`/agy 계획`); a chip made by Space shows the command's own name. */
      const claimFor = (session, command, spelling = `/${command.name}`) => ({
        name: command.name,
        token: `${spelling} `,
        hint: t(`${command.key}.hint`),
        ...(command.attachments === true ? { attachments: true } : {}),
        async submit(args, _actx, attachments) {
          const list = Array.isArray(attachments) ? attachments : []
          if (command.attachments !== true && list.length > 0) return { kind: 'error', text: t('attachments') }
          let prepared
          try {
            prepared = await prepare({ command: command.name, args: String(args ?? '') })
          } catch (error) {
            return { kind: 'error', text: t('failed', { command: command.name, message: messageOf(error) }) }
          }
          if (prepared?.ok !== true) return { kind: 'error', text: t('usage', { command: command.name }) }
          try {
            if (typeof prepared.line === 'string') return await runLine(session, command, prepared.line, list)
            await send(session.sessionId, prepared.prompt)
            return { kind: 'success' }
          } catch (error) {
            return { kind: 'error', text: t('failed', { command: command.name, message: messageOf(error) }) }
          }
        },
      })

      const claimOfToken = (session, token) => {
        const command = commandOfToken(token)
        return command === undefined ? undefined : claimFor(session, command)
      }

      return {
        trigger: '/',
        name: SOURCE,
        order: ORDER,
        async candidates(_session, { query, position, signal }) {
          if (position !== 'leading' || signal?.aborted) return []
          const text = String(query ?? '')
          const label = (command) => t(`${command.key}.label`)
          const short = (command) => command.name.slice(BASE.length + 1)
          // `/agy-` (what Space after /agy leaves) lists all nine; what follows filters by subcommand or Korean word.
          const found = text.toLowerCase().startsWith(BASE)
            ? COMMANDS.filter((command) => matches(text.slice(BASE.length).replace(/^-/u, ''), short(command), label(command), ...command.words))
            : COMMANDS.filter((command) => matches(text, command.name, short(command), label(command), SOURCE, ...command.words))
          return found.map(rowOf)
        },
        onPick({ candidate, session }) {
          const claim = claimOfToken(session, candidate.name)
          return claim === undefined ? undefined : { claim }
        },
        matchSpace(session, token) {
          const typed = String(token ?? '').trim()
          // The menu closes at a space, so Space after /agy becomes /agy- and keeps the list open.
          if (typed.toLowerCase() === `/${BASE}`) return { text: `/${BASE}-`, continue: true }
          const parsed = parseLine(typed)
          if (parsed == null || parsed.spelling !== typed) return undefined
          return { claim: claimFor(session, parsed.command) }
        },
        async matchEnter(session, line, _signal, envelope) {
          const parsed = parseLine(line)
          if (parsed === undefined) return undefined
          if (parsed === null) throw new Error(t('pick'))
          if (parsed.command.attachments !== true && (envelope?.attachments ?? 0) > 0) throw new Error(t('attachments'))
          return { claim: claimFor(session, parsed.command, parsed.spelling) }
        },
        async matchClaim(session, token) {
          const parsed = parseLine(token)
          if (parsed == null || parsed.spelling !== String(token ?? '').trim()) return undefined
          return claimFor(session, parsed.command, parsed.spelling)
        },
      }
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { en, ko }), 'agy-commands: dictionaries')
      const t = ctx.locale.bind(NS)
      const send = async (sessionId, text) => {
        const session = ctx.sessions.binding(sessionId)?.session
        if (session === undefined) throw new Error('no session')
        const result = await session.prompt([{ type: 'text', text }], 'queue')
        if (result?.ok === false) throw new Error(result.error?.message ?? 'refused')
      }
      const execute = (sessionId, line, attachments) => ctx.remote.commands.execute(sessionId, line, attachments)
      const source = createSource({ t, prepare: postPrepare, execute, send })
      ctx.effect(() => ctx.inputTriggers.registerSource(source), 'agy-commands: / source')
    }
    // For the tests: the pure parts of the group.
    apply.testing = { createSource, matches, commandOfToken, COMMANDS, dictionaries: { en, ko } }

    return { inject: ['locale', 'remote', 'remote.commands', 'sessions', 'inputTriggers'], apply }
  },
})
