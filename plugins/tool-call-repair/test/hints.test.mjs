import assert from 'node:assert/strict'
import test from 'node:test'
import { HINT_MARK, PROMPT_TEXT, SECTION_NAME, classify, errorText, hintFor, normalizeConfig, promptText, withHint } from '../core.js'
import { _internals } from '../index.js'
import { SUCCESS, failure, host, postExecute, tempStore } from './helpers.mjs'

// Exact texts DSH 0.2.2 puts in failed results (ToolArgsError / SandboxEscalationError).
const MISSING_DESCRIPTION = 'invalid arguments: missing required property "description"'
const MISSING_OLD_STRING = 'invalid arguments: missing required property "old_string"'
const LONE_JUSTIFICATION = 'invalid escalation: justification is only valid together with sandbox_permissions'
const MISSING_JUSTIFICATION = 'invalid escalation: sandbox_permissions requires a justification'
const NOT_ARRAY = 'invalid arguments: "questions" must be an array'
// The kit's own search tool words it differently.
const UNKNOWN_ARG = 'invalid arguments: "objective" is not a known argument'

const EDIT_SCHEMA = {
  name: 'edit',
  parameters: {
    type: 'object',
    required: ['file_path', 'old_string', 'new_string'],
    properties: { file_path: { type: 'string' }, old_string: { type: 'string' }, new_string: { type: 'string' } }
  }
}

test('adds the prompt rule right after the bash section, literally', () => {
  const h = host()
  assert.equal(h.sections.length, 1)
  const [section] = h.sections
  assert.equal(section.name, SECTION_NAME)
  assert.equal(section.order, 1005)
  assert.equal(section.interpolate, false)
  assert.equal(section.text, PROMPT_TEXT)
  assert.match(section.text, /short required fields of a call first/)
  assert.match(section.text, /`justification`.*`sandbox_permissions`/)
})

test('uses a fixed order when the host has no TOOL_BASH placement', () => {
  assert.equal(host({ sectionOrder: () => undefined }).sections[0].order, 1005)
})

test('learned rules are appended under their own header', () => {
  assert.equal(promptText([]), PROMPT_TEXT)
  const text = promptText(['`edit`: always include `old_string`.'])
  assert.ok(text.startsWith(PROMPT_TEXT))
  assert.match(text, /\n- `edit`: always include `old_string`\.$/)
})

test('a missing description gets a fix and stays a failure', async () => {
  const h = host()
  const result = failure(MISSING_DESCRIPTION)
  const decision = await postExecute(h, { name: 'bash', arguments: { command: 'ls', workdir: '/tmp' } }, result)
  assert.equal(decision.kind, 'accept')
  assert.equal(decision.content.length, 2)
  assert.deepEqual(decision.content[0], result.content[0])
  const hint = decision.content[1].text
  assert.ok(hint.startsWith(HINT_MARK))
  assert.match(hint, /How to fix this bash call: it needs "description", "command"\./)
  assert.match(hint, /You sent "command", "workdir"\./)
  assert.match(hint, /Missing: "description"\./)
  assert.ok(!Object.hasOwn(decision, 'value'), 'a failed result value must never be replaced')
})

test('justification used as a description is pointed at description', async () => {
  const h = host()
  const exec = { name: 'bash', arguments: { command: 'curl -s https://example.com', justification: 'Read-only inspection' } }
  const decision = await postExecute(h, exec, failure(MISSING_DESCRIPTION))
  assert.match(decision.content.at(-1).text, /put that text into "description" and leave "justification" out/)
})

test('any tool: the hint uses the call schema and names what is missing', async () => {
  const h = host()
  const exec = { name: 'edit', schema: EDIT_SCHEMA, arguments: { file_path: '/tmp/a.md', new_string: 'x' } }
  const hint = (await postExecute(h, exec, failure(MISSING_OLD_STRING))).content.at(-1).text
  assert.match(hint, /How to fix this edit call: it needs "file_path", "old_string", "new_string"\./)
  assert.match(hint, /Missing: "old_string"\./)
  assert.doesNotMatch(hint, /same mistake/)
})

