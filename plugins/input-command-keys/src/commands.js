// 명령 단축키의 판단 규칙. DOM·타이머·DSH 서비스 없이 값만 다룬다.

// 기본 키는 명령 영어 이름의 첫 글자다. 권한(Permission)은 P를 계획이 쓰므로 수식 키만 ⌥로 바꾼다.
// 검색(Search)은 검색 플러그인 칩의 켜기·끄기 단추를 누른다(검색 플러그인이 없으면 알림만).
// 웹(브라우저)은 ⌘⇧ 조합을 브라우저가 먼저 쓰므로 기본 키를 두지 않는다. ⌘/ 단축키 화면에서 직접 정한다.
// Linux 데스크톱은 DSH가 Ctrl+(Shift+)C를 복사용으로 예약해 막으므로(예약 키를 넣으면 등록이 실패함) 압축만 Alt+Shift+C로 둔다(Ctrl을 더한 C는 모두 예약).
export const SHORTCUTS = [
  { action: 'plan', label: '계획 모드 켜기·끄기', aliases: ['plan', 'plan mode', '계획'], binding: { code: 'KeyP', modifiers: ['primary', 'shift'] } },
  { action: 'goal', label: '목표 정하기·멈추기', aliases: ['goal', '목표'], binding: { code: 'KeyG', modifiers: ['primary', 'shift'] } },
  { action: 'compact', label: '대화 기록 압축', aliases: ['compact', 'context', '압축', '컨텍스트 압축'], binding: { code: 'KeyC', modifiers: ['primary', 'shift'] }, linux: { code: 'KeyC', modifiers: ['alt', 'shift'] } },
  { action: 'permission', label: '권한 고르기', aliases: ['permission', 'access', '권한'], binding: { code: 'KeyP', modifiers: ['primary', 'alt'] } },
  { action: 'model', label: '모델 고르기', aliases: ['model', 'llm', '모델'], binding: { code: 'KeyM', modifiers: ['primary', 'shift'] } },
  { action: 'search', label: '웹 검색 켜기·끄기', aliases: ['search', 'web search', '검색', '웹 검색'], binding: { code: 'KeyS', modifiers: ['primary', 'shift'] } },
]

export const SHORTCUT_PREFIX = 'dsh-command-keys.'

export function shortcutIdOf(action) {
  return `${SHORTCUT_PREFIX}${action}`
}

export function shortcutDefaultsOf({ binding, linux = binding }) {
  return { 'desktop:macos': binding, 'desktop:windows': binding, 'desktop:linux': linux }
}

// 투영 `plan`({ active, pending })에서 지금 향하는 상태. pending이면 곧 반대가 된다(DSH 계획 칩과 같은 기준).
// 투영이 아직 없으면(새 세션) 꺼짐이다. DSH 계획 칩도 투영이 없으면 꺼진 것으로 보고 숨긴다.
export function planOn(plan) {
  if (plan == null || typeof plan !== 'object') return false
  return plan.pending ? !plan.active : plan.active === true
}

export function planLineOf(plan) {
  return planOn(plan) ? '/plan off' : '/plan'
}

// 투영 `goal`(현재 목표 또는 null)에서 칩 상태. 다 끝난 목표는 없는 것과 같다(DSH 목표 띠도 그리지 않음).
export function goalStateOf(goal) {
  const phase = goal?.goal?.phase
  if (phase === 'active' || phase === 'paused' || phase === 'blocked') return phase
  return 'none'
}

// 목표 낱말 하나만 쓰면 DSH가 목표가 아니라 명령으로 읽는다(`/goal pause` 등).
const GOAL_WORDS = new Set(['clear', 'pause', 'resume', 'edit'])

// 입력창이 `/goal`로 시작하면(목표를 쓰는 중) 그 뒤 글, 아니면 null. `/goals`처럼 붙은 낱말은 목표가 아니다.
export function goalDraftOf(draft) {
  const match = /^\/goal(?:\s+([\s\S]*))?$/i.exec(String(draft ?? '').trim())
  return match ? (match[1] ?? '').trim() : null
}

