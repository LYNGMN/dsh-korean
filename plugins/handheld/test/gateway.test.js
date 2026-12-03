import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import WebSocket from 'ws'
import { createFakeDsh } from './support/fake-dsh.js'
import { DshClient } from '../server/dsh/client.js'
import { DshApi } from '../server/dsh/api.js'
import { Hub } from '../server/gateway/hub.js'
import { createGateway } from '../server/gateway/server.js'
import { Store } from '../server/store.js'

const quiet = { info() {}, warn() {} }
const SID = 'session-a'
const PUBLIC = 'https://dsh.example.test'

async function setup(t, { devNoAuth = false, modelCatalog, cwd } = {}) {
  const dsh = await createFakeDsh({ sessions: [{ sessionId: SID, title: '게이트웨이', cwd }], modelCatalog })
  dsh.pushEvent(SID, 'user/message', { source: { kind: 'user' }, content: [{ type: 'text', text: '안녕' }] })
  const client = new DshClient({ upstreamUrl: () => dsh.url, logger: quiet, backoff: () => 20 })
  const api = new DshApi(client)
  const hub = new Hub({ api, logger: quiet })
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-handheld-gw-'))
  const staticDir = path.join(dir, 'dist')
  fs.mkdirSync(path.join(staticDir, 'assets'), { recursive: true })
  fs.writeFileSync(path.join(staticDir, 'index.html'), '<!doctype html><title>t</title>')
  fs.writeFileSync(path.join(staticDir, 'assets', 'app-1.js'), 'void 0')
  const store = new Store(path.join(dir, 'data'))
  const notifier = { notify: async () => [], test: async () => [] }
  const verifier = {
    async verify(token) {
      if (token !== 'good-token') throw new Error('bad token')
      return { email: 'me@example.test' }
    },
  }
  const gateway = createGateway({ hub, store, notifier, verifier, publicOrigin: PUBLIC, devNoAuth, staticDir, version: '9.9.9', logger: quiet })
  hub.start()
  const ready = new Promise((resolve) => client.once('generation', resolve))
  client.start()
  await ready
  const port = await gateway.listen(0)
  t.after(async () => {
    hub.stop()
    client.stop()
    await gateway.close()
    await dsh.close()
    fs.rmSync(dir, { recursive: true, force: true })
  })
  return { dsh, hub, store, base: `http://127.0.0.1:${String(port)}`, port }
}

const asTunnel = (extra = {}) => ({ host: 'dsh.example.test', 'cf-ray': 'abc', 'cf-access-jwt-assertion': 'good-token', ...extra })

test('requests without a valid Access token are refused', async (t) => {
  const { base } = await setup(t)
  assert.equal((await fetch(`${base}/h/api/me`)).status, 401)
  assert.equal((await fetch(`${base}/h/api/me`, { headers: { 'cf-access-jwt-assertion': 'bad' } })).status, 401)
  const ok = await fetch(`${base}/h/api/me`, { headers: asTunnel() })
  assert.equal(ok.status, 200)
  const me = await ok.json()
  assert.equal(me.email, 'me@example.test')
  assert.equal(me.upstream, 'connected')
  assert.match(ok.headers.get('content-security-policy'), /frame-ancestors 'none'/)
})

test('the dev bypass only works for direct loopback requests', async (t) => {
  const { base, port } = await setup(t, { devNoAuth: true })
  assert.equal((await fetch(`${base}/h/api/me`)).status, 200)
  assert.equal((await fetch(`${base}/h/api/me`, { headers: { 'cf-ray': 'x' } })).status, 401)
  assert.equal(await statusWithHost(port, 'dsh.example.test'), 401)
  assert.equal(await statusWithHost(port, `localhost:${String(port)}`), 200)
})

function statusWithHost(port, host) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: '/h/api/me', headers: { host } }, (res) => {
      res.resume()
      resolve(res.statusCode)
    }).on('error', reject)
  })
}

test('writes need the public Origin and JSON', async (t) => {
  const { base, dsh } = await setup(t)
  const url = `${base}/h/api/sessions/${SID}/prompt`
  const body = JSON.stringify({ text: '계속' })
  assert.equal((await fetch(url, { method: 'POST', headers: { ...asTunnel(), 'content-type': 'application/json' }, body })).status, 403)
  assert.equal((await fetch(url, { method: 'POST', headers: { ...asTunnel(), origin: 'https://evil.test', 'content-type': 'application/json' }, body })).status, 403)
  assert.equal((await fetch(url, { method: 'POST', headers: { ...asTunnel(), origin: PUBLIC, 'content-type': 'text/plain' }, body })).status, 415)
  const ok = await fetch(url, { method: 'POST', headers: { ...asTunnel(), origin: PUBLIC, 'content-type': 'application/json' }, body })
  assert.equal(ok.status, 200)
  assert.equal(dsh.state.prompts[0].content[0].text, '계속')
})

