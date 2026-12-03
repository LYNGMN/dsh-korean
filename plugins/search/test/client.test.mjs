import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

/**
 * Load client.js the way the Web client does and return its module object.
 * `fetch` answers the Host routes from `host` (path → body or function of the request body).
 */
async function loadClient({ host = {} } = {}) {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  let loaded
  const requests = []
  const fetch = async (url, init = {}) => {
    const path = String(url).split('?')[0]
    const body = init.body === undefined ? undefined : JSON.parse(init.body)
    requests.push({ url: String(url), body })
    const answer = host[path]
    if (answer === undefined) return { ok: false, status: 404, json: async () => ({ error: 'not-found' }) }
    const value = typeof answer === 'function' ? answer(body, String(url)) : answer
    return { ok: true, status: 200, json: async () => value }
  }
  const document = { createElement: () => ({ dataset: {}, remove() {} }), head: { appendChild() {} } }
  const window = { __ModuleLoader__: { load: (m) => { loaded = m } } }
  vm.runInNewContext(source, { window, document, fetch })
  const React = { createElement: () => null, useState: (v) => [typeof v === 'function' ? v() : v, () => {}], useEffect: () => {} }
  return { id: loaded.id, module: loaded.factory((name) => ({ react: React })[name]), requests }
}

/** Values from the vm realm, compared as plain JSON. */
const plain = (value) => JSON.parse(JSON.stringify(value))

const DEFAULT = ['exa', 'brave', 'you', 'parallel', 'keenable', 'tavily', 'tinyfish', 'jina', 'firecrawl', 'naver', 'kakao', 'bing']
const SESSION = { sessionId: 's1' }
const signal = new AbortController().signal

function fakeCtx({ configured = {}, withWeb = false, autoOrder } = {}) {
  const calls = { slots: [], webInjects: [], sources: [], userText: [], prompts: [] }
  let dict
  const ctx = {
    effect: (fn) => fn(),
    on: () => () => {},
    locale: { register: (_ns, d) => { dict = d.ko }, bind: () => (key, params) => String(dict[key] ?? key).replace(/\{(\w+)\}/g, (whole, k) => (params?.[k] === undefined ? whole : String(params[k]))) },
    slots: { inject: (_n, fn) => fn(), register: (options, component) => calls.slots.push({ ...options, component }) },
    inputTriggers: { registerSource: (source) => { calls.sources.push(source); return () => {} } },
    uiConversation: { userText: { register: (rule) => { calls.userText.push(rule); return () => {} } } },
    sessions: {
      binding: (id) => (id === 's1' ? { session: { prompt: async (content, mode) => { calls.prompts.push({ content, mode }); return { ok: true, value: { accepted: true } } } } } : undefined)
    },
    remote: {
      credentials: {
        describe: async (refs) => ({ ok: true, value: Object.fromEntries(refs.map((r) => [r, { configured: configured[r] === true, writable: true }])) })
      },
      settings: {
        describe: async () => ({
          ok: true,
          value: {
            writable: true,
            namespaces: [
              { ns: 'web', value: { searchProvider: 'exa-brave-auto' }, revision: 3 },
              ...(autoOrder === undefined ? [] : [{ ns: 'search', value: { providers: DEFAULT, autoOrder }, revision: 7 }])
            ]
          }
        })
      }
    },
    inject: (deps, fn) => {
      assert.equal(JSON.stringify(deps), '["configForms","remote.web"]')
      calls.webInjects.push(fn)
      if (withWeb) fn(withWeb)
    }
  }
  return { ctx, calls }
}

/** The engine rows `/search:` (Tab on the search row) lists. */
async function engineRows(calls, query = 'search:') {
  return plain(await calls.sources[0].candidates(SESSION, { query, position: 'leading', drilled: true, signal }))
}

test('the client registers the key card, the Search group, the sent chip and the search button', async () => {
  const { id, module } = await loadClient()
  assert.equal(id, '@dsh-korean/search')
  assert.deepEqual(plain(module.inject), ['slots', 'locale', 'remote', 'remote.credentials', 'remote.settings', 'sessions', 'inputTriggers', 'uiConversation'])
  const { ctx, calls } = fakeCtx()
  module.apply(ctx)
  assert.equal(calls.slots[0].name, 'plugins.bundle.config')
  assert.equal(calls.slots[0].key, '@dsh-korean/search')
  assert.deepEqual(calls.slots.slice(1).map((slot) => slot.name), ['conversation.user.text.node', 'conversation.input.right'])
  assert.equal(calls.slots[1].key, 'dsh-search')
  assert.equal(calls.slots[2].id, 'dsh-search')
  // Right after the command-keys goal (2) and plan (4) entries, just before the model picker.
  assert.equal(calls.slots[2].order, 10)
  assert.equal(calls.sources.length, 1)
  assert.equal(calls.sources[0].trigger, '/')
  assert.equal(calls.sources[0].name, '검색')
  assert.equal(calls.userText[0].id, 'dsh-search')
})

