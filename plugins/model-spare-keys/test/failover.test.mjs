import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../index.js'
import { activeRefFor, classifyFailure, discoverProviders, nextUsableSlot, normalizeOptions, slotRefs } from '../failover-core.js'

const SETTINGS = [{
  ns: 'llm-pi-ai',
  value: {
    providers: {
      acme: { displayName: 'Acme', apiKeyEnv: 'ACME_API_KEY' },
      newcomer: { displayName: 'Newcomer', apiKeyEnv: 'NEWCOMER_API_KEY' },
      account: { displayName: 'No key ref' }
    }
  }
}]

/** A fake Host: credentials, settings, commands, and a model service whose upstream accepts only `good` keys. */
function host(options) {
  const { store, good = [], limited = [], settings = SETTINGS, directory = [] } = options
  // How a refused key fails. The default is the plain 401 most tests use;
  // `billing` reproduces River's real 402 shape (a usage chunk, then a finish
  // filed under INVALID_REQUEST).
  const refusal = options.refusal ?? 'auth'
  // `false` while the credential service is still starting: strict `ctx.get`
  // answers undefined then.
  const ready = options.ready ?? { value: true }
  // The stored DSH language; `undefined` follows the system. English by default.
  let preference = 'locale' in options ? options.locale : 'en'
  const settingsListeners = []
  const listeners = []
  const commands = new Map()
  const routes = new Map()
  const calls = []
  let clock = 1_000_000
  // The adapter resolves apiKeyEnv through the credential seam, exactly like
  // the pi-ai adapter does; this is where the plugin's redirection is seen.
  // Methods live on a class prototype, as on the real credentials-local service.
  class LocalCredentials {
    async resolve(ref) { return store.has(ref) ? { value: store.get(ref) } : undefined }
    async set(ref, value) { store.set(ref, value) }
    async unset(ref) { store.delete(ref) }
  }
  const stored = new LocalCredentials()
  // `ctx.get` hands out Cordis's tracing proxy: a write through the proxy lands
  // on a transient shadow, not on the service. Reproduce that here so a plugin
  // that patches the proxy fails this suite.
  const credentials = new Proxy(stored, {
    get(target, prop) {
      if (prop === Symbol.for('cordis.original')) return target
      const value = Reflect.get(target, prop)
      return typeof value === 'function' ? value.bind(target) : value
    },
    set() { return true }
  })
  const keyRefFor = (provider) => provider === 'deepseek-official'
    ? 'DEEPSEEK_API_KEY'
    : `${provider.toUpperCase()}_API_KEY`
  const upstream = async function* (options) {
    // The adapter reads through the seam at request time, like the pi-ai adapter.
    const key = (await credentials.resolve(keyRefFor(options.provider)))?.value
    calls.push(key)
    if (limited.includes(key)) { yield { type: 'finish', reason: { kind: 'error', failure: { code: 'RATE_LIMIT', message: '429' } } }; return }
    if (!good.includes(key)) {
      if (refusal === 'billing') {
        yield { type: 'usage', usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 } }
        yield { type: 'finish', reason: { kind: 'error', failure: { code: 'INVALID_REQUEST', message: '402: {"message":"Billing: insufficient_funds","type":"invalid_request_error","code":null}' } } }
        return
      }
      yield { type: 'finish', reason: { kind: 'error', failure: { code: 'AUTH', message: '401 invalid api key' } } }
      return
    }
    yield { type: 'start' }
    yield { type: 'text-delta', text: `ok:${key}` }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
  const ctx = {
    get(name) {
      if (name === 'credentials') return ready.value ? credentials : undefined
      if (name === 'settings') return { describe: () => [...settings, { ns: 'locale', value: preference === undefined ? {} : { preference } }] }
      return undefined
    },
    on(event, handler) {
      if (event === 'llm/stream') listeners.push(handler)
      if (event === 'settings/document-updated') settingsListeners.push(handler)
      return () => {}
    },
    effect(run) { run() },
    inject(_names, run) {
      run({
        effect(register) { register() },
        commands: {
          register(command) {
            commands.set(command.name, command)
            return () => { if (commands.get(command.name) === command) commands.delete(command.name) }
          }
        },
        connection: {
          fetch: {
            register(route) {
              routes.set(route.path, route)
              return () => routes.delete(route.path)
            }
          }
        }
      })
    },
    llm: {
      stream: (options) => (listeners[0] ? listeners[0](options, () => upstream(options)) : upstream(options)),
      listConfigurableProviders: () => directory
    }
  }
  const realNow = Date.now
  Date.now = () => clock
  apply(ctx, { rateLimitCooldownMs: 1000, rejectedCooldownMs: 100000 })
  return {
    ctx, calls, commands, routes, store,
    advance: (ms) => { clock += ms },
    restore: () => { Date.now = realNow },
    run: async (provider) => {
      const chunks = []
      for await (const chunk of ctx.llm.stream({ provider })) chunks.push(chunk)
      return chunks
    },
    /** Run `/model-keys <sub> <rest>`. */
    command: (sub, rest = '') => commands.get('model-keys').handler({ rawInput: `${sub} ${rest}` }),
    setLocale: async (next) => {
      preference = next
      for (const listener of settingsListeners) listener('locale', 1)
      await Promise.resolve()
    }
  }
}

