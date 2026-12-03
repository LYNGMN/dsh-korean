// 터미널 탭을 열고(또는 다시 쓰고) 쓸 수 있을 때까지 기다렸다가 명령을 써 넣는 흐름.
// DSH의 sidebarRight·webTerminals를 흉내 낸 가짜로 본다(실제 앱 확인은 사람이 한다).
import assert from 'node:assert/strict'
import test from 'node:test'
import { loadPlugin, plain } from './load.mjs'

const { parseCommands, createRunner } = loadPlugin().plugin.internals
const SESSION = 'session-1'
// completion: false — 끝남 표시 장치를 심지 않는 옛 흐름(쓰기 내용만 보는 시험용). 끝남 추적 시험은 TRACK을 쓴다.
const FAST = { timeoutMs: 80, reuseWaitMs: 30, settleMs: 5, completion: false }
const TRACK = { timeoutMs: 80, reuseWaitMs: 30, settleMs: 5, hookWaitMs: 40, emitDelayMs: 0 }
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function fakeStore(initial) {
  let snapshot = initial
  const listeners = new Set()
  return {
    getSnapshot: () => snapshot,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    set(next) { snapshot = next; for (const fn of [...listeners]) fn() },
  }
}

const READY = (shell) => ({ phase: 'connected', writable: true, info: { state: 'running', shell: { name: shell, path: `/bin/${shell}`, args: [] } } })

/** connectAfter: 탭을 연 뒤 몇 ms 뒤에 쓸 수 있게 되는가(null이면 끝내 안 됨). */
function fakeApp({ shell = 'zsh', connectAfter = 0 } = {}) {
  const tabs = []
  const calls = []
  const writes = []
  const views = new Map()
  const viewArgs = []
  const viewOf = (key) => {
    if (!views.has(key)) {
      const state = fakeStore({ phase: 'idle', writable: false })
      views.set(key, { state, write: (data, typed) => { if (state.getSnapshot().writable) writes.push({ key, data, typed }) } })
    }
    return views.get(key)
  }
  const sidebarRight = {
    tabsIn: () => tabs.slice(),
    openTabIn(sessionId, kind, options) {
      calls.push(['open', sessionId, kind, options])
      const id = `tab-${tabs.length + 1}`
      tabs.push({ id, kind, contentId: `page/${kind}/${id}` })
      if (connectAfter !== null) setTimeout(() => viewOf(id).state.set(READY(shell)), connectAfter)
    },
    focus: (id) => calls.push(['focus', id]),
    isExpanded: () => true,
    toggleExpanded: () => calls.push(['expand']),
  }
  const webTerminals = { view(sessionId, key, contentId) { viewArgs.push([sessionId, key, contentId]); return viewOf(key) } }
  const copied = []
  const clipboard = { writeText: async (text) => { copied.push(text) } }
  return { tabs, calls, writes, views, viewArgs, copied, clipboard, services: () => ({ sidebarRight, webTerminals }), viewOf }
}

test('한 줄 명령: 새 터미널 탭을 열고, 쓸 수 있게 되면 Enter까지 한 번만 써 넣는다', async () => {
  const app = fakeApp({ connectAfter: 15 })
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST })
  const result = await runner.run(SESSION, parseCommands('echo hi'))
  assert.equal(result.status, 'ran')
  assert.deepEqual(plain(app.calls), [['open', SESSION, 'terminal', null]], '셸을 정하지 않고 연다(사용자가 고른 기본 셸)')
  assert.deepEqual(plain(app.writes), [{ key: 'tab-1', data: 'echo hi\r', typed: true }])
  assert.deepEqual(plain(app.viewArgs.at(-1)), [SESSION, 'tab-1', 'page/terminal/tab-1'], '탭 본문과 같은 key·contentId로 같은 터미널 객체를 받는다')
  assert.deepEqual(app.copied, [])
})

