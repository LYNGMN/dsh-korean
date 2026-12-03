import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { trackedFilesOf } from '../lib/engine.js'
import { createMemoryStore } from '../lib/memory.js'

const backend = await (existsSync(new URL('../lib/index.js', import.meta.url))
  ? import('../lib/index.js')
  : Promise.resolve({}))

test('등록한 탭이 작업 단계 바로 다음 순서로 들어간다', async () => {
  const { readFile } = await import('node:fs/promises')
  const url = new URL('../lib/client.js', import.meta.url)
  const script = existsSync(url) ? await readFile(url, 'utf8') : ''
  assert.match(script, /name: 'conversation.view', id: 'dsh-code-map', order: 31/)
})

test('꺼진 저장소에서는 일상 대화나 코드 요청이 들어와도 분석하지 않는다', async () => {
  assert.equal(typeof backend.createCodeMap, 'function')
  let calls = 0
  const service = backend.createCodeMap({
    rootOf: async () => '/repos/kit',
    preferences: { has: async () => false },
    engine: { index: async () => { ++calls } },
  })
  const before = { kind: 'enter', messages: [{ role: 'user', content: [] }] }
  const decision = await service.preStep(userStep('sendResume 함수를 고쳐 줘'), async () => before)
  assert.equal(decision, before)
  assert.equal(calls, 0)
})

test('코딩 요청에만 위치를 세 개까지 붙이고 원래 메시지를 보존한다', async () => {
  assert.equal(typeof backend.createCodeMap, 'function')
  const rows = Array.from({ length: 6 }, (_, index) => ({ name: 'sendResume', file: 'src/' + index + '.js', line: index + 1 }))
  const service = configured({
    search: async () => rows,
    impact: async () => ({ files: [], candidates: [], total: 0 }),
  })
  await service.refresh('session-1', '/repos/kit')
  const conversation = userStep('sendResume 함수를 고쳐 줘')
  const decision = { kind: 'enter', messages: conversation.messages }
  const smallTalk = await service.preStep(userStep('좋아요, 감사합니다'), async () => decision)
  assert.equal(smallTalk, decision)
  const coded = await service.preStep(conversation, async () => decision)
  assert.equal(coded.messages[0], decision.messages[0])
  assert.equal(coded.messages[1].source.kind, 'dsh-code-map')
  assert.match(coded.messages[1].content[0].text, /src\/2\.js/)
  assert.doesNotMatch(coded.messages[1].content[0].text, /src\/3\.js/)
  assert.equal(service.snapshot('session-1', '/repos/kit').focus.length, 3)
})

test('코딩 턴 종료 후 작업 폴더의 변경 영향이 표시된다', async () => {
  assert.equal(typeof backend.createCodeMap, 'function')
  const impact = { files: ['src/cache.js'], candidates: [{ name: 'load', file: 'src/read.js', hop: 1 }], total: 1 }
  const service = configured({ search: async () => [], impact: async () => impact })
  const step = userStep('readCache 함수를 변경해 줘')
  await service.preStep(step, async () => ({ kind: 'enter', messages: step.messages }))
  await service.turnEnded(step.agent.session, { type: 'turn/end', data: { turn: 1 } })
  assert.deepEqual(service.snapshot('session-1', '/repos/kit').impact, impact)
  assert.deepEqual(service.snapshot('session-1', '/repos/other').focus, [])
  assert.equal(service.snapshot('session-1', '/repos/other').impact, undefined)
})

test('엔진 오류는 DSH의 계속 진행을 방해하지 않는다', async () => {
  assert.equal(typeof backend.createCodeMap, 'function')
  const service = configured({ search: async () => { throw new Error('private diagnostic') } })
  await service.refresh('session-1', '/repos/kit')
  const step = userStep('findTotal 함수를 수정해 줘')
  const before = { kind: 'enter', messages: step.messages }
  assert.equal(await service.preStep(step, async () => before), before)
})

