import assert from 'node:assert/strict'
import test from 'node:test'
import { DEFAULTS, dangerOf, evaluate, guardReason, isTrustedMcpTool, mcpServerName, normalizeConfig, normalizeRules, splitCommand, suggestRule } from '../core.js'

const config = normalizeConfig()
const bash = (command, extra = {}) => ({ name: 'bash', arguments: { command, description: 'x', ...extra } })
const allow = (command, rules = [], cfg = config, extra) => evaluate(bash(command, extra), rules, cfg)

test('defaults keep the danger list on and the read-only preset on', () => {
  assert.deepEqual(normalizeConfig({ curlHosts: 'x', enabled: 'yes' }), { ...DEFAULTS, curlHosts: ['api.github.com'] })
})

test('splitCommand separates parts and strips quotes', () => {
  assert.deepEqual(splitCommand('cd /a/b && git log --oneline -3 2>&1 | tail -2; echo "--- x ---"'), [
    ['cd', '/a/b'], ['git', 'log', '--oneline', '-3'], ['tail', '-2'], ['echo', '--- x ---']
  ])
  assert.deepEqual(splitCommand("gh pr view 50 --json state --jq '.state' >/dev/null"), [['gh', 'pr', 'view', '50', '--json', 'state', '--jq', '.state']])
})

test('splitCommand refuses what it cannot follow', () => {
  for (const command of ['echo $(whoami)', 'echo `id`', 'git log > out.txt', 'sleep 9 &', 'cat <(ls)', 'echo "open', 'cat <<EOF', '(cd x; ls)', 'echo "a $(id)"']) {
    assert.equal(splitCommand(command), null, command)
  }
})

test('the read-only preset passes status checks without a rule', () => {
  assert.equal(allow('git fetch origin main 2>&1 | tail -2; git log --oneline -3 origin/main').allow, true)
  assert.equal(allow('gh pr view 50 --repo LYNGMN/DiscordActions --json state,mergedAt').allow, true)
  assert.equal(allow('cd /Users/me/repo && git -C /Users/me/repo status --short').allow, true)
  assert.equal(allow('gh api repos/o/r/commits/abc/check-runs --jq .total_count').allow, true)
  assert.equal(allow('curl -s -H "Accept: application/vnd.github+json" "https://api.github.com/repos/o/r/commits/abc/check-runs" | jq .').allow, true)
  assert.equal(allow('git branch --show-current').allow, true)
})

test('the read-only preset does not pass writes or unknown hosts', () => {
  for (const command of [
    'gh api -X POST repos/o/r/issues', 'gh api repos/o/r/issues -f title=x', 'curl -s https://example.com/x',
    'curl -s http://api.github.com/x', 'curl -s -o out https://api.github.com/x', 'git branch new-branch',
    'git diff --output=x', 'gh pr view 5 --web', 'git commit -m x', 'npm test', 'echo hello', 'cd /tmp',
    'curl -s https://api.github.com/x | python3 -c "print(1)"'
  ]) {
    assert.equal(allow(command).allow, false, command)
  }
})

test('turning the preset off leaves only saved rules', () => {
  const off = normalizeConfig({ readOnlyPreset: false })
  assert.equal(allow('git status', [], off).allow, false)
  assert.equal(allow('git status | head -3', [{ prefix: ['git', 'status'], scope: '*' }], off).allow, true)
})

test('a saved rule passes its command and every part must be covered', () => {
  const rules = [{ prefix: ['npm', 'test'], scope: '*' }]
  assert.equal(allow('npm test', rules).allow, true)
  assert.equal(allow('npm test -- --watch=false 2>&1 | tail -20', rules).allow, true)
  assert.equal(allow('npx npm test', rules).allow, true)
  assert.equal(allow('npm test && npm run deploy', rules).allow, false)
  assert.equal(allow('npm testx', rules).allow, false)
})

test('a folder rule applies only inside that folder', () => {
  const rules = [{ prefix: ['npm', 'run', 'build'], scope: '/Users/me/repo' }]
  assert.equal(allow('npm run build', rules, config, { workdir: '/Users/me/repo/web' }).allow, true)
  assert.equal(allow('cd /Users/me/repo && npm run build', rules).allow, true)
  assert.equal(allow('npm run build', rules, config, { workdir: '/Users/me/repo2' }).allow, false)
  assert.equal(allow('npm run build', rules).allow, false)
  assert.equal(evaluate({ ...bash('npm run build'), cwd: '/Users/me/repo' }, rules, config).allow, true)
  assert.equal(allow('cd /Users/me/repo && cd ../other && npm run build', rules).allow, false)
})

