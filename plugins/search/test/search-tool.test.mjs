import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../index.js'
import { COMMAND_TEXT, SEARCH_MARK, commandInstruction, createCountGrants, createSingleEngineTool, formatToolOutput, parseCommandInput, parseCount, parseSingleInput, parseToolArgs, shortEngineName } from '../search-tool.js'

const ENGINES = ['auto', 'you', 'naver', 'kakao', 'bing']

test('parseToolArgs checks the query, the engine and max_results', () => {
  assert.deepEqual(parseToolArgs({ query: ' q ' }, ENGINES), { engine: 'auto', request: { query: 'q' } })
  // max_results is accepted but ignored: the plugin page sets the count per engine.
  assert.deepEqual(parseToolArgs({ query: 'q', engine: 'Naver', max_results: 50 }, ENGINES), { engine: 'naver', request: { query: 'q' } })
  assert.throws(() => parseToolArgs({ query: '', engine: 'google', extra: 1 }, ENGINES), (error) =>
    /"extra" is not a known argument/.test(error.message) && /"query" must be/.test(error.message) && /"engine" must be one of auto, you/.test(error.message))
  assert.throws(() => parseToolArgs(null, ENGINES), /must be an object/)
})

test('engine_search instructs models to write query first', () => {
  const tools = []
  apply({ get: () => undefined, web: { registerSearchProvider() {} }, tools: { register: (tool) => tools.push(tool) } }, { providers: ['kakao', 'exa'] })
  const engineSearch = tools.find((tool) => tool.name === 'engine_search')
  const exaSearch = tools.find((tool) => tool.name === 'exa_search')
  assert.match(engineSearch.description, /write "query" first/i)
  assert.match(engineSearch.parameters.properties.query.description, /write this first/i)
  assert.match(exaSearch.description, /write "query" first/i)
})

test('parseToolArgs accepts objective and uses it only when the query is missing', () => {
  // Seen in real sessions: exa_search was called with an Exa-MCP style "objective".
  assert.deepEqual(
    parseToolArgs({ query: 'Open-Meteo 429 rate limit', objective: 'Find the official rate limit docs.' }, ENGINES),
    { engine: 'auto', request: { query: 'Open-Meteo 429 rate limit' } }
  )
  assert.deepEqual(parseToolArgs({ objective: ' Open-Meteo CORS ' }, ENGINES), { engine: 'auto', request: { query: 'Open-Meteo CORS' } })
  assert.deepEqual(parseToolArgs({ query: '  ', objective: 'q' }, ENGINES), { engine: 'auto', request: { query: 'q' } })
  assert.throws(() => parseToolArgs({ objective: '' }, ENGINES), /"query" must be a non-empty string/)
  assert.throws(() => parseToolArgs({ objective: 3 }, ENGINES), /"query" must be a non-empty string/)
})

test('exa_search runs a call that carries objective instead of failing it', async () => {
  const asked = []
  const provider = { title: 'Exa', search: async (request) => { asked.push(request); return { sources: [{ url: 'https://open-meteo.com/en/docs', title: 'Docs' }] } } }
  const tool = createSingleEngineTool({ toolName: 'exa_search', engine: 'exa', title: 'Exa', provider })
  const value = await tool.execute({ query: 'Open-Meteo caching', objective: 'Find official caching guidance.' }, {})
  assert.deepEqual(asked, [{ query: 'Open-Meteo caching' }])
  assert.equal(value.sources[0].url, 'https://open-meteo.com/en/docs')
})

