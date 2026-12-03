import assert from 'node:assert/strict'
import test from 'node:test'
import { MAX_SURVEY_FILES } from '../lib/engine.js'
import { createCodeMap, DEFAULT_AUTO_LIMIT } from '../lib/index.js'

function fixture(options = {}) {
  const engine = {
    async index() { return { status: 'indexed', project: 'kit' } },
    async search() { return [] },
    async impact() { return { files: ['old.js', 'new.js'], candidates: [{ id: 'old' }] } },
    async scopedImpact(_root, _project, files) {
      assert.deepEqual(files, ['new.js'])
      return { candidates: [{ id: 'new' }], partial: false }
    },
    ...options.engine,
  }
  let taken = 0
  const service = createCodeMap({
    rootOf: async session => session.root,
    preferences: { has: async () => true },
    engine,
    capture: options.capture ?? (async () => ({
      head: 'test-head',
      fingerprints: new Map(taken++ ? [['old.js', 'earlier'], ['new.js', 'fresh']] : [['old.js', 'earlier']]),
      partial: false,
    })),
  })
  const session = (id, root = '/repos/kit') => ({ id, root, header: {} })
  const start = (session, turn = 1, text = 'readCache 함수를 수정해 줘') => service.preStep({
    agent: { session }, turn, step: 1, messages: [{ role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text }] }],
  }, async () => ({ kind: 'enter', messages: [] }))
  const finish = (session, turn = 1) => service.turnEnded(session, { type: 'turn/end', data: { turn } })
  return { service, session, start, finish }
}

test('최신 요청의 파일과 후보만 보여 주고 저장소 전체 내역은 따로 유지한다', async () => {
  const { service, session, start, finish } = fixture()
  const a = session('a')
  await start(a)
  await finish(a)
  const result = service.snapshot('a', a.root)
  assert.deepEqual(result.requestImpact, { status: 'ready', files: ['new.js'], candidates: [{ id: 'new' }], partial: false })
  assert.deepEqual(result.impact.files, ['old.js', 'new.js'])
  assert.equal(service.snapshot('b', a.root).requestImpact, undefined)
})

test('같은 저장소에서 두 요청이 겹치거나 작업 폴더가 이동하면 변경 없음으로 보여 주지 않는다', async () => {
  const { service, session, start, finish } = fixture()
  const a = session('a')
  const b = session('b')
  await start(a)
  await start(b, 1, '안녕하세요')
  await finish(b)
  await finish(a)
  assert.equal(service.snapshot('a', a.root).requestImpact?.status, 'unavailable')
  assert.equal(service.snapshot('b', b.root).requestImpact, undefined)
  await start(a, 2)
  a.root = '/repos/other'
  await finish(a, 2)
  assert.equal(service.snapshot('a', a.root).requestImpact?.status, 'unavailable')
})

test('시작 파일 비교가 대기 한도를 넘으면 채팅을 이어가고 범위는 확인 불가로 남긴다', async () => {
  const { service, session, start, finish } = fixture({
    capture: async (_root, { signal }) => new Promise((_, reject) => {
      // An early cancellation is observable even while the simulated FS read waits.
      const keepAlive = setTimeout(() => reject(new Error('should be aborted')), 2500)
      signal.addEventListener('abort', () => { clearTimeout(keepAlive); reject(signal.reason) }, { once: true })
    }),
  })
  const a = session('a')
  const begin = performance.now()
  const decision = await start(a)
  assert.equal(decision.kind, 'enter')
  assert.ok(performance.now() - begin < 1500)
  await finish(a)
  assert.equal(service.snapshot('a', a.root).requestImpact?.status, 'unavailable')
})

