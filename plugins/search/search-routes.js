import { COMMAND_NAME, ENGINE_ALIASES, prepareCommand } from './search-tool.js'
import { AUTO_MODE, OFF_MODE } from './search-switch.js'

/**
 * Host routes behind the composer's search group and search button (client.js).
 *
 *   GET  /api/dsh-search/menu?sessionId=   which search lines exist, and that chat's search mode
 *   POST /api/dsh-search/prepare           { sessionId, command, args } → the message to send, or why not
 *   POST /api/dsh-search/switch            { sessionId, mode } → that chat on auto, off or one engine
 *
 * The browser sends the prepared message itself (session.prompt), so the chat
 * shows it the way it shows any message. Nothing here reads or returns a key.
 */
export const ROUTE_BASE = '/api/dsh-search'
export const ROUTES = Object.freeze({
  menu: `${ROUTE_BASE}/menu`,
  prepare: `${ROUTE_BASE}/prepare`,
  switch: `${ROUTE_BASE}/switch`
})
const SESSION_ID = /^[\w.:-]{1,200}$/u
/** A search line is short; this only stops a runaway body. */
const MAX_ARGS = 4000

const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

async function readBody(request) {
  try {
    const body = await request.json()
    return body !== null && typeof body === 'object' ? body : {}
  } catch {
    return {}
  }
}

/**
 * @param {{ searchSwitch: ReturnType<typeof import('./search-switch.js').createSearchModes>,
 *   engines: string[], titles: Record<string, string>,
 *   singles: Record<string, { toolName: string, engine: string, title: string, max?: number }>,
 *   maxFor?: (engine: string) => number | undefined, grants?: object, t: Function }} options
 */
export function createSearchRoutes({ searchSwitch, engines, titles, singles, maxFor, grants, t, pinnable = () => true }) {
  /** `auto`, `off`, or an engine this Host has (the menu's short names like `ko` too); undefined otherwise. */
  const modeOf = (value) => {
    if (typeof value !== 'string') return undefined
    const word = value.trim().toLowerCase()
    if (word === AUTO_MODE || word === OFF_MODE) return word
    const engine = engines.includes(word) ? word : ENGINE_ALIASES[word]
    return engine !== undefined && engines.includes(engine) ? engine : undefined
  }
  const state = (sessionId) => {
    const mode = searchSwitch.modeOf(sessionId)
    return { mode, on: mode !== OFF_MODE, title: titles[mode] ?? null, pinnable: pinnable() }
  }

  const menu = async (request) => {
    const sessionId = new URL(request.url, 'http://host').searchParams.get('sessionId') ?? ''
    if (!SESSION_ID.test(sessionId)) return json({ error: 'bad-session' }, 400)
    return json({ ...state(sessionId), commands: [COMMAND_NAME, ...Object.keys(singles)] })
  }

  const prepare = async (request) => {
    const { sessionId, command, args } = await readBody(request)
    if (typeof sessionId !== 'string' || !SESSION_ID.test(sessionId)) return json({ error: 'bad-session' }, 400)
    if (typeof command !== 'string' || typeof args !== 'string' || args.length > MAX_ARGS) return json({ error: 'bad-request' }, 400)
    if (!searchSwitch.isOn(sessionId)) return json({ ok: false, off: true, text: t('searchOff') })
    return json(prepareCommand({ command, rawInput: args, engines, titles, singles, maxFor, grants, t }))
  }

  const toggle = async (request) => {
    const body = await readBody(request)
    const { sessionId } = body
    // `on` is the plain on/off of the first button; `mode` picks an engine too.
    const mode = typeof body.on === 'boolean' && body.mode === undefined ? (body.on ? AUTO_MODE : OFF_MODE) : modeOf(body.mode)
    if (typeof sessionId !== 'string' || !SESSION_ID.test(sessionId) || mode === undefined) return json({ error: 'bad-request' }, 400)
    searchSwitch.set(sessionId, mode)
    return json(state(sessionId))
  }

  return { menu, prepare, switch: toggle }
}
