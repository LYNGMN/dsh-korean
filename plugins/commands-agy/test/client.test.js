import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const CLIENT = readFileSync(new URL('../client.js', import.meta.url), 'utf8')
const React = { createElement: (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat() }) }

/** Load client.js the way the Web client does; `host` answers the prepare route. */
function load(host = () => ({ ok: true, prompt: 'P' })) {
  let registered
  const fetches = []
  const fetch = async (url, init) => {
    const body = JSON.parse(init.body)
    fetches.push({ url, body })
    return { ok: true, status: 200, json: async () => host(body) }
  }
  vm.runInNewContext(CLIENT, { window: { __ModuleLoader__: { load: (entry) => { registered = entry } } }, fetch })
  const mod = registered.factory((name) => {
    if (name === 'react') return React
    throw new Error(`unexpected require ${name}`)
  })
  return { id: registered.id, mod, fetches }
}

/** Apply against a fake DSH; `execute` answers remote.commands.execute. */
function mount(mod, { execute = async () => ({ ok: true, value: { result: { kind: 'success' } } }) } = {}) {
  const out = { sources: [], prompts: [], executed: [], dictionaries: null }
  mod.apply({
    effect: (fn) => { fn() },
    locale: {
      register: (_ns, dictionaries) => { out.dictionaries = dictionaries },
      bind: () => (key, params) => String(out.dictionaries.ko[key] ?? key).replace(/\{(\w+)\}/g, (whole, k) => (params?.[k] === undefined ? whole : String(params[k]))),
    },
    inputTriggers: { registerSource: (source) => { out.sources.push(source); return () => {} } },
    remote: { commands: { execute: async (...args) => { out.executed.push(args); return execute(...args) } } },
    sessions: {
      binding: (id) => (id === 's1' ? { session: { prompt: async (content, mode) => { out.prompts.push({ content, mode }); return { ok: true } } } } : undefined),
    },
  })
  return out
}

const SESSION = { sessionId: 's1' }
const plain = (value) => JSON.parse(JSON.stringify(value))
const rows = (source, query, position = 'leading') => source.candidates(SESSION, { query, position, signal: { aborted: false } })
const NAMES = ['agy-plan', 'agy-goal', 'agy-grill-me', 'agy-boost', 'agy-teamwork', 'agy-learn', 'agy-debug', 'agy-review-agent', 'agy-deepagent']

test('the bundle registers one Antigravity group in the / menu', () => {
  const { id, mod } = load()
  assert.equal(id, '@dsh-korean/commands-agy')
  assert.deepEqual(plain(mod.inject), ['locale', 'remote', 'remote.commands', 'sessions', 'inputTriggers'])
  const { sources, dictionaries } = mount(mod)
  assert.equal(sources.length, 1)
  assert.equal(sources[0].trigger, '/')
  assert.equal(sources[0].name, 'Antigravity')
  assert.deepEqual(Object.keys(dictionaries).sort(), ['en', 'ko'])
  assert.deepEqual(Object.keys(dictionaries.en).sort(), Object.keys(dictionaries.ko).sort())
})

test('the nine commands are listed with Korean titles and one Antigravity icon', async () => {
  const { mod } = load()
  const [source] = mount(mod).sources
  const list = await rows(source, '')
  assert.deepEqual(plain(list.map((row) => row.name)), NAMES)
  assert.deepEqual(plain(list.map((row) => row.label)), ['계획', '목표', '요구사항 인터뷰', '심층 추론', '팀 프로젝트', '학습', '디버깅', '코드 리뷰', '딥 에이전트'])
  assert.ok(list.every((row) => typeof row.description === 'string' && row.description !== ''))
  assert.equal(typeof list[0].icon, 'function')
  assert.ok(list.every((row) => row.icon === list[0].icon))
  const svg = list[0].icon({ size: 14, className: 'x' })
  assert.equal(svg.props.viewBox, '0 0 16 16')
  assert.equal(svg.props.width, 14)
  assert.equal(svg.props.className, 'x')
  assert.equal(svg.props.fill, 'currentColor')
  assert.deepEqual(plain(await rows(source, '', 'inline')), [])
})

