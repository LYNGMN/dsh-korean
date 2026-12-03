// 화면 번들(client.js) 시험. 가짜 React로 컴포넌트 나무를 보고,
// 입력 안내는 npx 캐시의 Playwright가 있으면 실제 DOM에서 돌린다(없으면 건너뜀).
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import vm from 'node:vm'

const here = dirname(fileURLToPath(import.meta.url))
const CLIENT = readFileSync(join(here, '..', 'client.js'), 'utf8')

const React = {
  createElement: (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat() }),
  useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
  useRef: (init) => ({ current: init ?? null }),
  useEffect: () => {},
}

function loadBundle({ body = { locale: 'ko', hints: {}, restart: false }, storage = {} } = {}) {
  let registered
  const required = []
  const fetches = []
  const sandbox = {
    window: { __ModuleLoader__: { load: (entry) => { registered = entry } }, addEventListener: () => {}, removeEventListener: () => {} },
    document: { createElement: () => ({ dataset: {}, remove: () => {} }), head: { appendChild: () => {} } },
    sessionStorage: { getItem: (k) => storage[k] ?? null, setItem: (k, v) => { storage[k] = String(v) } },
    fetch: async (url, init) => { fetches.push([url, init]); return { ok: true, json: async () => body } },
    MutationObserver: class { observe() {} disconnect() {} },
    JSON, Set, Promise, String,
  }
  vm.runInNewContext(CLIENT, sandbox)
  const mod = registered.factory((name) => {
    required.push(name)
    if (name === 'react') return React
    throw new Error(`unexpected require ${name}`)
  })
  return { id: registered.id, mod, required, fetches, storage }
}

function mount(mod) {
  const slots = {}
  mod.apply({
    effect: (fn) => { fn() },
    slots: { inject: (_name, fn) => fn(), register: (opts, Component) => { slots[opts.name] = { opts, Component } } },
  })
  return slots
}

const text = (node) => (node == null || node === false ? '' : typeof node === 'string' ? node
  : (node.children ?? []).map(text).join(''))