test('쓸 수 있게 되기 전에는 아무것도 쓰지 않는다', async () => {
  const app = fakeApp({ connectAfter: 40 })
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST })
  const pending = runner.run(SESSION, parseCommands('echo hi'))
  await wait(15)
  assert.equal(app.writes.length, 0)
  assert.equal((await pending).status, 'ran')
  assert.equal(app.writes.length, 1)
})

test('다시 누르면 플러그인이 연 탭을 앞으로 가져와 그 탭에 이어 쓴다', async () => {
  const app = fakeApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST })
  await runner.run(SESSION, parseCommands('cd app'))
  const result = await runner.run(SESSION, parseCommands('npm test'))
  assert.equal(result.status, 'ran')
  assert.equal(app.calls.filter(([name]) => name === 'open').length, 1)
  assert.deepEqual(plain(app.calls.filter(([name]) => name === 'focus')), [['focus', 'tab-1']])
  assert.deepEqual(app.writes.map((w) => [w.key, w.data]), [['tab-1', 'cd app\r'], ['tab-1', 'npm test\r']])
})

test('사용자가 따로 연 터미널 탭은 쓰지 않는다', async () => {
  const app = fakeApp()
  app.tabs.push({ id: 'mine', kind: 'terminal', contentId: 'page/terminal/mine' })
  app.viewOf('mine').state.set(READY('zsh'))
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST })
  await runner.run(SESSION, parseCommands('echo hi'))
  assert.deepEqual(app.writes.map((w) => w.key), ['tab-2'])
})

test('기억한 탭이 닫혔으면 새 탭을 연다', async () => {
  const app = fakeApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST })
  await runner.run(SESSION, parseCommands('echo 1'))
  app.tabs.length = 0
  await runner.run(SESSION, parseCommands('echo 2'))
  assert.equal(app.calls.filter(([name]) => name === 'open').length, 2)
  assert.equal(app.writes.at(-1).data, 'echo 2\r')
})

test('기억한 탭의 셸이 끝났으면(쓸 수 없으면) 새 탭을 연다', async () => {
  const app = fakeApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST })
  await runner.run(SESSION, parseCommands('echo 1'))
  app.viewOf('tab-1').state.set({ phase: 'connected', writable: false, info: { state: 'exited', shell: { name: 'zsh' } } })
  const result = await runner.run(SESSION, parseCommands('echo 2'))
  assert.equal(result.status, 'ran')
  assert.deepEqual(app.writes.map((w) => w.key), ['tab-1', 'tab-2'])
})

test('세션이 다르면 탭도 따로 쓴다', async () => {
  const app = fakeApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST })
  await runner.run('a', parseCommands('echo 1'))
  await runner.run('b', parseCommands('echo 2'))
  assert.equal(app.calls.filter(([name]) => name === 'open').length, 2)
})

test('여러 줄 명령도 누르면 바로 실행한다: 한 번의 쓰기로 차례대로', async () => {
  for (const shell of ['zsh', 'bash']) {
    const app = fakeApp({ shell })
    const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST })
    const result = await runner.run(SESSION, parseCommands('cd app\nnpm i'))
    assert.equal(result.status, 'ran', shell)
    assert.deepEqual(app.writes.map((w) => w.data), ['cd app && npm i\r'], shell)
  }
})

test('&& 로 이을 수 없는 블록인데 셸이 bash면 써 넣지 않고, 탭을 연 채 명령을 복사해 둔다', async () => {
  const app = fakeApp({ shell: 'bash' })
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST })
  const code = 'for f in *.md; do\n  echo $f\ndone'
  const result = await runner.run(SESSION, parseCommands(code))
  assert.deepEqual(plain(result), { status: 'copied', reason: 'shell' })
  assert.equal(app.writes.length, 0)
  assert.deepEqual(app.copied, ['for f in *.md; do\necho $f\ndone'], '복사하는 글은 주석·빈 줄·들여쓰기를 뗀 명령이다')
  assert.equal(app.tabs.length, 1)
})