test('the danger list wins over saved rules', () => {
  const rules = [
    { prefix: ['rm'], scope: '*' }, { prefix: ['gh', 'pr', 'merge'], scope: '*' }, { prefix: ['git', 'push'], scope: '*' },
    { prefix: ['wrangler', 'deploy'], scope: '*' }, { prefix: ['cat'], scope: '*' }, { prefix: ['curl'], scope: '*' },
    { prefix: ['find'], scope: '*' }, { prefix: ['git', 'status'], scope: '*' }, { prefix: ['node'], scope: '*' },
    { prefix: ['python3'], scope: '*' }, { prefix: ['deno'], scope: '*' }
  ]
  for (const command of [
    'rm -rf build', 'git status && rm x', 'find . -name x | xargs rm', 'find . -name "*.log" -delete',
    'gh pr merge 50 --squash', 'git push origin main', 'git push --force origin feat/x', 'git push', 'git push origin HEAD:main',
    'npx wrangler deploy', 'wrangler secret put KEY', 'cat .env', 'cat ~/.dsh/.credentials.yaml', 'cat config/.env.local',
    'curl -X DELETE https://api.github.com/x', 'curl -sd "a=b" https://api.github.com/x', 'sudo ls', 'clasp push',
    'git reset --hard HEAD~1', 'git clean -fd', 'bash -c "git status"', 'TOKEN=x git status', "node -e 'x'", 'python3 -c "print(1)"', 'python3', 'deno run x.ts'
  ]) {
    const result = allow(command, rules)
    assert.equal(result.allow, false, command)
    assert.match(result.why, /^danger:/u, command)
  }
  assert.equal(allow('git push -u origin claude/feat/x', rules).allow, true)
  assert.equal(allow('node scripts/x.mjs --all', [{ prefix: ['node', 'scripts/x.mjs'], scope: '*' }]).allow, true)
  assert.equal(dangerOf(['git', 'add', '.']), '')
  assert.equal(dangerOf(['cat', 'environment.md']), '')
})

test('allowDangerRules lets a saved rule cover a listed command, never the preset', () => {
  const loose = normalizeConfig({ allowDangerRules: true })
  assert.equal(allow('gh pr merge 50 --squash', [{ prefix: ['gh', 'pr', 'merge'], scope: '*' }], loose).allow, true)
  assert.equal(allow('gh pr merge 50 --squash', [], loose).allow, false)
  assert.equal(allow('curl -X POST https://api.github.com/x', [], loose).allow, false)
})

test('other tools, disabled config and unreadable commands always ask', () => {
  assert.equal(evaluate({ name: 'web_fetch', arguments: { url: 'https://x' } }, [], config).why, 'not-bash')
  assert.equal(allow('git status', [], normalizeConfig({ enabled: false })).why, 'off')
  assert.equal(allow('git log $(cat x)').why, 'unreadable')
  assert.equal(evaluate({ name: 'bash', arguments: null }, [], config).allow, false)
})

test('suggestRule proposes the command and its subcommands', () => {
  assert.deepEqual(suggestRule(bash('cd /a && npm run build -- --flag | tail -3'), [], config), { prefix: ['npm', 'run', 'build'], scope: '*' })
  assert.deepEqual(suggestRule(bash('git status && node scripts/x.mjs --all'), [], config), { prefix: ['node', 'scripts/x.mjs'], scope: '*' })
  assert.equal(suggestRule(bash("node -e 'x'"), [], config), null)
  assert.deepEqual(suggestRule(bash('gh workflow run ci.yml'), [], config), { prefix: ['gh', 'workflow', 'run'], scope: '*' })
  assert.equal(suggestRule(bash('gh pr merge 50'), [], config), null)
  assert.equal(suggestRule(bash('git status'), [], config), null)
  assert.equal(suggestRule(bash('echo $(id)'), [], config), null)
})

test('normalizeRules drops malformed and duplicate rules', () => {
  assert.deepEqual(normalizeRules([{ prefix: ['a'] }, { prefix: ['a'], scope: '*' }, { prefix: [] }, null, { prefix: ['b'], scope: '/x' }, { prefix: [1] }]), [
    { prefix: ['a'], scope: '*' }, { prefix: ['b'], scope: '/x' }
  ])
  assert.deepEqual(normalizeRules('x'), [])
})