test('Tab on the search row lists the engines: auto first, then the engines in the order set on the plugin page', async () => {
  const { module } = await loadClient()
  const { ctx, calls } = fakeCtx({ configured: { YDC_API_KEY: true }, autoOrder: ['bing', 'kakao', 'you', 'kakao', 'google'] })
  module.apply(ctx)
  const rows = await engineRows(calls)
  // Saved before Exa and Brave existed (no autoKnown), so they join at their default place.
  assert.deepEqual(rows.map((row) => row.name.replace('search:', '')), ['auto', 'ko', 'ko-group', 'ko-seq', 'bing', 'kakao', 'exa', 'brave', 'you', 'parallel', 'keenable', 'tavily', 'tinyfish', 'jina', 'firecrawl', 'naver'])
  assert.deepEqual([...new Set(rows.map((row) => row.section))], ['자동', '자동에 쓰는 순서', '자동에서 뺀 엔진'])
  // No Naver or Kakao key is set here, so each Korean mode says so.
  assert.deepEqual(rows.slice(1, 4).map((row) => row.description), Array(3).fill('🇰🇷 네이버나 카카오 키가 필요해요'))
  assert.deepEqual(rows.slice(1, 4).map((row) => row.label), ['한국(네이버+카카오)', '한국 엔진별', '한국 차례로'])
  // Flag, country and a short quota; the owner note stays on the plugin page.
  const detail = Object.fromEntries(rows.map((row) => [row.name.replace('search:', ''), row.description]))
  assert.equal(detail.naver, '🇰🇷 한국 · 키 필요 · 하루 2.5만 회')
  assert.equal(detail.you, '🇺🇸 미국 · 키 설정됨 · 60일 약 2만 회')
  assert.equal(detail.tavily, '🇮🇱 이스라엘 · 키 없이 소량 · 키 넣으면 월 1천 회')
  assert.equal(detail.keenable, '🇺🇸 미국 · 키 없이 시간당 1천 회 · 키 넣으면 월 10만 회')
  assert.equal(detail.jina, '🇩🇪 독일 · 키 필요 · 가입 때 약 1천 회')
  assert.equal(detail.bing, '🇺🇸 미국 · 키 없음 · 정해진 한도 없음')
  // Typing after the colon narrows the engines, by id or by name.
  assert.deepEqual((await engineRows(calls, 'search:nav')).map((row) => row.name), ['search:naver'])
  assert.deepEqual((await engineRows(calls, 'search:한국')).map((row) => row.name), ['search:ko', 'search:ko-group', 'search:ko-seq'])
})

test('the search button menu groups the engines as the engine rows do and ends with turning search off', async () => {
  const { module } = await loadClient()
  const { menuSections, rowIdOf } = module.apply.testing
  const t = (key) => key
  const list = [
    { id: 'auto', label: '자동', detail: 'a', group: { label: '자동' } },
    { id: 'ko', label: '한국', detail: 'k', group: { label: '자동' } },
    { id: 'naver', label: 'Naver', detail: 'n', group: { label: '엔진' } },
    { id: 'bing', label: 'Bing', detail: 'b', group: { label: '엔진' } }
  ]
  // Built inside the client's realm: compare plain copies.
  const sections = JSON.parse(JSON.stringify(menuSections(list, t)))
  assert.deepEqual(sections.map((section) => section.label), ['자동', '엔진', ''])
  assert.deepEqual(sections.map((section) => section.items.map((item) => item.id)), [['auto', 'ko'], ['naver', 'bing'], ['off']])
  assert.equal(sections.at(-1).items[0].label, 'toggle.offItem')
  // The Host names the Korean modes korea…; the menu rows are ko….
  assert.deepEqual(['korea', 'korea-group', 'korea-seq', 'naver', 'auto', 'off'].map(rowIdOf), ['ko', 'ko-group', 'ko-seq', 'naver', 'auto', 'off'])
})

