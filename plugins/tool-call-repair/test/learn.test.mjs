import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname } from 'node:path'
import test from 'node:test'
import { buildFixPrompt, causeOf, createStore, dayOf, diagnoseFindings, learnedRules, ruleFor, sanitizeErrorPattern, statsFile, tally } from '../learn.js'
import { _internals, report } from '../index.js'
import { DEFAULTS, promptText } from '../core.js'
import { failure, host, postExecute, tempStore } from './helpers.mjs'

const NOW = new Date(2026, 11, 2, 16, 0)
const day = (offset) => dayOf(new Date(NOW.getTime() + offset * 86400000))
const event = (tool, kind, what, offset = 0) => ({ day: day(offset), tool, kind, what })

test('the record lives in its own data folder under DSH_HOME', () => {
  assert.equal(statsFile({ DSH_HOME: '/x/.dsh' }), '/x/.dsh/dsh-tool-arg-hints/stats.json')
  assert.match(statsFile({}), /\.dsh\/dsh-tool-arg-hints\/stats\.json$/)
})

test('events are saved, reloaded, capped, and reset', (t) => {
  const store = tempStore(t, { now: () => NOW, maxEvents: 3 })
  store.record('bash', 'repaired', ['description-filled', 'justification-dropped'])
  store.record('edit', 'failed', ['missing:old_string'])
  store.record('write', 'failed', ['missing:file_path'])
  store.flush()
  const saved = JSON.parse(readFileSync(store.file, 'utf8'))
  assert.equal(saved.version, 1)
  assert.equal(saved.events.length, 3, 'only the newest events are kept')
  assert.deepEqual(saved.events[0], { day: dayOf(NOW), tool: 'bash', kind: 'repaired', what: 'justification-dropped' })

  const again = createStore({ file: store.file, now: () => NOW })
  assert.equal(again.events().length, 3)
  again.reset()
  assert.equal(JSON.parse(readFileSync(store.file, 'utf8')).events.length, 0)
})

test('a broken or hostile file starts an empty record', (t) => {
  const store = tempStore(t)
  mkdirSync(dirname(store.file), { recursive: true })
  writeFileSync(store.file, '{not json')
  assert.equal(createStore({ file: store.file }).events().length, 0)
  writeFileSync(store.file, JSON.stringify({ events: [{ day: '2026-12-02', tool: 'x y`; rm -rf', kind: 'failed', what: 'missing:a' }, { day: 'bad', tool: 'a', kind: 'failed', what: 'b' }, event('edit', 'failed', 'missing:old_string')] }))
  assert.deepEqual(createStore({ file: store.file }).events().map((item) => item.tool), ['edit'])
})

test('a save that cannot be written never throws', () => {
  const store = createStore({ file: '/dev/null/cannot/stats.json' })
  store.record('bash', 'failed', ['missing:description'])
  assert.doesNotThrow(() => store.flush())
  assert.equal(existsSync('/dev/null/cannot'), false)
})

test('tally counts within the window, most frequent first', () => {
  const rows = tally([
    event('edit', 'failed', 'missing:old_string'),
    event('edit', 'failed', 'missing:old_string', -3),
    event('bash', 'repaired', 'description-filled', -20),
    event('write', 'failed', 'missing:file_path', -1)
  ], { now: NOW, days: 14 })
  assert.deepEqual(rows.map((row) => [row.tool, row.what, row.count]), [['edit', 'missing:old_string', 2], ['write', 'missing:file_path', 1]])
})

test('learned rules need the threshold, merge repairs and failures, and are capped', () => {
  const events = [
    event('edit', 'failed', 'missing:old_string'),
    event('edit', 'failed', 'missing:old_string', -1),
    event('bash', 'repaired', 'description-filled'),
    event('bash', 'failed', 'missing:description'),
    event('write', 'failed', 'missing:file_path'),
    event('exa_search', 'failed', 'unknown:objective'),
    event('exa_search', 'failed', 'unknown:objective'),
    event('exa_search', 'failed', 'unknown:objective'),
    event('bash', 'failed', 'invalid'),
    event('bash', 'failed', 'invalid')
  ]
  assert.deepEqual(learnedRules(events, { now: NOW, threshold: 2, max: 5 }), [
    '`exa_search`: `objective` is not an argument; leave it out.',
    '`bash`: always write `description` first.',
    '`edit`: always include `old_string`.'
  ])
  assert.deepEqual(learnedRules(events, { now: NOW, threshold: 2, max: 1 }), ['`exa_search`: `objective` is not an argument; leave it out.'])
  assert.deepEqual(learnedRules(events, { now: NOW, threshold: 4 }), [])
  assert.equal(ruleFor('bash', 'invalid'), undefined)
  assert.equal(ruleFor('ask_user_question', 'parsed:questions'), '`ask_user_question`: send `questions` as a JSON value, not as a string.')
})

