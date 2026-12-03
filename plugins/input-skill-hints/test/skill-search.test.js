// `/` 메뉴에서 한국어 짧은 설명 기준으로 스킬을 찾는 기능 시험.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const here = dirname(fileURLToPath(import.meta.url))
const CLIENT = readFileSync(join(here, '..', 'client.js'), 'utf8')

const React = {
  createElement: (type, props, ...children) => ({ type, props: props ?? {}, children: children.flat() }),
  useState: (init) => [typeof init === 'function' ? init() : init, () => { }],
  useRef: (init) => ({ current: init ?? null }),
  useEffect: () => { },
}

function loadBundle({ body = { locale: 'ko', hints: {}, labels: {}, aiAlso: [], restart: false } } = {}) {
  let registered
  const sandbox = {
    window: { __ModuleLoader__: { load: (entry) => { registered = entry } }, addEventListener: () => { }, removeEventListener: () => { } },
    document: { createElement: () => ({ dataset: {}, remove: () => { } }), head: { appendChild: () => { } } },
    sessionStorage: { getItem: () => null, setItem: () => { } },
    fetch: async () => ({ ok: true, json: async () => body }),
    MutationObserver: class { observe() { } disconnect() { } },
    JSON, Set, Map, WeakMap, Symbol, Object, Array, Promise, String,
  }
  vm.runInNewContext(CLIENT, sandbox)
  const mod = registered.factory((name) => {
    if (name === 'react') return React
    throw new Error(`unexpected require ${name}`)
  })
  return { mod, testing: mod.apply.testing }
}

const SKILLS = [
  { name: 'pstack-ketchup', description: 'Summarize what changed and open decisions' },
  { name: 'pstack-ketchup-video', description: '사용자 전용 · 진행 상황을 짧은 영상으로 따라잡기' },
  { name: 'pstack-architect', description: 'Design architecture before coding' },
  { name: 'pstack-arena', description: 'Run competing approaches and merge' },
  { name: 'pstack-automate-me', description: '사용자 전용 · 내 작업 방식을 스킬로 만들기' },
  { name: 'pstack-blast-radius', description: 'Check blast radius of a change' },
  { name: 'superpowers-systematic-debugging', description: '사용자 전용 · 원인부터 찾는 디버깅 · [증상]' },
  { name: 'design-motion', description: 'Animate approved design' },
  { name: 'cloudflare-workers-ops', description: 'Deploy and operate Workers' },
]

const LABELS = {
  'pstack-ketchup': '그동안 바뀐 것과 결정할 일 따라잡기',
  'pstack-architect': '코드 전 구조 설계 · [설계할 기능이나 변경]',
  'pstack-arena': '여러 후보 경쟁 후 합치기 · [맡길 작업]',
  'pstack-blast-radius': '변경의 파급 범위 확인 · [확인할 변경이나 PR]',
  'design-motion': '디자인을 MP4·GIF 영상으로',
  'cloudflare-workers-ops': 'Workers 배포·운영 교훈',
}

const plain = (value) => JSON.parse(JSON.stringify(value))

test('shortDescriptionOf picks user-only body or Korean label for AI skills', () => {
  const { shortDescriptionOf } = loadBundle().testing
  assert.equal(shortDescriptionOf(SKILLS[0], LABELS), '그동안 바뀐 것과 결정할 일 따라잡기')
  assert.equal(shortDescriptionOf(SKILLS[1], LABELS), '진행 상황을 짧은 영상으로 따라잡기')
  assert.equal(shortDescriptionOf({ name: 'x', description: 'user-only · Write a plan' }, {}), 'Write a plan')
  assert.equal(shortDescriptionOf({ name: 'plain-ai', description: 'English summary' }, {}), 'English summary')
})

test('rankSkillsByDescription matches Korean keywords in both user-only and AI-skill descriptions', () => {
  const { rankSkillsByDescription } = loadBundle().testing
  const find = (q) => plain(rankSkillsByDescription(SKILLS, q, LABELS).map((s) => s.name))

  assert.deepEqual(find('따라잡기'), ['pstack-ketchup', 'pstack-ketchup-video'])
  assert.deepEqual(find('영상'), ['pstack-ketchup-video', 'design-motion'])
  assert.deepEqual(find('디버깅'), ['superpowers-systematic-debugging'])
  assert.deepEqual(find('합치기'), ['pstack-arena'])
  assert.deepEqual(find('파급범위'), ['pstack-blast-radius'], '공백 없이 붙여 쳐도 본 요약에서 찾는다')
  assert.deepEqual(find('변경'), ['pstack-blast-radius', 'pstack-architect'], '본 요약 매칭이 입력 안내([변경]) 매칭보다 앞선다')
  assert.deepEqual(find('사용자'), [], '"사용자 전용" 표시로는 걸리지 않는다')
  assert.deepEqual(find('호출'), [], '"AI 호출 가능" 표시로는 걸리지 않는다')
})