test('the search icon turns a chat back on to the engine it had before search was turned off', async () => {
  const { module } = await loadClient()
  const store = module.apply.testing.createMenuStore()
  assert.equal(store.modeBeforeOff('s1'), 'auto')
  store.setState('s1', { mode: 'korea', title: 'Korea (Naver + Kakao)', pinnable: true })
  store.setState('s1', { mode: 'off', title: null, pinnable: true })
  assert.equal(store.modeBeforeOff('s1'), 'korea')
  // Off again from off keeps what it was before; another chat is on its own.
  store.setState('s1', { mode: 'off', title: null, pinnable: true })
  assert.equal(store.modeBeforeOff('s1'), 'korea')
  assert.equal(store.modeBeforeOff('s2'), 'auto')
  // A Host restart puts every chat back on auto.
  store.reset()
  assert.equal(store.modeBeforeOff('s1'), 'auto')
})

test('without the order setting the engine rows list every engine in the default order, Korean engines not first', async () => {
  const { module } = await loadClient()
  const { ctx, calls } = fakeCtx()
  module.apply(ctx)
  const rows = await engineRows(calls)
  assert.deepEqual(rows.map((row) => row.name.replace('search:', '')), ['auto', 'ko', 'ko-group', 'ko-seq', ...DEFAULT])
  assert.deepEqual([...new Set(rows.slice(4).map((row) => row.section))], ['엔진'])
})

test('engine rows still show both quotas when the key state or the settings cannot be read', async () => {
  const { module } = await loadClient()
  const { ctx, calls } = fakeCtx()
  ctx.remote.credentials.describe = async () => { throw new Error('offline') }
  ctx.remote.settings.describe = async () => { throw new Error('offline') }
  module.apply(ctx)
  const rows = await engineRows(calls)
  assert.equal(rows.find((row) => row.name === 'search:kakao').description, '🇰🇷 한국 · 키 필요 · 하루 3만 회')
  assert.equal(rows.find((row) => row.name === 'search:firecrawl').description, '🇺🇸 미국 · 키 없이 소량 · 키 넣으면 월 500회')
})

const MENU = { 'api/dsh-search/menu': { on: true, commands: ['search', 'exa'] } }

test('the Search group lists the lines the Host has, found by name, Korean title or a syllable being typed', async () => {
  const { module } = await loadClient({ host: MENU })
  const { ctx, calls } = fakeCtx()
  module.apply(ctx)
  const [source] = calls.sources
  const rows = async (query, position = 'leading') => plain(await source.candidates(SESSION, { query, position, drilled: false, signal }))
  // Brave is not registered on this Host (no key), so it is not offered.
  assert.deepEqual((await rows('')).map((row) => row.name), ['search', 'exa'])
  assert.equal((await rows(''))[0].label, '검색')
  assert.equal((await rows(''))[0].drill, true)
  assert.deepEqual((await rows('sea')).map((row) => row.name), ['search'])
  assert.deepEqual((await rows('검ㅅ')).map((row) => row.name), ['search', 'exa'])
  assert.deepEqual((await rows('search')).map((row) => row.name), ['search'])
  assert.deepEqual((await rows('ex')).map((row) => row.name), ['exa'])
  assert.deepEqual(await rows('', 'inline'), [])
})

test('the search, Exa and Brave lines lead with one magnifier icon; the engine list stays plain', async () => {
  const { module } = await loadClient({ host: { 'api/dsh-search/menu': { on: true, commands: ['search', 'exa', 'brave'] } } })
  const { ctx, calls } = fakeCtx()
  module.apply(ctx)
  const [source] = calls.sources
  const rows = await source.candidates(SESSION, { query: '', position: 'leading', drilled: false, signal })
  assert.deepEqual(rows.map((row) => row.name), ['search', 'exa', 'brave'])
  assert.equal(typeof rows[0].icon, 'function')
  assert.ok(rows.every((row) => row.icon === rows[0].icon))
  const engines = await source.candidates(SESSION, { query: 'search:', position: 'leading', drilled: true, signal })
  assert.ok(engines.length > 0)
  assert.ok(engines.every((row) => row.icon === undefined))
})

