// Browser tests for the options panel (plugins.bundle.config) inside lib/client.js.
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

// Minimal offline React runtime sufficient to mount and re-render MarkdownOptionsCard.
const MINI_REACT = `
(() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const SVG_TAGS = new Set(['svg', 'g', 'path', 'rect', 'circle', 'line', 'defs', 'linearGradient', 'stop']);
  let active = null;
  let idCounter = 0;

  function makeHost(rootEl) {
    const host = {
      rootEl,
      states: [],
      memos: [],
      subs: new Map(),
      idIndex: 0,
      ids: [],
      renderFn: null,
      rerender() {
        active = host;
        host.stateIdx = 0;
        host.memoIdx = 0;
        host.subIdx = 0;
        host.idIdx = 0;
        const dom = toDom(host.renderFn());
        active = null;
        host.rootEl.replaceChildren(dom);
      },
    };
    return host;
  }

  function toDom(node) {
    if (node == null || node === false || node === true) return document.createTextNode('');
    if (typeof node === 'string' || typeof node === 'number') return document.createTextNode(String(node));
    if (Array.isArray(node)) {
      const frag = document.createDocumentFragment();
      for (const child of node) frag.appendChild(toDom(child));
      return frag;
    }
    if (typeof node.type === 'function') {
      return toDom(node.type(node.props));
    }
    const isSvg = SVG_TAGS.has(node.type);
    const el = isSvg ? document.createElementNS(SVG_NS, node.type) : document.createElement(node.type);
    for (const [k, v] of Object.entries(node.props || {})) {
      if (k === 'children' || k === 'key' || v == null) continue;
      if (k.startsWith('aria-')) { el.setAttribute(k, String(v)); continue; }
      if (v === false) continue;
      if (k === 'className') el.setAttribute('class', v);
      else if (k === 'onClick') el.addEventListener('click', v);
      else if (k === 'strokeWidth') el.setAttribute('stroke-width', String(v));
      else if (k === 'strokeLinecap') el.setAttribute('stroke-linecap', String(v));
      else if (k === 'strokeLinejoin') el.setAttribute('stroke-linejoin', String(v));
      else if (k === 'stopColor') el.setAttribute('stop-color', String(v));
      else if (k === 'gradientUnits') el.setAttribute('gradientUnits', String(v));
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
    for (const child of node.children || []) el.appendChild(toDom(child));
    return el;
  }

  window.__miniReact = {
    Fragment: (props) => props.children,
    createElement(type, props, ...children) {
      const flat = [];
      const push = (c) => {
        if (Array.isArray(c)) c.forEach(push);
        else flat.push(c);
      };
      children.forEach(push);
      return { type, props: { ...(props || {}), children: flat }, children: flat };
    },
    useId() {
      const h = active;
      const i = h.idIdx++;
      if (!h.ids[i]) h.ids[i] = 'r-' + (++idCounter);
      return h.ids[i];
    },
    useState(init) {
      const h = active;
      const i = h.stateIdx++;
      if (!(i in h.states)) h.states[i] = typeof init === 'function' ? init() : init;
      return [h.states[i], (next) => {
        h.states[i] = typeof next === 'function' ? next(h.states[i]) : next;
        h.rerender();
      }];
    },
    useMemo(fn, deps) {
      const h = active;
      const i = h.memoIdx++;
      const prev = h.memos[i];
      if (!prev || !deps || prev.deps.length !== deps.length || deps.some((d, j) => !Object.is(d, prev.deps[j]))) {
        h.memos[i] = { value: fn(), deps: deps || [] };
      }
      return h.memos[i].value;
    },
    useSyncExternalStore(sub, get) {
      const h = active;
      const i = h.subIdx++;
      if (!h.subs.has(i)) {
        const unsub = sub(() => h.rerender());
        h.subs.set(i, unsub);
      }
      return get();
    },
    mount(el, renderFn) {
      const host = makeHost(el);
      host.renderFn = renderFn;
      host.rerender();
      return () => {
        for (const unsub of host.subs.values()) unsub();
      };
    },
  };
})();
`