const find = (node, pred, out = []) => {
  if (node && typeof node === 'object') {
    if (pred(node)) out.push(node)
    for (const child of node.children ?? []) find(child, pred, out)
  }
  return out
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

test('the bundle registers under the package name and needs only react and slots', () => {
  const { id, mod, required } = loadBundle()
  assert.equal(id, '@dsh-korean/input-skill-hints')
  assert.deepEqual([...mod.inject], ['slots'])
  assert.deepEqual(required, ['react'])
})

test('ghostHint fills in only after a lone /skill with a known hint', () => {
  const { ghostHint } = loadBundle().mod.apply.testing
  const hints = { 'gstack-cso': '[--diff 변경분만]', empty: '' }
  assert.equal(ghostHint('/gstack-cso', hints), ' [--diff 변경분만]')
  assert.equal(ghostHint('/gstack-cso ', hints), '[--diff 변경분만]')
  assert.equal(ghostHint('/gstack-cso --diff', hints), null, 'typing more removes it')
  assert.equal(ghostHint('/unknown', hints), null)
  assert.equal(ghostHint('/empty', hints), null)
  assert.equal(ghostHint('hello /gstack-cso', hints), null)
  assert.equal(ghostHint('/gstack-cso\n', hints), null, 'newline removes it')
  assert.equal(ghostHint('', hints), null)
})

// 실제 `~/.agents/skill-hints.json` 안내(2026-11-25)에서 가져온 것.
const REAL_HINTS = {
  cso: '[--comprehensive 정밀 | --doctor 준비 점검 | --diff 변경분만 | --code 코드 | --infra 인프라 | --supply-chain 공급망 | --owasp OWASP 기준 | --resume 이어서 | --recheck 재확인]',
  'gstack-cso': '[--diff 변경분만 | --comprehensive 정밀]',
  benchmark: '[URL] [--baseline 기준선 | --quick 빠르게 | --pages 페이지 지정 | --diff 변경분만 | --trend 추세]',
  impeccable: '[polish 다듬기 | audit 점검 | critique 평가 | layout 배치 | adapt 반응형] [대상]',
  qa: '[--quick 빠르게 | --exhaustive 전부] [--regression 회귀 비교] [URL 또는 대상]',
  'ios-qa': '[--tailnet 원격 연결 | --recording 녹화 표시 | --cold 처음부터 | demo 시연] [확인할 화면이나 기능]',
  'plan-eng-review': '[계획 파일 | branch diff 브랜치 변경분]',
  'plan-devex-review': '[계획 파일] [DX 확장 | DX 다듬기 | 급한 것만]',
  retro: '[compare 이전 비교 | global 전체 프로젝트] [기간 예: 24h 7d 14d 30d]',
  verify: '[quick 빠르게 | pre-commit 커밋 직전]',
  review: '[검토할 코드나 변경분]',
}

test('hintChoices keeps lowercase words that have a description, in hint order', () => {
  const { hintChoices } = loadBundle().mod.apply.testing
  const words = (hint) => [...hintChoices(hint).map((c) => c.word)]
  assert.deepEqual(words(REAL_HINTS['gstack-cso']), ['--diff', '--comprehensive'])
  assert.deepEqual(words(REAL_HINTS.benchmark), ['--baseline', '--quick', '--pages', '--diff', '--trend'], '[URL] has no description')
  assert.deepEqual(words(REAL_HINTS.impeccable), ['polish', 'audit', 'critique', 'layout', 'adapt'], '[대상] is a placeholder')
  assert.deepEqual(words(REAL_HINTS['plan-eng-review']), ['branch diff'])
  assert.deepEqual(words(REAL_HINTS['plan-devex-review']), [], 'Korean and capitalised labels are not words to type')
  assert.deepEqual(words(REAL_HINTS.retro), ['compare', 'global'])
  assert.deepEqual(words(REAL_HINTS.verify), ['quick', 'pre-commit'])
  assert.deepEqual(words(REAL_HINTS.review), [])
  assert.deepEqual([...hintChoices(REAL_HINTS["ios-qa"]).map((c) => c.option)], [true, true, true, false])
  assert.deepEqual(words(''), [])
  assert.deepEqual(words(null), [])
  assert.deepEqual(words('--diff 변경분만'), [], 'only inside [ ]')
})

test('completeOption fills the rest of the first matching option', () => {
  const { completeOption } = loadBundle().mod.apply.testing
  const c = (text) => completeOption(text, REAL_HINTS)
  assert.equal(c('/gstack-cso --d'), 'iff')
  assert.equal(c('/gstack-cso --c'), 'omprehensive')
  assert.equal(c('/cso --d'), 'octor', 'several match: the first in hint order')
  assert.equal(c('/cso --di'), 'ff')
  assert.equal(c('/cso --diff'), null, 'fully typed')
  assert.equal(c('/cso --diff '), null, 'ends with a space')
  assert.equal(c('/cso --doctor --d'), 'iff', 'an option already typed is not offered again')
  assert.equal(c('/cso --x'), null)
  assert.equal(c('/cso --'), null, 'needs a letter after the dashes')
  assert.equal(c('/cso -'), null)
  assert.equal(c('/cso -d'), null)
  assert.equal(c('/cso --D'), null, 'options are lowercase')
  assert.equal(c('/benchmark https://example.com --q'), 'uick', 'options match anywhere')
  assert.equal(c('/qa --quick --r'), 'egression')
  assert.equal(c('/unknown --d'), null)
  assert.equal(c('/review --d'), null)
  assert.equal(c('hello /cso --d'), null)
  assert.equal(c('/cso'), null)
  assert.equal(c(''), null)
})

test('completeOption fills bare sub-command words only as the first argument', () => {
  const { completeOption } = loadBundle().mod.apply.testing
  const c = (text) => completeOption(text, REAL_HINTS)
  assert.equal(c('/impeccable p'), 'olish')
  assert.equal(c('/impeccable a'), 'udit', 'audit comes before adapt')
  assert.equal(c('/impeccable ad'), 'apt')
  assert.equal(c('/impeccable polish'), null)
  assert.equal(c('/impeccable polish a'), null, 'second word is the target, not a sub-command')
  assert.equal(c('/impeccable 버튼 p'), null)
  assert.equal(c('/ios-qa --tailnet d'), 'emo', 'options before it are fine')
  assert.equal(c('/ios-qa d'), 'emo')
  assert.equal(c('/ios-qa --c'), 'old', 'bare words are not offered for --')
  assert.equal(c('/impeccable --p'), null, 'and options are not offered for bare words')
  assert.equal(c('/plan-eng-review b'), 'ranch diff')
  assert.equal(c('/plan-eng-review branch d'), 'iff', 'two-word choices continue')
  assert.equal(c('/verify pre'), '-commit')
  assert.equal(c('/retro 7'), null)
})

test('hintChoices and completeOption/completeArgs support pipe-separated command choices like [prompt|fix|reset]', () => {
  const { hintChoices, completeOption, completeArgs } = loadBundle().mod.apply.testing
  const words = (hint) => [...hintChoices(hint).map((c) => c.word)]
  assert.deepEqual(words('[prompt|fix|reset]'), ['prompt', 'fix', 'reset'])
  assert.deepEqual(words('[off|메시지]'), ['off'])
  assert.deepEqual(words('[<목표>|clear|edit <목표>|pause|resume]'), ['clear', 'edit', 'pause', 'resume'])
  assert.deepEqual(words('[last [here] | add <명령> | remove <번호> | on | off]'), ['last', 'add', 'remove', 'on', 'off'])
  assert.deepEqual(words('[task]'), [], 'single-word placeholders without descriptions stay excluded')
  assert.deepEqual(words('[provider]'), [])

  const hints = { 'tool-repairs': '[prompt|fix|reset]', allow: '[last [here] | add <명령> | remove <번호> | on | off]' }
  assert.equal(completeOption('/tool-repairs p', hints), 'rompt')
  assert.equal(completeOption('/tool-repairs pr', hints), 'ompt')
  assert.equal(completeOption('/tool-repairs f', hints), 'ix')
  assert.equal(completeOption('/tool-repairs r', hints), 'eset')
  assert.equal(completeOption('/tool-repairs prompt', hints), null)
  assert.equal(completeOption('/allow l', hints), 'ast')
  assert.equal(completeOption('/allow re', hints), 'move')
  assert.equal(completeArgs('pr', '[prompt|fix|reset]'), 'ompt')
  assert.equal(completeArgs('f', '[prompt|fix|reset]'), 'ix')
  assert.equal(completeArgs('prompt ', '[prompt|fix|reset]'), null)
  assert.equal(completeArgs('prompt f', '[prompt|fix|reset]'), null)
})

test('attachHint learns DSH command hints from --dsh-composer-hint for both inline text and chip composers', () => {
  let registered
  let observerCb = null
  const sandbox = {
    window: { __ModuleLoader__: { load: (entry) => { registered = entry } }, addEventListener: () => {}, removeEventListener: () => {} },
    document: { createElement: () => ({ dataset: {}, remove: () => {} }), head: { appendChild: () => {} } },
    sessionStorage: { getItem: () => null, setItem: () => {} },
    fetch: async () => ({ ok: true, json: async () => ({ locale: 'ko', hints: {}, restart: false }) }),
    MutationObserver: class {
      constructor(cb) { observerCb = cb }
      observe() {}
      disconnect() {}
      takeRecords() { return [] }
    },
    JSON, Set, Map, WeakMap, Object, Array, Promise, String,
  }
  vm.runInNewContext(CLIENT, sandbox)
  const mod = registered.factory((name) => {
    if (name === 'react') return React
    throw new Error(`unexpected require ${name}`)
  })
  const { attachHint } = mod.apply.testing

  const props = new Map()
  const input = {
    textContent: '',
    style: {
      getPropertyValue: (k) => props.get(k) ?? '',
      setProperty: (k, v) => props.set(k, v),
      removeProperty: (k) => props.delete(k),
    },
    querySelectorAll: (sel) => (sel === 'p' ? [{}] : []),
    hasAttribute: () => false,
  }
  const card = {
    querySelector: (sel) => (sel === '[data-composer-input]' ? input : null),
    querySelectorAll: () => [],
    addEventListener: () => {},
    removeEventListener: () => {},
  }
  const detach = attachHint(card)

  // 1) Inline command text: DSH shows "[prompt|fix|reset]" on "/tool-repairs ", then clears it when user types "pr".
  input.textContent = '/tool-repairs '
  input.style.setProperty('--dsh-composer-hint', '"[prompt|fix|reset]"')
  observerCb()
  assert.equal(input.style.getPropertyValue('--dsh-composer-hint'), '"[prompt|fix|reset]"', 'leaves DSH hint untouched')

  input.textContent = '/tool-repairs pr'
  input.style.removeProperty('--dsh-composer-hint')
  observerCb()
  assert.equal(input.style.getPropertyValue('--dsh-composer-hint'), '"ompt"', 'offers remaining letters for Tab completion')

  // 2) Claimed command chip outside input.textContent: empty text with DSH hint, then user types "pr".
  input.textContent = ''
  input.style.setProperty('--dsh-composer-hint', '"[prompt|fix|reset]"')
  observerCb()
  assert.equal(input.style.getPropertyValue('--dsh-composer-hint'), '"[prompt|fix|reset]"')

  input.textContent = 'pr'
  input.style.removeProperty('--dsh-composer-hint')
  observerCb()
  assert.equal(input.style.getPropertyValue('--dsh-composer-hint'), '"ompt"')

  // Clearing back to empty without DSH hint drops activeClaimHint so normal typing is unaffected.
  input.textContent = ''
  input.style.removeProperty('--dsh-composer-hint')
  observerCb()
  input.textContent = 'pr'
  observerCb()
  assert.equal(input.style.getPropertyValue('--dsh-composer-hint'), '')

  detach()
})

test('two slots: a hidden hook in the composer card and the restart notice in the dock', async () => {
  const { mod, fetches } = loadBundle()
  const slots = mount(mod)
  assert.deepEqual(Object.keys(slots).sort(), ['conversation.composer.dock', 'conversation.input.overlay'])
  assert.equal(slots['conversation.input.overlay'].opts.id, 'dsh-skill-hints')
  const hook = slots['conversation.input.overlay'].Component({})
  assert.equal(hook.type, 'span')
  assert.equal(hook.props.hidden, true)
  assert.equal(JSON.stringify(fetches[0]), JSON.stringify(['api/dsh-skill-hints', { cache: 'no-store' }]))
  await settle()
  assert.equal(slots['conversation.composer.dock'].Component({}), null, 'nothing to show without a rewrite')
})

test('the restart notice speaks the host language, is a status with a labelled close button', async () => {
  const { mod } = loadBundle({ body: { locale: 'ko', hints: {}, restart: true } })
  const slots = mount(mod)
  await settle()
  const tree = slots['conversation.composer.dock'].Component({})
  assert.equal(tree.props.role, 'status')
  assert.match(text(tree), /DSH를 완전히 종료\(⌘Q\)했다가 다시 켜면/u)
  const [button] = find(tree, (n) => n.type === 'button')
  assert.equal(button.props['aria-label'], '알림 닫기')
  assert.equal(button.props.type, 'button')

  const en = loadBundle({ body: { locale: 'en', hints: {}, restart: true } })
  const enSlots = mount(en.mod)
  await settle()
  assert.match(text(enSlots['conversation.composer.dock'].Component({})), /Quit DSH \(⌘Q\)/u)
})

test('closing the notice is remembered for this window', async () => {
  const storage = {}
  const first = loadBundle({ body: { locale: 'ko', hints: {}, restart: true }, storage })
  const slots = mount(first.mod)
  await settle()
  const [button] = find(slots['conversation.composer.dock'].Component({}), (n) => n.type === 'button')
  button.props.onClick()
  assert.equal(storage['dsh-skill-hints:restart-dismissed'], '1')
  const again = loadBundle({ body: { locale: 'ko', hints: {}, restart: true }, storage })
  const againSlots = mount(again.mod)
  await settle()
  assert.equal(againSlots['conversation.composer.dock'].Component({}), null)
})

// ── 실제 DOM에서 입력 안내 ───────────────────────────────────
async function loadPlaywright() {
  const base = join(homedir(), '.npm', '_npx')
  if (!existsSync(base)) return null
  for (const dir of readdirSync(base)) {
    const file = join(base, dir, 'node_modules', 'playwright', 'index.mjs')
    if (existsSync(file)) return import(pathToFileURL(file).href)
  }
  return null
}
function cachedChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH
  const base = join(homedir(), 'Library', 'Caches', 'ms-playwright')
  if (existsSync(base)) {
    for (const d of readdirSync(base).filter((x) => x.startsWith('chromium_headless_shell-')).sort().reverse()) {
      for (const sub of ['chrome-headless-shell-mac-arm64', 'chrome-headless-shell-linux64']) {
        const exe = join(base, d, sub, 'chrome-headless-shell')
        if (existsSync(exe)) return exe
      }
    }
  }
  for (const exe of ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium']) {
    if (existsSync(exe)) return exe
  }
  return undefined
}
const pw = await loadPlaywright()

