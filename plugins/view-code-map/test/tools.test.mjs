import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createCodeMap } from '../lib/index.js'
import { createMemoryStore } from '../lib/memory.js'
import { createCodeMapTools } from '../lib/tools.js'

test('에이전트 도구 6종은 읽기 5종 동시 실행 허용·기억 저장 1종 직렬 실행이며 출력을 렌더링한다', async () => {
  const recorded = []
  const memories = []
  const service = {
    async forTool() {
      return {
        ok: true,
        sessionId: 's1',
        root: '/repos/kit',
        state: { coverage: { unmapped: { look: 2 }, partial: 1, unusable: 0 } },
        search: async q => [{ id: 'app.login', file: 'src/auth.js', name: 'login', kind: 'Function', line: 12, callers: 3, q }],
        outline: async file => ({ file, symbols: [{ id: 'app.login', name: 'login', kind: 'Function', line: 12, endLine: 28 }] }),
        snippet: async qn => ({ id: qn, name: 'login', file: 'src/auth.js', startLine: 12, endLine: 14, source: 'function login() {}' }),
        trace: async (_fn, opts) => ({ direction: opts.direction, callersTotal: 1, calleesTotal: 1, callers: [{ id: 'app.main', file: 'src/index.js', name: 'main', line: 5, hop: 1 }], callees: [{ id: 'app.check', file: 'src/check.js', name: 'check', line: 9, hop: 1 }], candidates: [] }),
        recall: async () => ({ overview: { summary: '테스트 저장소', areas: [{ path: 'src', files: 4, role: '핵심 동작 코드' }], hubs: [] }, memories }),
        remember: async note => { const item = { id: 'm1', ...note, files: note.files ?? [] }; memories.push(item); return { note: item, added: true } },
      }
    },
    recordToolAssist: (...args) => recorded.push(args),
  }

  const tools = Object.fromEntries(createCodeMapTools({ service }).map(t => [t.name, t]))
  assert.deepEqual(Object.keys(tools).sort(), ['code_find', 'code_outline', 'code_recall', 'code_remember', 'code_snippet', 'code_trace'])
  assert.equal(tools.code_find.isConcurrencySafe(), true)
  assert.equal(tools.code_outline.isConcurrencySafe(), true)
  assert.equal(tools.code_snippet.isConcurrencySafe(), true)
  assert.equal(tools.code_trace.isConcurrencySafe(), true)
  assert.equal(tools.code_recall.isConcurrencySafe(), true)
  assert.equal(tools.code_remember.isConcurrencySafe(), false)

  const findRes = await tools.code_find.execute({ query: 'login' }, {})
  const findText = tools.code_find.output.render({ query: 'login' }, findRes)[0].text
  assert.match(findText, /src\/auth\.js:12 login/)
  assert.match(findText, /unmapped: 2/)

  const outRes = await tools.code_outline.execute({ file_path: 'src/auth.js' }, {})
  assert.match(tools.code_outline.output.render({}, outRes)[0].text, /L12-28 login/)

  const snipRes = await tools.code_snippet.execute({ qualified_name: 'app.login' }, {})
  assert.match(tools.code_snippet.output.render({}, snipRes)[0].text, /function login\(\)/)

  const traceRes = await tools.code_trace.execute({ function_name: 'app.login', direction: 'both' }, {})
  const traceText = tools.code_trace.output.render({}, traceRes)[0].text
  assert.match(traceText, /Callers \(1\):/)
  assert.match(traceText, /Callees \(1\):/)

  const remRes = await tools.code_remember.execute({ kind: 'caution', text: '인증 규칙 주의', files: ['src/auth.js'] }, {})
  assert.match(tools.code_remember.output.render({}, remRes)[0].text, /Saved memory \[caution\]/)

  const recRes = await tools.code_recall.execute({ query: '인증' }, {})
  const recText = tools.code_recall.output.render({}, recRes)[0].text
  assert.match(recText, /테스트 저장소/)
  assert.match(recText, /인증 규칙 주의/)
  assert.equal(recorded.length, 6)
})