test('끝내 쓸 수 없으면(다른 창이 입력 권한을 쥠 등) 명령을 복사해 두고 알린다', async () => {
  const app = fakeApp({ connectAfter: null })
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST })
  const result = await runner.run(SESSION, parseCommands('echo hi'))
  assert.deepEqual(plain(result), { status: 'copied', reason: 'timeout' })
  assert.equal(app.writes.length, 0)
  assert.deepEqual(app.copied, ['echo hi'])
})

test('터미널 서비스가 없으면 복사로 물러나고, 복사도 안 되면 실패라고 알린다', async () => {
  const copied = []
  const none = createRunner({ services: () => ({}), clipboard: { writeText: async (text) => { copied.push(text) } }, ...FAST })
  assert.deepEqual(plain(await none.run(SESSION, parseCommands('echo hi'))), { status: 'copied', reason: 'unavailable' })
  assert.deepEqual(copied, ['echo hi'])
  const broken = createRunner({ services: () => ({}), clipboard: { writeText: async () => { throw new Error('denied') } }, ...FAST })
  assert.deepEqual(plain(await broken.run(SESSION, parseCommands('echo hi'))), { status: 'failed', reason: 'unavailable' })
})

test('탭 열기가 예외를 던져도 조용히 죽지 않고 복사로 물러난다', async () => {
  const app = fakeApp()
  const services = () => ({ ...app.services(), sidebarRight: { tabsIn: () => [], openTabIn() { throw new Error('no tab type') } } })
  const runner = createRunner({ services, clipboard: app.clipboard, ...FAST })
  assert.deepEqual(plain(await runner.run(SESSION, parseCommands('echo hi'))), { status: 'copied', reason: 'unavailable' })
})

test('여는 도중 또 눌러도 탭을 하나만 연다', async () => {
  const app = fakeApp({ connectAfter: 20 })
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST })
  await Promise.all([runner.run(SESSION, parseCommands('echo 1')), runner.run(SESSION, parseCommands('echo 2'))])
  assert.equal(app.calls.filter(([name]) => name === 'open').length, 1)
  assert.deepEqual(app.writes.map((w) => w.data), ['echo 1\r', 'echo 2\r'])
})

// ───────── 채팅 안 실행 화면 ─────────

const frame = (revision, data) => ({ ...READY('zsh'), render: { revision, frame: { type: 'output', data } } })

test('실행한 뒤 터미널로 흘러가는 출력을 그 카드에 알려 준다(터미널 화면을 건드리지 않고 읽기만)', async () => {
  const app = fakeApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST, emitDelayMs: 0 })
  const seen = []
  const code = 'echo hi'
  runner.watch(SESSION, code, (text) => seen.push(text))
  await runner.run(SESSION, parseCommands(code), code)
  assert.deepEqual(seen, [''], '실행을 시작하면 빈 화면부터 보여 준다')
  app.viewOf('tab-1').state.set(frame(1, '% echo hi\r\n'))
  app.viewOf('tab-1').state.set(frame(2, '\u001b[32mhi\u001b[0m\r\n'))
  assert.deepEqual(seen, ['', '% echo hi', '% echo hi\nhi'])
})

test('같은 출력 조각을 두 번 세지 않고, 다른 까닭의 상태 변화는 무시한다', async () => {
  const app = fakeApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST, emitDelayMs: 0 })
  const seen = []
  runner.watch(SESSION, 'echo hi', (text) => seen.push(text))
  await runner.run(SESSION, parseCommands('echo hi'), 'echo hi')
  const view = app.viewOf('tab-1')
  view.state.set(frame(1, 'a'))
  view.state.set({ ...frame(1, 'a'), title: 'renamed' })
  view.state.set(frame(2, 'b'))
  assert.deepEqual(seen, ['', 'a', 'ab'])
})

