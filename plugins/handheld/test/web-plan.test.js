import { test } from 'node:test'
import assert from 'node:assert/strict'
import { feedOf, mergeItems } from '../web/src/store.js'

test('a live reconnect can replace the message window without losing the newest plan or checklist', () => {
  const feed = feedOf('test-plan-reconnect')
  const plan = { kind: 'plan', seq: 5, markdown: '# 새 계획' }
  const checklist = { kind: 'checklist', seq: 6, todos: [{ content: '계획 확인', status: 'pending' }] }
  mergeItems(feed, [{ kind: 'tool', seq: 5, plan }, checklist])
  mergeItems(feed, [{ kind: 'user', seq: 30, text: '다음 일' }], { reset: true })
  mergeItems(feed, [
    { kind: 'plan', seq: 2, markdown: '# 예전 계획' },
    { kind: 'checklist', seq: 3, todos: [] },
  ])
  assert.deepEqual(feed.plan, plan)
  assert.deepEqual(feed.checklist, checklist)
})
