import { DEFAULT_DIRECTION, DIRECTIONS, SORT_KEYS, sameOrder, sortOrder } from './order.js'
// 정렬 기준을 고른 작업 공간의 순서를 맞춘다. 읽기·쓰기 통로는 밖에서 받아 와서 앱 없이도 시험할 수 있다.
// readSnapshots(): { workspaces: {items, pinnedSessionIds, archivedSessionIds}, sessions: {byId} }
// writeOrder(workspaceId, order): 앱의 보기 저장소에 이 작업 공간의 직접 정렬 순서로 쓴다. 쓸 수 없으면 false.
// created: 생성 시각 공급원(created.js). 생성 날짜로 정렬할 때만 쓴다.
const ALWAYS_READY = { ensure: () => 'ready', times: () => ({}) }

export function createSorter({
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
