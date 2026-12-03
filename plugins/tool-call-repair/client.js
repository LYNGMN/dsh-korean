// 도구 호출 복구 — 화면 쪽. `/` 메뉴의 `/tool-repairs` 줄에 렌치 아이콘과 "도구 복구" 이름을 붙이고,
// 메시지를 보내기 전인 새 세션에서도 결과가 보이게 한다. 복구 자체는 호스트(index.js)가 한다.
window.__ModuleLoader__.load({
  id: '@dsh-korean/tool-call-repair',
  factory(require) {
    const h = require('react').createElement

    // ── `/` 메뉴 줄 모양과 새 세션의 결과 ─────────────────────────
    // DSH는 기본 명령 줄에만 아이콘과 번역 이름을 준다. Host 명령 줄은 `/` 메뉴의 `command` 공급원
    // 후보를 감싸 붙인다. 메시지를 보내기 전인 새 세션에는 DSH가 명령 기록 줄을 그리지 않으므로,
    // 그때만 결과를 입력창 알림으로 보인다. 알림 칸은 줄바꿈을 무시하므로 줄마다 끊어 보이게 한다.
    // 키트 플러그인마다 같은 코드를 둔다(플러그인끼리 코드를 나눠 쓰지 않는다).
    const CORDIS_ORIGINAL = Symbol.for('cordis.original')
    const NOTICE_LINES_CSS = '[role="status"][class$="_notice"]{white-space:pre-line}'

    /** Whether a typed menu query names the row by one of its non-ASCII words ('모델', '승인'). */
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

    /** Lucide `wrench` (ISC) moved to the 16-unit menu grid with a 1-unit line, like DSH menu icons. */
    function RepairsIcon({ size = 16, className }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, className, 'aria-hidden': true, focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 1.351, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('g', { transform: 'translate(8 8) scale(0.74) translate(-12.76 -11.24)' },
          h('path', { d: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z' })))
    }
    const REPAIRS_FACE = {
      en: 'Tool repairs',
      ko: '도구 복구',
      zh: '工具修复',
      ja: 'ツール修復',
      es: 'Reparación de herramientas',
      fr: 'Réparation d’outils',
      de: 'Werkzeug-Reparatur',
      ru: 'Исправление вызовов',
      pt: 'Reparo de ferramentas'
    }
    const REPAIRS_WORDS = ['도구 복구', '도구 호출 복구', '복구', '도구', '工具修复', 'ツール修復']

    function apply(ctx) {
      installCommandFace(ctx, {
        command: 'tool-repairs',
        label: () => ctx.locale.resolveText(REPAIRS_FACE),
        words: () => REPAIRS_WORDS,
        icon: RepairsIcon,
      })
    }
    apply.testing = { RepairsIcon, wrapCommandRow, showInBlankSession, namesRow }

    return { inject: ['locale'], apply }
  },
})
