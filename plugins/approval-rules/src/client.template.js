// DSH 승인 창에 "항상 허용" 버튼을 더하는 화면 쪽 번들.
// 이 파일(lib/client.js)은 scripts/build.mjs가 src/client.template.js와 core.js로 만든다. 직접 고치지 않는다.
window.__ModuleLoader__.load({
  id: '@dsh-korean/approval-rules',
  factory(require) {
    __PURE__

    const CLIENT_CONFIG = normalizeConfig()

    /** The bash command of a started tool call, read the way DSH's own approval detail reads it. */
    function commandOf(snapshot, callId) {
      try {
        for (const node of snapshot.nodes.values()) {
          const root = node.kind === 'tool-call' ? node.data.root : undefined
          if (root === undefined || root.callId !== callId || 'kind' in root || root.phase !== 'start') continue
          if (root.name !== 'bash') return undefined
          const command = JSON.parse(root.argsRaw).command
          return typeof command === 'string' && command.length > 0 ? command : undefined
        }
      } catch {
        // An unreadable call simply gets no "always allow" button.
      }
      return undefined
    }

    /** The rule an "always allow" click would save, as command words, or undefined. */
    function ruleFor(command) {
      if (command === undefined) return undefined
      const rule = suggestRule({ name: 'bash', arguments: { command } }, [], CLIENT_CONFIG)
      if (rule === null) return undefined
      // The words travel inside a slash command; keep to ones that need no quoting.
      return rule.prefix.every((word) => /^[\w@.:/+=-]+$/u.test(word)) ? rule.prefix : undefined
    }

    const ESCALATION = /^Allow this operation with (\S+) permissions: ([\s\S]*)$/u
    const MODE_KO = { 'danger-full-access': '전체 접근', 'workspace-write': '작업 공간 쓰기', 'read-only': '읽기 전용', 'vibe-coding': '바이브 코딩', 'ask-risky': '위험만 묻기' }

    /** DSH's sandbox-escalation prompt ships without Korean; add it and keep the agent's own reason. */
    function withKoreanTitle(display) {
      if (typeof display.ko === 'string' || typeof display.en !== 'string') return display
      const match = ESCALATION.exec(display.en)
      if (match === null) return display
      return { ...display, ko: `${MODE_KO[match[1]] ?? match[1]} 권한으로 이 명령을 실행해도 될까요? ${match[2]}` }
    }

    /**
     * The stock approval card with one more button. Everything else — title,
     * command detail, keys, allow once, reject — is DSH's own card.
     */
    function ApprovalRulesPanel(props) {
      const approval = props.matched
      const command = props.useChat((snapshot) => commandOf(snapshot, approval.callId))
      const prefix = ruleFor(command)
      const reason = approval.displayReason === undefined ? approval.reason : props.resolveText(withKoreanTitle(approval.displayReason))
      const input = {
        requestKey: approval.key,
        title: reason ?? props.resolveText({
          en: `The ${approval.toolName} tool asks to run with more access`,
          ko: `${approval.toolName} 도구가 권한 상승 실행을 요청해요`
        }),
        callId: approval.callId,
        canAnswer: () => approval.answerable,
        onAllow: () => approval.answer('allowed-once'),
        onReject: () => approval.answer('rejected')
      }
      if (prefix !== undefined) {
        const shown = prefix.join(' ')
        input.description = props.resolveText({
          en: `"Always allow" stops asking for commands that start with ${shown}. See them with /allow.`,
          ko: `"항상 허용"을 누르면 ${shown}(으)로 시작하는 명령은 다시 묻지 않아요. /allow 로 확인하고 지울 수 있어요.`
        })
        input.onAlways = async () => {
          // Answer first: the waiting call must never depend on the rule being saved.
          await approval.answer('allowed-once')
          props.saveRule(approval.sessionId, shown)
        }
      }
      return props.renderFactorySlot('conversation.approval.card', input)
    }

    /** Take over only bash approvals; everything else stays with DSH's own panel. */
    function selectApproval(owner) {
      try {
        const pending = owner?.pendingInteraction
        if (pending?.kind !== 'approval' || pending.toolName !== 'bash') return null
        if (typeof pending.callId !== 'string' || typeof pending.answer !== 'function') return null
        return pending
      } catch {
        return null
      }
    }

    // ---- 플러그인 권한("바이브 코딩", "위험만 묻기")의 메뉴 아이콘 ----
    // DSH의 권한 메뉴는 자기 프리셋 넷에만 아이콘을 그린다. 이 플러그인이 더한 프리셋에는
    // 아이콘 자리가 없어서, 메뉴 줄과 입력창 단추가 그려진 뒤에 같은 모양의 아이콘을 끼워 넣는다.
    const PRESET_LABEL = '위험만 묻기'
    const VIBE_LABEL = '바이브 코딩'
    const ICON_MARK = 'data-approval-rules-icon'
    const SHIELD_KEY = 'dsh-approval-rules:shield'
    const SVG_NS = 'http://www.w3.org/2000/svg'
    // 옆 아이콘의 방패 선을 아직 못 읽었을 때 쓰는 자체 방패(16칸).
    const OWN_SHIELD = 'M8 1.95C8.45 1.95 8.9 2.03 9.33 2.19L13.9 3.9V7.1C13.9 11.5 10.6 13.55 8 14.55C5.4 13.55 2.1 11.5 2.1 7.1V3.9L6.67 2.19C7.1 2.03 7.55 1.95 8 1.95Z'
    // 방패 안의 물음표("위험만 묻기"): 갈고리와 점. 옆의 느낌표 아이콘과 같은 굵기(1)와 높이에 맞췄다.
    const QUESTION_HOOK = 'M6.3 6.5C6.3 5.55 7.05 4.85 8 4.85C8.95 4.85 9.7 5.5 9.7 6.4C9.7 7.75 8 7.75 8 9.4'
    const QUESTION_DOT = 'M8 10.81V11.81'
    // 방패 안의 번개("바이브 코딩"): 빠른 개발과 보호 경계를 함께 나타낸다.
    const BOLT_PATH = 'M8.7 4.7L5.8 8.3H8.1L7.3 11.5L10.2 7.9H7.9L8.7 4.7Z'
    const PRESET_GLYPHS = Object.freeze({
      [VIBE_LABEL]: [[BOLT_PATH, true]],
      [PRESET_LABEL]: [[QUESTION_HOOK, true], [QUESTION_DOT, false]]
    })
    const PRESET_LABELS = Object.freeze(Object.keys(PRESET_GLYPHS))

    function storedShield(view) {
      try {
        const value = view.localStorage.getItem(SHIELD_KEY)
        return typeof value === 'string' && /^M[\d\s.,MLCVHZ-]+Z$/u.test(value) ? value : undefined
      } catch {
        return undefined
      }
    }

    /** The shield outline of DSH's own permission icons, read from a neighbouring menu row. */
    function neighbourShield(menu, view) {
      const paths = menu === null ? [] : menu.querySelectorAll('[class*="itemIcon"] svg[viewBox="0 0 16 16"] path:first-child')
      for (const path of paths) {
        const d = path.getAttribute('d') ?? ''
        // Outline icons only: the selected-looking filled variants draw with fill, not stroke.
        if (path.getAttribute('stroke') !== 'currentColor' || !d.endsWith('Z')) continue
        try {
          view.localStorage.setItem(SHIELD_KEY, d)
        } catch {
          // Without storage the outline is simply read again next time.
        }
        return d
      }
      return undefined
    }

    function presetIcon(doc, shield, glyphs) {
      const svg = doc.createElementNS(SVG_NS, 'svg')
      for (const [name, value] of [['width', '16'], ['height', '16'], ['viewBox', '0 0 16 16'], ['fill', 'none'], ['aria-hidden', 'true'], ['stroke-width', '1']]) {
        svg.setAttribute(name, value)
      }
      for (const [d, round] of [[shield, false], ...glyphs]) {
        const path = doc.createElementNS(SVG_NS, 'path')
        path.setAttribute('d', d)
        path.setAttribute('stroke', 'currentColor')
        path.setAttribute('stroke-linejoin', 'round')
        if (round) path.setAttribute('stroke-linecap', 'round')
        svg.appendChild(path)
      }
      return svg
    }

    /** Give every visible custom preset label its icon, and take back icons whose label changed. */
    function decoratePresetIcons(doc, view) {
      for (const stale of doc.querySelectorAll(`[${ICON_MARK}]`)) {
        const label = stale.nextElementSibling
        const current = label === null ? '' : label.textContent.trim()
        if (stale.getAttribute(ICON_MARK) !== current || PRESET_GLYPHS[current] === undefined) stale.remove()
      }
      for (const label of doc.querySelectorAll('[class*="triggerLabel"], [class*="itemLabel"]')) {
        const text = label.textContent.trim()
        const glyphs = PRESET_GLYPHS[text]
        if (glyphs === undefined) continue
        const holder = label.parentElement
        if (holder === null || holder.querySelector(`[${ICON_MARK}], [class*="triggerIcon"], [class*="itemIcon"]`) !== null) continue
        const inMenu = /itemLabel/u.test(label.className)
        const menu = inMenu ? holder.parentElement?.parentElement ?? null : null
        const sibling = menu?.querySelector('[class*="itemIcon"]') ?? null
        const span = doc.createElement('span')
        span.setAttribute(ICON_MARK, text)
        span.setAttribute('aria-hidden', 'true')
        if (inMenu && sibling === null) continue
        span.className = inMenu ? sibling.className : label.className.replace('triggerLabel', 'triggerIcon')
        span.appendChild(presetIcon(doc, neighbourShield(menu, view) ?? storedShield(view) ?? OWN_SHIELD, glyphs))
        holder.insertBefore(span, label)
      }
    }

    /** Keep the icons in place as DSH redraws its menus. */
    function watchPresetIcons(view) {
      const doc = view.document
      let queued = false
      const run = () => {
        queued = false
        try {
          decoratePresetIcons(doc, view)
        } catch {
          // A menu without its icon is still a working menu.
        }
      }
      const observer = new view.MutationObserver(() => {
        if (queued) return
        queued = true
        view.requestAnimationFrame(run)
      })
      observer.observe(doc.body, { childList: true, subtree: true, characterData: true })
      run()
      return () => observer.disconnect()
    }

    // ── `/` 메뉴 줄 모양과 새 세션의 결과 ─────────────────────────
    // DSH는 기본 명령 줄에만 아이콘과 번역 이름을 준다. Host 명령 줄은 `/` 메뉴의 `command` 공급원
    // 후보를 감싸 붙인다. 메시지를 보내기 전인 새 세션에는 DSH가 명령 기록 줄을 그리지 않으므로,
    // 그때만 결과를 입력창 알림으로 보인다. 알림 칸은 줄바꿈을 무시하므로 줄마다 끊어 보이게 한다.
    // 키트 플러그인마다 같은 코드를 둔다(플러그인끼리 코드를 나눠 쓰지 않는다).
    const CORDIS_ORIGINAL = Symbol.for('cordis.original')
    const NOTICE_LINES_CSS = '[role="status"][class$="_notice"]{white-space:pre-line}'

    /** Whether a typed menu query names the row by one of its non-ASCII words ("모델", "승인"). */
    function namesRow(query, words) {
      const fold = (value) => String(value ?? '').normalize('NFC').toLowerCase().replace(/\s+/gu, '')
      const q = fold(query)
      if (q === '' || !/[^\x00-\x7f]/u.test(q)) return false
      return words.map(fold).some((word) => word !== '' && word.includes(q))
    }

    /**
     * Give one Host command row of the `/` command source its icon and title.
     * The wrapper stays in place if another plugin wrapped the source after it,
     * but stops changing rows once disposed.
     * @param {{ command: string, label: () => string, words: () => string[], icon: Function }} face
     */
    function wrapCommandRow(service, face) {
      const target = service?.[CORDIS_ORIGINAL] ?? service
      if (target === null || typeof target !== 'object') return () => {}
      let active = true
      const wrapped = new Map()
      const dress = (row) => (row?.name === face.command ? { ...row, label: face.label(), icon: face.icon } : row)
      const patch = (source) => {
        if (source?.trigger !== '/' || source.name !== 'command' || typeof source.candidates !== 'function') return
        if (wrapped.has(source) || Object.isFrozen(source)) return
        const original = source.candidates
        const wrapper = async (session, request) => {
          const rows = await original.call(source, session, request)
          if (!active || !Array.isArray(rows)) return rows
          if (rows.some((row) => row?.name === face.command) || request?.position !== 'leading' || !namesRow(request?.query, [face.label(), ...face.words()])) return rows.map(dress)
          // A translated title is not in the source's own name search: add the row from the full list.
          const all = await original.call(source, session, { ...request, query: '' })
          const row = Array.isArray(all) ? all.find((candidate) => candidate?.name === face.command) : undefined
          return row === undefined ? rows.map(dress) : [...rows.map(dress), dress(row)]
        }
        wrapped.set(source, { original, wrapper })
        source.candidates = wrapper
      }
      for (const source of target.live?.sources ?? []) patch(source)
      const register = target.registerSource
      const own = Object.prototype.hasOwnProperty.call(target, 'registerSource')
      let registerWrapper
      if (typeof register === 'function') {
        registerWrapper = function (source, ...rest) {
          if (active) patch(source)
          return register.call(this, source, ...rest)
        }
        target.registerSource = registerWrapper
      }
      return () => {
        active = false
        if (registerWrapper !== undefined && target.registerSource === registerWrapper) {
          if (own) target.registerSource = register
          else delete target.registerSource
        }
        for (const [source, { original, wrapper }] of wrapped) if (source.candidates === wrapper) source.candidates = original
        wrapped.clear()
      }
    }

    /** Show a command result as the composer notice, only in a Session that has no turn yet. */
    function showInBlankSession(sessions, sessionId, result) {
      if (typeof result?.text !== 'string' || result.text === '') return false
      try {
        if (sessions?.binding?.(sessionId)?.session?.getSnapshot?.()?.blank !== true) return false
        const actx = sessions.scope?.(sessionId)
        const input = actx?.get?.('conversation')?.input?.for?.(actx)
        if (typeof input?.notify !== 'function') return false
        input.notify(result.kind === 'error' ? 'error' : 'info', result.text)
        return true
      } catch {
        return false
      }
    }

    /** Row face, blank-Session results and multi-line notices for one Host command. */
    function installCommandFace(ctx, face) {
      if (typeof ctx.inject !== 'function') return
      ctx.inject(['inputTriggers'], (scope) => {
        scope.effect(() => wrapCommandRow(scope.inputTriggers, face), `${face.command}: / menu row`)
      })
      ctx.inject(['sessions'], (scope) => {
        // A line sent through DSH's own command path reports here once the Host ran it.
        scope.effect(() => scope.on('command/executed', (sessionId, name, result) => {
          if (name === face.command) showInBlankSession(scope.sessions, sessionId, result)
        }), `${face.command}: result in a blank session`)
      })
      ctx.effect(() => {
        if (typeof document === 'undefined') return () => {}
        const tag = document.createElement('style')
        tag.dataset.dshNoticeLines = face.command
        tag.textContent = NOTICE_LINES_CSS
        document.head.appendChild(tag)
        return () => tag.remove()
      }, `${face.command}: notice lines`)
    }

    const h = require('react').createElement
    /** `/allow` 줄의 Lucide `check-check`(ISC). 메뉴 16칸, 보이는 선 굵기 1. */
    function AllowIcon({ size = 16, className }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, className, 'aria-hidden': true, focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 1.389, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('g', { transform: 'translate(8 8) scale(0.72) translate(-12.37 -12.31)' },
          h('path', { d: 'M18 6 7 17l-5-5' }),
          h('path', { d: 'm22 10-7.5 7.5L13 16' })))
    }
    const ALLOW_FACE = { en: 'Approval Rules', ko: '승인 규칙' }
    const ALLOW_WORDS = ['승인 규칙', '승인', '허용', '항상 허용']

    return {
      inject: ['slots', 'locale', 'remote', 'remote.commands'],
      apply(ctx, config = {}) {
        if (config.enabled === false) return
        installCommandFace(ctx, { command: 'allow', label: () => ctx.locale.resolveText(ALLOW_FACE), words: () => ALLOW_WORDS, icon: AllowIcon })
        if (config.presetIcon !== false && typeof window.MutationObserver === 'function') {
          const stop = watchPresetIcons(window)
          if (typeof ctx.effect === 'function') ctx.effect(() => stop, 'approval-rules: preset icon')
        }
        if (config.alwaysButton === false) return
        const commands = ctx.remote.commands
        const saveRule = (sessionId, shown) => {
          Promise.resolve()
            .then(() => commands.execute(sessionId, `/allow add ${shown}`, []))
            .catch(() => {})
        }
        ctx.slots.inject('conversation.composer', () => ctx.slots.register({
          name: 'conversation.composer',
          priority: 0,
          select: selectApproval,
          inject: () => ({ resolveText: (text) => ctx.locale.resolveText(text), saveRule })
        }, ApprovalRulesPanel))
      },
      _internals: { AllowIcon, wrapCommandRow, showInBlankSession, ApprovalRulesPanel, selectApproval, ruleFor, commandOf, decoratePresetIcons, PRESET_LABEL, VIBE_LABEL, PRESET_LABELS, withKoreanTitle }
    }
  }
})
