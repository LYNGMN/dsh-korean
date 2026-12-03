import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { ROUTE_PATH, apply } from '../index.js'
import { orderGuides, parseGuide, readGuides, splitFrontmatter } from '../guides.js'

const skill = (name, title, extra = '') =>
  `---\nname: ${name}\ndescription: "${title} 안내"\n${extra}disable-model-invocation: true\n---\n\n# ${name} · ${title}\n\n## AI가 할 일\n\n1. 보여 준다.\n`

/** ~/.agents/skills/gpsm 묶음과 skill-hints.json을 흉내 낸다. */
function fixture() {
  const base = mkdtempSync(join(tmpdir(), 'gpsm-'))
  const root = join(base, 'gpsm')
  const write = (dir, text) => { mkdirSync(join(root, dir), { recursive: true }); writeFileSync(join(root, dir, 'SKILL.md'), text) }
  write('gpsm', `${skill('gpsm', '역할별 스킬 안내')}\n2. 예: \`/gpsm-review\`\n\n| 명령 | 역할 |\n|---|---|\n| \`/gpsm-test\` | 테스트 |\n| \`/gpsm-review\` | 리뷰 |\n`)
  write('gpsm-review', skill('gpsm-review', '리뷰', 'argument-hint: "[리뷰할 변경]"\n'))
  write('gpsm-test', skill('gpsm-test', '테스트'))
  write('gpsm-extra', skill('gpsm-extra', '덤'))
  write('other', skill('pstack-how', '설명'))
  mkdirSync(join(root, 'empty'))
  // 묶음 폴더가 다른 곳을 가리키는 링크여도 읽는다.
  const elsewhere = join(base, 'elsewhere', 'gpsm-ui')
  mkdirSync(elsewhere, { recursive: true })
  writeFileSync(join(elsewhere, 'SKILL.md'), skill('gpsm-ui', '디자인·화면'))
  symlinkSync(elsewhere, join(root, 'gpsm-ui'))
  const overlay = join(base, 'skill-hints.json')
  writeFileSync(overlay, JSON.stringify({ skills: { 'gpsm-test': { summary: '테스트 스킬 고르기', hint: '[시험할 곳]' } } }))
  return { root, overlay, base }
}

test('splitFrontmatter reads quoted and plain one-line values', () => {
  const { meta, body } = splitFrontmatter('---\nname: gpsm-a\ndescription: "따옴표 \\"안\\""\nargument-hint: \'[x]\'\n---\n본문\n')
  assert.equal(meta.name, 'gpsm-a')
  assert.equal(meta.description, '따옴표 "안"')
  assert.equal(meta['argument-hint'], '[x]')
  assert.equal(body, '본문\n')
  assert.deepEqual(splitFrontmatter('머리말 없음'), { meta: {}, body: '머리말 없음' })
})

test('parseGuide takes the title after the middle dot and keeps the body', () => {
  const guide = parseGuide(skill('gpsm-review', '리뷰', 'argument-hint: "[리뷰할 변경]"\n'))
  assert.equal(guide.name, 'gpsm-review')
  assert.equal(guide.title, '리뷰')
  assert.equal(guide.hint, '[리뷰할 변경]')
  assert.ok(guide.body.startsWith('# gpsm-review · 리뷰'))
  assert.ok(!guide.body.includes('disable-model-invocation'), '머리말은 본문에 넣지 않는다')
  assert.equal(parseGuide(skill('pstack-how', '설명')), null, 'gpsm으로 시작하지 않는 이름은 뺀다')
  assert.equal(parseGuide(skill('gps-review', '예전')), null, '예전 gps- 이름도 뺀다')
  assert.equal(parseGuide('---\nname: gpsm-x\n---\n\n본문').title, 'gpsm-x', '제목 줄이 없으면 이름을 쓴다')
})

test('orderGuides puts the index first, then the index table order, then names', () => {
  const guides = ['gpsm-b', 'gpsm-a', 'gpsm-test', 'gpsm-review', 'gpsm'].map((name) => ({ name, body: name === 'gpsm' ? '`/gpsm-review` 예시\n| `/gpsm-test` | 테스트 |\n| `/gpsm-review` | 리뷰 |' : '' }))
  assert.deepEqual(orderGuides(guides).map((guide) => guide.name), ['gpsm', 'gpsm-test', 'gpsm-review', 'gpsm-a', 'gpsm-b'])
})

test('readGuides reads the bundle folder with summaries from skill-hints.json', () => {
  const { root, overlay } = fixture()
  const guides = readGuides(root, overlay)
  assert.deepEqual(guides.map((guide) => guide.name), ['gpsm', 'gpsm-test', 'gpsm-review', 'gpsm-extra', 'gpsm-ui'])
  const testGuide = guides.find((guide) => guide.name === 'gpsm-test')
  assert.equal(testGuide.summary, '테스트 스킬 고르기')
  assert.equal(testGuide.hint, '[시험할 곳]')
  const review = guides.find((guide) => guide.name === 'gpsm-review')
  assert.equal(review.summary, '리뷰 안내', '힌트 목록에 없으면 description')
  assert.equal(review.hint, '[리뷰할 변경]', '머리말 argument-hint가 먼저')
  assert.equal(guides.find((guide) => guide.name === 'gpsm-ui').title, '디자인·화면')
})

test('readGuides returns nothing when the folder or overlay is missing', () => {
  const { base, root } = fixture()
  assert.deepEqual(readGuides(join(base, 'nope'), join(base, 'nope.json')), [])
  assert.equal(readGuides(root, join(base, 'nope.json')).length, 5)
  writeFileSync(join(base, 'broken.json'), '{')
  assert.equal(readGuides(root, join(base, 'broken.json')).length, 5)
})

test('apply registers a GET route that rereads the folder each time', async () => {
  const { root, overlay } = fixture()
  const registered = []
  const ctx = {
    inject: (deps, fn) => {
      assert.deepEqual(deps, ['connection'])
      fn({ effect: (make) => make(), connection: { fetch: { register: (route) => { registered.push(route); return () => {} } } } })
    },
  }
  const { route } = apply(ctx, { root, overlay })
  assert.equal(registered.length, 1)
  assert.equal(registered[0].path, ROUTE_PATH)
  assert.deepEqual(registered[0].methods, ['GET'])
  const first = await (await route()).json()
  assert.equal(first.guides.length, 5)
  writeFileSync(join(root, 'gpsm-extra', 'SKILL.md'), skill('gpsm-extra', '바뀐 덤'))
  const second = await (await route()).json()
  assert.equal(second.guides.find((guide) => guide.name === 'gpsm-extra').title, '바뀐 덤')
  assert.equal((await route()).headers.get('cache-control'), 'no-store')
})
