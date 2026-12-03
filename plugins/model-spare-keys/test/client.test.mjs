import strict from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const CLIENT = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const React = { createElement: (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat() }), useState: () => [], useCallback: (fn) => fn, useEffect: () => {} }

/** Load client.js the way the Web client does; `providers` answers the providers route. */
function load(providers = [{ route: 'deepseek-official', name: 'DeepSeek' }, { route: 'river', name: 'river' }]) {
  let registered
  const fetches = []
  const fetch = async (url) => {
    fetches.push(url)
    return { ok: true, status: 200, json: async () => ({ providers }) }
  }
  vm.runInNewContext(CLIENT, { window: { __ModuleLoader__: { load: (entry) => { registered = entry } } }, fetch, console })
  const mod = registered.factory((name) => {
    if (name === 'react') return React
    throw new Error(`unexpected require ${name}`)
  })
  return { id: registered.id, mod, fetches }
}

/** client.js runs in its own realm; compare its arrays as plain data. */
const plain = (value) => JSON.parse(JSON.stringify(value))
const assert = Object.assign((...args) => strict(...args), strict, { deepEqual: (actual, expected, message) => strict.deepEqual(plain(actual), expected, message) })
const koText = (mod) => (key) => mod.apply.testing.dictionaries.ko[key] ?? key

/** Apply against a fake DSH that has the command UI and the `/` command source. */
function mount(mod, commandSource, { blank = false, result = { kind: 'success', text: 'Acme (acme) → 1:ready 2:active' } } = {}) {
  const out = { decorations: [], executed: [], disposers: [], notices: [], listeners: new Map() }
  const input = { notify: (level, text) => out.notices.push([level, text]) }
  const actx = { get: (name) => (name === 'conversation' ? { input: { for: (target) => (target === actx ? input : undefined) } } : undefined) }
  const sessions = {
    binding: (id) => (id === 's1' ? { session: { getSnapshot: () => ({ blank }) } } : undefined),
    scope: (id) => (id === 's1' ? actx : undefined),
  }
  const service = { live: { sources: [commandSource] }, registerSource: (source) => { service.live.sources.push(source); return () => {} } }
  const scope = {
    effect: (fn) => { const dispose = fn(); if (typeof dispose === 'function') out.disposers.push(dispose) },
    commandUi: { decorate: (decoration) => { out.decorations.push(decoration); return () => {} } },
    remote: { commands: { execute: async (...args) => { out.executed.push(args); return { ok: true, value: { result } } } } },
    sessions,
    on: (event, listener) => { out.listeners.set(event, listener); return () => out.listeners.delete(event) },
    inputTriggers: service,
  }
  let dictionaries
  mod.apply({
    effect: (fn) => { fn() },
    locale: {
      register: (_ns, value) => { dictionaries = value },
      bind: () => (key) => dictionaries.ko[key] ?? key,
    },
    remote: { credentials: {}, settings: {} },
    slots: { inject: () => {}, register: () => () => {} },
    inject: (_names, run) => run(scope),
  })
  return { ...out, service }
}

/** A `/` command source like DSH's: rows match by name only. */
function commandSource() {
  const rows = [
    { name: 'export', label: '내보내기', description: 'zip', icon: 'IconDownload' },
    { name: 'model-keys', description: 'Model spare keys', hint: '<status|…>' },
    { name: 'skill-hints', description: 'hints' },
  ]
  return {
    trigger: '/',
    name: 'command',
    async candidates(_session, request) {
      return rows.filter((row) => row.name.includes(String(request.query ?? '')))
    },
  }
}

test('the /model-keys row gets the key icon and its Korean title; other rows stay as they are', async () => {
  const { mod } = load()
  const source = commandSource()
  const { disposers } = mount(mod, source)
  const rows = await source.candidates({}, { query: '', position: 'leading' })
  const row = rows.find((candidate) => candidate.name === 'model-keys')
  assert.equal(row.label, '모델 키')
  assert.equal(row.icon, mod.apply.testing.KeyIcon)
  assert.equal(row.hint, '<status|…>', 'the Host argument claim is kept')
  assert.equal(rows.find((candidate) => candidate.name === 'export').icon, 'IconDownload')
  assert.equal(rows.find((candidate) => candidate.name === 'skill-hints').icon, undefined)
  for (const dispose of disposers) dispose()
  assert.equal((await source.candidates({}, { query: '', position: 'leading' })).find((candidate) => candidate.name === 'model-keys').icon, undefined, 'unloading puts the source back')
})

test('a Korean word finds the row, a later-registered source is wrapped too, and English queries keep the name search', async () => {
  const { mod } = load()
  const first = { trigger: '/', name: 'skill', candidates: async () => [] }
  const { service } = mount(mod, first)
  const source = commandSource()
  service.registerSource(source)
  for (const query of ['모델', '예비키', '열쇠']) {
    const rows = await source.candidates({}, { query, position: 'leading' })
    assert.deepEqual(rows.map((row) => row.name), ['model-keys'], query)
    assert.equal(rows[0].label, '모델 키')
  }
  assert.deepEqual((await source.candidates({}, { query: '모델', position: 'inline' })).map((row) => row.name), [], 'only at the start of a line')
  assert.deepEqual((await source.candidates({}, { query: 'zzz', position: 'leading' })).map((row) => row.name), [])
  assert.deepEqual((await source.candidates({}, { query: 'model', position: 'leading' })).map((row) => row.name), ['model-keys'])
})

