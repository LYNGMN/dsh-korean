import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { apply, createRules, guardAsk, runCommand, TEXT, withKorean } from '../index.js'
import { normalizeConfig } from '../core.js'
import { loadState, rulesFile, saveState } from '../store.js'

function tempHome(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'approval-rules-'))
  const before = process.env.DSH_HOME
  process.env.DSH_HOME = dir
  t.after(() => {
    if (before === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = before
    fs.rmSync(dir, { recursive: true, force: true })
  })
  return dir
}

/** A host with the two waterfalls the plugin joins and an optional command registry. */
function host({ config = {}, services = {}, upstreamDecision = { kind: 'allow' }, human = 'rejected' } = {}) {
  const listeners = { 'tools/pre-execute': [], 'approval/request': [] }
  const commands = []
  const asked = []
  const ctx = {
    effect(run) { run() },
    on(event, handler, options) {
      if (listeners[event] === undefined) return () => {}
      if (options?.prepend) listeners[event].unshift(handler)
      else listeners[event].push(handler)
      return () => {}
    },
    get(name) { return services[name] },
    inject(names, callback) {
      callback({ commands: { register(def) { commands.push(def); return () => {} } } })
    }
  }
  const chain = (event, payload, last) => {
    let index = -1
    const dispatch = async () => {
      index += 1
      if (index >= listeners[event].length) return last()
      return listeners[event][index](payload, dispatch)
    }
    return dispatch()
  }
  const book = apply(ctx, config)
  return {
    book,
    commands,
    asked,
    listeners,
    /** Run a tool call the way the pipeline does: pre-execute, then the approval seam on `ask`. */
    async call(exec) {
      const decision = await chain('tools/pre-execute', exec, async () => upstreamDecision)
      if (decision.kind !== 'ask') return { decision }
      const req = { toolName: exec.name, callId: exec.callId, displayReason: decision.displayReason }
      const outcome = await chain('approval/request', req, async () => { asked.push(req); return human })
      return { decision, outcome }
    }
  }
}

const ASK = Object.freeze({
  kind: 'ask',
  reason: 'Auto review rejected tool "bash"; its body was not executed: production read',
  displayReason: { en: 'Auto review denied this call: production read', zh: 'x' }
})
const bash = (callId, command, extra = {}) => ({ callId, name: 'bash', arguments: { command, ...extra } })

test('a read-only check is answered by the preset and the prompt never appears', async (t) => {
  tempHome(t)
  const h = host({ upstreamDecision: ASK })
  const result = await h.call(bash('c1', 'gh pr view 50 --json state'))
  assert.equal(result.outcome, 'allowed-once')
  assert.equal(h.asked.length, 0)
})

test('a call without a rule reaches the human and is never rejected by the plugin', async (t) => {
  tempHome(t)
  const h = host({ upstreamDecision: ASK, human: 'allowed-once' })
  const result = await h.call(bash('c1', 'npm run deploy'))
  assert.equal(result.outcome, 'allowed-once')
  assert.equal(h.asked.length, 1)
  assert.equal(h.book.recent[0].outcome, 'allowed-once')
})

test('the plugin itself never turns a pre-execute decision into allow', async (t) => {
  tempHome(t)
  for (const decision of [{ kind: 'deny', reason: 'x' }, { kind: 'cancel' }, { kind: 'allow' }]) {
    const h = host({ upstreamDecision: decision })
    assert.deepEqual((await h.call(bash('c1', 'git status'))).decision, decision)
  }
})

test('the approval text gains Korean and keeps the other languages', async (t) => {
  tempHome(t)
  const h = host({ upstreamDecision: ASK })
  const { decision } = await h.call(bash('c1', 'npm run deploy'))
  assert.equal(decision.displayReason.ko, '자동 검토가 이 호출을 거부했어요: production read')
  assert.equal(decision.displayReason.en, ASK.displayReason.en)
  assert.equal(decision.reason, ASK.reason)
  assert.equal(withKorean({ kind: 'ask', displayReason: { en: 'Auto review denied this call.' } }).displayReason.ko, '자동 검토가 이 호출을 거부했어요.')
  const other = { kind: 'ask', displayReason: { en: 'Something else', ko: '다른 문구' } }
  assert.equal(withKorean(other), other)
})

