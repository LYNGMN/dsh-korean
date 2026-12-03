import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const CLIENT = readFileSync(join(here, '..', 'lib', 'client.js'), 'utf8')

async function loadPlaywright() {
  if (process.env.PLAYWRIGHT_MODULE) return import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href)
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
    const dirs = readdirSync(base).filter((d) => d.startsWith('chromium_headless_shell-')).sort().reverse()
    for (const d of dirs) {
      for (const sub of ['chrome-headless-shell-mac-arm64', 'chrome-mac', 'chrome-headless-shell-linux64']) {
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

const pwMod = await loadPlaywright()
const skip = pwMod ? false : 'Playwright not found in the npx cache'
const executablePath = cachedChromium()
const launch = () => pwMod.chromium.launch(executablePath ? { executablePath } : {})

const MINI_REACT = `
(() => {
  let active = null;
  let idCounter = 0;
  function makeHost(rootEl) {
    const host = {
      rootEl, states: [], memos: [], refs: [], effects: [], ids: [],
      renderFn: null,
      rerender() {
        active = host;
        host.stateIdx = 0; host.memoIdx = 0; host.refIdx = 0; host.effectIdx = 0; host.idIdx = 0;
        const dom = toDom(host.renderFn());
        active = null;
        host.rootEl.replaceChildren(dom);
        for (const eff of host.effects) {
          if (eff && !eff.ran) {
            eff.ran = true;
            eff.cleanup = eff.fn() || null;
          }
        }
      },
      unmount() {
        for (const eff of host.effects) eff?.cleanup?.();
      }
    };
    return host;
  }
  function toDom(node) {
    if (node == null || node === false || node === true) return document.createTextNode('');
    if (typeof node === 'string' || typeof node === 'number') return document.createTextNode(String(node));
    if (Array.isArray(node)) {
      const f = document.createDocumentFragment();
      for (const c of node) f.appendChild(toDom(c));
      return f;
    }
    if (typeof node.type === 'function') return toDom(node.type(node.props));
    const isSvg = ['svg', 'circle', 'path', 'rect'].includes(node.type);
    const el = isSvg ? document.createElementNS('http://www.w3.org/2000/svg', node.type) : document.createElement(node.type);
    for (const [k, v] of Object.entries(node.props || {})) {
      if (k === 'children' || k === 'key' || v == null || v === false) continue;
      if (k === 'ref') { v.current = el; continue; }
      if (k === 'className') el.setAttribute('class', v);
      else if (k === 'onClick') el.addEventListener('click', v);
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
    for (const c of node.children || []) el.appendChild(toDom(c));
    return el;
  }
  window.__miniReact = {
    Fragment: (p) => p.children,
    memo: (fn) => fn,
    createElement(type, props, ...children) {
      const flat = [];
      const push = (c) => Array.isArray(c) ? c.forEach(push) : flat.push(c);
      children.forEach(push);
      return { type, props: { ...(props || {}), children: flat }, children: flat };
    },
    useId() { const h = active, i = h.idIdx++; return (h.ids[i] ||= 'p-' + (++idCounter)); },
    useMemo(fn) { const h = active, i = h.memoIdx++; return (i in h.memos) ? h.memos[i] : (h.memos[i] = fn()); },
    useRef(init) { const h = active, i = h.refIdx++; return (i in h.refs) ? h.refs[i] : (h.refs[i] = { current: init ?? null }); },
    useState(init) { const h = active, i = h.stateIdx++; if (!(i in h.states)) h.states[i] = typeof init === 'function' ? init() : init; return [h.states[i], (n) => { h.states[i] = typeof n === 'function' ? n(h.states[i]) : n; h.rerender(); }]; },
    useEffect(fn, deps) { const h = active, i = h.effectIdx++; if (!h.effects[i]) h.effects[i] = { fn, deps, ran: false, cleanup: null }; },
    mount(el, fn) { const host = makeHost(el); host.renderFn = fn; host.rerender(); return () => host.unmount(); },
  };
  window.__miniReactDOM = { createPortal: () => null };
})();
`

function pageHtml({ dark = false } = {}) {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  html, body { margin: 0; height: 100%; font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #fff; color: #1f2329; }
  body[data-ds-dark-theme] { background: #151517; color: #f1f3f5; }
  .scroll-host { height: 100vh; overflow-y: auto; }
</style>
</head>
<body${dark ? ' data-ds-dark-theme=""' : ''}>
  <div class="scroll-host" id="scrollHost"><div id="mount"></div></div>
</body>
</html>`
}

async function openPlanTab(browser, { dark = false, viewport = { width: 1280, height: 760 } } = {}) {
  const html = pageHtml({ dark })
  const server = createServer((_req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    res.end(html)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const page = await browser.newPage({ viewport })
  page.on('pageerror', (err) => console.error('[pageerror]', err))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`http://127.0.0.1:${port}/`)
  await page.addScriptTag({ content: MINI_REACT })
  await page.addScriptTag({ content: 'window.__ModuleLoader__={load(d){window.__pvEntry=d}};' })
  await page.addScriptTag({ content: CLIENT })
  await page.evaluate(() => {
    const mod = window.__pvEntry.factory((name) => {
      if (name === 'react') return window.__miniReact
      if (name === 'react-dom') return window.__miniReactDOM
      throw new Error(name)
    })
    const { createViewBuilder, planNodeOf } = mod.internals
    const longMd = ['# 긴 계획 문서', '', ...Array.from({ length: 45 }, (_, i) => `- 단계 ${i + 1}: 세부 구현 및 검증 작업 설명입니다.`)].join('\n')
    const snapshot = createViewBuilder().replace({
      nodes: [planNodeOf({ key: 'p1', id: 'p1', state: { callId: 'p1', seq: 1, turn: 1, title: '긴 계획 문서', markdown: longMd } })],
    })
    const slots = {}
    mod.apply({
      effect: (fn) => fn(),
      slots: { inject: (_n, fn) => fn(), register: (opts, C) => { slots[opts.name] = { opts, C } } },
      uiConversation: {
        events: { register: () => () => {} },
        views: { register: () => () => {} },
        binding: () => ({ target: () => ({ getSnapshot: () => snapshot, subscribe: () => () => {} }) }),
      },
    })
    const view = slots['conversation.view']
    const injected = view.opts.inject('s1')
    window.__unmount = window.__miniReact.mount(document.getElementById('mount'), () =>
      window.__miniReact.createElement(view.C, {
        usePlanState: (s) => s(injected.hooks.planState.getSnapshot()),
        useProjection: () => null,
        useSession: (s) => s({ running: false }),
        openView: (targetView) => {
          window.__openedView = targetView
          if (targetView === 'chat') {
            window.__unmount?.()
            const filler = Array.from({ length: 30 }, (_, i) => '<p>대화 내용 ' + (i + 1) + '</p>').join('')
            document.getElementById('mount').innerHTML =
              '<div>' + filler + '<button type="button" data-plan-card="p1">긴 계획 문서</button>' + filler + '</div>'
          }
        },
      }))
  })
  return {
    page,
    close: async () => {
      await page.close()
      server.closeAllConnections?.()
      await new Promise((resolve) => server.close(resolve))
    },
  }
}

test('plan-view 계획 탭: 스크롤 시 버튼이 나타나고, 클릭 이동·dsh-markdown 옵션 연동·언마운트 정리가 동작한다', { skip }, async () => {
  const browser = await launch()
  const host = await openPlanTab(browser, { dark: true, viewport: { width: 1280, height: 760 } })
  const p = host.page
  try {
    const fab = p.locator('[data-dpv-scroll-nav]')
    await p.waitForTimeout(80)
    assert.equal(await fab.count(), 1)
    assert.equal(await fab.evaluate((el) => el.classList.contains('is-visible')), false)

    // 중간으로 스크롤
    await p.evaluate(() => {
      const el = document.getElementById('scrollHost')
      el.scrollTop = 350
      el.dispatchEvent(new Event('scroll'))
    })
    await p.waitForTimeout(80)
    assert.equal(await fab.evaluate((el) => el.classList.contains('is-visible')), true)
    assert.equal(await fab.locator('[data-dir="down"]').evaluate((el) => el.classList.contains('is-active-dir')), true)

    const rect = await fab.locator('[data-dir="up"]').boundingBox()
    assert.ok(rect.width >= 44 && rect.height >= 44)

    await fab.locator('[data-dir="down"]').click()
    await p.waitForTimeout(80)
    assert.notEqual(await fab.locator('[data-dir="down"]').getAttribute('hidden'), null)

    await fab.locator('[data-dir="up"]').click()
    await p.waitForTimeout(80)
    assert.equal(await p.evaluate(() => document.getElementById('scrollHost').scrollTop), 0)

    // dsh-markdown:options-changed 이벤트로 always / off 전환
    await p.evaluate(() => {
      localStorage.setItem('dsh-markdown:options', JSON.stringify({ scrollNav: 'always' }))
      window.dispatchEvent(new CustomEvent('dsh-markdown:options-changed', { detail: { scrollNav: 'always' } }))
    })
    await p.waitForTimeout(80)
    assert.equal(await fab.evaluate((el) => el.classList.contains('is-visible')), true)

    await p.evaluate(() => {
      localStorage.setItem('dsh-markdown:options', JSON.stringify({ scrollNav: 'off' }))
      window.dispatchEvent(new CustomEvent('dsh-markdown:options-changed', { detail: { scrollNav: 'off' } }))
    })
    await p.waitForTimeout(80)
    assert.equal(await fab.count(), 0)

    // 다시 always로 켜고 언마운트하면 FAB도 사라진다.
    await p.evaluate(() => {
      localStorage.setItem('dsh-markdown:options', JSON.stringify({ scrollNav: 'always' }))
      window.dispatchEvent(new CustomEvent('dsh-markdown:options-changed', { detail: { scrollNav: 'always' } }))
    })
    await p.waitForTimeout(60)
    assert.equal(await fab.count(), 1)
    await p.evaluate(() => window.__unmount())
    assert.equal(await fab.count(), 0)
  } finally {
    await host.close()
    await browser.close()
  }
})

test('plan-view 계획 탭: 320px/375px 좁은 화면에서 가로 넘침 없이 하단 중앙 배치된다', { skip }, async () => {
  const browser = await launch()
  const host = await openPlanTab(browser, { viewport: { width: 320, height: 640 } })
  const p = host.page
  try {
    await p.evaluate(() => {
      window.dispatchEvent(new CustomEvent('dsh-markdown:options-changed', { detail: { scrollNav: 'always' } }))
    })
    await p.waitForTimeout(80)
    const fab = p.locator('[data-dpv-scroll-nav]')
    assert.equal(await fab.count(), 1)
    assert.equal(await fab.getAttribute('data-layout'), 'horizontal')
    const overflow320 = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    assert.equal(overflow320, false)

    await p.setViewportSize({ width: 375, height: 667 })
    await p.waitForTimeout(80)
    const overflow375 = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    assert.equal(overflow375, false)
  } finally {
    await host.close()
    await browser.close()
  }
})

test('plan-view 계획 카드: 대화에서 보기 단추를 누르면 채팅 탭의 해당 계획 카드로 스크롤·강조 이동한다', { skip }, async () => {
  const browser = await launch()
  const host = await openPlanTab(browser, { viewport: { width: 1280, height: 760 } })
  const p = host.page
  try {
    const jumpBtn = p.locator('[data-action="jump-chat"]')
    assert.equal(await jumpBtn.count(), 1)
    assert.match(await jumpBtn.textContent(), /대화에서 보기/)

    await jumpBtn.click()
    await p.waitForTimeout(220)

    assert.equal(await p.evaluate(() => window.__openedView), 'chat')
    const card = p.locator('[data-plan-card="p1"]')
    assert.equal(await card.count(), 1)
    assert.notEqual(await card.getAttribute('data-dpv-plan-arrived'), null)
    const inView = await card.evaluate((el) => {
      const r = el.getBoundingClientRect()
      return r.top >= 0 && r.bottom <= window.innerHeight
    })
    assert.equal(inView, true)
  } finally {
    await host.close()
    await browser.close()
  }
})
