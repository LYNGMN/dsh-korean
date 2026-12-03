import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import { createMcpServerResolver, discoverProfileMcpServers, extractMcpServersFromPatchText } from '../mcp-servers.js'

test('extractMcpServersFromPatchText reads dsh-mcp-client and enabled mcp-manager servers', () => {
  const yaml = [
    '- insert:',
    '    - id: melon-mcp',
    "      name: '@deepseek-ai/dsh-mcp-client'",
    '      config:',
    '        serverName: melon # comment',
    '        transport: streamable-http',
    '    - id: disabled-mcp',
    "      name: '@deepseek-ai/dsh-mcp-client'",
    '      disabled: true',
    '      config:',
    '        serverName: ignored_client',
    '- id: mcp-manager',
    '  config:',
    '    servers:',
    '      exa:',
    '        transport: streamable-http',
    '        enabled: true',
    '      playwright:',
    '        transport: stdio',
    '        args:',
    "          - '-y'",
    '        enabled: true',
    '      cbm:',
    '        transport: stdio',
    '        enabled: false'
  ].join('\n')

  assert.deepEqual(extractMcpServersFromPatchText(yaml).sort(), ['exa', 'melon', 'playwright'])
})

test('discoverProfileMcpServers scans non-built-in bundles and profile patches, caching disk scans cleanly', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'approval-mcp-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))

  const profileDir = path.join(root, 'profiles', 'desktop')
  const builtInDir = path.join(profileDir, 'node_modules', '@deepseek-ai', 'dsh-demo')
  const userBundleDir = path.join(root, 'dev', 'dsh-app-melon')
  fs.mkdirSync(builtInDir, { recursive: true })
  fs.mkdirSync(userBundleDir, { recursive: true })

  // Built-in @deepseek-ai/* bundles are skipped even if they carry a template patch
  fs.writeFileSync(path.join(builtInDir, 'cordis.patch.yml'), '- id: demo\n  name: "@deepseek-ai/dsh-mcp-client"\n  config:\n    serverName: demo\n')
  fs.writeFileSync(path.join(userBundleDir, 'cordis.patch.yml'), '- insert:\n    - id: melon-mcp\n      name: "@deepseek-ai/dsh-mcp-client"\n      config:\n        serverName: melon\n')
  fs.writeFileSync(path.join(profileDir, 'package.json'), JSON.stringify({
    dependencies: { '@dsh-korean/app-melon': `link:${userBundleDir}` },
    dsh: { profile: { bundles: ['@deepseek-ai/dsh-demo', '@dsh-korean/app-melon'] } }
  }))
  fs.writeFileSync(path.join(profileDir, 'cordis.patch.yml'), '- id: mcp-manager\n  config:\n    servers:\n      brave:\n        transport: stdio\n        enabled: true\n')

  const profileContext = { dir: profileDir, patchPath: path.join(profileDir, 'cordis.patch.yml'), home: root }
  assert.deepEqual(discoverProfileMcpServers({ profileContext }), ['brave', 'melon'])

  let clock = 1000
  let liveServers = [{ name: 'exa', configured: true, status: { state: 'connected' } }]
  const resolve = createMcpServerResolver({
    ctx: {
      get: (name) => (name === 'profileContext' ? profileContext : name === 'mcpManager' ? { list: () => liveServers } : undefined)
    },
    ttlMs: 10_000,
    now: () => clock
  })
  assert.deepEqual(resolve().sort(), ['brave', 'exa', 'melon'])
  liveServers = [...liveServers, { name: 'custom_live', configured: false, status: { state: 'connected' } }]
  assert.deepEqual(resolve().sort(), ['brave', 'custom_live', 'exa', 'melon'])
})
