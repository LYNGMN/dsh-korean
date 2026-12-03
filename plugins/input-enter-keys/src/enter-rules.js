// DSH Desktop 입력창 Enter 규칙. 화면·타이머 없이 판단만 한다(client.template.js가 DOM에 잇는다).
//
// DSH 입력창(keymap.ts)은 한글 조합 중 Enter와 compositionend 뒤 10ms 안의 Enter를 삼킨다.
// 그래서 조합을 확정하는 Enter가 보내지지 않거나, macOS가 확정 뒤 다시 보내는 Enter가 줄바꿈이 된다.
// 이 규칙은 조합을 확정한 Enter를 기억했다가, 확정이 끝난 뒤 DSH가 받는 Enter 하나로 다시 눌러 준다.
// 또한 작업 중에는 DSH 기본 설정(대기열·끼어들기)과 무관하게 일반 보내기는 무조건 대기열로,
// 끼어들기(바로 보내기)는 반드시 지정된 조합 키(기본 Cmd+Enter / Windows Ctrl+Enter)로만 보내게 맞춘다.

export const ENTER_KEY_MODES = ['send', 'newline']
export const DEFAULT_ENTER_KEY = 'send'
export const STORAGE_KEY = 'dsh-enter-keys:enterKey'

// DSH는 compositionend 뒤 10ms 동안 Enter를 조합 중으로 본다. 그보다 늦게, 편집기가 글자를 확정한 뒤 다시 누른다.
export const REPLAY_DELAY_MS = 30
// 확정 직후 따라오는 진짜 Enter(macOS는 keyCode 13, Safari 계열은 229)를 이만큼 먹는다.
export const FOLLOW_UP_MS = 100
// 조합 중 Enter 뒤 이 시간 안에 compositionend가 와야 확정 Enter로 본다.
export const ARM_MS = 1000

const HANGUL = /[ᄀ-ᇿ㄰-㆏ꥠ-꥿가-힣ힰ-퟿]/
const MODIFIER_KEYS = new Set(['Meta', 'Control', 'Shift', 'Alt', 'AltGraph'])

// 입력창 카드의 전송·중지 단추 라벨로 DSH 작업 중 기본 동작(대기열·끼어들기)을 읽는다.
// 대기열 항목의 끼어들기 단추("대기 중인 메시지 끼어들기로 보내기" / "Steer queued message")와 구분하려고 정확히 맞춘다.
const STEER_LABEL = /^(?:steer message|끼어들기로 보내기|插队发送|插隊發送)$/i
const QUEUE_LABEL = /^(?:queue message|대기열에 추가|加入队列|加入佇列)$/i
const STOP_LABEL = /^(?:stop generating|생성 중지|停止生成)$/i

export function normalizeEnterKey(value) {
  return value === 'newline' ? 'newline' : DEFAULT_ENTER_KEY
}

export function isHangul(text) {
  return typeof text === 'string' && HANGUL.test(text)
}

/**
 * 입력창 카드 안 단추 라벨 목록에서 DSH 작업 중 상태를 읽는다.
 * @param {string[]} labels
 * @returns {'idle' | 'queue' | 'steer' | 'stop'}
 */
export function detectBusyMode(labels) {
  if (!Array.isArray(labels)) return 'idle'
  let stopped = false
  for (const raw of labels) {
    const label = typeof raw === 'string' ? raw.trim() : ''
    if (!label) continue
    if (STEER_LABEL.test(label)) return 'steer'
    if (QUEUE_LABEL.test(label)) return 'queue'
    if (STOP_LABEL.test(label)) stopped = true
  }
  return stopped ? 'stop' : 'idle'
}

/**
 * 이 규칙이 다루는 Enter 조합.
 * @param {object} e keydown 이벤트
 * @param {{ isApple?: boolean }} [opts]
 * @returns {'plain' | 'mod' | 'shift-mod' | 'other-mod' | null}
 *   plain: Enter, mod: macOS Cmd+Enter / 그 외 Ctrl+Enter,
 *   shift-mod: Shift+Cmd/Ctrl+Enter, other-mod: macOS Ctrl+Enter / 그 외 Meta+Enter,
 *   null: Enter가 아니거나 Shift+Enter·Alt·Cmd+Ctrl(DSH·브라우저 몫).
 */
export function enterChord(e, { isApple = true } = {}) {
  const isEnter = e.key === 'Enter' || e.code === 'Enter' || e.code === 'NumpadEnter'
  if (!isEnter) return null
  if (e.altKey || e.altGraph) return null
  if (e.metaKey && e.ctrlKey) return null
  const primary = isApple ? Boolean(e.metaKey) : Boolean(e.ctrlKey)
  const secondary = isApple ? Boolean(e.ctrlKey) : Boolean(e.metaKey)
  if (e.shiftKey) return primary ? 'shift-mod' : null
  if (primary) return 'mod'
  if (secondary) return 'other-mod'
  return 'plain'
}

/**
 * 누른 조합과 현재 설정·작업 중 상태를 바탕으로 DSH 편집기에 전달할 Enter 동작을 정한다.
 * @param {object} params
 * @param {'send' | 'newline'} params.enterKey
 * @param {'idle' | 'queue' | 'steer' | 'stop'} params.busyMode
 * @param {'plain' | 'mod' | 'shift-mod' | 'other-mod'} params.chord
 * @param {boolean} params.menuOpen
 * @param {boolean} params.isApple
 * @returns {{ kind: 'pass' | 'consume' | 'press', key?: { chord: 'plain' | 'meta' | 'ctrl', newline: boolean } }}
 */