const textOf = (chunks) => chunks.filter((chunk) => chunk.type === 'text-delta').map((chunk) => chunk.text).join('')

test('providers are found from settings, including one added later', () => {
  const found = discoverProviders(SETTINGS, normalizeOptions())
  assert.deepEqual([...found.keys()], ['acme', 'newcomer'])
  assert.deepEqual(found.get('newcomer').keySlots, slotRefs('NEWCOMER_API_KEY', 4))
  assert.equal(found.get('newcomer').keySlots[1], 'NEWCOMER_API_KEY_2')
  assert.equal(found.get('newcomer').activeRef, 'NEWCOMER_ACTIVE_KEY')
  assert.equal(activeRefFor('ACME_API_KEY'), 'ACME_ACTIVE_KEY')
  assert.equal(activeRefFor('ACME_KEY'), 'ACME_KEY_ACTIVE')
  assert.equal(discoverProviders(SETTINGS, normalizeOptions({ exclude: ['acme'] })).has('acme'), false)
})

test('the official DeepSeek route is discovered from its adapter directory', () => {
  const directory = [{ provider: 'deepseek-official', displayName: 'DeepSeek', settingsNs: 'llm-deepseek', settingsPath: [] }]
  const found = discoverProviders([{ ns: 'llm-deepseek', value: {} }], normalizeOptions(), directory)
  assert.equal(found.get('deepseek-official').keyRef, 'DEEPSEEK_API_KEY')
  assert.equal(found.get('deepseek-official').activeRef, 'DEEPSEEK_ACTIVE_KEY')
  assert.equal(found.get('deepseek-official').displayName, 'DeepSeek')
})

test('next usable slot goes round once and skips resting keys', () => {
  assert.equal(nextUsableSlot(['a', 'b', 'c'], 0), 1)
  assert.equal(nextUsableSlot(['a', 'b', 'c'], 2), 0)
  assert.equal(nextUsableSlot(['a', undefined, 'c'], 0), 2)
  assert.equal(nextUsableSlot(['a', 'b', 'c'], 0, (index) => index === 1), 2)
  assert.equal(nextUsableSlot(['a', undefined], 0), -1)
  assert.equal(classifyFailure({ kind: 'error', failure: { code: 'RATE_LIMIT' } }), 'rate-limit')
})

test('a provider without spare keys is left alone', async () => {
  const store = new Map([['ACME_API_KEY', 'main']])
  const h = host({ store, good: [] })
  try {
    const chunks = await h.run('acme')
    assert.equal(chunks.at(-1).reason.kind, 'error')
    assert.deepEqual(h.calls, ['main'])
    assert.deepEqual([...store.keys()], ['ACME_API_KEY'])
  } finally { h.restore() }
})