// 목표 단축키·칩을 눌렀을 때 할 일: 입력창 글이 있으면 그 글을 목표로.
// - 입력창 글이 있으면 그 글로 목표를 정한다. 이미 목표가 있으면 바꾼다(`/goal edit`). 보낸 뒤 입력창을 비운다.
// - 비어 있으면 목표가 없을 때 입력창에 `/goal `을 넣고, 진행 중이면 멈추고, 멈췄거나 막혔으면 다시 시작한다.
// - `/goal`을 쓰는 중이면 켜고 끄듯: 뒤 글이 없으면 지우고(취소), 있으면 그 글로 목표를 정한다. `/goal pause` 같은 명령은 그대로 보낸다.
export function goalStepOf({ goal, draft }) {
  const text = String(draft ?? '').trim()
  const state = goalStateOf(goal)
  const writing = goalDraftOf(text)
  if (writing === '') return { kind: 'cancel' }
  if (writing !== null) {
    const word = writing.split(/\s+/)[0].toLowerCase()
    if (GOAL_WORDS.has(word)) return { kind: 'run', line: `/goal ${writing}`, clearDraft: true }
    return { kind: 'run', line: state === 'none' ? `/goal ${writing}` : `/goal edit ${writing}`, clearDraft: true }
  }
  if (text !== '') {
    if (text.startsWith('/')) return { kind: 'blocked', reason: '입력창에 명령이 있어요. 목표로 쓸 글만 남겨 주세요.' }
    if (GOAL_WORDS.has(text.toLowerCase())) return { kind: 'blocked', reason: `'${text}'은 목표 명령어라 목표로 쓸 수 없어요.` }
    const line = state === 'none' ? `/goal ${text}` : `/goal edit ${text}`
    return { kind: 'run', line, clearDraft: true }
  }
  if (state === 'active') return { kind: 'run', line: '/goal pause' }
  if (state === 'paused' || state === 'blocked') return { kind: 'run', line: '/goal resume' }
  return { kind: 'insert', text: '/goal ' }
}

// 계획 칩 글자는 늘 "계획"이다. 켜짐은 색만이 아니라 채운 배경·점·움직임으로도 알리고(CSS),
// 화면 읽기에는 aria-pressed와 설명으로 알린다.
export function planChipOf(plan) {
  return planOn(plan)
    ? { state: 'on', label: '계획', action: '계획 모드 끄기' }
    : { state: 'off', label: '계획', action: '계획 모드 켜기' }
}

// 목표 표시. 목표가 있거나 `/goal`을 쓰는 중일 때 아이콘과 함께 보인다.
// 누르면 목표 키와 같은 일을 한다. 멈춤·막힘은 색만으로 알리지 않도록 글자 표시를 붙인다.
// 진행 중·쓰는 중은 계획·검색 칩처럼 켜짐 모양(look 'on')으로 알리고 따로 글자를 붙이지 않는다. 쓰는 중에는 입력창 글을 칩에 되풀이하지 않는다.
const GOAL_BADGES = { active: '', paused: '멈춤', blocked: '막힘' }

export function goalChipOf(goal, draft = '') {
  const state = goalStateOf(goal)
  const writing = goalDraftOf(draft)
  if (state === 'none') {
    if (writing === null) return null
    return { state: 'draft', look: 'on', objective: '목표', badge: '', action: writing ? '이 글로 목표 정하기' : '목표 쓰기 취소' }
  }
  const objective = String(goal.goal.objective ?? '').trim() || '목표'
  const hasDraft = String(draft ?? '').trim() !== '' && writing !== ''
  const action = writing === '' ? '목표 쓰기 취소' : hasDraft ? '입력창 글로 목표 바꾸기' : state === 'active' ? '목표 멈추기' : '목표 다시 시작'
  return { state, look: state === 'active' ? 'on' : 'off', objective, badge: GOAL_BADGES[state], action }
}

// 칩 설명 끝에 붙일 단축키. macOS 기호(⌘⇧P)는 붙여 쓰고, 낱말 키(Ctrl·Shift)는 +로 잇는다.
// 단축키가 없으면(지웠거나 웹) 붙이지 않는다.
export function keysTextOf(keys) {
  if (!Array.isArray(keys) || keys.length === 0) return ''
  return keys.every(k => String(k).length === 1) ? keys.join('') : keys.join('+')
}

export function hintOf(action, keys) {
  const text = keysTextOf(keys)
  return text === '' ? action : `${action} (${text})`
}

// DSH 명령 실행 결과를 사람이 읽을 한 줄로. 성공이면 null.
export function commandFailureOf(result, line) {
  if (result == null) return `${line}을 보내지 못했어요.`
  if (result.ok === false) return `${line} 실패: ${result.error?.message ?? result.error?.code ?? '알 수 없는 오류'}`
  if (result.value?.matched === false) return `이 DSH에는 ${line.split(' ')[0]} 명령이 없어요.`
  return null
}

// 단축키를 받을 입력창 고르기: 초점이 있는 입력창 → 가운데 대화의 입력창 → 하나뿐인 입력창.
export function pickTarget(targets, { focusedId, mainId }) {
  const live = targets.filter(target => target.connected)
  return live.find(target => target.sessionId === focusedId)
    ?? live.find(target => target.sessionId === mainId)
    ?? (live.length === 1 ? live[0] : null)
}

// 창이 열려 있을 때 막을지. DSH는 macOS·Windows 데스크톱 단축키를 창 위에서도 넘겨 주고(설계),
// 평소 화면에도 이름 없는 창(`other`)이 잡혀 모두 막으면 키가 죽는다. 이름이 분명한 DSH 앞 창만 막는다.
const BLOCKING_MODALS = ['settings', 'shortcuts', 'shortcut-edit']

export function modalBlocks(modal) {
  return BLOCKING_MODALS.includes(modal)
}
