// 작업 공간 하나의 세션을 고른 기준(마지막 업데이트·생성 날짜·이름)과 방향으로 늘어놓는다.
// 고정(핀)은 맨 위, 보관은 맨 아래에 두어 DSH 기본 배치와 맞춘다. 값을 모르는 세션은 그 묶음의 맨 뒤에 둔다.
// 마지막 결정은 id로 가른다(DSH 자체 orderByRecency와 같다).
export const SORT_KEYS = ['updated', 'created', 'title']
export const DIRECTIONS = ['desc', 'asc']
// 기준을 처음 고를 때의 방향: 시각은 최근 것이 위, 이름은 가나다순.
export const DEFAULT_DIRECTION = { updated: 'desc', created: 'desc', title: 'asc' }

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

export function sortOrder(sessionIds, byId, {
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

export function sameOrder(a, b) {
  if (a === undefined || b === undefined || a.length !== b.length) return false
  return a.every((id, index) => id === b[index])
}
