// DSH 작업 공간 우클릭 메뉴에 폴더별 '정렬 기준'을 더하는 화면 쪽 번들.
// lib/client.js는 scripts/build.mjs가 이 파일과 src/client/*.js로 만든다. 직접 고치지 않는다.
window.__ModuleLoader__.load({
  id: '@dsh-korean/workspace-sort',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const VERSION = __VERSION__

    __PURE__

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

        registerSortMenu(ctx, { sorter, available: () => getActions() !== null, created, menuSource })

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
