import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { build } from '../scripts/build.mjs'

// 가짜 React: 컴포넌트를 함수로 불러 나온 나무만 본다. 구독은 지금 값만 돌려준다.
const React = {
  createElement: (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat() }),
  useSyncExternalStore: (_subscribe, get) => get(),
  useLayoutEffect: fn => { fn() },
  useRef: init => ({ current: init ?? null }),
}

function loadBundle() {
  let registered
  const timers = []
  const sandbox = {
    window: { __ModuleLoader__: { load: entry => { registered = entry } }, getSelection: () => null, addEventListener: () => {}, removeEventListener: () => {} },
    document: { createElement: () => ({ dataset: {} }), head: { appendChild: () => {} }, activeElement: null },
    setTimeout: (fn) => { timers.push(fn); return timers.length }, clearTimeout: () => {},
  }
  vm.runInNewContext(build(), sandbox)
  const mod = registered.factory((name) => {
    if (name === 'react') return React
    throw new Error(`unexpected require ${name}`)
  })
  return { id: registered.id, mod, sandbox, timers }
}

// 자리 이름:등록 id. 오른쪽 줄에는 이 플러그인 등록이 둘(계획·목표)이다.
const HOLD = 'conversation.input.plan:dsh-command-keys'
const PLAN = 'conversation.input.right:dsh-command-keys-plan'
const GOAL = 'conversation.input.right:dsh-command-keys-goal'

// 입력창 카드 하나: 권한·모델 단추, 검색 칩의 켜기·끄기 단추, 편집 루트를 가진다.
function fakeCard({ modelDisabled = false, search = true } = {}) {
  const clicks = []
  const button = (name, disabled = false) => ({ disabled, focus: () => {}, click: () => clicks.push(name) })
  const seats = {
    '[data-slot="conversation.input.permission"] button': button('permission'),
    '[data-slot="conversation.input.model"] button': button('model', modelDisabled),
    '[data-composer-input]': { focus: () => clicks.push('focus') },
    ...(search ? { '[data-action="search-toggle"]': button('search') } : {}),
  }
  const card = { querySelector: selector => seats[selector] ?? null, contains: () => false }
  const node = { isConnected: true, closest: selector => (selector === '[data-composer-card]' ? card : null) }
  return { card, node, clicks }
}

function setup({ plan = { active: false, pending: false }, goal = null, draft = '', commandResult, rejectIds = [], search = true } = {}) {
  const { mod, sandbox, timers } = loadBundle()
  const slots = {}
  const shortcuts = []
  const sent = []
  const drafts = []
  const catalog = { getSnapshot: () => [{ id: 'dsh-command-keys.plan', keys: ['⌘', '⇧', 'P'], aria: 'Meta+Shift+P' }], subscribe: () => () => {} }
  const ctx = {
    effect: fn => fn(),
    slots: {
      inject: (_name, fn) => fn(),
      register: (opts, Component) => { slots[`${opts.name}:${opts.id}`] = { opts, Component } },
    },
    sessions: {
      binding: id => ({ session: { command: async (line) => { sent.push([id, line]); return commandResult ?? { ok: true, value: { matched: true } } } } }),
      list: { getSnapshot: () => ({ byId: { s1: { id: 's1', retainedBy: { mainView: 1 } } } }) },
    },
    inject: (_names, fn) => fn({
      effect: f => f(),
      shortcuts: { catalog, register: (command) => {
        if (rejectIds.includes(command.id)) throw new Error(`Reserved shortcut default: ${command.id}`)
        shortcuts.push(command)
        return () => {}
      } },
    }),
  }
  mod.apply(ctx)
  const inputActions = { setDraft: text => drafts.push(text) }
  const props = {
    sessionId: 's1',
    useProjection: name => (name === 'plan' ? plan : name === 'goal' ? goal : undefined),
    useInput: select => select({ draft }),
    inputActions,
  }
  const dom = fakeCard({ search })
  const render = (name, extra = {}) => {
    const { Component } = slots[name]
    const tree = Component({ ...props, ...extra })
    return tree
  }
  // 칩을 그려 입력창 카드에 붙인 것처럼 만든다.
  const mount = () => {
    const tree = render(PLAN)
    tree.props.ref(dom.node)
    return tree
  }
  const press = async (action) => {
    const command = shortcuts.find(item => item.id === `dsh-command-keys.${action}`)
    const result = command.resolve({ region: 'editable', modal: null, target: null })
    if (result.status === 'handled') result.run()
    await new Promise(resolve => setImmediate(resolve))
    return result
  }
  return { slots, shortcuts, sent, drafts, dom, render, mount, press, timers, sandbox }
}

