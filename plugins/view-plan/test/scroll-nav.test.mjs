import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DPV_SCROLL_EDGE,
  DPV_SCROLL_MIN_RANGE,
  DPV_SCROLL_OPTIONS_EVENT,
  DPV_SCROLL_STORAGE_KEY,
  dpvComputeFabPlacement,
  dpvComputeScrollState,
  dpvFindScrollHost,
  dpvMountScrollNav,
  dpvNormalizeScrollMode,
  dpvReadScrollMode,
} from '../src/scroll-nav.js'

test('dpvReadScrollMode: dsh-markdown:options의 scrollNav 값을 읽고 기본값은 auto다', () => {
  assert.equal(dpvNormalizeScrollMode('always'), 'always')
  assert.equal(dpvNormalizeScrollMode(false), 'off')
  assert.equal(dpvNormalizeScrollMode('bogus'), 'auto')

  const makeWin = (raw) => ({
    localStorage: { getItem: (k) => (k === DPV_SCROLL_STORAGE_KEY ? raw : null) },
  })
  assert.equal(dpvReadScrollMode(makeWin(null)), 'auto')
  assert.equal(dpvReadScrollMode(makeWin('{bad')), 'auto')
  assert.equal(dpvReadScrollMode(makeWin(JSON.stringify({ scrollNav: 'off' }))), 'off')
  assert.equal(dpvReadScrollMode(makeWin(JSON.stringify({ scrollNav: 'always' }))), 'always')
})

test('dpvFindScrollHost: 조상 스크롤 컨테이너를 찾고 없으면 루트 스크롤러를 쓴다', () => {
  const scrollBody = { nodeType: 1, style: { overflowY: 'auto' }, parentElement: null }
  const rootEl = { nodeType: 1, style: {}, parentElement: scrollBody }
  const body = { nodeType: 1, style: {}, parentElement: null }
  const html = { nodeType: 1, style: {}, parentElement: null }
  scrollBody.parentElement = body
  body.parentElement = html

  const doc = { body, documentElement: html, scrollingElement: html }
  const win = { getComputedStyle: (el) => ({ overflowY: el.style.overflowY || 'visible' }) }

  assert.deepEqual(dpvFindScrollHost(rootEl, doc, win), { scroller: scrollBody, isRoot: false })

  const standaloneRoot = { nodeType: 1, style: {}, parentElement: body }
  assert.deepEqual(dpvFindScrollHost(standaloneRoot, doc, win), { scroller: html, isRoot: true })
})

test('dpvComputeScrollState & dpvComputeFabPlacement: 임계값과 배치 계산', () => {
  const mid = dpvComputeScrollState({
    scrollTop: DPV_SCROLL_EDGE + 20,
    scrollHeight: 1200,
    clientHeight: 500,
    lastScrollTop: 0,
    scrollDirection: null,
  })
  assert.equal(mid.isScrollable, true)
  assert.equal(mid.showUp, true)
  assert.equal(mid.showDown, true)
  assert.equal(mid.nextDirection, 'down')
  assert.equal(DPV_SCROLL_MIN_RANGE, 160)

  const place = dpvComputeFabPlacement({
    isRoot: false,
    rect: { left: 260, right: 900, top: 60, bottom: 720 },
    viewportWidth: 1280,
    viewportHeight: 800,
    fabWidth: 52,
    mobile: false,
  })
  assert.deepEqual(place, { visible: true, horizontal: false, left: null, right: 396, bottom: 96 })
})

test('dpvMountScrollNav: options 변경 이벤트를 받으면 즉시 켜고 끈다', () => {
  const winListeners = new Map()
  const docListeners = new Map()
  const created = []
  let scrollMode = 'off'

  const makeEl = (tag) => {
    const attrs = {}
    const cls = new Set()
    const node = {
      tagName: tag.toUpperCase(),
      isConnected: true,
      style: {},
      children: [],
      classList: {
        add: (c) => cls.add(c),
        remove: (c) => cls.delete(c),
        contains: (c) => cls.has(c),
        toggle: (c, force) => (force ? cls.add(c) : cls.delete(c)),
      },
      setAttribute: (k, v) => { attrs[k] = String(v) },
      getAttribute: (k) => attrs[k] ?? null,
      appendChild(child) { this.children.push(child); return child },
      addEventListener() {},
      removeEventListener() {},
      remove() {
        const idx = body.children.indexOf(node)
        if (idx >= 0) body.children.splice(idx, 1)
      },
    }
    created.push(node)
    return node
  }

  const html = { nodeType: 1, style: {}, isConnected: true, clientWidth: 1280, clientHeight: 800, scrollHeight: 1600, scrollTop: 0, parentElement: null }
  const body = { nodeType: 1, style: {}, isConnected: true, children: [], scrollHeight: 1600, parentElement: html, appendChild(c) { this.children.push(c); return c } }
  const rootEl = { nodeType: 1, style: {}, isConnected: true, parentElement: body }
  const doc = {
    body,
    documentElement: html,
    scrollingElement: html,
    createElement: makeEl,
    addEventListener: (t, fn) => docListeners.set(t, fn),
    removeEventListener: (t, fn) => { if (docListeners.get(t) === fn) docListeners.delete(t) },
  }
  const win = {
    document: doc,
    innerWidth: 1280,
    innerHeight: 800,
    scrollY: 0,
    localStorage: { getItem: () => JSON.stringify({ scrollNav: scrollMode }) },
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: (fn) => { fn(); return 1 },
    cancelAnimationFrame() {},
    setTimeout: () => 1,
    clearTimeout() {},
    addEventListener: (t, fn) => winListeners.set(t, fn),
    removeEventListener: (t, fn) => { if (winListeners.get(t) === fn) winListeners.delete(t) },
  }

  const cleanup = dpvMountScrollNav(rootEl, win)
  assert.equal(body.children.length, 0, 'off면 DOM을 만들지 않는다')

  scrollMode = 'always'
  winListeners.get(DPV_SCROLL_OPTIONS_EVENT)({ detail: { scrollNav: 'always' } })
  assert.equal(body.children.length, 1, 'always로 바꾸면 즉시 FAB를 만든다')
  assert.equal(body.children[0].classList.contains('is-visible'), true)

  winListeners.get(DPV_SCROLL_OPTIONS_EVENT)({ detail: { scrollNav: 'off' } })
  assert.equal(body.children.length, 0, 'off로 바꾸면 즉시 DOM에서 제거한다')

  cleanup()
  assert.equal(winListeners.size, 0)
  assert.equal(docListeners.size, 0)
})