test('in a real composer the hint follows typing and leaves DSH command hints alone', { skip: pw ? false : 'Playwright not found in the npx cache' }, async () => {
  const executablePath = cachedChromium()
  const browser = await pw.chromium.launch(executablePath ? { executablePath } : {})
  try {
    const page = await browser.newPage()
    await page.setContent('<div data-composer-card><div data-composer-input contenteditable><p></p></div></div>')
    await page.evaluate((source) => {
      window.fetch = async () => ({ ok: true, json: async () => ({ locale: 'ko', hints: { 'gstack-cso': '[--diff 변경분만]' }, restart: false }) })
      window.__ModuleLoader__ = { load: (entry) => { window.__bundle = entry.factory(() => ({ createElement() {}, useEffect() {}, useRef() {}, useState() {} })) } }
      new Function(source)()
    }, CLIENT)
    const hint = () => page.evaluate(() => document.querySelector('[data-composer-input]').style.getPropertyValue('--dsh-composer-hint'))
    const type = (html) => page.evaluate((h) => { document.querySelector('[data-composer-input]').innerHTML = h }, html)
    await page.evaluate(async () => {
      const { attachHint, store } = window.__bundle.apply.testing
      await store.refresh()
      window.__detach = attachHint(document.querySelector('[data-composer-card]'))
    })

    await type('<p>/gstack-cso</p>')
    await page.waitForFunction(() => document.querySelector('[data-composer-input]').style.getPropertyValue('--dsh-composer-hint') !== '')
    assert.equal(await hint(), '" [--diff 변경분만]"')
    await type('<p>/gstack-cso --diff</p>')
    await page.waitForFunction(() => document.querySelector('[data-composer-input]').style.getPropertyValue('--dsh-composer-hint') === '')
    await type('<p>/gstack-cso</p><p>more</p>')
    await page.waitForTimeout(30)
    assert.equal(await hint(), '', 'two paragraphs: no hint')
    await type('<p><span>/gstack-cso</span><br><br></p>')
    await page.waitForTimeout(30)
    assert.equal(await hint(), '', 'inline Shift+Enter break: no hint')

    // DSH 명령 안내가 먼저 있으면 그대로 둔다.
    await page.evaluate(() => {
      const input = document.querySelector('[data-composer-input]')
      input.style.setProperty('--dsh-composer-hint', '"<objective>"')
      input.innerHTML = '<p>/gstack-cso</p>'
    })
    await page.waitForTimeout(30)
    assert.equal(await hint(), '"<objective>"')

    // 떼어 내면 자기가 넣은 값만 지운다.
    await page.evaluate(() => {
      const input = document.querySelector('[data-composer-input]')
      input.style.removeProperty('--dsh-composer-hint')
      input.innerHTML = '<p>/gstack-cso </p>'
    })
    await page.waitForFunction(() => document.querySelector('[data-composer-input]').style.getPropertyValue('--dsh-composer-hint') !== '')
    assert.equal(await hint(), '"[--diff 변경분만]"')
    await page.evaluate(() => window.__detach())
    assert.equal(await hint(), '')
  } finally {
    await browser.close()
  }
})

