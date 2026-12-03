// 제출된 계획이 대화(채팅) 속에서 처음 제공된 위치로 이동하는 순수/DOM 헬퍼.
// scripts/build.mjs의 인라인 규칙에 따라 DPV_JUMP_ / dpv 접두사를 쓰고 외부 import 없이 작성한다.

export const DPV_JUMP_ARRIVED_ATTR = 'data-dpv-plan-arrived'
export const DPV_JUMP_MARK_MS = 1800
export const DPV_JUMP_POLL_MS = 40
export const DPV_JUMP_MAX_WAIT_MS = 640

function dpvEscapeAttrValue(value) {
  return String(value ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

export function dpvFindPlanTargetInChat(doc, { callId, turn } = {}) {
  if (!doc || typeof doc.querySelector !== 'function') return null
  if (callId !== undefined && callId !== null && String(callId) !== '') {
    const exact = doc.querySelector(`[data-plan-card="${dpvEscapeAttrValue(callId)}"]`)
    if (exact) return exact
  }
  if (turn !== undefined && turn !== null && String(turn) !== '') {
    const tail = doc.querySelector(`[data-turn-tail="${dpvEscapeAttrValue(turn)}"]`)
    if (tail) return tail
  }
  return null
}

function dpvHighlightLandedTarget(target, win) {
  if (!target || typeof target.setAttribute !== 'function') return
  target.setAttribute(DPV_JUMP_ARRIVED_ATTR, '')
  const clear = win?.setTimeout ?? (typeof setTimeout !== 'undefined' ? setTimeout : null)
  if (typeof clear === 'function') {
    clear(() => {
      try { target.removeAttribute?.(DPV_JUMP_ARRIVED_ATTR) } catch {}
    }, DPV_JUMP_MARK_MS)
  }
}

function dpvScrollBehaviorOf(win) {
  return win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'auto' : 'smooth'
}

function dpvFocusAndScroll(target, win) {
  if (!target) return
  const behavior = dpvScrollBehaviorOf(win)
  if (typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ block: 'center', inline: 'nearest', behavior })
  }
  if (typeof target.focus === 'function') {
    try { target.focus({ preventScroll: true }) } catch {}
  }
}

export function dpvJumpToPlanOrigin({ callId, turn, openView, inspectCall }, win = typeof window !== 'undefined' ? window : undefined) {
  if (typeof openView !== 'function') {
    if (typeof inspectCall === 'function' && callId !== undefined && callId !== null && String(callId) !== '') {
      inspectCall(callId)
      return { ok: true, mode: 'inspect' }
    }
    return { ok: false, mode: 'none' }
  }

  openView('chat', '')

  const doc = win?.document
  if (!doc) return { ok: true, mode: 'chat' }

  const schedule = win?.setTimeout ?? (typeof setTimeout !== 'undefined' ? setTimeout : null)
  if (typeof schedule !== 'function') {
    const immediate = dpvFindPlanTargetInChat(doc, { callId, turn })
    if (immediate) {
      dpvFocusAndScroll(immediate, win)
      dpvHighlightLandedTarget(immediate, win)
    }
    return { ok: true, mode: 'chat' }
  }

  let elapsed = 0
  let settled = false

  const attempt = () => {
    if (settled) return
    const target = dpvFindPlanTargetInChat(doc, { callId, turn })
    if (target) {
      settled = true
      dpvFocusAndScroll(target, win)
      dpvHighlightLandedTarget(target, win)
      // ChatView가 탭 복귀 직후 스크롤 복원(restore)을 한 박자 늦게 실행하는 경우를 대비해 한 번 더 보정한다.
      schedule(() => {
        if (target.isConnected !== false) dpvFocusAndScroll(target, win)
      }, 120)
      return
    }
    elapsed += DPV_JUMP_POLL_MS
    if (elapsed <= DPV_JUMP_MAX_WAIT_MS) {
      schedule(attempt, DPV_JUMP_POLL_MS)
    }
  }

  // 탭 전환 커밋과 ChatView의 초기 스크롤 복원 이후에 탐색을 시작한다.
  schedule(attempt, DPV_JUMP_POLL_MS)
  return { ok: true, mode: 'chat' }
}