test('a waiting message is steered through POST /h/api/sessions/:id/queue/:itemId', async (t) => {
  const { base, dsh } = await setup(t)
  const headers = { ...asTunnel(), origin: PUBLIC, 'content-type': 'application/json' }
  dsh.setRunning(SID, true)
  const sent = await (await fetch(`${base}/h/api/sessions/${SID}/prompt`, {
    method: 'POST', headers, body: JSON.stringify({ text: '기다려요', mode: 'queue', requestId: '00000000-0000-4000-8000-000000000031' }),
  })).json()
  const itemId = sent.activity.queue[0].id
  const url = `${base}/h/api/sessions/${SID}/queue/${itemId}`
  const steered = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ action: 'steer' }) })
  assert.equal(steered.status, 200)
  assert.equal((await steered.json()).activity.queue[0].placement, 'steering')
  assert.equal((await fetch(url, { method: 'POST', headers, body: JSON.stringify({ action: 'nope' }) })).status, 400)
  const gone = await fetch(`${base}/h/api/sessions/${SID}/queue/missing`, { method: 'POST', headers, body: JSON.stringify({ action: 'remove' }) })
  assert.equal(gone.status, 409)
  assert.equal((await gone.json()).code, 'queue/gone')
  // A write like this still needs the public Origin.
  assert.equal((await fetch(url, { method: 'POST', headers: { ...asTunnel(), 'content-type': 'application/json' }, body: JSON.stringify({ action: 'remove' }) })).status, 403)
})

test('approvals are answered through POST /h/api/pending/:id', async (t) => {
  const { base, dsh, hub } = await setup(t)
  const frame = dsh.waterfall({ event: 'approval/request', agentId: SID, request: { toolName: 'write', callId: 'c1' } })
  for (let i = 0; i < 50 && hub.pendingList().length === 0; i += 1) await new Promise((r) => setTimeout(r, 20))
  const list = await (await fetch(`${base}/h/api/pending`, { headers: asTunnel() })).json()
  assert.equal(list.items[0].id, frame.eventId)
  const headers = { ...asTunnel(), origin: PUBLIC, 'content-type': 'application/json' }
  const res = await fetch(`${base}/h/api/pending/${frame.eventId}`, { method: 'POST', headers, body: JSON.stringify({ decision: 'reject' }) })
  assert.equal(res.status, 200)
  assert.deepEqual(dsh.state.answers, [{ eventId: frame.eventId, value: 'rejected' }])
  const again = await fetch(`${base}/h/api/pending/${frame.eventId}`, { method: 'POST', headers, body: JSON.stringify({ decision: 'allow' }) })
  assert.equal(again.status, 409)
})

test('push subscriptions only accept browser push services', async (t) => {
  const { base, store } = await setup(t)
  const headers = { ...asTunnel(), origin: PUBLIC, 'content-type': 'application/json' }
  const keys = { p256dh: 'BPk', auth: 'x' }
  const bad = await fetch(`${base}/h/api/push/subscribe`, { method: 'POST', headers, body: JSON.stringify({ subscription: { endpoint: 'http://169.254.169.254/latest', keys } }) })
  assert.equal(bad.status, 400)
  const good = await fetch(`${base}/h/api/push/subscribe`, { method: 'POST', headers, body: JSON.stringify({ subscription: { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys } }) })
  assert.equal(good.status, 200)
  assert.equal(store.subscriptions()[0].email, 'me@example.test')
  const key = await (await fetch(`${base}/h/api/push/key`, { headers: asTunnel() })).json()
  assert.match(key.publicKey, /^[A-Za-z0-9_-]{80,}$/)
  const stat = fs.statSync(path.join(store.dir, 'vapid.json'))
  assert.equal(stat.mode & 0o777, 0o600)
})

test('static files: index fallback, immutable assets, no traversal', async (t) => {
  const { base } = await setup(t)
  const index = await fetch(`${base}/h/`, { headers: asTunnel() })
  assert.equal(index.status, 200)
  assert.equal(index.headers.get('cache-control'), 'no-cache')
  const asset = await fetch(`${base}/h/assets/app-1.js`, { headers: asTunnel() })
  assert.match(asset.headers.get('cache-control'), /immutable/)
  assert.equal((await fetch(`${base}/h/..%2f..%2fpackage.json`, { headers: asTunnel() })).status, 404)
  assert.equal((await fetch(`${base}/elsewhere`, { headers: asTunnel() })).status, 404)
})

