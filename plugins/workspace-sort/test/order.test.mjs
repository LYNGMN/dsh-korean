import assert from 'node:assert/strict'
import test from 'node:test'
import { sameOrder, sortOrder } from '../src/client/order.js'

const byId = {
  a: { updatedAt: 100, title: '배포 요청' },
  b: { updatedAt: 300, title: '가나다 정리' },
  c: { updatedAt: 200, title: 'Cloudflare 설정' },
  d: { updatedAt: 200, title: '' },
}
const createdAt = { a: 30, b: 10, c: 20 }

test('마지막 업데이트 내림차순이 기본이고, 같으면 id로 가른다', () => {
  assert.deepEqual(sortOrder(['a', 'b', 'c'], byId), ['b', 'c', 'a'])
  assert.deepEqual(sortOrder(['d', 'c'], byId), ['c', 'd'])
})

test('오름차순은 오래된 것이 위로 온다', () => {
  assert.deepEqual(sortOrder(['a', 'b', 'c'], byId, { by: 'updated', direction: 'asc' }), ['a', 'c', 'b'])
})

test('생성 날짜로 정렬하고, 생성 시각을 모르는 세션은 맨 뒤에 둔다', () => {
  assert.deepEqual(sortOrder(['a', 'b', 'c', 'd'], byId, { by: 'created', createdAt }), ['a', 'c', 'b', 'd'])
  assert.deepEqual(sortOrder(['a', 'b', 'c', 'd'], byId, { by: 'created', direction: 'asc', createdAt }), ['b', 'c', 'a', 'd'])
})

test('이름은 한국어 정렬 규칙으로 가나다순(한글 다음 영문)이고, 제목이 없는 세션은 맨 뒤에 둔다', () => {
  assert.deepEqual(sortOrder(['a', 'b', 'c', 'd'], byId, { by: 'title' }), ['b', 'a', 'c', 'd'])
  assert.deepEqual(sortOrder(['a', 'b', 'c', 'd'], byId, { by: 'title', direction: 'desc' }), ['c', 'a', 'b', 'd'])
})

test('이름의 숫자는 자릿수가 아니라 값으로 비교한다', () => {
  const rows = { x: { updatedAt: 1, title: '작업 10' }, y: { updatedAt: 1, title: '작업 9' } }
  assert.deepEqual(sortOrder(['x', 'y'], rows, { by: 'title' }), ['y', 'x'])
})

test('고정한 세션은 맨 위, 보관한 세션은 맨 아래에 둔다(어느 기준이든)', () => {
  const options = { pinnedSessionIds: ['a'], archivedSessionIds: ['b'] }
  assert.deepEqual(sortOrder(['a', 'b', 'c'], byId, options), ['a', 'c', 'b'])
  assert.deepEqual(sortOrder(['a', 'b', 'c'], byId, { ...options, by: 'title', direction: 'desc' }), ['a', 'c', 'b'])
})

test('요약이 아직 없는 세션은 건너뛰고, 시각이 숫자가 아니면 모르는 값으로 맨 뒤에 둔다', () => {
  assert.deepEqual(sortOrder(['x', 'e', 'a'], { ...byId, e: { updatedAt: 'n/a' } }), ['a', 'e'])
})

test('sameOrder는 길이와 순서를 모두 본다', () => {
  assert.equal(sameOrder(['a', 'b'], ['a', 'b']), true)
  assert.equal(sameOrder(['a', 'b'], ['b', 'a']), false)
  assert.equal(sameOrder(['a'], ['a', 'b']), false)
  assert.equal(sameOrder(undefined, ['a']), false)
})