test('the ask-risky gate runs ordinary work without asking', () => {
  for (const command of [
    'npm test', 'npm run build 2>&1 | tail -20', 'git add -A && git commit -m "x"', 'git push -u origin claude/feat/x',
    'gh pr create --title x --body y', 'gh pr view 5', 'ls -la > out.txt', 'echo "$(date)"', 'node scripts/build.mjs',
    'python3 -c "print(1 + 1)"', "node -e 'console.log(1)'", 'FOO=1 npm test', 'curl -s https://example.com/x | jq .',
    'mkdir -p build && cp a b', 'cat README.md', 'for f in *.md; do wc -l "$f"; done', 'grep -rn "format" src'
  ]) {
    assert.equal(guardReason(bash(command), config), '', command)
  }
  assert.equal(guardReason({ name: 'write', arguments: { file_path: '/repo/src/a.js', content: 'x' } }, config), '')
  assert.equal(guardReason({ name: 'web_fetch', arguments: { url: 'https://x' } }, config), '')
  assert.equal(guardReason({ name: 'subagent', arguments: { prompt: 'rm -rf /' } }, config), '')
  assert.equal(guardReason({ name: 'bash', arguments: null }, config), '')
})

test('the ask-risky gate asks for the danger list, also inside unreadable commands and inline code', () => {
  const cases = {
    'rm -rf build': 'system-or-delete', 'git status && rm x': 'system-or-delete', 'echo $(rm x)': 'system-or-delete',
    'bash -c "rm -rf build"': 'system-or-delete', 'python3 -c "import shutil; shutil.rmtree(\'x\')"': 'system-or-delete',
    "node -e 'fs.rmSync(\"x\")'": 'system-or-delete', 'git push origin main': 'git-push', 'git push': 'git-push',
    'git push --force origin feat/x': 'git-push', 'echo $(git push origin main)': 'git-push', 'gh pr merge 50 --squash': 'merge',
    'npx wrangler deploy': 'deploy', 'clasp push': 'deploy', 'wrangler secret put KEY': 'secret', 'cat .env': 'secret-file',
    'cat .env > /tmp/x': 'secret-file', 'curl -X POST https://example.com -d a=b': 'external-write',
    'curl -s https://x -d @file > out': 'external-write', 'git reset --hard HEAD~1': 'git-history', 'sudo ls': 'system-or-delete',
    'TOKEN=x rm y': 'system-or-delete'
  }
  for (const [command, why] of Object.entries(cases)) assert.equal(guardReason(bash(command), config), why, command)
  assert.equal(guardReason({ name: 'terminal_send', arguments: { text: 'rm -rf x' } }, config), 'system-or-delete')
  assert.equal(guardReason({ name: 'write', arguments: { file_path: '/repo/.env', content: 'x' } }, config), 'secret-file')
  assert.equal(guardReason({ name: 'read', arguments: { file_path: '/Users/me/.ssh/id_ed25519' } }, config), 'secret-file')
  assert.equal(guardReason({ name: 'mcp__gmail__send_message', arguments: {} }, config), 'mcp-tool')
  assert.equal(guardReason({ name: 'mcp__gmail__send_message', arguments: {} }, normalizeConfig({ guardMcpTools: false })), '')
})

test('path-qualified binaries, ANSI-C quotes, wrapper flags, git global flags, and cd traversal cannot bypass rules', () => {
  const rules = [{ prefix: ['npm', 'run', 'build'], scope: '/Users/me/repo' }]
  assert.equal(allow('cd /Users/me/repo/../../other && npm run build', rules).allow, false)
  assert.equal(allow('npm run build', rules, config, { workdir: '/Users/me/repo/../other' }).allow, false)
  for (const cmd of [
    '/bin/rm -rf /',
    "/bin/sh -c 'echo hi'",
    "git $'push' --force origin feat/x",
    "nice -n 10 bash -c 'echo hi'",
    'git --no-pager push --force origin feat/x',
    'gh -R o/r auth token',
    'gh -R o/r api -X POST repos/o/r/issues',
    'curl --method=POST https://api.github.com/x',
    '{rm,-rf,/}',
  ]) {
    assert.notEqual(guardReason(bash(cmd), config), '', cmd)
  }
})

