// 화면 번들(client.js) 시험. 가짜 React와 가짜 DSH 서비스로 소스·칩·대화창 규칙을 본다.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const here = dirname(fileURLToPath(import.meta.url))
const CLIENT = readFileSync(join(here, '..', 'client.js'), 'utf8')

const GUIDES = [
  { name: 'gpsm', title: '역할별 스킬 안내', summary: '역할별 스킬 안내 목록', hint: '[역할 이름이나 하려는 일]', body: '# gpsm · 역할별 스킬 안내\n\n표' },
  { name: 'gpsm-test', title: '테스트', summary: '테스트 스킬 고르기', hint: '', body: '# gpsm-test · 테스트' },
  { name: 'gpsm-review', title: '리뷰', summary: '코드 리뷰 스킬 고르기', hint: '[리뷰할 변경]', body: '# gpsm-review · 리뷰\n\n## AI가 할 일\n\n1. `/gstack-review`를 보여 준다.' },
  { name: 'gpsm-refactor', title: '코드 정리', summary: '', hint: '', body: '# gpsm-refactor · 코드 정리' },
  { name: 'gpsm-ui', title: '디자인·화면', summary: '', hint: '', body: '# gpsm-ui · 디자인·화면' },
]

const React = { createElement: (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat() }) }

function loadBundle(guides = GUIDES) {
  let registered
  const required = []
  const fetches = []
  const sandbox = {
    window: { __ModuleLoader__: { load: (entry) => { registered = entry } }, addEventListener: () => {}, removeEventListener: () => {} },
    document: { createElement: () => ({ dataset: {}, remove: () => {} }), head: { appendChild: () => {} } },
    fetch: async (url, init) => { fetches.push([url, init]); return { ok: true, json: async () => ({ guides }) } },
    Array, JSON, Set, Map, Math, Promise, String, Error,
  }
  vm.runInNewContext(CLIENT, sandbox)
  const mod = registered.factory((name) => {
    required.push(name)
    if (name === 'react') return React
    throw new Error(`unexpected require ${name}`)
  })
  return { id: registered.id, mod, required, fetches, sandbox }
}

function mount(mod) {
  const out = { sources: [], rules: [], slots: [] }
  mod.apply({
    effect: (fn) => { fn() },
    inputTriggers: { registerSource: (source) => { out.sources.push(source); return () => {} } },
    uiConversation: { userText: { register: (rule) => { out.rules.push(rule); return () => {} } } },
    slots: { inject: (_name, fn) => fn(), register: (opts, Component) => { out.slots.push({ opts, Component }) } },
  })
  return out
}

const ask = (source, query) => source.candidates({ sessionId: 's' }, { query, position: 'leading', drilled: false, signal: { aborted: false } })
// vm 안에서 만든 배열은 다른 realm이라 JSON으로 옮겨 비교한다.
const plain = (value) => JSON.parse(JSON.stringify(value))
const names = async (source, query) => plain((await ask(source, query)).map((row) => row.name))

test('the bundle registers under the package name, needs only React, and injects the three services', () => {
  const { id, mod, required } = loadBundle()
  assert.equal(id, '@dsh-korean/commands-gpsm')
  assert.deepEqual(required, ['react'])
  assert.deepEqual(plain(mod.inject), ['slots', 'inputTriggers', 'uiConversation'])
})

test('apply registers a separate "/" group titled GPSM between commands and skills', () => {
  const { mod } = loadBundle()
  const { sources, rules, slots } = mount(mod)
  assert.equal(sources.length, 1)
  assert.equal(sources[0].trigger, '/')
  assert.equal(sources[0].name, 'GPSM', '묶음 제목으로 그대로 보인다')
  assert.ok(sources[0].order > 1 && sources[0].order < 2, '명령(1)과 스킬(2) 사이')
  assert.equal(rules.length, 1)
  assert.equal(rules[0].id, 'gpsm')
  assert.equal(slots[0].opts.name, 'conversation.user.text.node')
  assert.equal(slots[0].opts.key, 'gpsm')
})

