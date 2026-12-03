import assert from 'node:assert/strict'
import test from 'node:test'
import { AUTO_PREFIX, repairBlock, repairCall, schemaFor, summarize } from '../repair.js'
import { collect, host, tempStore } from './helpers.mjs'

const COMMAND = "KEY=$(awk -F': ' '/KAKAO_REST_API_KEY:/ {print $2; exit}' /Users/me/.dsh/.credentials.yaml | tr -d '[:space:]'); curl -s -o /tmp/kb.json -w 'HTTP %{http_code}\\n' -H \"Authorization: KakaoAK $KEY\" 'https://dapi.kakao.com/v3/search/book?query=x&size=1'"

const BASH = schemaFor('bash')
const EDIT = {
  type: 'object',
  required: ['file_path', 'old_string', 'new_string'],
  properties: {
    file_path: { type: 'string' },
    old_string: { type: 'string' },
    new_string: { type: 'string' },
    replace_all: { type: 'boolean' },
    sandbox_permissions: { type: 'string' },
    justification: { type: 'string' }
  }
}
const ASK = {
  type: 'object',
  required: ['questions'],
  properties: { questions: { type: 'array', items: { type: 'object' } } }
}
const CLOSED = {
  type: 'object',
  required: ['query'],
  additionalProperties: false,
  properties: { query: { type: 'string' }, max_results: { type: 'number' } }
}

test('bash: a missing description is filled from the command and put first', () => {
  const repaired = repairCall('bash', JSON.stringify({ command: COMMAND, timeoutMs: 20000 }), BASH)
  assert.deepEqual(repaired.changes, ['description-filled'])
  const args = JSON.parse(repaired.arguments)
  assert.deepEqual(Object.keys(args), ['description', 'command', 'timeoutMs'])
  assert.ok(args.description.startsWith(AUTO_PREFIX))
  assert.ok(args.description.length <= AUTO_PREFIX.length + 60)
  assert.equal(args.command, COMMAND, 'the command itself is never changed')
})

test('bash: a justification used as a description becomes the description', () => {
  const raw = JSON.stringify({ command: 'curl -s https://status.example.com', workdir: '/tmp', justification: 'Read-only inspection of the public status API' })
  const repaired = repairCall('bash', raw, BASH)
  assert.deepEqual(repaired.changes, ['description-from-justification', 'justification-dropped'])
  assert.deepEqual(JSON.parse(repaired.arguments), {
    description: 'Read-only inspection of the public status API',
    command: 'curl -s https://status.example.com',
    workdir: '/tmp'
  })
})

test('a lone justification next to a real description is dropped, order kept', () => {
  const repaired = repairCall('bash', JSON.stringify({ command: 'grep -r x .', description: 'Search for x', justification: 'Read-only search' }), BASH)
  assert.deepEqual(repaired.changes, ['justification-dropped'])
  assert.equal(repaired.arguments, JSON.stringify({ command: 'grep -r x .', description: 'Search for x' }))
})

test('edit: a lone justification is dropped, a missing old_string is never made up', () => {
  const raw = JSON.stringify({ file_path: '/tmp/a.md', new_string: 'new', sandbox_permissions: undefined, justification: 'Apply the rule' })
  const repaired = repairCall('edit', raw, EDIT)
  assert.deepEqual(repaired.changes, ['justification-dropped'])
  const args = JSON.parse(repaired.arguments)
  assert.equal(args.old_string, undefined)
  assert.deepEqual(Object.keys(args), ['file_path', 'new_string'])
  assert.equal(repairCall('edit', JSON.stringify({ file_path: '/tmp/a.md', new_string: 'x' }), EDIT), undefined)
})

test('write: a missing file_path is left for the host to report', () => {
  const write = { type: 'object', required: ['file_path', 'content'], properties: { file_path: { type: 'string' }, content: { type: 'string' } } }
  assert.equal(repairCall('write', JSON.stringify({ content: '<plist/>' }), write), undefined)
})

