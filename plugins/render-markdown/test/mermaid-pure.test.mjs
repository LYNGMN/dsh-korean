// Mermaid 순수 모듈 시험: 테마 색, 원문 해석, 확대 계산, 글자.
import assert from 'node:assert/strict'
import test from 'node:test'
import { CATEGORICAL, MAX_EDGES, MAX_TEXT, SECURE_KEYS, mermaidConfig, over, paletteKey, parseColor, readPalette, toHex } from '../src/mermaid/theme.js'
import { describeError, detectKind, fileStem, headerLine } from '../src/mermaid/source.js'
import { fitView, inlineWidth, keepVisible, MAX_SCALE, MIN_SCALE, wheelFactor, zoomAt } from '../src/mermaid/viewport.js'
import { en, ko, translator } from '../src/mermaid/labels.js'

const LIGHT = {
  '--dsw-alias-markdown-code-block': 'rgb(249, 250, 251)',
  '--dsw-alias-label-primary': 'rgb(15, 17, 21)',
  '--dsw-alias-border-l2': 'rgba(0, 0, 0, 0.1)',
  '--dsw-alias-state-business-primary': 'rgb(65, 118, 230)',
}

test('색 글자를 읽고, 반투명 색은 바탕 위에 섞는다', () => {
  assert.deepEqual(parseColor('#fff'), { r: 255, g: 255, b: 255, a: 1 })
  assert.deepEqual(parseColor('rgba(0, 0, 0, 0.1)'), { r: 0, g: 0, b: 0, a: 0.1 })
  assert.deepEqual(parseColor('rgb(1 2 3 / 50%)'), { r: 1, g: 2, b: 3, a: 0.5 })
  assert.equal(parseColor('var(--x)'), null)
  assert.equal(toHex(over(parseColor('rgba(0,0,0,0.1)'), parseColor('#ffffff'))), '#e6e6e6')
})

test('DSH 토큰에서 팔레트를 만들고, 토큰이 없으면 밝음·어두움 기본값을 쓴다', () => {
  const p = readPalette((name) => LIGHT[name] ?? '', false, 'Pretendard')
  assert.equal(p.surface, '#f9fafb')
  assert.equal(p.accent, '#4176e6')
  assert.equal(p.border, '#e0e1e2')
  assert.equal(p.font, 'Pretendard')
  const dark = readPalette(() => '', true, '')
  assert.equal(dark.dark, true)
  assert.equal(dark.surface, '#1b1b1c')
  assert.match(dark.font, /sans-serif/)
  assert.notEqual(paletteKey(p), paletteKey(dark))
})

test('Mermaid 설정: 안전 수준 strict, 지시문이 테마·보안 설정을 못 바꾸고, 상한이 있다', () => {
  const config = mermaidConfig(readPalette(() => '', false, ''))
  assert.equal(config.securityLevel, 'strict')
  assert.equal(config.startOnLoad, false)
  assert.equal(config.suppressErrorRendering, true)
  assert.equal(config.maxTextSize, MAX_TEXT)
  assert.equal(config.maxEdges, MAX_EDGES)
  for (const key of ['securityLevel', 'theme', 'themeVariables', 'themeCSS', 'htmlLabels', 'dompurifyConfig', 'secure']) {
    assert.ok(SECURE_KEYS.includes(key), key)
  }
  assert.equal(config.theme, 'base')
  assert.equal(config.themeVariables.dropShadow, 'none')
  assert.equal(config.themeVariables.pie1, CATEGORICAL.light[0])
  assert.equal(mermaidConfig(readPalette(() => '', true, '')).themeVariables.pie1, CATEGORICAL.dark[0])
})

test('글머리·지시문·주석을 건너뛰고 다이어그램 종류를 알아낸다', () => {
  assert.equal(detectKind('flowchart TD\nA-->B'), 'flowchart')
  assert.equal(detectKind('graph LR\nA-->B'), 'flowchart')
  assert.equal(detectKind('---\ntitle: 제목\nconfig:\n  layout: dagre\n---\n%% 주석\n%%{init: {}}%%\n\nsequenceDiagram\nA->>B: hi'), 'sequence')
  assert.equal(detectKind('stateDiagram-v2\n[*] --> A'), 'state')
  assert.equal(detectKind('xychart-beta\n'), 'xy')
  assert.equal(detectKind('C4Context\n'), 'c4')
  assert.equal(detectKind('뭔가 다른 글'), 'diagram')
  assert.equal(headerLine('\n\n  pie title x\n'), 'pie title x')
})

