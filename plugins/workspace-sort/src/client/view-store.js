// DSH 사이드바가 쓰는 보기 저장소(직접 정렬 순서)를 슬롯 등록부에서 찾는다. 앱이 공식으로 내보내는 통로가 아니라서
// 못 찾거나 모양이 다르면 null을 돌려주고, 그때는 메뉴 줄을 보이지 않는다(잘못 쓰는 것보다 낫다).
// 등록 항목의 모양이 판마다 다를 수 있어 store가 놓일 만한 자리를 몇 군데 본다.
function storeOf(entry) {
  return entry?.store ?? entry?.options?.store ?? entry?.definition?.store ?? entry?.registration?.store
}

export function findViewActions(slots, report = () => {}) {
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

// 앱이 작업 공간 순서를 setSessionOrder로 쓰는 곳은 사이드바에서 세션을 끌어 놓을 때뿐이다. 사이드바는 렌더러가 넘긴
// 이 actions 객체에서 부를 때마다 함수를 찾으므로, 감싸 두면 사람이 옮긴 작업 공간을 알 수 있다.
// 플러그인은 감싸기 전 원래 함수로 쓰니 자기 쓰기를 손으로 옮긴 것으로 착각하지 않는다.
// 감쌀 수 없으면(얼린 객체 등) 알림 없이 예전처럼 동작한다.
export function watchManualOrder(actions, onManualOrder) {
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

// 이 작업 공간의 순서만 바꾼다. 세 번째 인자는 '최신순 → 직접 정렬'로 바뀔 때 다른 작업 공간의 기존 순서를 가져오는 자리인데,
// 다른 작업 공간 순서는 건드리지 않으려고 비워 둔다(저장 순서가 없는 폴더는 DSH가 최신순으로 이어 붙인다).
export function writeWorkspaceOrder(actions, workspaceId, order) {
  try {
    actions.setSessionOrder(workspaceId, order, {})
    return true
  } catch {
    return false
  }
}
