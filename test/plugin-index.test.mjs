// 둘러보기 인덱스(scripts/build-index.mjs)가 DSH 인덱스 규칙에 맞는 항목을 만들고, 키트 플러그인마다 분류가 있는지 본다.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { checkIndex, collect, indexOf, pickVersions, readConfig, ROOT } from '../scripts/build-index.mjs'

const CONFIG = {
  title: { en: 'Test', ko: '시험' },
  description: { en: 'Test index' },
  author: '@dsh-korean',
  repository: 'https://github.com/LYNGMN/dsh-korean',
  branch: 'main',
  maxVersions: 5,
  exclude: ['old'],
  categories: { interface: { en: 'Interface', ko: '화면' }, tools: { en: 'Tools', ko: '도구' } },
  plugins: { demo: 'interface' },
}

// plugins/demo를 1.0.0 → 1.1.0 → (버전 그대로 고침) 순서로, plugins/old는 한 번 커밋한 임시 저장소.
function fixtureRepo() {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-index-'))
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: dir, encoding: 'utf8' }).trim()
  const plugin = (folder, version, note = '') => {
    mkdirSync(join(dir, 'plugins', folder, 'locale'), { recursive: true })
    const manifest = { name: `@lyngmn/dsh-${folder}`, version, exports: { './icon': './icon.svg' } }
    writeFileSync(join(dir, 'plugins', folder, 'package.json'), JSON.stringify(manifest))
    writeFileSync(join(dir, 'plugins', folder, 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg"><!-- ${note} --></svg>`)
    writeFileSync(join(dir, 'plugins', folder, 'locale/en.json'), JSON.stringify({ meta: { title: 'Demo', description: 'Demo plugin.' } }))
    writeFileSync(join(dir, 'plugins', folder, 'locale/ko.json'), JSON.stringify({ meta: { title: '데모', description: '데모 플러그인이에요.' } }))
  }
  git('init', '-q', '-b', 'main')
  plugin('demo', '1.0.0')
  plugin('old', '0.1.0')
  git('add', '.')
  git('commit', '-q', '-m', 'one')
  const first = git('rev-parse', 'HEAD')
  plugin('demo', '1.1.0')
  git('commit', '-q', '-am', 'two')
  plugin('demo', '1.1.0', 'fixed')
  git('commit', '-q', '-am', 'three')
  return { dir, first, last: git('rev-parse', 'HEAD') }
}

test('버전마다 그 버전이던 가장 새 커밋을 고르고, 다른 이름이던 때와 한도 넘는 것은 뺀다', () => {
  const history = [
    { commit: 'c', time: 3, manifest: { name: 'a', version: '1.1.0' } },
    { commit: 'b', time: 2, manifest: { name: 'a', version: '1.1.0' } },
    { commit: 'x', time: 2, manifest: { name: 'old-name', version: '1.0.5' } },
    { commit: 'a', time: 1, manifest: { name: 'a', version: '1.0.0' } },
  ]
  assert.deepEqual(pickVersions(history, 'a', 5).map((v) => [v.version, v.commit]), [['1.1.0', 'c'], ['1.0.0', 'a']])
  assert.equal(pickVersions(history, 'a', 1).length, 1)
})

test('커밋에 고정한 git 버전과 @dsh-korean 만든이로 인덱스를 만들고, 뺄 플러그인은 넣지 않는다', () => {
  const { dir, first, last } = fixtureRepo()
  const { head, entries, icons } = collect({ root: dir, ref: 'HEAD', config: CONFIG })
  const index = indexOf(entries, CONFIG)
  assert.equal(head, last)
  assert.deepEqual(checkIndex(index), [])
  assert.deepEqual(index.plugins.map((p) => p.name), ['@lyngmn/dsh-demo'])
  const [demo] = index.plugins
  assert.equal(demo.author, '@dsh-korean')
  assert.deepEqual(demo.title, { en: 'Demo', ko: '데모' })
  assert.equal(demo.icon, 'icons/demo.svg')
  assert.deepEqual(demo.repository, { url: CONFIG.repository, directory: 'plugins/demo' })
  assert.equal(demo.metadata.category, 'interface')
  assert.deepEqual(
    demo.versions.map((v) => [v.version, v.source.commit]),
    [['1.1.0', last], ['1.0.0', first]],
    '버전을 올리지 않고 고친 커밋은 같은 버전의 최신 커밋으로 적는다',
  )
  assert.deepEqual(demo.versions[0].source, { type: 'git', url: CONFIG.repository, commit: last, path: 'plugins/demo' })
  assert.deepEqual(Object.keys(index.metadata.categories), ['interface'], '쓰인 분류만 선언한다')
  assert.match(icons[0].svg, /fixed/)
})

test('DSH 인덱스 검사기가 막는 값을 미리 잡는다', () => {
  const { dir } = fixtureRepo()
  const index = indexOf(collect({ root: dir, ref: 'HEAD', config: CONFIG }).entries, CONFIG)
  const [demo] = index.plugins
  demo.metadata.category = 'fun'
  demo.title = { ko: '데모' }
  demo.versions[0].source.commit = 'abc'
  demo.versions[1].source.path = '../demo'
  const problems = checkIndex(index).join('\n')
  for (const word of ['선언하지 않은 분류', '제목·설명에 en', '커밋은 40자', '폴더']) assert.match(problems, new RegExp(word))
})

test('키트에 커밋된 플러그인마다 둘러보기 분류가 있다(뺄 것은 exclude에)', () => {
  const config = readConfig()
  const folders = execFileSync('git', ['ls-tree', '-d', '--name-only', 'HEAD', 'plugins/'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n').filter(Boolean).map((path) => path.slice('plugins/'.length))
  for (const folder of folders) {
    if (config.exclude.includes(folder)) continue
    assert.ok(Object.hasOwn(config.categories, config.plugins[folder] ?? ''), `market/index.config.json plugins에 ${folder} 분류를 더하세요`)
  }
  assert.equal(config.author, '@dsh-korean')
})
