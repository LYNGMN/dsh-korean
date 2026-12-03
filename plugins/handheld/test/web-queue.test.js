import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canSteer, changeQueue, editable, queuedOf, steerBlocked, steeringOf } from '../web/src/lib/queue.js'

test('queued and steering messages are separated, and only queued items show a steer action', () => {
  const messages = [
    { id: 'a', placement: 'queued', text: '하나', attachments: 0 },
    { id: 'b', placement: 'steering', text: '둘', attachments: 0 },
  ]
  assert.deepEqual(queuedOf(messages).map((m) => m.id), ['a'])
  assert.deepEqual(steeringOf(messages).map((m) => m.id), ['b'])
  assert.equal(canSteer(messages[0]), true)
  assert.equal(canSteer(messages[1]), false)
})

test('both queued and steering text-only messages can be edited; attachment or blank messages cannot', () => {
  assert.equal(editable({ placement: 'queued', text: '글', attachments: 0 }), true)
  assert.equal(editable({ placement: 'steering', text: '끼어들기 글', attachments: 0 }), true)
  assert.equal(editable({ placement: 'steering', text: '글', attachments: 1 }), false)
  assert.equal(editable({ placement: 'queued', text: '  ', attachments: 0 }), false)
})

test('steering explains itself when the agent is not running', () => {
  assert.equal(steerBlocked(true), null)
  assert.equal(steerBlocked(false), 'queue.steerOff')
})

test('changeQueue posts the action to the item and returns the fresh activity', async () => {
  const calls = []
  const api = async (path, options) => { calls.push([path, options]); return { ok: true, activity: { queue: [] } } }
  const sessionPath = (id) => `/sessions/${encodeURIComponent(id)}`
  assert.deepEqual(await changeQueue(api, sessionPath, 's 1', 'item/1', 'steer'), { queue: [] })
  assert.deepEqual(calls[0], ['/sessions/s%201/queue/item%2F1', { method: 'POST', body: { action: 'steer' } }])
  await changeQueue(api, sessionPath, 's', 'i', 'edit', '고친 글')
  assert.deepEqual(calls[1][1].body, { action: 'edit', text: '고친 글' })
  assert.equal(await changeQueue(async () => ({ ok: true }), sessionPath, 's', 'i', 'remove'), null)
})
