import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createFakeDsh } from './support/fake-dsh.js'
import { DshClient } from '../server/dsh/client.js'
import { DshApi } from '../server/dsh/api.js'
import { Hub } from '../server/gateway/hub.js'

const quiet = { info() {}, warn() {} }
const SID = 'session-a'

function userEvent(text) {
  return ['user/message', { source: { kind: 'user' }, content: [{ type: 'text', text }] }]
}
function replyEvent(text, turn = 1) {
  return ['assistant/message', { turn, message: { content: [{ type: 'text', text }] } }]
}

function phone() {
  const frames = []
  const waiters = []
  return {
    frames,
    send(frame) {
      frames.push(frame)
      for (const w of waiters.splice(0)) w()
    },
    async waitFor(pred, ms = 3000) {
      const deadline = Date.now() + ms
      for (;;) {
        const hit = frames.find(pred)
        if (hit) return hit
        if (Date.now() > deadline) throw new Error(`timed out; got ${JSON.stringify(frames.map((f) => f.type))}`)
        await new Promise((resolve) => {
          waiters.push(resolve)
          setTimeout(resolve, 50)
        })
      }
    },
    of(type) {
      return frames.filter((f) => f.type === type)
    },
  }
}

async function setup(t, { events = [], workspaces = [] } = {}) {
  const dsh = await createFakeDsh({ sessions: [{ sessionId: SID, cwd: '/home/user/proj', title: '테스트' }], workspaces })
  for (const [type, data] of events) dsh.pushEvent(SID, type, data)
  const client = new DshClient({ upstreamUrl: () => dsh.url, logger: quiet, backoff: () => 20 })
  const api = new DshApi(client)
  const hub = new Hub({ api, logger: quiet, idleFollowMs: 50 })
  hub.start()
  const connected = new Promise((resolve) => client.once('generation', resolve))
  client.start()
  await connected
  t.after(async () => {
    hub.stop()
    client.stop()
    await dsh.close()
  })
  return { dsh, client, api, hub }
}

test('a new phone gets status, sessions and pending, then history on watch', async (t) => {
  const { hub } = await setup(t, { events: [userEvent('안녕'), ['step/start', {}], replyEvent('반가워요')] })
  const p = phone()
  const handle = hub.connect(p)
  await p.waitFor((f) => f.type === 'sessions')
  assert.equal(p.of('status')[0].upstream, 'connected')
  assert.deepEqual(p.of('pending')[0].items, [])
  assert.equal(p.of('sessions').at(-1).rows[0].title, '테스트')
  await handle.watch(SID, null)
  const items = p.of('items')[0]
  assert.equal(items.reset, true)
  assert.deepEqual(items.items.map((i) => i.kind), ['user', 'assistant'])
})

test('live events reach watchers; resume sends only what the phone lacks', async (t) => {
  const { dsh, hub } = await setup(t, { events: [userEvent('하나'), replyEvent('둘')] })
  const p = phone()
  const handle = hub.connect(p)
  await handle.watch(SID, null)
  const last = p.of('items')[0].items.at(-1).seq
  dsh.pushEvent(SID, ...replyEvent('셋', 2))
  const live = await p.waitFor((f) => f.type === 'items' && f.items[0]?.text === '셋')
  assert.equal(live.reset, false)
  handle.close()

  dsh.pushEvent(SID, ...replyEvent('넷', 3))
  const again = phone()
  const h2 = hub.connect(again)
  await new Promise((r) => setTimeout(r, 100))
  await h2.watch(SID, last)
  const resumed = again.of('items')[0]
  assert.equal(resumed.reset, false)
  assert.deepEqual(resumed.items.map((i) => i.text), ['셋', '넷'])
})

test('a cursor older than the cache is filled from Host history', async (t) => {
  const events = []
  for (let i = 0; i < 30; i += 1) events.push(userEvent(`q${String(i)}`), replyEvent(`a${String(i)}`, i))
  const { hub } = await setup(t, { events })
  const p = phone()
  const handle = hub.connect(p)
  await handle.watch(SID, 9)
  const frames = p.of('items')
  assert.equal(frames[0].reset, false)
  const seqs = frames.flatMap((f) => f.items.map((i) => i.seq))
  assert.equal(seqs[0], 10)
  assert.equal(seqs.at(-1), 59)
  assert.equal(new Set(seqs).size, seqs.length)
})

