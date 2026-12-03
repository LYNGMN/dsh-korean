// Mermaid 렌더기: 본체를 한 번만 불러오고, 한 줄로 세워 그리며, 결과를 기억하고, 불러오기 실패는 다시 시도한다.
import assert from 'node:assert/strict'
import test from 'node:test'
import { createRenderer, svgSize } from '../src/mermaid/render.js'
import { readPalette } from '../src/mermaid/theme.js'

const palette = readPalette(() => '', false, '')
const dark = readPalette(() => '', true, '')

function fakeMermaid(log) {
  let running = 0
  return {
    initialize(config) { log.push(['init', config.darkMode]) },
    async parse(text) { if (text.includes('BAD')) throw new Error('Parse error on line 2:\nx') },
    async render(id, text) {
      running++
      assert.equal(running, 1, '렌더가 겹치지 않는다')
      await new Promise((r) => setTimeout(r, 5))
      running--
      log.push(['render', id, text])
      return { svg: `<svg viewBox="0 0 120 80"><text>${text}</text></svg>`, diagramType: 'flowchart-v2' }
    },
  }
}

test('SVG 크기는 viewBox, 없으면 width/height 속성에서 읽는다', () => {
  assert.deepEqual(svgSize('<svg id="a" viewBox="4 4 654 1045.5" style="max-width: 654px">'), { width: 654, height: 1045.5 })
  assert.deepEqual(svgSize('<svg width="30" height="20px">'), { width: 30, height: 20 })
})

test('본체는 한 번만 불러오고, 같은 원문·테마는 기억한 결과를 돌려준다', async () => {
  const log = []
  let loads = 0
  const r = createRenderer(async () => { loads++; return { default: fakeMermaid(log) } })
  const [a, b] = await Promise.all([r.render('A', palette), r.render('B', palette)])
  assert.equal(loads, 1)
  assert.equal(a.width, 120)
  assert.equal(b.diagramType, 'flowchart-v2')
  await r.render('A', palette)
  assert.equal(log.filter((e) => e[0] === 'render').length, 2, '같은 원문은 다시 그리지 않는다')
  assert.equal(log.filter((e) => e[0] === 'init').length, 1, '테마가 같으면 initialize를 다시 부르지 않는다')
  const ids = log.filter((e) => e[0] === 'render').map((e) => e[1])
  assert.equal(new Set(ids).size, ids.length, '렌더마다 새 id')
  assert.ok(ids.every((id) => /^dsh-mermaid-/.test(id)), 'id는 숫자로 시작하지 않는다')
})

test('테마가 바뀌면 initialize 뒤에 다시 그린다', async () => {
  const log = []
  const r = createRenderer(async () => fakeMermaid(log))
  await r.render('A', palette)
  await r.render('A', dark)
  assert.deepEqual(log.filter((e) => e[0] === 'init').map((e) => e[1]), [false, true])
})

test('문법 오류는 그대로 알리고, 너무 긴 원문은 그리지 않는다', async () => {
  const r = createRenderer(async () => fakeMermaid([]))
  await assert.rejects(r.render('flowchart TD\nBAD', palette), /line 2/)
  await assert.rejects(r.render('x'.repeat(50001), palette), (err) => err.code === 'TOO_BIG')
})

test('본체를 못 불러오면 LOAD 오류를 내고, 다음 시도에서 다시 불러온다', async () => {
  let tries = 0
  const r = createRenderer(async () => {
    tries++
    if (tries === 1) throw new Error('network')
    return fakeMermaid([])
  })
  await assert.rejects(r.render('A', palette), (err) => err.code === 'LOAD')
  const ok = await r.render('A', palette)
  assert.equal(ok.width, 120)
  assert.equal(tries, 2)
})
