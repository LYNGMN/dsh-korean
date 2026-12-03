import { DEFAULT_DIRECTION, DIRECTIONS, SORT_KEYS } from './order.js'
// 작업 공간마다 고른 정렬 기준과 방향을 브라우저 저장소에 기억한다. 저장소가 막혀 있어도 이번 실행에서는 동작한다.
// 기억이 없는 작업 공간은 '사용자 지정 순서'(앱의 직접 정렬)다.
// 0.1.0은 '최신순으로 켠 작업 공간 id 목록'(v1)만 저장했다. v2가 없으면 그것을 '마지막 업데이트·내림차순'으로 읽는다.
const SETTINGS_KEY = 'lyngmn.dsh-workspace-sort.v2'
const LEGACY_KEY = 'lyngmn.dsh-workspace-sort.v1'

export function normalizeSetting(value) {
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

export function loadSettings(storage) {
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

export function saveSettings(storage, settings) {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    return true
  } catch {
    return false
  }
}