test('an array sent as a JSON string is parsed', () => {
  const questions = [{ id: 'next', header: '다음', question: '진행할까요?' }]
  const repaired = repairCall('ask_user_question', JSON.stringify({ questions: JSON.stringify(questions) }), ASK)
  assert.deepEqual(repaired.changes, ['parsed:questions'])
  assert.deepEqual(JSON.parse(repaired.arguments).questions, questions)
  assert.equal(repairCall('ask_user_question', JSON.stringify({ questions: 'not json' }), ASK), undefined)
  assert.equal(repairCall('ask_user_question', JSON.stringify({ questions: '{"a":1}' }), ASK), undefined, 'an object is not an array')
})

test('fields a closed schema rejects are dropped only when the call becomes complete', () => {
  const repaired = repairCall('search', JSON.stringify({ query: 'x', objective: 'find x' }), CLOSED)
  assert.deepEqual(repaired.changes, ['dropped:objective'])
  assert.deepEqual(JSON.parse(repaired.arguments), { query: 'x' })
  assert.equal(repairCall('search', JSON.stringify({ q: 'x' }), CLOSED), undefined, 'a misnamed required field is not dropped')
  const open = { ...CLOSED, additionalProperties: undefined }
  assert.equal(repairCall('search', JSON.stringify({ query: 'x', objective: 'y' }), open), undefined)
})

test('a real escalation request and correct calls are left exactly as written', () => {
  const escalation = JSON.stringify({ command: 'rm -rf build', description: 'Remove build output', sandbox_permissions: 'workspace-write', justification: 'Needs to delete the build folder' })
  assert.equal(repairCall('bash', escalation, BASH), undefined)
  assert.equal(repairCall('bash', JSON.stringify({ command: 'ls', description: 'List files' }), BASH), undefined)
})

test('unreadable arguments and unknown tools are left alone', () => {
  assert.equal(repairCall('bash', '{"command": "ls"', BASH), undefined)
  assert.equal(repairCall('bash', '"ls"', BASH), undefined)
  assert.equal(repairCall('bash', JSON.stringify({ command: '   ' }), BASH), undefined, 'nothing to summarize: let the host report it')
  assert.equal(schemaFor('toString'), undefined)
  assert.equal(schemaFor('read'), undefined)
  assert.equal(repairCall('read', '{}', undefined), undefined)
})

test('the schema from the request wins over the fallback', () => {
  const custom = { type: 'object', required: ['description', 'command'], properties: { description: { type: 'string' }, command: { type: 'string' } } }
  assert.equal(schemaFor('bash', [{ name: 'bash', parameters: custom }]), custom)
  assert.equal(schemaFor('bash', [{ name: 'bash' }]), BASH, 'a deferred tool without parameters uses the fallback')
  const runCode = repairCall('run_code', JSON.stringify({ code: '\n\nconst x = 1\nreturn x' }), schemaFor('run_code'))
  assert.equal(JSON.parse(runCode.arguments).description, `${AUTO_PREFIX}const x = 1`)
})

test('summaries use the first non-empty line and stay short', () => {
  assert.equal(summarize('\n  echo   hi  \nsecond'), 'echo hi')
  assert.equal(summarize('x'.repeat(100)).length, 60)
  assert.ok(summarize('x'.repeat(100)).endsWith('…'))
  assert.equal(summarize(undefined), '')
})

test('repairBlock only touches tool-call blocks', () => {
  assert.equal(repairBlock({ type: 'text', text: 'hi' }), undefined)
  assert.equal(repairBlock(null), undefined)
  const { block, changes } = repairBlock({ type: 'tool-call', id: 'c1', name: 'bash', arguments: '{"command":"ls"}' })
  assert.equal(block.id, 'c1')
  assert.deepEqual(changes, ['description-filled'])
  assert.equal(JSON.parse(block.arguments).description, `${AUTO_PREFIX}ls`)
})

