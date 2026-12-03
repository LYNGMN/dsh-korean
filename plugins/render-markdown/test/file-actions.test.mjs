import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import { ROOT } from '../scripts/build.mjs'

const VIEWER = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview'
const ADDRESS = 'dsh-resource://file/session/s-1/notes/%ED%9A%8C%EC%9D%98%20%EB%A9%94%EB%AA%A8.txt'

function loadFileActions(hooks = {}) {
  const entries = []
  const win = { __ModuleLoader__: { load: (e) => entries.push(e) } }
  vm.runInNewContext(readFileSync(join(ROOT, 'lib/client.js'), 'utf8'), { window: win, document: { documentElement: { lang: 'ko' } }, TextDecoder })
  const fakeReact = {
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    Fragment: Symbol('Fragment'),
    Component: class Component {},
    useMemo: (fn) => fn(),
    useState: hooks.useState ?? ((init) => [init, () => {}]),
    useCallback: (fn) => fn,
    useEffect: () => {},
    useRef: (v) => ({ current: v }),
    useId: () => 'id',
    useSyncExternalStore: (_sub, get) => get(),
    createPortal: (node, target) => ({ portal: node, target }),
  }
  const internals = entries[0].factory((name) => (name === 'react' || name === 'react-dom' ? fakeReact : null)).internals
  return hooks.withReading ? { ...internals.fileActions, readingView: internals.readingView } : internals.fileActions
}

function fakeWin() {
  const saved = []
  const copied = []
  class FakeBlob { constructor(parts, opts) { this.parts = parts; this.type = opts.type } }
  const win = {
    saved,
    copied,
    Blob: FakeBlob,
    URL: { createObjectURL: (blob) => { saved.push({ blob }); return 'blob:1' }, revokeObjectURL() {} },
    setTimeout: (fn) => { fn(); return 1 },
    clearTimeout() {},
    navigator: { clipboard: { writeText: async (text) => { copied.push(text) } } },
    document: {
      documentElement: { lang: 'ko' },
      body: { appendChild() {} },
      createElement: () => ({ click() {}, remove() {}, set download(name) { saved.at(-1).name = name } }),
    },
  }
  return win
}

const bytesOf = (text) => new TextEncoder().encode(text)
// 번들은 vm 안에서 돌아 객체 원형이 달라요. 값만 견줘요.
const plain = (value) => JSON.parse(JSON.stringify(value))

test('파일 주소에서 세션·경로·원래 파일 이름과 확장자를 읽는다', () => {
  const fa = loadFileActions()
  assert.deepEqual(plain(fa.parseSessionFile(ADDRESS)), { sessionId: 's-1', path: 'notes/회의 메모.txt' })
  assert.deepEqual(plain(fa.parseSessionFile('dsh-resource://file/session/s-2//Users/me/a.log?line=3')), { sessionId: 's-2', path: '/Users/me/a.log' })
  assert.equal(fa.parseSessionFile('dsh-resource://file/absolute/Users/me/a.txt'), null)
  assert.equal(fa.parseSessionFile('https://example.com/a.txt'), null)
  assert.equal(fa.baseNameOf('notes/회의 메모.txt'), '회의 메모.txt')
  assert.equal(fa.extensionOf('data.CSV'), 'csv')
  assert.equal(fa.extensionOf('Makefile'), '')
  assert.equal(fa.mimeTypeOf('a.txt'), 'text/plain;charset=utf-8')
  assert.equal(fa.mimeTypeOf('a.json'), 'application/json;charset=utf-8')
  assert.equal(fa.mimeTypeOf('a.py'), 'text/plain;charset=utf-8')
  assert.equal(fa.mimeTypeOf('a.svg'), 'image/svg+xml;charset=utf-8')
})

test('텍스트·코드 보기는 늘, 통째로 받는 보기는 csv·tsv·html만 버튼을 띄운다', () => {
  const fa = loadFileActions()
  assert.deepEqual(plain([...fa.VIEWER_KEYS]), [`${VIEWER}/text`, `${VIEWER}/markdown`, `${VIEWER}/code`, `${VIEWER}/excel`, `${VIEWER}/html`])
  const text = { kind: 'text', text: 'a', pages: [], eof: true }
  for (const path of ['a.txt', 'a.log', 'a.py', 'a.json', 'README', 'a.yaml']) assert.equal(fa.supportsContent(text, path), true, path)
  const bytes = { kind: 'bytes', data: bytesOf('a,b') }
  assert.equal(fa.supportsContent(bytes, 'a.csv'), true)
  assert.equal(fa.supportsContent(bytes, 'a.tsv'), true)
  assert.equal(fa.supportsContent(bytes, 'index.html'), true)
  assert.equal(fa.supportsContent(bytes, 'book.xlsx'), false)
  assert.equal(fa.supportsContent({ kind: 'renderer' }, 'a.docx'), false)
  assert.equal(fa.supportsContent(undefined, 'a.txt'), false)
})

