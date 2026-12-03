// 세션 생성 시각은 화면의 세션 목록에 없어서 플러그인 Host 쪽(/api/workspace-sort/created)에서 받아 온다.
// 한 번에 하나만 받아 오고, 받는 중에 또 필요해지면 끝난 뒤 한 번 더 받는다.
// 받아 온 뒤에도 없는 id는 다시 묻지 않는다(그 세션은 생성 날짜를 모르는 것으로 보고 맨 뒤에 둔다).
export function createCreatedTimes({ fetchCreated, onChange = () => {} }) {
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
