import assert from 'node:assert/strict'
import test from 'node:test'
import { createCreatedTimes } from '../src/client/created.js'
import { createdTimes, createdTimesResponse } from '../src/host/created.js'

const tick = () => new Promise(resolve => setTimeout(resolve, 0))

test('모르는 세션이 있으면 한 번 받아 오고, 받은 뒤에는 준비됨으로 본다', async () => {
  let calls = 0
  let changes = 0
  const times = createCreatedTimes({ fetchCreated: async () => { calls += 1; return { a: 1, b: 2 } }, onChange: () => { changes += 1 } })
  assert.equal(times.ensure(['a', 'b']), 'pending')
  assert.equal(times.ensure(['a', 'b']), 'pending', '받는 중에는 다시 묻지 않는다')
  await tick(); await tick()
  assert.equal(calls, 1)
  assert.equal(changes, 1)
  assert.equal(times.ensure(['a', 'b']), 'ready')
  assert.deepEqual(times.times(), { a: 1, b: 2 })
})

test('받아 온 뒤에도 없는 세션은 다시 묻지 않고, 새 세션이 생기면 다시 받는다', async () => {
  let calls = 0
  const times = createCreatedTimes({ fetchCreated: async () => { calls += 1; return { a: 1 } } })
  times.ensure(['a', 'ghost'])
  await tick(); await tick()
  assert.equal(times.ensure(['a', 'ghost']), 'ready')
  assert.equal(calls, 1)
  assert.equal(times.ensure(['a', 'new']), 'pending')
  await tick(); await tick()
  assert.equal(calls, 2)
})

test('받을 수 없으면 failed가 되고, 메뉴를 열 때(prefetch) 다시 해 본다', async () => {
  let fail = true
  const times = createCreatedTimes({ fetchCreated: async () => { if (fail) throw new Error('404'); return { a: 1 } } })
  times.ensure(['a'])
  await tick(); await tick()
  assert.equal(times.status(), 'failed')
  assert.equal(times.ensure(['a']), 'failed')
  fail = false
  times.prefetch()
  await tick(); await tick()
  assert.equal(times.status(), 'ready')
  assert.equal(times.ensure(['a']), 'ready')
})

test('Host는 세션 머리글에서 id와 생성 시각만 꺼내고 이상한 값은 버린다', async () => {
  const persistence = {
    list: async () => [
      { header: { id: 's1', createdAt: 1700, cwd: '/secret', title: 'x' } },
      { header: { id: 's2', createdAt: -1 } },
      { header: { id: '', createdAt: 5 } },
      { header: null },
      {},
    ],
  }
  assert.deepEqual(await createdTimes(persistence), { s1: 1700 })
  const response = await createdTimesResponse(persistence)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true, value: { s1: 1700 } })
})

test('Host가 목록을 못 읽으면 500과 오류 코드만 돌려준다', async () => {
  const warnings = []
  const response = await createdTimesResponse({ list: async () => { throw new Error('disk') } }, { warn: m => warnings.push(m) })
  assert.equal(response.status, 500)
  assert.deepEqual(await response.json(), { ok: false, error: { code: 'list-failed' } })
  assert.equal(warnings.length, 1)
})

test('Host 진입점은 인증된 GET 경로 하나만 연다', async () => {
  const { apply, inject, name } = await import('../index.js')
  assert.equal(name, 'dsh-workspace-sort')
  assert.deepEqual(inject, ['connection', 'sessionPersistence'])
  const routes = []
  apply({
    logger: () => ({ warn() {} }),
    connection: { fetch: { register: route => { routes.push(route); return () => {} } } },
    sessionPersistence: { list: async () => [{ header: { id: 's', createdAt: 9 } }] },
    effect: fn => { fn() },
  })
  assert.equal(routes.length, 1)
  assert.equal(routes[0].path, '/api/workspace-sort/created')
  assert.deepEqual(routes[0].methods, ['GET'])
  const response = await routes[0].fetch(new Request('http://dsh.test/api/workspace-sort/created'))
  assert.deepEqual(await response.json(), { ok: true, value: { s: 9 } })
})
