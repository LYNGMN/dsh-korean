// DSH Desktop 입력창 Enter 설정의 화면 쪽 번들.
// 이 파일(lib/client.js)은 scripts/build.mjs가 src/client.template.js·src/*.js·src/style.css로 만든다. 직접 고치지 않는다.
window.__ModuleLoader__.load({
  id: '@dsh-korean/input-enter-keys',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState, useId } = React
    const VERSION = "1.2.0"
    const STYLE_TEXT = "/* 일반 설정의 \"Enter를 누르면\" 줄. DSH 설정 줄과 같은 색 토큰을 쓰고, 토큰이 없으면 괄호 안 값으로 그린다. */\n.dek-row {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 12px 16px;\n  padding: 16px 0;\n  border-bottom: 0.5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.08));\n  word-break: keep-all;\n  overflow-wrap: break-word;\n}\n.dek-text {\n  flex: 1 1 240px;\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n.dek-title {\n  font-size: 14px;\n  line-height: 22px;\n  color: var(--dsw-alias-label-primary, #1f2329);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.dek-desc {\n  font-size: 12px;\n  line-height: 18px;\n  color: var(--dsw-alias-label-tertiary, #646a73);\n  text-wrap: pretty;\n}\n.dek-line { display: block; }\n\n/* 두 칸 고르기. 진짜 라디오 버튼이라 화살표 키·화면 읽기가 그대로 된다. */\n.dek-segment {\n  flex: none;\n  display: inline-grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 2px;\n  padding: 2px;\n  border-radius: var(--dsw-radius-md, 10px);\n  background: var(--dsw-alias-bg-module-platform, rgba(0, 0, 0, 0.05));\n}\n.dek-option {\n  position: relative;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 88px;\n  height: 40px;\n  padding: 0 12px;\n  box-sizing: border-box;\n  border-radius: calc(var(--dsw-radius-md, 10px) - 2px);\n  font-size: 14px;\n  line-height: 22px;\n  color: var(--dsw-alias-label-secondary, #646a73);\n  white-space: nowrap;\n  cursor: pointer;\n  user-select: none;\n}\n.dek-radio {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  margin: 0;\n  opacity: 0;\n  cursor: pointer;\n}\n.dek-option:has(.dek-radio:checked) {\n  color: var(--dsw-alias-label-primary, #1f2329);\n  background: var(--dsw-alias-bg-base, #ffffff);\n  box-shadow: 0 0 0 0.5px var(--dsw-elevation-stroke-color, rgba(0, 0, 0, 0.12)), 0 1px 2px rgba(0, 0, 0, 0.06);\n}\n.dek-option:has(.dek-radio:focus-visible) {\n  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, #3f77d8);\n  outline-offset: 1px;\n}\n@media (hover: hover) {\n  .dek-option:not(:has(.dek-radio:checked)):hover {\n    background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, 0.04));\n  }\n}\n\n/* 좁은 설정 창: 고르기를 설명 아래 줄로 내린다. */\n@media (max-width: 520px) {\n  .dek-segment { width: 100%; }\n  .dek-option { min-width: 0; }\n}"

    const ENTER_KEY_MODES = ['send', 'newline']
    const DEFAULT_ENTER_KEY = 'send'
    const STORAGE_KEY = 'dsh-enter-keys:enterKey'
    
    const REPLAY_DELAY_MS = 30
    const FOLLOW_UP_MS = 100
    const ARM_MS = 1000
    
    const HANGUL = /[ᄀ-ᇿ㄰-㆏ꥠ-꥿가-힣ힰ-퟿]/
    const MODIFIER_KEYS = new Set(['Meta', 'Control', 'Shift', 'Alt', 'AltGraph'])
    
    const STEER_LABEL = /^(?:steer message|끼어들기로 보내기|插队发送|插隊發送|插话发送|実行中の指示にメッセージを追加|Redirigir mensaje|Guider avec ce message|Mit Nachricht lenken|Направить сообщение|Orientar com mensagem)$/i
    const QUEUE_LABEL = /^(?:queue message|대기열에 추가|加入队列|加入佇列|排队发送|メッセージをキューに追加|mensaje de cola|Message de file d'attente|Warteschlangennachricht|Сообщение в очереди|Mensagem de fila)$/i
    const STOP_LABEL = /^(?:stop generating|생성 중지|停止生成|生成を停止|Detener generación|Arrêter la génération|Generierung stoppen|Остановить генерацию|Parar geração)$/i
    
    const SUPPORTED_LOCALES = ['ko', 'en', 'zh', 'ja', 'es', 'fr', 'de', 'ru', 'pt']
    
    function normalizeEnterLocale(locale) {
      const raw = String(locale ?? '').trim().toLowerCase()
      if (!raw) return 'ko'
      const base = raw.split(/[-_]/)[0]
      return SUPPORTED_LOCALES.includes(base) ? base : 'en'
    }
    
    const ENTER_UI = {
      ko: {
        title: '엔터 키를 누르면',
        send: '보내기',
        newline: '줄바꿈',
        line1: '한글을 치다가 누른 엔터 키도 한 번에 처리해요. Shift+엔터는 늘 줄을 바꿔요.',
        chordMac: 'Cmd+엔터',
        chordOther: 'Ctrl+엔터',
        guideSend: '작업 중 엔터는 무조건 대기열에 들어가고, 끼어들기(바로 보내기)는 {chord}로 보내요.',
        guideNewline: '줄바꿈에서는 {chord}로 대기열에 넣고, Shift+{chord}로 끼어들기(바로 보내기)를 보내요.',
      },
      en: {
        title: 'Pressing Enter',
        send: 'Send',
        newline: 'New line',
        line1: 'Fixes IME composition Enter on Korean input in one keystroke. Shift+Enter always inserts a new line.',
        chordMac: 'Cmd+Enter',
        chordOther: 'Ctrl+Enter',
        guideSend: 'While busy, Enter always queues the message and {chord} steers immediately.',
        guideNewline: 'In New line mode, {chord} queues the message and Shift+{chord} steers immediately.',
      },
      zh: {
        title: '按下 Enter 键时',
        send: '发送',
        newline: '换行',
        line1: '一次按键即可处理韩文输入法组合中的 Enter。Shift+Enter 始终用于换行。',
        chordMac: 'Cmd+Enter',
        chordOther: 'Ctrl+Enter',
        guideSend: '生成期间按 Enter 一律加入队列，按 {chord} 立即插话发送。',
        guideNewline: '换行模式下按 {chord} 加入队列，按 Shift+{chord} 立即插话发送。',
      },
      ja: {
        title: 'Enter キーの動作',
        send: '送信',
        newline: '改行',
        line1: '韓国語 IME 変換中の Enter も 1 回で送信できます。Shift+Enter は常に改行します。',
        chordMac: 'Cmd+Enter',
        chordOther: 'Ctrl+Enter',
        guideSend: '生成中の Enter は常にキューに入り、{chord} で割り込み送信します。',
        guideNewline: '改行モードでは {chord} でキューに入れ、Shift+{chord} で割り込み送信します。',
      },
      es: {
        title: 'Al pulsar Enter',
        send: 'Enviar',
        newline: 'Nueva línea',
        line1: 'Procesa en una sola pulsación el Enter al escribir coreano con IME. Shift+Enter siempre inserta salto de línea.',
        chordMac: 'Cmd+Enter',
        chordOther: 'Ctrl+Enter',
        guideSend: 'Mientras responde, Enter siempre pone el mensaje en cola y {chord} redirige al instante.',
        guideNewline: 'En Nueva línea, {chord} pone el mensaje en cola y Shift+{chord} redirige al instante.',
      },
      fr: {
        title: 'Touche Entrée',
        send: 'Envoyer',
        newline: 'Nouvelle ligne',
        line1: 'Gère en une frappe la touche Entrée lors de la saisie IME coréenne. Shift+Entrée insère toujours un saut de ligne.',
        chordMac: 'Cmd+Entrée',
        chordOther: 'Ctrl+Entrée',
        guideSend: 'Pendant la génération, Entrée met toujours en file d’attente et {chord} guide immédiatement.',
        guideNewline: 'En mode Nouvelle ligne, {chord} met en file d’attente et Shift+{chord} guide immédiatement.',
      },
      de: {
        title: 'Beim Drücken von Enter',
        send: 'Senden',
        newline: 'Zeilenumbruch',
        line1: 'Verarbeitet Enter bei koreanischer IME-Eingabe mit einem Tastendruck. Shift+Enter fügt immer einen Zeilenumbruch ein.',
        chordMac: 'Cmd+Enter',
        chordOther: 'Ctrl+Enter',
        guideSend: 'Während der Antwort stellt Enter immer in die Warteschlange und {chord} lenkt sofort.',
        guideNewline: 'Im Zeilenumbruch-Modus stellt {chord} in die Warteschlange und Shift+{chord} lenkt sofort.',
      },
      ru: {
        title: 'Действие клавиши Enter',
        send: 'Отправить',
        newline: 'Новая строка',
        line1: 'Обрабатывает Enter при корейском IME за одно нажатие. Shift+Enter всегда переносит строку.',
        chordMac: 'Cmd+Enter',
        chordOther: 'Ctrl+Enter',
        guideSend: 'Во время ответа Enter всегда ставит сообщение в очередь, а {chord} направляет сразу.',
        guideNewline: 'В режиме «Новая строка» {chord} ставит в очередь, а Shift+{chord} направляет сразу.',
      },
      pt: {
        title: 'Ao pressionar Enter',
        send: 'Enviar',
        newline: 'Nova linha',
        line1: 'Trata o Enter durante a composição IME em coreano em um só toque. Shift+Enter sempre quebra a linha.',
        chordMac: 'Cmd+Enter',
        chordOther: 'Ctrl+Enter',
        guideSend: 'Durante a geração, Enter sempre coloca na fila e {chord} orienta imediatamente.',
        guideNewline: 'No modo Nova linha, {chord} coloca na fila e Shift+{chord} orienta imediatamente.',
      },
    }
    
    function enterUiText(locale, mode, isApple = true) {
      const dict = ENTER_UI[normalizeEnterLocale(locale)] ?? ENTER_UI.en
      const chord = isApple ? dict.chordMac : dict.chordOther
      const guide = (mode === 'newline' ? dict.guideNewline : dict.guideSend).replaceAll('{chord}', chord)
      return {
        title: dict.title,
        line1: dict.line1,
        guide,
        options: [
          { id: 'send', label: dict.send },
          { id: 'newline', label: dict.newline },
        ],
      }
    }
    
    function normalizeEnterKey(value) {
      return value === 'newline' ? 'newline' : DEFAULT_ENTER_KEY
    }
    
    function isHangul(text) {
      return typeof text === 'string' && HANGUL.test(text)
    }
    
    /**
     * 입력창 카드 안 버튼 라벨 목록에서 DSH 작업 중 상태를 읽는다.
     * @param {string[]} labels
     * @returns {'idle' | 'queue' | 'steer' | 'stop'}
     */
    function detectBusyMode(labels) {
      if (!Array.isArray(labels)) return 'idle'
      let stopped = false
      for (const raw of labels) {
        const label = typeof raw === 'string' ? raw.trim() : ''
        if (!label) continue
        if (STEER_LABEL.test(label)) return 'steer'
        if (QUEUE_LABEL.test(label)) return 'queue'
        if (STOP_LABEL.test(label)) stopped = true
      }
      return stopped ? 'stop' : 'idle'
    }
    
    /**
     * 이 규칙이 다루는 Enter 조합.
     * @param {object} e keydown 이벤트
     * @param {{ isApple?: boolean }} [opts]
     * @returns {'plain' | 'mod' | 'shift-mod' | 'other-mod' | null}
     *   plain: Enter, mod: macOS Cmd+Enter / 그 외 Ctrl+Enter,
     *   shift-mod: Shift+Cmd/Ctrl+Enter, other-mod: macOS Ctrl+Enter / 그 외 Meta+Enter,
     *   null: Enter가 아니거나 Shift+Enter·Alt·Cmd+Ctrl(DSH·브라우저 몫).
     */
    function enterChord(e, { isApple = true } = {}) {
      const isEnter = e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter'
      if (!isEnter) return null
      if (e.altKey || e.altGraph) return null
      if (e.metaKey && e.ctrlKey) return null
      const primary = isApple ? Boolean(e.metaKey) : Boolean(e.ctrlKey)
      const secondary = isApple ? Boolean(e.ctrlKey) : Boolean(e.metaKey)
      if (e.shiftKey) return primary ? 'shift-mod' : null
      if (primary) return 'mod'
      if (secondary) return 'other-mod'
      return 'plain'
    }
    
    /**
     * 누른 조합과 현재 설정·작업 중 상태를 바탕으로 DSH 편집기에 전달할 Enter 동작을 정한다.
     * @param {object} params
     * @param {'send' | 'newline'} params.enterKey
     * @param {'idle' | 'queue' | 'steer' | 'stop'} params.busyMode
     * @param {'plain' | 'mod' | 'shift-mod' | 'other-mod'} params.chord
     * @param {boolean} params.menuOpen
     * @param {boolean} params.isApple
     * @returns {{ kind: 'pass' | 'consume' | 'press', key?: { chord: 'plain' | 'meta' | 'ctrl', newline: boolean } }}
     */
    function resolveEnterAction({ enterKey, busyMode, chord, menuOpen, isApple }) {
      const modKey = isApple ? 'meta' : 'ctrl'
      const queuePress = () => ({ chord: busyMode === 'steer' ? modKey : 'plain', newline: false })
      const steerPress = () => ({ chord: busyMode === 'steer' ? 'plain' : modKey, newline: false })
    
      if (menuOpen) {
        if (chord === 'plain') return { kind: 'press', key: { chord: 'plain', newline: false } }
        return { kind: 'pass' }
      }
    
      // macOS의 Ctrl+Enter 등 플랫폼 보조 조합이 실수로 끼어들기를 일으키지 않게 막는다.
      if (chord === 'other-mod') return { kind: 'consume' }
    
      // 입력창이 비어 있고 작업 중('stop')일 때 Cmd/Ctrl+Enter로 대기 중인 메시지가 한꺼번에 끼어들기로
      // 나가지 않게 막는다. 대기열 메시지는 완료될 때마다 1개씩 순차적으로 전송된다.
      if (busyMode === 'stop' && (chord === 'mod' || chord === 'shift-mod')) return { kind: 'consume' }
    
      if (enterKey === 'newline') {
        if (chord === 'plain') return { kind: 'press', key: { chord: 'plain', newline: true } }
        if (chord === 'mod') return { kind: 'press', key: queuePress() }
        if (chord === 'shift-mod') return { kind: 'press', key: steerPress() }
        return { kind: 'pass' }
      }
    
      // 기본('send'): 작업 중 엔터는 무조건 대기열, Cmd/Ctrl+엔터는 무조건 끼어들기(바로 보내기).
      if (chord === 'plain') return { kind: 'press', key: queuePress() }
      if (chord === 'mod') return { kind: 'press', key: steerPress() }
      if (chord === 'shift-mod') return { kind: 'pass' }
      return { kind: 'pass' }
    }
    
    function matchesNativeEvent(e, key) {
      if (key.newline) return false
      if (key.chord === 'plain') return !e.shiftKey && !e.metaKey && !e.ctrlKey
      if (key.chord === 'meta') return !e.shiftKey && Boolean(e.metaKey) && !e.ctrlKey
      if (key.chord === 'ctrl') return !e.shiftKey && !e.metaKey && Boolean(e.ctrlKey)
      return false
    }
    
    /**
     * 입력창 하나의 Enter 처리기.
     * @param {object} deps
     * @param {() => number} deps.now
     * @param {(fn: () => void, ms: number) => void} deps.later
     * @param {() => 'send' | 'newline'} deps.enterKey 지금 설정
     * @param {() => boolean} deps.menuOpen `/`·`@` 자동완성 메뉴가 열렸는지
     * @param {() => 'idle' | 'queue' | 'steer' | 'stop'} [deps.busyMode] DSH 작업 중 상태
     * @param {boolean} [deps.isApple] macOS·iOS 여부(기본 true)
     * @param {(key: { chord: 'plain' | 'meta' | 'ctrl', newline: boolean }) => void} deps.press DSH 편집기에 Enter 하나를 누른다
     */
    function createEnterController({ now, later, enterKey, menuOpen, busyMode = () => 'idle', isApple = true, press }) {
      let composing = false
      let armed = null
      let lastEnd = null
      let pending = false
      let swallowUntil = -Infinity
    
      function dispatchResolved(chord) {
        const action = resolveEnterAction({
          enterKey: enterKey(),
          busyMode: busyMode(),
          chord,
          menuOpen: menuOpen(),
          isApple,
        })
        if (action.kind === 'press' && action.key) press(action.key)
      }
    
      function replayLater(chord) {
        pending = true
        lastEnd = null
        swallowUntil = now() + FOLLOW_UP_MS
        later(() => {
          pending = false
          dispatchResolved(chord)
        }, REPLAY_DELAY_MS)
      }
    
      return {
        compositionStart() {
          composing = true
          armed = null
        },
    
        compositionEnd(data) {
          composing = false
          const at = now()
          const hangul = isHangul(data)
          const arm = armed
          armed = null
          lastEnd = { at, hangul }
          if (arm !== null && hangul && at - arm.at < ARM_MS && !pending) replayLater(arm.chord)
        },
    
        reset() {
          composing = false
          armed = null
          lastEnd = null
        },
    
        /**
         * 입력창 안 keydown 하나(capture 단계).
         * @returns {'pass' | 'consume'} consume이면 부르는 쪽이 preventDefault·stopImmediatePropagation 한다.
         */
        keydown(e) {
          if (e.isTrusted === false) return 'pass'
          const chord = enterChord(e, { isApple })
          if (chord === null) {
            if (!MODIFIER_KEYS.has(e.key)) armed = null
            return 'pass'
          }
          const at = now()
          if (e.isComposing || composing) {
            if (!e.repeat && chord !== 'other-mod') armed = { at, chord }
            return chord === 'other-mod' ? 'consume' : 'pass'
          }
          if (at < swallowUntil) return 'consume'
          if (!e.repeat && lastEnd !== null && lastEnd.hangul && at - lastEnd.at < FOLLOW_UP_MS && !pending) {
            replayLater(chord)
            return 'consume'
          }
          const action = resolveEnterAction({
            enterKey: enterKey(),
            busyMode: busyMode(),
            chord,
            menuOpen: menuOpen(),
            isApple,
          })
          if (action.kind === 'pass') return 'pass'
          if (action.kind === 'consume') return 'consume'
          // 연속 입력(키를 꾹 누름): 줄바꿈만 계속 넣고, 보내기·끼어들기 반복은 막는다.
          if (e.repeat && !action.key.newline) return 'consume'
          if (matchesNativeEvent(e, action.key)) return 'pass'
          press(action.key)
          return 'consume'
        },
      }
    }
    
    const TAIL_CHECKS_MS = [0, 80, 300]
    
    /**
     * 지켜볼 키인지.
     * @param {{ key?: string, code?: string, isTrusted?: boolean, isComposing?: boolean,
     *   shiftKey?: boolean, altKey?: boolean, metaKey?: boolean, ctrlKey?: boolean }} e keydown
     * @param {boolean} menuOpen `/`·`@` 자동완성 메뉴가 열렸는지
     * @returns {'tab' | 'enter' | null} 메뉴가 열린 채 누른 Tab·엔터 키(조합 없이)만. 그 밖은 null.
     */
    function watchKind(e, menuOpen) {
      if (!menuOpen || e.isTrusted === false || e.isComposing) return null
      if (e.shiftKey || e.altKey || e.metaKey || e.ctrlKey) return null
      if (e.key === 'Tab') return 'tab'
      if (e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter') return 'enter'
      return null
    }
    
    /** 화면 글을 비교할 수 있게 고른다(줄바꿈 없는 공백·CRLF). */
    function normalizeText(text) {
      return String(text ?? '').replace(/ /g, ' ').replace(/\r\n?/g, '\n')
    }
    
    /**
     * 고르기 뒤 커서 뒤 글이 사라졌는지.
     * @param {{ before: string, tail: string, after: string }} s 고르기 직전 전체 글, 그때 커서 뒤 글, 지금 전체 글
     * @returns {boolean} 무언가 바뀌었고, 남은 글이 있으며, 그 끝에 커서 뒤 글이 없을 때만 true.
     * 보내서 비었거나(after가 빔) 아직 아무 일도 없으면(after === before) false.
     */
    function lostTail({ before, tail, after }) {
      const t = normalizeText(tail)
      const a = normalizeText(after)
      if (t.trim() === '' || a.trim() === '') return false
      if (a === normalizeText(before)) return false
      if (a.endsWith(t)) return false
      return !a.trimEnd().endsWith(t.trim())
    }
    
    /**
     * 되살릴 글. 고른 항목 뒤에 이미 공백이 있으면 앞 공백을 하나로 줄인다.
     * @param {{ tail: string, after: string }} s
     */
    function restoreText({ tail, after }) {
      const t = normalizeText(tail)
      const a = normalizeText(after)
      return a === '' || /\s$/.test(a) ? t.replace(/^[ \t]+/, '') : t
    }

    const PLUGIN = 'dsh-enter-keys'
    const CARD = '[data-composer-card]'
    const INPUT = '[data-composer-input]'
    // `/`·`@` 자동완성 메뉴와 명령 인자 고르기 창.
    const MENU = '[data-trigger-menu], [data-composer-overlay] [role="listbox"]'
    const IS_APPLE = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform || '')

    function warn(message, error) {
      try { console.warn(`[${PLUGIN}] ${message}`, error) } catch { /* 콘솔이 없어도 입력은 계속된다 */ }
    }

    // ── 설정 ──────────────────────────────────────────────────
    // Desktop은 고정된 자체 주소로 화면을 열어 브라우저 저장소가 재시작 뒤에도 남는다.

    function browserStorage() {
      try { return window.localStorage ?? null } catch { return null }
    }

    function createSettingStore(storage) {
      const read = () => {
        try {
          const saved = storage?.getItem(STORAGE_KEY)
          return normalizeEnterKey(saved)
        } catch { return DEFAULT_ENTER_KEY }
      }
      let value = read()
      const listeners = new Set()
      const publish = (next) => {
        if (next === value) return
        value = next
        for (const listener of listeners) listener()
      }
      return {
        get: () => value,
        set(next) {
          const normalized = normalizeEnterKey(next)
          try { storage?.setItem(STORAGE_KEY, normalized) } catch (error) { warn('설정을 저장하지 못했어요', error) }
          publish(normalized)
        },
        refresh: () => publish(read()),
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      }
    }

    const store = createSettingStore(browserStorage())

    function useEnterKey() {
      const [value, setValue] = useState(store.get)
      useEffect(() => {
        setValue(store.get())
        return store.subscribe(() => setValue(store.get()))
      }, [])
      return value
    }

    // ── 입력창 잇기 ───────────────────────────────────────────

    // DSH 편집기(Lexical)는 입력창 루트의 keydown을 받는다. 그 루트에 Enter 하나를 다시 누른다.
    function pressEnter(root, { chord, newline }) {
      if (root === null || !root.isConnected || root.getAttribute('contenteditable') !== 'true') return
      root.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        bubbles: true,
        cancelable: true,
        composed: true,
        shiftKey: newline,
        metaKey: chord === 'meta',
        ctrlKey: chord === 'ctrl',
      }))
    }

    // ── 자동완성 뒤 글 지키기 ─────────────────────────────────
    // DSH 편집 루트는 줄마다 <p>, 줄 안 줄바꿈은 <br>, 빈 줄은 <p><br></p>다. 그 모양대로 글을 읽는다.

    function inlineText(node) {
      if (node.nodeType === 3) return node.nodeValue ?? ''
      if (node.nodeName === 'BR') return '\n'
      let out = ''
      for (const child of node.childNodes) out += inlineText(child)
      return out
    }

    function blockText(block) {
      if (block.nodeType === 3) return block.nodeValue ?? ''
      const kids = block.childNodes
      if (kids.length === 1 && kids[0].nodeName === 'BR') return ''
      return inlineText(block)
    }

    function composerText(container) {
      return Array.from(container.childNodes, blockText).join('\n')
    }

    // 커서 뒤 글. 커서가 한 점이 아니거나, 뒤에 칩·인용(contenteditable=false)이 섞이면 null(글로 되살리면 칩이 깨진다).
    function readTail(input) {
      const selection = window.getSelection?.()
      if (!selection || selection.rangeCount === 0 || !selection.isCollapsed) return null
      const caret = selection.getRangeAt(0)
      if (!input.contains(caret.startContainer)) return null
      const range = document.createRange()
      range.setStart(caret.startContainer, caret.startOffset)
      range.setEnd(input, input.childNodes.length)
      const fragment = range.cloneContents()
      if (fragment.querySelector('[contenteditable="false"]') !== null) return null
      return composerText(fragment)
    }

    // composerText 기준 offset 자리의 DOM 점.
    function pointAt(input, offset) {
      let left = offset
      let last = [input, input.childNodes.length]
      const blocks = Array.from(input.childNodes)
      for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i]
        if (i > 0) left -= 1
        if (left < 0) return last
        const placeholder = block.childNodes.length === 1 && block.firstChild.nodeName === 'BR'
        const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
        for (let node = walker.currentNode; node !== null; node = walker.nextNode()) {
          if (node.nodeType === 3) {
            const length = node.nodeValue.length
            if (left <= length) return [node, left]
            left -= length
            last = [node, length]
          } else if (node.nodeName === 'BR' && !placeholder) {
            if (left === 0) return [node.parentNode, Array.prototype.indexOf.call(node.parentNode.childNodes, node)]
            left -= 1
          }
        }
        if (left === 0) return [block, placeholder ? 0 : block.childNodes.length]
        last = [block, block.childNodes.length]
      }
      return last
    }

    function setCaret(node, offset) {
      const selection = window.getSelection?.()
      if (!selection) return
      const range = document.createRange()
      range.setStart(node, offset)
      range.collapse(true)
      selection.removeAllRanges()
      selection.addRange(range)
    }

    // 끝에 글을 붙인다. DSH 키맵의 붙여넣기(PASTE_COMMAND → pasteText)가 받아 정리해 넣는다.
    function appendViaPaste(input, text) {
      if (typeof DataTransfer !== 'function' || typeof ClipboardEvent !== 'function') return false
      input.focus({ preventScroll: true })
      setCaret(input, input.childNodes.length)
      const data = new DataTransfer()
      data.setData('text/plain', text)
      const event = new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })
      input.dispatchEvent(event)
      return event.defaultPrevented
    }

    const attached = new WeakSet()

    // 입력창 카드 하나에 capture 단계 듣기를 건다. 카드 밖 DOM은 건드리지 않는다.
    function attachComposer(card) {
      if (attached.has(card)) return () => {}
      attached.add(card)
      const timers = new Set()
      const root = () => card.querySelector(INPUT)
      const inInput = (target) => {
        const input = root()
        return input !== null && target instanceof Node && input.contains(target)
      }
      const later = (fn, ms, message) => {
        const id = setTimeout(() => {
          timers.delete(id)
          try { fn() } catch (error) { warn(message, error) }
        }, ms)
        timers.add(id)
        return id
      }
      const menuOpen = () => card.querySelector(MENU) !== null || document.querySelector('[data-trigger-menu]') !== null
      const busyMode = () => {
        const buttons = card.querySelectorAll?.('button[aria-label], button[title]')
        if (!buttons) return 'idle'
        const labels = []
        for (const button of buttons) {
          const aria = button.getAttribute?.('aria-label')
          if (aria) labels.push(aria)
          const title = button.getAttribute?.('title')
          if (title) labels.push(title)
        }
        return detectBusyMode(labels)
      }
      const controller = createEnterController({
        now: () => Date.now(),
        later: (fn, ms) => { later(fn, ms, '엔터 키를 다시 누르지 못했어요') },
        enterKey: store.get,
        menuOpen,
        busyMode,
        isApple: IS_APPLE,
        press: key => pressEnter(root(), key),
      })

      // 자동완성으로 고르기 직전의 커서 뒤 글. 고른 뒤 사라졌을 때만 되살린다.
      let watch = null
      const stopWatch = () => {
        if (watch === null) return
        for (const id of watch.ids) { clearTimeout(id); timers.delete(id) }
        watch = null
      }
      const checkTail = (current, at) => {
        if (watch !== current) return
        const input = root()
        if (input === null || !input.isConnected) { stopWatch(); return }
        const after = composerText(input)
        if (!lostTail({ before: current.before, tail: current.tail, after })) return
        stopWatch()
        const caret = normalizeText(after).length
        if (!appendViaPaste(input, restoreText({ tail: current.tail, after }))) {
          warn('자동완성 뒤 사라진 글을 되살리지 못했어요', null)
          return
        }
        // 붙여넣기를 마친 DSH 편집기가 커서를 글 끝에 다시 그린 뒤, 고른 항목 바로 뒤로 옮긴다.
        later(() => {
          if (!input.isConnected) return
          const [node, offset] = pointAt(input, caret)
          setCaret(node, offset)
        }, 0, '커서를 되돌리지 못했어요')
        try { console.info(`[${PLUGIN}] ${current.kind} 고른 뒤 사라진 글 ${current.tail.length}자를 되살렸어요(${at}ms)`) } catch { /* 콘솔 없음 */ }
      }
      const startWatch = (kind) => {
        const input = root()
        if (input === null) return
        const tail = readTail(input)
        if (tail === null || tail.trim() === '') return
        const current = { kind, before: composerText(input), tail, ids: [] }
        watch = current
        for (const ms of TAIL_CHECKS_MS) {
          current.ids.push(later(() => checkTail(current, ms), ms, '자동완성 뒤 글을 확인하지 못했어요'))
        }
      }

      const onKeyDown = (event) => {
        if (!inInput(event.target)) return
        // 사람이 다음 키를 누르면 그 뒤 바뀐 글은 사람 몫이다.
        if (event.isTrusted !== false) stopWatch()
        let action = 'pass'
        try { action = controller.keydown(event) } catch (error) { warn('엔터 키 판단에 실패해 DSH 기본 동작으로 둡니다', error) }
        if (action === 'consume') {
          event.preventDefault()
          event.stopImmediatePropagation()
          return
        }
        try {
          const kind = watchKind(event, menuOpen())
          if (kind !== null) startWatch(kind === 'tab' ? 'Tab으로' : '엔터 키로')
        } catch (error) { warn('자동완성 뒤 글을 기억하지 못했어요', error) }
      }
      const onBeforeInput = (event) => { if (event.isTrusted !== false && inInput(event.target)) stopWatch() }
      const onStart = (event) => { if (inInput(event.target)) controller.compositionStart() }
      const onEnd = (event) => { if (inInput(event.target)) controller.compositionEnd(event.data) }
      const onReset = (event) => { if (inInput(event.target)) controller.reset() }
      card.addEventListener('keydown', onKeyDown, true)
      card.addEventListener('compositionstart', onStart, true)
      card.addEventListener('compositionend', onEnd, true)
      card.addEventListener('compositioncancel', onReset, true)
      card.addEventListener('blur', onReset, true)
      card.addEventListener('beforeinput', onBeforeInput, true)
      return () => {
        card.removeEventListener('keydown', onKeyDown, true)
        card.removeEventListener('compositionstart', onStart, true)
        card.removeEventListener('compositionend', onEnd, true)
        card.removeEventListener('compositioncancel', onReset, true)
        card.removeEventListener('blur', onReset, true)
        card.removeEventListener('beforeinput', onBeforeInput, true)
        watch = null
        for (const id of timers) clearTimeout(id)
        timers.clear()
        attached.delete(card)
      }
    }

    // 입력창 카드 안(conversation.input.overlay)에 보이지 않게 들어가 자기 카드를 찾는다.
    function ComposerEnterKeys() {
      const ref = useRef(null)
      useEffect(() => {
        const card = ref.current?.closest(CARD) ?? null
        if (card === null) return undefined
        return attachComposer(card)
      }, [])
      return h('span', { ref, hidden: true, 'data-dsh-enter-keys': VERSION })
    }

    // ── 설정 항목 ─────────────────────────────────────────────

    function createLocaleStore(fallback = 'ko') {
      const read = () => {
        const active = source?.getLocale?.()?.active
        const htmlLang = typeof document !== 'undefined' ? document.documentElement?.lang : ''
        return (active || htmlLang) ? normalizeEnterLocale(active || htmlLang) : fallback
      }
      let source = null
      let value = read()
      const listeners = new Set()
      const publish = () => {
        const next = read()
        if (next === value) return
        value = next
        for (const listener of listeners) listener()
      }
      return {
        get: () => read(),
        attach(next) {
          source = next
          const unsub = typeof next?.subscribe === 'function' ? next.subscribe(publish) : () => {}
          publish()
          return () => { unsub(); source = null; publish() }
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      }
    }

    const localeStore = createLocaleStore()

    function useActiveLocale() {
      const [locale, setLocale] = useState(localeStore.get)
      useEffect(() => {
        setLocale(localeStore.get())
        return localeStore.subscribe(() => setLocale(localeStore.get()))
      }, [])
      return locale
    }

    function EnterKeyRow() {
      const mode = useEnterKey()
      const locale = useActiveLocale()
      const id = useId()
      const ui = enterUiText(locale, mode, IS_APPLE)
      return h('div', { className: 'dek-row' },
        h('div', { className: 'dek-text' },
          h('div', { className: 'dek-title', id: `${id}-title` }, ui.title),
          h('div', { className: 'dek-desc', id: `${id}-desc` },
            h('span', { className: 'dek-line' }, ui.line1),
            h('span', { className: 'dek-line' }, ui.guide))),
        h('div', {
          className: 'dek-segment', role: 'radiogroup',
          'aria-labelledby': `${id}-title`, 'aria-describedby': `${id}-desc`,
        }, ui.options.map(option => h('label', { key: option.id, className: 'dek-option' },
          h('input', {
            type: 'radio', className: 'dek-radio', name: `${id}-enter`, value: option.id,
            checked: mode === option.id, onChange: () => store.set(option.id),
          }),
          h('span', { className: 'dek-option-label' }, option.label)))))
    }

    // ── 등록 ──────────────────────────────────────────────────

    return {
      // 시험(test/client.test.mjs)과 미리 보기 틀(test/preview.html)이 쓴다. DSH는 읽지 않는다.
      internals: { store, attachComposer, createSettingStore, composerText, readTail, pointAt },
      inject: ['slots'],
      apply(ctx) {
        ctx.effect(() => {
          const tag = document.createElement('style')
          tag.dataset.plugin = PLUGIN
          tag.dataset.version = VERSION
          tag.textContent = STYLE_TEXT
          document.head.appendChild(tag)
          return () => tag.remove()
        }, `${PLUGIN}: styles`)

        ctx.effect(() => {
          const onStorage = (event) => { if (event.key === null || event.key === STORAGE_KEY) store.refresh() }
          window.addEventListener('storage', onStorage)
          return () => window.removeEventListener('storage', onStorage)
        }, `${PLUGIN}: other windows`)

        ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
          name: 'conversation.input.overlay', id: PLUGIN, order: 1000,
        }, ComposerEnterKeys))
        // DSH "작업 중 보내기 방식"(composer-enter, 20) 바로 다음 줄.
        ctx.slots.inject('settings.general.item', () => ctx.slots.register({
          name: 'settings.general.item', id: PLUGIN, order: 21,
        }, EnterKeyRow))
        if (typeof ctx.inject === 'function') {
          ctx.inject(['locale'], (scope) => {
            if (!scope?.locale) return
            scope.effect(() => localeStore.attach(scope.locale), `${PLUGIN}: locale`)
          })
        }
      },
    }
  },
})
