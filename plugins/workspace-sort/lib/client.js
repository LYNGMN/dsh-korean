// DSH 작업 공간 우클릭 메뉴에 폴더별 '정렬 기준'을 더하는 화면 쪽 번들.
// lib/client.js는 scripts/build.mjs가 이 파일과 src/client/*.js로 만든다. 직접 고치지 않는다.
window.__ModuleLoader__.load({
  id: '@dsh-korean/workspace-sort',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const VERSION = "0.3.0"

    const SORT_KEYS = ['updated', 'created', 'title']
    const DIRECTIONS = ['desc', 'asc']
    const DEFAULT_DIRECTION = { updated: 'desc', created: 'desc', title: 'asc' }
    
    const collator = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' })
    
    function keyOf(by, id, summary, createdAt) {
      if (by === 'title') {
        const title = typeof summary.title === 'string' ? summary.title.trim() : ''
        return summary.blank === true || title === '' ? undefined : title
      }
      const raw = by === 'created' ? createdAt[id] : summary.updatedAt
      if (raw === undefined || raw === null || raw === '') return undefined
      const value = Number(raw)
      return Number.isFinite(value) ? value : undefined
    }
    
    function compareKeys(by, a, b) {
      return by === 'title' ? collator.compare(a, b) : a - b
    }
    
    function sortOrder(sessionIds, byId, {
      by = 'updated', direction = DEFAULT_DIRECTION[by] ?? 'desc', createdAt = {},
      pinnedSessionIds = [], archivedSessionIds = [],
    } = {}) {
      const pinned = new Set(pinnedSessionIds)
      const archived = new Set(archivedSessionIds)
      const sign = direction === 'asc' ? 1 : -1
      const rows = []
      for (const id of sessionIds) {
        const summary = byId[id]
        if (summary === undefined || summary === null) continue
        rows.push({
          id,
          key: keyOf(by, id, summary, createdAt),
          group: archived.has(id) ? 2 : pinned.has(id) ? 0 : 1,
        })
      }
      rows.sort((a, b) => {
        if (a.group !== b.group) return a.group - b.group
        const aKnown = a.key !== undefined
        const bKnown = b.key !== undefined
        if (aKnown !== bKnown) return aKnown ? -1 : 1
        if (aKnown) {
          const diff = compareKeys(by, a.key, b.key)
          if (diff !== 0) return sign * diff
        }
        return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
      })
      return rows.map(row => row.id)
    }
    
    function sameOrder(a, b) {
      if (a === undefined || b === undefined || a.length !== b.length) return false
      return a.every((id, index) => id === b[index])
    }
    
    const SETTINGS_KEY = 'lyngmn.dsh-workspace-sort.v2'
    const LEGACY_KEY = 'lyngmn.dsh-workspace-sort.v1'
    
    function normalizeSetting(value) {
      if (value === null || typeof value !== 'object' || !SORT_KEYS.includes(value.by)) return undefined
      const direction = DIRECTIONS.includes(value.direction) ? value.direction : DEFAULT_DIRECTION[value.by]
      return { by: value.by, direction }
    }
    
    function readJson(storage, key) {
      try {
        const raw = storage.getItem(key)
        return raw === null || raw === undefined ? undefined : JSON.parse(raw)
      } catch {
        return null
      }
    }
    
    function loadSettings(storage) {
      const settings = {}
      const saved = readJson(storage, SETTINGS_KEY)
      if (saved !== undefined) {
        if (saved === null || typeof saved !== 'object' || Array.isArray(saved)) return settings
        for (const [id, value] of Object.entries(saved)) {
          const setting = normalizeSetting(value)
          if (id !== '' && setting !== undefined) settings[id] = setting
        }
        return settings
      }
      const legacy = readJson(storage, LEGACY_KEY)
      if (Array.isArray(legacy)) {
        for (const id of legacy) if (typeof id === 'string' && id !== '') settings[id] = { by: 'updated', direction: 'desc' }
      }
      return settings
    }
    
    function saveSettings(storage, settings) {
      try {
        storage.setItem(SETTINGS_KEY, JSON.stringify(settings))
        return true
      } catch {
        return false
      }
    }
    
    function createCreatedTimes({ fetchCreated, onChange = () => {} }) {
      let byId = {}
      let status = 'idle'
      let pending = false
      let again = false
      const asked = new Set()
    
      function load() {
        if (pending) {
          again = true
          return
        }
        pending = true
        Promise.resolve()
          .then(fetchCreated)
          .then(
            value => {
              byId = value !== null && typeof value === 'object' ? { ...value } : {}
              status = 'ready'
            },
            () => {
              if (status !== 'ready') status = 'failed'
            },
          )
          .then(() => {
            pending = false
            if (again) {
              again = false
              load()
              return
            }
            onChange()
          })
      }
    
      return {
        status: () => status,
        times: () => byId,
        // 메뉴를 열 때 미리 받아 두어, 받을 수 없으면 '생성 날짜'를 흐리게 보인다. 실패했으면 메뉴를 열 때 다시 해 본다.
        prefetch() {
          if ((status === 'idle' || status === 'failed') && !pending) load()
        },
        // 이 세션들의 생성 시각이 모두 준비됐으면 'ready', 받는 중이면 'pending', 받을 수 없으면 'failed'.
        ensure(ids) {
          if (status === 'failed') return 'failed'
          const missing = ids.filter(id => byId[id] === undefined && !asked.has(id))
          if (missing.length > 0) {
            for (const id of missing) asked.add(id)
            load()
            return 'pending'
          }
          return pending ? 'pending' : 'ready'
        },
      }
    }
    
    const ALWAYS_READY = { ensure: () => 'ready', times: () => ({}) }
    
    function createSorter({
      loadSettings, saveSettings, readSnapshots, writeOrder, created = ALWAYS_READY, onChange = () => {},
    }) {
      const settings = new Map(Object.entries(loadSettings()))
      const applied = new Map()
    
      const save = () => saveSettings(Object.fromEntries(settings))
    
      // 'written'(썼다) · 'same'(이미 그 순서) · 'pending'(자료가 덜 와서 나중에) · 'failed'(앱 저장소에 못 씀)
      function apply(workspaceId, force = false) {
        const setting = settings.get(workspaceId)
        if (setting === undefined) return 'same'
        const { workspaces, sessions } = readSnapshots()
        const workspace = workspaces.items.find(item => item.workspaceId === workspaceId)
        if (workspace === undefined) return 'pending'
        if (workspace.sessionIds.some(id => sessions.byId[id] === undefined || sessions.byId[id] === null)) return 'pending'
        let createdAt = {}
        if (setting.by === 'created') {
          if (created.ensure(workspace.sessionIds) !== 'ready') return 'pending'
          createdAt = created.times()
        }
        const order = sortOrder(workspace.sessionIds, sessions.byId, {
          ...setting,
          createdAt,
          pinnedSessionIds: workspaces.pinnedSessionIds,
          archivedSessionIds: workspaces.archivedSessionIds,
        })
        if (!force && sameOrder(applied.get(workspaceId), order)) return 'same'
        if (writeOrder(workspaceId, order) !== true) return 'failed'
        applied.set(workspaceId, order)
        return 'written'
      }
    
      // 새 설정을 바로 한 번 맞춰 보고, 앱 저장소에 쓸 수 없으면 예전 설정으로 돌린다.
      function set(workspaceId, setting) {
        const previous = settings.get(workspaceId)
        settings.set(workspaceId, setting)
        applied.delete(workspaceId)
        if (apply(workspaceId, true) === 'failed') {
          if (previous === undefined) settings.delete(workspaceId)
          else settings.set(workspaceId, previous)
          return false
        }
        save()
        onChange()
        return true
      }
    
      function disable(workspaceId) {
        const had = settings.delete(workspaceId)
        applied.delete(workspaceId)
        if (had) save()
        onChange()
      }
    
      return {
        setting: workspaceId => settings.get(workspaceId),
        isOn: workspaceId => settings.has(workspaceId),
        // 기준을 고른다. 'manual'이면 앱의 직접 정렬로 돌아간다. 같은 기준을 다시 고르면 방향은 그대로 둔다.
        choose(workspaceId, by) {
          if (by === 'manual') {
            disable(workspaceId)
            return true
          }
          if (!SORT_KEYS.includes(by)) return false
          const current = settings.get(workspaceId)
          if (current?.by === by) return true
          return set(workspaceId, { by, direction: DEFAULT_DIRECTION[by] })
        },
        // 방향은 기준을 고른 작업 공간에서만 바꿀 수 있다.
        setDirection(workspaceId, direction) {
          const current = settings.get(workspaceId)
          if (current === undefined || !DIRECTIONS.includes(direction)) return false
          if (current.direction === direction) return true
          return set(workspaceId, { ...current, direction })
        },
        disable,
        // 사람이 정렬 중인 작업 공간의 세션을 끌어 옮기면 그 순서를 존중해 사용자 지정 순서로 돌린다. 옮긴 순서는 앱이 이미 저장했다.
        noteManualOrder(workspaceId) {
          if (!settings.has(workspaceId)) return false
          disable(workspaceId)
          return true
        },
        // 세션 목록이 바뀔 때마다 기준을 고른 작업 공간만 다시 맞춘다. 사라진 작업 공간은 기억에서 지운다.
        refresh() {
          const { workspaces } = readSnapshots()
          const alive = new Set(workspaces.items.map(item => item.workspaceId))
          let pruned = false
          for (const id of [...settings.keys()]) {
            if (alive.size > 0 && !alive.has(id)) {
              settings.delete(id)
              applied.delete(id)
              pruned = true
            }
          }
          if (pruned) save()
          for (const id of settings.keys()) apply(id)
        },
        settings: () => Object.fromEntries(settings),
      }
    }
    
    function storeOf(entry) {
      return entry?.store ?? entry?.options?.store ?? entry?.definition?.store ?? entry?.registration?.store
    }
    
    function findViewActions(slots, report = () => {}) {
      try {
        const entries = slots.entries('sidebar.workspaces')
        for (const entry of entries) {
          const handle = storeOf(entry)
          const instance = typeof handle?.create === 'function' ? handle.create() : undefined
          const actions = instance?.actions
          if (typeof actions?.setSessionOrder === 'function') return actions
        }
        // 찾지 못한 이유를 값 없이 모양만 남긴다(개인 정보가 들어갈 자리가 없다).
        report(`sidebar.workspaces 등록 ${entries.length}개, 키: ${entries.map(entry => Object.keys(entry ?? {}).join('/')).join(' | ')}`)
      } catch (error) {
        report(`등록부를 읽지 못했어요: ${error instanceof Error ? error.message : 'unknown'}`)
      }
      return null
    }
    
    function watchManualOrder(actions, onManualOrder) {
      const original = actions.setSessionOrder
      const watched = function setSessionOrder(accountKey, ...rest) {
        const result = original.call(this, accountKey, ...rest)
        try {
          onManualOrder(accountKey)
        } catch {
          // 플러그인 쪽 실패가 앱의 끌어 놓기를 막지 않게 한다.
        }
        return result
      }
      let watching = false
      try {
        actions.setSessionOrder = watched
        watching = actions.setSessionOrder === watched
      } catch {
        watching = false
      }
      return {
        watching,
        writer: { setSessionOrder: (...args) => original.apply(actions, args) },
        dispose() {
          if (watching && actions.setSessionOrder === watched) actions.setSessionOrder = original
          watching = false
        },
      }
    }
    
    function writeWorkspaceOrder(actions, workspaceId, order) {
      try {
        actions.setSessionOrder(workspaceId, order, {})
        return true
      } catch {
        return false
      }
    }
    
    const SORT_ICON_KEY = 'dsh-workspace-sort.sort'
    const CHECK_ICON_KEY = 'dsh-workspace-sort.check'
    const BLANK_ICON_KEY = 'dsh-workspace-sort.blank'
    
    const TEXT_BY_LOCALE = {
      ko: {
        menu: '정렬 기준',
        updated: '마지막 업데이트',
        created: '생성 날짜',
        title: '이름',
        manual: '사용자 지정 순서',
        desc: '내림차순',
        asc: '오름차순',
      },
      en: {
        menu: 'Sort by',
        updated: 'Last updated',
        created: 'Date created',
        title: 'Name',
        manual: 'Custom order',
        desc: 'Descending',
        asc: 'Ascending',
      },
      zh: {
        menu: '排序方式',
        updated: '最后更新',
        created: '创建日期',
        title: '名称',
        manual: '自定义顺序',
        desc: '降序',
        asc: '升序',
      },
      ja: {
        menu: '並び替え',
        updated: '最終更新',
        created: '作成日',
        title: '名前',
        manual: 'カスタム順',
        desc: '降順',
        asc: '昇順',
      },
      es: {
        menu: 'Ordenar por',
        updated: 'Última actualización',
        created: 'Fecha de creación',
        title: 'Nombre',
        manual: 'Orden personalizado',
        desc: 'Descendente',
        asc: 'Ascendente',
      },
      fr: {
        menu: 'Trier par',
        updated: 'Dernière mise à jour',
        created: 'Date de création',
        title: 'Nom',
        manual: 'Ordre personnalisé',
        desc: 'Décroissant',
        asc: 'Croissant',
      },
      de: {
        menu: 'Sortieren nach',
        updated: 'Zuletzt aktualisiert',
        created: 'Erstellungsdatum',
        title: 'Name',
        manual: 'Benutzerdefiniert',
        desc: 'Absteigend',
        asc: 'Aufsteigend',
      },
      ru: {
        menu: 'Сортировка',
        updated: 'Последнее обновление',
        created: 'Дата создания',
        title: 'Название',
        manual: 'Свой порядок',
        desc: 'По убыванию',
        asc: 'По возрастанию',
      },
      pt: {
        menu: 'Ordenar por',
        updated: 'Última atualização',
        created: 'Data de criação',
        title: 'Nome',
        manual: 'Ordem personalizada',
        desc: 'Decrescente',
        asc: 'Crescente',
      },
    }
    
    function menuTextFor(locale) {
      const raw = String(locale ?? '').trim().toLowerCase()
      if (!raw) return TEXT_BY_LOCALE.ko
      const base = raw.split(/[-_]/)[0]
      return TEXT_BY_LOCALE[base] ?? TEXT_BY_LOCALE.en
    }
    
    const LINE = { stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' }
    
    function icon(name, ...paths) {
      return h('svg', {
        width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', strokeWidth: 1.5,
        'aria-hidden': 'true', 'data-icon': `dsh-workspace-sort-${name}`,
      }, ...paths.map(d => h('path', { d, ...LINE })))
    }
    
    function SortIcon() {
      return icon('sort', 'm3 16 4 4 4-4', 'M7 20V4', 'm21 8-4-4-4 4', 'M17 4v16')
    }
    
    function CheckIcon() {
      return icon('check', 'M20 6 9 17l-5-5')
    }
    
    function BlankIcon() {
      return icon('blank')
    }
    
    const mark = selected => ({ key: selected ? CHECK_ICON_KEY : BLANK_ICON_KEY })
    
    function registerSortMenu(ctx, { sorter, available, created, menuSource, getLocale }) {
      for (const [key, component] of [[SORT_ICON_KEY, SortIcon], [CHECK_ICON_KEY, CheckIcon], [BLANK_ICON_KEY, BlankIcon]]) {
        ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({ name: 'contextMenu.icon', key }, component))
      }
      ctx.effect(() => ctx.contextMenus.register({
        id: 'dsh-workspace-sort.sort', target: 'workspace', order: 250,
        observe: () => [menuSource],
        resolve: ({ workspaceId }) => {
          if (!available()) return []
          created.prefetch()
          const t = menuTextFor(typeof getLocale === 'function' ? getLocale() : '')
          const setting = sorter.setting(workspaceId)
          const by = setting?.by ?? 'manual'
          const keyItem = id => ({
            id,
            label: t[id],
            icon: mark(by === id),
            ...(id === 'created' && created.status() === 'failed' ? { disabled: true } : {}),
            run: () => { sorter.choose(workspaceId, id) },
          })
          const directionItem = (id, separatorBefore = false) => ({
            id,
            label: t[id],
            icon: mark(setting?.direction === id),
            ...(separatorBefore ? { separatorBefore: true } : {}),
            ...(setting === undefined ? { disabled: true } : {}),
            run: () => { sorter.setDirection(workspaceId, id) },
          })
          return [{
            id: 'sort',
            label: t.menu,
            icon: { key: SORT_ICON_KEY },
            children: [
              keyItem('updated'),
              keyItem('created'),
              keyItem('title'),
              keyItem('manual'),
              directionItem('desc', true),
              directionItem('asc'),
            ],
          }]
        },
      }), 'dsh-workspace-sort: menu')
    }

    return {
      inject: ['slots', 'contextMenus', 'sessions', 'workspaces'],
      apply(ctx) {
        let watch = null
        let reported = false
        const reportOnce = message => {
          if (reported) return
          reported = true
          console.warn(`[dsh-workspace-sort] 앱 보기 저장소를 찾지 못했어요. ${message}`)
        }
        // 찾으면 곧바로 사람이 끌어 옮기는 것을 지켜보고, 플러그인은 감싸기 전 원래 함수로 쓴다.
        const getActions = () => {
          if (watch === null) {
            const actions = findViewActions(ctx.slots, reportOnce)
            if (actions !== null) watch = watchManualOrder(actions, accountKey => { sorter.noteManualOrder(accountKey) })
          }
          return watch === null ? null : watch.writer
        }
        ctx.effect(() => () => { if (watch !== null) watch.dispose() }, 'dsh-workspace-sort: manual order watch')

        // 열려 있는 메뉴가 고른 기준·생성 시각 상태 변화를 알 수 있게 하는 관찰 원천.
        const listeners = new Set()
        let version = 0
        const menuSource = {
          subscribe: listener => { listeners.add(listener); return () => { listeners.delete(listener) } },
          getSnapshot: () => version,
        }
        const notify = () => { version += 1; for (const listener of [...listeners]) listener() }

        let timer = null
        let disposed = false
        const schedule = () => {
          if (timer !== null || disposed) return
          timer = setTimeout(() => { timer = null; sorter.refresh() }, 150)
        }

        const created = createCreatedTimes({
          fetchCreated: async () => {
            const response = await fetch('/api/workspace-sort/created', { credentials: 'same-origin', cache: 'no-store' })
            if (!response.ok) throw new Error(`status ${response.status}`)
            const payload = await response.json()
            if (payload === null || typeof payload !== 'object' || payload.ok !== true) throw new Error('bad response')
            return payload.value
          },
          // 생성 시각이 도착하면 메뉴를 다시 그리고, 생성 날짜로 정렬하던 폴더를 맞춘다.
          onChange: () => { notify(); schedule() },
        })

        const sorter = createSorter({
          loadSettings: () => loadSettings(window.localStorage),
          saveSettings: settings => saveSettings(window.localStorage, settings),
          readSnapshots: () => ({
            workspaces: ctx.workspaces.list.getSnapshot(),
            sessions: ctx.sessions.list.getSnapshot(),
          }),
          writeOrder: (workspaceId, order) => {
            const target = getActions()
            return target !== null && writeWorkspaceOrder(target, workspaceId, order)
          },
          created,
          onChange: notify,
        })

        let localeService = null
        const getLocale = () => localeService?.getLocale?.()?.active || (typeof document !== 'undefined' ? document.documentElement?.lang : '') || ''
        if (typeof ctx.inject === 'function') {
          ctx.inject(['locale'], scope => {
            if (!scope?.locale) return
            localeService = scope.locale
            notify()
            scope.effect(() => {
              const unsub = typeof scope.locale.subscribe === 'function' ? scope.locale.subscribe(notify) : () => {}
              return () => { unsub?.(); if (localeService === scope.locale) localeService = null; notify() }
            }, 'dsh-workspace-sort: locale')
          })
        } else if (ctx.locale) {
          localeService = ctx.locale
          if (typeof localeService.subscribe === 'function') {
            ctx.effect(() => localeService.subscribe(notify), 'dsh-workspace-sort: locale')
          }
        }

        registerSortMenu(ctx, { sorter, available: () => getActions() !== null, created, menuSource, getLocale })

        // 세션·작업 공간 목록이 바뀔 때마다 기준을 고른 폴더만 다시 맞춘다. 연달아 오는 변경은 한 번으로 모은다.
        for (const source of [ctx.sessions.list, ctx.workspaces.list]) {
          ctx.effect(() => source.subscribe(schedule), 'dsh-workspace-sort: follow list')
        }
        ctx.effect(() => () => {
          disposed = true
          if (timer !== null) clearTimeout(timer)
        }, 'dsh-workspace-sort: timer')
        schedule()
        void VERSION
      },
    }
  },
})