test('복사: 끝까지 읽힌 글자는 그대로 쓰고, 일부만 읽혔으면 파일 전체를 다시 받는다', async () => {
  const fa = loadFileActions()
  const file = { sessionId: 's-1', path: 'big.txt' }
  const reads = []
  const read = async (...args) => { reads.push(args); return { ok: true, value: { data: bytesOf('1\n2\n3\n'), eof: true } } }

  assert.equal(await fa.loadFileText({ content: { kind: 'text', text: '짧은 글', eof: true }, file, read }), '짧은 글')
  assert.equal(reads.length, 0)

  assert.equal(await fa.loadFileText({ content: { kind: 'text', text: '1', eof: false }, file, read }), '1\n2\n3\n')
  assert.deepEqual(plain(reads[0].slice(0, 2)), ['s-1', 'big.txt'])

  assert.equal(await fa.loadFileText({ content: { kind: 'bytes', data: bytesOf('a,b\n1,2') }, file: { sessionId: 's', path: 'a.csv' } }), 'a,b\n1,2')

  await assert.rejects(
    fa.loadFileText({ content: { kind: 'text', text: '1', eof: false }, file, read: async () => ({ ok: false, error: { code: 'too-large' } }) }),
    (error) => error.code === 'read',
  )
  await assert.rejects(
    fa.loadFileText({ content: { kind: 'text', text: '1', eof: false }, file, read: null }),
    (error) => error.code === 'incomplete',
  )
  await assert.rejects(
    fa.loadFileText({ content: { kind: 'bytes', data: new Uint8Array([0xff, 0xfe, 0x00]) }, file: { sessionId: 's', path: 'a.csv' } }),
    (error) => error.code === 'notText',
  )
})

test('다운로드: 원본 바이트를 원래 이름·확장자로 저장하고, 읽기가 없으면 끝까지 읽힌 글자를 저장한다', async () => {
  const fa = loadFileActions()
  const original = bytesOf('원본\r\n줄바꿈 그대로\n')
  const read = async () => ({ ok: true, value: { data: original, eof: true } })

  const win = fakeWin()
  const result = await fa.saveFile({ content: { kind: 'text', text: '원본\n줄바꿈 그대로', eof: true }, file: { sessionId: 's', path: 'logs/app.log' }, read, win })
  assert.deepEqual(plain(result), { name: 'app.log', ok: true })
  assert.equal(win.saved[0].name, 'app.log')
  assert.equal(win.saved[0].blob.parts[0], original)
  assert.equal(win.saved[0].blob.type, 'text/plain;charset=utf-8')

  const win2 = fakeWin()
  const fallback = await fa.saveFile({ content: { kind: 'text', text: 'print(1)', eof: true }, file: { sessionId: 's', path: 'main.py' }, read: null, win: win2 })
  assert.deepEqual(plain(fallback), { name: 'main.py', ok: true })
  assert.equal(win2.saved[0].blob.parts[0], 'print(1)')
})

test('머리줄 버튼: 아이콘 버튼 두 개와 알림 칸을 그리고, 지원하지 않는 내용이면 아무것도 그리지 않는다', async () => {
  const states = []
  const fa = loadFileActions({ useState: (init) => { const cell = [init, (v) => states.push(v)]; return cell } })
  const win = fakeWin()
  const read = async () => ({ ok: true, value: { data: bytesOf('전체 내용'), eof: true } })
  const FileActions = fa.createFileActions({ getRead: () => read, win })
  const useTabInfo = () => ({ tab: { contentId: ADDRESS, signal: undefined } })

  const tree = FileActions({ content: { kind: 'text', text: '일부', pages: [], eof: false }, useTabInfo, t: (k) => k })
  assert.equal(tree.props['aria-label'], '파일 도구')
  const [copyBtn, downloadBtn, live] = tree.children.filter(Boolean)
  assert.equal(tree.children.filter(Boolean).length, 3, '보기 종류를 모르면 눈 버튼이 없어요')
  assert.equal(copyBtn.props['aria-label'], '파일 내용 전체 복사')
  assert.equal(downloadBtn.props['aria-label'], '파일 다운로드')
  assert.equal(downloadBtn.props.title, '회의 메모.txt 파일로 저장해요')
  assert.equal(live.props.role, 'status')

  const event = { preventDefault() {}, stopPropagation() {} }
  await copyBtn.props.onClick(event)
  assert.deepEqual(win.copied, ['전체 내용'])
  await downloadBtn.props.onClick(event)
  assert.equal(win.saved[0].name, '회의 메모.txt')
  assert.ok(states.includes('done'))
  assert.ok(states.includes('파일 내용을 모두 복사했어요.'))
  assert.ok(states.includes('회의 메모.txt 파일을 저장했어요.'))

  assert.equal(FileActions({ content: { kind: 'bytes', data: new Uint8Array() }, useTabInfo: () => ({ tab: { contentId: 'dsh-resource://file/session/s/book.xlsx' } }) }), null)
  assert.equal(FileActions({ content: { kind: 'text', text: '', eof: true }, useTabInfo: () => ({ tab: { contentId: 'about:blank' } }) }), null)
})