test('picking the search row opens the engines; an engine pick, Space and Enter turn a search line into a command chip', async () => {
  const { module } = await loadClient({ host: MENU })
  const { ctx, calls } = fakeCtx()
  module.apply(ctx)
  const [source] = calls.sources
  await source.candidates(SESSION, { query: '', position: 'leading', drilled: false, signal })
  assert.deepEqual(plain(source.onPick({ candidate: { name: 'search' }, action: 'drill', session: SESSION })), { text: '/search:', continue: true })
  // A plain pick of the search row also opens the engines, like the old bare /search picker.
  assert.deepEqual(plain(source.onPick({ candidate: { name: 'search' }, action: 'pick', session: SESSION })), { text: '/search:', continue: true })
  assert.equal(source.matchSpace(SESSION, '/search').claim.token, '/search ')
  assert.equal(source.onPick({ candidate: { name: 'search:naver' }, action: 'pick', session: SESSION }).claim.token, '/search:naver ')
  assert.equal(source.onPick({ candidate: { name: 'exa' }, action: 'pick', session: SESSION }).claim.token, '/exa ')
  assert.equal(source.matchSpace(SESSION, '/search:ko').claim.token, '/search:ko ')
  // Brave is not on this Host; other commands and an engine on /exa are not this group's.
  assert.equal(source.matchSpace(SESSION, '/brave'), undefined)
  assert.equal(source.matchSpace(SESSION, '/exa:naver'), undefined)
  assert.equal(source.matchSpace(SESSION, '/goal'), undefined)
  assert.equal((await source.matchEnter(SESSION, '/search naver 서울 날씨', signal, { attachments: 0 })).claim.name, 'search')
  assert.equal(await source.matchEnter(SESSION, '서울 /search 날씨', signal, { attachments: 0 }), undefined)
  await assert.rejects(source.matchEnter(SESSION, '/exa 서울', signal, { attachments: 1 }), /첨부/)
  assert.equal((await source.matchClaim(SESSION, '/exa', signal)).token, '/exa ')
})

test('sending a search line asks the Host for the message and sends it into the chat', async () => {
  const prepared = '<dsh-search command="search" engine="naver" title="Naver" count="30">(안내)</dsh-search>\n서울 날씨'
  const { module, requests } = await loadClient({ host: { ...MENU, 'api/dsh-search/prepare': { ok: true, prompt: prepared, notice: 'Naver로 30개까지 검색해요.' } } })
  const { ctx, calls } = fakeCtx()
  module.apply(ctx)
  const claim = calls.sources[0].onPick({ candidate: { name: 'search:naver' }, action: 'pick', session: SESSION }).claim
  assert.deepEqual(plain(await claim.submit('30 서울 날씨', {}, [])), { kind: 'success' })
  assert.deepEqual(requests.at(-1).body, { sessionId: 's1', command: 'search', args: 'naver 30 서울 날씨' })
  assert.deepEqual(plain(calls.prompts), [{ content: [{ type: 'text', text: prepared }], mode: 'queue' }])
  // Attachments stay in the composer: nothing is sent.
  assert.equal((await claim.submit('서울', {}, [{ type: 'file', receiptId: 'r' }])).kind, 'error')
  assert.equal(calls.prompts.length, 1)
})

test('a line the Host refuses (search off, no question) stays in the composer with the reason', async () => {
  const { module } = await loadClient({ host: { ...MENU, 'api/dsh-search/prepare': (body) => (body.command === 'exa' ? { ok: false, off: true, text: '이 대화는 검색이 꺼져 있어요.' } : { ok: false, text: '사용법: /search …' }) } })
  const { ctx, calls } = fakeCtx()
  module.apply(ctx)
  const [source] = calls.sources
  await source.candidates(SESSION, { query: '', position: 'leading', drilled: false, signal })
  assert.deepEqual(plain(await source.matchSpace(SESSION, '/exa').claim.submit('서울', {}, [])), { kind: 'error', text: '이 대화는 검색이 꺼져 있어요.' })
  assert.deepEqual(plain(await source.matchSpace(SESSION, '/search').claim.submit('', {}, [])), { kind: 'error', text: '사용법: /search …' })
  assert.equal(calls.prompts.length, 0)
})

test('a sent search instruction folds into one chip: Search · engine · count', async () => {
  const { module } = await loadClient()
  const { userTextRule, chipText, chipSource } = module.apply.testing
  const text = '앞 <dsh-search command="search" engine="naver" title="Naver &amp; co" count="30">(이번 요청 검색 안내: …)</dsh-search>\n서울 날씨'
  const found = plain(userTextRule.match(text, 0))
  assert.equal(found.start, '앞 '.length)
  assert.equal(text.slice(found.end), '서울 날씨')
  assert.deepEqual(found.data, { command: 'search', engine: 'naver', title: 'Naver & co', count: '30' })
  const { ctx } = fakeCtx()
  module.apply(ctx)
  const t = (key, params) => ({ 'chip.label': `검색 · ${params?.title}`, 'chip.count': `${params?.n}개`, 'chip.max': '최대' })[key]
  assert.equal(chipText(found.data, t), '검색 · Naver & co · 30개')
  assert.equal(chipText({ command: 'exa', engine: 'exa', title: 'Exa', count: 'max' }, t), '검색 · Exa · 최대')
  assert.equal(chipSource(found.data), '/search naver 30')
  assert.equal(chipSource({ command: 'exa', engine: 'exa', title: 'Exa' }), '/exa')
  assert.equal(userTextRule.match('그냥 글', 0), undefined)
})