test('in a real composer Tab and → fill the option, and pass through otherwise', { skip: pw ? false : 'Playwright not found in the npx cache' }, async () => {
  const executablePath = cachedChromium()
  const browser = await pw.chromium.launch(executablePath ? { executablePath } : {})
  try {
    const page = await browser.newPage()
    await page.setContent('<div data-composer-card><div data-composer-input contenteditable="true" style="white-space:pre-wrap"><p></p></div></div><button>next</button>')
    await page.evaluate((source) => {
      window.fetch = async () => ({ ok: true, json: async () => ({ locale: 'ko', hints: { 'gstack-cso': '[--diff 변경분만 | --comprehensive 정밀]' }, restart: false }) })
      window.__ModuleLoader__ = { load: (entry) => { window.__bundle = entry.factory(() => ({ createElement() {}, useEffect() {}, useRef() {}, useState() {} })) } }
      new Function(source)()
      const input = document.querySelector('[data-composer-input]')
      // DSH 붙여넣기 대신: 커서 자리에 글을 넣고 기본 동작을 막는다.
      input.addEventListener('paste', (event) => {
        event.preventDefault()
        document.execCommand('insertText', false, event.clipboardData.getData('text/plain'))
      })
      // 우리가 먹지 않은 키만 여기까지 온다.
      window.__passed = []
      window.addEventListener('keydown', (event) => { window.__passed.push(event.key) })
    }, CLIENT)
    await page.evaluate(async () => {
      const { attachHint, store } = window.__bundle.apply.testing
      await store.refresh()
      window.__detach = attachHint(document.querySelector('[data-composer-card]'))
    })
    const state = () => page.evaluate(() => {
      const input = document.querySelector('[data-composer-input]')
      return { text: input.textContent, hint: input.style.getPropertyValue('--dsh-composer-hint'), focused: document.activeElement === input, passed: window.__passed.splice(0) }
    })
    const setText = (text, caret = text.length) => page.evaluate(([t, at]) => {
      const input = document.querySelector('[data-composer-input]')
      input.innerHTML = '<p></p>'
      input.firstChild.textContent = t
      input.focus()
      const range = document.createRange()
      range.setStart(input.firstChild.firstChild, at)
      range.collapse(true)
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      window.__passed = []
    }, [text, caret])
    const settled = () => page.waitForTimeout(30)

    await setText('/')
    await page.keyboard.type('gstack-cso --d')
    await settled()
    let s = await state()
    assert.equal(s.hint, '"iff"', 'the rest of --diff is shown in grey')
    await page.keyboard.press('Tab')
    await settled()
    s = await state()
    assert.equal(s.text, '/gstack-cso --diff ', 'Tab fills the rest and a space')
    assert.equal(s.focused, true, 'focus stays in the composer')
    assert.deepEqual(s.passed.filter((k) => k === 'Tab'), [], 'Tab was ours')
    assert.equal(s.hint, '')

    await page.keyboard.type('--c')
    await settled()
    assert.equal((await state()).hint, '"omprehensive"')
    await page.keyboard.press('ArrowRight')
    await settled()
    assert.equal((await state()).text, '/gstack-cso --diff --comprehensive ', '→ fills too')

    // 메뉴가 열려 있으면 Tab은 DSH 몫이다.
    await setText('/gstack-cso --d')
    await page.evaluate(() => { document.querySelector('[data-composer-card]').insertAdjacentHTML('beforeend', '<div data-trigger-menu></div>') })
    await settled()
    await page.keyboard.press('Tab')
    s = await state()
    assert.equal(s.text, '/gstack-cso --d', 'menu open: untouched')
    assert.deepEqual(s.passed, ['Tab'])
    await page.evaluate(() => document.querySelector('[data-trigger-menu]').remove())

    // 커서가 끝이 아니면 지나보낸다.
    await setText('/gstack-cso --d', 5)
    await settled()
    await page.keyboard.press('ArrowRight')
    s = await state()
    assert.equal(s.text, '/gstack-cso --d')
    assert.deepEqual(s.passed, ['ArrowRight'])

    // Shift+Tab과 한글 조합 중은 지나보낸다.
    await setText('/gstack-cso --d')
    await settled()
    await page.keyboard.press('Shift+Tab')
    s = await state()
    assert.equal(s.text, '/gstack-cso --d')
    assert.deepEqual(s.passed, ['Shift', 'Tab'])
    await setText('/gstack-cso --d')
    await page.evaluate(() => document.querySelector('[data-composer-input]').setAttribute('data-composer-composing', ''))
    await settled()
    await page.keyboard.press('Tab')
    s = await state()
    assert.equal(s.text, '/gstack-cso --d')
    assert.deepEqual(s.passed, ['Tab'])
    await page.evaluate(() => document.querySelector('[data-composer-input]').removeAttribute('data-composer-composing'))

    // DSH 명령 안내가 보이는 중이면 채우지 않는다.
    await setText('/gstack-cso --d')
    await page.evaluate(() => document.querySelector('[data-composer-input]').style.setProperty('--dsh-composer-hint', '"<objective>"'))
    await settled()
    await page.keyboard.press('Tab')
    s = await state()
    assert.equal(s.text, '/gstack-cso --d')
    assert.equal(s.hint, '"<objective>"')
    assert.deepEqual(s.passed, ['Tab'])

    // 떼어 내면 키를 더는 받지 않는다.
    await page.evaluate(() => document.querySelector('[data-composer-input]').style.removeProperty('--dsh-composer-hint'))
    await setText('/gstack-cso --d')
    await settled()
    await page.evaluate(() => window.__detach())
    await page.keyboard.press('ArrowRight')
    s = await state()
    assert.equal(s.text, '/gstack-cso --d')
    assert.deepEqual(s.passed, ['ArrowRight'])
  } finally {
    await browser.close()
  }
})