test('the same mistake twice in a row gets a firmer hint; a success resets it', async () => {
  const h = host()
  const exec = { name: 'edit', schema: EDIT_SCHEMA, arguments: { file_path: '/tmp/a.md', new_string: 'x' }, agent: { id: 'a1' } }
  await postExecute(h, exec, failure(MISSING_OLD_STRING))
  const second = (await postExecute(h, exec, failure(MISSING_OLD_STRING))).content.at(-1).text
  assert.match(second, /same mistake 2 times in a row/)
  assert.match(second, /get it first \(for example, read the file\)/)
  assert.match((await postExecute(h, exec, failure(MISSING_OLD_STRING))).content.at(-1).text, /3 times in a row/)

  const other = { ...exec, agent: { id: 'a2' } }
  assert.doesNotMatch((await postExecute(h, other, failure(MISSING_OLD_STRING))).content.at(-1).text, /same mistake/, 'counted per agent')

  await postExecute(h, exec, SUCCESS)
  assert.doesNotMatch((await postExecute(h, exec, failure(MISSING_OLD_STRING))).content.at(-1).text, /same mistake/)
})

test('unknown arguments, wrong types and escalation mistakes get their own fix', async () => {
  const h = host()
  const unknown = (await postExecute(h, { name: 'exa_search', arguments: { query: 'x', objective: 'y' } }, failure(UNKNOWN_ARG))).content.at(-1).text
  assert.match(unknown, /Not accepted: "objective"; leave it out\./)

  const notArray = (await postExecute(h, { name: 'ask_user_question', arguments: { questions: '[]' } }, failure(NOT_ARRAY))).content.at(-1).text
  assert.match(notArray, /How to fix this ask_user_question call/)

  const lone = (await postExecute(h, { name: 'bash', arguments: { command: 'ls', description: 'List', justification: 'x' } }, failure(LONE_JUSTIFICATION, 'SANDBOX_ESCALATION_INVALID_ARGUMENT'))).content.at(-1).text
  assert.match(lone, /without "justification"/)

  const missing = (await postExecute(h, { name: 'bash', arguments: { command: 'ls', description: 'List', sandbox_permissions: 'danger-full-access' } }, failure(MISSING_JUSTIFICATION, 'SANDBOX_ESCALATION_INVALID_ARGUMENT'))).content.at(-1).text
  assert.match(missing, /needs "justification"/)
})

test('runtime failures, successes and downstream blocks pass through untouched', async () => {
  const h = host()
  const exec = { name: 'bash', arguments: { command: 'false', description: 'Fail on purpose' } }
  assert.deepEqual(await postExecute(h, exec, failure('exit code: 1', 'EXIT')), { kind: 'accept' })
  assert.deepEqual(await postExecute(h, { name: 'edit', arguments: {} }, failure('old_string was not found in "/tmp/a"', 'EDIT')), { kind: 'accept' })
  assert.deepEqual(await postExecute(h, exec, SUCCESS), { kind: 'accept' })
  const block = { kind: 'block', feedback: [{ type: 'text', text: 'blocked' }] }
  assert.equal(await postExecute(h, exec, failure(MISSING_DESCRIPTION), () => Promise.resolve(block)), block)
})

test('failures are recorded by tool and field only', async (t) => {
  const store = tempStore(t)
  const h = host({ store })
  await postExecute(h, { name: 'write', arguments: { content: 'secret body' } }, failure('invalid arguments: missing required property "file_path"'))
  await postExecute(h, { name: 'bash', arguments: { command: 'false', description: 'x' } }, failure('exit code: 1', 'EXIT'))
  const events = store.events()
  assert.deepEqual(events.map(({ tool, kind, what }) => [tool, kind, what]), [['write', 'failed', 'missing:file_path']])
  assert.doesNotMatch(JSON.stringify(events), /secret body/)
})

test('hints can be off while failures are still recorded', async (t) => {
  const store = tempStore(t)
  const h = host({ store, config: { errorHints: false } })
  const decision = await postExecute(h, { name: 'bash', arguments: { command: 'ls' } }, failure(MISSING_DESCRIPTION))
  assert.deepEqual(decision, { kind: 'accept' })
  assert.equal(store.events().length, 1)
  assert.equal(host({ config: { errorHints: false, learn: false } }).listeners['tools/post-execute'], undefined)
})