test('candidates show the Korean title with the command name, summary and hint', async () => {
  const { mod, fetches } = loadBundle()
  const { source } = mod.apply.testing
  const rows = await ask(source, '')
  assert.deepEqual(plain(rows.map((row) => row.name)), GUIDES.map((guide) => guide.name), '빈 검색어면 모두, 목록 순서대로')
  const review = rows.find((row) => row.name === 'gpsm-review')
  assert.equal(review.label, '리뷰')
  assert.equal(review.description, '코드 리뷰 스킬 고르기 · [리뷰할 변경]')
  assert.equal(rows.find((row) => row.name === 'gpsm-refactor').description, '', '요약·힌트가 없으면 빈 설명')
  assert.equal(fetches[0][0], 'api/dsh-gpsm')
})

test('every GPSM row leads with one compass icon on the menu grid', async () => {
  const { mod } = loadBundle()
  const rows = await ask(mod.apply.testing.source, '')
  assert.equal(typeof rows[0].icon, 'function')
  assert.ok(rows.every((row) => row.icon === rows[0].icon))
  const svg = rows[0].icon({ size: 14, className: 'x' })
  assert.equal(svg.props.viewBox, '0 0 16 16')
  assert.equal(svg.props.width, 14)
  assert.equal(svg.props.strokeWidth, 1)
  assert.equal(svg.props.className, 'x')
})

test('search matches the command name, the name without gpsm-, and the Korean title', async () => {
  const { mod } = loadBundle()
  const { source } = mod.apply.testing
  assert.deepEqual(await names(source, 'gpsm'), GUIDES.map((guide) => guide.name))
  assert.deepEqual(await names(source, 'gpsm-re'), ['gpsm-review', 'gpsm-refactor'])
  assert.deepEqual(await names(source, 'rev'), ['gpsm-review'])
  assert.deepEqual(await names(source, 'REV'), ['gpsm-review'], '대소문자 무시')
  assert.deepEqual(await names(source, '리뷰'), ['gpsm-review'])
  assert.deepEqual(await names(source, '정리'), ['gpsm-refactor'], '제목 가운데 낱말')
  assert.deepEqual(await names(source, '화면'), ['gpsm-ui'], '가운뎃점 뒤 낱말')
  assert.deepEqual(await names(source, 'grv'), ['gpsm-review'], '글자 차례 일치는 맨 뒤')
  assert.deepEqual(await names(source, '없는말'), [])
})

test('Korean search works while a syllable is still being composed', async () => {
  const { mod } = loadBundle()
  const { source, fold } = mod.apply.testing
  assert.equal(fold('리뷰'), 'ㄹㅣㅂㅠ')
  assert.equal((await names(source, 'ㄹ'))[0], 'gpsm-review', '첫 낱자만 쳐도 앞부분 일치가 먼저')
  assert.deepEqual(await names(source, '립'), ['gpsm-review'], '"리뷰"를 치다 "립"이 된 순간')
  assert.deepEqual(await names(source, '테스'), ['gpsm-test'])
  assert.deepEqual(await names(source, '텟'), ['gpsm-test'], '"테스"를 치다 "텟"이 된 순간')
})

test('an aborted request returns nothing', async () => {
  const { mod } = loadBundle()
  const rows = await mod.apply.testing.source.candidates({ sessionId: 's' }, { query: '', signal: { aborted: true } })
  assert.deepEqual(plain(rows), [])
})