function openLive(port, headers) {
  const ws = new WebSocket(`ws://127.0.0.1:${String(port)}/h/live`, { headers })
  const frames = []
  ws.on('message', (data) => frames.push(JSON.parse(data.toString())))
  return {
    ws,
    frames,
    opened: new Promise((resolve, reject) => {
      ws.once('open', resolve)
      ws.once('unexpected-response', (_req, res) => reject(new Error(String(res.statusCode))))
      ws.once('error', reject)
    }),
    async waitFor(pred) {
      for (let i = 0; i < 100; i += 1) {
        const hit = frames.find(pred)
        if (hit) return hit
        await new Promise((r) => setTimeout(r, 20))
      }
      throw new Error(`timed out; got ${frames.map((f) => f.type).join(',')}`)
    },
  }
}

test('live socket: Origin and token checked, then hello resumes a session', async (t) => {
  const { port } = await setup(t)
  await assert.rejects(openLive(port, asTunnel()).opened, /403/)
  await assert.rejects(openLive(port, { ...asTunnel({ 'cf-access-jwt-assertion': 'bad' }), origin: PUBLIC }).opened, /401/)
  const live = openLive(port, { ...asTunnel(), origin: PUBLIC })
  await live.opened
  t.after(() => live.ws.terminate())
  const welcome = await live.waitFor((f) => f.type === 'welcome')
  assert.equal(welcome.email, 'me@example.test')
  live.ws.send(JSON.stringify({ type: 'hello', v: 1, watch: { [SID]: null } }))
  const items = await live.waitFor((f) => f.type === 'items')
  assert.equal(items.items[0].text, '안녕')
  live.ws.send(JSON.stringify({ type: 'ping', at: 5 }))
  assert.equal((await live.waitFor((f) => f.type === 'pong')).at, 5)
})


test('fork creates an independent conversation through the exact requested turn end', async (t) => {
  const { base, dsh } = await setup(t)
  dsh.pushEvent(SID, 'assistant/message', { turn: 1, message: { content: [{ type: 'text', text: '첫 답' }] } })
  const { seq } = dsh.pushEvent(SID, 'turn/end', { turn: 1, reason: { kind: 'completed' } })
  dsh.pushEvent(SID, 'user/message', { source: { kind: 'user' }, content: [{ type: 'text', text: '다음 메시지' }] })
  const url = base + '/h/api/sessions/' + SID
  const headers = asTunnel({ origin: PUBLIC, 'content-type': 'application/json' })
  const bad = await fetch(url + '/fork', { method: 'POST', headers, body: JSON.stringify({ atSeq: -1 }) })
  assert.equal(bad.status, 400)
  const good = await fetch(url + '/fork', { method: 'POST', headers, body: JSON.stringify({ atSeq: seq }) })
  assert.equal(good.status, 200)
  const { sessionId } = await good.json()
  assert.notEqual(sessionId, SID)
  const branched = await (await fetch(base + '/h/api/sessions/' + sessionId + '/history', { headers: asTunnel() })).json()
  assert.deepEqual(branched.items.flatMap((item) => item.text ?? []), ['안녕', '첫 답'])
})

test('the latest submitted plan and checklist are available beyond the latest conversation page', async (t) => {
  const { base, dsh } = await setup(t)
  dsh.pushEvent(SID, 'tool/call', { name: 'exit_plan_mode', callId: 'plan', arguments: JSON.stringify({ plan: '# 제출된 계획' }) })
  const todos = [{ content: '파일 검토', status: 'completed' }]
  dsh.pushEvent(SID, 'todo/write', { todos })
  dsh.pushEvent(SID, 'turn/start', { turn: 2 })
  for (let i = 0; i < 105; i++) dsh.pushEvent(SID, 'assistant/message', { turn: 2, message: { content: [{ type: 'text', text: '최근 메시지' }] } })
  const res = await fetch(base + '/h/api/sessions/' + SID + '/plan', { headers: asTunnel() })
  assert.equal(res.status, 200)
  const plan = await res.json()
  assert.equal(plan.plan.markdown, '# 제출된 계획')
  assert.deepEqual(plan.checklist.todos, todos)
})