function modelStream(block) {
  return async function* () {
    yield { type: 'block-start', index: 0, blockType: 'tool-call' }
    yield { type: 'tool-call-delta', index: 0, id: block.id, name: block.name, argumentsDelta: block.arguments }
    yield { type: 'block-end', index: 0, block }
    yield { type: 'finish', reason: { kind: 'tool-use' } }
  }
}

test('the stream hook replaces only the finished block, uses the request schema, and records the repair', async (t) => {
  const store = tempStore(t)
  const h = host({ store })
  assert.deepEqual(h.listenOptions['llm/stream'], { global: true })
  const block = { type: 'tool-call', id: 'call_1', name: 'ask_user_question', arguments: JSON.stringify({ questions: '[{"id":"a"}]' }) }
  const chunks = await collect(h.listeners['llm/stream'][0]({ tools: [{ name: 'ask_user_question', parameters: ASK }] }, modelStream(block)))
  assert.equal(chunks.length, 4)
  assert.equal(chunks[1].argumentsDelta, block.arguments, 'deltas stay as the model wrote them')
  assert.deepEqual(JSON.parse(chunks[2].block.arguments), { questions: [{ id: 'a' }] })
  assert.deepEqual(store.events().map(({ tool, kind, what }) => [tool, kind, what]), [['ask_user_question', 'repaired', 'parsed:questions']])
})

test('a correct call streams through as the very same chunk objects', async () => {
  const h = host()
  const block = { type: 'tool-call', id: 'call_2', name: 'bash', arguments: JSON.stringify({ command: 'ls', description: 'List files' }) }
  const expected = await collect(modelStream(block)())
  const chunks = await collect(h.listeners['llm/stream'][0]({}, async function* () { yield* expected }))
  chunks.forEach((chunk, i) => assert.equal(chunk, expected[i]))
})

test('repair can be turned off on its own', () => {
  assert.equal(host({ config: { repairArgs: false } }).listeners['llm/stream'], undefined)
  assert.equal(host({ config: { enabled: false } }).listeners['llm/stream'], undefined)
  assert.equal(host({ config: { promptGuide: false, errorHints: false } }).listeners['llm/stream'].length, 1)
})

test('bash: Codex-style default sandbox_permissions and stringified scalars are repaired safely', () => {
  const withDefault = repairCall('bash', JSON.stringify({
    description: 'Check Kakao API',
    command: 'curl -s https://dapi.kakao.com',
    sandbox_permissions: 'use_default'
  }), BASH)
  assert.deepEqual(withDefault.changes, ['sandbox-default-dropped'])
  assert.deepEqual(JSON.parse(withDefault.arguments), {
    description: 'Check Kakao API',
    command: 'curl -s https://dapi.kakao.com'
  })

  // Never drop when a real justification is attached, and never guess wider permissions for require_escalated.
  assert.equal(repairCall('bash', JSON.stringify({
    description: 'Check',
    command: 'ls',
    sandbox_permissions: 'use_default',
    justification: 'Need access'
  }), BASH), undefined)
  assert.equal(repairCall('bash', JSON.stringify({
    description: 'Check',
    command: 'ls',
    sandbox_permissions: 'require_escalated',
    justification: 'Need access'
  }), BASH), undefined)

  // Stringified number/boolean values are parsed when the schema declares them.
  const scalars = repairCall('bash', JSON.stringify({
    description: 'Wait',
    command: 'sleep 1',
    timeoutMs: '20000',
    run_in_background: 'true'
  }), BASH)
  assert.deepEqual(scalars.changes, ['parsed:timeoutMs', 'parsed:run_in_background'])
  assert.deepEqual(JSON.parse(scalars.arguments), {
    description: 'Wait',
    command: 'sleep 1',
    timeoutMs: 20000,
    run_in_background: true
  })
})
