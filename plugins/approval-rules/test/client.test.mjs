import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import { build, ROOT } from '../scripts/build.mjs'

/** Load the bundle the way DSH's module loader does and return its plugin object. */
function loadClient() {
  let plugin
  const window = { __ModuleLoader__: { load({ id, factory }) { plugin = { id, ...factory(() => ({})) } } } }
  vm.runInNewContext(build(), { window, URL, JSON, Promise })
  return plugin
}

const chat = (command, extra = {}) => ({
  nodes: new Map([['n1', { kind: 'tool-call', data: { root: { callId: 'c1', name: 'bash', phase: 'start', argsRaw: JSON.stringify({ command }), ...extra } } }]])
})

function render(plugin, { command, pending = {} }) {
  const answers = []
  const saved = []
  const approval = {
    kind: 'approval', key: 'approval:1', toolName: 'bash', callId: 'c1', sessionId: 's1', answerable: true,
    displayReason: { en: 'Auto review denied this call: x', ko: '자동 검토가 이 호출을 거부했어요: x' },
    answer: async (outcome) => { answers.push(outcome) },
    ...pending
  }
  const card = plugin._internals.ApprovalRulesPanel({
    matched: approval,
    useChat: (selector) => selector(chat(command)),
    resolveText: (text) => text.ko,
    saveRule: (sessionId, shown) => saved.push([sessionId, shown]),
    renderFactorySlot: (name, input) => ({ name, input })
  })
  return { card, answers, saved }
}

test('lib/client.js is the current build', () => {
  assert.equal(readFileSync(join(ROOT, 'lib/client.js'), 'utf8'), build())
})

test('the bundle registers under the package name and takes over only bash approvals', () => {
  const plugin = loadClient()
  assert.equal(plugin.id, '@dsh-korean/approval-rules')
  const { selectApproval } = plugin._internals
  const pending = { kind: 'approval', toolName: 'bash', callId: 'c1', answer() {} }
  assert.equal(selectApproval({ pendingInteraction: pending }), pending)
  assert.equal(selectApproval({ pendingInteraction: { ...pending, toolName: 'write' } }), null)
  assert.equal(selectApproval({ pendingInteraction: { ...pending, kind: 'question' } }), null)
  assert.equal(selectApproval({ pendingInteraction: { ...pending, callId: undefined } }), null)
  assert.equal(selectApproval({}), null)
  assert.equal(selectApproval(undefined), null)
})

test('a savable command gets the always button; clicking answers first, then saves the rule', async () => {
  const { card, answers, saved } = render(loadClient(), { command: 'cd /repo && npm run build 2>&1 | tail -5' })
  assert.equal(card.name, 'conversation.approval.card')
  assert.equal(card.input.title, '자동 검토가 이 호출을 거부했어요: x')
  assert.equal(card.input.callId, 'c1')
  assert.match(card.input.description, /npm run build/u)
  await card.input.onAlways()
  assert.deepEqual(answers, ['allowed-once'])
  assert.deepEqual(saved, [['s1', 'npm run build']])
})

test('allow once and reject stay as DSH has them', async () => {
  const { card, answers, saved } = render(loadClient(), { command: 'npm run build' })
  await card.input.onAllow()
  await card.input.onReject()
  assert.deepEqual(answers, ['allowed-once', 'rejected'])
  assert.deepEqual(saved, [])
  assert.equal(card.input.canAnswer(), true)
})

test('always-ask, unreadable and already-covered commands get no always button', () => {
  const plugin = loadClient()
  for (const command of ['gh pr merge 50 --squash', 'rm -rf build', 'echo $(id)', 'git status', 'cat .env', "node -e 'x'"]) {
    const { card } = render(plugin, { command })
    assert.equal(card.input.onAlways, undefined, command)
    assert.equal(card.input.description, undefined, command)
    assert.equal(typeof card.input.onAllow, 'function')
  }
})

test('a request without display text falls back to a title in the DSH language', () => {
  const { card } = render(loadClient(), { command: 'npm test', pending: { displayReason: undefined, reason: undefined } })
  assert.equal(card.input.title, 'bash 도구가 권한 상승 실행을 요청해요')
})

test('apply registers one composer entry ahead of the stock panel and can be switched off', async () => {
  const plugin = loadClient()
  const make = () => {
    const registered = []
    const executed = []
    const ctx = {
      slots: { inject: (name, run) => run(), register: (entry, component) => registered.push({ entry, component }) },
      locale: { resolveText: (text) => text.en },
      remote: { commands: { execute: async (...args) => { executed.push(args) } } }
    }
    return { ctx, registered, executed }
  }
  const off = make()
  plugin.apply(off.ctx, { alwaysButton: false })
  assert.equal(off.registered.length, 0)

  const on = make()
  plugin.apply(on.ctx, {})
  assert.equal(on.registered.length, 1)
  assert.equal(on.registered[0].entry.priority, 0)
  assert.equal(on.registered[0].entry.name, 'conversation.composer')
  on.registered[0].entry.inject().saveRule('s1', 'npm test')
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(JSON.stringify(on.executed), JSON.stringify([['s1', '/allow add npm test', []]]))
})

test('a sandbox escalation prompt gains a Korean title and keeps the agent reason', () => {
  const { withKoreanTitle } = loadClient()._internals
  const display = { en: 'Allow this operation with danger-full-access permissions: write outside the workspace', zh: 'x' }
  assert.equal(withKoreanTitle(display).ko, '전체 접근 권한으로 이 명령을 실행해도 될까요? write outside the workspace')
  assert.equal(withKoreanTitle(display).en, display.en)
  const other = { en: 'Auto review denied this call.', ko: '이미 있음' }
  assert.equal(withKoreanTitle(other), other)
  const plain = { en: 'Something else' }
  assert.equal(withKoreanTitle(plain), plain)
})