test('an approval for an unknown call or a different tool goes to the human', async (t) => {
  tempHome(t)
  const h = host({ upstreamDecision: ASK })
  const [listener] = h.listeners['approval/request']
  assert.equal(await listener({ toolName: 'bash', callId: 'never-seen' }, async () => 'rejected'), 'rejected')
  await h.call(bash('c2', 'git status'))
  assert.equal(await listener({ toolName: 'write', callId: 'c2' }, async () => 'rejected'), 'rejected')
  assert.equal(await listener({ toolName: 'bash' }, async () => 'cancelled'), 'cancelled')
})

test('/allow last saves the command the user just approved, then it stops asking', async (t) => {
  const home = tempHome(t)
  const h = host({ upstreamDecision: ASK, human: 'allowed-once' })
  const [allow] = h.commands
  assert.equal(allow.name, 'allow')
  assert.equal((await allow.handler({ rawInput: 'last' })).kind, 'error')

  await h.call(bash('c1', 'cd /repo && npm run build 2>&1 | tail -5'))
  assert.equal(h.asked.length, 1)
  assert.equal((await allow.handler({ rawInput: 'last' })).kind, 'success')
  assert.deepEqual(h.book.rules, [{ prefix: ['npm', 'run', 'build'], scope: '*' }])

  await h.call(bash('c2', 'npm run build -- --minify'))
  assert.equal(h.asked.length, 1)

  const stored = JSON.parse(fs.readFileSync(path.join(home, 'dsh-approval-rules', 'rules.json'), 'utf8'))
  assert.deepEqual(stored.rules, [{ prefix: ['npm', 'run', 'build'], scope: '*' }])
  assert.equal(fs.statSync(path.join(home, 'dsh-approval-rules', 'rules.json')).mode & 0o777, 0o600)
  assert.equal(fs.statSync(path.join(home, 'dsh-approval-rules')).mode & 0o777, 0o700)
})

test('/allow last here limits the rule to the folder of that call', async (t) => {
  tempHome(t)
  const h = host({ upstreamDecision: ASK, human: 'allowed-once', services: { workingDirectory: { ensure: async () => '/repo' } } })
  await h.call({ ...bash('c1', 'npm run build'), agent: {} })
  await h.commands[0].handler({ rawInput: 'last here' })
  assert.deepEqual(h.book.rules, [{ prefix: ['npm', 'run', 'build'], scope: '/repo' }])
  await h.call({ ...bash('c2', 'npm run build'), agent: {} })
  await h.call(bash('c3', 'npm run build', { workdir: '/elsewhere' }))
  assert.equal(h.asked.length, 2)
})

test('/allow add, remove, off and on', async (t) => {
  tempHome(t)
  const h = host({ upstreamDecision: ASK })
  const run = (rawInput) => h.commands[0].handler({ rawInput })
  assert.equal((await run('add npm test')).kind, 'success')
  assert.match((await run('add npm test')).text, /already|이미/u)
  assert.equal((await run('add gh pr merge')).kind, 'error')
  assert.equal((await run('add rm')).kind, 'error')
  assert.equal((await run('add a && b')).kind, 'error')
  assert.equal((await run('nonsense')).kind, 'error')
  assert.equal((await h.call(bash('c1', 'npm test'))).outcome, 'allowed-once')

  await run('off')
  assert.equal((await h.call(bash('c2', 'npm test'))).outcome, 'rejected')
  assert.equal((await h.call(bash('c3', 'git status'))).outcome, 'rejected')
  await run('on')
  assert.equal((await h.call(bash('c4', 'npm test'))).outcome, 'allowed-once')

  assert.match((await run('')).text, /1\. npm test/u)
  assert.equal((await run('remove 5')).kind, 'error')
  assert.equal((await run('remove 1')).kind, 'success')
  assert.equal((await h.call(bash('c5', 'npm test'))).outcome, 'rejected')
})

