// 빌드된 lib/client.js를 가짜 DSH 화면 환경에 올려 끝까지 돌려 본다.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import { build as buildClient } from '../scripts/build.mjs'

// vm 안에서 만들어진 배열·객체는 prototype이 달라 deepEqual이 어긋나므로 JSON으로 풀어 비교한다.
const plain = value => JSON.parse(JSON.stringify(value))
const SOURCE = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
const KEY = 'lyngmn.dsh-workspace-sort.v2'
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

function source(initial) {
  let value = initial
  const listeners = new Set()
  return {
    getSnapshot: () => value,
    subscribe: listener => { listeners.add(listener); return () => { listeners.delete(listener) } },
    set(next) { value = next; for (const listener of [...listeners]) listener() },
  }
}

function boot({ withStore = true, nested = false, frozen = false, storageInit = [], createdRoute = 'ok' } = {}) {
  const warnings = []
  const calls = []
  const effects = []
  const menus = []
  const icons = []
  const fetches = []
  const storage = new Map(storageInit)
  const workspaces = source({
    items: [{ workspaceId: 'w1', sessionIds: ['a', 'b'] }, { workspaceId: 'w2', sessionIds: ['x'] }],
    pinnedSessionIds: [], archivedSessionIds: [],
  })
  const sessions = source({
    byId: { a: { updatedAt: 1, title: '나중' }, b: { updatedAt: 2, title: '가장' }, x: { updatedAt: 9, title: 'x' } },
  })
  const actions = { setSessionOrder: (...args) => { calls.push(args) } }
  if (frozen) Object.freeze(actions)
  const ctx = {
    slots: {
      entries: name => {
        if (name !== 'sidebar.workspaces' || !withStore) return []
        const store = { create: () => ({ actions }) }
        return [nested ? { options: { store } } : { store }]
      },
      inject: (_slot, factory) => { icons.push(factory()) },
      register: (options, component) => ({ options, component }),
    },
    contextMenus: { register: spec => { menus.push(spec); return () => {} } },
    sessions: { list: sessions },
    workspaces: { list: workspaces },
    effect: (fn, label) => { effects.push({ label, dispose: fn() }) },
  }
  const fetchStub = async (url, init) => {
    fetches.push({ url, init })
    if (createdRoute === 'missing') return { ok: false, status: 404, json: async () => ({}) }
    return { ok: true, status: 200, json: async () => ({ ok: true, value: { a: 500, b: 100, x: 1 } }) }
  }
  let loaded
  const context = {
    window: {
      __ModuleLoader__: { load: module => { loaded = module } },
      localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => { storage.set(k, v) } },
    },
    fetch: fetchStub, Intl, setTimeout, clearTimeout,
    console: { warn: message => { warnings.push(String(message)) } },
  }
  vm.runInNewContext(SOURCE, context)
  const react = { createElement: (type, props, ...children) => ({ type, props, children }) }
  const plugin = loaded.factory(name => { assert.equal(name, 'react'); return react })
  plugin.apply(ctx)
  const open = workspaceId => menus[0].resolve({ workspaceId, displayTitle: workspaceId })
  const item = (workspaceId, id) => open(workspaceId)[0].children.find(child => child.id === id)
  const checked = workspaceId => open(workspaceId)[0].children
    .filter(child => child.icon.key === 'dsh-workspace-sort.check').map(child => child.id)
  const saved = () => JSON.parse(storage.get(KEY) ?? 'null')
  return {
    warnings, loaded, plugin, calls, effects, menus, icons, fetches, storage, sessions, workspaces, actions,
    open, item, checked, saved,
  }
}

test('모듈 id와 주입 서비스가 맞다', () => {
  const { loaded, plugin } = boot()
  assert.equal(loaded.id, '@dsh-korean/workspace-sort')
  assert.deepEqual(plain(plugin.inject), ['slots', 'contextMenus', 'sessions', 'workspaces'])
})