const textOf = node => (node == null ? '' : typeof node === 'string' ? node
  : typeof node.type === 'function' ? textOf(node.type(node.props))
  : (node.children ?? []).map(textOf).join(''))
const findChip = node => (node == null || typeof node === 'string' ? null
  : typeof node.type === 'function' ? findChip(node.type(node.props))
  : node.type === 'button' ? node : (node.children ?? []).map(findChip).find(Boolean) ?? null)

test('번들 id는 패키지 이름이다', () => {
  assert.equal(loadBundle().id, '@dsh-korean/input-command-keys')
})

test('계획 자리는 음수 priority 지킴이로 DSH 칩을 막고, 오른쪽 줄에 목표 · 계획 · 검색(order 10) 순서로 선다', () => {
  const { slots, render } = setup()
  // DSH 한 칸 자리는 priority가 작을수록 이긴다. 내장 칩은 0이라, 0(생략)이면 내장 계획 플러그인이 켜지지 못하고
  // 양수면 내장 칩에 밀린다. 음수여야 둘 다 살고 이 지킴이가 그려진다(아무것도 그리지 않음).
  assert.ok(slots[HOLD].opts.priority < 0)
  assert.equal(render(HOLD, { locked: false }), null)
  assert.deepEqual(Object.keys(slots), [HOLD, PLAN, GOAL])
  assert.ok(slots[GOAL].opts.order < slots[PLAN].opts.order)
  assert.ok(slots[PLAN].opts.order < 10)
})

test('여섯 명령을 DSH 단축키에 데스크톱 기본 키로 등록한다', () => {
  const { shortcuts } = setup()
  assert.deepEqual(shortcuts.map(s => s.id), ['plan', 'goal', 'compact', 'permission', 'model', 'search'].map(a => `dsh-command-keys.${a}`))
  for (const shortcut of shortcuts) {
    assert.deepEqual(Object.keys(shortcut.defaults), ['desktop:macos', 'desktop:windows', 'desktop:linux'])
    assert.deepEqual([...shortcut.regions], ['page', 'editable'])
    assert.match(shortcut.label(), /[가-힣]/)
  }
})

test('계획 칩은 늘 "계획"으로 보이고 켜짐/꺼짐을 상태·설명으로 알리며 지금 단축키를 붙인다', () => {
  const off = findChip(setup().render(PLAN))
  assert.equal(textOf(off), '계획')
  assert.equal(off.props['data-state'], 'off')
  assert.equal(off.props['aria-pressed'], false)
  assert.equal(off.props.title, '계획 모드 켜기 (⌘⇧P)')
  assert.equal(off.props['aria-keyshortcuts'], 'Meta+Shift+P')
  const on = findChip(setup({ plan: { active: true, pending: false } }).render(PLAN))
  assert.equal(textOf(on), '계획')
  assert.equal(on.props['data-state'], 'on')
  assert.equal(on.props.title, '계획 모드 끄기 (⌘⇧P)')
  assert.equal(on.props['aria-pressed'], true)
})

test('새 세션처럼 계획 상태가 아직 없으면 꺼진 "계획" 칩을 보이고, 누르면 /plan을 보낸다', async () => {
  const s = setup({ plan: null })
  const chip = findChip(s.render(PLAN))
  assert.equal(textOf(chip), '계획')
  assert.equal(chip.props['data-state'], 'off')
  s.mount()
  await s.press('plan')
  assert.deepEqual(s.sent, [['s1', '/plan']])
})