test('rows are found by command name, the name without agy-, the Korean title or a syllable being typed', async () => {
  const { mod } = load()
  const [source] = mount(mod).sources
  const names = async (query) => plain((await rows(source, query)).map((row) => row.name))
  assert.deepEqual(await names('agy'), NAMES)
  assert.deepEqual(await names('agy-bo'), ['agy-boost'])
  assert.deepEqual(await names('grill'), ['agy-grill-me'])
  assert.deepEqual(await names('심층'), ['agy-boost'])
  assert.deepEqual(await names('팀ㅍ'), ['agy-teamwork'])
  assert.deepEqual(await names('antigravity'), NAMES)
  assert.deepEqual(await names('zzz'), [])
})

test('a pick, Space or Enter claims the line as a command chip', async () => {
  const { mod } = load()
  const [source] = mount(mod).sources
  const [plan] = await rows(source, 'agy-plan')
  const picked = source.onPick({ candidate: plan, session: SESSION })
  assert.equal(picked.claim.token, '/agy-plan ')
  assert.equal(picked.claim.name, 'agy-plan')
  assert.equal(picked.claim.hint, '[off|메시지]')
  assert.equal(picked.claim.attachments, true)
  assert.equal(source.matchSpace(SESSION, '/agy-boost').claim.attachments, undefined)
  assert.equal(source.matchSpace(SESSION, '/AGY-GOAL').claim.token, '/agy-goal ')
  assert.equal(source.matchSpace(SESSION, '/plan'), undefined)
  assert.equal((await source.matchEnter(SESSION, '/agy-teamwork migrate', { aborted: false }, { attachments: 0 })).claim.name, 'agy-teamwork')
  assert.equal(await source.matchEnter(SESSION, 'hello', { aborted: false }, { attachments: 0 }), undefined)
  await assert.rejects(source.matchEnter(SESSION, '/agy-boost x', { aborted: false }, { attachments: 1 }), /첨부/)
  assert.equal((await source.matchEnter(SESSION, '/agy-plan x', { aborted: false }, { attachments: 1 })).claim.name, 'agy-plan')
  assert.equal((await source.matchClaim(SESSION, '/agy-grill-me', { aborted: false })).name, 'agy-grill-me')
})

test('Space after /agy opens the nine commands in place as /agy-', async () => {
  const { mod } = load()
  const [source] = mount(mod).sources
  assert.deepEqual(plain(source.matchSpace(SESSION, '/agy')), { text: '/agy-', continue: true })
  assert.deepEqual(plain(source.matchSpace(SESSION, '/AGY')), { text: '/agy-', continue: true })
  assert.equal(source.matchSpace(SESSION, '/agyx'), undefined)
  const names = async (query) => plain((await rows(source, query)).map((row) => row.name))
  assert.deepEqual(await names('agy-'), NAMES)
  assert.deepEqual(await names('agy-pl'), ['agy-plan'])
  assert.deepEqual(await names('agy-계'), ['agy-plan'])
  assert.deepEqual(await names('agy-목'), ['agy-goal'])
  assert.deepEqual(await names('agy-인터뷰'), ['agy-grill-me'])
  assert.deepEqual(await names('agy-부스트'), ['agy-boost'])
  assert.deepEqual(await names('agy-심층추론'), ['agy-boost'])
  assert.deepEqual(await names('agy-팀워크'), ['agy-teamwork'])
  assert.deepEqual(await names('agy-학습'), ['agy-learn'])
  assert.deepEqual(await names('agy-디버깅'), ['agy-debug'])
  assert.deepEqual(await names('agy-리뷰'), ['agy-review-agent'])
  assert.deepEqual(await names('agy-딥에이전트'), ['agy-deepagent'])
  assert.deepEqual(await names('agy-lea'), ['agy-learn'])
  assert.deepEqual(await names('부스트'), ['agy-boost'])
})