test('작업 공간 메뉴에 정렬 기준 하위 메뉴를 더하고, 처음에는 사용자 지정 순서가 체크돼 있다', () => {
  const { menus, open, checked, icons } = boot()
  assert.equal(menus.length, 1)
  assert.equal(menus[0].target, 'workspace')
  const [parent] = open('w1')
  assert.equal(parent.label, '정렬 기준')
  assert.deepEqual(plain(parent.children.map(child => child.label)),
    ['마지막 업데이트', '생성 날짜', '이름', '사용자 지정 순서', '내림차순', '오름차순'])
  assert.equal(parent.children[4].separatorBefore, true)
  assert.deepEqual(plain(checked('w1')), ['manual'])
  assert.equal(parent.children[4].disabled, true, '사용자 지정 순서일 때는 방향을 고를 수 없다')
  assert.equal(parent.children[5].disabled, true)
  assert.equal(icons.length, 3)
})

test('마지막 업데이트를 고르면 그 폴더만 쓰고, 체크와 방향이 따라온다', () => {
  const { item, calls, checked, saved } = boot()
  item('w1', 'updated').run()
  assert.deepEqual(plain(calls), [['w1', ['b', 'a'], {}]])
  assert.deepEqual(saved(), { w1: { by: 'updated', direction: 'desc' } })
  assert.deepEqual(plain(checked('w1')), ['updated', 'desc'])
  assert.deepEqual(plain(checked('w2')), ['manual'])
  item('w1', 'asc').run()
  assert.deepEqual(plain(calls.at(-1)), ['w1', ['a', 'b'], {}])
  assert.deepEqual(plain(checked('w1')), ['updated', 'asc'])
})

test('이름을 고르면 가나다순으로 쓴다', () => {
  const { item, calls, checked } = boot()
  item('w1', 'title').run()
  assert.deepEqual(plain(calls), [['w1', ['b', 'a'], {}]])
  assert.deepEqual(plain(checked('w1')), ['title', 'asc'])
})

test('생성 날짜는 Host에서 생성 시각을 받아 온 뒤 쓴다', async () => {
  const { item, calls, fetches, checked } = boot()
  item('w1', 'created').run()
  await wait(260)
  assert.equal(fetches[0].url, '/api/workspace-sort/created')
  assert.equal(fetches[0].init.credentials, 'same-origin')
  assert.deepEqual(plain(calls.at(-1)), ['w1', ['a', 'b'], {}])
  assert.deepEqual(plain(checked('w1')), ['created', 'desc'])
})

test('Host 경로가 없으면 생성 날짜 줄을 흐리게 하고 순서를 건드리지 않는다', async () => {
  const { item, open, calls } = boot({ createdRoute: 'missing' })
  open('w1')
  await wait(20)
  assert.equal(item('w1', 'created').disabled, true)
  assert.equal(calls.length, 0)
})

test('사용자 지정 순서를 고르면 설정이 지워지고 체크가 돌아온다', () => {
  const { item, checked, saved } = boot({ storageInit: [[KEY, JSON.stringify({ w1: { by: 'updated', direction: 'desc' } })]] })
  assert.deepEqual(plain(checked('w1')), ['updated', 'desc'])
  item('w1', 'manual').run()
  assert.deepEqual(saved(), {})
  assert.deepEqual(plain(checked('w1')), ['manual'])
})

test('0.1.0에서 최신순으로 켠 폴더는 마지막 업데이트·내림차순으로 이어진다', async () => {
  const { checked, calls } = boot({ storageInit: [['lyngmn.dsh-workspace-sort.v1', '["w1"]']] })
  assert.deepEqual(plain(checked('w1')), ['updated', 'desc'])
  await wait(200)
  assert.deepEqual(plain(calls), [['w1', ['b', 'a'], {}]])
})

test('앱 보기 저장소를 못 찾으면 메뉴 줄을 보이지 않고, 이유를 한 번만 남긴다', () => {
  const { open, warnings } = boot({ withStore: false })
  assert.deepEqual(plain(open('w1')), [])
  open('w1')
  assert.equal(warnings.length, 1)
  assert.match(warnings[0], /보기 저장소를 찾지 못했어요/)
})

test('등록 항목의 store가 options 안에 있어도 찾는다', () => {
  const { open } = boot({ nested: true })
  assert.equal(open('w1').length, 1)
})