test('the card shows the same result limits the server uses', async () => {
  const { RESULT_LIMITS } = await import('../search-core.js')
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  for (const [id, limit] of Object.entries(RESULT_LIMITS)) {
    const line = source.split('\n').find((l) => l.includes(`{ id: '${id}',`))
    const shown = line.match(/results: (\{[^}]*\})/)[1].replace(/(\w+):/g, '"$1":')
    assert.deepEqual(JSON.parse(shown), { ...limit }, id)
  }
})

test('every engine has both quotas, a pricing link and, except Bing, a key link in Korean and English', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  for (const id of DEFAULT) {
    assert.match(source, new RegExp(`'free\\.${id}': '`), `free.${id}`)
    if (id === 'bing') continue
    assert.match(source, new RegExp(`'keyed\\.${id}': '[^']+'[\\s\\S]*'keyed\\.${id}': '`), `keyed.${id} in both dictionaries`)
    assert.match(source, new RegExp(`id: '${id}'[^\\n]*keyLink: 'https://[^']+', priceLink: 'https://`), `links for ${id}`)
  }
})

test('the card lists engines one kind per line, the command examples and the web search setting, in both dictionaries', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /engineList: '/)
  for (const key of ['engineKeyless', 'engineKeyed', 'engineCombined', 'commandsTitle', 'commandsHint', 'webTitle', 'webHint', 'webDefault', 'webSaved', 'webFailed']) {
    assert.equal(source.match(new RegExp(`\\b${key}: '`, 'g'))?.length, 2, key)
  }
  for (const key of ['example.ko', 'example.koGroup', 'example.koSeq', 'example.count', 'example.max', 'pick.koreaGroup', 'pick.koreaSeq']) {
    assert.equal(source.match(new RegExp(`'${key.replace('.', '\\.')}': '`, 'g'))?.length, 2, key)
  }
})

test('the web search setting joins the card only when the Host shares the web settings form', async () => {
  const { module } = await loadClient()
  const plain = fakeCtx()
  module.apply(plain.ctx)
  const web = plain.calls.slots[0].inject().web
  assert.equal(web.get(), null)

  // The Host serves configForms and remote.web: the bridge hands the same form DSH's page uses.
  const writes = []
  const form = {
    getSnapshot: () => ({ status: 'ready', value: { searchProvider: 'auto' }, base: { searchProvider: 'auto' }, writable: true }),
    subscribe: () => () => {},
    set: async (field, value) => { writes.push(['set', field, value]); return true },
    unset: async (field) => { writes.push(['unset', field]); return true }
  }
  const disposers = []
  const scope = {
    effect: (fn) => { disposers.push(fn()) },
    configForms: { get: (ns) => { assert.equal(ns, 'web'); return form } },
    remote: { web: { listProviders: async () => ({ ok: true, value: { search: [{ id: 'auto', title: 'Auto search' }, { id: 'korea', title: 'Korea (Naver + Kakao)' }], fetch: [] } }) } }
  }
  const { ctx, calls } = fakeCtx({ withWeb: scope })
  module.apply(ctx)
  const bridge = calls.slots[0].inject().web
  assert.equal(bridge.get().form, form)
  assert.deepEqual((await bridge.get().listProviders()).value.search.map((p) => p.id), ['auto', 'korea'])
  assert.equal(typeof bridge.get().pageText, 'function')
  // Leaving the Host's scope drops the section again.
  let heard = 0
  bridge.subscribe(() => { heard += 1 })
  disposers.forEach((dispose) => dispose())
  assert.equal(bridge.get(), null)
  assert.equal(heard, 1)
})

test('command examples are whole commands in a fixed-width face, without an ellipsis', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  const examples = [...source.matchAll(/\['example\.\w+', '([^']+)'\]/g)].map((m) => m[1])
  assert.deepEqual(examples.map((e) => e.split(' ').slice(0, 2).join(' ')), ['/search ko', '/search ko-group', '/search ko-seq', '/search naver', '/search exa'])
  for (const example of examples) assert.match(example, /서울 날씨$/)
  assert.doesNotMatch(source, /\/search [^'\n]*…/)
  assert.match(source, /fontFamily: 'ui-monospace/)
})

test('the search on/off button keeps the hook the command-keys search key (⌘⇧S) presses', async () => {
  const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
  assert.match(source, /'data-action': 'search-toggle'/)
})
