import assert from 'node:assert/strict'
import test from 'node:test'
import { createSorter } from '../src/client/sorter.js'
import { loadSettings, saveSettings } from '../src/client/modes.js'

function world({ writable = true, saved = {}, created } = {}) {
  const state = {
    workspaces: {
      items: [
        { workspaceId: 'w1', sessionIds: ['a', 'b', 'c'] },
        { workspaceId: 'w2', sessionIds: ['x', 'y'] },
      ],
      pinnedSessionIds: [],
      archivedSessionIds: [],
    },
    sessions: {
      byId: {
        a: { updatedAt: 1, title: '다' }, b: { updatedAt: 3, title: '가' }, c: { updatedAt: 2, title: '나' },
        x: { updatedAt: 5 }, y: { updatedAt: 4 },
      },
    },
  }
  const writes = []
  let stored = { ...saved }
  let changes = 0
  const sorter = createSorter({
    loadSettings: () => stored,
    saveSettings: next => { stored = next },
    readSnapshots: () => state,
    writeOrder: (id, order) => { if (!writable) return false; writes.push([id, order]); return true },
    ...(created === undefined ? {} : { created }),
    onChange: () => { changes += 1 },
  })
  return { state, writes, sorter, stored: () => stored, changes: () => changes }
}

const UPDATED = { by: 'updated', direction: 'desc' }

test('기준을 고르면 그 작업 공간만 그 기준으로 쓰고 기억한다', () => {
  const w = world()
  assert.equal(w.sorter.choose('w1', 'updated'), true)
  assert.deepEqual(w.writes, [['w1', ['b', 'c', 'a']]])
  assert.deepEqual(w.sorter.setting('w1'), UPDATED)
  assert.equal(w.sorter.isOn('w2'), false)
  assert.deepEqual(w.stored(), { w1: UPDATED })
})

test('이름을 고르면 가나다순으로 시작하고, 방향을 바꾸면 거꾸로 쓴다', () => {
  const w = world()
  w.sorter.choose('w1', 'title')
  assert.deepEqual(w.writes.at(-1), ['w1', ['b', 'c', 'a']])
  assert.equal(w.sorter.setting('w1').direction, 'asc')
  w.sorter.setDirection('w1', 'desc')
  assert.deepEqual(w.writes.at(-1), ['w1', ['a', 'c', 'b']])
  assert.deepEqual(w.stored(), { w1: { by: 'title', direction: 'desc' } })
})

test('같은 기준을 다시 골라도 방향은 그대로 두고 다시 쓰지 않는다', () => {
  const w = world()
  w.sorter.choose('w1', 'updated')
  w.sorter.setDirection('w1', 'asc')
  const count = w.writes.length
  w.sorter.choose('w1', 'updated')
  assert.equal(w.sorter.setting('w1').direction, 'asc')
  assert.equal(w.writes.length, count)
})

test('사용자 지정 순서를 고르면 기억을 지우고 더는 다시 맞추지 않는다', () => {
  const w = world()
  w.sorter.choose('w1', 'updated')
  w.sorter.choose('w1', 'manual')
  assert.equal(w.sorter.isOn('w1'), false)
  assert.deepEqual(w.stored(), {})
  w.state.sessions.byId.a.updatedAt = 99
  w.sorter.refresh()
  assert.equal(w.writes.length, 1)
})

test('사용자 지정 순서인 작업 공간은 방향을 바꿀 수 없다', () => {
  const w = world()
  assert.equal(w.sorter.setDirection('w1', 'asc'), false)
  assert.equal(w.writes.length, 0)
})

test('앱 저장소에 쓸 수 없으면 고른 기준을 받아들이지 않고 예전 설정을 지킨다', () => {
  const w = world({ writable: false })
  assert.equal(w.sorter.choose('w1', 'updated'), false)
  assert.equal(w.sorter.isOn('w1'), false)
  assert.deepEqual(w.stored(), {})
  const kept = world({ writable: false, saved: { w1: UPDATED } })
  assert.equal(kept.sorter.choose('w1', 'title'), false)
  assert.deepEqual(kept.sorter.setting('w1'), UPDATED)
})