test('저장소가 꺼져 있으면 도구는 오류를 던지지 않고 비활성 사유를 돌려준다', async () => {
  const service = {
    async forTool() { return { ok: false, reason: 'Code Map is disabled for this repository.' } },
    recordToolAssist() {},
  }
  const [find] = createCodeMapTools({ service })
  const res = await find.execute({ query: 'x' }, {})
  assert.equal(res.ok, false)
  assert.match(find.output.render({}, res)[0].text, /disabled/)
})

test('실제 createCodeMap 서비스와 연결해 trace inbound/outbound·예외 방어·민감 토큰 거부·중단을 처리한다', async t => {
  const memDir = mkdtempSync(join(tmpdir(), 'code-map-tools-int-'))
  t.after(() => rmSync(memDir, { recursive: true, force: true }))
  const memory = createMemoryStore(memDir)
  const traceCalls = []
  const service = createCodeMap({
    rootOf: async () => '/repos/kit',
    preferences: { has: async () => true },
    memory,
    trackedFilesOf: async () => ['src/auth.js'],
    engine: {
      index: async () => ({ project: 'kit', status: 'indexed', coverage: {} }),
      search: async (_r, _p, q) => [{ id: 'app.login', file: 'src/auth.js', name: 'login', kind: 'Function', line: 10, q }],
      outline: async (_r, _p, file) => {
        if (file === '.env') { const err = new Error('invalid-file'); err.code = 'invalid-file'; throw err }
        return { file: file.replace(/^\.\//, ''), symbols: [{ id: 'app.login', name: 'login', kind: 'Function', line: 10 }] }
      },
      snippet: async () => { throw new Error('analysis-failed') },
      trace: async (_r, _p, fn, opts) => {
        traceCalls.push({ fn, direction: opts?.direction ?? 'inbound' })
        if (opts?.direction === 'outbound') {
          return { direction: 'outbound', calleesTotal: 1, callees: [{ id: 'app.hash', file: 'src/hash.js', name: 'hash', line: 4, hop: 1 }], candidates: [] }
        }
        return { direction: 'inbound', callersTotal: 1, callers: [{ id: 'app.route', file: 'src/route.js', name: 'route', line: 2, hop: 1 }], candidates: [] }
      },
      impact: async () => ({ changed: 0, files: [], total: 0, candidates: [] }),
    },
  })
  t.after(() => service.dispose())
  await service.refresh('s1', '/repos/kit')

  const tools = Object.fromEntries(createCodeMapTools({ service }).map(tool => [tool.name, tool]))
  const exec = { agent: { session: { id: 's1' } } }

  // ./ 접두사 정규화 + .env 예외 방어
  const okOutline = await tools.code_outline.execute({ file_path: './src/auth.js' }, exec)
  assert.equal(okOutline.ok, true)
  const blockedOutline = await tools.code_outline.execute({ file_path: '.env' }, exec)
  assert.equal(blockedOutline.ok, false)
  assert.match(blockedOutline.reason, /Invalid or restricted/)

  // 엔진 오류 시 throw 대신 { ok: false, reason }
  const failedSnippet = await tools.code_snippet.execute({ qualified_name: 'app.missing' }, exec)
  assert.equal(failedSnippet.ok, false)
  assert.match(failedSnippet.reason, /could not complete/)

  // trace inbound / outbound 모두 검증
  const inTrace = await tools.code_trace.execute({ function_name: 'app.login' }, exec)
  assert.equal(inTrace.ok, true)
  assert.match(tools.code_trace.output.render({}, inTrace)[0].text, /Callers of app\.login \(1\):/)
  const outTrace = await tools.code_trace.execute({ function_name: 'app.login', direction: 'outbound' }, exec)
  assert.equal(outTrace.ok, true)
  assert.match(tools.code_trace.output.render({}, outTrace)[0].text, /Callees of app\.login \(1\):/)
  assert.deepEqual(traceCalls, [{ fn: 'app.login', direction: 'inbound' }, { fn: 'app.login', direction: 'outbound' }])

  // 민감 토큰 · 경로 탈출 · 길이 초과 · 9번째 비안전 경로 · 잘못된 kind 거부 및 정상 기억 저장·회상
  const secretReject = await tools.code_remember.execute({ kind: 'caution', text: 'API_KEY=sk-proj-1234567890abcdef' }, exec)
  assert.equal(secretReject.ok, false)
  assert.match(secretReject.reason, /Refused/)
  const stripeReject = await tools.code_remember.execute({ kind: 'caution', text: 'sk_live_abcdef1234567890' }, exec)
  assert.equal(stripeReject.ok, false)
  const overLenReject = await tools.code_remember.execute({ kind: 'fact', text: 'x'.repeat(401) }, exec)
  assert.equal(overLenReject.ok, false)
  const badPathReject = await tools.code_remember.execute({ kind: 'caution', text: '주의', files: ['../../etc/passwd'] }, exec)
  assert.equal(badPathReject.ok, false)
  const badNinthReject = await tools.code_remember.execute({
    kind: 'fact',
    text: '9번째 파일 검증',
    files: ['a1.js', 'a2.js', 'a3.js', 'a4.js', 'a5.js', 'a6.js', 'a7.js', 'a8.js', '.env'],
  }, exec)
  assert.equal(badNinthReject.ok, false)
  const badKindReject = await tools.code_remember.execute({ kind: 'other', text: '주의' }, exec)
  assert.equal(badKindReject.ok, false)

  const stored = await tools.code_remember.execute({ kind: 'decision', text: '세션 쿠키 만료는 24시간입니다', files: ['src/auth.js'] }, exec)
  assert.equal(stored.ok, true)
  const recalled = await tools.code_recall.execute({ query: '세션 쿠키' }, exec)
  assert.equal(recalled.ok, true)
  assert.equal(recalled.memories.length, 1)
})

test('forTool은 빠른 인덱싱은 기다려서 성공하고 느린 인덱싱 중에는 signal 중단에 즉시 응답한다', async t => {
  const fast = createCodeMap({
    rootOf: async () => '/repos/fast',
    preferences: { has: async () => true },
    trackedFilesOf: async () => ['src/a.js'],
    engine: {
      index: async () => {
        await new Promise(resolve => setTimeout(resolve, 25))
        return { project: 'fast', status: 'indexed', coverage: {} }
      },
      impact: async () => ({ changed: 0, files: [], total: 0, candidates: [] }),
    },
  })
  t.after(() => fast.dispose())
  const fastCtx = await fast.forTool({ id: 's-fast' }, '/repos/fast', {})
  assert.equal(fastCtx.ok, true, '2.5초 내 완료되는 첫 인덱싱은 기다린 뒤 ok: true를 돌려주어야 한다')

  const slow = createCodeMap({
    rootOf: async () => '/repos/slow',
    preferences: { has: async () => true },
    trackedFilesOf: async () => ['src/a.js'],
    engine: {
      index: () => new Promise(() => {}),
      impact: async () => ({ changed: 0, files: [], total: 0, candidates: [] }),
    },
  })
  t.after(() => slow.dispose())
  const ac = new AbortController()
  setTimeout(() => ac.abort(), 30)
  const start = Date.now()
  const ctx = await slow.forTool({ id: 's-slow' }, '/repos/slow', { signal: ac.signal })
  const elapsed = Date.now() - start
  assert.equal(ctx.ok, false)
  assert.equal(ctx.reason, 'Request aborted.')
  assert.ok(elapsed >= 20 && elapsed < 500, `중단 신호를 실제로 기다린 뒤 빠져나와야 한다 (${elapsed}ms)`)
})
