import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  ARM_MS, FOLLOW_UP_MS, REPLAY_DELAY_MS,
  createEnterController, detectBusyMode, enterChord, isHangul, normalizeEnterKey, resolveEnterAction,
} from '../src/enter-rules.js'

const key = (over = {}) => ({
  key: 'Enter', code: 'Enter', keyCode: 13, isTrusted: true, isComposing: false, repeat: false,
  shiftKey: false, altKey: false, metaKey: false, ctrlKey: false, ...over,
})

// 시계와 타이머를 손으로 돌리는 처리기.
function rig({ mode = 'send', menu = false, busy = 'idle', isApple = true } = {}) {
  let t = 1000
  const timers = []
  const presses = []
  const state = { mode, menu, busy }
  const c = createEnterController({
    now: () => t,
    later: (fn, ms) => timers.push({ at: t + ms, fn }),
    enterKey: () => state.mode,
    menuOpen: () => state.menu,
    busyMode: () => state.busy,
    isApple,
    press: k => presses.push(k),
  })
  const advance = (ms) => {
    t += ms
    for (const timer of timers.splice(0)) {
      if (timer.at <= t) timer.fn()
      else timers.push(timer)
    }
  }
  return { c, presses, advance, state }
}

test('Enter 조합 이름: macOS와 Windows/Linux에서 주 조합 키를 구분한다', () => {
  assert.equal(enterChord(key()), 'plain')
  assert.equal(enterChord(key({ metaKey: true }), { isApple: true }), 'mod')
  assert.equal(enterChord(key({ ctrlKey: true }), { isApple: true }), 'other-mod')
  assert.equal(enterChord(key({ shiftKey: true, metaKey: true }), { isApple: true }), 'shift-mod')
  assert.equal(enterChord(key({ ctrlKey: true }), { isApple: false }), 'mod')
  assert.equal(enterChord(key({ metaKey: true }), { isApple: false }), 'other-mod')
  assert.equal(enterChord(key({ shiftKey: true, ctrlKey: true }), { isApple: false }), 'shift-mod')
  assert.equal(enterChord(key({ shiftKey: true })), null)
  assert.equal(enterChord(key({ altKey: true })), null)
  assert.equal(enterChord(key({ metaKey: true, ctrlKey: true })), null)
  assert.equal(enterChord(key({ key: 'a', code: 'KeyA' })), null)
  assert.equal(enterChord(key({ key: 'Process', keyCode: 229 })), 'plain', 'IME가 key를 Process로 바꿔도 물리 키로 안다')
  assert.equal(enterChord(key({ code: 'NumpadEnter' })), 'plain')
})

test('단추 라벨에서 DSH 작업 중 상태(대기열·끼어들기·중지·쉬는 중)를 정확히 읽는다', () => {
  assert.equal(detectBusyMode(['메시지 보내기']), 'idle')
  assert.equal(detectBusyMode(['Send message']), 'idle')
  assert.equal(detectBusyMode(['대기열에 추가']), 'queue')
  assert.equal(detectBusyMode(['Queue message']), 'queue')
  assert.equal(detectBusyMode(['끼어들기로 보내기']), 'steer')
  assert.equal(detectBusyMode(['Steer message']), 'steer')
  assert.equal(detectBusyMode(['생성 중지']), 'stop')
  assert.equal(detectBusyMode(['Stop generating']), 'stop')
  // 대기열 목록 안의 개별 끼어들기 단추는 전송 단추로 오인하지 않는다.
  assert.equal(detectBusyMode(['대기 중인 메시지 끼어들기로 보내기', '대기열에 추가']), 'queue')
  assert.equal(detectBusyMode(['Steer queued message', 'Stop generating']), 'stop')
  assert.equal(detectBusyMode([]), 'idle')
})

test('설정값은 send·newline 둘뿐이고 모르는 값은 보내기(send)다', () => {
  assert.equal(normalizeEnterKey('newline'), 'newline')
  assert.equal(normalizeEnterKey('send'), 'send')
  assert.equal(normalizeEnterKey(null), 'send')
  assert.equal(normalizeEnterKey('x'), 'send')
})