test('streaming text arrives as coalesced deltas and ends cleanly', async (t) => {
  const { dsh, hub } = await setup(t)
  const p = phone()
  const handle = hub.connect(p)
  await handle.watch(SID, null)
  dsh.pushStream(SID, { type: 'start', attemptId: 'a1' })
  for (const piece of ['안', '녕', '하세요']) dsh.pushStream(SID, { type: 'chunk', attemptId: 'a1', chunk: { type: 'text-delta', text: piece } })
  const first = await p.waitFor((f) => f.type === 'stream')
  assert.equal(first.textAt, 0)
  assert.equal(first.text, '안녕하세요')
  dsh.pushStream(SID, { type: 'chunk', attemptId: 'a1', chunk: { type: 'text-delta', text: '!' } })
  dsh.pushStream(SID, { type: 'end', attemptId: 'a1', outcome: { kind: 'committed', seq: 1 } })
  await p.waitFor((f) => f.type === 'streamEnd')
  const deltas = p.of('stream')
  assert.equal(deltas.at(-1).textAt, 5)
  assert.equal(deltas.at(-1).text, '!')
})

test('approvals become pending, notify once, and are answered only through answer()', async (t) => {
  const { dsh, hub } = await setup(t)
  const notes = []
  hub.on('notify', (n) => notes.push(n))
  const p = phone()
  hub.connect(p)
  const frame = dsh.waterfall({ event: 'approval/request', agentId: SID, request: { toolName: 'write', callId: 'c1', reason: '폴더 밖 쓰기' } })
  const pending = await p.waitFor((f) => f.type === 'pending' && f.items.length === 1)
  assert.equal(pending.items[0].kind, 'approval')
  assert.equal(pending.items[0].reason, '폴더 밖 쓰기')
  assert.equal(dsh.state.answers.length, 0)
  assert.equal(notes.length, 1)
  assert.equal(notes[0].kind, 'approval')

  await hub.answer(frame.eventId, { decision: 'reject' })
  assert.deepEqual(dsh.state.answers, [{ eventId: frame.eventId, value: 'rejected' }])
  assert.deepEqual(hub.pendingList(), [])
  await assert.rejects(hub.answer(frame.eventId, { decision: 'allow' }), { code: 'answer/gone' })
})

test('after the Host connection drops, pending is rebuilt without a second notification and watchers catch up', async (t) => {
  const { dsh, client, hub } = await setup(t, { events: [userEvent('처음')] })
  const notes = []
  hub.on('notify', (n) => notes.push(n))
  const p = phone()
  const handle = hub.connect(p)
  await handle.watch(SID, null)
  dsh.waterfall({ event: 'approval/request', agentId: SID, request: { toolName: 'bash', callId: 'c9' } })
  await p.waitFor((f) => f.type === 'pending' && f.items.length === 1)

  const reconnected = new Promise((resolve) => client.once('generation', resolve))
  dsh.dropSockets()
  dsh.pushEvent(SID, ...replyEvent('끊긴 사이'))
  await reconnected
  await p.waitFor((f) => f.type === 'items' && f.items.some((i) => i.text === '끊긴 사이'))
  await p.waitFor((f) => f.type === 'pending' && f.items.length === 1 && p.frames.indexOf(f) > 3)
  assert.equal(notes.filter((n) => n.kind === 'approval').length, 1)
  const texts = p.of('items').flatMap((f) => f.items.map((i) => i.text))
  assert.equal(texts.filter((x) => x === '처음').length, 1)
})

test('a session that stops running sends a turn-end notification', async (t) => {
  const { dsh, hub } = await setup(t)
  const notes = []
  hub.on('notify', (n) => notes.push(n))
  const p = phone()
  hub.connect(p)
  await p.waitFor((f) => f.type === 'sessions')
  dsh.setRunning(SID, true)
  const running = await p.waitFor((f) => f.type === 'sessions' && f.rows[0].running)
  dsh.setRunning(SID, false)
  await p.waitFor((f) => f.type === 'sessions' && !f.rows[0].running && p.frames.indexOf(f) > p.frames.indexOf(running))
  assert.deepEqual(notes.map((n) => n.kind), ['turnEnd'])
})

