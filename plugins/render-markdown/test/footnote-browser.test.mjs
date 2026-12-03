// Browser tests for the footnote-hover feature inside lib/client.js, driven by Playwright.
import test from 'node:test'
import assert from 'node:assert/strict'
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

let browser
test.before(async () => { if (pwMod) browser = await pwMod.chromium.launch(executablePath ? { executablePath } : {}) })
test.after(async () => { await browser?.close() })

const BUILD = `(() => {
  const root = document.querySelector('#answer')
  root.innerHTML = '<p id="p1">첫 문장<sup>1</sup>. 둘째 문장<sup>2</sup>.</p>'
    + '<div style="height:900px"></div><p id="p2">다시 인용<sup>1</sup>.</p>'
    + '<div style="height:900px"></div><p id="p3">세 번째 인용<sup>1</sup>.</p><div style="height:400px"></div>'
  const section = document.createElement('section')
  section.setAttribute('data-footnotes', 'true')
  section.innerHTML = '<h2 class="sr-only">각주</h2><ol></ol>'
  const ol = section.querySelector('ol')
  const item = (id, html, uses) => {
    const li = document.createElement('li'); li.id = 'user-content-fn-' + id
    const p = document.createElement('p'); p.innerHTML = html; p.append(' ')
    for (let k = 1; k <= uses; k++) {
      if (k > 1) p.append(' ')
      p.append('↩')
      if (k > 1) { const s = document.createElement('sup'); s.textContent = String(k); p.append(s) }
    }
    li.append(p); ol.append(li)
  }
  item('a', '<a href="https://example.kr/ev">충전 현황 — 가상 기관</a> (발표일 2026-11-01)', 3)
  item('b', '<a href="https://example.kr/fast">급속충전기 분포 — 가상 연구원</a>', 1)
  root.append(section)
  root.append(Object.assign(document.createElement('div'), { style: 'height:600px' }))
})()`