test('한글 판별', () => {
  assert.ok(isHangul('안'))
  assert.ok(isHangul('ㄱ'))
  assert.ok(!isHangul('あ'))
  assert.ok(!isHangul(''))
  assert.ok(!isHangul(undefined))
})

test('보내기: 조합 중 Enter 한 번으로 확정 뒤 보낸다(macOS 순서)', () => {
  const { c, presses, advance } = rig()
  c.compositionStart()
  assert.equal(c.keydown(key({ isComposing: true, keyCode: 229 })), 'pass', '조합 확정은 IME에 맡긴다')
  c.compositionEnd('요')
  assert.equal(c.keydown(key()), 'consume', '확정 직후 다시 오는 Enter는 줄바꿈이 되지 않게 먹는다')
  advance(REPLAY_DELAY_MS - 1)
  assert.deepEqual(presses, [], 'DSH가 조합 중으로 보는 10ms가 지나기 전에는 누르지 않는다')
  advance(1)
  assert.deepEqual(presses, [{ chord: 'plain', newline: false }])
  advance(FOLLOW_UP_MS)
  assert.equal(c.keydown(key()), 'pass', '다음 Enter는 DSH가 그대로 보낸다')
  assert.equal(presses.length, 1)
})

test('보내기: compositionend가 먼저 오고 Enter가 keyCode 229로 와도 한 번에 보낸다', () => {
  const { c, presses, advance } = rig()
  c.compositionStart()
  c.compositionEnd('다')
  advance(2)
  assert.equal(c.keydown(key({ keyCode: 229 })), 'consume')
  advance(REPLAY_DELAY_MS)
  assert.deepEqual(presses, [{ chord: 'plain', newline: false }])
})

test('보내기(작업 중 DSH=대기열): Enter는 대기열, Cmd+Enter는 끼어들기, macOS Ctrl+Enter는 막는다', () => {
  const { c, presses } = rig({ mode: 'send', busy: 'queue', isApple: true })
  assert.equal(c.keydown(key()), 'pass', 'DSH가 대기열이므로 일반 Enter 그대로 전달')
  assert.equal(c.keydown(key({ metaKey: true })), 'pass', 'DSH가 대기열이므로 Cmd+Enter 그대로 전달(끼어들기)')
  assert.equal(c.keydown(key({ ctrlKey: true })), 'consume', 'macOS에서 Ctrl+Enter는 실수 끼어들기를 막는다')
  assert.equal(c.keydown(key({ shiftKey: true })), 'pass', 'Shift+Enter는 늘 DSH 줄바꿈')
  assert.deepEqual(presses, [])
})

test('보내기(작업 중 DSH=끼어들기): DSH 설정이 끼어들기여도 Enter는 무조건 대기열, Cmd+Enter는 끼어들기다', () => {
  const { c, presses, advance } = rig({ mode: 'send', busy: 'steer', isApple: true })
  // 일반 Enter → DSH 반대 동작(Cmd+Enter)으로 바꿔 대기열에 넣는다.
  assert.equal(c.keydown(key()), 'consume')
  assert.deepEqual(presses, [{ chord: 'meta', newline: false }])
  // Cmd+Enter → DSH 기본 동작(일반 Enter)으로 바꿔 끼어들기로 보낸다.
  assert.equal(c.keydown(key({ metaKey: true })), 'consume')
  assert.deepEqual(presses, [
    { chord: 'meta', newline: false },
    { chord: 'plain', newline: false },
  ])
  // 한글 조합 중 Enter도 대기열(meta)로 들어간다.
  c.compositionStart()
  c.keydown(key({ isComposing: true, keyCode: 229 }))
  c.compositionEnd('요')
  advance(REPLAY_DELAY_MS)
  assert.deepEqual(presses[2], { chord: 'meta', newline: false })
})