test('a rejected key is replaced and the retry really uses the next key', async () => {
  const store = new Map([['ACME_API_KEY', 'main'], ['ACME_API_KEY_2', 'spare2'], ['ACME_API_KEY_3', 'spare3']])
  const h = host({ store, good: ['spare3'] })
  try {
    const chunks = await h.run('acme')
    assert.equal(textOf(chunks), 'ok:spare3')
    assert.deepEqual(h.calls, ['main', 'spare2', 'spare3'])
    assert.equal(store.get('ACME_API_KEY'), 'main', 'the main key field is never rewritten')
    assert.equal(store.get('ACME_API_KEY_1'), 'main', 'the main key stays recoverable in slot 1')
    assert.equal(store.get('ACME_ACTIVE_KEY'), 'spare3', 'the key in use lives in its own reference')
    // The next request starts on the working key, with no wasted attempt.
    h.calls.length = 0
    await h.run('acme')
    assert.deepEqual(h.calls, ['spare3'])
  } finally { h.restore() }
})

test('when every key fails the original failure is returned once per key', async () => {
  const store = new Map([['ACME_API_KEY', 'main'], ['ACME_API_KEY_2', 'spare2']])
  const h = host({ store, good: [] })
  try {
    const chunks = await h.run('acme')
    assert.equal(chunks.length, 1)
    assert.equal(chunks[0].reason.failure.code, 'AUTH')
    assert.deepEqual(h.calls, ['main', 'spare2'])
    assert.equal(store.get('ACME_API_KEY'), 'main')
    assert.equal(store.get('ACME_ACTIVE_KEY'), 'spare2')
  } finally { h.restore() }
})

test('a rate-limited key only rests and is used again later', async () => {
  const store = new Map([['ACME_API_KEY', 'main'], ['ACME_API_KEY_2', 'spare2']])
  const limited = ['main']
  const h = host({ store, good: ['main', 'spare2'], limited })
  try {
    assert.equal(textOf(await h.run('acme')), 'ok:spare2')
    limited.length = 0
    limited.push('spare2')
    // main is still resting: no key is free, so the failure is reported.
    assert.equal((await h.run('acme')).at(-1).reason.failure.code, 'RATE_LIMIT')
    h.advance(1500)
    assert.equal(textOf(await h.run('acme')), 'ok:main')
    assert.equal(store.get('ACME_API_KEY'), 'main')
  } finally { h.restore() }
})

test('a newly added provider gets spare keys with no plugin change', async () => {
  const store = new Map([['NEWCOMER_API_KEY', 'n1'], ['NEWCOMER_API_KEY_2', 'n2']])
  const h = host({ store, good: ['n2'] })
  try {
    assert.equal(textOf(await h.run('newcomer')), 'ok:n2')
    assert.equal(store.get('NEWCOMER_API_KEY'), 'n1')
    assert.equal(store.get('NEWCOMER_ACTIVE_KEY'), 'n2')
  } finally { h.restore() }
})

test('the official DeepSeek route gets spare keys without moving its main key', async () => {
  const settings = [{ ns: 'llm-deepseek', value: { apiKeyEnv: 'DEEPSEEK_API_KEY' } }]
  const directory = [{ provider: 'deepseek-official', displayName: 'DeepSeek', settingsNs: 'llm-deepseek', settingsPath: [] }]
  const store = new Map([['DEEPSEEK_API_KEY', 'main'], ['DEEPSEEK_API_KEY_2', 'spare']])
  const h = host({ store, good: ['spare'], settings, directory })
  try {
    assert.equal(textOf(await h.run('deepseek-official')), 'ok:spare')
    assert.deepEqual(h.calls, ['main', 'spare'])
    assert.equal(store.get('DEEPSEEK_API_KEY'), 'main', 'the official main key field is never rewritten')
    assert.equal(store.get('DEEPSEEK_API_KEY_1'), 'main')
    assert.equal(store.get('DEEPSEEK_ACTIVE_KEY'), 'spare')
  } finally { h.restore() }
})

