import assert from 'node:assert/strict'
import { test } from 'node:test'
import { tableHeaderOf, tableCells } from '../web/src/lib/markdown-table.js'
import { pendingMessages } from '../web/src/store.js'

test('tables recognize matching headers, alignments and literal pipes', () => {
  assert.deepEqual(tableHeaderOf('| 항목 | 모델 |', '| :--- | ---: |'), {
    cells: ['항목', '모델'], align: ['left', 'right'],
  })
  assert.equal(tableHeaderOf('| 하나 | 둘 |', '| --- |'), null)
  assert.deepEqual(tableCells('| a\\|b | CODE |'.replace('CODE', String.fromCharCode(96) + 'c|d' + String.fromCharCode(96))), [
    'a|b', String.fromCharCode(96) + 'c|d' + String.fromCharCode(96),
  ])
})

test('accepted inputs with equal text stay separate and committed IDs disappear from pending', () => {
  const items = [{ kind: 'user', requestId: 'first', text: '같은 글' }]
  const activity = { queue: [
    { id: 'one', requestId: 'first', placement: 'steering', text: '같은 글' },
    { id: 'two', requestId: 'second', placement: 'steering', text: '같은 글' },
    { id: 'three', placement: 'queued', text: '같은 글' },
  ] }
  assert.deepEqual(pendingMessages({ items, activity }).map(({ id }) => id), ['two', 'three'])
})