test('목록이 바뀌어 순서가 달라지면 기준을 고른 작업 공간만 다시 쓴다', () => {
  const w = world()
  w.sorter.choose('w1', 'updated')
  w.sorter.refresh()
  assert.equal(w.writes.length, 1, '바뀐 게 없으면 쓰지 않는다')
  w.state.sessions.byId.a.updatedAt = 99
  w.sorter.refresh()
  assert.deepEqual(w.writes.at(-1), ['w1', ['a', 'b', 'c']])
  assert.equal(w.writes.some(([id]) => id === 'w2'), false)
})

test('저장된 설정을 이어받고, 없어진 작업 공간은 기억에서 지운다', () => {
  const w = world({ saved: { w1: UPDATED, gone: UPDATED } })
  w.sorter.refresh()
  assert.deepEqual(w.writes, [['w1', ['b', 'c', 'a']]])
  assert.deepEqual(w.stored(), { w1: UPDATED })
})

test('작업 공간 목록이 아직 비어 있으면 기억을 지우지 않는다', () => {
  const w = world({ saved: { w1: UPDATED } })
  w.state.workspaces.items = []
  w.sorter.refresh()
  assert.deepEqual(w.stored(), { w1: UPDATED })
})

test('정렬 중인 작업 공간을 손으로 옮겼다고 알리면 사용자 지정 순서로 돌리고, 다른 작업 공간은 그대로 둔다', () => {
  const w = world()
  w.sorter.choose('w1', 'updated')
  assert.equal(w.sorter.noteManualOrder('w2'), false)
  assert.equal(w.sorter.noteManualOrder('w1'), true)
  assert.equal(w.sorter.isOn('w1'), false)
  w.state.sessions.byId.a.updatedAt = 99
  w.sorter.refresh()
  assert.equal(w.writes.length, 1)
})

test('세션 요약이 아직 다 채워지지 않은 작업 공간은 순서를 덮어쓰지 않는다', () => {
  const w = world({ saved: { w1: UPDATED } })
  delete w.state.sessions.byId.c
  w.sorter.refresh()
  assert.equal(w.writes.length, 0)
  w.state.sessions.byId.c = { updatedAt: 2 }
  w.sorter.refresh()
  assert.deepEqual(w.writes, [['w1', ['b', 'c', 'a']]])
})

test('생성 날짜는 생성 시각이 준비될 때까지 기다렸다가 쓴다', () => {
  let ready = false
  const created = { ensure: () => (ready ? 'ready' : 'pending'), times: () => ({ a: 300, b: 100, c: 200 }) }
  const w = world({ created })
  assert.equal(w.sorter.choose('w1', 'created'), true, '기다리는 동안에도 고른 기준은 기억한다')
  assert.equal(w.writes.length, 0)
  assert.deepEqual(w.stored(), { w1: { by: 'created', direction: 'desc' } })
  ready = true
  w.sorter.refresh()
  assert.deepEqual(w.writes, [['w1', ['a', 'c', 'b']]])
})

test('설정은 JSON으로 저장·복원하고, 0.1.0의 켜짐 목록은 마지막 업데이트·내림차순으로 읽는다', () => {
  const box = new Map()
  const storage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => { box.set(k, v) } }
  assert.deepEqual(loadSettings(storage), {})
  box.set('lyngmn.dsh-workspace-sort.v1', '["w1"]')
  assert.deepEqual(loadSettings(storage), { w1: UPDATED })
  assert.equal(saveSettings(storage, { w2: { by: 'title', direction: 'asc' } }), true)
  assert.deepEqual(loadSettings(storage), { w2: { by: 'title', direction: 'asc' } }, 'v2가 있으면 v1은 보지 않는다')
  box.set('lyngmn.dsh-workspace-sort.v2', JSON.stringify({ w3: { by: 'weird' }, w4: { by: 'created', direction: 'sideways' } }))
  assert.deepEqual(loadSettings(storage), { w4: { by: 'created', direction: 'desc' } }, '모르는 기준은 버리고 이상한 방향은 기본값')
  box.set('lyngmn.dsh-workspace-sort.v2', '{broken')
  assert.deepEqual(loadSettings(storage), {})
  assert.equal(saveSettings({ setItem() { throw new Error('blocked') } }, {}), false)
})
