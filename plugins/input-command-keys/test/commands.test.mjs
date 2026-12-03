import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  SHORTCUTS, shortcutIdOf, shortcutDefaultsOf, planOn, planLineOf, goalStateOf, goalStepOf,
  planChipOf, goalChipOf, hintOf, commandFailureOf, pickTarget, modalBlocks,
} from '../src/commands.js'

const goalOf = phase => ({ goal: { id: 'g1', revision: 1, objective: '테스트 통과', phase } })
const key = ({ code, modifiers }) => `${[...modifiers].sort().join('+')}+${code}`

test('기본 키는 명령 이름 첫 글자이고 서로 겹치지 않는다', () => {
  const byAction = Object.fromEntries(SHORTCUTS.map(s => [s.action, key(s.binding)]))
  assert.deepEqual(byAction, {
    plan: 'primary+shift+KeyP',
    goal: 'primary+shift+KeyG',
    compact: 'primary+shift+KeyC',
    permission: 'alt+primary+KeyP',
    model: 'primary+shift+KeyM',
    search: 'primary+shift+KeyS',
  })
  assert.equal(new Set(Object.values(byAction)).size, SHORTCUTS.length)
})

test('DSH가 이미 쓰는 데스크톱 키와 겹치지 않는다', () => {
  // DSH 0.2.2 데스크톱 기본값(앱 안 dsh-client-ui-*의 shortcuts.register)과 편집 메뉴.
  const taken = [
    'primary+KeyN', 'primary+KeyK', 'primary+KeyO', 'alt+primary+KeyG', 'alt+primary+KeyF', 'primary+shift+KeyA',
    'primary+KeyB', 'alt+primary+KeyO', 'primary+Comma', 'primary+Slash', 'primary+KeyT', 'primary+KeyP',
    'alt+primary+KeyB', 'primary+Backslash', 'control+Backquote', 'primary+shift+Period',
    'primary+KeyC', 'primary+KeyV', 'primary+KeyX', 'primary+KeyZ', 'primary+shift+KeyZ', 'primary+KeyA', 'primary+KeyQ', 'primary+KeyW',
  ]
  for (const shortcut of SHORTCUTS) assert.ok(!taken.includes(key(shortcut.binding)), shortcut.action)
})

test('단축키 id는 플러그인 이름을 앞에 붙이고, 기본 키는 데스크톱에만 둔다', () => {
  assert.equal(shortcutIdOf('plan'), 'dsh-command-keys.plan')
  assert.deepEqual(Object.keys(shortcutDefaultsOf(SHORTCUTS[0])), ['desktop:macos', 'desktop:windows', 'desktop:linux'])
})

test('Linux 데스크톱 기본 키는 DSH 예약 키를 쓰지 않는다(예약 키 하나면 등록이 실패함)', () => {
  // DSH 0.2.2 `bindingIssue`: Linux에서 Ctrl과 C·V·X·Z·Y·Q·H, Shift 없는 Ctrl+A는 예약. macOS·Windows 데스크톱은 예약 없음.
  const reserved = ({ code, modifiers }) => modifiers.includes('primary')
    && (['KeyC', 'KeyV', 'KeyX', 'KeyZ', 'KeyY', 'KeyQ', 'KeyH'].includes(code) || (code === 'KeyA' && !modifiers.includes('shift')))
  for (const shortcut of SHORTCUTS) {
    assert.ok(!reserved(shortcutDefaultsOf(shortcut)['desktop:linux']), shortcut.action)
  }
  const compact = SHORTCUTS.find(s => s.action === 'compact')
  assert.equal(key(shortcutDefaultsOf(compact)['desktop:macos']), 'primary+shift+KeyC')
  assert.equal(key(shortcutDefaultsOf(compact)['desktop:linux']), 'alt+shift+KeyC')
  const linux = SHORTCUTS.map(s => key(shortcutDefaultsOf(s)['desktop:linux']))
  assert.equal(new Set(linux).size, SHORTCUTS.length)
})

