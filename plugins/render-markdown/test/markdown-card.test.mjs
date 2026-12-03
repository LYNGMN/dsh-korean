import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import { ID, ROOT } from '../scripts/build.mjs'

function loadBundle() {
  const entries = []
  const win = { __ModuleLoader__: { load: (e) => entries.push(e) } }
  const doc = { documentElement: { lang: 'ko' } }
  vm.runInNewContext(readFileSync(join(ROOT, 'lib/client.js'), 'utf8'), { window: win, document: doc })
  const fakeReact = {
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    Fragment: Symbol('Fragment'),
    Component: class Component { constructor(props) { this.props = props } },
    useMemo: (fn) => fn(),
    useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
    useCallback: (fn) => fn,
    useEffect: () => {},
    useRef: (v) => ({ current: v }),
    useSyncExternalStore: (_sub, get) => get(),
  }
  const plugin = entries[0].factory((name) => (name === 'react' || name === 'react-dom' ? fakeReact : null))
  assert.equal(entries[0].id, ID)
  return plugin
}

function collectTypes(node, out = []) {
  if (!node || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    for (const item of node) collectTypes(item, out)
    return out
  }
  if (typeof node.type === 'string') out.push(node.type)
  if (typeof node.type === 'function') {
    const rendered = node.type(node.props)
    collectTypes(rendered, out)
  }
  if (node.children) collectTypes(node.children, out)
  if (node.props?.children) collectTypes(node.props.children, out)
  return out
}

function collectText(node, out = []) {
  if (node == null || typeof node === 'boolean') return out
  if (typeof node === 'string' || typeof node === 'number') { out.push(String(node)); return out }
  if (Array.isArray(node)) {
    for (const item of node) collectText(item, out)
    return out
  }
  if (typeof node === 'object') {
    if (typeof node.type === 'function') collectText(node.type(node.props), out)
    if (node.children) collectText(node.children, out)
    if (node.props?.children) collectText(node.props.children, out)
  }
  return out
}

test('markdownCard: 스트리밍 중에는 원래 children을 그대로 돌려준다', () => {
  const plugin = loadBundle()
  const Layer = plugin.internals.markdownCard.createMarkdownFenceLayer()
  const fallback = { type: 'pre', props: { 'data-raw': true } }
  assert.equal(Layer({ lang: 'markdown', code: '# 제목', streaming: true, children: fallback }), fallback)
})

test('markdownCard: 제목·목록·인라인 코드·표·인용·링크를 React 요소로 렌더링하고 javascript: 링크는 차단한다', () => {
  const plugin = loadBundle()
  const Layer = plugin.internals.markdownCard.createMarkdownFenceLayer()
  const sample = [
    '# 작업 지시서: macOS 한글 인코딩 정비',
    '',
    '## 배경 (이미 확인된 사실 - 재조사 불필요)',
    '',
    '- OS: macOS / `AppleLocale=ko_KR`',
    '  → GUI 앱이 물려받는 launchd 환경 확인',
    '- **핵심**과 *강조* 그리고 [공식 문서](https://example.com/docs) 및 [차단](javascript:alert(1))',
    '',
    '> 참고 인용문입니다.',
    '',
    '| 항목 | 상태 |',
    '| --- | ---: |',
    '| LANG | 비어 있음 |',
    '',
    '```bash',
    'locale',
    '```',
  ].join('\n')

  const tree = Layer({ lang: 'markdown', code: sample, streaming: false, children: null })
  const cardEl = tree.children[0]
  const renderedCard = cardEl.type(cardEl.props)
  const tags = collectTypes(renderedCard)
  const text = collectText(renderedCard).join(' ')

  assert.ok(tags.includes('h1'), 'h1 제목 렌더링')
  assert.ok(tags.includes('h2'), 'h2 제목 렌더링')
  assert.ok(tags.includes('ul'), '목록 렌더링')
  assert.ok(tags.includes('code'), '인라인 코드 렌더링')
  assert.ok(tags.includes('strong'), '굵게 렌더링')
  assert.ok(tags.includes('em'), '기울임 렌더링')
  assert.ok(tags.includes('blockquote'), '인용문 렌더링')
  assert.ok(tags.includes('table'), '표 렌더링')
  assert.ok(tags.includes('pre'), '중첩 코드 블록 렌더링')
  assert.ok(tags.includes('a'), '안전한 https 링크 렌더링')
  assert.match(text, /작업 지시서: macOS 한글 인코딩 정비/)
  assert.match(text, /javascript:alert\(1\)/, '위험한 링크는 a 태그가 아닌 평문으로 남긴다')
})

test('markdownCard: 밑줄(=== · ---) 제목을 h1·h2로 읽고, 문단 끝 줄이 밑줄 제목이면 거기서 나눈다', () => {
  const plugin = loadBundle()
  const Layer = plugin.internals.markdownCard.createMarkdownFenceLayer()
  const sample = ['회의 메모', '=========', '', '앞 문단 한 줄', '소제목', '------', '본문'].join('\n')
  const tree = Layer({ lang: 'markdown', code: sample, streaming: false, children: null })
  const cardEl = tree.children[0]
  const rendered = cardEl.type(cardEl.props)
  const tags = collectTypes(rendered)
  assert.ok(tags.includes('h1'))
  assert.ok(tags.includes('h2'))
  assert.ok(!tags.includes('hr'), '제목 밑줄 ---은 가로줄이 아니에요')
  const text = collectText(rendered).join(' ')
  assert.doesNotMatch(text, /===|---/)
  assert.match(text, /앞 문단 한 줄/)
})