test('보내기(Windows/Linux): 작업 중 Ctrl+Enter로 끼어들기, Meta+Enter는 막는다', () => {
  const { c, presses } = rig({ mode: 'send', busy: 'steer', isApple: false })
  assert.equal(c.keydown(key()), 'consume')
  assert.deepEqual(presses, [{ chord: 'ctrl', newline: false }])
  assert.equal(c.keydown(key({ ctrlKey: true })), 'consume')
  assert.deepEqual(presses[1], { chord: 'plain', newline: false })
  assert.equal(c.keydown(key({ metaKey: true })), 'consume')
  assert.equal(presses.length, 2)
})

test('조합 중 Cmd+Enter도 한 번에 끼어들기로 보낸다', () => {
  const { c, presses, advance } = rig({ mode: 'send', busy: 'queue', isApple: true })
  c.compositionStart()
  c.keydown(key({ isComposing: true, keyCode: 229, metaKey: true }))
  c.compositionEnd('끝')
  advance(REPLAY_DELAY_MS)
  assert.deepEqual(presses, [{ chord: 'meta', newline: false }])
})

test('조합 중 Shift+Enter는 손대지 않는다', () => {
  const { c, presses, advance } = rig()
  c.compositionStart()
  assert.equal(c.keydown(key({ isComposing: true, keyCode: 229, shiftKey: true })), 'pass')
  c.compositionEnd('줄')
  advance(REPLAY_DELAY_MS)
  assert.deepEqual(presses, [])
})

test('한글이 아닌 조합(일본어 후보 고르기 등)은 예전 DSH 동작 그대로다', () => {
  const { c, presses, advance } = rig()
  c.compositionStart()
  c.keydown(key({ isComposing: true, keyCode: 229 }))
  c.compositionEnd('日本')
  assert.equal(c.keydown(key()), 'pass')
  advance(REPLAY_DELAY_MS)
  assert.deepEqual(presses, [])
})

test('조합을 취소하면(빈 확정) 보내지 않는다', () => {
  const { c, presses, advance } = rig()
  c.compositionStart()
  c.keydown(key({ isComposing: true, keyCode: 229 }))
  c.compositionEnd('')
  advance(REPLAY_DELAY_MS)
  assert.deepEqual(presses, [])
})

test('조합 중 Enter 뒤 오래 지나 끝난 조합은 Enter 확정으로 보지 않는다', () => {
  const { c, presses, advance } = rig()
  c.compositionStart()
  c.keydown(key({ isComposing: true, keyCode: 229 }))
  advance(ARM_MS)
  c.compositionEnd('가')
  advance(REPLAY_DELAY_MS)
  assert.deepEqual(presses, [])
})

test('조합 중 다른 키를 누르거나 포커스를 잃으면 이전 Enter 예약을 비운다', () => {
  const { c, presses, advance } = rig({ mode: 'send', busy: 'queue' })
  c.compositionStart()
  c.keydown(key({ isComposing: true, keyCode: 229, metaKey: true }))
  // 다른 글자 키를 누르면 예약된 Cmd+Enter가 지워진다.
  c.keydown(key({ key: 'Backspace', code: 'Backspace', isComposing: true }))
  c.compositionEnd('가')
  advance(REPLAY_DELAY_MS)
  assert.deepEqual(presses, [])

  // blur / compositioncancel로 reset되면 composing이 고착되지 않는다.
  c.compositionStart()
  c.keydown(key({ isComposing: true, keyCode: 229 }))
  c.reset()
  c.compositionEnd('나')
  advance(REPLAY_DELAY_MS)
  assert.deepEqual(presses, [])
})