test('계획 상태는 바뀌는 중이면 향하는 쪽을 따른다', () => {
  assert.equal(planOn(undefined), false)
  assert.equal(planOn({ active: false, pending: false }), false)
  assert.equal(planOn({ active: true, pending: false }), true)
  assert.equal(planOn({ active: false, pending: true }), true)
  assert.equal(planOn({ active: true, pending: true }), false)
  assert.equal(planLineOf({ active: false, pending: false }), '/plan')
  assert.equal(planLineOf({ active: true, pending: false }), '/plan off')
})

test('목표 상태: 끝났거나 없으면 none', () => {
  assert.equal(goalStateOf(undefined), 'none')
  assert.equal(goalStateOf(null), 'none')
  assert.equal(goalStateOf(goalOf('complete')), 'none')
  assert.equal(goalStateOf(goalOf('active')), 'active')
  assert.equal(goalStateOf(goalOf('blocked')), 'blocked')
})

test('목표 키: 입력창 글이 있으면 그 글로 정하고 입력창을 비운다', () => {
  assert.deepEqual(goalStepOf({ goal: null, draft: '  테스트를 모두 통과시키기 ' }),
    { kind: 'run', line: '/goal 테스트를 모두 통과시키기', clearDraft: true })
  assert.deepEqual(goalStepOf({ goal: goalOf('complete'), draft: '새 목표' }),
    { kind: 'run', line: '/goal 새 목표', clearDraft: true })
})

test('목표 키: 이미 목표가 있으면 입력창 글로 바꾼다(/goal edit)', () => {
  assert.deepEqual(goalStepOf({ goal: goalOf('active'), draft: '바꾼 목표' }),
    { kind: 'run', line: '/goal edit 바꾼 목표', clearDraft: true })
  assert.equal(goalStepOf({ goal: goalOf('paused'), draft: '바꾼 목표' }).line, '/goal edit 바꾼 목표')
})

test('목표 키: 입력창이 비면 상태에 따라 넣기·멈추기·다시 시작', () => {
  assert.deepEqual(goalStepOf({ goal: null, draft: '' }), { kind: 'insert', text: '/goal ' })
  assert.deepEqual(goalStepOf({ goal: goalOf('active'), draft: ' ' }), { kind: 'run', line: '/goal pause' })
  assert.deepEqual(goalStepOf({ goal: goalOf('paused'), draft: '' }), { kind: 'run', line: '/goal resume' })
  assert.deepEqual(goalStepOf({ goal: goalOf('blocked'), draft: undefined }), { kind: 'run', line: '/goal resume' })
})

test('목표 키: /goal을 쓰는 중이면 다시 눌러 끄거나(빈 글) 쓴 글로 목표를 보낸다', () => {
  // 빈 입력창에서 한 번 누르면 /goal 이 들어간다. 그대로 한 번 더 누르면 켜고 끄듯 취소한다(2026-12-02 사용자 화면).
  assert.deepEqual(goalStepOf({ goal: null, draft: '/goal ' }), { kind: 'cancel' })
  assert.deepEqual(goalStepOf({ goal: null, draft: '/goal' }), { kind: 'cancel' })
  assert.deepEqual(goalStepOf({ goal: null, draft: '/goal  테스트 통과 ' }), { kind: 'run', line: '/goal 테스트 통과', clearDraft: true })
  assert.deepEqual(goalStepOf({ goal: goalOf('active'), draft: '/goal 바꾼 목표' }), { kind: 'run', line: '/goal edit 바꾼 목표', clearDraft: true })
  assert.deepEqual(goalStepOf({ goal: goalOf('active'), draft: '/goal pause' }), { kind: 'run', line: '/goal pause', clearDraft: true })
  assert.equal(goalStepOf({ goal: null, draft: '/goals 보기' }).kind, 'blocked')
})

test('목표 키: 명령이나 목표 명령어 한 낱말은 목표로 보내지 않는다', () => {
  assert.equal(goalStepOf({ goal: null, draft: '/plan 이거' }).kind, 'blocked')
  assert.equal(goalStepOf({ goal: null, draft: 'Pause' }).kind, 'blocked')
  assert.equal(goalStepOf({ goal: null, draft: 'pause 하지 말고 끝까지' }).kind, 'run')
})