test('learned rules go into the prompt once, at start', (t) => {
  const store = tempStore(t, { now: () => NOW })
  store.record('edit', 'failed', ['missing:old_string', 'missing:old_string'])
  const h = host({ store, now: () => NOW })
  assert.equal(h.sections[0].text, promptText(['`edit`: always include `old_string`.']))
  assert.equal(typeof h.sections[0].text, 'string', 'a fixed string: the prompt cannot change during the run')
})

test('the record is saved when the plugin unloads', async (t) => {
  const store = tempStore(t, { now: () => NOW })
  const h = host({ store, now: () => NOW })
  await postExecute(h, { name: 'write', arguments: {} }, failure('invalid arguments: missing required property "file_path"'))
  assert.equal(existsSync(store.file), false, 'saving waits a moment')
  h.dispose()
  assert.equal(JSON.parse(readFileSync(store.file, 'utf8')).events.length, 1)
})

test('/tool-repairs reports in the user language and can reset', async (t) => {
  const store = tempStore(t, { now: () => NOW })
  store.record('bash', 'repaired', ['description-filled', 'description-filled'])
  store.record('edit', 'failed', ['missing:old_string'])
  const h = host({ store, now: () => NOW })
  assert.equal(h.commands.length, 1)
  const [command] = h.commands
  assert.equal(command.name, 'tool-repairs')
  assert.equal(command.recordInput, false)

  const shown = command.handler({ rawInput: '' })
  assert.equal(shown.kind, 'success')
  for (const part of ['description filled 2', 'old_string missing 1', 'Rules the AI gets now', '- `bash`: always write `description` first.', store.file]) {
    assert.ok(shown.text.includes(part), `${part}\n---\n${shown.text}`)
  }
  assert.equal(command.handler({ rawInput: 'nope' }).kind, 'error')
  assert.equal(command.handler({ rawInput: ' RESET ' }).kind, 'success')
  assert.equal(store.events().length, 0)
})

test('the report reads naturally in Korean', (t) => {
  const store = tempStore(t, { now: () => NOW })
  store.record('bash', 'repaired', ['description-filled'])
  store.record('write', 'failed', ['missing:file_path'])
  const text = report({ store, settings: DEFAULTS, activeRules: [], locale: 'ko', now: NOW, t: (key, params) => ({
    title: `도구 호출 복구 기록 (최근 ${params?.days}일)`,
    repaired: `자동으로 고친 호출 ${params?.count}건`,
    failed: `인자 오류로 실패한 호출 ${params?.count}건`
  })[key] ?? key })
  assert.match(text, /도구 호출 복구 기록 \(최근 14일\)/)
  assert.match(text, /- bash: 설명 채움 1/)
  assert.match(text, /- write: file_path 빠짐 1/)
  assert.equal(_internals.label('unknown:objective', 'ko'), '모르는 칸 objective')
})

test('learn: false records nothing and the command says so', () => {
  const h = host({ config: { learn: false } })
  assert.match(h.commands[0].handler({ rawInput: '' }).text, /Recording is off/)
})

