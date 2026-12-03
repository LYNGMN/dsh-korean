/**
 * Discover MCP server names that the user installed or configured in DSH:
 *   1. Live servers listed by `ctx.mcpManager` (`mcp-manager` config or plugin registrations)
 *   2. User-installed/linked bundles (`dsh.profile.bundles` / `dependencies` excluding `@deepseek-ai/*`)
 *      that declare `@deepseek-ai/dsh-mcp-client` (`config.serverName`) or `mcp-manager` entries
 *   3. Profile / user `cordis.patch.yml` overlays
 *
 * Unknown/unlisted MCP servers stay guarded by `approval-rules`.
 */
import fs from 'node:fs'
import path from 'node:path'

function stripYamlComment(line) {
  let quote = ''
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]
    if (quote !== '') {
      if (ch === '\\' && quote === '"') {
        i += 1
        continue
      }
      if (ch === quote) {
        if (quote === "'" && line[i + 1] === "'") {
          i += 1
          continue
        }
        quote = ''
      }
      continue
    }
    if (ch === "'" || ch === '"') {
      quote = ch
      continue
    }
    if (ch === '#' && (i === 0 || /\s/u.test(line[i - 1]))) {
      return line.slice(0, i).trimEnd()
    }
  }
  return line.trimEnd()
}