test('터미널이 다시 이어져 화면 전체가 오면 그 화면으로 바꾼다', async () => {
  const app = fakeApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST, emitDelayMs: 0 })
  const seen = []
  runner.watch(SESSION, 'echo hi', (text) => seen.push(text))
  await runner.run(SESSION, parseCommands('echo hi'), 'echo hi')
  const view = app.viewOf('tab-1')
  view.state.set(frame(1, 'partial'))
  view.state.set({ ...READY('zsh'), render: { revision: 2, frame: { type: 'snapshot', screen: 'whole\r\nscreen' } } })
  assert.equal(seen.at(-1), 'whole\nscreen')
})

test('다른 카드에서 실행하면 앞 카드는 따라가기를 멈추고, 새 카드가 이어 받는다', async () => {
  const app = fakeApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST, emitDelayMs: 0 })
  const first = []
  const second = []
  runner.watch(SESSION, 'echo 1', (text) => first.push(text))
  runner.watch(SESSION, 'echo 2', (text) => second.push(text))
  await runner.run(SESSION, parseCommands('echo 1'), 'echo 1')
  app.viewOf('tab-1').state.set(frame(1, 'one'))
  await runner.run(SESSION, parseCommands('echo 2'), 'echo 2')
  app.viewOf('tab-1').state.set(frame(2, 'two'))
  assert.deepEqual(first, ['', 'one'])
  assert.deepEqual(second, ['', 'two'])
})

test('카드가 화면에서 내려갔다 다시 올라와도(채팅 목록은 보이는 것만 그림) 지금까지의 출력을 바로 받는다', async () => {
  const app = fakeApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST, emitDelayMs: 0 })
  const stop = runner.watch(SESSION, 'echo hi', () => {})
  await runner.run(SESSION, parseCommands('echo hi'), 'echo hi')
  app.viewOf('tab-1').state.set(frame(1, 'kept'))
  stop()
  const again = []
  runner.watch(SESSION, 'echo hi', (text) => again.push(text))
  assert.deepEqual(again, ['kept'])
  const other = []
  runner.watch(SESSION, 'echo other', (text) => other.push(text))
  assert.deepEqual(other, [], '실행한 적 없는 카드에는 아무것도 주지 않는다')
})

test('복사로 물러난 실행에는 실행 화면을 열지 않는다', async () => {
  const runner = createRunner({ services: () => ({}), clipboard: { writeText: async () => {} }, ...FAST, emitDelayMs: 0 })
  const seen = []
  runner.watch(SESSION, 'echo hi', (text) => seen.push(text))
  await runner.run(SESSION, parseCommands('echo hi'), 'echo hi')
  assert.deepEqual(seen, [])
})

// ───────── 실행 중 표시·끝남 추적·중복 실행 막기 ─────────

const MARK = (code) => `\u001b]697;dshtr;${code}\u0007`

/** 끝남 표시 장치를 받아 주는 가짜 터미널: 장치를 심는 줄이 오면 곧 표시 하나를 내보낸다(그 줄이 끝난 프롬프트). */
function trackedApp({ shell = 'zsh', answersHook = true } = {}) {
  const app = fakeApp({ shell })
  const revisions = new Map()
  app.emit = (key, data) => {
    const view = app.viewOf(key)
    const revision = (revisions.get(key) ?? 0) + 1
    revisions.set(key, revision)
    view.state.set({ ...view.state.getSnapshot(), render: { revision, frame: { type: 'output', data } } })
  }
  const base = app.viewOf
  app.viewOf = (key) => {
    const view = base(key)
    if (!view.patched) {
      view.patched = true
      const write = view.write
      view.write = (data, typed) => { write(data, typed); if (answersHook && data.includes('__dshtr_mark')) setTimeout(() => app.emit(key, MARK(0)), 2) }
    }
    return view
  }
  const services = app.services()
  app.services = () => ({ ...services, webTerminals: { view: (sessionId, key, contentId) => { app.viewArgs.push([sessionId, key, contentId]); return app.viewOf(key) } } })
  return app
}