test('사용자가 세션 경로를 넘겨도 분석 범위는 호스트가 확인한 저장소다', async () => {
  assert.equal(typeof backend.createHandler, 'function')
  const actions = []
  const handler = backend.createHandler({
    rootOfSession: async (id) => id === 'session-1' ? '/repos/kit' : null,
    service: {
      toggle: async (...args) => { actions.push(args) },
      snapshot: () => ({ state: 'off' }),
    },
  })
  const request = new Request('http://host/api/dsh-code-map?sessionId=session-1&root=/elsewhere', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-dsh-code-map': '1' },
    body: JSON.stringify({ action: 'enable', root: '/elsewhere' }),
  })
  assert.equal((await handler(request)).status, 200)
  assert.deepEqual(actions, [['session-1', '/repos/kit', true]])
  const wrongOrigin = new Request('http://host/api/dsh-code-map?sessionId=session-1', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-dsh-code-map': '1', 'sec-fetch-site': 'cross-site' },
    body: JSON.stringify({ action: 'disable' }),
  })
  assert.equal((await handler(wrongOrigin)).status, 403)
  assert.equal(actions.length, 1)
})

function configured(engine) {
  return backend.createCodeMap({
    rootOf: async () => '/repos/kit',
    preferences: { has: async () => true },
    engine: { index: async () => ({ project: 'kit', status: 'indexed' }), ...engine },
  })
}

function userStep(text) {
  return {
    agent: { session: { id: 'session-1', header: {} } },
    turn: 1,
    step: 1,
    signal: new AbortController().signal,
    messages: [{ role: 'user', content: [{ type: 'text', text }], source: { kind: 'user' } }],
  }
}

test('createPreferences는 기본 unset, 명시적 disable 후 opt-out 유지, enable 시 다시 켠다', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'code-map-pref-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const prefs = backend.createPreferences(dir)
  assert.equal(await prefs.stateOf('/repos/a'), 'unset')
  await prefs.set('/repos/a', false)
  assert.equal(await prefs.stateOf('/repos/a'), 'disabled')
  await prefs.set('/repos/a', true)
  assert.equal(await prefs.stateOf('/repos/a'), 'enabled')
})

test('추적 파일이 상한 이하인 새 저장소는 자동 활성화되고 상한 초과는 수동 켜기 안내 상태로 둔다', async t => {
  const repoDir = mkdtempSync(join(tmpdir(), 'code-map-auto-'))
  t.after(() => rmSync(repoDir, { recursive: true, force: true }))
  execFileSync('git', ['init', '-q'], { cwd: repoDir })
  for (const name of ['a.js', 'b.js', 'c.js']) writeFileSync(join(repoDir, name), 'export const x = 1\n')

  const small = backend.createCodeMap({
    rootOf: async () => repoDir,
    preferences: { stateOf: async () => 'unset', set: async () => {} },
    engine: { index: async () => ({ project: 'p', status: 'indexed', coverage: {} }), impact: async () => ({ changed: 0, files: [], total: 0, candidates: [] }) },
    autoLimit: 5,
  })
  const snapSmall = await small.view('s1', repoDir)
  assert.equal(snapSmall.enabled, true)

  const big = backend.createCodeMap({
    rootOf: async () => repoDir,
    preferences: { stateOf: async () => 'unset', set: async () => {} },
    engine: { index: async () => ({ project: 'p', status: 'indexed', coverage: {} }) },
    autoLimit: 2,
  })
  const snapBig = await big.view('s1', repoDir)
  assert.equal(snapBig.enabled, false)
  assert.equal(snapBig.tooLarge, true)
  assert.equal(snapBig.totalFiles, 3)
})

test('기억 저장과 회상이 preStep 컨텍스트 및 assists 통계에 함께 반영된다', async t => {
  const memDir = mkdtempSync(join(tmpdir(), 'code-map-int-mem-'))
  t.after(() => rmSync(memDir, { recursive: true, force: true }))
  const memory = createMemoryStore(memDir)
  await memory.add('/repos/kit', { kind: 'caution', text: '결제 토큰 검증은 바꾸지 마세요', files: ['src/pay.js'], source: 'user' })
  const service = backend.createCodeMap({
    rootOf: async () => '/repos/kit',
    preferences: { has: async () => true },
    memory,
    engine: {
      index: async () => ({ project: 'kit', status: 'indexed', coverage: {} }),
      search: async () => [],
      impact: async () => ({ changed: 0, files: [], total: 0, candidates: [] }),
    },
  })
  await service.refresh('session-1', '/repos/kit')
  const step = userStep('결제 토큰 오류를 고쳐 줘')
  const res = await service.preStep(step, async () => ({ kind: 'enter', messages: step.messages }))
  assert.equal(res.messages.length, 2)
  assert.match(res.messages[1].content[0].text, /결제 토큰 검증은 바꾸지 마세요/)
  const snap = service.snapshot('session-1', '/repos/kit')
  assert.equal(snap.assists.memoryHints, 1)
  assert.equal(snap.memories.length, 1)
})