test('the old *_ACTIVE_KEY layout keeps its active key without moving the main key', async () => {
  const store = new Map([['ACME_API_KEY', 'k1'], ['ACME_API_KEY_1', 'k1'], ['ACME_API_KEY_2', 'k2'], ['ACME_ACTIVE_KEY', 'k2']])
  const h = host({ store, good: ['k2'] })
  try {
    await h.run('acme')
    assert.deepEqual(h.calls, ['k2'])
    assert.equal(store.get('ACME_API_KEY'), 'k1')
    assert.equal(store.get('ACME_ACTIVE_KEY'), 'k2')
  } finally { h.restore() }
})

test('a state that wrote the active key into the main field is repaired', async () => {
  const store = new Map([
    ['ACME_API_KEY', 'spare'], ['ACME_API_KEY_1', 'main'], ['ACME_API_KEY_2', 'spare']
  ])
  const h = host({ store, good: ['spare'] })
  try {
    assert.equal(textOf(await h.run('acme')), 'ok:spare')
    assert.deepEqual(h.calls, ['spare'])
    assert.equal(store.get('ACME_API_KEY'), 'main', 'the typed main key is restored')
    assert.equal(store.get('ACME_API_KEY_1'), 'main')
    assert.equal(store.get('ACME_ACTIVE_KEY'), 'spare', 'the key already in use keeps working')
  } finally { h.restore() }
})

test('a new main key typed while a spare is active becomes the key in use', async () => {
  const store = new Map([
    ['ACME_API_KEY', 'new-main'], ['ACME_API_KEY_1', 'old-main'],
    ['ACME_API_KEY_2', 'spare'], ['ACME_ACTIVE_KEY', 'spare']
  ])
  const h = host({ store, good: ['new-main'] })
  try {
    assert.equal(textOf(await h.run('acme')), 'ok:new-main')
    assert.deepEqual(h.calls, ['new-main'])
    assert.equal(store.get('ACME_API_KEY'), 'new-main')
    assert.equal(store.get('ACME_API_KEY_1'), 'new-main')
    assert.equal(store.get('ACME_ACTIVE_KEY'), 'new-main')
  } finally { h.restore() }
})

test('status of one provider reports only that provider, and describe hides values', async () => {
  const store = new Map([
    ['ACME_API_KEY', 'a2'], ['ACME_API_KEY_1', 'a1'], ['ACME_API_KEY_2', 'a2'],
    ['NEWCOMER_API_KEY', 'n1'], ['NEWCOMER_API_KEY_2', 'n2']
  ])
  const h = host({ store })
  try {
    const one = await h.command('status', 'newcomer')
    assert.equal(one.text.split('\n').length, 1)
    assert.match(one.text, /^Newcomer \(newcomer\) → 1:active 2:ready/)
    const described = JSON.parse((await h.command('describe', 'acme')).text)
    assert.equal(described.keyRef, 'ACME_API_KEY')
    assert.equal(described.activeRef, 'ACME_ACTIVE_KEY')
    assert.equal(described.slots.find((slot) => slot.active).slot, 2)
    assert.equal(JSON.stringify(described).includes('a2'), false)
    assert.equal((await h.command('next', 'nope')).kind, 'error')
    await h.command('sync', 'acme')
    assert.equal(store.get('ACME_API_KEY'), 'a1', 'sync does not move the main key')
    assert.equal(store.get('ACME_ACTIVE_KEY'), 'a1')
  } finally { h.restore() }
})

async function withSystemLocale(id, run) {
  const original = Intl.DateTimeFormat
  const lcAll = process.env.LC_ALL
  const lang = process.env.LANG
  const value = `${id.replace('-', '_')}.UTF-8`
  Intl.DateTimeFormat = function () { return { resolvedOptions: () => ({ locale: id }) } }
  process.env.LC_ALL = value
  process.env.LANG = value
  try {
    return await run()
  } finally {
    Intl.DateTimeFormat = original
    if (lcAll === undefined) delete process.env.LC_ALL
    else process.env.LC_ALL = lcAll
    if (lang === undefined) delete process.env.LANG
    else process.env.LANG = lang
  }
}

const LOCALE_STORE = () => new Map([['ACME_API_KEY', 'a1'], ['ACME_API_KEY_1', 'a1'], ['ACME_API_KEY_2', 'a2']])

