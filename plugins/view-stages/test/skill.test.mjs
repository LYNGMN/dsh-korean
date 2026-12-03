import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

import { apply } from '../lib/index.js'
import { SKILL_DIR, loadSkill, parseSkill } from '../lib/skill.js'

test('머리말의 name·description을 읽고 본문만 content로 둔다', () => {
  const skill = parseSkill("---\nname: a-b\ndescription: 'x: y ''z'''\n---\n\n# 본문\n")
  assert.deepEqual(skill, { name: 'a-b', description: "x: y 'z'", content: '# 본문' })
  assert.equal(parseSkill('---\nname: a\ndescription: "q \\"r\\""\n---\nbody').description, 'q "r"')
  assert.throws(() => parseSkill('# 머리말 없음'), /머리말/)
  assert.throws(() => parseSkill('---\nname: a\n---\nbody'), /description/)
})

test('실은 스킬은 DSH가 받는 모양이고 검사기·원칙 문서가 함께 있다', () => {
  const skill = loadSkill()
  assert.equal(skill.name, 'git-message-writing')
  assert.match(skill.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  assert.ok(skill.description.length > 20)
  assert.ok(skill.content.startsWith('# '))
  assert.equal(skill.source, 'plugin')
  assert.equal(skill.resourceBase.kind, 'directory')
  for (const rel of ['scripts/check-message.mjs', 'scripts/suggest-topics.mjs', 'references/git-message-rules.md']) {
    assert.ok(existsSync(join(skill.resourceBase.path, rel)), rel)
  }
  assert.match(skill.content, /references\/git-message-rules\.md/)
})

test('스킬 서비스가 있으면 스킬을 올리고, 탭 라우트는 그대로 연다', () => {
  const registered = []
  const routes = []
  const ctx = {
    logger: () => ({ warn() {} }),
    effect: (run) => run(),
    connection: { fetch: { register: (route) => { routes.push(route); return () => {} } } },
    sessionQuery: {},
    inject(deps, fn) {
      assert.deepEqual(deps, ['skills'])
      fn({ skills: { register: (skill) => { registered.push(skill); return () => {} } } })
    },
  }
  apply(ctx)
  assert.equal(routes.length, 1)
  assert.deepEqual(registered.map((s) => s.name), ['git-message-writing'])
})

test('패키지 파일 목록에 스킬 폴더가 들어간다', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  assert.ok(pkg.files.includes('skills'))
  assert.ok(SKILL_DIR.endsWith('skills/git-message-writing/'))
})
