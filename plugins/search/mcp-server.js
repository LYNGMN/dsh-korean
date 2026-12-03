#!/usr/bin/env node
/**
 * web-search MCP server: the Search plugin's engines for harnesses other than
 * DSH (Claude Code, Codex, Antigravity). It speaks MCP over stdio (one JSON-RPC
 * message per line) and offers two tools:
 *   web_search     the automatic engine, in the order set on the DSH plugin page
 *   engine_search  one named engine, or the Korean engines together
 * The engines are the plugin's own classes from index.js; settings and keys
 * are read from DSH on every call (mcp-config.js), so a change on the plugin
 * page applies to the next search here too.
 */
import { readFileSync, realpathSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { AutoSearchProvider, EngineSearchProvider, KOREA_MEMBERS, KOREA_MODES, KoreaSearchProvider, PROVIDER_TEXT } from './index.js'
import { normalizeSettings } from './search-core.js'
import { DEFAULT_ENGINE, createEngineSearchTool, formatToolOutput } from './search-tool.js'
import { createKeyResolver, dshPaths, readSearchConfig } from './mcp-config.js'

export const SERVER_NAME = 'web-search'
const SERVER_VERSION = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version
const PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05']

const COUNT_PROPERTY = {
  type: 'string',
  description: 'Results per engine, such as "20" or "max". Leave it out to use the count set in DSH.'
}

function toolList(engines) {
  return [
    {
      name: 'web_search',
      description:
        'Search the web. Tries the engines (Exa, Brave, You.com, Parallel, Keenable, Tavily, TinyFish, Jina, Firecrawl, Naver, Kakao, Bing) ' +
        'in the order the user set in DeepSeek Harness, moving on when one fails, has no key or finds nothing. Returns source URLs with snippets.',
      inputSchema: {
        type: 'object',
        properties: { query: { type: 'string', description: 'One search query.' }, count: COUNT_PROPERTY },
        required: ['query']
      },
      annotations: { title: 'Web search', readOnlyHint: true, openWorldHint: true }
    },
    {
      name: 'engine_search',
      description:
        'Search the web with one engine. "korea" searches Naver and Kakao together (pages both found first), "korea-group" lists them engine by engine, ' +
        '"korea-seq" uses Kakao only when Naver fails or finds nothing, "auto" is the same as web_search. Use it for Korean sources or when the user names an engine.',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'One search query.' },
          engine: { type: 'string', enum: engines, description: 'Engine to use.' },
          count: COUNT_PROPERTY
        },
        required: ['query', 'engine']
      },
      annotations: { title: 'Search with one engine', readOnlyHint: true, openWorldHint: true }
    }
  ]
}

/** The plugin's engines for one settings object, built the way index.js apply() builds them. */
function buildEngines(config, resolveKey, previousAuto) {
  const settings = normalizeSettings(config)
  // EngineSearchProvider asks the DSH Host for keys; this stands in for its credential store.
  const ctx = { get: (name) => (name === 'credentials' ? { resolve: async (key) => ({ value: await resolveKey(key) }) } : undefined) }
  const providers = new Map(settings.providers.map((id) => [id, new EngineSearchProvider(ctx, id, settings)]))
  const auto = new AutoSearchProvider({ providers, settings })
  // An engine resting after a quota error keeps resting when the settings change.
  if (previousAuto) for (const [id, until] of previousAuto.resting) auto.resting.set(id, until)
  const korea = new KoreaSearchProvider({ providers })
  const koreaEngines = korea.available()
    ? {
        [KOREA_MODES.merge]: korea,
        [KOREA_MODES.group]: new KoreaSearchProvider({ providers, mode: 'group' }),
        [KOREA_MODES.sequence]: new AutoSearchProvider({
          providers, settings, id: KOREA_MODES.sequence, title: PROVIDER_TEXT['korea-seq'].title, description: PROVIDER_TEXT['korea-seq'].description, order: KOREA_MEMBERS
        })
      }
    : {}
  const engines = [DEFAULT_ENGINE, ...Object.keys(koreaEngines), ...settings.providers]
  const lookup = (engine) => (engine === DEFAULT_ENGINE ? auto : koreaEngines[engine] ?? providers.get(engine))
  // The model's count is the request here; there is no /search command to grant it.
  const tool = createEngineSearchTool({ engines, lookup, grants: { allow: (_engine, count) => count } })
  return { engines, auto, tool }
}

