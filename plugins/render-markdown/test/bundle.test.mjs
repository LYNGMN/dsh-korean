// 빌드물: lib/client.js가 src와 같고, DSH 로더 규칙(id·require)을 지키며, 4개 기능과 옵션 슬롯이 모두 등록된다.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import { buildClient, CHUNK, ID, ROOT } from '../scripts/build.mjs'

const read = (file) => readFileSync(join(ROOT, file), 'utf8')

test('lib/client.js는 src/로 다시 빌드한 결과와 같다(빌드 뒤 커밋을 잊지 않게)', async () => {
  assert.equal(read('lib/client.js'), await buildClient())
})

test('화면 번들은 react·react-dom만 공용 모듈로 받고 Harness Client 패키지를 쓰지 않는다', () => {
  const client = read('lib/client.js')
  const specs = new Set([...client.matchAll(/require\("([^"]+)"\)/g)].map((m) => m[1]))
  assert.deepEqual([...specs].sort(), ['react', 'react-dom'])
  // 파일 머리줄 버튼 자리 이름은 DSH 문서 미리 보기 보기 id라 글자로만 들어가요. 그 밖의 @deepseek-ai 글자는 없어야 해요.
  assert.doesNotMatch(client.replaceAll('@deepseek-ai/dsh-client-ui-sidebar-documentpreview', ''), /@deepseek-ai\//)
  assert.match(client, /\.async\("\.\/client\.mermaid\.js"\)/)
})

test('화면 번들을 DSH 로더에 올리면 옵션 카드, 각주, mermaid·mmd, markdown·md, 경로 바로가기, 파일 머리줄 버튼을 모두 등록한다', () => {
  const entries = []
  const styles = []
  const makeEl = (tag) => ({
    tagName: String(tag).toUpperCase(),
    dataset: {},
    style: {},
    hidden: false,
    children: [],
    setAttribute() {},
    removeAttribute() {},
    hasAttribute() { return false },
    getAttribute() { return null },
    appendChild(child) { this.children.push(child); return child },
    append(child) { this.children.push(child) },
    replaceChildren() {},
    querySelectorAll() { return [] },
    querySelector() { return null },
    remove() {
      const i = styles.indexOf(this)
      if (i >= 0) styles.splice(i, 1)
    },
  })
  const doc = {
    documentElement: { lang: 'ko', clientWidth: 1000, clientHeight: 800 },
    createElement: makeEl,
    createTreeWalker: () => ({ nextNode: () => false }),
    querySelectorAll: () => [],
    addEventListener() {},
    removeEventListener() {},
    head: { appendChild(tag) { styles.push(tag) }, append(tag) { styles.push(tag) } },
    body: makeEl('body'),
  }
  class FakeMutationObserver { observe() {} disconnect() {} }
  class FakeAbortController { constructor() { this.signal = { aborted: false } } abort() { this.signal.aborted = true } }
  const storageMap = new Map()
  const win = {
    document: doc,
    Element: function Element() {},
    AbortController: FakeAbortController,
    MutationObserver: FakeMutationObserver,
    localStorage: { getItem: (k) => storageMap.get(k) ?? null, setItem: (k, v) => storageMap.set(k, v) },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    setTimeout: () => 1,
    clearTimeout() {},
    addEventListener() {},
    removeEventListener() {},
    __ModuleLoader__: { load: (e) => entries.push(e) },
  }
  vm.runInNewContext(read('lib/client.js'), { document: doc, window: win })

  assert.equal(entries.length, 1)
  assert.equal(entries[0].id, ID)

  const fakeReact = new Proxy({
    Component: class Component {},
    useSyncExternalStore: (_sub, get) => get(),
  }, {
    get: (target, prop) => (prop in target ? target[prop] : () => null),
  })
  const plugin = entries[0].factory((name) => (name === 'react' || name === 'react-dom' ? fakeReact : null))
  assert.deepEqual([...plugin.inject], ['slots', 'locale'])

  const slots = []
  const dictionaries = []
  const injectedScopes = []
  const cleanups = []
  plugin.apply({
    effect(fn) {
      const out = fn()
      if (typeof out === 'function') cleanups.push(out)
    },
    locale: {
      register: (ns, dict) => { dictionaries.push([ns, Object.keys(dict)]); return () => {} },
      bind: () => (k) => k,
    },
    slots: {
      inject: (_name, fn) => slots.push(fn()),
      register: (opts, C) => ({ opts, C }),
    },
    inject: (services, fn) => {
      injectedScopes.push({ services, fn })
    },
  })

  assert.equal(dictionaries.length, 8)
  assert.deepEqual(dictionaries.map((d) => d[0]).sort(), [
    'dsh-doc-export',
    'dsh-file-actions',
    'dsh-markdown-card',
    'dsh-markdown-options',
    'dsh-mermaid',
    'dsh-scroll-nav',
    'footnote-hover',
    'path-links',
  ])

  const configSlot = slots.find((s) => s.opts.name === 'plugins.bundle.config')
  assert.ok(configSlot, '플러그인 상세 설정 슬롯 등록')
  assert.equal(configSlot.opts.key, ID)
  assert.equal(configSlot.opts.locale, 'dsh-markdown-options')

  const fenceSlots = slots.filter((s) => s.opts.name === 'conversation.chat.markdown.fence')
  assert.deepEqual(fenceSlots.map((s) => s.opts.key), ['mermaid', 'mmd', 'markdown', 'md'])

  const mermaidSlots = fenceSlots.filter((s) => s.opts.id === '@dsh-korean/render-markdown/fence')
  assert.deepEqual(mermaidSlots.map((s) => s.opts.key), ['mermaid', 'mmd'])
  assert.ok(mermaidSlots.every((s) => s.opts.locale === 'dsh-mermaid'))

  const mdSlots = fenceSlots.filter((s) => s.opts.id === '@dsh-korean/render-markdown/markdown-fence')
  assert.deepEqual(mdSlots.map((s) => s.opts.key), ['markdown', 'md'])
  assert.ok(mdSlots.every((s) => s.opts.locale === 'dsh-markdown-card'))

  assert.ok(styles.length >= 4, '초기 스타일 4종(옵션·각주·Mermaid·마크다운 카드) 등록')

  // Mermaid 옵션이 꺼지면 FenceSwitch가 원래 코드 블록 children을 그대로 돌려준다.
  const injectedProps = configSlot.opts.inject()
  injectedProps.store.set('mermaid', false)
  assert.equal(injectedProps.store.isEnabled('mermaid'), false)
  const fallbackChild = { type: 'pre', props: {} }
  assert.equal(mermaidSlots[0].C({ code: 'flowchart TD\nA-->B', children: fallbackChild }), fallbackChild)

  // 마크다운 카드 옵션이 꺼지면 MarkdownFenceSwitch가 원래 코드 블록 children을 그대로 돌려준다.
  injectedProps.store.set('markdownCard', false)
  assert.equal(injectedProps.store.isEnabled('markdownCard'), false)
  assert.equal(mdSlots[0].C({ lang: 'markdown', code: '# 제목', children: fallbackChild }), fallbackChild)

  // 파일 미리 보기 머리줄: 텍스트·코드·표·HTML 보기마다 같은 버튼을 등록한다.
  const fileSlots = slots.filter((s) => s.opts.name === 'sidebar.right.tab.document.action')
  const viewer = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview'
  assert.deepEqual(fileSlots.map((s) => s.opts.key), [`${viewer}/text`, `${viewer}/markdown`, `${viewer}/code`, `${viewer}/excel`, `${viewer}/html`])
  assert.ok(fileSlots.every((s) => s.opts.locale === 'dsh-file-actions'))

  assert.equal(injectedScopes.length, 2)
  assert.deepEqual([...injectedScopes[0].services], ['sidebarRight', 'sessions', 'remote', 'remote.session', 'remote.workspaceFiles'])
  assert.deepEqual([...injectedScopes[1].services], ['remote.workspaceFiles'])
  // 원격 범위가 준비되면 파일 전체 읽기가 workspaceFiles.readBytes로 이어진다.
  const reads = []
  injectedScopes[1].fn({
    effect: (fn) => cleanups.push(fn()),
    remote: { workspaceFiles: { readBytes: (...args) => { reads.push(args); return Promise.resolve({ ok: true, value: { data: new Uint8Array(), eof: true } }) } } },
  })
  assert.equal(reads.length, 0, '등록만으로는 파일을 읽지 않는다')
  assert.ok(styles.length >= 2, '두 기능을 끈 뒤에도 옵션·각주 스타일은 유지된다')
  for (const fn of cleanups) fn()
})

test('Mermaid 조각은 패키지 안 지연 조각 이름 규칙을 따르고, 조각 id로 등록하며, 동적 import가 없다', () => {
  assert.match(CHUNK, /^client\.[A-Za-z0-9][A-Za-z0-9._-]*\.js$/)
  assert.ok(existsSync(join(ROOT, 'lib', CHUNK)), 'npm run build로 만든다')
  const chunk = read(`lib/${CHUNK}`)
  assert.ok(chunk.startsWith('// Mermaid 12.'), chunk.slice(0, 80))
  assert.match(chunk, new RegExp(`id: '${ID}/${CHUNK.replace(/\./g, '\\.')}'`))
  assert.doesNotMatch(chunk, /\bimport\(/)
  assert.ok(chunk.length < 7 * 1024 * 1024, `조각 크기 ${chunk.length}`)
})