test('새 탭에는 끝남 표시 장치를 한 번 심고, 그 뒤에 명령을 쓴다. 실행 중에는 그 카드가 "실행 중"이다', async () => {
  const app = trackedApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  const result = await runner.run(SESSION, parseCommands('npm test'), 'npm test')
  assert.equal(result.status, 'ran')
  assert.equal(app.writes.length, 2)
  assert.match(app.writes[0].data, /__dshtr_mark.*clear\r$/, '장치를 심은 줄은 화면에서 지운다')
  assert.equal(app.writes[1].data, 'npm test\r')
  assert.deepEqual(plain(runner.snapshot(SESSION, 'npm test')), { running: true, busy: true, runs: 0, exitCode: null, waiting: false })
  assert.deepEqual(plain(runner.snapshot(SESSION, 'other')), { running: false, busy: true, runs: 0, exitCode: null, waiting: false })
})

test('끝남 표시가 오면 실행 중이 풀리고, 실행 횟수와 종료 코드를 기억한다', async () => {
  const app = trackedApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  let changes = 0
  runner.onChange(SESSION, () => { changes++ })
  await runner.run(SESSION, parseCommands('npm test'), 'npm test')
  app.emit('tab-1', 'running...\r\n')
  assert.equal(runner.snapshot(SESSION, 'npm test').running, true)
  app.emit('tab-1', `failed\r\n${MARK(1)}% `)
  assert.deepEqual(plain(runner.snapshot(SESSION, 'npm test')), { running: false, busy: false, runs: 1, exitCode: 1, waiting: false })
  assert.ok(changes >= 2, '시작과 끝을 카드에 알린다')
})

test('끝남 표시가 조각 사이에서 끊겨 와도 알아본다. 표시는 실행 화면 글에 새지 않는다', async () => {
  const app = trackedApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  const seen = []
  runner.watch(SESSION, 'ls', (text) => seen.push(text))
  await runner.run(SESSION, parseCommands('ls'), 'ls')
  const mark = MARK(0)
  app.emit('tab-1', `a.txt\r\n${mark.slice(0, 6)}`)
  assert.equal(runner.snapshot(SESSION, 'ls').running, true)
  app.emit('tab-1', `${mark.slice(6)}% `)
  assert.equal(runner.snapshot(SESSION, 'ls').running, false)
  assert.equal(seen.at(-1), 'a.txt\n%')
})

test('실행 중에는 어느 카드에서 눌러도 터미널에 쓰지 않는다', async () => {
  const app = trackedApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  await runner.run(SESSION, parseCommands('npm run dev'), 'npm run dev')
  const before = app.writes.length
  assert.deepEqual(plain(await runner.run(SESSION, parseCommands('npm test'), 'npm test')), { status: 'busy' })
  assert.deepEqual(plain(await runner.run(SESSION, parseCommands('npm run dev'), 'npm run dev')), { status: 'busy' })
  assert.equal(app.writes.length, before)
  assert.deepEqual(app.copied, [])
})

test('끝난 뒤에는 같은 탭에 장치를 다시 심지 않고 다음 명령을 쓴다', async () => {
  const app = trackedApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  await runner.run(SESSION, parseCommands('echo 1'), 'echo 1')
  app.emit('tab-1', MARK(0))
  await runner.run(SESSION, parseCommands('echo 2'), 'echo 2')
  assert.deepEqual(app.writes.slice(1).map((w) => w.data), ['echo 1\r', 'echo 2\r'])
  assert.equal(app.writes.filter((w) => w.data.includes('__dshtr_mark')).length, 1)
  app.emit('tab-1', MARK(0))
  assert.equal(runner.snapshot(SESSION, 'echo 2').runs, 1)
  assert.equal(runner.snapshot(SESSION, 'echo 1').runs, 1)
})