test('같은 칩 요소가 다른 세션으로 넘어가면 단축키는 새 세션으로 간다', async () => {
  // 새 세션이 첫 명령으로 실제 세션이 되거나 가운데 대화를 다른 세션으로 옮기면, DSH는 칩 요소를 그대로 두고
  // sessionId만 바꾼다. React는 옛 ref에 null, 새 ref에 같은 요소를 준다.
  const s = setup()
  const first = s.render(PLAN, { sessionId: 'a' })
  first.props.ref(s.dom.node)
  const second = s.render(PLAN, { sessionId: 'b' })
  first.props.ref(null)
  second.props.ref(s.dom.node)
  await s.press('plan')
  assert.deepEqual(s.sent, [['b', '/plan']])
})

test('목표가 없으면 목표 표시를 그리지 않는다', () => {
  assert.equal(setup().render(GOAL), null)
  assert.equal(setup({ goal: { goal: { phase: 'complete', objective: '끝' } } }).render(GOAL), null)
})

test('목표가 있으면 계획 칩 왼쪽에 목표 글을 보이고, 누르면 목표 키처럼 멈춘다', async () => {
  const s = setup({ goal: { goal: { phase: 'active', objective: '테스트 모두 통과' } } })
  s.mount()
  const chip = s.render(GOAL)
  const button = findChip(chip)
  assert.equal(textOf(button), '테스트 모두 통과')
  assert.equal(button.props['data-state'], 'on')
  assert.equal(button.props['data-phase'], 'active')
  assert.equal(button.props['aria-label'], '목표: 테스트 모두 통과')
  assert.match(button.props.title, /목표 멈추기/)
  button.props.onClick()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(s.sent, [['s1', '/goal pause']])
})

test('목표 키를 두 번 누르면: 처음엔 /goal과 켜진 "목표" 칩, 다시 누르면 입력창을 비워 끈다', async () => {
  const first = setup()
  first.mount()
  await first.press('goal')
  assert.deepEqual(first.drafts, ['/goal '])
  const writing = setup({ draft: '/goal ' })
  const button = findChip(writing.render(GOAL))
  assert.equal(textOf(button), '목표')
  assert.equal(button.props['data-state'], 'on')
  assert.equal(button.props['aria-label'], '목표')
  writing.mount()
  await writing.press('goal')
  assert.deepEqual(writing.drafts, [''])
  assert.deepEqual(writing.sent, [])
})

test('/goal 뒤에 글을 쓰고 목표 키를 누르면 그 글로 목표를 정한다', async () => {
  const s = setup({ draft: '/goal 테스트 모두 통과' })
  assert.equal(textOf(findChip(s.render(GOAL))), '목표')
  s.mount()
  await s.press('goal')
  assert.deepEqual(s.sent, [['s1', '/goal 테스트 모두 통과']])
  assert.deepEqual(s.drafts, [''])
})

test('멈춘 목표는 "멈춤" 표시를 글자로 붙인다', () => {
  const s = setup({ goal: { goal: { phase: 'paused', objective: '배포 준비' } } })
  const button = findChip(s.render(GOAL))
  assert.equal(textOf(button), '배포 준비멈춤')
  assert.equal(button.props['aria-label'], '목표: 배포 준비, 멈춤')
})

test('단축키 하나가 등록에 실패해도 나머지는 등록된다', () => {
  const s = setup({ rejectIds: ['dsh-command-keys.compact'] })
  assert.deepEqual(s.shortcuts.map(c => c.id),
    ['dsh-command-keys.plan', 'dsh-command-keys.goal', 'dsh-command-keys.permission', 'dsh-command-keys.model', 'dsh-command-keys.search'])
})

test('입력창이 없으면 단축키를 DSH에 넘긴다', async () => {
  const { press } = setup()
  assert.equal((await press('plan')).status, 'pass')
})

test('계획 키는 켜고 끈다', async () => {
  const off = setup()
  off.mount()
  await off.press('plan')
  assert.deepEqual(off.sent, [['s1', '/plan']])
  const on = setup({ plan: { active: true, pending: false } })
  on.mount()
  await on.press('plan')
  assert.deepEqual(on.sent, [['s1', '/plan off']])
})

test('압축 키는 /compact를 보낸다', async () => {
  const s = setup()
  s.mount()
  await s.press('compact')
  assert.deepEqual(s.sent, [['s1', '/compact']])
})