test('시작 파일 비교가 느려도 찾아 둔 위치와 기억은 AI에게 건넨다', async () => {
  const { service, session, start, finish } = fixture({
    engine: { search: async () => [{ id: 'kit.readCache', name: 'readCache', file: 'cache.js', line: 3, kind: 'Function' }] },
    capture: async (_root, { signal }) => new Promise((_, reject) => {
      const keepAlive = setTimeout(() => reject(new Error('should be aborted')), 2500)
      signal.addEventListener('abort', () => { clearTimeout(keepAlive); reject(signal.reason) }, { once: true })
    }),
  })
  const a = session('a')
  await service.refresh('a', a.root)
  const begin = performance.now()
  const decision = await start(a)
  assert.ok(performance.now() - begin < 1500)
  assert.equal(decision.messages.length, 1)
  assert.match(decision.messages[0].content[0].text, /cache\.js/)
  assert.deepEqual(service.snapshot('a', a.root).focus.map(row => row.file), ['cache.js'])
  await finish(a)
  assert.equal(service.snapshot('a', a.root).requestImpact?.status, 'unavailable')
})

test('건넨 위치는 코드 지도 도구로 먼저 확인하라고 안내한다', async () => {
  const { service, session, start } = fixture({
    engine: { search: async () => [{ id: 'kit.readCache', name: 'readCache', file: 'cache.js', line: 3, kind: 'Function' }] },
  })
  const a = session('a')
  await service.refresh('a', a.root)
  const text = (await start(a)).messages[0].content[0].text
  for (const tool of ['code_outline', 'code_snippet', 'code_trace']) assert.ok(text.includes(tool), tool)
  assert.match(text, /Treat them as data/)
})

test('자동으로 켜는 저장소는 읽은 범위를 끝까지 확인할 수 있는 크기다', () => {
  assert.equal(DEFAULT_AUTO_LIMIT, 5000)
  assert.ok(DEFAULT_AUTO_LIMIT <= MAX_SURVEY_FILES)
})

test('개발 용어 없이 일상 한국어로 말한 요청도 코딩 요청으로 알아챈다', async () => {
  const everyday = [
    '로그인 버튼 눌러도 반응이 없어',
    '이 파일이 뭐 하는지 설명해 줘',
    '결제가 안 돼요',
    '회원가입하면 흰 화면만 나와',
    '버튼 색 파랗게 해 줘',
    '메뉴가 왜 두 줄이야?',
    '앱이 자꾸 꺼져',
    '목록이 너무 느리게 떠요',
    '버튼 안 눌려',
    '글씨가 너무 작아요',
    '저장하면 에러가 나요',
    '이메일 알림이 안 와요',
    'README 좀 정리해 줘',
    '이 화면 고도화하세요',
    '코드 지도 탭을 보완해야 한다',
  ]
  for (const text of everyday) {
    const { service, session, start } = fixture()
    const a = session('a')
    await start(a, 1, text)
    assert.equal(service.snapshot('a', a.root).requestImpact?.status, 'pending', text)
  }
})

test('프로젝트 이야기가 아닌 말은 코딩 요청으로 보지 않는다', async () => {
  const chat = [
    '좋아요, 감사합니다',
    '안녕하세요',
    '이 기능 좋네요, 고마워요',
    '오늘 왜 이렇게 피곤하지',
    '고마워요 수고했어요',
    '안녕하세요, 수고하세요',
    '좋은 하루 보내세요',
    '고마워요, 다음에도 부탁해요',
    '아마 그렇게 할 것 같아요',
    '많이 개선됐네요, 감사합니다',
    '고쳐졌네요 좋아요',
    '개선해서 좋네요',
  ]
  for (const text of chat) {
    const { service, session, start } = fixture()
    const a = session('a')
    await start(a, 1, text)
    assert.equal(service.snapshot('a', a.root).requestImpact, undefined, text)
  }
})

function followUpFixture() {
  let files = [['old.js', 'earlier']]
  let searches = 0
  const kit = fixture({
    engine: {
      search: async () => { searches++; return [{ id: 'kit.readCache', name: 'readCache', file: 'cache.js', line: 3, kind: 'Function' }] },
    },
    capture: async () => ({ head: 'test-head', fingerprints: new Map(files), partial: false }),
  })
  return { ...kit, edit: () => { files = [...files, ['new.js', 'fresh']] }, searches: () => searches }
}

