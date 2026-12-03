import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = readFileSync(join(ROOT, 'src/maker.js'), 'utf8')
// src/maker.js는 함수 하나만 담고 있어서, 그 함수를 꺼내 화면 없이 부른다.
const plugin = vm.runInNewContext(`${source}\nmaker`)(() => { throw new Error('시험에서는 모듈을 불러오지 않는다') })
const { COMMUNITY_LINKS, DICTIONARIES, LINKS, component, showsFor } = plugin.internals

const plain = (value) => JSON.parse(JSON.stringify(value))
const bundle = (name) => ({ kind: 'bundle', pkg: { name, installed: true, enabled: true, rows: [] } })

// React 없이 요소 나무를 만든다.
const fakeReact = { createElement: (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat() }) }
const textOf = (node) => (node == null || typeof node === 'boolean') ? ''
  : (typeof node === 'string' || typeof node === 'number') ? String(node)
    : node.children.map(textOf).join(' ')
const findAll = (node, type, found = []) => {
  if (node && typeof node === 'object') {
    if (node.type === type) found.push(node)
    for (const child of node.children) findAll(child, type, found)
  }
  return found
}

test('키트 패키지 상세 화면과 그 구성 요소 줄 화면에 그리고, 따로 까는 앱·DSH 공식 플러그인에는 그리지 않는다', () => {
  assert.equal(showsFor(bundle('@dsh-korean/search')), true)
  assert.equal(showsFor(bundle('@dsh-korean/korean')), true)
  assert.equal(showsFor(bundle('@dsh-korean/app-bluesky')), false)
  assert.equal(showsFor(bundle('@deepseek-ai/dsh-cua-bundle')), false)
  const row = (name) => ({ kind: 'row', pkg: bundle(name).pkg, row: { rowId: 'main', moduleName: name, enabled: true } })
  assert.equal(showsFor(row('@dsh-korean/search')), true)
  assert.equal(showsFor(row('@dsh-korean/app-x')), false)
  assert.equal(showsFor({ kind: 'item', id: 'web-search' }), false)
  assert.equal(showsFor(undefined), false)
})

test('제작자 이름은 한국어 화면에서 한자를, 다른 언어 화면에서는 한글 본명을 괄호에 둔다', () => {
  assert.deepEqual(plain(Object.fromEntries(Object.entries(DICTIONARIES).map(([lang, words]) => [lang, words.maker]))), {
    en: 'Youngmin Lee (이영민)',
    zh: '李荣敏 (이영민)',
    ko: '이영민 (李榮敏)',
    ja: '李栄敏 (이영민)',
    'zh-TW': '李榮敏 (이영민)'
  })
  for (const [lang, words] of Object.entries(DICTIONARIES)) if (lang !== 'ko') assert.match(words.maker, /\(이영민\)$/, lang)
})

test('연락처는 GitHub·X·Bluesky 세 곳만 둔다', () => {
  assert.deepEqual(plain(LINKS.map((link) => link.label)), ['GitHub', 'X', 'Bluesky'])
  for (const link of LINKS) assert.match(link.href, /^https:\/\//)
})

test('DSH Korean 구역은 GitHub 단체와 아직 주소가 없는 Discord 자리를 둔다', () => {
  assert.deepEqual(plain(COMMUNITY_LINKS), [
    { label: 'GitHub', text: '@dsh-korean', href: 'https://github.com/dsh-korean' },
    { label: 'Discord' }
  ])
})

test('구역은 제목·이름·연락처 줄을 그리고 링크는 새 창으로 연다', () => {
  const { MakerSection: Section } = component(fakeReact)
  const t = (key) => DICTIONARIES.ko[key]
  assert.equal(Section({ subject: bundle('@dsh-korean/app-x'), t }), null)

  const tree = Section({ subject: bundle('@dsh-korean/search'), t })
  assert.equal(tree.type, 'section')
  assert.equal(textOf(findAll(tree, 'h4')[0]), '제작자')
  const rows = findAll(tree, 'dt').map(textOf)
  assert.deepEqual(rows, ['이름', 'GitHub', 'X', 'Bluesky'])
  assert.match(textOf(tree), /이영민 \(李榮敏\)/)
  const links = findAll(tree, 'a')
  assert.deepEqual(links.map((a) => a.props.href), plain(LINKS.map((link) => link.href)))
  for (const a of links) {
    assert.equal(a.props.target, '_blank')
    assert.equal(a.props.rel, 'noreferrer')
  }
})

test('DSH Korean 구역은 제작자 위에 GitHub 링크와 빈 Discord 줄을 그린다', () => {
  const { CommunitySection } = component(fakeReact)
  assert.equal(CommunitySection({ subject: bundle('@dsh-korean/app-x') }), null)
  const tree = CommunitySection({ subject: bundle('@dsh-korean/search') })
  assert.equal(tree.type, 'section')
  assert.equal(textOf(findAll(tree, 'h4')[0]), 'DSH Korean')
  assert.deepEqual(findAll(tree, 'dt').map(textOf), ['GitHub', 'Discord'])
  const [github, discord] = findAll(tree, 'dd')
  assert.equal(findAll(github, 'a')[0].props.href, 'https://github.com/dsh-korean')
  assert.equal(findAll(github, 'a')[0].props.target, '_blank')
  assert.equal(textOf(discord).trim(), '')
  assert.equal(findAll(discord, 'a').length, 0)
})

test('구역 제목은 언어마다 제작자·开发者·制作者·開發者로 쓴다', () => {
  assert.deepEqual(plain(Object.fromEntries(Object.entries(DICTIONARIES).map(([lang, words]) => [lang, words.title]))), {
    en: 'Maker', zh: '开发者', ko: '제작자', ja: '制作者', 'zh-TW': '開發者'
  })
})

test('언어팩 화면 번들에 제작자 구역이 들어 있다', () => {
  const built = readFileSync(join(ROOT, 'lib/client.js'), 'utf8')
  assert.match(built, /function maker\(require\)/)
  assert.match(built, /'plugins\.detail\.section'/)
  assert.match(built, /name: 'dsh-korean:maker'/)
  const order = (id) => Number(built.match(new RegExp(`id: '${id}',\\s*order: (\\d+)`))[1])
  assert.ok(order('dsh-korean-community') < order('dsh-korean-maker'), 'DSH Korean이 제작자 위')
})