test('installCommandCopy adds a one-click copy button to expanded command output boxes and copies clean text', async () => {
  const { mod } = loadBundle({ body: { locale: 'ko', hints: {}, restart: false } })
  const { installCommandCopy, commandOutputText, store } = mod.apply.testing
  await store.refresh()

  const makeEl = (tag, attrs = {}) => {
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      attrs: { ...attrs },
      style: {},
      children: [],
      childNodes: [],
      parentElement: null,
      listeners: {},
      get textContent() { return this.childNodes.map((n) => n.textContent ?? '').join('') },
      set textContent(v) { this.childNodes = [{ nodeType: 3, textContent: String(v) }]; this.children = [] },
      get firstChild() { return this.childNodes[0] ?? null },
      get nextElementSibling() {
        const sibs = this.parentElement?.children ?? []
        const i = sibs.indexOf(this)
        return i >= 0 ? (sibs[i + 1] ?? null) : null
      },
      hasAttribute(k) { return k in this.attrs },
      getAttribute(k) { return this.attrs[k] ?? null },
      setAttribute(k, v) { this.attrs[k] = String(v) },
      removeAttribute(k) { delete this.attrs[k] },
      closest() { return null },
      contains(node) { return node === this || this.children.some((c) => c.contains?.(node)) },
      appendChild(child) {
        child.parentElement = this
        this.childNodes.push(child)
        if (child.nodeType === 1) this.children.push(child)
        return child
      },
      prepend(child) {
        child.parentElement = this
        this.childNodes.unshift(child)
        if (child.nodeType === 1) this.children.unshift(child)
      },
      remove() {
        const p = this.parentElement
        if (!p) return
        p.childNodes = p.childNodes.filter((n) => n !== this)
        p.children = p.children.filter((n) => n !== this)
        this.parentElement = null
      },
      querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null },
      querySelectorAll(sel) {
        const parts = sel.split(',').map((s) => s.trim())
        const out = []
        const walk = (node) => {
          for (const c of node.children ?? []) {
            if (parts.some((p) => {
              if (p === 'button') return c.tagName === 'BUTTON'
              if (p === '[role="button"]') return c.getAttribute('role') === 'button'
              if (p === 'pre') return c.tagName === 'PRE'
              if (p === '[data-dsh-cmd-copy-bar]') return c.hasAttribute('data-dsh-cmd-copy-bar')
              if (p === 'button[aria-expanded="true"]') return c.tagName === 'BUTTON' && c.getAttribute('aria-expanded') === 'true'
              return false
            })) out.push(c)
            walk(c)
          }
        }
        walk(this)
        return out
      },
      addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn) },
    }
    return el
  }

  const body = makeEl('body')
  const row = makeEl('div')
  const toggle = makeEl('button', { 'aria-expanded': 'true' })
  toggle.textContent = 'tool-repairs · 도구 호출 복구 기록...'
  const pre = makeEl('pre')
  const promptBody = '도구 호출 복구 기록(dsh-tool-arg-hints)에 코드·스키마를 직접 고쳐야 할 문제가 모였습니다.\n진단 항목:\n- engine_search'
  pre.textContent = promptBody
  row.appendChild(toggle)
  row.appendChild(pre)
  body.appendChild(row)

  const copied = []
  const win = {
    document: {
      body,
      createElement: (tag) => makeEl(tag),
      querySelectorAll: (sel) => body.querySelectorAll(sel),
    },
    navigator: { clipboard: { writeText: async (text) => { copied.push(text) } } },
    MutationObserver: class { observe() {} disconnect() {} },
    setTimeout,
    clearTimeout,
    requestAnimationFrame: (cb) => { cb(); return 1 },
    cancelAnimationFrame: () => {},
  }

  const detach = installCommandCopy(win)
  const bars = body.querySelectorAll('[data-dsh-cmd-copy-bar]')
  assert.equal(bars.length, 1, 'injects one copy bar into the expanded command output box')
  assert.equal(commandOutputText(pre), promptBody, 'excludes copy bar text from copied content')

  const copyBtn = bars[0].children[0]
  assert.match(copyBtn.innerHTML, /복사/u)
  await copyBtn.listeners.click[0]({ preventDefault() {}, stopPropagation() {} })
  assert.deepEqual(copied, [promptBody])
  assert.equal(copyBtn.getAttribute('data-state'), 'done')
  assert.match(copyBtn.innerHTML, /복사됨/u)

  detach()
  assert.equal(body.querySelectorAll('[data-dsh-cmd-copy-bar]').length, 0, 'cleans up injected copy bar on dispose')
})