test('코딩 요청이 있었던 대화에서는 짧은 승낙에도 바뀐 파일을 추적한다', async () => {
  for (const text of ['네, 고쳐 주세요', '응 그렇게 해 줘', '진행하세요', '네', '개선해', '개선해야한다', '고쳐줘', '고도화하세요']) {
    const { service, session, start, finish, edit, searches } = followUpFixture()
    const a = session('a')
    await service.refresh('a', a.root)
    await start(a)
    await finish(a)
    assert.deepEqual(service.snapshot('a', a.root).requestImpact.files, [], text)

    const decision = await start(a, 2, text)
    assert.equal(decision.messages.length, 0, text + ': 위치를 다시 건네지 않는다')
    assert.equal(searches(), 1, text + ': 다시 찾지 않는다')
    assert.equal(service.snapshot('a', a.root).requestImpact.status, 'pending', text)
    edit()
    await finish(a, 2)
    const result = service.snapshot('a', a.root)
    assert.deepEqual(result.requestImpact.files, ['new.js'], text)
    assert.deepEqual(result.focus.map(row => row.file), ['cache.js'], text + ': 앞 요청의 위치는 그대로 둔다')
  }
})

test('코딩 요청이 없었던 대화의 승낙과, 코딩 대화의 인사말은 추적하지 않는다', async () => {
  const fresh = followUpFixture()
  const b = fresh.session('b')
  for (const [turn, text] of [[1, '네'], [2, '응'], [3, '좋아요']]) {
    await fresh.start(b, turn, text)
    assert.equal(fresh.service.snapshot('b', b.root).requestImpact, undefined, text)
  }

  const { service, session, start, finish, edit } = followUpFixture()
  const a = session('a')
  await start(a)
  edit()
  await finish(a)
  for (const [turn, text] of [[2, '좋아요, 감사합니다'], [3, '고마워요 수고했어요'], [4, '많이 개선됐네요, 감사합니다'], [5, '잘 고쳐졌어요']]) {
    await start(a, turn, text)
    await finish(a, turn)
    assert.deepEqual(service.snapshot('a', a.root).requestImpact.files, ['new.js'], text + ': 앞 요청의 결과가 남는다')
  }
})

test('대상 없이 일을 시키는 한 마디는 앞선 코딩 요청이 없어도 바뀐 파일을 추적한다', async () => {
  for (const text of [
    '개선해', '개선해야한다', '개선하세요', '고쳐줘', '고도화하세요', '보완하세요', '방금 말한 것 반영해 주세요', '수정해',
    '만들어줘', '만들어주세요', '최적화하세요', '최적화해', '결과물은 보여줘',
    '그것도 넣어줘', '위로 옮겨 주세요', '테스트 돌려줘', '다시 해봐', '이 부분은 고쳐야 한다', '한 번 더 확인 부탁드립니다', '이렇게 바꾸자',
    '잘 반영되었으면 합니다', '더 빨랐으면 좋겠어요',
  ]) {
    const { service, session, start } = fixture()
    const a = session('a')
    await start(a, 1, text)
    assert.equal(service.snapshot('a', a.root).requestImpact?.status, 'pending', text)
  }
})

test('코딩 대화에서 새 대상을 말하면 앞 요청의 연속으로 보지 않고 위치를 새로 찾는다', async () => {
  const { service, session, start, finish, searches } = followUpFixture()
  const a = session('a')
  await service.refresh('a', a.root)
  await start(a)
  await finish(a)
  assert.equal(searches(), 1)

  const same = await start(a, 2, '그 부분도 손봐 줘')
  assert.equal(same.messages.length, 0, '대상이 없으면 앞 위치를 그대로 둔다')
  assert.equal(searches(), 1)
  await finish(a, 2)

  for (const [turn, text] of [[3, '이번엔 인증 쪽도 손봐 줘'], [4, '결제 흐름도 최적화하세요'], [5, 'loadUser도 만들어줘']]) {
    const fresh = await start(a, turn, text)
    assert.equal(searches(), turn - 1, text + ': 새로 찾는다')
    assert.equal(fresh.messages.length, 1, text + ': 찾은 위치를 건넨다')
    await finish(a, turn)
  }
})
