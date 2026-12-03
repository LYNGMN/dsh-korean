import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DIRECTION_DELTA_PX,
  EDGE_THRESHOLD,
  SCROLLABLE_THRESHOLD,
  computeFabPlacement,
  computeScrollNavState,
  findDocumentRoots,
  findScrollContainer,
} from '../src/scroll-nav.js'

function textNode(value) {
  return { nodeType: 3, nodeValue: value }
}

function matchSingle(node, raw) {
  const s = raw.trim()
  if (!s) return false
  if (s.startsWith('.')) return String(node.className || '').split(/\s+/).includes(s.slice(1))
  if (s.startsWith('#')) return node.attrs.id === s.slice(1)
  if (s.startsWith('[') && s.endsWith(']')) {
    const inner = s.slice(1, -1)
    const eq = inner.indexOf('=')
    if (eq >= 0) {
      const k = inner.slice(0, eq).trim()
      const v = inner.slice(eq + 1).trim().replace(/^["']|["']$/g, '')
      return k in node.attrs && String(node.attrs[k]) === v
    }
    return inner in node.attrs
  }
  return node.tagName === s.toUpperCase()
}

function matchSelector(node, selector) {
  return selector.split(',').some((part) => matchSingle(node, part))
}

function el(tag, attrs = {}, children = []) {
  const tagName = tag.toUpperCase()
  const childNodes = children.map((c) => (typeof c === 'string' ? textNode(c) : c))
  const elementChildren = childNodes.filter((c) => c.nodeType === 1)
  const node = {
    nodeType: 1,
    tagName,
    className: attrs.class || '',
    hidden: Boolean(attrs.hidden),
    style: attrs.style || {},
    attrs,
    parentElement: null,
    childNodes,
    children: elementChildren,
    getAttribute: (name) => (name in attrs ? String(attrs[name]) : null),
    hasAttribute: (name) => name in attrs,
    matches: (selector) => matchSelector(node, selector),
    closest(selector) {
      for (let cur = node; cur; cur = cur.parentElement) {
        if (matchSelector(cur, selector)) return cur
      }
      return null
    },
    contains(other) {
      for (let cur = other; cur; cur = cur.parentElement) {
        if (cur === node) return true
      }
      return false
    },
    querySelector: (selector) => node.querySelectorAll(selector)[0] ?? null,
    querySelectorAll(selector) {
      const results = []
      const walk = (cur) => {
        for (const c of cur.children) {
          if (matchSelector(c, selector)) results.push(c)
          walk(c)
        }
      }
      walk(node)
      return results
    },
  }
  for (const c of elementChildren) c.parentElement = node
  return node
}

function fakeDoc(bodyChildren) {
  const body = el('body', {}, bodyChildren)
  const html = el('html', {}, [body])
  return {
    body,
    documentElement: html,
    scrollingElement: html,
    querySelector: (s) => body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
  }
}

test('computeScrollNavState: 임계값(160px/80px)과 스크롤 방향 강조 상태를 정확히 계산한다', () => {
  // 짧은 문서는 비활성
  const short = computeScrollNavState({ scrollTop: 0, scrollHeight: 600, clientHeight: 500 })
  assert.equal(short.isScrollable, false)
  assert.equal(short.showUp, false)
  assert.equal(short.showDown, false)

  // 긴 문서 맨 위: 아래 버튼만 표시
  const top = computeScrollNavState({ scrollTop: 0, scrollHeight: 1500, clientHeight: 500 })
  assert.equal(top.isScrollable, true)
  assert.equal(top.showUp, false)
  assert.equal(top.showDown, true)

  // 중간으로 아래 스크롤: 둘 다 표시 + 방향 down
  const midDown = computeScrollNavState({
    scrollTop: EDGE_THRESHOLD + 50,
    scrollHeight: 1500,
    clientHeight: 500,
    lastScrollTop: 0,
    scrollDirection: null,
  })
  assert.equal(midDown.showUp, true)
  assert.equal(midDown.showDown, true)
  assert.equal(midDown.nextDirection, 'down')

  // 미세 움직임(< 6px)은 방향을 바꾸지 않는다
  const tiny = computeScrollNavState({
    scrollTop: midDown.nextLastScrollTop - (DIRECTION_DELTA_PX - 2),
    scrollHeight: 1500,
    clientHeight: 500,
    lastScrollTop: midDown.nextLastScrollTop,
    scrollDirection: midDown.nextDirection,
  })
  assert.equal(tiny.nextDirection, 'down')

  // 위로 40px 스크롤: 방향 up으로 전환
  const midUp = computeScrollNavState({
    scrollTop: 90,
    scrollHeight: 1500,
    clientHeight: 500,
    lastScrollTop: 130,
    scrollDirection: 'down',
  })
  assert.equal(midUp.nextDirection, 'up')

  // 맨 아래 근처: 위 버튼만 표시
  const bottom = computeScrollNavState({
    scrollTop: 1000 - EDGE_THRESHOLD + 10,
    scrollHeight: 1500,
    clientHeight: 500,
  })
  assert.equal(bottom.showUp, true)
  assert.equal(bottom.showDown, false)
  assert.ok(SCROLLABLE_THRESHOLD === 160)
})

test('computeFabPlacement: 패널 뷰포트 교차 영역 안 우측 하단에 배치하고 너무 작으면 숨긴다', () => {
  const side = computeFabPlacement({
    isRoot: false,
    rect: { left: 760, right: 1260, top: 80, bottom: 780 },
    viewportWidth: 1280,
    viewportHeight: 800,
    fabWidth: 52,
    mobile: false,
  })
  assert.deepEqual(side, { visible: true, horizontal: false, left: null, right: 36, bottom: 36 })

  const tiny = computeFabPlacement({
    isRoot: false,
    rect: { left: 760, right: 860, top: 80, bottom: 200 },
    viewportWidth: 1280,
    viewportHeight: 800,
    fabWidth: 52,
    mobile: false,
  })
  assert.equal(tiny.visible, false)

  const mobileRoot = computeFabPlacement({
    isRoot: true,
    viewportWidth: 375,
    viewportHeight: 700,
    fabWidth: 86,
    mobile: true,
  })
  assert.deepEqual(mobileRoot, { visible: true, horizontal: true, left: 145, right: null, bottom: 12 })
})

test('findDocumentRoots & findScrollContainer: /plan 미리 보기와 마크다운 미리 보기를 찾고 채팅·계획 탭은 제외한다', () => {
  const planPreview = el('section', { 'data-plan-preview': 'call-1' }, [
    el('div', {}, [el('h1', {}, ['계획']), el('p', {}, ['내용'])]),
  ])
  const mdDoc = el('div', { 'data-document-markdown': '' }, [el('h1', {}, ['문서'])])
  const textBody = el('div', { 'data-textpreview-body': '' }, [mdDoc])
  const chatTab = el('div', { role: 'tabpanel' }, [
    el('div', { 'data-message-id': 'm1' }, [el('div', { 'data-markdown-variant': 'chat' }, [el('h1', {}, ['채팅 답'])])]),
    el('textarea', {}, []),
  ])
  const planViewTab = el('div', { class: 'dpv-root', 'data-plugin': 'dsh-plan-view' }, [
    el('h1', {}, ['계획 탭']),
  ])
  const doc = fakeDoc([chatTab, planViewTab, planPreview, textBody])
  const win = { getComputedStyle: (node) => ({ overflowY: node.style.overflowY || 'visible' }) }

  const roots = findDocumentRoots(doc)
  assert.deepEqual(roots, [planPreview, mdDoc])
  assert.equal(findScrollContainer(planPreview, doc, win), planPreview)
  assert.equal(findScrollContainer(mdDoc, doc, win), textBody)

  // 단독 팝업 창(입력창 없음)은 루트 스크롤러를 돌려준다.
  const popoutDocEl = el('div', { class: '_planBody' }, [
    el('h1', {}, ['분리된 계획']),
    el('p', {}, ['설명']),
    el('h2', {}, ['상세']),
  ])
  const popout = fakeDoc([popoutDocEl])
  assert.deepEqual(findDocumentRoots(popout), [popoutDocEl])
  assert.equal(findScrollContainer(popoutDocEl, popout, win), popout.scrollingElement)
})

test('findDocumentRoots & findScrollContainer: 텍스트(.txt 등)·코드 파일 미리 보기도 찾고 채팅 코드 블록은 제외한다', () => {
  const plain = el('div', { 'data-textpreview-plain': '' }, [el('pre', {}, [el('div', { 'data-textpreview-line': 1 }, ['첫 줄'])])])
  const textBody = el('div', { 'data-textpreview-body': '' }, [plain])
  const codeContent = el('div', { 'data-code-block-content': '', style: { overflowY: 'auto' } }, [el('pre', {}, ['{"a": 1}'])])
  const codeBody = el('div', { 'data-textpreview-body': '' }, [el('div', { 'data-code-preview': '' }, [codeContent])])
  const chatCode = el('div', { 'data-message-id': 'm1' }, [el('div', { 'data-code-block-content': '' }, [el('pre', {}, ['x'])])])
  const chatTab = el('div', { role: 'tabpanel' }, [chatCode, el('textarea', {}, [])])
  const doc = fakeDoc([chatTab, textBody, codeBody])
  const win = { getComputedStyle: (node) => ({ overflowY: node.style.overflowY || 'visible' }) }

  assert.deepEqual(findDocumentRoots(doc), [plain, codeContent])
  assert.equal(findScrollContainer(plain, doc, win), textBody)
  assert.equal(findScrollContainer(codeContent, doc, win), codeContent)
})