test('the popup lists every-provider rows, then each provider group, and runs the picked line as the Host command', async () => {
  const { mod, fetches } = load()
  const source = commandSource()
  const { decorations, executed } = mount(mod, source)
  assert.equal(decorations.length, 1)
  const [decoration] = decorations
  assert.equal(decoration.name, 'model-keys')
  assert.equal(decoration.ui.kind, 'popupSelect')
  assert.equal(decoration.ui.searchLabels().placeholder, '동작이나 공급자 찾기')
  const options = await decoration.ui.options({ sessionId: 's1' }, new AbortController().signal)
  assert.deepEqual(fetches, ['api/dsh-model-key-failover/providers'])
  assert.deepEqual(options.slice(0, 2).map((option) => [option.id, option.label, option.group.label]), [
    ['status', '모든 공급자 상태 보기', '모든 공급자'],
    ['log', '전환 기록 보기', '모든 공급자'],
  ])
  const deepseek = options.filter((option) => option.group.name === 'deepseek-official')
  assert.deepEqual(deepseek.map((option) => option.label), ['지금 상태', '다음 키로 바꾸기', '처음 키로 되돌리기', '전환 기록', '키 칸 보기(JSON)'])
  assert.equal(deepseek[0].group.label, 'DeepSeek · deepseek-official')
  assert.equal(options.find((option) => option.group.name === 'river').group.label, 'river', 'a name equal to the route is not repeated')
  assert.equal(deepseek[1].detail, '/model-keys next deepseek-official')
  await decoration.ui.onSelect(deepseek[1], { sessionId: 's1' })
  assert.deepEqual(executed, [['s1', '/model-keys next deepseek-official', []]])
})

test('every menu text exists in Korean and English', () => {
  const { mod } = load()
  const { en, ko } = mod.apply.testing.dictionaries
  for (const key of Object.keys(ko).filter((name) => /^(menu|popup)\./u.test(name))) {
    assert.equal(typeof en[key], 'string', key)
    assert.notEqual(en[key], '', key)
  }
  assert.match(koText(mod)('commandHint'), /\/model-keys next \{route\}/u)
})

test('in a blank new session, where DSH draws no command rows, the result shows as a composer notice', async () => {
  const { mod } = load()
  const blank = mount(mod, commandSource(), { blank: true })
  const options = await blank.decorations[0].ui.options({ sessionId: 's1' }, new AbortController().signal)
  await blank.decorations[0].ui.onSelect(options[0], { sessionId: 's1' })
  assert.deepEqual(blank.notices, [['info', 'Acme (acme) → 1:ready 2:active']])
  // A typed line runs through DSH's own command path, which reports `command/executed`.
  blank.listeners.get('command/executed')('s1', 'model-keys', { kind: 'error', text: 'acme: no other key' })
  blank.listeners.get('command/executed')('s1', 'export', { kind: 'success', text: 'other command' })
  assert.deepEqual(blank.notices.at(-1), ['error', 'acme: no other key'])
  assert.equal(blank.notices.length, 2, 'other commands are left alone')

  const started = mount(mod, commandSource(), { blank: false })
  await started.decorations[0].ui.onSelect(options[0], { sessionId: 's1' })
  started.listeners.get('command/executed')('s1', 'model-keys', { kind: 'success', text: 'x' })
  assert.deepEqual(started.notices, [], 'a session with turns shows the chat row instead')
})

test('two plugins can wrap the same menu source, and turning one off leaves the other working', async () => {
  const { mod } = load()
  const { wrapCommandRow } = mod.apply.testing
  const source = commandSource()
  const service = { live: { sources: [source] } }
  const offKeys = wrapCommandRow(service, { command: 'model-keys', label: () => '모델 키', words: () => [], icon: 'KEY' })
  const offHints = wrapCommandRow(service, { command: 'skill-hints', label: () => '스킬 힌트', words: () => [], icon: 'BULB' })
  const faces = async () => Object.fromEntries((await source.candidates({}, { query: '', position: 'leading' })).map((row) => [row.name, row.icon ?? null]))
  assert.deepEqual(await faces(), { 'export': 'IconDownload', 'model-keys': 'KEY', 'skill-hints': 'BULB' })
  offKeys()
  assert.deepEqual(await faces(), { 'export': 'IconDownload', 'model-keys': null, 'skill-hints': 'BULB' }, 'the later wrapper stays; the earlier one only stops dressing')
  offHints()
  assert.deepEqual(await faces(), { 'export': 'IconDownload', 'model-keys': null, 'skill-hints': null })
})
