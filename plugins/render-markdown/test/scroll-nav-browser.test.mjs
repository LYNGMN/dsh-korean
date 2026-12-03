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

function hostHtml({ dark = false, initialOptions = null } = {}) {
  const paragraphs = Array.from({ length: 45 }, (_, i) => `<p>단락 ${i + 1}: 긴 계획과 마크다운 문서 본문입니다. 스크롤 테스트용 문장입니다.</p>`).join('\n')
  const optScript = initialOptions
    ? `<script>localStorage.setItem('dsh-markdown:options', ${JSON.stringify(JSON.stringify(initialOptions))});</script>`
    : ''
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${optScript}
<style>
  html, body { margin: 0; height: 100%; font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #fff; color: #1f2329; }
  body[data-ds-dark-theme] { background: #151517; color: #f1f3f5; }
  .shell { display: flex; height: 100vh; }
  .chat-pane { flex: 1; display: flex; flex-direction: column; border-right: 1px solid #ddd; min-width: 0; }
  .chat-scroll { flex: 1; overflow-y: auto; padding: 16px; }
  .composer { padding: 12px; border-top: 1px solid #ddd; }
  .side-pane { width: 460px; display: flex; flex-direction: column; min-height: 0; }
  [data-plan-preview], [data-textpreview-body] { flex: 1; min-height: 0; overflow-y: auto; padding: 16px; }
</style>
</head>
<body${dark ? ' data-ds-dark-theme=""' : ''}>
  <div class="shell">
    <section class="chat-pane">
      <div class="chat-scroll" id="chatScroll">
        <div data-message-id="m1"><div data-markdown-variant="chat"><h1>채팅 답변</h1>${paragraphs}</div></div>
      </div>
      <div class="composer"><textarea aria-label="입력창"></textarea></div>
    </section>
    <aside class="side-pane" id="sidePane">
      <section data-plan-preview="plan-1" id="planPreview">
        <div><h1>계획 문서 제목</h1>${paragraphs}</div>
      </section>
    </aside>
  </div>
</body>
</html>`
}

async function openHost(browser, opts = {}) {
  const html = hostHtml(opts)
  const server = createServer((_req, res) => {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    res.end(html)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const page = await browser.newPage({ viewport: opts.viewport || { width: 1280, height: 760 } })
  if (opts.reducedMotion) await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`http://127.0.0.1:${port}/`)
  await page.addScriptTag({
    content: 'window.__ModuleLoader__={load(d){window.__mdEntry=d}};',
  })
  await page.addScriptTag({ content: CLIENT })
  await page.evaluate(() => {
    const fakeReact = { Component: class {}, createElement: () => null, Fragment: () => null, useSyncExternalStore: (_s, g) => g() }
    const mod = window.__mdEntry.factory((name) => (name === 'react' || name === 'react-dom' ? fakeReact : {}))
    const dicts = {}
    let configSlot = null
    window.__cleanups = []
    mod.apply({
      locale: {
        register: (ns, d) => { dicts[ns] = d; return () => {} },
        bind: (ns) => (k) => dicts[ns]?.ko?.[k] ?? dicts[ns]?.en?.[k] ?? k,
      },
      effect(fn) {
        const out = fn()
        if (typeof out === 'function') window.__cleanups.push(out)
      },
      slots: {
        inject(_n, fn) {
          const item = fn()
          if (item?.opts?.name === 'plugins.bundle.config') configSlot = item
        },
        register: (opts, C) => ({ opts, C }),
      },
    })
    window.__mdStore = configSlot.opts.inject().store
  })
  return {
    page,
    close: async () => {
      await page.close()
      await new Promise((resolve) => server.close(resolve))
    },
  }
}

test('plan preview scroll nav: 스크롤 시 패널 우측 하단에 나타나고 방향 강조·끝 숨김·유휴 자동 숨김·클릭 이동이 동작한다', { skip }, async () => {
  const browser = await launch()
  const host = await openHost(browser, { reducedMotion: true })
  const p = host.page
  try {
    const fab = p.locator('[data-dsh-scroll-nav]')
    await p.waitForTimeout(80)
    assert.equal(await fab.count(), 1)
    assert.equal(await fab.evaluate((el) => el.classList.contains('is-visible')), false, 'auto 모드에서는 스크롤 전 숨김')

    // 채팅창 스크롤은 문서 스크롤 버튼을 띄우지 않는다.
    await p.evaluate(() => {
      const chat = document.getElementById('chatScroll')
      chat.scrollTop = 300
      chat.dispatchEvent(new Event('scroll'))
    })
    await p.waitForTimeout(80)
    assert.equal(await fab.evaluate((el) => el.classList.contains('is-visible')), false)

    // 계획 미리 보기 중간으로 스크롤: 둘 다 보이고 ↓가 강조되며 패널 안 우측 하단에 위치한다.
    await p.evaluate(() => {
      const plan = document.getElementById('planPreview')
      plan.scrollTop = 400
      plan.dispatchEvent(new Event('scroll'))
    })
    await p.waitForTimeout(80)
    assert.equal(await fab.evaluate((el) => el.classList.contains('is-visible')), true)
    assert.equal(await fab.locator('[data-dir="up"]').getAttribute('hidden'), null)
    assert.equal(await fab.locator('[data-dir="down"]').getAttribute('hidden'), null)
    assert.equal(await fab.locator('[data-dir="down"]').evaluate((el) => el.classList.contains('is-active-dir')), true)

    const bounds = await p.evaluate(() => {
      const pr = document.getElementById('planPreview').getBoundingClientRect()
      const fr = document.querySelector('[data-dsh-scroll-nav]').getBoundingClientRect()
      const up = document.querySelector('[data-dsh-scroll-nav] [data-dir="up"]').getBoundingClientRect()
      const down = document.querySelector('[data-dsh-scroll-nav] [data-dir="down"]').getBoundingClientRect()
      return { pr, fr, up, down }
    })
    assert.ok(bounds.fr.left >= bounds.pr.left && bounds.fr.right <= bounds.pr.right, 'FAB stays horizontally inside side pane')
    assert.ok(bounds.fr.bottom <= bounds.pr.bottom, 'FAB stays vertically inside side pane')
    assert.ok(bounds.up.width >= 44 && bounds.up.height >= 44, 'up button >= 44px')
    assert.ok(bounds.down.width >= 44 && bounds.down.height >= 44, 'down button >= 44px')

    // 맨 위로 이동 버튼 클릭
    await fab.locator('[data-dir="up"]').click()
    await p.waitForTimeout(80)
    assert.equal(await p.evaluate(() => document.getElementById('planPreview').scrollTop), 0)

    // 맨 아래로 이동 버튼 클릭: 맨 아래 도달 후 ↑만 남고 ↓는 숨겨진다.
    await fab.locator('[data-dir="down"]').click()
    await p.waitForTimeout(80)
    const atBottom = await p.evaluate(() => {
      const el = document.getElementById('planPreview')
      return el.scrollTop + el.clientHeight >= el.scrollHeight - 2
    })
    assert.equal(atBottom, true)
    assert.notEqual(await fab.locator('[data-dir="down"]').getAttribute('hidden'), null)
    assert.equal(await fab.locator('[data-dir="up"]').getAttribute('hidden'), null)

    // 유휴 후 자동 숨김
    await p.waitForTimeout(2350)
    assert.equal(await fab.evaluate((el) => el.classList.contains('is-visible')), false)
  } finally {
    await host.close()
    await browser.close()
  }
})

test('scrollNav 옵션(always / off) 전환 및 마크다운 파일 미리 보기([data-document-markdown]) 지원', { skip }, async () => {
  const browser = await launch()
  const host = await openHost(browser, { dark: true, initialOptions: { scrollNav: 'always' }, reducedMotion: true })
  const p = host.page
  try {
    // [data-plan-preview] 대신 일반 마크다운 문서 미리 보기 DOM으로 교체
    await p.evaluate(() => {
      const side = document.getElementById('sidePane')
      const ps = Array.from({ length: 40 }, (_, i) => `<p>마크다운 본문 줄 ${i + 1}</p>`).join('')
      side.innerHTML = `<div data-textpreview-body="" id="mdBody"><div data-document-markdown=""><h1>문서 제목</h1>${ps}</div></div>`
    })
    await p.waitForTimeout(100)

    const fab = p.locator('[data-dsh-scroll-nav]')
    assert.equal(await fab.count(), 1)
    assert.equal(await fab.evaluate((el) => el.classList.contains('is-visible')), true, 'always 모드면 스크롤 없이도 표시')
    assert.notEqual(await fab.locator('[data-dir="up"]').getAttribute('hidden'), null, '맨 위에서는 위로 버튼 숨김')
    assert.equal(await fab.locator('[data-dir="down"]').getAttribute('hidden'), null)

    // off로 바꾸면 DOM과 스타일이 즉시 제거된다.
    await p.evaluate(() => window.__mdStore.set('scrollNav', 'off'))
    await p.waitForTimeout(60)
    assert.equal(await p.locator('[data-dsh-scroll-nav]').count(), 0)
    assert.equal(await p.locator('#dsh-scroll-nav-style').count(), 0)

    // auto로 다시 켜면 컨트롤이 복원된다.
    await p.evaluate(() => window.__mdStore.set('scrollNav', 'auto'))
    await p.waitForTimeout(60)
    assert.equal(await p.locator('[data-dsh-scroll-nav]').count(), 1)
    assert.equal(await fab.evaluate((el) => el.classList.contains('is-visible')), false)
  } finally {
    await host.close()
    await browser.close()
  }
})