test('계획 칩 글자는 늘 "계획"이고 상태는 state와 설명으로 구분한다', () => {
  assert.deepEqual(planChipOf(undefined), { state: 'off', label: '계획', action: '계획 모드 켜기' })
  assert.deepEqual(planChipOf({ active: false, pending: false }), { state: 'off', label: '계획', action: '계획 모드 켜기' })
  assert.deepEqual(planChipOf({ active: true, pending: false }), { state: 'on', label: '계획', action: '계획 모드 끄기' })
})

test('목표 표시는 목표가 있을 때만 나오고 멈춤·막힘은 글자로도 밝힌다', () => {
  assert.equal(goalChipOf(null), null)
  assert.equal(goalChipOf(goalOf('complete')), null)
  assert.deepEqual(goalChipOf(goalOf('active')), { state: 'active', look: 'on', objective: '테스트 통과', badge: '', action: '목표 멈추기' })
  assert.deepEqual(goalChipOf(goalOf('paused')), { state: 'paused', look: 'off', objective: '테스트 통과', badge: '멈춤', action: '목표 다시 시작' })
  assert.equal(goalChipOf(goalOf('blocked')).badge, '막힘')
  assert.equal(goalChipOf(goalOf('active'), '새 글').action, '입력창 글로 목표 바꾸기')
  assert.equal(goalChipOf({ goal: { phase: 'active', objective: '  ' } }).objective, '목표')
})

test('목표가 없어도 /goal을 쓰는 중이면 "목표" 칩을 켜짐 모양으로 보이고 입력창 글은 되풀이하지 않는다', () => {
  assert.equal(goalChipOf(null, '그냥 글'), null)
  assert.deepEqual(goalChipOf(null, '/goal '), { state: 'draft', look: 'on', objective: '목표', badge: '', action: '목표 쓰기 취소' })
  assert.deepEqual(goalChipOf(goalOf('complete'), '/goal 배포 준비'), { state: 'draft', look: 'on', objective: '목표', badge: '', action: '이 글로 목표 정하기' })
})

test('설명 끝에 지금 단축키를 붙인다', () => {
  assert.equal(hintOf('계획 모드 켜기', ['⌘', '⇧', 'P']), '계획 모드 켜기 (⌘⇧P)')
  assert.equal(hintOf('계획 모드 켜기', []), '계획 모드 켜기')
  assert.equal(hintOf('계획 모드 켜기', undefined), '계획 모드 켜기')
  assert.equal(hintOf('권한 고르기', ['Ctrl', 'Alt', 'P']), '권한 고르기 (Ctrl+Alt+P)')
})

test('명령 실패를 한 줄로 알린다', () => {
  assert.equal(commandFailureOf({ ok: true, value: { matched: true } }, '/compact'), null)
  assert.equal(commandFailureOf({ ok: false, error: { code: 'x', message: '바쁨' } }, '/compact'), '/compact 실패: 바쁨')
  assert.equal(commandFailureOf({ ok: true, value: { matched: false } }, '/goal edit 바꾼 목표'), '이 DSH에는 /goal 명령이 없어요.')
  assert.equal(commandFailureOf(undefined, '/plan'), '/plan을 보내지 못했어요.')
})

test('단축키를 받을 입력창: 초점 → 가운데 대화 → 하나뿐', () => {
  const a = { sessionId: 'a', connected: true }
  const b = { sessionId: 'b', connected: true }
  const gone = { sessionId: 'c', connected: false }
  assert.equal(pickTarget([a, b], { focusedId: 'b', mainId: 'a' }), b)
  assert.equal(pickTarget([a, b], { focusedId: null, mainId: 'a' }), a)
  assert.equal(pickTarget([a, gone], { focusedId: null, mainId: 'c' }), a)
  assert.equal(pickTarget([a, b], { focusedId: null, mainId: null }), null)
  assert.equal(pickTarget([], { focusedId: null, mainId: null }), null)
})

test('설정·단축키 화면처럼 이름이 분명한 DSH 창에서만 막는다', () => {
  for (const modal of ['settings', 'shortcuts', 'shortcut-edit']) assert.equal(modalBlocks(modal), true, modal)
  // 평소 화면에도 이름 없는 창(other)이 잡힌다. 이것까지 막으면 단축키가 늘 죽는다(2026-12-02 실제 DSH).
  for (const modal of [null, undefined, 'other', 'sidebar']) assert.equal(modalBlocks(modal), false, String(modal))
})