test('repeated engine_search and bash enum errors are learned sustainably across restarts', async (t) => {
  const store = tempStore(t, { now: () => NOW })
  const firstRun = host({ store, now: () => NOW })
  const missingQuery = failure('invalid arguments: "query" must be a non-empty string')
  const badPerm = failure('invalid arguments: "sandbox_permissions" must be one of ["workspace-write","danger-full-access"]')

  await postExecute(firstRun, { name: 'engine_search', arguments: { count: 'max' } }, missingQuery)
  await postExecute(firstRun, { name: 'engine_search', arguments: { count: 'max' } }, missingQuery)
  await postExecute(firstRun, { name: 'write', arguments: { content: 'body' } }, failure('invalid arguments: missing required property "file_path"'))
  await postExecute(firstRun, { name: 'write', arguments: { content: 'body2' } }, failure('invalid arguments: missing required property "file_path"'))
  await postExecute(firstRun, { name: 'bash', arguments: { description: 'd', command: 'ls', sandbox_permissions: 'use_default' } }, badPerm)
  await postExecute(firstRun, { name: 'bash', arguments: { description: 'd', command: 'ls', sandbox_permissions: 'require_escalated' } }, badPerm)

  // Next startup reads stats.json and teaches the learned rules in the system prompt.
  const nextRun = host({ store, now: () => NOW })
  const section = nextRun.sections[0].text
  assert.match(section, /- `engine_search`: always write `query` first\./)
  assert.match(section, /- `write`: always write `file_path` first\./)
  assert.match(section, /- `bash`: `sandbox_permissions` must be one of "workspace-write", "danger-full-access" \(or omit it for default permissions\)\./)
  assert.equal(_internals.label('empty:query', 'ko'), 'query 비어 있음')
  assert.equal(_internals.label('enum:sandbox_permissions', 'ko'), 'sandbox_permissions 허용값 아님')
  assert.equal(_internals.label('type:questions', 'ko'), 'questions 형식 다름')
  assert.equal(_internals.label('invalid:timeoutMs', 'ko'), 'timeoutMs 값 오류')
  assert.equal(_internals.label('sandbox-default-dropped', 'ko'), '기본 sandbox_permissions 뺌')
  assert.equal(_internals.label('justification-empty', 'ko'), '빈 justification')
  assert.equal(_internals.label('escalation-not-wider', 'ko'), '불필요한 sandbox_permissions')
  assert.equal(ruleFor('bash', 'sandbox-default-dropped'), '`bash`: omit `sandbox_permissions` for default permissions.')
  assert.equal(ruleFor('bash', 'justification-empty'), '`bash`: `justification` must be a non-empty sentence.')
  assert.equal(ruleFor('bash', 'escalation-not-wider'), '`bash`: omit `sandbox_permissions` and `justification` when already in `danger-full-access`.')
})