test('기준을 고른 폴더는 세션 활동이 바뀌면 곧 다시 맞추고, 다른 폴더는 건드리지 않는다', async () => {
  const { item, calls, sessions } = boot()
  item('w1', 'updated').run()
  calls.length = 0
  sessions.set({ byId: { a: { updatedAt: 50 }, b: { updatedAt: 2 }, x: { updatedAt: 99 } } })
  await wait(260)
  assert.deepEqual(plain(calls), [['w1', ['a', 'b'], {}]])
})

test('설정이 바뀌면 열려 있는 메뉴가 알 수 있게 관찰 원천이 알린다', () => {
  const { menus, item } = boot()
  const [src] = menus[0].observe()
  let ticks = 0
  const stop = src.subscribe(() => { ticks += 1 })
  const before = src.getSnapshot()
  item('w2', 'updated').run()
  assert.ok(ticks >= 1)
  assert.notEqual(src.getSnapshot(), before)
  stop()
})

test('정리 함수가 타이머와 감시를 치운다', () => {
  const { effects } = boot()
  for (const effect of effects) if (typeof effect.dispose === 'function') effect.dispose()
  assert.ok(effects.length >= 3)
})

// 앱의 사이드바는 끌어 놓을 때 actions.setSessionOrder(작업 공간, 순서, 다른 작업 공간 순서)를 부른다.
test('정렬 중인 폴더에서 세션을 손으로 끌어 옮기면 사용자 지정 순서로 돌아가고 옮긴 순서가 남는다', async () => {
  const { item, calls, saved, sessions, actions, checked } = boot()
  item('w1', 'updated').run()
  calls.length = 0
  actions.setSessionOrder('w1', ['a', 'b'], { w2: ['x'] })
  assert.deepEqual(plain(calls), [['w1', ['a', 'b'], { w2: ['x'] }]], '앱의 끌어 놓기는 그대로 저장된다')
  assert.deepEqual(saved(), {})
  assert.deepEqual(plain(checked('w1')), ['manual'])
  sessions.set({ byId: { a: { updatedAt: 1 }, b: { updatedAt: 80 }, x: { updatedAt: 9 } } })
  await wait(260)
  assert.equal(calls.length, 1, '돌아간 뒤에는 새 활동이 생겨도 다시 쓰지 않는다')
})

test('다른 폴더를 끌어 옮겨도 정렬 중인 폴더는 그대로다', () => {
  const { item, saved, actions, checked } = boot()
  item('w1', 'updated').run()
  actions.setSessionOrder('w2', ['x'], {})
  actions.setSessionOrder('__flat_session_order__', ['x', 'a', 'b'], {})
  assert.deepEqual(saved(), { w1: { by: 'updated', direction: 'desc' } })
  assert.deepEqual(plain(checked('w1')), ['updated', 'desc'])
})

test('플러그인이 스스로 맞춘 순서는 손으로 옮긴 것으로 보지 않는다', async () => {
  const { item, calls, saved, sessions } = boot()
  item('w1', 'updated').run()
  sessions.set({ byId: { a: { updatedAt: 50 }, b: { updatedAt: 2 }, x: { updatedAt: 9 } } })
  await wait(260)
  assert.equal(calls.length, 2)
  assert.deepEqual(saved(), { w1: { by: 'updated', direction: 'desc' } })
})

test('플러그인을 내리면 앱의 setSessionOrder를 원래대로 돌려놓는다', () => {
  const { open, effects, actions } = boot()
  const original = actions.setSessionOrder
  open('w1')
  assert.notEqual(actions.setSessionOrder, original)
  for (const effect of effects) if (typeof effect.dispose === 'function') effect.dispose()
  assert.equal(actions.setSessionOrder, original)
})

test('setSessionOrder를 감쌀 수 없어도(얼린 객체) 메뉴와 정렬은 예전처럼 동작한다', () => {
  const { item, calls, actions } = boot({ frozen: true })
  item('w1', 'updated').run()
  assert.deepEqual(plain(calls), [['w1', ['b', 'a'], {}]])
  assert.ok(Object.isFrozen(actions))
})

test('lib/client.js는 src/로 다시 빌드한 결과와 같다(빌드 뒤 커밋을 잊지 않게)', () => {
  assert.equal(SOURCE, buildClient())
})