test('installCommandCopy also detects DIV command output boxes without aria-expanded or middot text', async () => {
  const { mod } = loadBundle({ body: { locale: 'ko', hints: {}, restart: false } })
  const { installCommandCopy, commandOutputText, store } = mod.apply.testing
  await store.refresh()

  const makeEl = (tag, attrs = {}) => {
    const el = {
      nodeType: 1,
      tagName: tag.toUpperCase(),
      attrs: { ...attrs },
      style: {},
      children: [],
      childNodes: [],
      parentElement: null,
      listeners: {},
      get textContent() { return this.childNodes.map((n) => n.textContent ?? '').join('') },
      set textContent(v) { this.childNodes = [{ nodeType: 3, textContent: String(v) }]; this.children = [] },
      get firstChild() { return this.childNodes[0] ?? null },
      get nextElementSibling() {
        const sibs = this.parentElement?.children ?? []
        const i = sibs.indexOf(this)
        return i >= 0 ? (sibs[i + 1] ?? null) : null
      },
      hasAttribute(k) { return k in this.attrs },
      getAttribute(k) { return this.attrs[k] ?? null },
      setAttribute(k, v) { this.attrs[k] = String(v) },
      removeAttribute(k) { delete this.attrs[k] },
      matches() { return false },
      closest() { return null },
      contains(node) { return node === this || this.children.some((c) => c.contains?.(node)) },
      appendChild(child) {
        child.parentElement = this
        this.childNodes.push(child)
        if (child.nodeType === 1) this.children.push(child)
        return child
      },
      prepend(child) {
        child.parentElement = this
        this.childNodes.unshift(child)
        if (child.nodeType === 1) this.children.unshift(child)
      },
      remove() {
        const p = this.parentElement
        if (!p) return
        p.childNodes = p.childNodes.filter((n) => n !== this)
        p.children = p.children.filter((n) => n !== this)
        this.parentElement = null
      },
      querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null },
      querySelectorAll(sel) {
        const parts = sel.split(',').map((s) => s.trim())
        const out = []
        const walk = (node) => {
          for (const c of node.children ?? []) {
            if (parts.some((p) => {
              if (p === 'button') return c.tagName === 'BUTTON'
              if (p === '[role="button"]') return c.getAttribute('role') === 'button'
              if (p === 'pre') return c.tagName === 'PRE'
              if (p === '[data-dsh-cmd-copy-bar]') return c.hasAttribute('data-dsh-cmd-copy-bar')
              return false
            })) out.push(c)
            walk(c)
          }
        }
        walk(this)
        return out
      },
      addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn) },
    }
    return el
  }

  const body = makeEl('body')
  const card = makeEl('div')
  const headerWrap = makeEl('div')
  const toggle = makeEl('div', { role: 'button' })
  toggle.textContent = 'tool-repairs 도구 호출 복구 기록'
  headerWrap.appendChild(toggle)

  const outputDiv = makeEl('div')
  const promptBody = '도구 호출 복구 기록(dsh-tool-arg-hints)에 코드·스키마를 직접 고쳐야 할 문제가 모였습니다.\n진단 항목:\n- engine_search (10x)'
  outputDiv.textContent = promptBody
  card.appendChild(headerWrap)
  card.appendChild(outputDiv)
  body.appendChild(card)

  const copied = []
  const win = {
    document: { body, createElement: (tag) => makeEl(tag), querySelectorAll: (sel) => body.querySelectorAll(sel) },
    navigator: { clipboard: { writeText: async (text) => { copied.push(text) } } },
    MutationObserver: class { observe() {} disconnect() {} },
    setTimeout,
    clearTimeout,
    requestAnimationFrame: (cb) => { cb(); return 1 },
    cancelAnimationFrame: () => {},
  }

  const detach = installCommandCopy(win)
  const bars = body.querySelectorAll('[data-dsh-cmd-copy-bar]')
  assert.equal(bars.length, 1)
  assert.equal(commandOutputText(outputDiv), promptBody)

  await bars[0].children[0].listeners.click[0]({ preventDefault() {}, stopPropagation() {} })
  assert.deepEqual(copied, [promptBody])
  detach()
})