test('중단을 누르면 Ctrl+C를 보내고, 프롬프트가 돌아와 끝남 표시가 오면 풀린다', async () => {
  const app = trackedApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  await runner.run(SESSION, parseCommands('npm run dev'), 'npm run dev')
  assert.equal(runner.stop(SESSION), true)
  assert.deepEqual(plain(app.writes.at(-1)), { key: 'tab-1', data: '\u0003', typed: true })
  assert.equal(runner.snapshot(SESSION, 'npm run dev').running, true, '실제로 멈춘 것을 확인하기 전에는 풀지 않는다')
  app.emit('tab-1', `^C\r\n${MARK(130)}`)
  assert.deepEqual(plain(runner.snapshot(SESSION, 'npm run dev')), { running: false, busy: false, runs: 1, exitCode: 130, waiting: false })
  assert.equal(runner.stop(SESSION), false, '실행 중이 아니면 Ctrl+C를 보내지 않는다')
  assert.equal(app.writes.at(-1).data, '\u0003')
  assert.equal(app.writes.filter((w) => w.data === '\u0003').length, 1)
})

test('장치가 답하지 않는 터미널(끝남을 알 수 없음)에서는 실행 중으로 묶어 두지 않는다', async () => {
  const app = trackedApp({ answersHook: false })
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  const result = await runner.run(SESSION, parseCommands('echo hi'), 'echo hi')
  assert.equal(result.status, 'ran')
  assert.equal(app.writes.at(-1).data, 'echo hi\r')
  assert.deepEqual(plain(runner.snapshot(SESSION, 'echo hi')), { running: false, busy: false, runs: 1, exitCode: null, waiting: false })
})

test('장치를 모르는 셸(sh 등)에는 심는 줄을 쓰지 않는다', async () => {
  const app = trackedApp({ shell: 'sh' })
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  await runner.run(SESSION, parseCommands('echo hi'), 'echo hi')
  assert.deepEqual(app.writes.map((w) => w.data), ['echo hi\r'])
  assert.equal(runner.snapshot(SESSION, 'echo hi').runs, 1)
})

test('bash와 fish에도 제 문법의 장치를 심는다', async () => {
  for (const [shell, pattern] of [['bash', /PROMPT_COMMAND=/], ['fish', /--on-event fish_prompt/]]) {
    const app = trackedApp({ shell })
    const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
    await runner.run(SESSION, parseCommands('echo hi'), 'echo hi')
    assert.match(app.writes[0].data, pattern, shell)
    assert.equal(runner.snapshot(SESSION, 'echo hi').running, true, shell)
  }
})

test('실행 중에 터미널이 닫히면 실행 중이 풀린다', async () => {
  const app = trackedApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  await runner.run(SESSION, parseCommands('npm run dev'), 'npm run dev')
  app.viewOf('tab-1').state.set({ phase: 'closed', writable: false, info: { state: 'exited', shell: { name: 'zsh' } } })
  assert.deepEqual(plain(runner.snapshot(SESSION, 'npm run dev')), { running: false, busy: false, runs: 1, exitCode: null, waiting: false })
})

test('timing()은 실행 시작 시각과 완료 소요 시간을 기록하고, ST 종료 표시(\\x1b\\\\)도 알아본다', async () => {
  const app = trackedApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  assert.deepEqual(plain(runner.timing(SESSION, 'npm test')), { startedAt: null, durationMs: null })
  await runner.run(SESSION, parseCommands('npm test'), 'npm test')
  assert.equal(typeof runner.timing(SESSION, 'npm test').startedAt, 'number')
  assert.equal(runner.timing(SESSION, 'npm test').durationMs, null)
  await wait(5)
  app.emit('tab-1', 'ok\r\n\u001b]697;dshtr;0\u001b\\')
  assert.equal(runner.snapshot(SESSION, 'npm test').running, false)
  assert.equal(runner.timing(SESSION, 'npm test').startedAt, null)
  assert.equal(typeof runner.timing(SESSION, 'npm test').durationMs, 'number')
  assert.ok(runner.timing(SESSION, 'npm test').durationMs >= 0)
})