test('vibe-coding allows local build cleanup, read-only MCP, and in-workspace edits while guarding boundaries', () => {
  const vibe = (call) => guardReason(call, config, 'vibe-coding')
  // Safe local build/cache cleanup passes without asking
  for (const cmd of [
    'rm -rf dist', 'rm -rf build .next coverage', 'rm -rf packages/web/dist',
    'rm -rf node_modules/.cache', 'rmdir __pycache__', 'rm -rf dist && npm run build'
  ]) {
    assert.equal(vibe(bash(cmd)), '', cmd)
  }
  // Arbitrary file/folder deletion or traversal still asks
  for (const cmd of [
    'rm -rf src', 'rm README.md', 'rm -rf /tmp/dist', 'rm -rf ../dist',
    'rm -rf .', 'rm -rf *', 'rm -rf .git', 'rm -rf dist src/index.js'
  ]) {
    assert.equal(vibe(bash(cmd)), 'system-or-delete', cmd)
  }
  // Read-only MCP passes; write/unknown MCP asks
  for (const tool of [
    'mcp__github__list_issues', 'mcp__docs__get_page', 'mcp__search__find_files', 'mcp__ci__build_status',
    'mcp__exa__web_search_exa', 'mcp__exa__web_fetch_exa', 'mcp__exa__web_search_advanced_exa', 'mcp__custom__webSearch'
  ]) {
    assert.equal(vibe({ name: tool, arguments: {} }), '', tool)
  }
  for (const tool of [
    'mcp__gmail__send_message', 'mcp__github__create_issue', 'mcp__db__delete_row',
    'mcp__custom__do_magic', 'mcp__exa__agent_run', 'mcp__custom__updateSearchIndex'
  ]) {
    assert.equal(vibe({ name: tool, arguments: {} }), 'mcp-tool', tool)
  }
  // File writes inside workspace, /tmp, or granted skill roots pass; outside workspace asks
  assert.equal(vibe({ name: 'write', arguments: { file_path: '/repo/src/app.js' }, cwd: '/repo' }), '')
  assert.equal(vibe({ name: 'edit', arguments: { file_path: 'src/app.js' }, cwd: '/repo' }), '')
  assert.equal(vibe({ name: 'write', arguments: { file_path: '/tmp/scratch.txt' }, cwd: '/repo' }), '')
  assert.equal(vibe({ name: 'write', arguments: { file_path: '/Users/me/.agents/skills/a.md' }, cwd: '/repo', allowedRoots: ['/Users/me/.agents'] }), '')
  assert.equal(vibe({ name: 'write', arguments: { file_path: '/Users/me/other/a.js' }, cwd: '/repo' }), 'outside-workspace')
  assert.equal(vibe({ name: 'edit', arguments: { file_path: '../other/a.js' }, cwd: '/repo' }), 'outside-workspace')
  // Reads outside workspace still pass (unless secret)
  assert.equal(vibe({ name: 'read', arguments: { file_path: '/Users/me/other/a.js' }, cwd: '/repo' }), '')
  assert.equal(vibe({ name: 'read', arguments: { file_path: '/Users/me/.ssh/id_ed25519' }, cwd: '/repo' }), 'secret-file')
  // Secrets, deploys, merges, force-push still ask
  assert.equal(vibe(bash('git push origin main')), 'git-push')
  assert.equal(vibe(bash('gh pr merge 50')), 'merge')
  assert.equal(vibe(bash('npm publish')), 'deploy')
  assert.equal(vibe(bash('cat .env')), 'secret-file')
  // ask-risky with guardMcpTools: 'write-only' also lets read-only MCP pass
  const writeOnlyCfg = normalizeConfig({ guardMcpTools: 'write-only' })
  assert.equal(guardReason({ name: 'mcp__github__list_issues', arguments: {} }, writeOnlyCfg), '')
  assert.equal(guardReason({ name: 'mcp__github__create_issue', arguments: {} }, writeOnlyCfg), 'mcp-tool')
})