test('findCommandOutputBoxes leaves sidebar file previews (markdown export bar, text/code header tools) alone', { skip: pw ? false : 'Playwright not found in the npx cache' }, async () => {
  const executablePath = cachedChromium()
  const browser = await pw.chromium.launch(executablePath ? { executablePath } : {})
  try {
    const page = await browser.newPage()
    const lines = Array.from({ length: 8 }, (_, i) => `<div data-textpreview-line="${i + 1}">${i + 1}번째 줄 텍스트 파일 내용이에요\n</div>`).join('')
    await page.setContent(`
      <section id="md-preview">
        <div><span>notes.md</span><button type="button">새로고침</button></div>
        <div data-textpreview-body>
          <div data-document-markdown>
            <div data-dsh-doc-export-bar><div data-dsh-doc-export-group><button type="button">전체 복사</button><button type="button">다운로드</button></div></div>
            <div class="_markdown_x"><h1>실시간 TOP100</h1>\n<p>첫 문단이에요. 여러 줄의 문서 본문이 이어져요.</p>\n<table><tr><td>1</td><td>곡 이름</td></tr></table></div>
          </div>
        </div>
      </section>
      <section id="txt-preview">
        <div><span>notes.txt</span><button type="button">줄 바꿈</button><span data-dsh-file-actions><button type="button">복사</button><button type="button">다운로드</button></span><button type="button">새로고침</button></div>
        <div data-textpreview-body><div data-textpreview-plain><pre>${lines}</pre></div></div>
      </section>
      <section id="chat">
        <div><div role="button" aria-expanded="true">tool-repairs 도구 호출 복구 기록</div></div>
        <div id="cmd-out">도구 호출 복구 기록이 모였어요.\n진단 항목:\n- engine_search (10x)</div>
      </section>`)
    await page.evaluate((source) => {
      window.fetch = async () => ({ ok: true, json: async () => ({ locale: 'ko', hints: {}, restart: false }) })
      window.__ModuleLoader__ = { load: (entry) => { window.__bundle = entry.factory(() => ({ createElement() {}, useEffect() {}, useRef() {}, useState() {} })) } }
      new Function(source)()
    }, CLIENT)
    const picked = await page.evaluate(() => window.__bundle.apply.testing.findCommandOutputBoxes(document).map((el) => el.id || el.closest('section')?.id))
    assert.deepEqual(picked, ['cmd-out'], 'only the chat command output gets a copy bar')
  } finally {
    await browser.close()
  }
})