test('목표 키: 목표 표시가 그려지지 않아도 계획 칩이 채운 목표 상태로 멈추고 다시 시작한다', async () => {
  const active = setup({ goal: { goal: { phase: 'active' } } })
  active.mount()
  await active.press('goal')
  assert.deepEqual(active.sent, [['s1', '/goal pause']])
  const paused = setup({ goal: { goal: { phase: 'paused' } } })
  paused.mount()
  await paused.press('goal')
  assert.deepEqual(paused.sent, [['s1', '/goal resume']])
})

test('목표 키: 입력창 글로 목표를 정하고 입력창을 비운다', async () => {
  const s = setup({ draft: '테스트 모두 통과' })
  s.mount()
  await s.press('goal')
  assert.deepEqual(s.sent, [['s1', '/goal 테스트 모두 통과']])
  assert.deepEqual(s.drafts, [''])
})

test('목표 키: 실패하면 입력창 글을 지우지 않고 이유를 보인다', async () => {
  const s = setup({ draft: '새 목표', commandResult: { ok: false, error: { code: 'x', message: '세션이 바빠요' } } })
  s.mount()
  await s.press('goal')
  assert.deepEqual(s.drafts, [])
  assert.match(textOf(s.render(PLAN)), /세션이 바빠요/)
})

test('목표 키: 입력창이 비면 /goal을 넣고 입력창에 초점을 준다', async () => {
  const s = setup()
  s.mount()
  await s.press('goal')
  assert.deepEqual(s.sent, [])
  assert.deepEqual(s.drafts, ['/goal '])
  s.timers.forEach(fn => fn())
  assert.ok(s.dom.clicks.includes('focus'))
})

test('권한·모델 키는 입력창의 DSH 고르기 단추를 연다', async () => {
  const s = setup()
  s.mount()
  await s.press('permission')
  await s.press('model')
  assert.deepEqual(s.dom.clicks, ['permission', 'model'])
  assert.deepEqual(s.sent, [])
})

test('검색 키는 그 입력창 검색 칩의 켜기·끄기 단추를 누르고, 검색 칩이 없으면 이유를 보인다', async () => {
  const s = setup()
  s.mount()
  await s.press('search')
  assert.deepEqual(s.dom.clicks, ['search'])
  assert.deepEqual(s.sent, [])
  const none = setup({ search: false })
  none.mount()
  await none.press('search')
  assert.match(textOf(none.render(PLAN)), /검색 단추가 없어요/)
})

test('설정 창이 열려 있으면 실행하지 않고, 이름 없는 창(other)만 잡히면 실행한다', async () => {
  const s = setup()
  s.mount()
  assert.equal(s.shortcuts[0].resolve({ region: 'page', modal: 'settings', target: null }).status, 'blocked')
  const result = s.shortcuts[0].resolve({ region: 'editable', modal: 'other', target: null })
  assert.equal(result.status, 'handled')
  result.run()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(s.sent, [['s1', '/plan']])
})

test('잠긴 입력창(계획 자리 지킴이가 받음)에서는 계획을 바꾸지 않고 이유를 보이되, 검색 키는 누른다', async () => {
  const s = setup()
  s.render(HOLD, { locked: true })
  const tree = s.render(PLAN)
  tree.props.ref(s.dom.node)
  assert.equal(findChip(tree).props.disabled, true)
  await s.press('plan')
  assert.deepEqual(s.sent, [])
  assert.match(textOf(s.render(PLAN)), /바꿀 수 없어요/)
  await s.press('search')
  assert.deepEqual(s.dom.clicks, ['search'])
})

test('단축키 목록은 알림이 올 때만 다시 읽어 React 구독이 같은 값을 받는다', () => {
  const { createCatalog } = loadBundle().mod.internals
  const catalog = createCatalog()
  let notify = () => {}
  catalog.attach({ getSnapshot: () => [{ id: 'x', keys: ['⌘'] }], subscribe: (fn) => { notify = fn; return () => {} } })
  const first = catalog.get()
  assert.equal(catalog.get(), first)
  notify()
  assert.notEqual(catalog.get(), first)
})