/** Just enough DOM for the icon pass: elements with class, text, children and attribute lookups. */
function fakeDom() {
  const make = (tag, className = '', text = '') => {
    const el = {
      tag, className, attrs: {}, children: [], parentElement: null, own: text,
      get textContent() { return el.own + el.children.map((child) => child.textContent).join('') },
      setAttribute(name, value) { el.attrs[name] = value },
      getAttribute(name) { return el.attrs[name] ?? null },
      appendChild(child) { child.parentElement = el; el.children.push(child); return child },
      insertBefore(child, before) { child.parentElement = el; el.children.splice(el.children.indexOf(before), 0, child); return child },
      remove() { el.parentElement.children.splice(el.parentElement.children.indexOf(el), 1) },
      get nextElementSibling() { const list = el.parentElement.children; return list[list.indexOf(el) + 1] ?? null },
      all() { return el.children.flatMap((child) => [child, ...child.all()]) },
      matches(selector) {
        return selector.split(',').some((part) => {
          const one = part.trim()
          const attr = /^\[([\w-]+)\]$/u.exec(one)
          if (attr !== null) return Object.hasOwn(el.attrs, attr[1])
          const cls = /^\[class\*="([\w-]+)"\]$/u.exec(one)
          return cls !== null && el.className.includes(cls[1])
        })
      },
      querySelectorAll(selector) { return selector.includes('svg') ? [] : el.all().filter((node) => node.matches(selector)) },
      querySelector(selector) { return el.querySelectorAll(selector)[0] ?? null }
    }
    return el
  }
  const body = make('body')
  const doc = { body, createElement: (tag) => make(tag), createElementNS: (ns, tag) => make(tag), querySelectorAll: (s) => body.querySelectorAll(s) }
  return { doc, make, view: { localStorage: { getItem: () => null, setItem() {} } } }
}

test('the preset icon is added once to its menu row and trigger, and removed when the label changes', () => {
  const { decoratePresetIcons, PRESET_LABEL } = loadClient()._internals
  const { doc, make, view } = fakeDom()
  const menu = doc.body.appendChild(make('div'))
  const row = (text, withIcon) => {
    const wrap = menu.appendChild(make('div'))
    const button = wrap.appendChild(make('button'))
    if (withIcon) button.appendChild(make('span', '_itemIcon_x'))
    return button.appendChild(make('span', '_itemLabel_x', text))
  }
  row('전체 접근', true)
  const mine = row(PRESET_LABEL, false)
  const trigger = doc.body.appendChild(make('button', 'q_trigger'))
  const triggerLabel = trigger.appendChild(make('span', 'q_triggerLabel', PRESET_LABEL))

  decoratePresetIcons(doc, view)
  decoratePresetIcons(doc, view)
  const rowIcon = mine.parentElement.children[0]
  assert.equal(mine.parentElement.children.length, 2)
  assert.equal(rowIcon.className, '_itemIcon_x')
  assert.equal(rowIcon.children[0].children.length, 3)
  assert.equal(trigger.children.length, 2)
  assert.equal(trigger.children[0].className, 'q_triggerIcon')

  triggerLabel.own = '작업 공간 쓰기'
  decoratePresetIcons(doc, view)
  assert.equal(trigger.children.length, 1)
  assert.equal(mine.parentElement.children.length, 2)
})

test('the icon labels are the names the bundle patch gives the custom presets', () => {
  const patch = readFileSync(join(ROOT, 'cordis.patch.yml'), 'utf8')
  const { PRESET_LABELS, VIBE_LABEL, decoratePresetIcons } = loadClient()._internals
  for (const label of PRESET_LABELS) {
    assert.ok(patch.includes(`name: ${label}\n`), label)
  }
  const { doc, make, view } = fakeDom()
  const trigger = doc.body.appendChild(make('button', 'q_trigger'))
  const triggerLabel = trigger.appendChild(make('span', 'q_triggerLabel', VIBE_LABEL))
  decoratePresetIcons(doc, view)
  assert.equal(trigger.children.length, 2)
  assert.equal(trigger.children[0].children[0].children.length, 2)
  triggerLabel.own = '위험만 묻기'
  decoratePresetIcons(doc, view)
  assert.equal(trigger.children.length, 2)
  assert.equal(trigger.children[0].children[0].children.length, 3)
})

test('the /allow row of the / menu gets its check icon and the title "승인 규칙", also found by a Korean word', async () => {
  const plugin = loadClient()
  const rows = [{ name: 'allow', description: 'Keep allowing', hint: '[list|…]' }, { name: 'export', description: 'zip' }]
  const source = { trigger: '/', name: 'command', candidates: async (_s, request) => rows.filter((row) => row.name.includes(request.query)) }
  const scope = { inputTriggers: { live: { sources: [source] } }, sessions: {}, effect: (run) => run(), on: () => () => {} }
  plugin.apply({
    slots: { inject: () => {}, register: () => {} },
    locale: { resolveText: (text) => text.ko },
    remote: { commands: { execute: async () => {} } },
    effect: (run) => run(),
    inject: (_names, run) => run(scope),
  }, { alwaysButton: false })
  const all = await source.candidates({}, { query: '', position: 'leading' })
  assert.equal(all[0].label, '승인 규칙')
  assert.equal(all[0].icon, plugin._internals.AllowIcon)
  assert.equal(all[0].hint, '[list|…]')
  assert.equal(all[1].icon, undefined)
  assert.equal(JSON.stringify((await source.candidates({}, { query: '승인', position: 'leading' })).map((row) => row.name)), '["allow"]')
})