const reply = (id, result) => ({ jsonrpc: '2.0', id, result })
const failure = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } })

/**
 * The protocol handler, without the stdio transport (tests call it directly).
 * @param {{ readConfig: () => object, resolveKey: (name: string) => Promise<string>, log?: (line: string) => void }} options
 * `readConfig` should return the same object while the settings are unchanged.
 */
export function createSearchMcp({ readConfig, resolveKey, log = () => {} }) {
  let current
  const engines = () => {
    const config = readConfig()
    if (current?.config !== config) current = { config, ...buildEngines(config, resolveKey, current?.auto) }
    return current
  }

  async function callTool(name, args) {
    const { tool } = engines()
    const input = args && typeof args === 'object' && !Array.isArray(args) ? { ...args } : args
    if (name === 'web_search' && input && typeof input === 'object') input.engine = DEFAULT_ENGINE
    try {
      const value = await tool.execute(input, {})
      return { content: [{ type: 'text', text: formatToolOutput(value.engine, value) }] }
    } catch (error) {
      const message = error?.message ?? String(error)
      log(`${name} failed: ${message}`)
      return { content: [{ type: 'text', text: message }], isError: true }
    }
  }

  async function handle(message) {
    if (message === null || typeof message !== 'object' || Array.isArray(message)) return failure(null, -32600, 'Invalid request')
    const { id, method, params } = message
    // A notification (no id) never gets a reply.
    if (id === undefined || id === null) return undefined
    switch (method) {
      case 'initialize': {
        const asked = params?.protocolVersion
        return reply(id, {
          protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
          instructions: 'Web search through the DeepSeek Harness Search plugin. Use web_search for general questions and engine_search with engine "korea" for Korean sources.'
        })
      }
      case 'ping':
        return reply(id, {})
      case 'tools/list':
        return reply(id, { tools: toolList(engines().engines) })
      case 'tools/call': {
        const name = params?.name
        if (name !== 'web_search' && name !== 'engine_search') return failure(id, -32602, `Unknown tool: ${name}`)
        return reply(id, await callTool(name, params?.arguments ?? {}))
      }
      default:
        return failure(id, -32601, `Method not found: ${method}`)
    }
  }

  return { handle }
}

/** Runs the server on stdin/stdout. Logs go to stderr; they never carry a key. */
export function startStdioServer({ env = process.env } = {}) {
  const paths = dshPaths(env)
  const log = (line) => process.stderr.write(`[${SERVER_NAME}] ${line}\n`)
  const server = createSearchMcp({
    readConfig: () => readSearchConfig(paths.profile),
    resolveKey: createKeyResolver({ credentials: paths.credentials, env }),
    log
  })
  const write = (message) => {
    if (message !== undefined) process.stdout.write(`${JSON.stringify(message)}\n`)
  }
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity })
  lines.on('line', (line) => {
    if (line.trim() === '') return
    let message
    try {
      message = JSON.parse(line)
    } catch {
      write(failure(null, -32700, 'Parse error'))
      return
    }
    // Calls run side by side; each answer is written when it is ready.
    Promise.resolve(server.handle(message)).then(write, (error) => {
      log(`internal error: ${error?.message ?? error}`)
      if (message?.id !== undefined && message?.id !== null) write(failure(message.id, -32603, 'Internal error'))
    })
  })
  lines.on('close', () => process.exit(0))
}

const entry = process.argv[1] ? realpathSync(process.argv[1]) : ''
if (entry === realpathSync(fileURLToPath(import.meta.url))) startStdioServer()