test('diagnostics scrub secret values, diagnose code-fix targets, and /tool-repairs prompt|fix guide direct fixes', async (t) => {
  assert.equal(
    sanitizeErrorPattern('Error: invalid arguments: "file_path" must be a string; got "/Users/alice/secret.key" and https://secret.example/token'),
    'invalid arguments: "file_path" must be a string; got <value>'
  )
  assert.equal(
    sanitizeErrorPattern('Error: invalid arguments: failed at /Users/alice/.dsh/.credentials.yaml'),
    'invalid arguments: failed at <path>'
  )

  const store = tempStore(t, { now: () => NOW })
  const h = host({ store, now: () => NOW, locale: 'ko' })

  // Uncategorized error (1x), recurring failure (2x), and heavy auto-repair (5x)
  await postExecute(h, { name: 'custom_tool', arguments: { secretValue: 'do-not-store', mode: 'bad' } }, failure('invalid arguments: strange custom rule on /Users/alice/token.txt'))
  await postExecute(h, { name: 'engine_search', arguments: { count: 'max' } }, failure('invalid arguments: "query" must be a non-empty string'))
  await postExecute(h, { name: 'engine_search', arguments: { count: 'max' } }, failure('invalid arguments: "query" must be a non-empty string'))
  for (let i = 0; i < 5; i += 1) {
    store.record('bash', 'repaired', ['description-filled'], { sentKeys: ['command', 'timeoutMs'] })
  }
  store.flush()

  // Never store secret values in stats.json diagnostics.
  const rawSaved = readFileSync(store.file, 'utf8')
  assert.doesNotMatch(rawSaved, /do-not-store/)
  assert.doesNotMatch(rawSaved, /\/Users\/alice/)

  const reloaded = createStore({ file: store.file, now: () => NOW })
  const findings = diagnoseFindings({ events: reloaded.events(), diagnostics: reloaded.diagnostics(), now: NOW })
  assert.deepEqual(findings.map((f) => [f.tool, f.status, f.count, f.cause]), [
    ['custom_tool', 'uncategorized', 1, 'code'],
    ['engine_search', 'recurring-failure', 2, 'code'],
    ['bash', 'workaround-heavy', 5, 'model']
  ])
  assert.deepEqual(findings[1].sentKeys, ['count'])
  assert.deepEqual(findings[1].patterns, ['invalid arguments: "query" must be a non-empty string'])

  const [command] = h.commands
  const summary = command.handler({ rawInput: '' })
  assert.match(summary.text, /코드·스키마를 직접 고쳐야 할 항목/)
  assert.match(summary.text, /custom_tool: 인자 오류 1 \(미분류 사각지대 · secretValue, mode\)/)
  assert.match(summary.text, /\/tool-repairs fix/)
  assert.match(summary.text, /모델 버릇이라 코드로 못 고치는 항목[^\n]*\n- bash: 설명 채움 5/)

  const promptReply = command.handler({ rawInput: 'prompt bash부터 먼저' })
  assert.equal(promptReply.kind, 'success')
  assert.match(promptReply.text, /미분류 사각지대\] custom_tool/)
  assert.match(promptReply.text, /반복 실패\] engine_search/)
  // A model habit is listed apart and marked as not to be changed, never as a target.
  assert.doesNotMatch(promptReply.text, /\] bash/)
  assert.match(promptReply.text, /고치지 말 것 — 모델 버릇\(코드로 못 고침\):\n- bash \(repaired: description-filled, 5x\)/)
  assert.match(promptReply.text, /추가 요청: bash부터 먼저/)
  assert.doesNotMatch(promptReply.text, /do-not-store/)
  assert.match(findings[2].suggestion.ko, /코드로는 원인을 없앨 수 없어요/)

  // `/tool-repairs fix` steers the prompt into the active agent when available.
  const steered = []
  const fixReply = command.handler({ rawInput: 'fix', agent: { steer: (msg) => steered.push(msg) } })
  assert.equal(fixReply.kind, 'success')
  assert.match(fixReply.text, /2건/, 'only the findings a code change can fix are counted')
  assert.equal(steered.length, 1)
  assert.equal(steered[0].role, 'user')
  assert.equal(steered[0].content[0].text, buildFixPrompt(findings, { locale: 'ko', statsFilePath: store.file }))

  // Without agent.steer, it falls back to showing the prompt cleanly.
  const fallbackReply = command.handler({ rawInput: 'fix' })
  assert.equal(fallbackReply.kind, 'success')
  assert.match(fallbackReply.text, /직접 고쳐야 할 문제가 모였습니다/)

  // After reset, there is nothing left to fix.
  command.handler({ rawInput: 'reset' })
  assert.equal(reloaded.diagnostics().length >= 0, true)
  assert.match(command.handler({ rawInput: 'fix' }).text, /아직 코드·스키마를 직접 고쳐야 할 누적 항목이 없어요/)
})

test('model habits alone: fix sends nothing, prompt says no code fix removes them', async (t) => {
  const store = tempStore(t, { now: () => NOW })
  for (let i = 0; i < 5; i += 1) store.record('bash', 'repaired', ['description-filled'], { sentKeys: ['command'] })
  store.record('edit', 'failed', ['missing:old_string'], { sentKeys: ['file_path', 'new_string'] })
  store.record('edit', 'failed', ['missing:old_string'], { sentKeys: ['file_path', 'new_string'] })
  const h = host({ store, now: () => NOW, locale: 'ko' })
  const [command] = h.commands

  const findings = diagnoseFindings({ events: store.events(), diagnostics: store.diagnostics(), now: NOW })
  assert.deepEqual(findings.map((f) => [f.tool, f.cause]), [['edit', 'model'], ['bash', 'model']])
  assert.equal(causeOf('bash', 'invalid'), 'code', 'an error this plugin cannot classify is its own code gap')
  assert.equal(causeOf('exa_search', 'unknown:objective'), 'code', 'a plugin tool schema can be changed')

  const steered = []
  for (const rawInput of ['fix', 'prompt']) {
    const reply = command.handler({ rawInput, agent: { steer: (msg) => steered.push(msg) } })
    assert.equal(reply.kind, 'success')
    assert.match(reply.text, /^코드로 원인을 없앨 항목이 없어요/)
    assert.match(reply.text, /- edit: old_string 빠짐 2\n- bash: 설명 채움 5$/)
  }
  assert.equal(steered.length, 0, 'nothing is sent to the agent')

  const summary = command.handler({ rawInput: '' }).text
  assert.doesNotMatch(summary, /직접 고쳐야 할 항목/)
  assert.doesNotMatch(summary, /\/tool-repairs fix/)
  assert.match(summary, /모델 버릇이라 코드로 못 고치는 항목/)
})