test('choosing a model changes the DSH session and returns only safe catalog fields', async (t) => {
  const { base } = await setup(t, { modelCatalog: {
    groups: [{ id: 'deepseek', name: 'DeepSeek', models: [{ id: 'v4-pro', name: 'V4 Pro', extra: 'not-for-client' }] }],
    default: { provider: 'deepseek', model: 'v4-flash' },
    failures: [{ id: 'broken', message: 'not-for-client' }],
  } })
  const url = base + '/h/api/sessions/' + SID + '/model'
  const before = await fetch(url, { headers: asTunnel() })
  assert.equal(before.status, 200)
  assert.deepEqual(await before.json(), {
    groups: [{ id: 'deepseek', name: 'DeepSeek', models: [{ id: 'v4-pro', name: 'V4 Pro' }] }],
    current: { provider: 'deepseek', model: 'v4-flash' },
  })
  const headers = asTunnel({ origin: PUBLIC, 'content-type': 'application/json' })
  assert.equal((await fetch(url, { method: 'POST', headers, body: JSON.stringify({ provider: '', model: 'v4-pro' }) })).status, 400)
  const selected = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ provider: 'deepseek', model: 'v4-pro' }) })
  assert.equal(selected.status, 200)
  const unavailable = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ provider: 'deepseek', model: 'missing' }) })
  assert.equal(unavailable.status, 502)
  assert.equal((await unavailable.json()).code, 'session/model-unavailable')
  const after = await (await fetch(url, { headers: asTunnel() })).json()
  assert.deepEqual(after.current, { provider: 'deepseek', model: 'v4-pro' })
})

test('document preview reads only Markdown inside the selected session workspace', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-document-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const cwd = path.join(dir, 'workspace')
  fs.mkdirSync(cwd)
  const text = '# 문서\n\n| 제목 | 값 |\n| --- | --- |\n| 첫째 | 둘째 |'
  fs.writeFileSync(path.join(cwd, '한글 문서.md'), text)
  fs.writeFileSync(path.join(dir, '외부.md'), 'outside')
  fs.symlinkSync(path.join(dir, '외부.md'), path.join(cwd, '연결.md'))
  fs.writeFileSync(path.join(cwd, '긴 문서.md'), 'x'.repeat(512 * 1024 + 1))
  const { base, dsh } = await setup(t, { cwd })
  const read = (href, headers = asTunnel({ origin: PUBLIC, 'content-type': 'application/json' })) =>
    fetch(base + '/h/api/sessions/' + SID + '/document', { method: 'POST', headers, body: JSON.stringify({ href }) })
  assert.equal((await read('한글 문서.md', { 'content-type': 'application/json' })).status, 401)
  for (const href of ['한글 문서.md', 'dsh-resource://file/session/' + SID + '/' + encodeURIComponent(path.join(cwd, '한글 문서.md'))]) {
    const res = await read(href)
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { text })
  }
  assert.equal((await read('없는 문서.md')).status, 404)
  assert.equal((await read('../외부.md')).status, 403)
  assert.equal((await read('연결.md')).status, 403)
  assert.equal((await read('긴 문서.md')).status, 413)
  assert.equal((await read('dsh-resource://file/session/elsewhere/시험.md')).status, 400)
  const sub = path.join(cwd, 'sub')
  fs.mkdirSync(sub)
  fs.writeFileSync(path.join(sub, '한글 문서.md'), '# 하위 폴더 문서')
  dsh.state.sessions.get(SID).projections = { workingDirectory: sub }
  const opened = await read('한글 문서.md')
  assert.deepEqual(await opened.json(), { text: '# 하위 폴더 문서' })
  const scoped = await read('dsh-resource://file/session/' + SID + '/' + encodeURIComponent('한글 문서.md'))
  assert.deepEqual(await scoped.json(), { text })
  const child = 'session-child'
  const subagent = 'sub~' + SID + '~' + child + '~continuable'
  const childPreview = await fetch(base + '/h/api/sessions/' + subagent + '/document', {
    method: 'POST', headers: asTunnel({ origin: PUBLIC, 'content-type': 'application/json' }),
    body: JSON.stringify({ href: 'dsh-resource://file/session/' + child + '/' + encodeURIComponent('한글 문서.md') }),
  })
  assert.deepEqual(await childPreview.json(), { text })
})

test('malformed WebSocket watch frames and bad percent-encoded routes do not crash the gateway', async (t) => {
  const { base, port } = await setup(t)
  const badPct = await fetch(`${base}/h/api/sessions/%E0%A4%A/history`, { headers: asTunnel() })
  assert.equal(badPct.status, 400)

  const ws = new WebSocket(`ws://127.0.0.1:${port}/h/live`, { headers: { ...asTunnel(), origin: PUBLIC } })
  t.after(() => ws.terminate())
  const frames = []
  ws.on('message', (buf) => frames.push(JSON.parse(buf.toString())))
  await new Promise((resolve) => ws.once('open', resolve))
  ws.send(JSON.stringify({ type: 'watch', sessionId: null }))
  ws.send(JSON.stringify({ type: 'hello', v: 1, watch: { '': 0 } }))
  ws.send(JSON.stringify({ type: 'ping', at: 42 }))
  for (let i = 0; i < 40 && !frames.some((f) => f.type === 'pong'); i += 1) await new Promise((r) => setTimeout(r, 25))
  assert.ok(frames.some((f) => f.type === 'error' && f.code === 'watch/bad-session'))
  assert.ok(frames.some((f) => f.type === 'pong' && f.at === 42))
})