function page({ lang = 'ko' } = {}) {
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:16px;font:15px/1.6 -apple-system,sans-serif}.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}</style>
</head><body><div class="md" id="answer"></div><div class="md" id="plain"><p>각주가 없는 답<sup>3</sup></p></div></body></html>`
}

async function boot(p, { locale = 'ko', build = true } = {}) {
  if (build) await p.evaluate(BUILD)
  await p.addScriptTag({
    content: 'window.__ModuleLoader__={load(d){window.__mdMod=d.factory(()=>new Proxy({},{get:()=>()=>null}))}};',
  })
  await p.addScriptTag({ content: CLIENT })
  await p.evaluate((active) => {
    const mod = window.__mdMod
    let ctxLocale
    if (active) {
      const dicts = {}
      const listeners = new Set()
      window.__setLocale = (id) => { window.__active = id; for (const fn of listeners) fn() }
      window.__active = active
      ctxLocale = {
        register(ns, d) { dicts[ns] = d; return () => {} },
        bind(ns) { return (key, params) => (dicts[ns][window.__active]?.[key] ?? dicts[ns].en[key]).replace(/\{(\w+)\}/g, (m, n) => (params && n in params ? String(params[n]) : m)) },
        subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
      }
    }
    const disposers = []
    mod.apply({
      locale: ctxLocale,
      effect(fn) { const out = fn(); if (typeof out === 'function') disposers.push(out) },
      slots: {
        inject: (_name, fn) => {
          const entry = fn()
          if (entry?.opts?.name === 'plugins.bundle.config') {
            window.__mdStore = entry.opts.inject().store
          }
        },
        register: (opts, C) => ({ opts, C }),
      },
    })
    window.__fnDispose = () => { while (disposers.length) disposers.pop()() }
  }, locale)
  await p.waitForTimeout(60)
}

const tip = (p) => p.locator('#local-footnote-hover-tip')
const back = (p) => p.locator('#local-footnote-hover-back')
const activeInfo = (p) => p.evaluate(() => ({ tag: document.activeElement.tagName, id: document.activeElement.id || '', marked: document.activeElement.hasAttribute('data-fn-arrived') }))
const focusIn = (p, sel) => p.evaluate((sel) => !!document.activeElement.closest(sel), sel)

test('references get link semantics and labels in the DSH language', { skip }, async () => {
  const p = await browser.newPage()
  try {
    await p.setContent(page({ lang: 'en' }))
    await boot(p, { locale: 'ko' })
    const marked = await p.$$eval('sup[data-fn-hover]', (els) => els.map((e) => [e.textContent, e.getAttribute('role'), e.tabIndex, e.getAttribute('aria-label')]))
    assert.deepEqual(marked, [['1', 'link', 0, '각주 1'], ['2', 'link', 0, '각주 2'], ['1', 'link', 0, '각주 1'], ['1', 'link', 0, '각주 1']])
    assert.equal(await p.locator('#plain sup[data-fn-hover]').count(), 0)
    await p.evaluate(() => window.__setLocale('en'))
    assert.equal(await p.getAttribute('sup[data-fn-hover] >> nth=0', 'aria-label'), 'Footnote 1')
    assert.equal(await p.getAttribute('sup[data-fn-backref="2"]', 'aria-label'), 'Back to reference 2')
    await p.evaluate(() => window.__setLocale('zh'))
    assert.equal(await p.getAttribute('sup[data-fn-hover] >> nth=0', 'aria-label'), '脚注 1')
  } finally { await p.close() }
})

test('without a locale service the labels are English', { skip }, async () => {
  const p = await browser.newPage()
  try {
    await p.setContent(page())
    await boot(p, { locale: null })
    assert.equal(await p.getAttribute('sup[data-fn-hover] >> nth=0', 'aria-label'), 'Footnote 1')
  } finally { await p.close() }
})

test('a footnote used more than once gets 1 2 3 pills without ↩ arrows, and single-use gets a back pill', { skip }, async () => {
  const p = await browser.newPage()
  try {
    await p.setContent(page())
    await boot(p)
    const text = (await p.locator('#user-content-fn-a p').innerText()).replace(/\s+/g, ' ').trim()
    assert.match(text, /1 2 3$/)
    assert.ok(!text.includes('↩'), `raw ↩ arrow should be hidden: ${text}`)
    const singleText = (await p.locator('#user-content-fn-b p').innerText()).replace(/\s+/g, ' ').trim()
    assert.match(singleText, /연구원 본문으로$/, 'used once: back-to-text pill without ↩')
    assert.ok(!singleText.includes('↩'), `raw ↩ arrow should be hidden: ${singleText}`)
    const backs = await p.$$eval('#user-content-fn-a sup[data-fn-backref]', (els) => els.map((e) => [e.textContent, e.getAttribute('role'), e.getAttribute('aria-label')]))
    assert.deepEqual(backs, [['1', 'link', '본문 1번째 위치로 돌아가기'], ['2', 'link', '본문 2번째 위치로 돌아가기'], ['3', 'link', '본문 3번째 위치로 돌아가기']])
    assert.equal(await p.getAttribute('#user-content-fn-b sup[data-fn-backref="1"]', 'aria-label'), '본문으로 돌아가기')
    await p.evaluate(() => { document.querySelector('#user-content-fn-a p').append(' ') })
    await p.waitForTimeout(80)
    assert.equal(await p.locator('#user-content-fn-a sup[data-fn-backnum]').count(), 1)
  } finally { await p.close() }
})

test('hover waits a moment, shows the footnote without ↩ marks, and a pass-over shows nothing', { skip }, async () => {
  const p = await browser.newPage()
  try {
    await p.setContent(page())
    await boot(p)
    await p.hover('#p1 sup >> nth=0')
    await p.waitForTimeout(60)
    await p.mouse.move(5, 5)
    await p.waitForTimeout(300)
    assert.equal(await tip(p).isVisible(), false)
    await p.hover('#p1 sup >> nth=0')
    await tip(p).waitFor({ state: 'visible' })
    const text = (await tip(p).innerText()).replace(/\s+/g, ' ').trim()
    assert.equal(text, '각주 1 충전 현황 — 가상 기관 (발표일 2026-11-01) 각주로 가기')
    assert.equal(await tip(p).locator('a').getAttribute('href'), 'https://example.kr/ev')
    await tip(p).hover()
    await p.waitForTimeout(350)
    assert.equal(await tip(p).isVisible(), true)
    await p.mouse.move(5, 5)
    await p.waitForTimeout(350)
    assert.equal(await tip(p).isVisible(), false)
  } finally { await p.close() }
})

test('click jumps to the footnote, marks it, and the back button returns to the same use', { skip }, async () => {
  const p = await browser.newPage({ viewport: { width: 900, height: 700 } })
  try {
    await p.setContent(page())
    await boot(p)
    await p.evaluate(() => document.querySelector('#p2').scrollIntoView({ block: 'center' }))
    await p.click('#p2 sup')
    await p.waitForTimeout(700)
    assert.deepEqual(await activeInfo(p), { tag: 'LI', id: 'user-content-fn-a', marked: true })
    const li = await p.locator('#user-content-fn-a').boundingBox()
    assert.ok(li.y >= 0 && li.y + li.height <= 700)
    await back(p).waitFor({ state: 'visible' })
    assert.equal((await back(p).innerText()).trim(), '본문으로')
    assert.equal(await back(p).getAttribute('aria-label'), '본문 2번째 위치로 돌아가기')
    const bb = await back(p).boundingBox()
    assert.ok(bb.x >= 8 && bb.y >= 8 && bb.x + bb.width <= 900 - 8 && bb.y + bb.height <= 700 - 8)
    await back(p).click()
    await p.waitForTimeout(700)
    assert.equal(await focusIn(p, '#p2'), true)
    assert.equal(await p.evaluate(() => document.activeElement.hasAttribute('data-fn-arrived')), true)
    assert.equal(await back(p).isVisible(), false)
    await p.waitForTimeout(1700)
    assert.equal(await p.locator('[data-fn-arrived]').count(), 0)
  } finally { await p.close() }
})

test('back-reference pills go back to the matching use: multi-use numbers and single-use pill', { skip }, async () => {
  const p = await browser.newPage({ viewport: { width: 900, height: 700 } })
  try {
    await p.setContent(page())
    await boot(p)
    await p.evaluate(() => document.querySelector('#user-content-fn-a').scrollIntoView({ block: 'center' }))
    await p.click('#user-content-fn-a sup[data-fn-backref="3"]')
    await p.waitForTimeout(700)
    assert.equal(await focusIn(p, '#p3'), true)
    await p.evaluate(() => document.querySelector('#user-content-fn-a').scrollIntoView({ block: 'center' }))
    await p.waitForTimeout(200)
    await p.hover('#user-content-fn-a sup[data-fn-backref="1"]')
    await tip(p).waitFor({ state: 'visible' })
    assert.equal((await tip(p).innerText()).trim(), '본문 1번째 위치로 돌아가기')
    await p.click('#user-content-fn-a sup[data-fn-backref="1"]')
    await p.waitForTimeout(700)
    assert.equal(await focusIn(p, '#p1'), true)
    await p.evaluate(() => document.querySelector('#user-content-fn-b').scrollIntoView({ block: 'center' }))
    await p.waitForTimeout(200)
    await p.hover('#user-content-fn-b sup[data-fn-backref="1"]')
    await tip(p).waitFor({ state: 'visible' })
    assert.equal((await tip(p).innerText()).trim(), '본문으로 돌아가기')
    await p.click('#user-content-fn-b sup[data-fn-backref="1"]')
    await p.waitForTimeout(700)
    assert.equal(await focusIn(p, '#p1'), true)
  } finally { await p.close() }
})

test('keyboard: Tab shows the card, Enter jumps, Enter on the footnote goes back, Esc closes', { skip }, async () => {
  const p = await browser.newPage()
  try {
    await p.setContent(page())
    await boot(p)
    await p.keyboard.press('Tab')
    await tip(p).waitFor({ state: 'visible' })
    assert.match(await tip(p).innerText(), /각주 1/)
    await p.keyboard.press('Escape')
    assert.equal(await tip(p).isVisible(), false)
    assert.equal(await p.evaluate(() => document.activeElement.hasAttribute('data-fn-hover')), true)
    await p.keyboard.press('Enter')
    await p.waitForTimeout(600)
    assert.equal((await activeInfo(p)).id, 'user-content-fn-a')
    await p.keyboard.press('Enter')
    await p.waitForTimeout(600)
    assert.equal(await focusIn(p, '#p1'), true)
    await p.focus('#user-content-fn-a sup[data-fn-backref="2"]')
    await p.keyboard.press('Enter')
    await p.waitForTimeout(600)
    assert.equal(await focusIn(p, '#p2'), true)
  } finally { await p.close() }
})

test('touch: the first tap previews, the card button jumps', { skip }, async () => {
  const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 375, height: 700 } })
  const p = await ctx.newPage()
  try {
    await p.setContent(page())
    await boot(p)
    await p.tap('#p1 sup >> nth=0')
    await tip(p).waitFor({ state: 'visible' })
    assert.notEqual((await activeInfo(p)).id, 'user-content-fn-a')
    await p.tap('#local-footnote-hover-tip [data-fn-go]')
    await p.waitForTimeout(700)
    assert.equal((await activeInfo(p)).id, 'user-content-fn-a')
  } finally { await ctx.close() }
})

test('the card stays inside a narrow window near the edges', { skip }, async () => {
  const p = await browser.newPage({ viewport: { width: 320, height: 568 } })
  try {
    await p.setContent(page())
    const long = '아주 긴 출처 설명 '.repeat(30)
    await p.evaluate((long) => {
      document.querySelector('#answer').innerHTML = `<p style="text-align:right;margin:0">맨 위 오른쪽 끝<sup>1</sup></p><section data-footnotes="true"><ol><li><p>${long} ↩</p></li></ol></section>`
    }, long)
    await boot(p, { build: false })
    await p.hover('#answer sup')
    await tip(p).waitFor({ state: 'visible' })
    const box = await tip(p).boundingBox()
    assert.ok(box.x >= 8 && box.x + box.width <= 320 - 8 + 0.5)
    assert.ok(box.y >= 8 && box.y + box.height <= 568 - 8 + 0.5)
    assert.equal(await tip(p).getAttribute('data-side'), 'below')
    assert.ok(box.height <= 568 * 0.6 + 1)
  } finally { await p.close() }
})

test('footnotes rendered later (streaming) are picked up; toggling footnote option off removes and on restores', { skip }, async () => {
  const p = await browser.newPage()
  try {
    await p.setContent(page())
    await boot(p, { build: false })
    await p.evaluate(BUILD)
    await p.waitForTimeout(120)
    assert.equal(await p.locator('sup[data-fn-hover]').count(), 4)
    assert.equal(await p.locator('sup[data-fn-backnum]').count(), 2)

    await p.evaluate(() => window.__mdStore.set('footnote', false))
    await p.waitForTimeout(40)
    // role·tabindex는 각주가 손댄 답 본문(.md) 안에서만 셉니다. body의 문서 내보내기 알림 칸(role=status)은 다른 기능 것이에요.
    assert.equal(await p.locator('[data-fn-hover], [data-fn-backref], [data-fn-backnum], [data-fn-single], [data-fn-li], .md [tabindex], .md [role]').count(), 0)
    assert.equal(await p.locator('#local-footnote-hover-tip, #local-footnote-hover-back, #local-footnote-hover-style').count(), 0)
    assert.match((await p.locator('#user-content-fn-a p').innerText()).replace(/\s+/g, ' '), /↩ ↩2 ↩3$/, 'the renderer’s text is restored when disabled')

    await p.evaluate(() => window.__mdStore.set('footnote', true))
    await p.waitForTimeout(60)
    assert.equal(await p.locator('sup[data-fn-hover]').count(), 4)
    assert.equal(await p.locator('sup[data-fn-backnum]').count(), 2)

    await p.evaluate(() => window.__fnDispose())
    assert.equal(await p.locator('[data-fn-hover], [data-fn-backref], [data-fn-backnum], [data-fn-single], [data-fn-li]').count(), 0)
    assert.match((await p.locator('#user-content-fn-a p').innerText()).replace(/\s+/g, ' '), /↩ ↩2 ↩3$/, 'the renderer’s text is untouched after dispose')
  } finally { await p.close() }
})

test('inline globe icon stays on the same line as the link and the card is wide enough for a single-line URL', { skip }, async () => {
  const p = await browser.newPage({ viewport: { width: 1000, height: 600 } })
  try {
    await p.setContent(page())
    await p.evaluate(() => {
      document.querySelector('#answer').innerHTML = `
        <p id="p1" style="margin:120px 0 0">링크가 있는 각주<sup>1</sup></p>
        <section data-footnotes="true"><ol><li><p><a href="https://playwright.dev/docs/test-snapshots#visual"><svg width="14" height="14" viewBox="0 0 16 16" style="margin-right:5px"><circle cx="8" cy="8" r="6"/></svg>https://playwright.dev/docs/test-snapshots#visual</a> · npm ↩</p></li></ol></section>
      `
    })
    await boot(p, { build: false })
    await p.hover('#p1 sup')
    await tip(p).waitFor({ state: 'visible' })
    const metrics = await p.evaluate(() => {
      const card = document.querySelector('#local-footnote-hover-tip')
      const link = card.querySelector('a')
      const svg = link.querySelector('svg')
      const textNode = [...link.childNodes].find((n) => n.nodeType === 3)
      const range = document.createRange()
      range.selectNodeContents(textNode)
      return {
        cardWidth: card.getBoundingClientRect().width,
        svgBox: svg.getBoundingClientRect().toJSON(),
        textBox: range.getBoundingClientRect().toJSON(),
        textRectCount: range.getClientRects().length,
        svgDisplay: getComputedStyle(svg).display,
      }
    })
    assert.equal(metrics.svgDisplay, 'inline-block')
    assert.equal(metrics.textRectCount, 1)
    assert.ok(metrics.cardWidth > 360 && metrics.cardWidth <= 560)
    assert.ok(metrics.svgBox.right <= metrics.textBox.left + 1)
    const verticalOverlap = Math.min(metrics.svgBox.bottom, metrics.textBox.bottom) - Math.max(metrics.svgBox.top, metrics.textBox.top)
    assert.ok(verticalOverlap > 4)
  } finally { await p.close() }
})

test('card adapts to light and dark themes with pinned header/footer on overflow and 44px touch targets', { skip }, async () => {
  const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 375, height: 667 } })
  const p = await ctx.newPage()
  try {
    await p.setContent(page())
    await p.evaluate(() => {
      document.body.setAttribute('data-ds-dark-theme', 'true')
      document.querySelector('#answer').innerHTML = `
        <p id="p1" style="margin:40px 0 0">긴 각주<sup>1</sup></p>
        <section data-footnotes="true"><ol><li><p>${'긴 참고 문헌 설명과 <code>@playwright/test</code> 코드 예시입니다. '.repeat(24)} ↩</p></li></ol></section>
      `
    })
    await boot(p, { build: false })
    await p.tap('#p1 sup')
    await tip(p).waitFor({ state: 'visible' })
    const info = await p.evaluate(() => {
      const card = document.querySelector('#local-footnote-hover-tip')
      const head = card.querySelector('.fn-hover-head')
      const body = card.querySelector('.fn-hover-body')
      const goBtn = card.querySelector('[data-fn-go]')
      const csCard = getComputedStyle(card)
      const csBody = getComputedStyle(body)
      return {
        bg: csCard.backgroundColor,
        fg: csCard.color,
        headHeight: head.getBoundingClientRect().height,
        bodyScrolls: body.scrollHeight > body.clientHeight,
        bodyOverflowY: csBody.overflowY,
        goBtnHeight: goBtn.getBoundingClientRect().height,
      }
    })
    assert.equal(info.bg, 'rgb(31, 35, 41)')
    assert.equal(info.fg, 'rgb(241, 243, 245)')
    assert.ok(info.headHeight > 0)
    assert.equal(info.bodyOverflowY, 'auto')
    assert.ok(info.bodyScrolls)
    assert.ok(info.goBtnHeight >= 44)
  } finally { await ctx.close() }
})

test('merged arrow text nodes still convert sup 2 and 3 into pills and strip them from the hover card', { skip }, async () => {
  const p = await browser.newPage()
  try {
    await p.setContent(page())
    await p.evaluate(() => {
      document.querySelector('#answer').innerHTML = `
        <p id="p1">첫 인용<sup>1</sup>과 둘째 인용<sup>1</sup></p>
        <section data-footnotes="true"><ol><li id="fn1"><p>참고 문헌 ↩ ↩<sup>2</sup> ↩<sup>3</sup></p></li></ol></section>
      `
    })
    await boot(p, { build: false })
    const backs = await p.$$eval('#fn1 sup[data-fn-backref]', (els) => els.map((e) => [e.textContent, e.getAttribute('data-fn-backref')]))
    assert.deepEqual(backs, [['1', '1'], ['2', '2'], ['3', '3']])
    await p.hover('#p1 sup >> nth=0')
    await tip(p).waitFor({ state: 'visible' })
    const cardText = (await tip(p).innerText()).replace(/\s+/g, ' ').trim()
    assert.equal(cardText, '각주 1 참고 문헌 각주로 가기')
  } finally { await p.close() }
})