test('prompt checks text and passes the mode through', async (t) => {
  const { dsh, hub } = await setup(t)
  assert.throws(() => hub.prompt(SID, '   '), { code: 'prompt/empty' })
  await hub.prompt(SID, '이어서 해 줘', 'steer')
  assert.equal(dsh.state.prompts[0].mode, 'steer')
  assert.equal(dsh.state.prompts[0].content[0].text, '이어서 해 줘')
})


test('phones receive workspace renames while connected and get the latest name after reconnect', async (t) => {
  const { hub, dsh } = await setup(t, { workspaces: [{
    workspaceId: 'ws-1', path: '/home/user/proj', title: '이전 이름', sessionIds: [SID],
  }] })
  const p = phone()
  hub.connect(p)
  await p.waitFor((f) => f.type === 'workspaces' && f.items[0]?.title === '이전 이름')
  dsh.renameWorkspace('ws-1', '바뀐 이름')
  assert.deepEqual((await p.waitFor((f) => f.type === 'workspaces' && f.items[0]?.title === '바뀐 이름')).items[0], {
    id: 'ws-1', path: '/home/user/proj', title: '바뀐 이름', sessionIds: [SID],
  })
  dsh.dropSockets()
  dsh.renameWorkspace('ws-1', '다시 바뀐 이름')
  await p.waitFor((f) => f.type === 'workspaces' && f.items[0]?.title === '다시 바뀐 이름')
})

test('a new phone session appears in the live list before its first prompt', async (t) => {
  const { hub } = await setup(t, { workspaces: [{
    workspaceId: 'ws-1', path: '/home/user/proj', title: '프로젝트', sessionIds: [SID],
  }] })
  const p = phone()
  hub.connect(p)
  await p.waitFor((f) => f.type === 'sessions')
  const id = await hub.createSession({ workspaceId: 'ws-1' })
  const f = await p.waitFor((frame) => frame.type === 'sessions' && frame.rows.some((r) => r.id === id))
  assert.equal(f.rows.find((r) => r.id === id).blank, true)
  await p.waitFor((frame) => frame.type === 'workspaces' && frame.items[0].sessionIds.includes(id))
})

test('the phone receives queued and steering prompts while approval or a plan review is pending', async (t) => {
  const { dsh, hub } = await setup(t)
  const p = phone()
  const handle = hub.connect(p)
  await handle.watch(SID, null)
  dsh.setRunning(SID, true)
  dsh.waterfall({ event: 'approval/request', agentId: SID, request: { toolName: 'write', callId: 'approval' } })
  dsh.waterfall({ event: 'user-questions/request', agentId: SID, request: { questions: [{ id: 'plan', options: ['Accept', 'Revise'], intent: { kind: 'plan-review', approve: 'Accept' } }] } })
  await p.waitFor((f) => f.type === 'pending' && f.items.length === 2)
  const first = '00000000-0000-4000-8000-000000000001'
  const second = '00000000-0000-4000-8000-000000000002'
  const accepted = await hub.prompt(SID, '같은 글', 'queue', first)
  assert.equal(accepted.activity.queue[0].requestId, first)
  await hub.prompt(SID, '같은 글', 'steer', second)
  const waiting = await p.waitFor((f) => f.type === 'activity' && f.activity.queue.length === 2)
  assert.deepEqual(waiting.activity.queue.map((item) => [item.placement, item.requestId]), [['queued', first], ['steering', second]])
  assert.deepEqual(dsh.state.answers, [])
  handle.close()

  const resumed = phone()
  const newHandle = hub.connect(resumed)
  await newHandle.watch(SID, null)
  await resumed.waitFor((f) => f.type === 'activity' && f.activity.queue.length === 2)
  dsh.pushEvent(SID, 'user/message', { source: { kind: 'user', rpcId: second }, content: [{ type: 'text', text: '같은 글' }] })
  await resumed.waitFor((f) => f.type === 'items' && f.items.some((item) => item.requestId === second))
  await resumed.waitFor((f) => f.type === 'activity' && f.activity.queue.length === 1)
})