test('a pick inserts a "GPSM · title" chip that copies as /name', async () => {
  const { mod } = loadBundle()
  const { source } = mod.apply.testing
  await ask(source, '')
  const outcome = source.onPick({ candidate: { name: 'gpsm-review' }, session: { sessionId: 's' }, position: 'leading', via: 'menu', action: 'pick' })
  assert.deepEqual(JSON.parse(JSON.stringify(outcome)), { insert: { source: 'GPSM', ref: 'gpsm-review', label: 'GPSM · 리뷰', clipboardText: '/gpsm-review' } })
  assert.equal(source.codec.clipboardText('gpsm-review'), '/gpsm-review')
  assert.equal(source.onPick({ candidate: { name: 'gpsm-nope' } }), undefined)
})

test('sending turns the chip into the guide body wrapped in a marked block', async () => {
  const { mod, fetches } = loadBundle()
  const { source } = mod.apply.testing
  const before = fetches.length
  const text = await source.codec.serialize('gpsm-review', { aborted: false })
  assert.ok(fetches.length > before, '보낼 때 목록을 새로 받는다')
  const lines = text.split('\n')
  assert.equal(lines[0], '<gpsm-guide name="gpsm-review" title="리뷰">')
  assert.match(lines[1], /GPSM 메뉴에서 고른/)
  assert.match(lines[1], /블록 밖에 쓴 글이 이 스킬의 인자/)
  assert.ok(text.includes('## AI가 할 일\n\n1. `/gstack-review`를 보여 준다.'))
  assert.equal(lines.at(-1), '</gpsm-guide>')
  await assert.rejects(source.codec.serialize('gpsm-nope', { aborted: false }), /gpsm-nope/, '없는 안내는 보내기를 막는다')
})

test('the user text rule folds both new gpsm-guide and legacy gps-guide blocks into one chip', async () => {
  const { mod } = loadBundle([...GUIDES, { name: 'gpsm-x', title: '따옴표 "와" & 기호', summary: '', hint: '', body: '본문 /gpsm-review\n예시 </gpsm-guide> 끝' }])
  const { source, userTextRule } = mod.apply.testing
  const block = await source.codec.serialize('gpsm-review', { aborted: false })
  const message = `${block}\n로그인 화면 바꾼 것 봐 줘`
  const node = userTextRule.match(message, 0, { read: () => undefined })
  assert.deepEqual(JSON.parse(JSON.stringify(node)), { id: 'gpsm', start: 0, end: block.length, data: { name: 'gpsm-review', title: '리뷰' } })
  assert.equal(userTextRule.match(message, node.end, { read: () => undefined }), undefined)

  const legacy = '<gps-guide name="gps-review" title="리뷰">\n본문\n</gps-guide>'
  const legacyNode = userTextRule.match(legacy, 0, { read: () => undefined })
  assert.deepEqual(JSON.parse(JSON.stringify(legacyNode)), { id: 'gpsm', start: 0, end: legacy.length, data: { name: 'gps-review', title: '리뷰' } })

  const odd = await source.codec.serialize('gpsm-x', { aborted: false })
  const oddNode = userTextRule.match(`앞 글 ${odd}`, 0, { read: () => undefined })
  assert.equal(oddNode.start, '앞 글 '.length)
  assert.equal(oddNode.end, '앞 글 '.length + odd.length, '본문 안 닫는 태그에 끊기지 않고 전체 블록을 잡는다')
  assert.equal(oddNode.data.title, '따옴표 "와" & 기호', '특수 문자를 되돌린다')
  assert.equal(userTextRule.match('<gpsm-guide name="gpsm-review" title="리뷰"> 닫는 표가 없음', 0, { read: () => undefined }), undefined)
})

test('the transcript chip shows the same label as the composer chip', () => {
  const { mod } = loadBundle()
  const { slots } = mount(mod)
  const view = slots[0].Component({ node: { id: 'gpsm', data: { name: 'gpsm-review', title: '리뷰' } }, raw: '…', interactive: true })
  const text = (node) => (node == null ? '' : typeof node === 'string' ? node : (node.children ?? []).map(text).join(''))
  assert.equal(text(view), 'GPSM · 리뷰')
  assert.equal(view.props.title, '/gpsm-review')
})
