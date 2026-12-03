import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

import { FORBIDDEN } from '../scripts/build-public.mjs'
import { DEST, ROOT, SOURCES, applyEdits, buildSkillCopy, sourcesExist } from '../scripts/sync-skill.mjs'

function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? filesUnder(path) : [path]
  })
}

test('작업 단계 플러그인의 스킬 사본에는 공개판에 없어야 할 글이 없다', () => {
  for (const file of filesUnder(join(ROOT, DEST))) {
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      for (const [label, re] of FORBIDDEN) assert.ok(!re.test(line), `${file}:${i + 1} ${label}: ${line.slice(0, 80)}`)
    })
  }
})

test('스킬 사본은 원본을 정해 둔 대로 바꾼 것과 같다 (원본이 이 컴퓨터에 있을 때)', { skip: !sourcesExist() && '스킬 원본 없음' }, () => {
  for (const [rel, content] of Object.entries(buildSkillCopy(SOURCES))) {
    assert.equal(readFileSync(join(ROOT, DEST, rel), 'utf8'), content, `${rel}이 원본과 달라요. npm run sync를 돌려 주세요`)
  }
})

test('바꿀 문구가 원본에서 사라지면 멈춘다', () => {
  assert.equal(applyEdits('a X b', [['X', 'Y']], 't'), 'a Y b')
  assert.throws(() => applyEdits('a b', [['X', 'Y']], 't'), /바꿀 문구/)
})