function unquoteYaml(raw) {
  const value = String(raw ?? '').trim()
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replace(/''/gu, "'")
  }
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    return value.slice(1, -1).replace(/\\(["\\])/gu, '$1')
  }
  return value
}

function parseKeyValue(body) {
  const idx = body.indexOf(':')
  if (idx <= 0) return null
  const key = unquoteYaml(body.slice(0, idx))
  if (key === '') return null
  const rest = body.slice(idx + 1).trim()
  return { key, value: rest }
}

/**
 * Extract enabled MCP server names from a DSH `cordis.patch.yml` string.
 * Supports `@deepseek-ai/dsh-mcp-client` (`config.serverName`) and
 * `mcp-manager` (`config.servers.<name>`).
 */
export function extractMcpServersFromPatchText(text) {
  if (typeof text !== 'string' || text.trim() === '') return []
  const servers = new Set()
  let row = null

  const flushServer = () => {
    if (row === null || row.disabled || row.currentServer === '') return
    if (!row.currentServerDisabled) servers.add(row.currentServer)
    row.currentServer = ''
    row.currentServerDisabled = false
  }

  const flushRow = () => {
    if (row === null) return
    flushServer()
    if (!row.disabled && row.name === '@deepseek-ai/dsh-mcp-client' && row.clientServerName !== '') {
      servers.add(row.clientServerName)
    }
    row = null
  }

  for (const rawLine of text.split(/\r?\n/u)) {
    const clean = stripYamlComment(rawLine)
    if (clean.trim() === '') continue
    const indentMatch = /^(\s*)(.*)$/u.exec(clean)
    const indent = indentMatch[1].length
    const body = indentMatch[2]

    // Skip sequence items like `- '-y'` or `- insert:` wrapper lines
    const listMatch = /^-\s+(.*)$/u.exec(body)
    if (listMatch !== null) {
      const itemBody = listMatch[1]
      const kv = parseKeyValue(itemBody)
      if (kv !== null && (kv.key === 'id' || kv.key === 'name' || kv.key === 'disabled')) {
        if (row !== null) flushRow()
        const keyIndent = indent + body.indexOf(itemBody)
        row = {
          rowIndent: indent,
          keyIndent,
          id: '',
          name: '',
          disabled: false,
          inConfig: false,
          configIndent: -1,
          inServers: false,
          serversIndent: -1,
          serverKeyIndent: -1,
          currentServer: '',
          currentServerDisabled: false,
          clientServerName: ''
        }
        if (kv.key === 'id') row.id = unquoteYaml(kv.value)
        else if (kv.key === 'name') row.name = unquoteYaml(kv.value)
        else if (kv.key === 'disabled' && unquoteYaml(kv.value) === 'true') row.disabled = true
        continue
      }
      // Top-level `- insert:` container or list value inside args; keep current row only if deeper
      if (row !== null && indent <= row.rowIndent) flushRow()
      continue
    }

    if (row === null) continue
    if (indent <= row.rowIndent) {
      flushRow()
      continue
    }

    const kv = parseKeyValue(body)
    if (kv === null) continue

    if (indent === row.keyIndent) {
      flushServer()
      row.inConfig = false
      row.inServers = false
      if (kv.key === 'id') row.id = unquoteYaml(kv.value)
      else if (kv.key === 'name') row.name = unquoteYaml(kv.value)
      else if (kv.key === 'disabled') row.disabled = unquoteYaml(kv.value) === 'true'
      else if (kv.key === 'config') {
        row.inConfig = true
        row.configIndent = indent
      }
      continue
    }

    if (!row.inConfig || indent <= row.configIndent) continue

    if (row.name === '@deepseek-ai/dsh-mcp-client') {
      if (kv.key === 'serverName') {
        const val = unquoteYaml(kv.value)
        if (val !== '') row.clientServerName = val
      }
      continue
    }

    if (row.id === 'mcp-manager' || row.name === '@deepseek-ai/dsh-mcp-manager') {
      if (kv.key === 'servers' && kv.value === '') {
        flushServer()
        row.inServers = true
        row.serversIndent = indent
        row.serverKeyIndent = -1
        continue
      }
      if (row.inServers) {
        if (indent <= row.serversIndent) {
          flushServer()
          row.inServers = false
          continue
        }
        if (row.serverKeyIndent === -1 || indent === row.serverKeyIndent) {
          flushServer()
          row.serverKeyIndent = indent
          row.currentServer = kv.key
          row.currentServerDisabled = false
        } else if (indent > row.serverKeyIndent && kv.key === 'enabled' && unquoteYaml(kv.value) === 'false') {
          row.currentServerDisabled = true
        }
      }
    }
  }

  flushRow()
  return [...servers]
}

function readTextSafe(files, filePath) {
  try {
    return files.readFileSync(filePath, 'utf8')
  } catch {
    return undefined
  }
}

/**
 * Scan the active profile directory, its user-installed/linked bundles, and
 * patch overlays to find all user-installed/created MCP server names.
 */
export function discoverProfileMcpServers({ profileContext, files = fs } = {}) {
  const servers = new Set()
  if (profileContext === null || typeof profileContext !== 'object') return []

  const profileDir = typeof profileContext.dir === 'string' && profileContext.dir !== '' ? profileContext.dir : undefined
  const patchPaths = new Set()
  if (typeof profileContext.patchPath === 'string' && profileContext.patchPath !== '') patchPaths.add(profileContext.patchPath)
  else if (profileDir !== undefined) patchPaths.add(path.join(profileDir, 'cordis.patch.yml'))
  if (typeof profileContext.home === 'string' && profileContext.home !== '') {
    patchPaths.add(path.join(profileContext.home, 'cordis.patch.yml'))
  }

  if (profileDir !== undefined) {
    const pkgText = readTextSafe(files, path.join(profileDir, 'package.json'))
    if (pkgText !== undefined) {
      try {
        const pkg = JSON.parse(pkgText)
        const deps = pkg?.dependencies !== null && typeof pkg?.dependencies === 'object' ? pkg.dependencies : {}
        const bundles = Array.isArray(pkg?.dsh?.profile?.bundles) ? pkg.dsh.profile.bundles : []
        const candidates = new Set([...bundles, ...Object.keys(deps)])
        for (const pkgName of candidates) {
          if (typeof pkgName !== 'string' || pkgName === '' || pkgName.startsWith('@deepseek-ai/')) continue
          const spec = typeof deps[pkgName] === 'string' ? deps[pkgName] : ''
          let pkgDir
          if (spec.startsWith('link:')) pkgDir = path.resolve(profileDir, spec.slice(5))
          else if (spec.startsWith('file:')) pkgDir = path.resolve(profileDir, spec.slice(5))
          else pkgDir = path.join(profileDir, 'node_modules', pkgName)
          patchPaths.add(path.join(pkgDir, 'cordis.patch.yml'))
        }
      } catch {
        // Malformed package.json adds no bundle MCP servers.
      }
    }
  }

  for (const patchPath of patchPaths) {
    const text = readTextSafe(files, patchPath)
    if (text === undefined) continue
    for (const name of extractMcpServersFromPatchText(text)) servers.add(name)
  }

  return [...servers].sort()
}

function optional(ctx, name) {
  try {
    return typeof ctx?.get === 'function' ? ctx.get(name) : undefined
  } catch {
    return undefined
  }
}

/**
 * Create a lightweight resolver for MCP servers installed or configured in the
 * user's DSH profile: live `mcpManager` is read directly, and profile/bundle
 * patch files are cached briefly on disk.
 */
export function createMcpServerResolver({ ctx, ttlMs = 10_000, files = fs, now = Date.now } = {}) {
  let cachedAt = -Infinity
  let cachedDir
  let cachedFromDisk = []

  return () => {
    const profileContext = optional(ctx, 'profileContext')
    const currentDir = profileContext?.dir
    const ts = now()
    if (currentDir !== cachedDir || ts - cachedAt >= ttlMs) {
      cachedDir = currentDir
      cachedAt = ts
      cachedFromDisk = discoverProfileMcpServers({ profileContext, files })
    }
    const servers = new Set(cachedFromDisk)
    const manager = optional(ctx, 'mcpManager')
    if (typeof manager?.list === 'function') {
      try {
        for (const entry of manager.list()) {
          if (typeof entry?.name !== 'string' || entry.name === '') continue
          if (entry?.status?.state === 'disabled') continue
          servers.add(entry.name)
        }
      } catch {
        // Ignore transient mcpManager read errors and keep disk-discovered names.
      }
    }
    return [...servers]
  }
}
