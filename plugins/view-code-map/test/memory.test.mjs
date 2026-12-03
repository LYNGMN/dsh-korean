import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { buildMentalModel, createMemoryStore, hasSensitiveToken, summarizeReadme } from '../lib/memory.js'

test('기억 저장소는 결정·주의점·사실을 로컬에 저장하고 관련 질의로 회상한다', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'code-map-mem-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = createMemoryStore(dir)
  const root = '/repos/sample'

  const first = await store.add(root, { kind: 'caution', text: '로그인 토큰 검증은 임의로 바꾸지 마세요.', files: ['src/auth/verify.js'], source: 'user' })
  assert.equal(first.added, true)
  const dup = await store.add(root, { kind: 'caution', text: '로그인 토큰 검증은 임의로 바꾸지 마세요.', files: ['src/auth/verify.js'] })
  assert.equal(dup.added, false)
  await store.add(root, { kind: 'decision', text: '결제 실패 로그는 metrics에 남깁니다.', files: ['src/pay/log.js'], source: 'agent' })

  const all = await store.list(root)
  assert.equal(all.length, 2)

  const byFile = await store.recall(root, { query: '아무 말', files: ['src/auth/verify.js'] })
  assert.equal(byFile[0].kind, 'caution')
  assert.match(byFile[0].text, /로그인 토큰/)

  const byKorean = await store.recall(root, { query: '결제 로그 확인해 줘' })
  assert.equal(byKorean[0].kind, 'decision')

  const removed = await store.remove(root, first.note.id)
  assert.equal(removed.removed, true)
  assert.equal((await store.list(root)).length, 1)
})

test('Mental Model은 README 요약·주요 영역·중심 파일·기억 하이라이트를 묶는다', () => {
  const readme = '# Sample\n\n> 배지\n\n이 저장소는 결제와 로그인 흐름을 처리하는 백엔드입니다.\n\n## 설치'
  assert.equal(summarizeReadme(readme), '이 저장소는 결제와 로그인 흐름을 처리하는 백엔드입니다.')

  const model = buildMentalModel({
    readmeText: readme,
    trackedFiles: ['src/a.js', 'src/b.js', 'test/a.test.js', 'docs/guide.md', 'README.md'],
    hubs: [{ file: 'src/a.js', name: 'run', refs: 5, line: 10 }],
    notes: [
      { id: '1', kind: 'caution', text: 'a.js 주의' },
      { id: '2', kind: 'fact', text: '단순 사실' },
    ],
  })
  assert.equal(model.totalFiles, 5)
  assert.equal(model.areas[0].path, 'src')
  assert.equal(model.areas[0].role, '핵심 동작 코드')
  assert.equal(model.hubs.length, 1)
  assert.equal(model.highlights.length, 1)
  assert.equal(model.highlights[0].id, '1')
})

test('기억 저장소는 민감 토큰·잘못된 종류·안전하지 않은 파일 경로를 거부하고 1글자 질의를 전부 반환하지 않는다', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'code-map-mem-sec-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = createMemoryStore(dir)
  const root = '/repos/sec'

  assert.equal(hasSensitiveToken('결제 토큰 검증 규칙은 바꾸지 마세요.'), false)
  assert.equal(hasSensitiveToken('key=sk-proj-1234567890abcdef'), true)
  assert.equal(hasSensitiveToken('ghp_12345678901234567890'), true)

  await assert.rejects(() => store.add(root, { kind: 'caution', text: 'Bearer abcdefghijklmnopqrstuv' }), { code: 'sensitive-content' })
  await assert.rejects(() => store.add(root, { kind: 'unknown', text: '정상 메모' }), { code: 'invalid-input' })
  await assert.rejects(() => store.add(root, { kind: 'fact', text: '경로 탈출', files: ['../../etc/passwd'] }), { code: 'invalid-input' })
  await assert.rejects(() => store.add(root, { kind: 'fact', text: '비밀 파일', files: ['.env'] }), { code: 'invalid-input' })

  const saved = await store.add(root, { kind: 'caution', text: '토큰 검증 순서 유지', files: ['./src/auth.js'] })
  assert.deepEqual(saved.note.files, ['src/auth.js'])
  assert.deepEqual(await store.recall(root, { query: 'a' }), [])
  assert.equal((await store.recall(root, { query: '' })).length, 1)
})

async function recallStore(t) {
  const dir = mkdtempSync(join(tmpdir(), 'code-map-mem-recall-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = createMemoryStore(dir)
  const root = '/repos/recall'
  await store.add(root, { kind: 'caution', text: '설정 파일은 직접 고치지 말고 스크립트로 만드세요.', files: ['config/app.json'] })
  await store.add(root, { kind: 'decision', text: '결제 실패 로그는 30일 동안 보관합니다.', files: ['lib/pay/log.js'] })
  const texts = async options => (await store.recall(root, options)).map(note => note.kind)
  return { texts }
}

test('요청에 흔한 낱말만 겹치는 기억은 자동으로 꺼내지 않는다', async t => {
  const { texts } = await recallStore(t)
  for (const query of [
    '이 파일이 뭐 하는지 설명해 줘',
    '설정 화면 버튼 수정해 줘',
    '코드 확인하고 문제 있으면 고쳐 주세요',
    'lib/index.js 고쳐 줘',
    'please fix this file',
    '설정 화면 고도화하세요',
    '이 파일 보완해야 한다',
  ]) {
    assert.deepEqual(await texts({ query, auto: true }), [], query)
  }
})

test('요청의 고유한 낱말이나 파일 이름이 맞는 기억은 그대로 꺼낸다', async t => {
  const { texts } = await recallStore(t)
  assert.deepEqual(await texts({ query: '결제 로그 확인해 줘', auto: true }), ['decision'])
  assert.deepEqual(await texts({ query: 'app.json 바꿔 줘', auto: true }), ['caution'])
  assert.deepEqual(await texts({ query: '이 파일 고쳐 줘', files: ['config/app.json'], auto: true }), ['caution'])
})

test('AI가 직접 물었을 때는 흔한 낱말뿐인 질의로도 찾는다', async t => {
  const { texts } = await recallStore(t)
  assert.deepEqual(await texts({ query: '설정 파일' }), ['caution'])
  assert.deepEqual(await texts({ query: '설정 파일 결제' }), ['decision'], '고유한 낱말이 있으면 그것만 본다')
})

test('화면에서 복사한 파일:줄번호를 관련 파일에 그대로 넣어도 파일 이름만 저장한다', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'code-map-mem-line-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const store = createMemoryStore(dir)
  const saved = await store.add('/repos/line', { kind: 'fact', text: '줄번호가 붙은 경로', files: ['src/auth.js:12', 'lib/a.js:3-9', 'web/app.tsx#L40', 'docs/guide.md'] })
  assert.deepEqual(saved.note.files, ['src/auth.js', 'lib/a.js', 'web/app.tsx', 'docs/guide.md'])
  await assert.rejects(() => store.add('/repos/line', { kind: 'fact', text: '탈출 경로', files: ['../../etc/passwd:1'] }), { code: 'invalid-input' })
})
