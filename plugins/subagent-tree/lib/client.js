// DSH 사이드바 하위 에이전트 나무 보기의 화면 쪽 번들.
// 이 파일(lib/client.js)은 scripts/build.mjs가 src/client.template.js·src/tree.js·src/style.css로 만든다. 직접 고치지 않는다.
window.__ModuleLoader__.load({
  id: '@dsh-korean/subagent-tree',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement
    const VERSION = "1.1.0"
    const STYLE_TEXT = ".dst-count {\n  display: inline-flex;\n  align-items: center;\n  gap: 2px;\n  font-size: 12px;\n  line-height: 16px;\n  color: var(--dsw-alias-label-secondary, #5f5f5f);\n  white-space: nowrap;\n}\n.dst-count[data-running] .dst-icon { color: var(--dsw-alias-state-business-primary, #3b6cf6); }\n.dst-icon { flex: none; display: block; }\n.dst-spin { animation: dst-spin 1s linear infinite; }\n@keyframes dst-spin { to { transform: rotate(360deg); } }\n@media (prefers-reduced-motion: reduce) { .dst-spin { animation: none; } }\n\n.dst-toggle {\n  width: 24px;\n  height: 24px;\n  padding: 0;\n  border: 0;\n  border-radius: var(--dsw-radius-sm, 6px);\n  background: transparent;\n  color: var(--dsw-alias-label-secondary, #5f5f5f);\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  cursor: pointer;\n}\n.dst-toggle:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, .06)); }\n.dst-toggle:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #3b6cf6); outline-offset: 1px; }\n.dst-toggle .dst-icon { transition: transform .12s; }\n.dst-toggle[aria-expanded='false'] .dst-icon { transform: rotate(-90deg); }\n\n.dst-kids { display: flex; flex-direction: column; }\n.dst-kid {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  height: 30px;\n  width: calc(100% - 2 * var(--dst-inset, 4px));\n  margin-inline: var(--dst-inset, 4px);\n  box-sizing: border-box;\n  padding: 0 8px 0 calc(var(--dst-title-left, 30px) - var(--dst-inset, 4px) + 3px);\n  border: 0;\n  border-radius: var(--dsw-radius-md, 8px);\n  background: transparent;\n  color: var(--dsw-alias-label-secondary, #5f5f5f);\n  font: inherit;\n  font-size: 13px;\n  line-height: 18px;\n  text-align: start;\n  cursor: pointer;\n}\n.dst-kid:hover, .dst-kid[aria-current='page'] {\n  background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, .06));\n  color: var(--dsw-alias-label-primary, #1f1f1f);\n}\n.dst-kid:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #3b6cf6); outline-offset: -2px; }\n/* 부모 제목 첫 글자 밑에서 내려오는 연결선. 마지막 자식은 └, 나머지는 ├.\n   첫 자식만 부모 줄로 6px 올라간다. 모든 줄이 올라가면 반투명 선이 앞줄과 겹쳐 그 구간만 진해진다. */\n.dst-line { --dst-reach: 0px; position: relative; flex: none; align-self: stretch; width: 12px; margin-inline-end: -2px; }\n.dst-line::before, .dst-line::after { content: ''; position: absolute; left: 0; border-color: var(--dsw-alias-border-l4, rgba(0, 0, 0, .18)); border-style: solid; border-width: 0; }\n.dst-kid:first-child .dst-line { --dst-reach: 6px; }\n.dst-line::before { top: calc(-1 * var(--dst-reach)); bottom: 0; border-inline-start-width: 1px; }\n.dst-line::after { top: calc(50% - 1px); width: 100%; border-block-end-width: 1px; }\n.dst-line[data-last]::before { bottom: auto; height: calc(50% + var(--dst-reach)); width: 100%; border-block-end-width: 1px; border-end-start-radius: 6px; }\n.dst-line[data-last]::after { display: none; }\n.dst-state { flex: none; width: 16px; height: 16px; display: inline-flex; align-items: center; justify-content: center; }\n.dst-state[data-state='running'] { color: var(--dsw-alias-state-business-primary, #3b6cf6); }\n.dst-state[data-state='done'] { color: var(--dsw-alias-state-success-primary, #16a34a); }\n.dst-state[data-state='stopped'] { color: var(--dsw-alias-state-warn-primary, #d97706); }\n.dst-state[data-state='idle'] { color: var(--dsw-alias-label-tertiary, #8a8a8a); }\n.dst-title { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n\n.dst-hover { display: flex; flex-direction: column; gap: 2px; padding-top: 8px; margin-top: 4px; border-top: 1px solid var(--dsw-alias-border-l3, rgba(0, 0, 0, .08)); }\n.dst-hover-head { font-size: 12px; line-height: 16px; color: var(--dsw-alias-hovercard-label-secondary, #b4b4b4); }\n.dst-hover .dst-kid { padding: 0 4px; min-height: 26px; color: var(--dsw-alias-hovercard-label-primary, #ececec); }\n.dst-hover-state { flex: none; font-size: 12px; color: var(--dsw-alias-hovercard-label-secondary, #b4b4b4); white-space: nowrap; }\n.dst-hover .dst-state[data-state='running'],\n.dst-hover-state[data-state='running'] { color: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3b6cf6) 68%, #ffffff); }\n.dst-hover .dst-state[data-state='done'],\n.dst-hover-state[data-state='done'] { color: color-mix(in srgb, var(--dsw-alias-state-success-primary, #16a34a) 68%, #ffffff); }\n.dst-hover .dst-state[data-state='stopped'],\n.dst-hover-state[data-state='stopped'] { color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #d97706) 72%, #ffffff); }\n.dst-hover .dst-state[data-state='idle'] { color: var(--dsw-alias-hovercard-label-secondary, #b4b4b4); }"

    const SUPPORTED_LOCALES = ['ko', 'en', 'zh', 'ja', 'es', 'fr', 'de', 'ru', 'pt']
    
    function normalizeTreeLocale(locale) {
      const raw = String(locale ?? '').trim().toLowerCase()
      if (!raw) return 'ko'
      const base = raw.split(/[-_]/)[0]
      return SUPPORTED_LOCALES.includes(base) ? base : 'en'
    }
    
    const TREE_TEXT = {
      ko: {
        fallbackTitle: '하위 에이전트',
        state: { running: '실행 중', done: '완료됨', stopped: '중단됨', idle: '대기 중' },
        count: '하위 에이전트 {total}개',
        countRunning: '하위 에이전트 {total}개, {running}개 실행 중',
        collapse: '하위 에이전트 접기',
        expand: '하위 에이전트 펼치기',
      },
      en: {
        fallbackTitle: 'Subagent',
        state: { running: 'Running', done: 'Done', stopped: 'Stopped', idle: 'Idle' },
        count: '{total} subagents',
        countRunning: '{total} subagents, {running} running',
        collapse: 'Collapse subagents',
        expand: 'Expand subagents',
      },
      zh: {
        fallbackTitle: '子智能体',
        state: { running: '运行中', done: '已完成', stopped: '已停止', idle: '空闲' },
        count: '{total} 个子智能体',
        countRunning: '{total} 个子智能体，{running} 个运行中',
        collapse: '折叠子智能体',
        expand: '展开子智能体',
      },
      ja: {
        fallbackTitle: 'サブエージェント',
        state: { running: '実行中', done: '完了', stopped: '停止済み', idle: '待機中' },
        count: 'サブエージェント {total} 件',
        countRunning: 'サブエージェント {total} 件、{running} 件実行中',
        collapse: 'サブエージェントを折りたたむ',
        expand: 'サブエージェントを展開',
      },
      es: {
        fallbackTitle: 'Subagente',
        state: { running: 'En ejecución', done: 'Hecho', stopped: 'Detenido', idle: 'Inactivo' },
        count: '{total} subagentes',
        countRunning: '{total} subagentes, {running} en ejecución',
        collapse: 'Contraer subagentes',
        expand: 'Expandir subagentes',
      },
      fr: {
        fallbackTitle: 'Sous-agent',
        state: { running: 'En cours', done: 'Terminé', stopped: 'Arrêté', idle: 'Inactif' },
        count: '{total} sous-agents',
        countRunning: '{total} sous-agents, {running} en cours',
        collapse: 'Réduire les sous-agents',
        expand: 'Développer les sous-agents',
      },
      de: {
        fallbackTitle: 'Unteragent',
        state: { running: 'Läuft', done: 'Fertig', stopped: 'Gestoppt', idle: 'Bereit' },
        count: '{total} Unteragenten',
        countRunning: '{total} Unteragenten, {running} aktiv',
        collapse: 'Unteragenten einklappen',
        expand: 'Unteragenten ausklappen',
      },
      ru: {
        fallbackTitle: 'Подагент',
        state: { running: 'Выполняется', done: 'Готово', stopped: 'Остановлен', idle: 'Ожидание' },
        count: 'Подагентов: {total}',
        countRunning: 'Подагентов: {total}, активно: {running}',
        collapse: 'Свернуть подагентов',
        expand: 'Развернуть подагентов',
      },
      pt: {
        fallbackTitle: 'Subagente',
        state: { running: 'Em execução', done: 'Concluído', stopped: 'Parado', idle: 'Ocioso' },
        count: '{total} subagentes',
        countRunning: '{total} subagentes, {running} em execução',
        collapse: 'Recolher subagentes',
        expand: 'Expandir subagentes',
      },
    }
    
    function treeText(locale = 'ko') {
      return TREE_TEXT[normalizeTreeLocale(locale)] ?? TREE_TEXT.en
    }
    
    function childState(summary) {
      if (summary === undefined) return 'idle'
      if (summary.running === true) return 'running'
      const completed = summary.projectionValues?.subagentTiming?.lastTurnCompleted
      if (completed === true) return 'done'
      if (completed === false) return 'stopped'
      return 'idle'
    }
    
    function childRows(list, parentId, fallbackTitle = TREE_TEXT.ko.fallbackTitle) {
      const catalog = list?.projectionsBySession?.[parentId]?.values?.subagentCatalog
      if (!Array.isArray(catalog)) return []
      return catalog
        .filter(entry => entry.mode !== 'external')
        .map((entry) => {
          const summary = list.byId?.[entry.id]
          return {
            id: entry.id,
            title: entry.label || summary?.title || fallbackTitle,
            state: childState(summary),
            address: { kind: 'subagent', parentSessionId: parentId, childSessionId: entry.id, mode: entry.mode },
          }
        })
    }
    
    function needsCatalog(list, parentId) {
      const projection = list?.projectionsBySession?.[parentId]
      if (projection === undefined) return true
      if (projection.state === 'loading' || projection.state === 'error' || projection.state === 'migration-required') return false
      return !Array.isArray(projection.values?.subagentCatalog)
    }

    const REFRESH_GAP_MS = 5000

    function createLocaleStore(fallback = 'ko') {
      let source = null
      const read = () => {
        const active = source?.getLocale?.()?.active
        const htmlLang = typeof document !== 'undefined' ? document.documentElement?.lang : ''
        return (active || htmlLang) ? normalizeTreeLocale(active || htmlLang) : fallback
      }
      let value = read()
      const listeners = new Set()
      const publish = () => {
        const next = read()
        if (next === value) return
        value = next
        listeners.forEach(fn => fn())
      }
      return {
        get: () => read(),
        attach(next) {
          source = next
          const unsub = typeof next?.subscribe === 'function' ? next.subscribe(publish) : () => {}
          publish()
          return () => { unsub(); source = null; publish() }
        },
        subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
      }
    }

    // 아이콘은 직접 그린다(14px, 선 1.5). 앱 아이콘 모듈에 기대지 않아 DSH가 바뀌어도 그대로 보인다.
    const PATHS = {
      tree: ['M2.75 2.75h4.5v3.5h-4.5z', 'M5 6.25v6a1 1 0 0 0 1 1h3.25', 'M5 9.25h4.25', 'M9.25 7.5h4v3.5h-4z', 'M9.25 11.5h4v3.5h-4z'],
      chevron: ['M4 6l4 4 4-4'],
      done: ['M3.5 8.5l3 3 6-7'],
      stopped: ['M6 4.5v7', 'M10 4.5v7'],
      idle: ['M8 8m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0 -7 0'],
      running: ['M8 2.5a5.5 5.5 0 1 0 5.5 5.5'],
    }
    function Icon({ name, spin }) {
      return h('svg', {
        className: spin ? 'dst-icon dst-spin' : 'dst-icon', width: 14, height: 14, viewBox: '0 0 16 16',
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: false,
      }, PATHS[name].map((d, i) => h('path', { key: i, d })))
    }

    // 접고 펼친 상태는 이 화면에만 둔다. 기본은 펼침.
    function createExpandStore() {
      const collapsed = new Set()
      const listeners = new Set()
      return {
        isOpen: id => !collapsed.has(id),
        toggle(id) {
          if (collapsed.has(id)) collapsed.delete(id)
          else collapsed.add(id)
          listeners.forEach(fn => fn())
        },
        subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
      }
    }

    function sameRows(a, b) {
      if (a.length !== b.length) return false
      return a.every((row, i) => row.id === b[i].id && row.title === b[i].title && row.state === b[i].state && row.current === b[i].current && row.address?.mode === b[i].address?.mode)
    }

    const MAX_TRACKED_SESSIONS = 200
    function createModel(ctx, localeStore) {
      const lastRefresh = new Map()
      const cache = new Map()
      function remember(map, key, value) {
        map.delete(key)
        map.set(key, value)
        if (map.size > MAX_TRACKED_SESSIONS) map.delete(map.keys().next().value)
      }
      function refresh(sessionId, force) {
        const now = Date.now()
        if (!force && now - (lastRefresh.get(sessionId) ?? 0) < REFRESH_GAP_MS) return
        remember(lastRefresh, sessionId, now)
        Promise.resolve(ctx.sessions.refreshProjections(sessionId)).catch(() => {})
      }
      function rowsOf(sessionId) {
        const list = ctx.sessions.list.getSnapshot()
        const fallbackTitle = treeText(localeStore.get()).fallbackTitle
        const next = childRows(list, sessionId, fallbackTitle).map(row => ({
          ...row, current: (list.byId?.[row.id]?.retainedBy?.mainView ?? 0) > 0,
        }))
        const prev = cache.get(sessionId)
        if (prev !== undefined && sameRows(prev, next)) return prev
        remember(cache, sessionId, next)
        return next
      }
      function useRows(sessionId) {
        const rows = React.useSyncExternalStore(ctx.sessions.list.subscribe, () => rowsOf(sessionId))
        const running = React.useSyncExternalStore(ctx.sessions.list.subscribe,
          () => ctx.sessions.list.getSnapshot().byId?.[sessionId]?.running === true)
        React.useEffect(() => {
          if (needsCatalog(ctx.sessions.list.getSnapshot(), sessionId) || running || rows.length > 0) refresh(sessionId, false)
        }, [sessionId, running])
        return rows
      }
      function open(row) {
        ctx.uiWorkspace.openSession(row.address)
      }
      return { useRows, refresh, open }
    }

    function KidButton({ row, onOpen, inHover, last, labels }) {
      return h('button', {
        type: 'button', className: 'dst-kid', 'aria-current': row.current ? 'page' : undefined,
        title: row.title, 'aria-label': `${row.title}, ${labels.state[row.state]}`,
        onClick: (event) => { event.stopPropagation(); onOpen(row) },
      },
      inHover ? null : h('span', { className: 'dst-line', 'data-last': last ? '' : undefined, 'aria-hidden': true }),
      h('span', { className: 'dst-state', 'data-state': row.state },
        h(Icon, { name: row.state, spin: row.state === 'running' })),
      h('span', { className: 'dst-title' }, row.title),
      inHover ? h('span', { className: 'dst-hover-state', 'data-state': row.state, 'aria-hidden': true }, labels.state[row.state]) : null)
    }

    // 세션 줄(DSH 화면의 div[data-row-key="session:<id>"]) 바로 뒤에 자식 줄 상자를 붙인다.
    // 공식 자리가 아니므로 줄을 못 찾으면 아무것도 그리지 않는다.
    let warned = false
    const parentWatchers = new WeakMap()
    function watchParent(parent, fn) {
      let entry = parentWatchers.get(parent)
      if (!entry) {
        const listeners = new Set()
        const obs = new MutationObserver(() => {
          for (const listener of listeners) listener()
        })
        obs.observe(parent, { childList: true })
        entry = { obs, listeners }
        parentWatchers.set(parent, entry)
      }
      entry.listeners.add(fn)
      return () => {
        entry.listeners.delete(fn)
        if (entry.listeners.size === 0) {
          entry.obs.disconnect()
          parentWatchers.delete(parent)
        }
      }
    }

    function useRowSibling(anchorRef, sessionId, enabled) {
      const [box, setBox] = React.useState(null)
      React.useLayoutEffect(() => {
        if (!enabled) return undefined
        const row = anchorRef.current?.closest(`[data-row-key="session:${CSS_ESCAPE(sessionId)}"]`)
        const parent = row?.parentElement
        if (!row || !parent) {
          if (!warned) { warned = true; console.warn('[dsh-subagent-tree] 세션 줄을 찾지 못해 자식 줄을 그리지 않습니다. DSH 화면 구조가 바뀌었을 수 있습니다.') }
          return undefined
        }
        const el = document.createElement('div')
        el.className = 'dst-kids'
        el.dataset.dstFor = sessionId
        // 연결선은 부모 제목 첫 글자 밑에서 시작한다. 제목은 줄의 두 번째 요소(상태 칸 다음)다.
        const place = () => {
          if (row.nextSibling !== el && row.parentElement) row.after(el)
          const inset = parseFloat(getComputedStyle(row).borderInlineStartWidth || '0') || 0
          const title = row.children[1]
          const titleLeft = title ? title.getBoundingClientRect().left - row.getBoundingClientRect().left : 30
          el.style.setProperty('--dst-inset', `${inset}px`)
          el.style.setProperty('--dst-title-left', `${Math.round(titleLeft)}px`)
        }
        place()
        const stopWatch = watchParent(parent, () => { if (row.nextSibling !== el) place() })
        setBox(el)
        return () => { stopWatch(); el.remove(); setBox(null) }
      }, [sessionId, enabled])
      return box
    }
    const CSS_ESCAPE = value => (window.CSS && CSS.escape ? CSS.escape(value) : String(value).replace(/"/g, '\\"'))

    return {
      inject: ['sessions', 'uiWorkspace', 'slots'],
      apply(ctx, config = {}) {
        const nested = config.nestedRows !== false
        const localeStore = createLocaleStore()
        const model = createModel(ctx, localeStore)
        const expand = createExpandStore()
        const useOpen = id => React.useSyncExternalStore(expand.subscribe, () => expand.isOpen(id))
        const useLabels = () => treeText(React.useSyncExternalStore(localeStore.subscribe, localeStore.get))
        const formatCount = (labels, total, running) => (running > 0 ? labels.countRunning : labels.count)
          .replace('{total}', String(total))
          .replace('{running}', String(running))

        ctx.effect(() => {
          const tag = document.createElement('style')
          tag.dataset.plugin = 'dsh-subagent-tree'
          tag.dataset.version = VERSION
          tag.textContent = STYLE_TEXT
          document.head.appendChild(tag)
          return () => tag.remove()
        }, 'dsh-subagent-tree: styles')

        // ① 줄 끝 아이콘(공식 자리) + ③ 자식 줄을 붙일 기준점.
        function Trailing({ sessionId }) {
          const labels = useLabels()
          const rows = model.useRows(sessionId)
          const isOpen = useOpen(sessionId)
          const anchor = React.useRef(null)
          const box = useRowSibling(anchor, sessionId, nested && rows.length > 0)
          if (rows.length === 0) return null
          const running = rows.filter(row => row.state === 'running').length
          const label = formatCount(labels, rows.length, running)
          return h(React.Fragment, null,
            h('span', { ref: anchor, className: 'dst-count', 'data-running': running > 0 ? '' : undefined, role: 'img', 'aria-label': label, title: label },
              h(Icon, { name: 'tree' }), String(rows.length)),
            box && isOpen
              ? ReactDOM.createPortal(h('div', { role: 'group', 'aria-label': label },
                rows.map((row, i) => h(KidButton, { key: row.id, row, onOpen: model.open, last: i === rows.length - 1, labels }))), box)
              : null)
        }

        // ② 마우스를 올렸을 때 뜨는 카드(공식 자리).
        function Hover({ sessionId }) {
          const labels = useLabels()
          React.useEffect(() => { model.refresh(sessionId, true) }, [sessionId])
          const rows = model.useRows(sessionId)
          if (rows.length === 0) return null
          return h('div', { className: 'dst-hover' },
            h('div', { className: 'dst-hover-head' }, formatCount(labels, rows.length, 0)),
            rows.map(row => h(KidButton, { key: row.id, row, onOpen: model.open, inHover: true, labels })))
        }

        // ③을 접고 펴는 버튼. 줄에 마우스를 올리면 나오는 버튼 줄(공식 자리)에 둔다.
        function Toggle({ sessionId }) {
          const labels = useLabels()
          const rows = model.useRows(sessionId)
          const isOpen = useOpen(sessionId)
          if (!nested || rows.length === 0) return null
          const toggleLabel = isOpen ? labels.collapse : labels.expand
          return h('button', {
            type: 'button', className: 'dst-toggle', 'aria-expanded': isOpen,
            'aria-label': toggleLabel,
            title: toggleLabel,
            onClick: () => expand.toggle(sessionId),
          }, h(Icon, { name: 'chevron' }))
        }

        if (typeof ctx.inject === 'function') {
          ctx.inject(['locale'], (scope) => {
            if (!scope?.locale) return
            scope.effect(() => localeStore.attach(scope.locale), 'dsh-subagent-tree: locale')
          })
        }

        ctx.slots.inject('sidebar.session.row.trailing', () => ctx.slots.register(
          { name: 'sidebar.session.row.trailing', id: 'dsh-subagent-tree', order: 50 }, Trailing))
        ctx.slots.inject('sidebar.session.row.hover', () => ctx.slots.register(
          { name: 'sidebar.session.row.hover', id: 'dsh-subagent-tree', order: 50 }, Hover))
        ctx.slots.inject('sidebar.workspaces.session.row.action', () => ctx.slots.register(
          { name: 'sidebar.workspaces.session.row.action', id: 'dsh-subagent-tree', order: -10 }, Toggle))
      },
    }
  },
})