test('keeps content a later listener already replaced, and adds the hint once', async () => {
  const h = host()
  const exec = { name: 'run_code', arguments: { code: '1' } }
  const replaced = [{ type: 'text', text: 'Error: replaced by another plugin' }]
  const decision = await postExecute(h, exec, failure(MISSING_DESCRIPTION), () => Promise.resolve({ kind: 'accept', content: replaced }))
  assert.equal(decision.content[0], replaced[0])
  assert.match(decision.content[1].text, /run_code call/)
  const again = await _internals.addHint(exec, failure(MISSING_DESCRIPTION), () => Promise.resolve(decision))
  assert.equal(again, decision)
})

test('settings can turn each part off', () => {
  assert.equal(host({ config: { enabled: false } }).sections.length, 0)
  assert.equal(host({ config: { enabled: false } }).commands.length, 0)
  assert.equal(host({ config: { promptGuide: false } }).sections.length, 0)
  assert.deepEqual(normalizeConfig({ enabled: 'no', learnThreshold: 0, learnWindowDays: 9999, extra: 1 }), {
    enabled: true, repairArgs: true, promptGuide: true, errorHints: true, learn: true, learnThreshold: 1, learnWindowDays: 365, learnMaxRules: 5
  })
  assert.equal(normalizeConfig(null).learnThreshold, 2)
})

test('helpers tolerate malformed input', () => {
  assert.equal(errorText(undefined), '')
  assert.equal(errorText(SUCCESS), '')
  assert.equal(errorText({ isError: true, content: [{ type: 'text', text: MISSING_DESCRIPTION }] }), MISSING_DESCRIPTION)
  assert.equal(classify({ name: 'bash' }, failure('boom', 'X')), undefined)
  assert.deepEqual(classify({}, failure('invalid arguments: something odd')), ['invalid'])
  assert.match(hintFor({ arguments: 'not json' }, failure(MISSING_DESCRIPTION)), /How to fix this call: You sent no arguments\. Missing: "description"/)
  assert.deepEqual(withHint(undefined, 'h'), [{ type: 'text', text: 'h' }])
})

test('engine_search without query resolves live schema, classifies missing:query, and warns across intermittent successes', async (t) => {
  const store = tempStore(t)
  const searchSchema = {
    name: 'engine_search',
    parameters: {
      type: 'object',
      required: ['query'],
      properties: { query: { type: 'string' }, engine: { type: 'string' }, count: { type: 'string' } }
    }
  }
  const h = host({ store, tools: { engine_search: searchSchema } })
  const agent = { id: 'taeyeon' }
  const missingQuery = failure('invalid arguments: "query" must be a non-empty string')

  // NativeToolExecutor omits exec.schema; the hint still finds required "query" via ctx.tools.
  const first = (await postExecute(h, { name: 'engine_search', arguments: { count: 'max' }, agent }, missingQuery)).content.at(-1).text
  assert.match(first, /How to fix this engine_search call: it needs "query"\. You sent "count"\. Missing: "query"\./)

  // An intermittent success resets consecutive count, but session-wide awareness remains.
  await postExecute(h, { name: 'engine_search', arguments: { query: '태연 컴백', engine: 'kakao', count: 'max' }, agent }, SUCCESS)
  const afterSuccess = (await postExecute(h, { name: 'engine_search', arguments: { count: 'max' }, agent }, missingQuery)).content.at(-1).text
  assert.doesNotMatch(afterSuccess, /same mistake/)
  assert.match(afterSuccess, /repeated this engine_search argument error 2 times in this session/)

  // Blank query is classified as empty:query rather than missing:query.
  const blank = (await postExecute(h, { name: 'engine_search', arguments: { query: '   ', count: 'max' }, agent }, missingQuery)).content.at(-1).text
  assert.match(blank, /Empty: "query" \(must be non-empty\)\./)

  assert.deepEqual(store.events().map((e) => [e.tool, e.what]), [
    ['engine_search', 'missing:query'],
    ['engine_search', 'missing:query'],
    ['engine_search', 'empty:query']
  ])
})