test('skillReadPreset auto-approves read-only tool and bash inspection inside plugin/skill folders without allowing writes or secrets', () => {
  const readRoots = ['/Users/me/.dsh/skills', '/Users/me/.dsh/plugins', '/Users/me/.agents', '/Users/me/.claude/skills']
  // Read-only file/search tools inside skill/plugin folders pass
  assert.equal(evaluate({ name: 'read', arguments: { file_path: '/Users/me/.dsh/skills/foo/SKILL.md' }, readRoots }, [], config).allow, true)
  assert.equal(evaluate({ name: 'glob', arguments: { path: '/Users/me/.dsh/plugins/approval-rules' }, readRoots }, [], config).allow, true)
  assert.equal(evaluate({ name: 'grep', arguments: { path: '/Users/me/.claude/skills/ui' }, readRoots }, [], config).allow, true)
  // Outside roots, secrets, or write tools never pass
  assert.equal(evaluate({ name: 'read', arguments: { file_path: '/Users/me/Documents/notes.md' }, readRoots }, [], config).allow, false)
  assert.equal(evaluate({ name: 'read', arguments: { file_path: '/Users/me/.dsh/plugins/.env' }, readRoots }, [], config).allow, false)
  assert.equal(evaluate({ name: 'write', arguments: { file_path: '/Users/me/.dsh/skills/foo/SKILL.md' }, readRoots }, [], config).allow, false)
  // Read-only bash commands strictly inside skill/plugin folders pass
  assert.equal(evaluate({ ...bash('cat /Users/me/.dsh/skills/foo/SKILL.md'), readRoots }, [], config).allow, true)
  assert.equal(evaluate({ ...bash('ls -la /Users/me/.dsh/plugins && rg "preset" /Users/me/.dsh/plugins'), readRoots }, [], config).allow, true)
  // Escaping roots or destructive bash commands still ask
  assert.equal(evaluate({ ...bash('cat /Users/me/Documents/secret.txt'), readRoots }, [], config).allow, false)
  assert.equal(evaluate({ ...bash('cat /Users/me/.dsh/skills/../.credentials.yaml'), readRoots }, [], config).allow, false)
  assert.equal(evaluate({ ...bash('rm -rf /Users/me/.dsh/skills/foo'), readRoots }, [], config).allow, false)
  // Can be switched off via config
  assert.equal(evaluate({ name: 'read', arguments: { file_path: '/Users/me/.dsh/skills/foo/SKILL.md' }, readRoots }, [], normalizeConfig({ skillReadPreset: false })).allow, false)
})

test('vibe-coding streamlines code-writing permissions (.env.example, chmod +x, apply_patch body, heredoc writes)', () => {
  const vibe = (call) => guardReason(call, config, 'vibe-coding')
  // Template env files are allowed; real env files still ask
  assert.equal(vibe({ name: 'write', arguments: { file_path: '/repo/.env.example', content: 'API_KEY=' }, cwd: '/repo' }), '')
  assert.equal(vibe({ name: 'write', arguments: { file_path: '/repo/.env.template', content: 'API_KEY=' }, cwd: '/repo' }), '')
  assert.equal(vibe({ name: 'write', arguments: { file_path: '/repo/.env', content: 'API_KEY=123' }, cwd: '/repo' }), 'secret-file')
  assert.equal(vibe({ name: 'write', arguments: { file_path: '/repo/.env.local', content: 'API_KEY=123' }, cwd: '/repo' }), 'secret-file')
  assert.equal(vibe({ name: 'write', arguments: { file_path: '/repo/.env.example.local', content: 'API_KEY=123' }, cwd: '/repo' }), 'secret-file')
  // apply_patch only inspects header paths, so mentioning .env in code/docs passes while patching .env or outside files asks
  const safePatch = '*** Begin Patch\n*** Update File: src/config.js\n@@\n+// Read from .env in production\n*** End Patch'
  assert.equal(vibe({ name: 'apply_patch', arguments: { input: safePatch }, cwd: '/repo' }), '')
  const secretPatch = '*** Begin Patch\n*** Update File: .env\n@@\n+SECRET=1\n*** End Patch'
  assert.equal(vibe({ name: 'apply_patch', arguments: { input: secretPatch }, cwd: '/repo' }), 'secret-file')
  const outsidePatch = '*** Begin Patch\n*** Update File: /other/app.js\n@@\n+x\n*** End Patch'
  assert.equal(vibe({ name: 'apply_patch', arguments: { input: outsidePatch }, cwd: '/repo' }), 'outside-workspace')
  // chmod +x on workspace scripts passes; chmod 777 or outside paths still ask
  assert.equal(vibe(bash('chmod +x scripts/build.sh')), '')
  assert.equal(vibe(bash('chmod 755 scripts/deploy.mjs')), '')
  assert.equal(vibe(bash('chmod 777 scripts/build.sh')), 'system-or-delete')
  assert.equal(vibe(bash('chmod +x /usr/local/bin/foo')), 'system-or-delete')
  assert.equal(vibe(bash('chmod +x ../outside.sh')), 'system-or-delete')
  // Heredoc writing source code (even containing #!/usr/bin/env bash or axios.post) to a workspace file passes
  const safeHeredoc = "cat << 'EOF' > src/api.js\n#!/usr/bin/env node\naxios.post('/items', data)\nEOF"
  assert.equal(vibe(bash(safeHeredoc)), '')
  // Heredoc targeting .env, outside path, or chaining another command still asks
  assert.equal(vibe(bash("cat << 'EOF' > .env\nKEY=1\nEOF")), 'secret-file')
  assert.equal(vibe(bash("cat << 'EOF' > ../escape.js\nrm -rf /\nEOF")), 'system-or-delete')
  assert.equal(vibe(bash("cat << 'EOF' > src/a.js\nhi\nEOF\nrm -rf src")), 'system-or-delete')
  // macOS temp folders pass; workspaceBoundary: false allows non-secret outside writes
  assert.equal(vibe({ name: 'write', arguments: { file_path: '/var/folders/ab/cd/T/scratch.js', content: 'x' }, cwd: '/repo' }), '')
  assert.equal(vibe({ name: 'write', arguments: { file_path: '/private/var/folders/ab/cd/T/scratch.js', content: 'x' }, cwd: '/repo' }), '')
  assert.equal(guardReason({ name: 'write', arguments: { file_path: '/Users/me/other/a.js', content: 'x' }, cwd: '/repo' }, normalizeConfig({ workspaceBoundary: false }), 'vibe-coding'), '')
  assert.equal(guardReason({ name: 'write', arguments: { file_path: '/Users/me/other/.env', content: 'x' }, cwd: '/repo' }, normalizeConfig({ workspaceBoundary: false }), 'vibe-coding'), 'secret-file')
})