test('a Korean word or the bare subcommand after /agy- claims the same command chip', () => {
  const { mod } = load()
  const [source] = mount(mod).sources
  const token = (typed) => source.matchSpace(SESSION, typed)?.claim?.token
  assert.equal(token('/agy-계획'), '/agy-plan ')
  assert.equal(token('/agy-플랜'), '/agy-plan ')
  assert.equal(token('/agy-목표'), '/agy-goal ')
  assert.equal(token('/agy-인터뷰'), '/agy-grill-me ')
  assert.equal(token('/agy-요구사항인터뷰'), '/agy-grill-me ')
  assert.equal(token('/agy-심층추론'), '/agy-boost ')
  assert.equal(token('/agy-부스트'), '/agy-boost ')
  assert.equal(token('/agy-팀프로젝트'), '/agy-teamwork ')
  assert.equal(token('/agy-팀워크'), '/agy-teamwork ')
  assert.equal(token('/agy-학습'), '/agy-learn ')
  assert.equal(token('/agy-배우기'), '/agy-learn ')
  assert.equal(token('/agy-디버깅'), '/agy-debug ')
  assert.equal(token('/agy-디버그'), '/agy-debug ')
  assert.equal(token('/agy-코드리뷰'), '/agy-review-agent ')
  assert.equal(token('/agy-review'), '/agy-review-agent ')
  assert.equal(token('/agy-딥에이전트'), '/agy-deepagent ')
  assert.equal(token('/agy-deep'), '/agy-deepagent ')
  assert.equal(source.matchSpace(SESSION, '/agy-계획').claim.name, 'agy-plan')
  assert.equal(source.matchSpace(SESSION, '/agy-계획').claim.attachments, true)
  assert.equal(token('/agy-없는말'), undefined)
  assert.equal(token('/계획'), undefined)
})

test('Enter takes /agy <subcommand> and /agy-<Korean word> lines with the task after them', async () => {
  const { mod, fetches } = load()
  const out = mount(mod)
  const [source] = out.sources
  const enter = (line, attachments = 0) => source.matchEnter(SESSION, line, { aborted: false }, { attachments })
  const cases = [
    ['/agy 계획 로그인 고치기', 'agy-plan', '/agy 계획 '],
    ['/agy plan 로그인', 'agy-plan', '/agy plan '],
    ['/AGY Boost 캐시', 'agy-boost', '/AGY Boost '],
    ['/agy 심층 추론 캐시 경쟁', 'agy-boost', '/agy 심층 추론 '],
    ['/agy 팀 프로젝트 이전', 'agy-teamwork', '/agy 팀 프로젝트 '],
    ['/agy grill-me', 'agy-grill-me', '/agy grill-me '],
    ['/agy-부스트 캐시', 'agy-boost', '/agy-부스트 '],
    ['/agy-teamwork 이전', 'agy-teamwork', '/agy-teamwork '],
    ['/agy learn 시험 먼저', 'agy-learn', '/agy learn '],
    ['/agy 코드 리뷰 이 브랜치', 'agy-review-agent', '/agy 코드 리뷰 '],
    ['/agy 딥 에이전트 느린 쿼리', 'agy-deepagent', '/agy 딥 에이전트 '],
    ['/agy-debug 로그인', 'agy-debug', '/agy-debug '],
  ]
  for (const [line, name, token] of cases) {
    const { claim } = await enter(line)
    assert.equal(claim.name, name, line)
    assert.equal(claim.token, token, line)
  }
  // The composer hands submit the text after the claimed spelling; the Host still gets the real command.
  const { claim } = await enter('/agy 심층 추론 캐시 경쟁')
  await claim.submit('캐시 경쟁', {}, [])
  assert.deepEqual(fetches.at(-1).body, { command: 'agy-boost', args: '캐시 경쟁' })
  assert.equal((await enter('/agy 계획 x', 1)).claim.name, 'agy-plan')
  await assert.rejects(enter('/agy 부스트 x', 1), /첨부/)
})

test('/agy with no known subcommand stays in the composer with the list of words to use', async () => {
  const { mod } = load()
  const [source] = mount(mod).sources
  const enter = (line) => source.matchEnter(SESSION, line, { aborted: false }, { attachments: 0 })
  for (const line of ['/agy', '/agy 아무거나 해 줘', '/agy-', '/agy-zz x']) {
    await assert.rejects(enter(line), /\/agy 뒤에 고를 명령을 적어 주세요: 계획\(plan\).*학습\(learn\), 디버깅\(debug\), 코드 리뷰\(review-agent\), 딥 에이전트\(deepagent\)/, line)
  }
  assert.equal(await enter('/agyx 해 줘'), undefined)
  assert.equal(await enter('/plan x'), undefined)
})