test('라우트 핸들러는 remember·forget·outline 액션을 처리한다', async () => {
  const calls = []
  const handler = backend.createHandler({
    rootOfSession: async () => '/repos/kit',
    service: {
      remember: async (_root, note) => { calls.push(['remember', note]) },
      forget: async (_root, id) => { calls.push(['forget', id]) },
      lookup: async (_root, action, query) => { calls.push([action, query]); return { available: true, result: { file: query, symbols: [] } } },
      snapshot: () => ({ state: 'ready', memories: [] }),
    },
  })
  const post = body => new Request('http://host/api/dsh-code-map?sessionId=s1', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-dsh-code-map': '1' },
    body: JSON.stringify(body),
  })
  assert.equal((await handler(post({ action: 'remember', kind: 'caution', text: '주의할 점' }))).status, 200)
  assert.equal((await handler(post({ action: 'forget', id: 'm1' }))).status, 200)
  assert.equal((await handler(post({ action: 'outline', query: 'src/a.js' }))).status, 200)
  assert.deepEqual(calls.map(c => c[0]), ['remember', 'forget', 'outline'])
})

test('실제 Git 5005파일(128 KiB 초과)에서 trackedFilesOf는 전부를 읽고 대형 저장소는 자동 인덱싱을 보류한다', async t => {
  const repoDir = mkdtempSync(join(tmpdir(), 'code-map-big-git-'))
  t.after(() => rmSync(repoDir, { recursive: true, force: true }))
  execFileSync('git', ['init', '-q'], { cwd: repoDir })
  for (let d = 0; d < 50; d++) {
    const dir = join(repoDir, `src/module-with-long-folder-name-${String(d).padStart(2, '0')}`)
    mkdirSync(dir, { recursive: true })
    for (let f = 0; f < 101; f++) {
      writeFileSync(join(dir, `file-entry-${String(f).padStart(3, '0')}.js`), '')
    }
  }
  const tracked = await trackedFilesOf(repoDir)
  assert.ok(Array.isArray(tracked) && tracked.length === 5050, `expected 5050 tracked files, got ${tracked?.length}`)

  let indexed = 0
  const service = backend.createCodeMap({
    rootOf: async () => repoDir,
    preferences: { stateOf: async () => 'unset', has: async () => false, set: async () => {} },
    engine: { index: async () => { ++indexed; return { project: 'big', status: 'indexed', coverage: {} } } },
  })
  t.after(() => service.dispose())
  const snap = await service.view('s-big', repoDir)
  assert.equal(snap.enabled, false)
  assert.equal(snap.tooLarge, true)
  assert.equal(snap.totalFiles, 5050)
  assert.equal(indexed, 0)
  assert.equal(snap.assists, undefined)

  // non-git 폴더나 중단된 조회에서는 null을 반환해 잘못 자동 활성화하지 않는다
  const ac = new AbortController()
  ac.abort()
  assert.equal(await trackedFilesOf(repoDir, ac.signal), null)
})

test('인덱싱 중에도 저장된 기억은 view()에 즉시 보이고 remember 시크릿 거부는 400으로 응답한다', async t => {
  const memDir = mkdtempSync(join(tmpdir(), 'code-map-view-mem-'))
  t.after(() => rmSync(memDir, { recursive: true, force: true }))
  const memory = createMemoryStore(memDir)
  await memory.add('/repos/init', { kind: 'caution', text: '초기 주의사항', source: 'user' })
  const service = backend.createCodeMap({
    rootOf: async () => '/repos/init',
    preferences: { has: async () => true },
    memory,
    trackedFilesOf: async () => ['src/a.js'],
    engine: { index: () => new Promise(() => {}) },
  })
  t.after(() => service.dispose())
  const snap = await service.view('s-init', '/repos/init')
  assert.equal(snap.state, 'indexing')
  assert.equal(snap.memories.length, 1)
  assert.equal(snap.memories[0].text, '초기 주의사항')

  const handler = backend.createHandler({ rootOfSession: async () => '/repos/init', service })
  const badRes = await handler(new Request('http://host/api/dsh-code-map?sessionId=s-init', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-dsh-code-map': '1' },
    body: JSON.stringify({ action: 'remember', kind: 'caution', text: 'secret=sk-proj-1234567890abcdef' }),
  }))
  assert.equal(badRes.status, 400)
  assert.equal((await badRes.json()).error, 'sensitive-content')
})