export function resolveEnterAction({ enterKey, busyMode, chord, menuOpen, isApple }) {
  const modKey = isApple ? 'meta' : 'ctrl'
  const queuePress = () => ({ chord: busyMode === 'steer' ? modKey : 'plain', newline: false })
  const steerPress = () => ({ chord: busyMode === 'steer' ? 'plain' : modKey, newline: false })

  if (menuOpen) {
    if (chord === 'plain') return { kind: 'press', key: { chord: 'plain', newline: false } }
    return { kind: 'pass' }
  }

  // macOS의 Ctrl+Enter 등 플랫폼 보조 조합이 실수로 끼어들기를 일으키지 않게 막는다.
  if (chord === 'other-mod') return { kind: 'consume' }

  // 입력창이 비어 있고 작업 중('stop')일 때 Cmd/Ctrl+Enter로 대기 중인 메시지가 한꺼번에 끼어들기로
  // 나가지 않게 막는다. 대기열 메시지는 완료될 때마다 1개씩 순차적으로 전송된다.
  if (busyMode === 'stop' && (chord === 'mod' || chord === 'shift-mod')) return { kind: 'consume' }

  if (enterKey === 'newline') {
    if (chord === 'plain') return { kind: 'press', key: { chord: 'plain', newline: true } }
    if (chord === 'mod') return { kind: 'press', key: queuePress() }
    if (chord === 'shift-mod') return { kind: 'press', key: steerPress() }
    return { kind: 'pass' }
  }

  // 기본('send'): 작업 중 엔터는 무조건 대기열, Cmd/Ctrl+엔터는 무조건 끼어들기(바로 보내기).
  if (chord === 'plain') return { kind: 'press', key: queuePress() }
  if (chord === 'mod') return { kind: 'press', key: steerPress() }
  if (chord === 'shift-mod') return { kind: 'pass' }
  return { kind: 'pass' }
}

function matchesNativeEvent(e, key) {
  if (key.newline) return false
  if (key.chord === 'plain') return !e.shiftKey && !e.metaKey && !e.ctrlKey
  if (key.chord === 'meta') return !e.shiftKey && Boolean(e.metaKey) && !e.ctrlKey
  if (key.chord === 'ctrl') return !e.shiftKey && !e.metaKey && Boolean(e.ctrlKey)
  return false
}

/**
 * 입력창 하나의 Enter 처리기.
 * @param {object} deps
 * @param {() => number} deps.now
 * @param {(fn: () => void, ms: number) => void} deps.later
 * @param {() => 'send' | 'newline'} deps.enterKey 지금 설정
 * @param {() => boolean} deps.menuOpen `/`·`@` 자동완성 메뉴가 열렸는지
 * @param {() => 'idle' | 'queue' | 'steer' | 'stop'} [deps.busyMode] DSH 작업 중 상태
 * @param {boolean} [deps.isApple] macOS·iOS 여부(기본 true)
 * @param {(key: { chord: 'plain' | 'meta' | 'ctrl', newline: boolean }) => void} deps.press DSH 편집기에 Enter 하나를 누른다
 */
export function createEnterController({ now, later, enterKey, menuOpen, busyMode = () => 'idle', isApple = true, press }) {
  let composing = false
  let armed = null
  let lastEnd = null
  let pending = false
  let swallowUntil = -Infinity

  function dispatchResolved(chord) {
    const action = resolveEnterAction({
      enterKey: enterKey(),
      busyMode: busyMode(),
      chord,
      menuOpen: menuOpen(),
      isApple,
    })
    if (action.kind === 'press' && action.key) press(action.key)
  }

  function replayLater(chord) {
    pending = true
    lastEnd = null
    swallowUntil = now() + FOLLOW_UP_MS
    later(() => {
      pending = false
      dispatchResolved(chord)
    }, REPLAY_DELAY_MS)
  }

  return {
    compositionStart() {
      composing = true
      armed = null
    },

    compositionEnd(data) {
      composing = false
      const at = now()
      const hangul = isHangul(data)
      const arm = armed
      armed = null
      lastEnd = { at, hangul }
      if (arm !== null && hangul && at - arm.at < ARM_MS && !pending) replayLater(arm.chord)
    },

    reset() {
      composing = false
      armed = null
      lastEnd = null
    },

    /**
     * 입력창 안 keydown 하나(capture 단계).
     * @returns {'pass' | 'consume'} consume이면 부르는 쪽이 preventDefault·stopImmediatePropagation 한다.
     */
    keydown(e) {
      if (e.isTrusted === false) return 'pass'
      const chord = enterChord(e, { isApple })
      if (chord === null) {
        if (!MODIFIER_KEYS.has(e.key)) armed = null
        return 'pass'
      }
      const at = now()
      if (e.isComposing || composing) {
        if (!e.repeat && chord !== 'other-mod') armed = { at, chord }
        return chord === 'other-mod' ? 'consume' : 'pass'
      }
      if (at < swallowUntil) return 'consume'
      if (!e.repeat && lastEnd !== null && lastEnd.hangul && at - lastEnd.at < FOLLOW_UP_MS && !pending) {
        replayLater(chord)
        return 'consume'
      }
      const action = resolveEnterAction({
        enterKey: enterKey(),
        busyMode: busyMode(),
        chord,
        menuOpen: menuOpen(),
        isApple,
      })
      if (action.kind === 'pass') return 'pass'
      if (action.kind === 'consume') return 'consume'
      // 연속 입력(키를 꾹 누름): 줄바꿈만 계속 넣고, 보내기·끼어들기 반복은 막는다.
      if (e.repeat && !action.key.newline) return 'consume'
      if (matchesNativeEvent(e, action.key)) return 'pass'
      press(action.key)
      return 'consume'
    },
  }
}
