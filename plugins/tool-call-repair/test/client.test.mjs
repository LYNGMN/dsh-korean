import strict from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const CLIENT = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const React = { createElement: (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat() }) }
const plain = (value) => JSON.parse(JSON.stringify(value))

/** Load client.js the way the Web client does. */
function load() {
  let registered
  vm.runInNewContext(CLIENT, { window: { __ModuleLoader__: { load: (entry) => { registered = entry } } } })
  return { id: registered.id, mod: registered.factory((name) => (name === 'react' ? React : undefined)) }
}

/** Apply against a fake DSH with the `/` command source and one session. */
function mount(mod, { blank }) {
  const rows = [{ name: 'tool-repairs', description: 'Tool call repairs', hint: '[prompt|fix|reset]' }, { name: 'export', description: 'zip', icon: 'IconDownload' }]
  const source = { trigger: '/', name: 'command', candidates: async (_s, request) => rows.filter((row) => row.name.includes(String(request.query ?? ''))) }
  const notices = []
  const listeners = new Map()
  const disposers = []
  const actx = { get: (name) => (name === 'conversation' ? { input: { for: () => ({ notify: (level, text) => notices.push([level, text]) }) } } : undefined) }
  const scope = {
    inputTriggers: { live: { sources: [source] } },
    sessions: { binding: () => ({ session: { getSnapshot: () => ({ blank }) } }), scope: () => actx },
    effect: (fn) => { const dispose = fn(); if (typeof dispose === 'function') disposers.push(dispose) },
    on: (event, listener) => { listeners.set(event, listener); return () => listeners.delete(event) },
  }
  mod.apply({ locale: { resolveText: (text) => text.ko }, effect: (fn) => fn(), inject: (_names, run) => run(scope) })
  return { source, notices, listeners, disposers }
}

test('the client registers under the package name and only needs the locale service', () => {
  const { id, mod } = load()
  strict.equal(id, '@dsh-korean/tool-call-repair')
  strict.deepEqual(plain(mod.inject), ['locale'])
})

test('the /tool-repairs row gets the wrench icon and the title "도구 복구", also found by a Korean word', async () => {
  const { mod } = load()
  const { source, disposers } = mount(mod, { blank: false })
  const rows = await source.candidates({}, { query: '', position: 'leading' })
  strict.equal(rows[0].label, '도구 복구')
  strict.equal(rows[0].icon, mod.apply.testing.RepairsIcon)
  strict.equal(rows[0].hint, '[prompt|fix|reset]')
  strict.equal(rows[1].icon, 'IconDownload')
  strict.deepEqual(plain((await source.candidates({}, { query: '복구', position: 'leading' })).map((row) => row.name)), ['tool-repairs'])
  for (const dispose of disposers) dispose()
  strict.equal((await source.candidates({}, { query: '', position: 'leading' }))[0].icon, undefined, 'turning it off puts the row back')
})

test('in a blank new session the /tool-repairs result shows as a composer notice; sessions with turns are left alone', () => {
  const { mod } = load()
  const blank = mount(mod, { blank: true })
  blank.listeners.get('command/executed')('s1', 'tool-repairs', { kind: 'success', text: '고친 호출 3건\n배운 규칙 1개' })
  blank.listeners.get('command/executed')('s1', 'export', { kind: 'success', text: 'other' })
  strict.deepEqual(blank.notices, [['info', '고친 호출 3건\n배운 규칙 1개']])

  const started = mount(mod, { blank: false })
  started.listeners.get('command/executed')('s1', 'tool-repairs', { kind: 'success', text: 'x' })
  strict.deepEqual(started.notices, [])
})