test('a restored chip resolves the canonical and the typed spellings', async () => {
  const { mod } = load()
  const [source] = mount(mod).sources
  const claim = (token) => source.matchClaim(SESSION, token, { aborted: false })
  assert.equal((await claim('/agy-boost')).name, 'agy-boost')
  assert.equal((await claim('/agy 계획')).name, 'agy-plan')
  assert.equal((await claim('/agy-팀워크')).name, 'agy-teamwork')
  assert.equal(await claim('/agy'), undefined)
})

test('sending an interview, boost or teamwork queues the prepared prompt into the chat', async () => {
  const { mod, fetches } = load(() => ({ ok: true, prompt: '[agy-boost] go' }))
  const out = mount(mod)
  const claim = out.sources[0].matchSpace(SESSION, '/agy-boost').claim
  assert.deepEqual(plain(await claim.submit(' the cache ', {}, [])), { kind: 'success' })
  assert.equal(fetches[0].url, 'api/dsh-agy-commands/prepare')
  assert.deepEqual(fetches[0].body, { command: 'agy-boost', args: ' the cache ' })
  assert.deepEqual(plain(out.prompts), [{ content: [{ type: 'text', text: '[agy-boost] go' }], mode: 'queue' }])
  assert.equal(out.executed.length, 0)
})

test('sending a plan or goal runs the prepared /plan or /goal line with its attachments', async () => {
  const { mod } = load(() => ({ ok: true, line: '/plan hello\n\nrules' }))
  const out = mount(mod)
  const claim = out.sources[0].matchSpace(SESSION, '/agy-plan').claim
  const attachment = { type: 'file', receiptId: 'r1' }
  assert.deepEqual(plain(await claim.submit('hello', {}, [attachment])), { kind: 'success' })
  assert.deepEqual(plain(out.executed), [['s1', '/plan hello\n\nrules', [attachment]]])
  assert.equal(out.prompts.length, 0)
})

test('a missing /plan, a refused task and attachments on a prompt command stay in the composer', async () => {
  const missing = load(() => ({ ok: true, line: '/goal x' }))
  const goal = mount(missing.mod, { execute: async () => ({ ok: true, value: undefined }) }).sources[0].matchSpace(SESSION, '/agy-goal').claim
  assert.deepEqual(plain(await goal.submit('x', {}, [])), { kind: 'error', text: '/goal 명령이 이 세션의 에이전트 프리셋에 없어요. 표준 프리셋으로 바꾼 뒤 다시 해 주세요.' })

  const failing = load(() => ({ ok: true, line: '/plan x' }))
  const plan = mount(failing.mod, { execute: async () => ({ ok: true, value: { result: { kind: 'error', text: 'nope' } } }) }).sources[0].matchSpace(SESSION, '/agy-plan').claim
  assert.deepEqual(plain(await plan.submit('x', {}, [{ type: 'file', receiptId: 'r1' }])), { kind: 'error', text: 'nope' })

  const usage = load(() => ({ ok: false, reason: 'usage' }))
  const usageOut = mount(usage.mod)
  const boost = usageOut.sources[0].matchSpace(SESSION, '/agy-boost').claim
  assert.deepEqual(plain(await boost.submit('', {}, [])), { kind: 'error', text: '/agy-boost 뒤에 할 일을 적어 주세요.' })
  assert.equal(usageOut.prompts.length, 0)

  const attached = load()
  const teamwork = mount(attached.mod).sources[0].matchSpace(SESSION, '/agy-teamwork').claim
  assert.equal((await teamwork.submit('x', {}, [{ type: 'file', receiptId: 'r1' }])).kind, 'error')
  const learn = mount(attached.mod).sources[0].matchSpace(SESSION, '/agy-learn').claim
  assert.equal(learn.attachments, undefined)
  assert.equal((await learn.submit('x', {}, [{ type: 'file', receiptId: 'r1' }])).kind, 'error')
  assert.equal(attached.fetches.length, 0)
})