test('rankSkillsByDescription works while Korean syllables are still composing, with NFD input, and with chosung', () => {
  const { rankSkillsByDescription, fold, chosungOf } = loadBundle().testing
  const find = (q) => plain(rankSkillsByDescription(SKILLS, q, LABELS).map((s) => s.name))

  assert.equal(fold('따라잡기'), 'ㄸㅏㄹㅏㅈㅏㅂㄱㅣ')
  assert.equal(chosungOf('파급 범위', true), 'ㅍㄱㅂㅇ')
  assert.deepEqual(find('ㄸ'), ['pstack-ketchup', 'pstack-ketchup-video'])
  assert.deepEqual(find('딸'), ['pstack-ketchup', 'pstack-ketchup-video'], '"따라"를 치다 "딸"이 된 순간')
  assert.deepEqual(find('따라ㅈ'), ['pstack-ketchup', 'pstack-ketchup-video'])
  assert.deepEqual(find('합ㅊ'), ['pstack-arena'])
  assert.deepEqual(find('구조'), ['pstack-architect'], 'NFD 자모 입력도 NFC와 같게 찾는다')
  assert.deepEqual(find('ㄸㄹㅈㄱ'), ['pstack-ketchup', 'pstack-ketchup-video'], '2글자 이상 초성으로 본 요약을 찾는다')
  assert.deepEqual(find('ㅍㄱㅂㅇ'), ['pstack-blast-radius'], '공백을 건너뛴 초성도 찾는다')
  assert.deepEqual(find('ㅁㄱㅈㅇ'), ['pstack-arena'], '입력 안내([맡길 작업]) 초성도 찾는다')
  assert.deepEqual(find('ㅂㅍㅇㅇ'), ['cloudflare-workers-ops'], '영문 뒤에 붙은 한글 초성도 찾는다')
})

test('rankSkillsByAsciiDescription finds English terms in short descriptions while keeping name hits first', () => {
  const { rankSkillsByAsciiDescription } = loadBundle().testing
  const find = (q) => plain(rankSkillsByAsciiDescription(SKILLS, q, LABELS).map((s) => s.name))

  assert.deepEqual(find('a'), [], '1글자 영문은 노이즈 방지를 위해 제외한다')
  assert.deepEqual(find('gif'), ['design-motion'])
  assert.deepEqual(find('mp4'), ['design-motion'])
  assert.deepEqual(find('pr'), ['pstack-blast-radius'], '입력 안내([확인할 변경이나 PR])의 영문 약어도 찾는다')
  assert.deepEqual(find('work'), ['cloudflare-workers-ops'])
})