test('command descriptions and results follow a Korean DSH language', async () => {
  const h = host({ store: LOCALE_STORE(), locale: 'ko' })
  try {
    assert.equal(h.commands.get('model-keys').description, '모델 예비 키: 상태·다음 키·처음 키·기록·저장·키 칸 보기')
    assert.equal(h.commands.get('model-keys').input.hint, '<status|next|sync|log|set|describe> [공급자]')
    const unknown = await h.command('없는')
    assert.equal(unknown.kind, 'error')
    assert.match(unknown.text, /^알 수 없는 하위 명령 "없는"예요/)
    assert.match(unknown.text, /\nnext <공급자> — 공급자를 설정된 다음 키로 바꿔요/)
    assert.match((await h.command('status', 'acme')).text, /^Acme \(acme\) → 1:사용 중 2:대기/)
    assert.equal((await h.command('next', 'nope')).text, '알 수 없는 공급자 "nope"예요. 다음 가운데 하나를 쓰세요: acme, newcomer.')
    assert.equal((await h.command('set', '')).text, 'REF=값 줄을 하나 이상 보내 주세요.')
    const saved = await h.command('set', 'ACME_API_KEY_3=secret-value')
    assert.equal(saved.text, '키 칸 1개를 저장했어요: ACME_API_KEY_3.')
    assert.equal(saved.text.includes('secret-value'), false)
  } finally { h.restore() }
})

test('command descriptions and results follow an English DSH language', async () => {
  const h = host({ store: LOCALE_STORE(), locale: 'en' })
  try {
    assert.equal(h.commands.get('model-keys').description, 'Model spare keys: status, next, sync, log, set, describe')
    assert.equal(h.commands.get('model-keys').input.hint, '<status|next|sync|log|set|describe> [provider]')
    assert.equal((await h.command('set', 'oops')).text, 'A line is not REF=value. Nothing was written.')
    assert.equal((await h.command('set', 'ACME_API_KEY_9=x')).text, 'Unknown key slot "ACME_API_KEY_9". Nothing was written.')
    for (const command of h.commands.values()) assert.doesNotMatch(command.description, /[가-힣]/u)
  } finally { h.restore() }
})

test('an unset DSH language follows the system language', async () => {
  for (const [system, description] of [['ko-KR', '모델 예비 키: 상태·다음 키·처음 키·기록·저장·키 칸 보기'], ['en-US', 'Model spare keys: status, next, sync, log, set, describe']]) {
    await withSystemLocale(system, async () => {
      const h = host({ store: LOCALE_STORE(), locale: undefined })
      try {
        assert.equal(h.commands.get('model-keys').description, description, system)
      } finally { h.restore() }
    })
  }
})

test('a language change registers the one command again; describe stays JSON', async () => {
  const h = host({ store: LOCALE_STORE(), locale: 'en' })
  try {
    assert.deepEqual([...h.commands.keys()], ['model-keys'])
    await h.setLocale('ko')
    assert.deepEqual([...h.commands.keys()], ['model-keys'])
    assert.equal(h.commands.get('model-keys').description, '모델 예비 키: 상태·다음 키·처음 키·기록·저장·키 칸 보기')
    assert.match((await h.command('status', 'acme')).text, /1:사용 중/)
    assert.equal(JSON.parse((await h.command('describe', 'acme')).text).keyRef, 'ACME_API_KEY')
    await h.setLocale('en')
    assert.match((await h.command('status', 'acme')).text, /1:active/)
  } finally { h.restore() }
})