function hostPage({ dark = false } = {}) {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body { margin: 0; padding: 16px; font-family: -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", sans-serif; background: #ffffff; color: #1f2329; }
  body[data-ds-dark-theme] { background: #151517; color: #f1f3f5; }
  main { max-width: 680px; margin: 0 auto; }
</style>
</head>
<body${dark ? ' data-ds-dark-theme=""' : ''}>
<main id="mount"></main>
</body>
</html>`
}

async function bootOptions(p, { lang = 'ko' } = {}) {
  await p.addScriptTag({ content: MINI_REACT })
  await p.addScriptTag({
    content: 'window.__ModuleLoader__={load(d){window.__mdEntry=d}};',
  })
  await p.addScriptTag({ content: CLIENT })
  await p.evaluate((activeLang) => {
    const React = window.__miniReact
    const mod = window.__mdEntry.factory((name) => (name === 'react' ? React : {}))
    const dicts = {}
    let configSlot = null
    const locale = {
      register(ns, d) { dicts[ns] = d; return () => {} },
      bind(ns) { return (key, params) => (dicts[ns][activeLang]?.[key] ?? dicts[ns].en[key]).replace(/\{(\w+)\}/g, (m, n) => (params && n in params ? String(params[n]) : m)) },
    }
    mod.apply({
      locale,
      effect(fn) { fn() },
      slots: {
        inject(_name, fn) {
          const item = fn()
          if (item?.opts?.name === 'plugins.bundle.config') configSlot = item
        },
        register: (opts, C) => ({ opts, C }),
      },
    })
    const injected = configSlot.opts.inject()
    const t = locale.bind(configSlot.opts.locale)
    window.__summary = configSlot.C({ t, view: 'summary', ...injected })
    window.__store = injected.store
    React.mount(document.getElementById('mount'), () => React.createElement(configSlot.C, { t, view: 'page', ...injected }))
  }, lang)
}

async function openHostedPage(browser, { viewport, dark = false } = {}) {
  const html = hostPage({ dark })
  const server = createServer((_req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    res.end(html)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const p = await browser.newPage({ viewport })
  await p.goto(`http://127.0.0.1:${port}/`)
  return {
    page: p,
    url: `http://127.0.0.1:${port}/`,
    close: () => new Promise((resolve) => server.close(resolve)),
  }
}

test('options panel shows 3 feature toggles with icons, accessible labels, 44px tap targets, and updates localStorage', { skip }, async () => {
  const browser = await launch()
  let host
  try {
    host = await openHostedPage(browser, { viewport: { width: 320, height: 640 } })
    const p = host.page
    await bootOptions(p, { lang: 'ko' })

    const summary = await p.evaluate(() => window.__summary)
    assert.match(summary, /각주 미리 보기/)

    const switches = await p.$$eval('[data-feature-switch]', (els) => els.map((el) => {
      const r = el.getBoundingClientRect()
      return {
        feature: el.getAttribute('data-feature-switch'),
        role: el.getAttribute('role'),
        checked: el.getAttribute('aria-checked'),
        width: r.width,
        height: r.height,
        label: document.getElementById(el.getAttribute('aria-labelledby'))?.textContent,
      }
    }))
    assert.deepEqual(switches.map((s) => [s.feature, s.role, s.checked, s.label]), [
      ['footnote', 'switch', 'true', '각주 미리 보기'],
      ['mermaid', 'switch', 'true', '다이어그램'],
      ['pathLinks', 'switch', 'true', '경로 바로가기'],
      ['markdownCard', 'switch', 'true', '마크다운 코드 블록 미리 보기'],
    ])
    for (const s of switches) {
      assert.ok(s.width >= 44 && s.height >= 44, `${s.feature} tap target ${s.width}x${s.height}`)
    }

    // 5개의 옵션 줄 아이콘이 모두 그려진다.
    assert.equal(await p.locator('.dshmd-row-icon svg').count(), 5)

    // 스크롤 버튼 라디오 그룹(끄기·스크롤 시·항상)이 44px 이상이고 기본값은 '스크롤 시(auto)'다.
    const radios = await p.$$eval('[data-scroll-mode]', (els) => els.map((el) => {
      const r = el.getBoundingClientRect()
      return {
        mode: el.getAttribute('data-scroll-mode'),
        role: el.getAttribute('role'),
        checked: el.getAttribute('aria-checked'),
        width: r.width,
        height: r.height,
        label: el.textContent,
      }
    }))
    assert.deepEqual(radios.map((r) => [r.mode, r.role, r.checked, r.label]), [
      ['off', 'radio', 'false', '끄기'],
      ['auto', 'radio', 'true', '스크롤 시'],
      ['always', 'radio', 'false', '항상'],
    ])
    for (const r of radios) {
      assert.ok(r.width >= 44 && r.height >= 44, `scroll mode ${r.mode} tap target ${r.width}x${r.height}`)
    }

    // 320px에서도 가로 넘침이 없다.
    const overflow320 = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    assert.equal(overflow320, false, 'no horizontal overflow at 320px')

    // 스위치 클릭 시 즉시 토글되고 localStorage와 live region에 반영된다.
    await p.click('[data-feature-switch="mermaid"]')
    assert.equal(await p.getAttribute('[data-feature-switch="mermaid"]', 'aria-checked'), 'false')
    assert.equal(await p.locator('.dshmd-card [role="status"]').textContent(), '다이어그램 기능을 껐어요.')

    // 스크롤 버튼 옵션을 '항상'으로 바꾸면 즉시 저장되고 live region에 반영된다.
    await p.click('[data-scroll-mode="always"]')
    assert.equal(await p.getAttribute('[data-scroll-mode="always"]', 'aria-checked'), 'true')
    assert.equal(await p.locator('.dshmd-card [role="status"]').textContent(), '문서 스크롤 버튼을 항상 표시로 바꿨어요.')

    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('dsh-markdown:options')))
    assert.equal(saved.footnote, true)
    assert.equal(saved.mermaid, false)
    assert.equal(saved.pathLinks, true)
    assert.equal(saved.scrollNav, 'always')

    // 새로고침 후에도 저장된 옵션 상태가 유지된다.
    await p.goto(host.url)
    await bootOptions(p, { lang: 'ko' })
    assert.equal(await p.getAttribute('[data-feature-switch="mermaid"]', 'aria-checked'), 'false')
    assert.equal(await p.getAttribute('[data-feature-switch="footnote"]', 'aria-checked'), 'true')
    assert.equal(await p.getAttribute('[data-scroll-mode="always"]', 'aria-checked'), 'true')
  } finally {
    await host?.close()
    await browser.close()
  }
})

test('options panel works in English and dark mode without horizontal overflow at 375px and 1280px', { skip }, async () => {
  const browser = await launch()
  let host
  try {
    host = await openHostedPage(browser, { viewport: { width: 375, height: 700 }, dark: true })
    const p = host.page
    await bootOptions(p, { lang: 'en' })

    const titles = await p.$$eval('.dshmd-row-title', (els) => els.map((e) => e.textContent))
    assert.deepEqual(titles, ['Footnote Preview', 'Diagrams', 'Path Links', 'Markdown Code Block Preview', 'Document Scroll Buttons'])
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false)

    await p.setViewportSize({ width: 1280, height: 800 })
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), false)
  } finally {
    await host?.close()
    await browser.close()
  }
})