test('parseCommandInput reads an engine, an alias, or none', () => {
  assert.deepEqual(parseCommandInput('auto Node.js 24', ENGINES), { engine: 'auto', question: 'Node.js 24' })
  assert.deepEqual(parseCommandInput('free Node.js 24', ENGINES), { engine: 'auto', question: 'Node.js 24' })
  assert.deepEqual(parseCommandInput('NAVER 서울 날씨', ENGINES), { engine: 'naver', question: '서울 날씨' })
  assert.deepEqual(parseCommandInput('네이버 서울 날씨', ENGINES), { engine: 'naver', question: '서울 날씨' })
  assert.deepEqual(parseCommandInput('daum 서울 날씨', ENGINES), { engine: 'kakao', question: '서울 날씨' })
  assert.deepEqual(parseCommandInput('korea 서울 날씨', [...ENGINES, 'korea']), { engine: 'korea', question: '서울 날씨' })
  assert.deepEqual(parseCommandInput('ko 서울 날씨', [...ENGINES, 'korea']), { engine: 'korea', question: '서울 날씨' })
  // Words a question often starts with stay part of the question (review, 2026-11-18).
  for (const question of ['다음 주 날씨', '한국 경제 전망', '국내 여행지 추천', '무료 영화 사이트', '자동 저장 방법', 'korean food recipes']) {
    assert.deepEqual(parseCommandInput(question, [...ENGINES, 'korea']), { engine: 'auto', question })
  }
  assert.deepEqual(parseCommandInput('서울 날씨 알려 줘', ENGINES), { engine: 'auto', question: '서울 날씨 알려 줘' })
  assert.deepEqual(parseCommandInput('naver', ENGINES), { engine: 'naver', question: '' })
  assert.deepEqual(parseCommandInput('   ', ENGINES), { engine: 'auto', question: '' })
})

test('the tool searches the chosen engine and names the engine that answered', async (t) => {
  const { tools } = (() => {
    const tools = []
    apply({ get: () => undefined, web: { registerSearchProvider() {} }, tools: { register: (tool) => tools.push(tool) } }, { providers: ['bing'] })
    return { tools }
  })()
  const real = globalThis.fetch
  t.after(() => { globalThis.fetch = real })
  globalThis.fetch = async () => new Response('<li class="b_algo"><h2><a href="https://b.example/q">q result</a></h2><p>q</p></li>', { status: 200 })
  const direct = await tools[0].execute({ query: 'q', engine: 'bing' }, {})
  assert.deepEqual(direct, { engine: 'Bing', sources: [{ url: 'https://b.example/q', title: 'q result', snippet: 'q' }], truncated: false })
  const viaAuto = await tools[0].execute({ query: 'q' }, {})
  assert.equal(viaAuto.engine, 'Bing')
  assert.match(tools[0].output.render({}, direct)[0].text, /Results from Bing\./)
  assert.match(formatToolOutput('X', { sources: [], truncated: false }), /No results found\./)
})

/** A DSH settings service whose language preference is `preference`. */
const settingsIn = (preference) => ({ describe: () => [{ ns: 'locale', value: { preference } }] })

/** Load the plugin with fakes; `routes.prepare` is what the composer's search group calls on send. */
function load({ language = 'en', config = {}, credentials } = {}) {
  const tools = []
  const get = (name) => (name === 'settings' ? settingsIn(language) : name === 'credentials' ? credentials : undefined)
  const { routes, searchSwitch } = apply({ get, web: { registerSearchProvider() {} }, tools: { register: (tool) => tools.push(tool) } }, config)
  const prepare = async (command, args, sessionId = 's1') => {
    const response = await routes.prepare(new Request('http://host/api/dsh-search/prepare', { method: 'POST', body: JSON.stringify({ sessionId, command, args }) }))
    return response.json()
  }
  return { tools, routes, searchSwitch, prepare }
}

/** The instruction and the question of a prepared message. */
function split(prompt) {
  const found = new RegExp(`^<${SEARCH_MARK} ([^>]*)>([^<]*)</${SEARCH_MARK}>\\n([\\s\\S]*)$`, 'u').exec(prompt)
  assert.ok(found, prompt)
  return { attrs: found[1], instruction: found[2], question: found[3] }
}

test('/search sends engine_search with the engine and refuses an empty question', async () => {
  const { prepare } = load()
  const result = await prepare('search', 'naver 서울 날씨')
  assert.equal(result.ok, true)
  const { attrs, instruction, question } = split(result.prompt)
  assert.equal(attrs, 'command="search" engine="naver" title="Naver"')
  assert.equal(instruction, commandInstruction('naver'))
  assert.match(instruction, /engine_search tool, engine "naver", instead/)
  assert.equal(question, '서울 날씨')
  assert.equal(result.notice, 'Searching with Naver.')
  const empty = await prepare('search', 'auto')
  assert.equal(empty.ok, false)
  assert.match(empty.text, /auto, ko, ko-group, ko-seq, exa, brave, you, parallel/)
  assert.equal((await prepare('goal', 'x')).ok, false)
})