test('enum, type and constraint errors are classified and explained with exact choices', async (t) => {
  const store = tempStore(t)
  const h = host({ store })
  const badPerm = failure('invalid arguments: "sandbox_permissions" must be one of ["workspace-write","danger-full-access"]')
  const permHint = (await postExecute(h, {
    name: 'bash',
    arguments: { description: 'Run', command: 'ls', sandbox_permissions: 'use_default' }
  }, badPerm)).content.at(-1).text
  assert.match(permHint, /Invalid option for "sandbox_permissions": must be one of "workspace-write", "danger-full-access" \(or leave it out for default permissions\)\./)

  const badType = (await postExecute(h, { name: 'ask_user_question', arguments: { questions: '[]' } }, failure(NOT_ARRAY))).content.at(-1).text
  assert.match(badType, /Wrong type for "questions": expected array \(not a JSON string\)\./)

  const badTimeout = (await postExecute(h, { name: 'bash', arguments: { description: 'Run', command: 'ls', timeoutMs: 0 } }, failure('invalid arguments: invalid timeoutMs: expected a positive number, got 0'))).content.at(-1).text
  assert.match(badTimeout, /Invalid "timeoutMs": expected a positive number, got 0\./)

  assert.deepEqual(store.events().map((e) => [e.tool, e.what]), [
    ['bash', 'enum:sandbox_permissions'],
    ['ask_user_question', 'type:questions'],
    ['bash', 'invalid:timeoutMs']
  ])
})

test('bash: copied [auto] description without command and blank justification get targeted hints', async (t) => {
  const store = tempStore(t)
  const h = host({ store })

  const missingCommand = (await postExecute(h, {
    name: 'bash',
    arguments: { description: '[auto] grep -a detail.nextRun app.asar', workdir: '/tmp' }
  }, failure('invalid arguments: missing required property "command"'))).content.at(-1).text
  assert.match(missingCommand, /Missing: "command"\./)
  assert.match(missingCommand, /Do not put the command inside "description" with "\[auto\]"/)

  const emptyJust = (await postExecute(h, {
    name: 'bash',
    arguments: { description: 'Run', command: 'ls', sandbox_permissions: 'danger-full-access', justification: '   ' }
  }, failure('invalid justification: expected a non-empty sentence', 'SANDBOX_ESCALATION_INVALID_ARGUMENT'))).content.at(-1).text
  assert.match(emptyJust, /"justification" cannot be blank/)

  assert.deepEqual(store.events().map((e) => [e.tool, e.what]), [
    ['bash', 'missing:command'],
    ['bash', 'justification-empty']
  ])
})

test('write and edit fallback schemas give field-order hints even without exec.schema', async (t) => {
  const store = tempStore(t)
  const h = host({ store })

  const writeHint = (await postExecute(h, {
    name: 'write',
    arguments: { content: 'body', sandbox_permissions: 'danger-full-access' }
  }, failure('invalid arguments: missing required property "file_path"'))).content.at(-1).text
  assert.match(writeHint, /it needs "file_path", "content"\./)
  assert.match(writeHint, /Put "file_path" FIRST, before "content"\./)

  const editHint = (await postExecute(h, {
    name: 'edit',
    arguments: { file_path: '/tmp/a.md', new_string: 'updated' }
  }, failure('invalid arguments: missing required property "old_string"'))).content.at(-1).text
  assert.match(editHint, /it needs "file_path", "old_string", "new_string"\./)
  assert.match(editHint, /Put "file_path" and "old_string" BEFORE "new_string"\./)
})

test('not-wider sandbox escalation explains current mode and omits escalation fields', async (t) => {
  const store = tempStore(t)
  const h = host({ store })

  const fullAccessHint = (await postExecute(h, {
    name: 'bash',
    arguments: { description: 'Check API', command: 'curl https://example.com', sandbox_permissions: 'workspace-write', justification: 'Need network' }
  }, failure('sandbox escalation to "workspace-write" is not strictly wider than this call\'s current "danger-full-access" mode', 'SANDBOX_ESCALATION_INVALID_ARGUMENT'))).content.at(-1).text
  assert.match(fullAccessHint, /already running in "danger-full-access"/)
  assert.match(fullAccessHint, /WITHOUT "sandbox_permissions" and WITHOUT "justification"/)

  const narrowerHint = (await postExecute(h, {
    name: 'bash',
    arguments: { description: 'Read', command: 'ls', sandbox_permissions: 'read-only', justification: 'Check' }
  }, failure('sandbox escalation to "read-only" is not strictly wider than this call\'s current "workspace-write" mode', 'SANDBOX_ESCALATION_INVALID_ARGUMENT'))).content.at(-1).text
  assert.match(narrowerHint, /"read-only" is not wider than the current "workspace-write" sandbox/)

  assert.deepEqual(store.events().map((e) => [e.tool, e.what]), [
    ['bash', 'escalation-not-wider'],
    ['bash', 'escalation-not-wider']
  ])
})