test('installSkillSearch wraps existing and late-registered skill sources, preserving non-Korean queries and clean teardown', async () => {
  const body = { locale: 'ko', hints: {}, labels: LABELS, aiAlso: [], restart: false }
  const { mod, testing } = loadBundle({ body })
  await testing.store.refresh()

  const refreshCalls = []
  const live = {
    sources: [],
    controllers: { values: [{ refreshOpenMenu: () => refreshCalls.push('refresh') }] },
  }
  class FakeInputTriggerService {
    constructor() { this.live = live }
    registerSource(src) {
      this.live.sources.push(src)
      return () => {
        const at = this.live.sources.indexOf(src)
        if (at >= 0) this.live.sources.splice(at, 1)
      }
    }
  }
  const realService = new FakeInputTriggerService()
  // Cordis 프록시처럼 Symbol.for('cordis.original')로 원본 인스턴스를 돌려주는 래퍼.
  const proxiedInputTriggers = new Proxy(realService, {
    get(target, prop) {
      if (prop === Symbol.for('cordis.original')) return target
      const v = target[prop]
      return typeof v === 'function' ? v.bind(target) : v
    },
  })

  const makeSkillSource = () => ({
    trigger: '/',
    name: 'skill',
    order: 2,
    async candidates(_session, { query, signal }) {
      if (signal?.aborted) return []
      const q = query.toLowerCase()
      return q === '' ? SKILLS : SKILLS.filter((s) => s.name.includes(q))
    },
  })
  const makeOtherSource = () => ({
    trigger: '/',
    name: 'command',
    order: 1,
    async candidates() { return [{ name: 'help', description: '도움말' }] },
  })

  // 1) 이미 등록된 skill 소스와 다른 소스가 있을 때
  const earlySkill = makeSkillSource()
  const earlyCommand = makeOtherSource()
  const origEarlyCandidates = earlySkill.candidates
  const unregisterEarly = realService.registerSource(earlySkill)
  realService.registerSource(earlyCommand)

  const disposers = []
  const injectCallbacks = []
  mod.apply({
    effect: (fn) => { const d = fn(); if (typeof d === 'function') disposers.push(d) },
    slots: { inject: () => { }, register: () => { } },
    inject: (names, cb) => injectCallbacks.push([names.join(), cb]),
  })
  // 첫 줄은 스킬 검색, 나머지는 /skill-hints 메뉴 줄 모양·새 세션 결과(installCommandFace).
  assert.deepEqual(plain(injectCallbacks.map(([names]) => names)), ['inputTriggers', 'inputTriggers', 'sessions'])

  const scopeDisposers = []
  injectCallbacks[0][1]({
    inputTriggers: proxiedInputTriggers,
    effect: (fn) => { const d = fn(); if (typeof d === 'function') scopeDisposers.push(d) },
  })

  const ask = (src, query, aborted = false) => src.candidates({ sessionId: 's' }, { query, signal: { aborted } })

  // 한국어 검색어는 짧은 설명 기준으로 찾되, 원본 description은 그대로 둔다(cleanMenu 호환).
  const koHits = await ask(earlySkill, '따라잡기')
  assert.deepEqual(plain(koHits.map((x) => x.name)), ['pstack-ketchup', 'pstack-ketchup-video'])
  assert.equal(koHits[0].description, 'Summarize what changed and open decisions')
  assert.equal(koHits[1].description, '사용자 전용 · 진행 상황을 짧은 영상으로 따라잡기')

  // 영문 검색어는 이름 일치를 먼저 두고, 2글자 이상이면 설명의 영문 단어 일치를 뒤에 붙인다. 빈 검색어는 원본 그대로.
  assert.deepEqual(plain((await ask(earlySkill, 'arena')).map((x) => x.name)), ['pstack-arena'])
  assert.deepEqual(plain((await ask(earlySkill, 'gif')).map((x) => x.name)), ['design-motion'])
  assert.deepEqual(plain((await ask(earlySkill, 'pr')).map((x) => x.name)), ['pstack-blast-radius'])
  assert.deepEqual(plain((await ask(earlySkill, 'p')).map((x) => x.name)).includes('design-motion'), false, '1글자 영문은 설명 보조 검색을 하지 않는다')
  assert.equal((await ask(earlySkill, '')).length, SKILLS.length)

  // 초성 2글자 이상으로도 찾는다.
  assert.deepEqual(plain((await ask(earlySkill, 'ㅍㄱ')).map((x) => x.name)), ['pstack-blast-radius'])

  // 중단된 요청은 빈 배열.
  assert.deepEqual(plain(await ask(earlySkill, '따라잡기', true)), [])

  // command 소스는 건드리지 않는다.
  assert.deepEqual(plain(await ask(earlyCommand, '없는말')), [{ name: 'help', description: '도움말' }])

  // 2) 나중에 등록되는 skill 소스도 자동으로 감싸고, 원본 참조는 유지해 unregister가 동작한다.
  const lateSkill = makeSkillSource()
  const unregisterLate = proxiedInputTriggers.registerSource(lateSkill)
  assert.deepEqual(plain((await ask(lateSkill, '디버깅')).map((x) => x.name)), ['superpowers-systematic-debugging'])
  unregisterLate()
  assert.equal(live.sources.includes(lateSkill), false, '원본 객체 참조가 유지되어 unregister가 정상 제거한다')

  // 3) teardown 시 원래 candidates와 registerSource로 복구된다.
  for (const d of [...scopeDisposers, ...disposers]) d()
  assert.equal(earlySkill.candidates, origEarlyCandidates)
  assert.deepEqual(plain(await ask(earlySkill, '따라잡기')), [])
  unregisterEarly()
  assert.equal(live.sources.includes(earlySkill), false)
})

test('the /skill-hints row of the / menu gets the lightbulb icon and the title in the host language', async () => {
  const { mod, testing } = loadBundle()
  const rows = [{ name: 'skill-hints', description: 'Check hints', hint: '[sync]' }, { name: 'help', description: '도움말' }]
  const source = { trigger: '/', name: 'command', candidates: async (_s, request) => rows.filter((row) => row.name.includes(request.query)) }
  const scopes = { inputTriggers: { live: { sources: [source] } }, sessions: {}, effect: (fn) => fn(), on: () => () => { } }
  mod.apply({
    effect: (fn) => fn(),
    slots: { inject: () => { }, register: () => { } },
    inject: (_names, cb) => cb(scopes),
  })
  await testing.store.refresh()
  const all = await source.candidates({}, { query: '', position: 'leading' })
  assert.equal(all[0].label, '스킬 힌트')
  assert.equal(all[0].icon, testing.HintsIcon)
  assert.equal(all[0].hint, '[sync]')
  assert.equal(all[1].icon, undefined)
  assert.deepEqual(plain((await source.candidates({}, { query: '힌트', position: 'leading' })).map((row) => row.name)), ['skill-hints'])
})
