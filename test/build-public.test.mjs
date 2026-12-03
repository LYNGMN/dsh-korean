import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { findBrokenLinks, findForbidden, findMissingImports, publicFiles, publicManifest } from '../scripts/build-public.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (file) => file === 'package.json' ? publicManifest(readFileSync(join(ROOT, file), 'utf8')) : readFileSync(join(ROOT, file), 'utf8')
const labels = (text, file = 'a.md') => findForbidden([file], () => text).map((hit) => hit.label)

test('작업 메모·개인 경로·없는 커뮤니티를 잡는다', () => {
  assert.deepEqual(labels('cd /Users/someone/project'), ['내 컴퓨터 경로'])
  assert.deepEqual(labels('예: `/Users/<사용자>/dsh-korean`'), [])
  assert.deepEqual(labels('cd ~/Dev/app'), ['개인 작업 폴더'])
  assert.deepEqual(labels('// 늘 실행한다(2026-11-25 사용자 결정).'), ['작업 중 결정 메모'])
  assert.deepEqual(labels('<!-- 광학 보정(2026-12-03): 크기 -->', 'icon.svg'), ['날짜를 붙인 작업 메모'])
  assert.deepEqual(labels('| Discord | 준비 중 |'), ['아직 없는 커뮤니티 자리 표시'])
  assert.deepEqual(labels('| Discord | |'), [])
  assert.deepEqual(labels('Bluesky [@dev.youngmin.kr](https://bsky.app/profile/dev.youngmin.kr)'), [])
  assert.deepEqual(findForbidden(['plugins/x/AGENTS.md'], () => '').map((hit) => hit.label), ['에이전트 지침 파일'])
})

test('공개판에 없는 파일로 가는 링크를 잡는다', () => {
  const files = ['README.md', 'docs/logo.svg']
  const text = '![](docs/logo.svg) [구조](docs/architecture.md) [밖](https://example.com) [절](#설치)'
  assert.deepEqual(findBrokenLinks(files, () => text), [{ file: 'README.md', target: 'docs/architecture.md' }])
})

test('공개판 코드가 불러오는 파일이 공개판에 없으면 잡는다', () => {
  const files = ['plugins/a/index.js', 'plugins/a/core.js']
  const text = "import { x } from './core.js'\nimport { y } from './mcp-servers.js'\nconst z = require('../b/lib')\nimport('node:fs')"
  assert.deepEqual(findMissingImports(files, () => text), [
    { file: 'plugins/a/index.js', target: './mcp-servers.js' },
    { file: 'plugins/a/index.js', target: '../b/lib' },
    { file: 'plugins/a/core.js', target: './mcp-servers.js' },
    { file: 'plugins/a/core.js', target: '../b/lib' }
  ])
})

test('공개판 package.json에는 공개판에 없는 파일을 부르는 명령이 없다', () => {
  const manifest = JSON.parse(publicManifest(readFileSync(join(ROOT, 'package.json'), 'utf8')))
  assert.equal(manifest.scripts, undefined)
  assert.deepEqual(manifest.workspaces, ['plugins/*'])
})

test('지금 키트의 공개판은 검사를 통과하고 개발용 파일을 담지 않는다', () => {
  const files = publicFiles()
  assert.deepEqual(findForbidden(files, read), [])
  assert.deepEqual(findBrokenLinks(files, read), [])
  assert.deepEqual(findMissingImports(files, read), [])
  for (const file of files) assert.doesNotMatch(file, /(^|\/)(?<!\/skills\/[a-z0-9-]+\/)(test|scripts|src\/client\.template\.js$)|AGENTS\.md$|CLAUDE\.md$|EXPERIMENT\.md$|ROADMAP\.md$|\/docs\/architecture\.md$/, file)
  assert.ok(files.includes('install.sh'))
  assert.ok(files.includes('plugins/korean/lib/client.js'))
  assert.ok(files.includes('plugins/handheld/web/dist/index.html'))
  assert.ok(files.includes('plugins/view-stages/skills/git-message-writing/scripts/check-message.mjs'), 'DSH가 쓰는 스킬 검사기는 공개판에 든다')
})