test('River\'s 402 insufficient_funds moves to the spare key and the retry really uses it', async () => {
  const settings = [{ ns: 'llm-pi-ai', value: { providers: { river: { displayName: 'River AI', apiKeyEnv: 'RIVER_API_KEY' } } } }]
  const store = new Map([['RIVER_API_KEY', 'drained'], ['RIVER_API_KEY_1', 'drained'], ['RIVER_API_KEY_2', 'funded'], ['RIVER_ACTIVE_KEY', 'drained']])
  const h = host({ store, good: ['funded'], settings, refusal: 'billing' })
  try {
    assert.equal(textOf(await h.run('river')), 'ok:funded')
    assert.deepEqual(h.calls, ['drained', 'funded'])
    assert.equal(store.get('RIVER_API_KEY'), 'drained', 'the main key field is never rewritten')
    assert.equal(store.get('RIVER_ACTIVE_KEY'), 'funded')
    const log = (await h.command('log', 'river')).text
    assert.match(log, /redirection: installed/)
    assert.match(log, /river key-failed — slot 1 \(quota\)/)
    assert.match(log, /river switched — slot 1 → slot 2/)
    assert.equal(log.includes('funded') || log.includes('drained'), false, 'the log never shows key values')
  } finally { h.restore() }
})

test('a billing failure is a key problem whatever the adapter files it under', () => {
  const billing = (failure) => classifyFailure({ kind: 'error', failure })
  assert.equal(billing({ code: 'INVALID_REQUEST', message: '402: {"message":"Billing: insufficient_funds"}' }), 'quota')
  assert.equal(billing({ code: 'INVALID_REQUEST', message: 'Billing: insufficient_funds' }), 'quota')
  assert.equal(billing({ code: 'INVALID_REQUEST', message: 'oops', status: 402 }), 'quota')
  assert.equal(billing({ code: 'ACCOUNT_QUOTA', message: '' }), 'quota')
  assert.equal(billing({ code: 'INVALID_REQUEST', message: 'You are out of credits' }), 'quota')
  assert.equal(billing({ code: 'INVALID_REQUEST', message: 'context length exceeded' }), undefined)
})

test('a credential service that starts after the plugin still gets the redirection', async () => {
  const ready = { value: false }
  const store = new Map([['ACME_API_KEY', 'main'], ['ACME_API_KEY_2', 'spare']])
  const h = host({ store, good: ['spare'], ready })
  try {
    assert.match((await h.command('log', '')).text, /NOT installed/)
    ready.value = true
    assert.equal(textOf(await h.run('acme')), 'ok:spare')
    assert.deepEqual(h.calls, ['main', 'spare'])
    assert.match((await h.command('log', '')).text, /redirection: installed/)
  } finally { h.restore() }
})

test('without a credential service the failure says why no spare key took over', async () => {
  const ready = { value: false }
  const store = new Map([['ACME_API_KEY', 'main'], ['ACME_API_KEY_2', 'spare']])
  const h = host({ store, good: ['spare'], ready })
  try {
    // The adapter in this fake still reads the store; the plugin cannot, so it
    // sees no spare key and passes the request through untouched.
    const chunks = await h.run('acme')
    assert.equal(chunks.at(-1).reason.failure.code, 'AUTH')
    assert.deepEqual(h.calls, ['main'])
    assert.match((await h.command('log', 'acme')).text, /acme no-spare-key/)
  } finally { h.restore() }
})

