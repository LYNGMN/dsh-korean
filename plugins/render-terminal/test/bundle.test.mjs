// 화면 번들이 DSH 로더 규칙(id·require)을 지키고, 코드 블록 자리에 셸 언어 층을 등록하는지 본다.
import assert from 'node:assert/strict'
import test from 'node:test'
import { loadPlugin, plain, read } from './load.mjs'

const NAME = '@dsh-korean/render-terminal'
const SLOT = 'conversation.chat.markdown.fence'

function applyPlugin({ withInject = true } = {}) {
  const loaded = loadPlugin()
  const registered = []
  const dictionaries = []
  const injected = []
  const ctx = {
    effect: (fn) => fn(),
    locale: { register: (ns, dict) => { dictionaries.push([ns, Object.keys(dict)]); return () => {} } },
    slots: {
      inject: (name, fn) => { assert.equal(name, SLOT); registered.push(fn()) },
      register: (options, component) => ({ options, component }),
    },
  }
  if (withInject) ctx.inject = (names, fn) => { injected.push([...names]); fn({ webTerminals: { id: 'wt' }, sidebarRight: { id: 'sr' } }) }
  loaded.plugin.apply(ctx)
  return { ...loaded, registered, dictionaries, injected }
}

test('번들은 패키지 이름을 id로 한 번 올리고, 공용 모듈은 react만 받는다', () => {
  const { entries, requested } = loadPlugin()
  assert.equal(entries.length, 1)
  assert.equal(entries[0].id, NAME)
  assert.deepEqual(requested, ['react'])
  assert.doesNotMatch(read('client.js'), /require\(['"]@deepseek-ai\//, 'Harness Client 패키지를 require하지 않는다')
})

test('카드는 slots·locale만 있으면 그려지고, 터미널 서비스는 따로 받는다', () => {
  const { plugin, injected } = applyPlugin()
  assert.deepEqual([...plugin.inject], ['slots', 'locale'])
  assert.deepEqual(injected, [['webTerminals', 'sidebarRight']])
})

test('코드 블록 자리에 셸 언어 일곱 가지를 같은 층 id로 등록한다', () => {
  const { registered, dictionaries, styles } = applyPlugin()
  assert.deepEqual(registered.map((r) => r.options.key), ['bash', 'sh', 'zsh', 'shell', 'fish', 'console', 'terminal'])
  assert.ok(registered.every((r) => r.options.name === SLOT && r.options.id === `${NAME}/fence` && r.options.locale === 'dsh-terminal-run' && typeof r.component === 'function'))
  assert.deepEqual(plain(dictionaries), [['dsh-terminal-run', ['ko', 'en']]])
  assert.equal(styles.length, 1)
  assert.match(styles[0].textContent, /\.dshtr-head/)
})

test('ctx.inject가 없는 앱에서도 카드 등록은 된다(실행만 복사로 물러남)', () => {
  const { registered } = applyPlugin({ withInject: false })
  assert.equal(registered.length, 7)
})

test('한국어·영어 화면 글자의 열쇠가 같고 빈 글자가 없다', () => {
  const { ko, en } = loadPlugin().plugin.internals.dictionaries
  assert.deepEqual(Object.keys(ko).sort(), Object.keys(en).sort())
  for (const [key, value] of [...Object.entries(ko), ...Object.entries(en)]) assert.ok(typeof value === 'string' && value.trim(), key)
  assert.match(ko.run, /터미널/)
})

test('매니페스트: 화면 번들과 서버 쪽 빈 모듈, 터미널·사이드바 패키지를 먼저 올리게 적는다', () => {
  const manifest = JSON.parse(read('package.json'))
  assert.equal(manifest.exports['./client'], './client.js')
  assert.equal(manifest.dsh.client.platform, 'web')
  for (const name of ['@deepseek-ai/dsh-api-terminal-controller', '@deepseek-ai/dsh-client-ui-sidebar-right']) assert.ok(manifest.dsh.client.inject.includes(name), name)
  assert.equal(manifest.dependencies, undefined, '런타임 의존성이 없다')
})