test('parseCount reads max words and whole numbers 1-100 written as 30, 30개 or x30', () => {
  for (const word of ['max', 'MAX', 'maximum', 'all', '최대']) assert.equal(parseCount(word), 'max', word)
  assert.equal(parseCount('30'), 30)
  assert.equal(parseCount('20개'), 20)
  assert.equal(parseCount('x15'), 15)
  for (const word of ['0', '101', '2026', '3.5', 'ten', '', undefined]) assert.equal(parseCount(word), undefined, String(word))
})

test('parseCommandInput reads a count right after the engine, or first for the automatic engine', () => {
  const engines = [...ENGINES, 'korea']
  assert.deepEqual(parseCommandInput('korea max 서울', engines), { engine: 'korea', count: 'max', question: '서울' })
  assert.deepEqual(parseCommandInput('naver 30 전기차', engines), { engine: 'naver', count: 30, question: '전기차' })
  assert.deepEqual(parseCommandInput('kakao 20개 맛집', engines), { engine: 'kakao', count: 20, question: '맛집' })
  assert.deepEqual(parseCommandInput('naver 2026 월드컵', engines), { engine: 'naver', question: '2026 월드컵' })
  assert.deepEqual(parseCommandInput('max 서울', engines), { engine: 'auto', count: 'max', question: '서울' })
  assert.deepEqual(parseCommandInput('naver 10 3 idiots', engines), { engine: 'naver', count: 10, question: '3 idiots' })
  assert.deepEqual(parseCommandInput('naver max', engines), { engine: 'naver', count: 'max', question: '' })
})

test('parseToolArgs reads count as a number or "max" and rejects anything else', () => {
  assert.deepEqual(parseToolArgs({ query: 'q', engine: 'naver', count: '30' }, ENGINES), { engine: 'naver', count: 30, request: { query: 'q' } })
  assert.deepEqual(parseToolArgs({ query: 'q', engine: 'naver', count: 30 }, ENGINES), { engine: 'naver', count: 30, request: { query: 'q' } })
  assert.deepEqual(parseToolArgs({ query: 'q', count: 'max' }, ENGINES), { engine: 'auto', count: 'max', request: { query: 'q' } })
  assert.throws(() => parseToolArgs({ query: 'q', count: 500 }, ENGINES), /"count" must be/)
})

test('a count grant matches only the same engine and count, and expires after 30 minutes', () => {
  let clock = 0
  const grants = createCountGrants({ now: () => clock })
  assert.equal(grants.allow('naver', 30), undefined)
  grants.set('naver', 30)
  assert.equal(grants.allow('naver', 30), 30)
  assert.equal(grants.allow('naver', 50), undefined)
  assert.equal(grants.allow('kakao', 30), undefined)
  assert.equal(grants.allow('naver', undefined), undefined)
  clock = 30 * 60 * 1000
  assert.equal(grants.allow('naver', 30), undefined)
  grants.set('korea', 'max')
  assert.equal(grants.allow('korea', 'max'), 'max')
  grants.set('korea', undefined)
  assert.equal(grants.allow('korea', 'max'), undefined)
})

test('/search with a count tells the agent the count, grants it, and the tool then asks the engine for it', async (t) => {
  const { tools, prepare } = load({ config: { providers: ['you', 'kakao'], providersKnown: ['you', 'kakao'] } })
  const capped = await prepare('search', 'kakao 80 맛집')
  assert.match(capped.prompt, /engine "kakao" and count "80"/)
  assert.match(capped.prompt, / count="80">/)
  assert.match(capped.notice, /50/, 'a count above the engine maximum is reported as that maximum')

  const counts = []
  const real = globalThis.fetch
  t.after(() => { globalThis.fetch = real })
  globalThis.fetch = async (url) => {
    counts.push(new URL(String(url)).searchParams.get('count'))
    return new Response(JSON.stringify({ results: { web: [] } }), { status: 200 })
  }
  const run = (count) => tools[0].execute({ query: 'q', engine: 'you', count }, {}).catch(() => {})
  // The grant is for kakao, so a count for you is ignored and the page setting (10) applies.
  await run('30')
  await prepare('search', 'you 30 q')
  await run('30')
  // A different count than the user's is ignored.
  await run('40')
  await prepare('search', 'you max q')
  // "max" is the engine maximum (100), held to the keyless maximum (50) without a key.
  await run('max')
  assert.deepEqual(counts, ['10', '30', '10', '50'])
})