test('when every key fails the failure names the spare keys and keeps its code', async () => {
  const store = new Map([['ACME_API_KEY', 'main'], ['ACME_API_KEY_2', 'spare2']])
  const h = host({ store, good: [] })
  try {
    const chunks = await h.run('acme')
    const failure = chunks.at(-1).reason.failure
    assert.equal(failure.code, 'AUTH')
    assert.match(failure.message, /^401 invalid api key\n\n\[Model spare keys\] Acme: no spare key could take over \(2 key\(s\) configured/)
    assert.equal(failure.message.split('[Model spare keys]').length, 2, 'the note is added once')
    assert.match((await h.command('log', 'acme')).text, /acme no-other-key — 2 key\(s\) configured, none free/)
  } finally { h.restore() }
})

test('a store that breaks is recorded and the original failure is kept', async () => {
  const readOnly = async () => { throw Object.assign(new Error('disk is read-only'), { code: 'EROFS' }) }
  // Slot 1 and the active key already match: only the failover itself writes.
  const settled = new Map([['ACME_API_KEY', 'main'], ['ACME_API_KEY_1', 'main'], ['ACME_API_KEY_2', 'spare'], ['ACME_ACTIVE_KEY', 'main']])
  const h = host({ store: settled, good: ['spare'] })
  try {
    h.ctx.get('credentials')[Symbol.for('cordis.original')].set = readOnly
    const chunks = await h.run('acme')
    assert.equal(chunks.at(-1).reason.failure.code, 'AUTH')
    assert.match(chunks.at(-1).reason.failure.message, /switching to a spare key failed/)
    assert.match((await h.command('log', 'acme')).text, /acme failover-error — EROFS: disk is read-only/)
  } finally { h.restore() }
  // A fresh layout must write slot 1 first; that failure is recorded too.
  const fresh = host({ store: new Map([['ACME_API_KEY', 'main'], ['ACME_API_KEY_2', 'spare']]), good: ['spare'] })
  try {
    fresh.ctx.get('credentials')[Symbol.for('cordis.original')].set = readOnly
    assert.equal((await fresh.run('acme')).at(-1).reason.failure.code, 'AUTH')
    assert.match((await fresh.command('log', 'acme')).text, /acme sync-error — EROFS: disk is read-only/)
  } finally { fresh.restore() }
})

test('a route with no named key is passed through and recorded once', async () => {
  const store = new Map()
  const h = host({ store, good: [] })
  try {
    await h.run('account')
    await h.run('account')
    const log = (await h.command('log', 'account')).text
    assert.equal(log.split('account not-managed').length, 2)
  } finally { h.restore() }
})

test('a Korean DSH language writes the failure note in Korean', async () => {
  const store = new Map([['ACME_API_KEY', 'main'], ['ACME_API_KEY_2', 'spare2']])
  const h = host({ store, good: [], locale: 'ko' })
  try {
    const failure = (await h.run('acme')).at(-1).reason.failure
    assert.match(failure.message, /\[모델 예비 키\] Acme: 넘어갈 예비 키가 없어요\(설정된 키 2개/)
    assert.match(failure.message, /\/model-keys log로 이유를 볼 수 있어요/)
  } finally { h.restore() }
})

test('duplicate keys across multiple slots do not trigger infinite failover recursion', async () => {
  const store = new Map([['ACME_API_KEY', 'bad'], ['ACME_API_KEY_2', 'bad'], ['ACME_API_KEY_3', 'good-3']])
  const h = host({ store, good: ['good-3'] })
  try {
    const chunks = await h.run('acme')
    assert.equal(chunks.find((c) => c.type === 'text-delta')?.text, 'ok:good-3')
    assert.equal(h.calls.filter((k) => k === 'bad').length, 1, 'duplicate bad key is tried only once')
  } finally { h.restore() }
})

test('all duplicate bad keys fail cleanly without infinite loop', async () => {
  const store = new Map([['ACME_API_KEY', 'bad'], ['ACME_API_KEY_2', 'bad']])
  const h = host({ store, good: [] })
  try {
    const chunks = await h.run('acme')
    assert.equal(chunks.at(-1).reason.failure.code, 'AUTH')
    assert.equal(h.calls.length, 1)
  } finally { h.restore() }
})

test('Korean sub-command words, an empty line and the providers route', async () => {
  const store = new Map([['ACME_API_KEY', 'a1'], ['ACME_API_KEY_1', 'a1'], ['ACME_API_KEY_2', 'a2']])
  const h = host({ store, locale: 'ko' })
  try {
    assert.match((await h.commands.get('model-keys').handler({ rawInput: '' })).text, /^Acme \(acme\) → /m)
    assert.match((await h.command('다음', 'acme')).text, /^Acme \(acme\) → 1:대기 2:사용 중/)
    assert.match((await h.command('처음', 'acme')).text, /^Acme \(acme\) → 1:사용 중/)
    assert.match((await h.command('기록')).text, /^예비 키 바꿔 끼우기/)
    const route = h.routes.get('/api/dsh-model-key-failover/providers')
    const body = await (await route.fetch()).json()
    assert.deepEqual(body.providers.find((provider) => provider.route === 'acme'), { route: 'acme', name: 'Acme' })
    assert.equal(JSON.stringify(body).includes('a1'), false, 'the route never carries key values')
  } finally { h.restore() }
})