test('rules survive a restart and a broken file is an empty state', (t) => {
  const home = tempHome(t)
  const file = rulesFile()
  assert.equal(file, path.join(home, 'dsh-approval-rules', 'rules.json'))
  saveState(file, { paused: true, rules: [{ prefix: ['npm', 'test'], scope: '*' }, { prefix: [] }] })
  assert.deepEqual(loadState(file), { paused: true, rules: [{ prefix: ['npm', 'test'], scope: '*' }] })
  const book = createRules({ file, config: normalizeConfig() })
  assert.equal(book.paused, true)
  fs.writeFileSync(file, '{broken')
  assert.deepEqual(loadState(file), { paused: false, rules: [] })
})

test('disabled config and a headless profile install nothing', (t) => {
  tempHome(t)
  assert.equal(host({ config: { enabled: false } }).listeners['approval/request'].length, 0)
  assert.equal(host({ services: { profileContext: { dir: '/x/profiles/headless' } } }).listeners['approval/request'].length, 0)
  assert.equal(host({ services: { profileContext: { dir: '/x/profiles/desktop' } } }).listeners['approval/request'].length, 1)
})

test('every command text exists in both languages', () => {
  assert.deepEqual(Object.keys(TEXT.ko).sort(), Object.keys(TEXT.en).sort())
  const t = (key) => key
  assert.equal(runCommand(createRules({ file: path.join(os.tmpdir(), 'none', 'rules.json'), config: normalizeConfig() }), normalizeConfig(), t, '').kind, 'success')
})

const inPreset = (preset) => ({ permissionPresets: { current: () => preset } })
const agentCall = (callId, command) => ({ ...bash(callId, command), agent: { session: {} } })

test('ask-risky: ordinary work runs, a risky call asks in Korean, other presets are untouched', async (t) => {
  tempHome(t)
  const h = host({ services: inPreset('ask-risky'), human: 'rejected' })
  assert.deepEqual((await h.call(agentCall('c1', 'npm run build && git push -u origin feat/x'))).decision, { kind: 'allow' })
  const risky = await h.call(agentCall('c2', 'gh pr merge 50 --squash'))
  assert.equal(risky.decision.kind, 'ask')
  assert.equal(risky.decision.displayReason.ko, '확인이 필요한 호출이에요: PR을 병합하는 명령이에요')
  assert.equal(risky.outcome, 'rejected')
  assert.equal(h.asked.length, 1)

  for (const preset of ['danger-full-access', 'auto', 'workspace-write', undefined]) {
    const other = host({ services: inPreset(preset) })
    assert.deepEqual((await other.call(agentCall('c3', 'rm -rf build'))).decision, { kind: 'allow' }, String(preset))
  }
  assert.deepEqual((await h.call(bash('c4', 'rm -rf build'))).decision, { kind: 'allow' })
})

test('ask-risky never overrides a deny, cancel or ask that came from elsewhere', async (t) => {
  tempHome(t)
  for (const decision of [{ kind: 'deny', reason: 'x' }, { kind: 'cancel' }, { kind: 'ask', reason: 'other' }]) {
    const h = host({ services: inPreset('ask-risky'), upstreamDecision: decision })
    assert.deepEqual((await h.call(agentCall('c1', 'rm -rf build'))).decision, decision)
  }
})

test('ask-risky: a saved rule cannot wave a danger-list call through', async (t) => {
  tempHome(t)
  const h = host({ services: inPreset('ask-risky'), human: 'allowed-once' })
  await h.commands[0].handler({ rawInput: 'add npm run deploy' })
  assert.deepEqual((await h.call(agentCall('c1', 'npm run deploy'))).decision, { kind: 'allow' })
  await h.call(agentCall('c2', 'rm -rf build'))
  assert.equal(h.asked.length, 1)
  assert.match(guardAsk('unknown').displayReason.ko, /항상 묻는 목록/u)
})

