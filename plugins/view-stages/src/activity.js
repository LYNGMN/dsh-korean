// 편집 도구 호출을 세는 가벼운 대화 대상. 화면은 rev가 바뀔 때만 작업 단계를 다시 읽는다.
export const ACTIVITY_ID = 'dsh-git-stage-activity'
export const ACTIVITY_KIND = 'dsh-git-stage.activity'
export const EMPTY_ACTIVITY = Object.freeze({ rev: 0 })

const EDIT_TOOLS = new Set(['edit', 'write'])

export function matchActivity(event) {
  if (event?.type !== 'tool/call') return null
  const data = event.data ?? {}
  if (!EDIT_TOOLS.has(data.name)) return null
  const id = data.callId
  if (typeof id !== 'string' || id === '') return null
  return { id, role: 'start' }
}

export function activityNodeOf(context) {
  const data = context.state
  if (data === null || typeof data !== 'object') return null
  return { key: context.key, kind: ACTIVITY_KIND, id: context.id, target: ACTIVITY_ID, data }
}

export function createActivityBuilder() {
  let rev = 0
  let snapshot = EMPTY_ACTIVITY
  const take = node => {
    if (node.kind !== ACTIVITY_KIND) return false
    const seq = Number(node.data?.seq ?? 0)
    if (!Number.isFinite(seq) || seq <= rev) return false
    rev = seq
    snapshot = { rev }
    return true
  }
  return {
    empty: EMPTY_ACTIVITY,
    replace({ nodes }) {
      rev = 0
      snapshot = EMPTY_ACTIVITY
      for (const node of nodes) take(node)
      return snapshot
    },
    apply({ upserts }) {
      for (const node of upserts) take(node)
      return snapshot
    },
  }
}
