import assert from 'node:assert/strict'
import test from 'node:test'
import { domToMarkdown, filenameFromDocument, copyText, downloadText, findDocumentContainers } from '../src/doc-export.js'

function textNode(value) {
  return { nodeType: 3, nodeValue: value }
}

function matchSingle(node, raw) {
  const s = raw.trim()
  if (!s) return false
  if (s.startsWith('.')) {
    return String(node.className || '').split(/\s+/).includes(s.slice(1))
  }
  if (s.startsWith('#')) {
    return node.attrs.id === s.slice(1)
  }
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
  if (s.includes('input[type="checkbox"]')) {
    return node.tagName === 'INPUT' && node.attrs.type === 'checkbox'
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
    checked: Boolean(attrs.checked),
    hidden: Boolean(attrs.hidden),
    style: attrs.style || {},
    attrs,
    parentElement: null,
    childNodes,
    children: elementChildren,
    get textContent() {
      return childNodes.map((c) => (c.nodeType === 3 ? c.nodeValue : c.textContent)).join('')
    },
    getAttribute(name) {
      return name in attrs ? String(attrs[name]) : null
    },
    hasAttribute(name) {
      return name in attrs
    },
    matches(selector) {
      return matchSelector(node, selector)
    },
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
    querySelector(selector) {
      return node.querySelectorAll(selector)[0] ?? null
    },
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
  return {
    body,
    documentElement: el('html', {}, [body]),
    querySelector: (s) => body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
  }
}

test('domToMarkdown: 제목·문단·강조·코드·목록·표·인용을 GFM 마크다운으로 변환하고 플러그인 툴바는 제외한다', () => {
  const doc = el('div', { 'data-document-markdown': '' }, [
    el('div', { 'data-dsh-doc-export-bar': '' }, [el('button', {}, ['전체 복사'])]),
    el('div', { 'data-markdown-variant': 'document' }, [
      el('h1', {}, ['계정 한도 팝업 v2: 카드형 측정']),
      el('p', {}, ['핵심은 ', el('strong', {}, ['응답 헤더']), '와 ', el('code', {}, ['Intl.RelativeTimeFormat']), '입니다.']),
      el('h2', {}, ['1. 비교']),
      el('table', {}, [
        el('thead', {}, [el('tr', {}, [el('th', {}, ['항목']), el('th', {}, ['v2에서'])])]),
        el('tbody', {}, [
          el('tr', {}, [el('td', {}, ['리셋 카운트다운']), el('td', {}, ['그대로 가져옴'])]),
          el('tr', {}, [el('td', {}, ['포맷']), el('td', {}, [el('code', {}, ['Intl.RelativeTimeFormat']), ' 사용'])]),
        ]),
      ]),
      el('ul', {}, [
        el('li', {}, [el('input', { type: 'checkbox', checked: true }), '완료 항목']),
        el('li', {}, [el('input', { type: 'checkbox' }), '남은 항목']),
      ]),
      el('pre', {}, [el('code', { class: 'language-js' }, ['const x = 1\n'])]),
    ]),
  ])

  const md = domToMarkdown(doc)
  assert.doesNotMatch(md, /전체 복사/)
  assert.match(md, /^# 계정 한도 팝업 v2: 카드형 측정/m)
  assert.match(md, /\*\*응답 헤더\*\*와 `Intl\.RelativeTimeFormat`입니다\./)
  assert.match(md, /\| 항목 \| v2에서 \|\n\| --- \| --- \|\n\| 리셋 카운트다운 \| 그대로 가져옴 \|\n\| 포맷 \| `Intl\.RelativeTimeFormat` 사용 \|/)
  assert.match(md, /- \[x\] 완료 항목\n- \[ \] 남은 항목/)
  assert.match(md, /```js\nconst x = 1\n```/)
})

test('findDocumentContainers: 일반 마크다운 문서와 /plan 계획 문서 팝업 창을 모두 찾고, 채팅·설정 화면은 제외한다', () => {
  // 1. data-document-markdown이 없는 분리된 /plan 팝업 창(해시 클래스 div)
  const planBody = el('div', { class: '_planBody_1a2b' }, [
    el('h1', {}, ['계정 한도 팝업 v2: 카드형 측정과 쓰기 정밀 측정']),
    el('p', {}, ['v1의 단일 PDS 카드 안을 이 v2로 대체합니다.']),
    el('h2', {}, ['0. 방향']),
    el('table', {}, []),
  ])
  const popoutDoc = fakeDoc([
    el('div', { class: '_tabbar' }, [el('button', {}, ['계정 한도 팝업 v2'])]),
    el('div', { class: '_scroll' }, [planBody]),
  ])
  assert.deepEqual(findDocumentContainers(popoutDoc), [planBody])

  // 2. 채팅 입력창이 있는 대화 탭은 제외하고, 오른쪽 사이드바 탭의 계획 문서만 찾는다
  const sidePlan = el('div', { 'data-markdown-variant': 'chat' }, [
    el('h1', {}, ['계획']),
    el('p', {}, ['설명']),
  ])
  const mainDoc = fakeDoc([
    el('div', { role: 'tabpanel' }, [
      el('div', { 'data-markdown-variant': 'chat' }, [el('h1', {}, ['채팅 답']), el('p', {}, ['본문'])]),
      el('textarea', {}, []),
    ]),
    el('aside', {}, [sidePlan]),
  ])
  assert.deepEqual(findDocumentContainers(mainDoc), [sidePlan])

  // 3. 스위치가 있는 설정 화면은 제외한다
  const settingsDoc = fakeDoc([
    el('div', { role: 'tabpanel' }, [
      el('h1', {}, ['설정']),
      el('p', {}, ['설명']),
      el('button', { role: 'switch' }, []),
    ]),
  ])
  assert.deepEqual(findDocumentContainers(settingsDoc), [])

  // 4. 오른쪽 사이드바 파일 미리 보기의 .md는 머리줄 아이콘이 맡으므로 막대를 붙이지 않는다
  const fileMd = el('div', { 'data-document-markdown': '' }, [el('h1', {}, ['문서']), el('p', {}, ['본문'])])
  const fileDoc = fakeDoc([el('div', { 'data-textpreview-body': '' }, [fileMd])])
  assert.deepEqual(findDocumentContainers(fileDoc), [])
})

test('filenameFromDocument: 첫 제목에서 안전한 .md 파일 이름을 만든다', () => {
  const doc = el('div', {}, [el('h1', {}, ['계정 한도 팝업 v2: 카드형 측정과 쓰기 정밀 측정'])])
  assert.equal(filenameFromDocument(doc), '계정-한도-팝업-v2-카드형-측정과-쓰기-정밀-측정.md')
  assert.equal(filenameFromDocument(el('div', {}, [])), 'plan.md')
})

test('copyText와 downloadText가 클립보드 복사와 .md 저장을 수행한다', async () => {
  const copied = []
  const okCopy = await copyText('# 계획', {
    navigator: { clipboard: { writeText: async (v) => { copied.push(v) } } },
  })
  assert.equal(okCopy, true)
  assert.deepEqual(copied, ['# 계획'])

  const downloaded = []
  class FakeBlob { constructor(parts, opts) { this.parts = parts; this.opts = opts } }
  const okDownload = downloadText('# 계획', 'plan.md', {
    Blob: FakeBlob,
    URL: { createObjectURL: () => 'blob:doc', revokeObjectURL: () => {} },
    setTimeout: (fn) => fn(),
    document: {
      body: { appendChild() {} },
      createElement: () => ({
        href: '',
        download: '',
        click() { downloaded.push({ href: this.href, download: this.download }) },
        remove() {},
      }),
    },
  })
  assert.equal(okDownload, true)
  assert.deepEqual(downloaded, [{ href: 'blob:doc', download: 'plan.md' }])
})