test('읽기 모드: 탭마다 기본과 다른 화면을 기억하고, 눈 버튼은 md에서 켜진 채·txt에서 꺼진 채로 시작한다', () => {
  const fa = loadFileActions({ withReading: true })
  const { createModeStore, READING } = fa.readingView
  assert.deepEqual(plain(READING), { markdown: { readingByDefault: true, overlay: 'raw' }, text: { readingByDefault: false, overlay: 'formatted' } })

  const modes = createModeStore()
  let calls = 0
  const off = modes.subscribe(() => { calls += 1 })
  modes.toggle('t1')
  assert.equal(modes.isFlipped('t1'), true)
  assert.equal(modes.isFlipped('t2'), false)
  modes.toggle('t1')
  assert.equal(modes.isFlipped('t1'), false)
  off()
  modes.toggle('t1')
  assert.equal(calls, 2)

  const win = fakeWin()
  const eyeOf = (viewer, path, store) => {
    const FileActions = fa.createFileActions({ getRead: () => null, win, viewer, modes: store })
    const tree = FileActions({ content: { kind: 'text', text: '# 제목', eof: true }, useTabInfo: () => ({ tab: { id: 'tab-1', contentId: `dsh-resource://file/session/s/${path}` } }) })
    return tree.children.filter(Boolean)[0]
  }

  const store = createModeStore()
  const mdEye = eyeOf('markdown', 'README.md', store)
  assert.equal(mdEye.props['data-action'], 'reading')
  assert.equal(mdEye.props['aria-label'], '읽기 모드')
  assert.equal(mdEye.props['aria-pressed'], 'true')
  assert.equal(mdEye.props.title, '원문(Raw)으로 봐요')
  mdEye.props.onClick({ preventDefault() {}, stopPropagation() {} })
  assert.equal(store.isFlipped('tab-1'), true)
  const mdEyeAfter = eyeOf('markdown', 'README.md', store)
  assert.equal(mdEyeAfter.props['aria-pressed'], 'false')
  assert.equal(mdEyeAfter.props.title, '서식을 적용한 읽기 모드로 봐요')

  const txtEye = eyeOf('text', 'notes.txt', createModeStore())
  assert.equal(txtEye.props['aria-pressed'], 'false')
  assert.equal(txtEye.props.title, '서식을 적용한 읽기 모드로 봐요')

  assert.notEqual(eyeOf('code', 'main.py', createModeStore()).props['data-action'], 'reading', '코드 보기에는 눈 버튼이 없어요')
})

test('읽기 모드 화면: 원문은 pre로 그대로, 서식은 마크다운 문서로 그리고, 본문은 머리줄 위쪽 틀에서 찾는다', () => {
  const fa = loadFileActions({ withReading: true })
  const { ReadingView, findPreviewBody } = fa.readingView
  const raw = ReadingView({ overlay: 'raw', text: '# 제목\n본문' })
  assert.equal(raw.type, 'pre')
  assert.equal(raw.props['data-dshrd-view'], 'raw')
  assert.deepEqual(raw.children, ['# 제목\n본문'])
  const formatted = ReadingView({ overlay: 'formatted', text: '# 제목' })
  assert.equal(formatted.props['data-dshrd-view'], 'formatted')
  assert.equal(formatted.children[0].props.code, '# 제목')

  const body = { matches: (sel) => sel === '[data-textpreview-body]' }
  const frame = { matches: () => false, querySelector: (sel) => (sel === '[data-textpreview-body]' ? body : null), parentElement: null }
  const header = { matches: () => false, querySelector: () => null, parentElement: frame }
  assert.equal(findPreviewBody({ parentElement: header }), body)
  assert.equal(findPreviewBody({ parentElement: body }), null, '본문 안에 있으면 찾지 않아요')
  assert.equal(findPreviewBody(null), null)
})