test('trusted and installed MCP servers bypass approval prompts while untrusted MCP write tools still ask', () => {
  assert.equal(mcpServerName('mcp__melon__create_playback_url'), 'melon')
  assert.equal(mcpServerName('mcp__exa__web_search_exa'), 'exa')
  assert.equal(mcpServerName('read'), '')

  // Runtime installed/configured MCP servers pass write tools when allowInstalledMcp is enabled
  assert.equal(isTrustedMcpTool('mcp__melon__create_playback_url', config, ['melon', 'exa']), true)
  assert.equal(guardReason({ name: 'mcp__melon__create_playback_url', arguments: {}, trustedMcpServers: ['melon', 'exa'] }, config, 'vibe-coding'), '')
  assert.equal(guardReason({ name: 'mcp__exa__agent_run', arguments: {}, trustedMcpServers: ['melon', 'exa'] }, config, 'ask-risky'), '')
  assert.equal(evaluate({ name: 'mcp__melon__create_playback_url', arguments: {}, trustedMcpServers: ['melon'] }, [], config).allow, true)

  // Turning allowInstalledMcp off stops auto-passing discovered servers unless explicitly configured or saved
  const strict = normalizeConfig({ allowInstalledMcp: false })
  assert.equal(guardReason({ name: 'mcp__melon__create_playback_url', arguments: {}, trustedMcpServers: ['melon'] }, strict, 'vibe-coding'), 'mcp-tool')
  const explicit = normalizeConfig({ allowInstalledMcp: false, trustedMcpServers: ['melon'] })
  assert.equal(guardReason({ name: 'mcp__melon__create_playback_url', arguments: {}, trustedMcpServers: [] }, explicit, 'vibe-coding'), '')

  // Saved /allow rules also cover MCP tools and server wildcards
  const mcpRules = [{ prefix: ['mcp__melon__*'], scope: '*' }]
  assert.equal(evaluate({ name: 'mcp__melon__create_playback_url', arguments: {} }, mcpRules, strict).allow, true)
  assert.equal(guardReason({ name: 'mcp__melon__create_playback_url', arguments: {}, rules: mcpRules }, strict, 'vibe-coding'), '')
  assert.deepEqual(suggestRule({ name: 'mcp__melon__create_playback_url', arguments: {} }, [], strict), { prefix: ['mcp__melon__*'], scope: '*' })
  assert.equal(suggestRule({ name: 'mcp__melon__create_playback_url', arguments: {}, trustedMcpServers: ['melon'] }, [], config), null)
})