test('focus()는 플러그인이 연 터미널 탭을 앞으로 가져오고, watch()는 스타일 줄과 통계를 함께 넘긴다', async () => {
  const app = trackedApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  assert.equal(runner.focus(SESSION), false)
  let lastLines = null
  let lastStats = null
  runner.watch(SESSION, 'echo hi', (_text, lines, stats) => { lastLines = lines; lastStats = stats })
  await runner.run(SESSION, parseCommands('echo hi'), 'echo hi')
  app.emit('tab-1', '\u001b[32mhello\u001b[0m\r\n')
  assert.equal(lastLines[0][0].text, 'hello')
  assert.equal(lastLines[0][0].style.fg, '#56d364')
  assert.deepEqual(plain(lastStats), { lines: 1, truncated: false, trimmed: 0 })
  assert.equal(runner.focus(SESSION), true)
  assert.deepEqual(plain(app.calls.at(-1)), ['focus', 'tab-1'])
})

test('채울 자리가 있는 블록은 Enter 없이 넣고 "Enter 대기"로 둔다. 사용자가 Enter를 눌러 끝남 표시가 오면 풀린다', async () => {
  const app = trackedApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  const code = 'npx wrangler secret put <이름>'
  const result = await runner.run(SESSION, parseCommands(code), code)
  assert.equal(result.status, 'inserted')
  assert.equal(app.writes.at(-1).data, 'npx wrangler secret put <이름>', 'Enter(\\r)를 붙이지 않는다')
  assert.deepEqual(plain(runner.snapshot(SESSION, code)), { running: true, busy: true, runs: 0, exitCode: null, waiting: true })
  assert.equal(runner.timing(SESSION, code).startedAt, null, '사용자가 고치는 시간을 실행 시간으로 세지 않는다')
  assert.equal((await runner.run(SESSION, parseCommands('ls'), 'ls')).status, 'busy', '넣어 둔 줄 뒤에 다른 명령을 덧붙이지 않는다')
  app.emit('tab-1', `${MARK(0)}% `)
  assert.deepEqual(plain(runner.snapshot(SESSION, code)), { running: false, busy: false, runs: 1, exitCode: 0, waiting: false })
})

test('넣어 둔 줄은 중단(Ctrl+C)으로 지울 수 있고, 프롬프트가 돌아오면 풀린다', async () => {
  const app = trackedApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  const code = 'export TOKEN=YOUR_TOKEN'
  await runner.run(SESSION, parseCommands(code), code)
  assert.equal(runner.stop(SESSION), true)
  app.emit('tab-1', `^C\r\n${MARK(130)}`)
  assert.equal(runner.snapshot(SESSION, code).busy, false)
})

test('끝남을 알 수 없는 터미널에서도 채울 자리가 있으면 넣기만 한다', async () => {
  const app = fakeApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...FAST })
  const code = 'export TOKEN=YOUR_TOKEN'
  assert.equal((await runner.run(SESSION, parseCommands(code), code)).status, 'inserted')
  assert.equal(app.writes.at(-1).data, code)
  assert.equal(runner.snapshot(SESSION, code).busy, false)
})

test('실행 화면은 터미널 상태의 열 수(info.cols)로 줄을 꺾어, 셸이 다시 그린 긴 명령이 겹치지 않는다', async () => {
  const app = trackedApp()
  const runner = createRunner({ services: app.services, clipboard: app.clipboard, ...TRACK })
  let seen = ''
  runner.watch(SESSION, 'ls', (text) => { seen = text })
  await runner.run(SESSION, parseCommands('ls'), 'ls')
  const view = app.viewOf('tab-1')
  const snap = view.state.getSnapshot()
  view.state.set({ ...snap, info: { ...snap.info, cols: 10 } })
  app.emit('tab-1', `% echo 123456789\u001b[1A\u001b[4Decho 123456789\r\r\n`)
  assert.equal(seen, '% echo 123456789')
})