test('parseSingleInput reads an optional count before the question for /exa and /brave', () => {
  assert.deepEqual(parseSingleInput('20 전기차'), { count: 20, question: '전기차' })
  assert.deepEqual(parseSingleInput('max 전기차'), { count: 'max', question: '전기차' })
  assert.deepEqual(parseSingleInput('2026 월드컵'), { question: '2026 월드컵' })
  assert.deepEqual(parseSingleInput('  '), { question: '' })
})

test('/brave and brave_search keep their names and follow a count the user set', async (t) => {
  const credentials = { resolve: async (ref) => (ref === 'BRAVE_API_KEY' ? { value: 'bk' } : undefined) }
  const { tools, prepare } = load({ credentials })
  const tool = tools.find((x) => x.name === 'brave_search')
  assert.ok(tool)
  assert.match(tool.description, /Brave only/)
  assert.equal(tool.parameters.properties.engine, undefined)

  const reply = await prepare('brave', '30 전기차')
  const { attrs, instruction, question } = split(reply.prompt)
  assert.equal(attrs, 'command="brave" engine="brave" title="Brave" count="30"')
  assert.match(instruction, /^\(Search instruction for this request: do the web searches with the brave_search tool and count "30"/)
  assert.equal(question, '전기차')
  assert.match(reply.notice, /20/, '30 is above Brave\'s maximum of 20')
  assert.equal((await prepare('brave', 'max')).ok, false)

  const counts = []
  const real = globalThis.fetch
  t.after(() => { globalThis.fetch = real })
  globalThis.fetch = async (url) => {
    counts.push(new URL(String(url)).searchParams.get('count'))
    return new Response(JSON.stringify({ web: { results: [] } }), { status: 200 })
  }
  await tool.execute({ query: 'q', count: '30' }, {})
  await tool.execute({ query: 'q', count: '5' }, {})
  await tool.execute({ query: 'q', engine: 'exa' }, {})
  assert.deepEqual(counts, ['20', '10', '10'], 'the granted count (held to 20), then the page setting; engine cannot be switched')
})

test('ko is short for korea, and the Korean modes show their finders and groups to the model', () => {
  const engines = ['auto', 'korea', 'korea-group', 'korea-seq', 'naver']
  assert.equal(parseCommandInput('ko 서울 날씨', engines).engine, 'korea')
  assert.equal(parseCommandInput('ko-group 30 서울 날씨', engines).engine, 'korea-group')
  assert.equal(parseCommandInput('ko-group 30 서울 날씨', engines).count, 30)
  assert.equal(parseCommandInput('ko-seq max 서울', engines).engine, 'korea-seq')
  assert.equal(parseCommandInput('korea-seq 서울', engines).engine, 'korea-seq')
  assert.deepEqual(['korea', 'korea-group', 'korea-seq', 'naver'].map(shortEngineName), ['ko', 'ko-group', 'ko-seq', 'naver'])

  const merged = formatToolOutput('NAVER + KAKAO', {
    sources: [{ url: 'https://b.kr', title: 'B', from: ['NAVER', 'KAKAO'], snippet: 's' }, { url: 'https://a.kr', from: ['NAVER'] }],
    truncated: false,
    summary: 'NAVER 2, KAKAO 1, in both 1'
  })
  assert.match(merged, /Found: NAVER 2, KAKAO 1, in both 1\./)
  assert.match(merged, /- \[B\]\(https:\/\/b\.kr\) — \[NAVER \+ KAKAO\] s/)
  const grouped = formatToolOutput('NAVER + KAKAO', {
    sources: [{ url: 'https://a.kr', group: 'NAVER', from: ['NAVER'] }, { url: 'https://x.kr', group: 'KAKAO', from: ['KAKAO'] }],
    truncated: false
  })
  assert.match(grouped, /NAVER results:\n- .*a\.kr.*\n\nKAKAO results:\n- .*x\.kr/)
})

test('the search instruction before the question follows the DSH language', async () => {
  const { prepare } = load({ language: 'ko' })
  const send = async (command, args) => split((await prepare(command, args)).prompt)
  assert.deepEqual(await send('search', 'naver 30 서울 날씨'), {
    attrs: 'command="search" engine="naver" title="Naver" count="30"',
    instruction: '(이번 요청 검색 안내: 웹 검색은 web_search 대신 engine_search 도구로 해 주세요. 엔진: "naver", 개수: "30". 결과 페이지를 읽을 때는 web_fetch를 써도 돼요.)',
    question: '서울 날씨'
  })
  assert.equal((await send('search', 'ko 서울 날씨')).instruction,
    '(이번 요청 검색 안내: 웹 검색은 web_search 대신 engine_search 도구로 해 주세요. 엔진: "korea". 결과 페이지를 읽을 때는 web_fetch를 써도 돼요.)')
  assert.equal((await send('exa', 'max 오픈AI 새 모델')).instruction,
    '(이번 요청 검색 안내: 웹 검색은 web_search 대신 exa_search 도구로 해 주세요. 개수: "max". 결과 페이지를 읽을 때는 web_fetch를 써도 돼요.)')
  assert.match((await send('brave', '서울 날씨')).instruction, /^\(이번 요청 검색 안내: 웹 검색은 web_search 대신 brave_search 도구로 해 주세요\. 결과/)
  assert.equal((await prepare('search', 'auto')).text.startsWith('사용법: /search'), true)
  // Every language has the four instructions, each naming the tool.
  for (const text of Object.values(COMMAND_TEXT)) {
    for (const key of ['steerEngine', 'steerEngineCount', 'steerSingle', 'steerSingleCount']) assert.match(text[key], /\{tool\}/, key)
  }
})

test('search off in one chat removes the web search tools from its agent only, refuses search lines there, and keeps web_fetch', async () => {
  const restricted = []
  const agentOf = (id) => ({
    id,
    ctx: {
      tools: {
        restrict: ({ deny }) => {
          if (deny[0] === 'brave_search') throw new Error('unknown tool')
          const entry = { id, name: deny[0], lifted: false }
          restricted.push(entry)
          return () => { entry.lifted = true }
        }
      }
    }
  })
  let created
  const injects = []
  const ctx = {
    get: (name) => (name === 'settings' ? settingsIn('ko') : undefined),
    web: { registerSearchProvider() {} },
    tools: { register() {} },
    inject: (deps, fn) => injects.push({ deps: deps.join(','), fn })
  }
  const { routes } = apply(ctx, {})
  const agentsScope = { agents: { get: agentOf }, effect: (f) => f(), on: (name, listener) => { if (name === 'agent/created') created = listener } }
  injects.find((entry) => entry.deps === 'agents').fn(agentsScope)
  const registered = []
  injects.find((entry) => entry.deps === 'connection').fn({ effect: (f) => f(), connection: { fetch: { register: (route) => registered.push(route) } } })
  assert.deepEqual(registered.map((route) => `${route.methods[0]} ${route.path}`), ['GET /api/dsh-search/menu', 'POST /api/dsh-search/prepare', 'POST /api/dsh-search/switch'])

  const post = async (route, body) => (await route(new Request('http://host/x', { method: 'POST', body: JSON.stringify(body) }))).json()
  const menu = async (sessionId) => (await routes.menu(new Request(`http://host/api/dsh-search/menu?sessionId=${sessionId}`))).json()
  assert.equal((await menu('a')).on, true)
  assert.deepEqual(await post(routes.switch, { sessionId: 'a', on: false }), { mode: 'off', on: false, title: null, pinnable: true })
  // brave_search is not registered here (the restrict throws), so only the other three are denied.
  assert.deepEqual(restricted.map((entry) => entry.name), ['web_search', 'engine_search', 'exa_search'])
  assert.equal((await menu('a')).on, false)
  assert.equal((await menu('b')).on, true)
  const refused = await post(routes.prepare, { sessionId: 'a', command: 'search', args: 'naver 서울' })
  assert.equal(refused.ok, false)
  assert.equal(refused.off, true)
  assert.match(refused.text, /검색이 꺼져/)
  assert.equal((await post(routes.prepare, { sessionId: 'b', command: 'search', args: 'naver 서울' })).ok, true)

  // A new agent for the same chat (resume, clear, compaction) gets the switch again; other chats are left alone.
  created({ agent: agentOf('a') })
  assert.equal(restricted.filter((entry) => !entry.lifted).length, 3)
  created({ agent: agentOf('b') })
  assert.equal(restricted.length, 6)

  assert.equal((await post(routes.switch, { sessionId: 'a', mode: 'auto' })).on, true)
  assert.ok(restricted.every((entry) => entry.lifted))
  assert.equal((await post(routes.prepare, { sessionId: 'a', command: 'search', args: 'naver 서울' })).ok, true)
  // Bad input is refused without touching anything.
  assert.equal((await routes.switch(new Request('http://host/x', { method: 'POST', body: '{"sessionId":"a","on":"no"}' }))).status, 400)
  assert.equal((await routes.menu(new Request('http://host/api/dsh-search/menu?sessionId=../x'))).status, 400)
})

test('an engine picked for one chat runs that chat\'s web_search through it, with DSH\'s own tool and card', async (t) => {
  const webProviders = []
  const scoped = []
  const injects = []
  // DSH's web_search: it searches through whichever provider DSH selected (here this bundle's auto).
  const shared = { name: 'web_search', description: 'DSH web search', parameters: { type: 'object' }, execute: async (args) => webProviders.find((p) => p.id === 'auto').search({ query: args.queries[0] }) }
  const ctx = {
    get: (name) => (name === 'settings' ? { describe: () => [{ ns: 'locale', value: { preference: 'ko' } }, { ns: 'web', value: { searchProvider: 'auto' } }] } : undefined),
    web: { registerSearchProvider: (p) => webProviders.push(p) },
    tools: { register() {}, get: (name) => (name === 'web_search' ? shared : undefined) },
    inject: (deps, fn) => injects.push({ deps: deps.join(','), fn })
  }
  const { routes } = apply(ctx, {})
  const agent = { id: 'a', ctx: { tools: { register: (def) => { const entry = { def, live: true }; scoped.push(entry); return () => { entry.live = false } }, restrict: () => () => {} } } }
  injects.find((entry) => entry.deps === 'agents').fn({ agents: { get: (id) => (id === 'a' ? agent : undefined) }, effect: (f) => f(), on() {} })

  const urls = []
  const real = globalThis.fetch
  t.after(() => { globalThis.fetch = real })
  globalThis.fetch = async (url) => {
    urls.push(new URL(String(url)).hostname)
    return new Response('<html></html>', { status: 200 })
  }
  const post = async (body) => (await routes.switch(new Request('http://host/x', { method: 'POST', body: JSON.stringify(body) }))).json()
  // ko is the menu's short name for korea; an unknown engine is refused.
  assert.equal((await routes.switch(new Request('http://host/x', { method: 'POST', body: '{"sessionId":"a","mode":"google"}' }))).status, 400)
  assert.deepEqual(await post({ sessionId: 'a', mode: 'bing' }), { mode: 'bing', on: true, title: 'Bing', pinnable: true })
  assert.equal(scoped.length, 1)
  assert.equal(scoped[0].def.name, 'web_search')
  assert.equal(scoped[0].def.description, 'DSH web search')
  await scoped[0].def.execute({ queries: ['서울'] }, {}).catch(() => {})
  assert.deepEqual([...new Set(urls)], ['www.bing.com'])

  // Back to auto: the shadow goes and DSH's web_search is used as it is.
  assert.equal((await post({ sessionId: 'a', mode: 'auto' })).mode, 'auto')
  assert.equal(scoped[0].live, false)
  assert.equal((await post({ sessionId: 'a', mode: 'ko' })).mode, 'korea')
  assert.equal((await (await routes.menu(new Request('http://host/api/dsh-search/menu?sessionId=a'))).json()).title, 'Korea (Naver + Kakao)')
})