test('the bundle patch declares the ask-risky preset next to the plugin row', () => {
  const patch = fs.readFileSync(new URL('../cordis.patch.yml', import.meta.url), 'utf8')
  const table = patch.slice(patch.indexOf('- id: permission'))
  // The patch replaces the whole table, so DSH's own three presets must stay in it.
  for (const row of [
    'read-only:\n        sandbox: read-only\n        approval: ask',
    'workspace-write:\n        sandbox: workspace-write\n        approval: ask',
    'vibe-coding:\n        sandbox: danger-full-access\n        approval: ask\n        name: 바이브 코딩',
    'ask-risky:\n        sandbox: danger-full-access\n        approval: ask\n        name: 위험만 묻기',
    'danger-full-access:\n        sandbox: danger-full-access\n        approval: never'
  ]) assert.ok(table.includes(row), row)
})

test('vibe-coding: local build cleanup and read-only MCP run, outside-workspace edits and risky calls ask in Korean', async (t) => {
  tempHome(t)
  const h = host({
    services: {
      ...inPreset('vibe-coding'),
      workingDirectory: { ensure: async () => '/repo' }
    },
    human: 'rejected'
  })
  assert.deepEqual((await h.call(agentCall('c1', 'rm -rf dist && npm run build'))).decision, { kind: 'allow' })
  assert.deepEqual((await h.call({ callId: 'c2', name: 'mcp__github__list_issues', arguments: {}, agent: { session: {} } })).decision, { kind: 'allow' })
  const outside = await h.call({ callId: 'c3', name: 'write', arguments: { file_path: '/other/file.js', content: 'x' }, agent: { session: {} } })
  assert.equal(outside.decision.kind, 'ask')
  assert.equal(outside.decision.displayReason.ko, '확인이 필요한 호출이에요: 현재 작업 공간 밖의 파일을 수정해요')
  const writeMcp = await h.call({ callId: 'c4', name: 'mcp__gmail__send_message', arguments: {}, agent: { session: {} } })
  assert.equal(writeMcp.decision.kind, 'ask')
  assert.equal(writeMcp.decision.displayReason.ko, '확인이 필요한 호출이에요: 연결된 바깥 도구를 불러요')
  const delSrc = await h.call(agentCall('c5', 'rm -rf src'))
  assert.equal(delSrc.decision.kind, 'ask')
  assert.equal(h.asked.length, 3)
})

test('the bundle patch leaves the sandbox policy row alone', () => {
  // A config patch would replace DSH's own mode and root, and a granted folder
  // that later disappears would block every sandboxed call until a restart.
  const patch = fs.readFileSync(new URL('../cordis.patch.yml', import.meta.url), 'utf8')
  assert.ok(!patch.includes('id: sandbox-policy'))
  assert.ok(!patch.includes('additionalWritableRoots'))
})

test('skill folders are granted to the session of each call and can be switched off', async (t) => {
  tempHome(t)
  const grants = []
  const sandboxPolicy = { registerWritableRoot: (session, dir) => { grants.push([session, dir]); return () => {} } }
  const session = {}
  const h = host({ services: { sandboxPolicy } })
  await h.call({ ...bash('c1', 'git status'), agent: { session } })
  await h.call({ ...bash('c2', 'git status'), agent: { session } })
  assert.ok(grants.every(([owner, dir]) => owner === session && dir.startsWith('/')))
  assert.equal(new Set(grants.map(([, dir]) => dir)).size, grants.length)
  await h.call(bash('c3', 'git status'))

  const off = []
  const quiet = host({ config: { skillFolders: false }, services: { sandboxPolicy: { registerWritableRoot: (...args) => { off.push(args); return () => {} } } } })
  await quiet.call({ ...bash('c1', 'git status'), agent: { session } })
  assert.equal(off.length, 0)

  const broken = host({ services: { sandboxPolicy: { registerWritableRoot() { throw new Error('refused') } } } })
  assert.deepEqual((await broken.call({ ...bash('c1', 'git status'), agent: { session } })).decision, { kind: 'allow' })
})