test('a waiting message can be edited, steered or removed from the phone', async (t) => {
  const { dsh, hub } = await setup(t)
  const p = phone()
  const handle = hub.connect(p)
  await handle.watch(SID, null)
  dsh.setRunning(SID, true)
  const first = '00000000-0000-4000-8000-000000000011'
  const second = '00000000-0000-4000-8000-000000000012'
  await hub.prompt(SID, '첫 번째', 'queue', first)
  const queued = (await hub.prompt(SID, '두 번째', 'queue', second)).activity.queue
  assert.deepEqual(queued.map((item) => item.placement), ['queued', 'queued'])

  const edited = await hub.updateQueue(SID, queued[0].id, 'edit', '고친 글')
  assert.equal(edited.activity.queue[0].text, '고친 글')
  assert.deepEqual(dsh.state.queueUpdates.at(-1).action, { kind: 'edit', content: [{ type: 'text', text: '고친 글' }] })

  const steered = await hub.updateQueue(SID, queued[0].id, 'steer')
  assert.deepEqual(steered.activity.queue.map((item) => item.placement), ['steering', 'queued'])

  const removed = await hub.updateQueue(SID, queued[1].id, 'remove')
  assert.deepEqual(removed.activity.queue.map((item) => item.id), [queued[0].id])
  handle.close()
})

test('queue changes refuse what DSH cannot do and say why', async (t) => {
  const { dsh, hub } = await setup(t)
  dsh.setRunning(SID, true)
  const { activity } = await hub.prompt(SID, '기다리는 글', 'queue', '00000000-0000-4000-8000-000000000021')
  const id = activity.queue[0].id

  await assert.rejects(hub.updateQueue(SID, 'missing', 'steer'), (e) => e.code === 'queue/gone' && e.status === 409)
  await assert.rejects(hub.updateQueue(SID, id, 'edit', '   '), (e) => e.code === 'queue/empty')
  await assert.rejects(hub.updateQueue(SID, id, 'edit', 'x'.repeat(100_001)), (e) => e.code === 'prompt/too-long')
  await assert.rejects(hub.updateQueue(SID, id, 'delete'), (e) => e.code === 'queue/bad-action')
  await assert.rejects(hub.updateQueue(SID, '', 'remove'), (e) => e.code === 'queue/bad-item')
  await assert.rejects(hub.updateQueue('sub~a~b~c', id, 'remove'), (e) => e.code === 'queue/view-only')

  dsh.setRunning(SID, false)
  await assert.rejects(hub.updateQueue(SID, id, 'steer'), (e) => e.code === 'queue/steer-unavailable' && e.status === 409)
  // Only the calls DSH should see reached it.
  assert.deepEqual(dsh.state.queueUpdates.map((u) => u.action.kind), ['steer', 'steer'])
})

test('a refusal DSH returns as a value is treated like a thrown one', async (t) => {
  const { hub, api } = await setup(t)
  api.client.rpc = async () => ({ error: { code: 'session/steer-unavailable', message: 'not running' } })
  await assert.rejects(hub.updateQueue(SID, 'item', 'steer'), (e) => e.code === 'queue/steer-unavailable' && e.status === 409)
})

test('opening a session mid-stream restores the complete reasoning prefix before subsequent deltas', async (t) => {
  const { dsh, hub } = await setup(t)
  const reasoning = '긴 생각 '.repeat(1200)
  dsh.setAssistantBaseline(SID, { attemptId: 'live-answer', stream: [
    { type: 'reasoning-chunks', time0: 1, index: 0, dt: [1], texts: [reasoning, '이전 끝'] },
  ] })
  const p = phone()
  const handle = hub.connect(p)
  await handle.watch(SID, null)
  const first = await p.waitFor((f) => f.type === 'stream')
  assert.equal(first.reasoningAt, 0)
  assert.equal(first.reasoning, reasoning + '이전 끝')
  dsh.pushStream(SID, { type: 'chunk', attemptId: 'live-answer', chunk: { type: 'reasoning-delta', index: 0, text: '새 내용' } })
  const next = await p.waitFor((f) => f.type === 'stream' && f.reasoningAt > 0)
  assert.equal(next.reasoningAt, (reasoning + '이전 끝').length)
  assert.equal(next.reasoning, '새 내용')
})