test('Mermaid 오류에서 줄 번호와 짧은 요약을 뽑는다', () => {
  const parse = new Error("Parse error on line 3:\n...B --> C[끝]\n----------------------^\nExpecting 'SQE', 'DOUBLECIRCLEEND', 'PE', '-)', 'STADIUMEND', got 'SQS'")
  const d = describeError(parse)
  assert.equal(d.line, 3)
  assert.equal(d.summary, "Parse error on line 3: Expecting 'SQE', 'DOUBLECIRCLEEND', 'PE', … got 'SQS'")
  assert.equal(describeError(new Error('Parsing failed: unexpected token at line 7, column 2')).line, 7)
  assert.equal(describeError('그냥 오류').line, null)
  assert.ok(describeError(new Error('x'.repeat(500))).summary.length <= 240)
})

test('저장 파일 이름은 제목에서 따오고 파일에 못 쓰는 글자를 뺀다', () => {
  assert.equal(fileStem('pie title 도구 호출: 비율/요약\n "a": 1', 'pie'), '도구-호출-비율-요약')
  assert.equal(fileStem('flowchart TD\nA-->B', 'flowchart'), 'mermaid-flowchart')
  assert.equal(fileStem('gantt\n  title 플러그인 일정\n', 'gantt'), '플러그인-일정')
  assert.equal(fileStem('---\ntitle: "배포 흐름"\n---\nflowchart TD', 'flowchart'), '배포-흐름')
  assert.equal(fileStem('', 'diagram'), 'mermaid-diagram')
})

test('전체 화면: 맞춤은 가운데에 두고 2배까지만 키운다, 확대는 가리킨 점을 고정한다', () => {
  const fit = fitView({ width: 100, height: 50 }, { width: 1000, height: 600 })
  assert.equal(fit.scale, 2)
  assert.equal(fit.x, 400)
  assert.equal(fit.y, 250)
  const big = fitView({ width: 4000, height: 1000 }, { width: 1000, height: 600 }, 0)
  assert.equal(big.scale, 0.25)
  const z = zoomAt({ scale: 1, x: 0, y: 0 }, 2, 100, 50)
  assert.deepEqual(z, { scale: 2, x: -100, y: -50 })
  assert.equal(zoomAt({ scale: 1, x: 0, y: 0 }, 100, 0, 0).scale, MAX_SCALE)
  assert.equal(zoomAt({ scale: 1, x: 0, y: 0 }, 0.0001, 0, 0).scale, MIN_SCALE)
  assert.ok(wheelFactor(100) < 1 && wheelFactor(-100) > 1)
  assert.equal(wheelFactor(10000), wheelFactor(120))
  const kept = keepVisible({ scale: 1, x: -5000, y: 9000 }, { width: 200, height: 100 }, { width: 800, height: 600 })
  assert.deepEqual(kept, { scale: 1, x: 48 - 200, y: 600 - 48 })
})

test('채팅 안 폭: 들어가면 원래 크기, 넘치면 줄이되 0.8배 아래로는 줄이지 않는다', () => {
  assert.equal(inlineWidth(400, 600), 400)
  assert.equal(inlineWidth(700, 600), 600)
  assert.equal(inlineWidth(1600, 600), 1280)
  assert.equal(inlineWidth(0, 600), 600)
})

test('글자: 한국어·영어 키가 같고, 번역이 없거나 키를 돌려주면 기본 글자를 쓴다', () => {
  assert.deepEqual(Object.keys(ko).sort(), Object.keys(en).sort())
  const t = translator((key) => key)
  assert.equal(t('view.diagram'), '그림')
  assert.equal(t('error.line', { line: 3 }), '3번째 줄')
  const t2 = translator(() => { throw new Error('no locale') }, en)
  assert.equal(t2('kind.flowchart'), 'Flowchart')
  const t3 = translator((key, params) => `번역:${params?.n ?? key}`)
  assert.equal(t3('x', { n: 1 }), '번역:1')
})