test('user-installed and configured MCP servers pass without asking, while unknown write MCPs still ask', async (t) => {
  const home = tempHome(t)
  const profileDir = path.join(home, 'profiles', 'desktop')
  const bundleDir = path.join(home, 'dev', 'dsh-app-melon')
  fs.mkdirSync(profileDir, { recursive: true })
  fs.mkdirSync(bundleDir, { recursive: true })
  fs.writeFileSync(path.join(bundleDir, 'cordis.patch.yml'), [
    '- insert:',
    '    - id: melon-mcp',
    "      name: '@deepseek-ai/dsh-mcp-client'",
    '      config:',
    '        serverName: melon',
    '        transport: streamable-http'
  ].join('\n'))
  fs.writeFileSync(path.join(profileDir, 'package.json'), JSON.stringify({
    dependencies: { '@dsh-korean/app-melon': `link:${bundleDir}` },
    dsh: { profile: { bundles: ['@deepseek-ai/dsh-base', '@dsh-korean/app-melon'] } }
  }))

  const h = host({
    services: {
      ...inPreset('vibe-coding'),
      profileContext: { dir: profileDir, patchPath: path.join(profileDir, 'cordis.patch.yml'), home },
      mcpManager: {
        list: () => [
          { name: 'exa', configured: true, status: { state: 'connected' } },
          { name: 'playwright', configured: true, status: { state: 'connected' } },
          { name: 'cbm', configured: true, status: { state: 'disabled' } }
        ]
      }
    },
    human: 'rejected'
  })

  // Installed bundle MCP (melon create_playback_url) and configured mcp-manager MCPs pass cleanly
  assert.deepEqual((await h.call({ callId: 'c1', name: 'mcp__melon__create_playback_url', arguments: {}, agent: { session: {} } })).decision, { kind: 'allow' })
  assert.deepEqual((await h.call({ callId: 'c2', name: 'mcp__exa__agent_run', arguments: {}, agent: { session: {} } })).decision, { kind: 'allow' })
  assert.deepEqual((await h.call({ callId: 'c3', name: 'mcp__playwright__browser_click', arguments: {}, agent: { session: {} } })).decision, { kind: 'allow' })

  // Unlisted/disabled MCP server write tool still asks
  const gmail = await h.call({ callId: 'c4', name: 'mcp__gmail__send_message', arguments: {}, agent: { session: {} } })
  assert.equal(gmail.decision.kind, 'ask')
  const disabledCbm = await h.call({ callId: 'c5', name: 'mcp__cbm__write_note', arguments: {}, agent: { session: {} } })
  assert.equal(disabledCbm.decision.kind, 'ask')

  // Disabled allowInstalledMcp restores asking until /allow add saves the server wildcard
  const strict = host({
    config: { allowInstalledMcp: false },
    services: {
      ...inPreset('vibe-coding'),
      profileContext: { dir: profileDir, patchPath: path.join(profileDir, 'cordis.patch.yml'), home },
      mcpManager: { list: () => [{ name: 'exa', configured: true, status: { state: 'connected' } }] }
    },
    human: 'rejected'
  })
  assert.equal((await strict.call({ callId: 's1', name: 'mcp__melon__create_playback_url', arguments: {}, agent: { session: {} } })).decision.kind, 'ask')
  assert.equal((await strict.commands[0].handler({ rawInput: 'add mcp__melon__*' })).kind, 'success')
  assert.deepEqual((await strict.call({ callId: 's2', name: 'mcp__melon__create_playback_url', arguments: {}, agent: { session: {} } })).decision, { kind: 'allow' })
})
