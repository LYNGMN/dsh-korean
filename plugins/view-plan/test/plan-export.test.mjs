import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planFilenameOf, copyPlanMarkdown, downloadPlanMarkdown } from '../src/plan-export.js'
import { UNTITLED_PLAN } from '../src/plan.js'

test('계획 제목으로 안전한 .md 파일 이름을 만든다', () => {
  assert.equal(planFilenameOf('계획 탭에 실시간 체크 넣기'), '계획-탭에-실시간-체크-넣기.md')
  assert.equal(planFilenameOf('`API` / 로그인: 고치기? *테스트*'), 'API-로그인-고치기-테스트.md')
  assert.equal(planFilenameOf(''), 'plan.md')
  assert.equal(planFilenameOf(UNTITLED_PLAN), 'plan.md')
  assert.equal(planFilenameOf('///...---'), 'plan.md')
})

test('navigator.clipboard가 있으면 마크다운 전체를 복사한다', async () => {
  const copied = []
  const ok = await copyPlanMarkdown('# 계획\n\n- 단계 1', {
    navigator: { clipboard: { writeText: async text => { copied.push(text) } } },
  })
  assert.equal(ok, true)
  assert.deepEqual(copied, ['# 계획\n\n- 단계 1'])
})

test('clipboard가 실패하면 textarea + execCommand로 폴백한다', async () => {
  const appended = []
  let removed = false
  let selected = false
  const area = {
    value: '',
    style: {},
    setAttribute() {},
    focus() {},
    select() { selected = true },
    remove() { removed = true },
  }
  const ok = await copyPlanMarkdown('# 폴백 계획', {
    navigator: { clipboard: { writeText: async () => { throw new Error('denied') } } },
    document: {
      body: { appendChild: el => appended.push(el) },
      createElement: () => area,
      execCommand: cmd => cmd === 'copy',
    },
  })
  assert.equal(ok, true)
  assert.equal(area.value, '# 폴백 계획')
  assert.equal(selected, true)
  assert.equal(removed, true)
  assert.equal(appended.length, 1)
})

test('클립보드와 폴백이 모두 없으면 false를 돌려준다', async () => {
  const ok = await copyPlanMarkdown('# 계획', { navigator: {}, document: {} })
  assert.equal(ok, false)
})

test('계획 문서 전체를 UTF-8 .md 파일로 다운로드한다', () => {
  const blobs = []
  const revoked = []
  let clicked = false
  let removed = false
  const link = {
    href: '',
    download: '',
    click() { clicked = true },
    remove() { removed = true },
  }
  class FakeBlob {
    constructor(parts, opts) {
      this.parts = parts
      this.opts = opts
      blobs.push(this)
    }
  }
  const result = downloadPlanMarkdown('# 로그인 고치기\n\n- 단계 1', '로그인 고치기', {
    Blob: FakeBlob,
    URL: {
      createObjectURL: () => 'blob:plan-1',
      revokeObjectURL: url => revoked.push(url),
    },
    document: {
      body: { appendChild() {} },
      createElement: tag => {
        assert.equal(tag, 'a')
        return link
      },
    },
    setTimeout: fn => fn(),
  })
  assert.deepEqual(result, { ok: true, filename: '로그인-고치기.md' })
  assert.equal(link.href, 'blob:plan-1')
  assert.equal(link.download, '로그인-고치기.md')
  assert.equal(clicked, true)
  assert.equal(removed, true)
  assert.deepEqual(revoked, ['blob:plan-1'])
  assert.deepEqual(blobs[0].parts, ['# 로그인 고치기\n\n- 단계 1'])
  assert.equal(blobs[0].opts.type, 'text/markdown;charset=utf-8')
})
