import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_OPTIONS,
  OPTIONS_CHANGED_EVENT,
  STORAGE_KEY,
  createOptionsStore,
  mountScrollNavFeature,
  mountToggleFeature,
  normalizeOptions,
  normalizeScrollMode,
} from '../src/options.js'

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => { data.set(key, String(value)) },
    dump: () => Object.fromEntries(data),
  }
}

test('normalizeOptions: 빈 값이나 망가진 JSON은 기본값(기능 켜짐·scrollNav auto)으로 채운다', () => {
  assert.deepEqual(normalizeOptions(null), DEFAULT_OPTIONS)
  assert.deepEqual(normalizeOptions('{bad json'), DEFAULT_OPTIONS)
  assert.deepEqual(normalizeOptions([]), DEFAULT_OPTIONS)
  assert.deepEqual(normalizeOptions({ footnote: false, mermaid: 'yes', scrollNav: 'always', extra: 1 }), {
    footnote: false,
    mermaid: true,
    pathLinks: true,
    markdownCard: true,
    scrollNav: 'always',
  })
  assert.equal(normalizeScrollMode(false), 'off')
  assert.equal(normalizeScrollMode('invalid'), 'auto')
})

test('createOptionsStore: 토글과 scrollNav 모드를 localStorage에 저장하고 구독자·커스텀 이벤트로 알린다', () => {
  const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ footnote: true, mermaid: false }) })
  const listeners = new Map()
  const dispatched = []
  class FakeCustomEvent {
    constructor(type, init) {
      this.type = type
      this.detail = init?.detail
    }
  }
  const win = {
    CustomEvent: FakeCustomEvent,
    dispatchEvent: (ev) => dispatched.push(ev),
    addEventListener: (type, fn) => listeners.set(type, fn),
    removeEventListener: (type, fn) => { if (listeners.get(type) === fn) listeners.delete(type) },
  }
  const store = createOptionsStore(storage, win)
  assert.deepEqual(store.get(), { footnote: true, mermaid: false, pathLinks: true, markdownCard: true, scrollNav: 'auto' })
  assert.equal(store.isEnabled('mermaid'), false)
  assert.equal(store.isEnabled('markdownCard'), true)
  assert.equal(store.getScrollMode(), 'auto')

  let changes = 0
  const unsub = store.subscribe(() => { changes++ })
  store.toggle('footnote')
  assert.equal(changes, 1)
  assert.equal(store.isEnabled('footnote'), false)
  assert.deepEqual(JSON.parse(storage.dump()[STORAGE_KEY]), {
    footnote: false,
    mermaid: false,
    pathLinks: true,
    markdownCard: true,
    scrollNav: 'auto',
  })

  store.set('scrollNav', 'always')
  assert.equal(changes, 2)
  assert.equal(store.getScrollMode(), 'always')
  assert.equal(dispatched.at(-1).type, OPTIONS_CHANGED_EVENT)
  assert.equal(dispatched.at(-1).detail.scrollNav, 'always')

  // 알 수 없는 키는 무시한다.
  store.set('unknown', false)
  assert.equal(changes, 2)

  // 다른 창에서 localStorage가 바뀌면 즉시 반영한다.
  storage.setItem(STORAGE_KEY, JSON.stringify({ footnote: true, mermaid: true, pathLinks: false, markdownCard: false, scrollNav: 'off' }))
  listeners.get('storage')({ key: STORAGE_KEY })
  assert.equal(changes, 3)
  assert.deepEqual(store.get(), { footnote: true, mermaid: true, pathLinks: false, markdownCard: false, scrollNav: 'off' })

  unsub()
  store.dispose()
  assert.equal(listeners.size, 0)
})

test('mountToggleFeature: 기능을 끄면 즉시 정리하고 다시 켜면 다시 설치한다', () => {
  const store = createOptionsStore(memoryStorage())
  let starts = 0
  let stops = 0
  const unmount = mountToggleFeature(store, 'footnote', () => {
    starts++
    return () => { stops++ }
  })
  assert.deepEqual([starts, stops], [1, 0])

  store.set('footnote', false)
  assert.deepEqual([starts, stops], [1, 1])

  store.set('footnote', false)
  assert.deepEqual([starts, stops], [1, 1], '이미 꺼져 있으면 다시 정리하지 않는다')

  store.set('footnote', true)
  assert.deepEqual([starts, stops], [2, 1])

  unmount()
  assert.deepEqual([starts, stops], [2, 2])
})

test('mountScrollNavFeature: auto ↔ always 전환은 setMode로 알리고 off면 정리한다', () => {
  const store = createOptionsStore(memoryStorage())
  const events = []
  const unmount = mountScrollNavFeature(store, (initialMode) => {
    events.push(['start', initialMode])
    return {
      setMode: (mode) => events.push(['mode', mode]),
      dispose: () => events.push(['dispose']),
    }
  })
  assert.deepEqual(events, [['start', 'auto']])

  store.set('scrollNav', 'always')
  assert.deepEqual(events, [['start', 'auto'], ['mode', 'always']])

  store.set('scrollNav', 'off')
  assert.deepEqual(events, [['start', 'auto'], ['mode', 'always'], ['dispose']])

  store.set('scrollNav', 'auto')
  assert.deepEqual(events, [['start', 'auto'], ['mode', 'always'], ['dispose'], ['start', 'auto']])

  unmount()
  assert.deepEqual(events.at(-1), ['dispose'])
})
