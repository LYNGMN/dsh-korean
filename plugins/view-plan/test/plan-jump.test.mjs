import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DPV_JUMP_ARRIVED_ATTR, dpvFindPlanTargetInChat, dpvJumpToPlanOrigin } from '../src/plan-jump.js'

test('dpvFindPlanTargetInChat: data-plan-card를 우선 찾고 없으면 data-turn-tail로 폴백한다', () => {
  const card = { id: 'card' }
  const tail = { id: 'tail' }
  const docWithBoth = {
    querySelector: (sel) => (sel === '[data-plan-card="call\\"1"]' ? card : sel === '[data-turn-tail="3"]' ? tail : null),
  }
  assert.equal(dpvFindPlanTargetInChat(docWithBoth, { callId: 'call"1', turn: 3 }), card)

  const docWithTailOnly = {
    querySelector: (sel) => (sel === '[data-turn-tail="3"]' ? tail : null),
  }
  assert.equal(dpvFindPlanTargetInChat(docWithTailOnly, { callId: 'missing', turn: 3 }), tail)
  assert.equal(dpvFindPlanTargetInChat(docWithTailOnly, { callId: 'missing', turn: null }), null)
})

test('dpvJumpToPlanOrigin: openView로 채팅 탭을 열고 해당 카드로 스크롤·포커스·강조한다', () => {
  const opened = []
  const attrs = new Map()
  const scrolled = []
  const focused = []
  const queue = []

  const card = {
    isConnected: true,
    setAttribute: (k, v) => attrs.set(k, v),
    removeAttribute: (k) => attrs.delete(k),
    scrollIntoView: (opts) => scrolled.push(opts),
    focus: (opts) => focused.push(opts),
  }

  let mounted = false
  const win = {
    matchMedia: () => ({ matches: true }),
    setTimeout: (fn, ms) => { queue.push({ fn, ms }); return queue.length },
    document: {
      querySelector: (sel) => (mounted && sel === '[data-plan-card="p1"]' ? card : null),
    },
  }

  const res = dpvJumpToPlanOrigin({
    callId: 'p1',
    turn: 2,
    openView: (view, focus) => { opened.push([view, focus]) },
  }, win)

  assert.deepEqual(res, { ok: true, mode: 'chat' })
  assert.deepEqual(opened, [['chat', '']])
  assert.equal(queue.length, 1)

  // 첫 번째 폴링: 아직 ChatView 미마운트 → 다음 폴링 예약
  queue.shift().fn()
  assert.equal(scrolled.length, 0)
  assert.equal(queue.length, 1)

  // 두 번째 폴링: ChatView 마운트 완료 → 스크롤 + 포커스 + 도착 강조 + 보정 타이머 + 강조 해제 타이머
  mounted = true
  queue.shift().fn()
  assert.deepEqual(scrolled, [{ block: 'center', inline: 'nearest', behavior: 'auto' }])
  assert.deepEqual(focused, [{ preventScroll: true }])
  assert.equal(attrs.has(DPV_JUMP_ARRIVED_ATTR), true)

  // 나머지 타이머(120ms 재보정 + 1800ms 강조 제거) 실행
  while (queue.length > 0) queue.shift().fn()
  assert.equal(scrolled.length, 2)
  assert.equal(attrs.has(DPV_JUMP_ARRIVED_ATTR), false)
})

test('dpvJumpToPlanOrigin: openView가 없으면 inspectCall로 폴백하고 둘 다 없으면 ok: false를 돌려준다', () => {
  const inspected = []
  assert.deepEqual(
    dpvJumpToPlanOrigin({ callId: 'p1', inspectCall: (id) => inspected.push(id) }, {}),
    { ok: true, mode: 'inspect' },
  )
  assert.deepEqual(inspected, ['p1'])
  assert.deepEqual(dpvJumpToPlanOrigin({ callId: 'p1' }, {}), { ok: false, mode: 'none' })
})