test('줄바꿈: Enter는 줄바꿈, Cmd+Enter는 작업 중 대기열, Shift+Cmd+Enter는 끼어들기다', () => {
  const { c, presses, state } = rig({ mode: 'newline', busy: 'queue', isApple: true })
  assert.equal(c.keydown(key()), 'consume')
  assert.deepEqual(presses[0], { chord: 'plain', newline: true })
  assert.equal(c.keydown(key({ repeat: true })), 'consume', '누르고 있으면 줄이 계속 바뀐다')
  assert.equal(presses.length, 2)
  // Cmd+Enter → DSH가 대기열 모드이므로 일반 Enter로 바꿔 끼어들기가 아닌 대기열에 넣는다.
  assert.equal(c.keydown(key({ metaKey: true })), 'consume')
  assert.deepEqual(presses[2], { chord: 'plain', newline: false })
  // Shift+Cmd+Enter → 끼어들기(meta).
  assert.equal(c.keydown(key({ shiftKey: true, metaKey: true })), 'consume')
  assert.deepEqual(presses[3], { chord: 'meta', newline: false })
  // 입력창이 비어 있고 작업 중(stop)일 때 Cmd+Enter는 대기열 전체 일괄 끼어들기를 막는다(1개씩 순차 처리).
  state.busy = 'stop'
  assert.equal(c.keydown(key({ metaKey: true })), 'consume')
  assert.equal(c.keydown(key({ shiftKey: true, metaKey: true })), 'consume')
  assert.equal(presses.length, 4)
  // DSH가 끼어들기 모드여도 Cmd+Enter는 대기열(meta), Shift+Cmd+Enter는 끼어들기(plain).
  state.busy = 'steer'
  assert.equal(c.keydown(key({ metaKey: true })), 'pass')
  assert.equal(c.keydown(key({ shiftKey: true, metaKey: true })), 'consume')
  assert.deepEqual(presses[4], { chord: 'plain', newline: false })
})

test('보내기: 입력창이 비어 있고 작업 중(stop)일 때 Cmd+Enter로 대기열 전체가 한꺼번에 전송되지 않게 막는다', () => {
  const { c, presses } = rig({ mode: 'send', busy: 'stop', isApple: true })
  assert.equal(c.keydown(key({ metaKey: true })), 'consume')
  assert.deepEqual(presses, [])
})

test('줄바꿈: 조합 중 Enter 한 번이면 확정하고 줄 하나만 바꾼다', () => {
  const { c, presses, advance } = rig({ mode: 'newline' })
  c.compositionStart()
  c.keydown(key({ isComposing: true, keyCode: 229 }))
  c.compositionEnd('줄')
  assert.equal(c.keydown(key()), 'consume')
  advance(REPLAY_DELAY_MS)
  assert.deepEqual(presses, [{ chord: 'plain', newline: true }])
})

test('줄바꿈이어도 자동완성 메뉴가 열려 있으면 Enter는 DSH가 항목을 고른다', () => {
  const { c, presses, advance, state } = rig({ mode: 'newline', menu: true })
  assert.equal(c.keydown(key()), 'pass')
  c.compositionStart()
  c.keydown(key({ isComposing: true, keyCode: 229 }))
  c.compositionEnd('계')
  advance(REPLAY_DELAY_MS)
  assert.deepEqual(presses, [{ chord: 'plain', newline: false }], '확정 뒤 일반 Enter로 눌러 메뉴가 고르게 한다')
  state.menu = false
  assert.equal(c.keydown(key()), 'consume')
})

test('우리가 다시 누른 가짜 Enter는 그냥 지나간다', () => {
  const { c } = rig({ mode: 'newline' })
  assert.equal(c.keydown(key({ isTrusted: false })), 'pass')
})

test('보내기에서 누르고 있는 Enter는 반복 전송을 막는다', () => {
  const { c, presses } = rig({ mode: 'send', busy: 'steer' })
  assert.equal(c.keydown(key({ repeat: true })), 'consume')
  assert.deepEqual(presses, [])
})

test('resolveEnterAction: 메뉴가 열리면 일반 Enter만 선택으로 둔다', () => {
  assert.deepEqual(
    resolveEnterAction({ enterKey: 'newline', busyMode: 'steer', chord: 'plain', menuOpen: true, isApple: true }),
    { kind: 'press', key: { chord: 'plain', newline: false } },
  )
})
