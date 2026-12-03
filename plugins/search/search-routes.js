import { COMMAND_NAME, DEFAULT_ENGINE, ENGINE_ALIASES, prepareCommand } from './search-tool.js'
import { AUTO_MODE, OFF_MODE } from './search-switch.js'

/**
 * Host routes behind the composer's search group and search button (client.js).
 *
 *   GET  /api/dsh-search/menu?sessionId=   which search lines exist, and that chat's search mode
 *   POST /api/dsh-search/prepare           { sessionId, command, args } → the message to send, or why not;
 *                                          `/search on`, `/search off` and a bare `/search` switch or report
 *                                          that chat instead ({ ok, state, text }, nothing to send)
 *   POST /api/dsh-search/switch            { sessionId, mode } → that chat on auto, off or one engine,
 *                                          with its state line (`text`) for the composer notice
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
/** The whole `/search` line that switches the chat, or reports it when empty. */
const SWITCH_WORDS = Object.freeze(['', 'on', 'off'])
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

  /** The chat's state in a sentence: on with its engine, or off and how to turn it back on. */
  const stateText = (current) => (current.on
    ? t('stateOn', { engine: current.mode === DEFAULT_ENGINE ? t('autoName') : current.title ?? current.mode })
    : t('stateOff'))

  const switchLine = (sessionId, word) => {
    if (word === OFF_MODE) searchSwitch.set(sessionId, OFF_MODE)
    else if (word === 'on') searchSwitch.turnOn(sessionId)
    const current = state(sessionId)
    return json({ ok: true, state: current, text: stateText(current) })
  }

  const prepare = async (request) => {
    const { sessionId, command, args } = await readBody(request)
    if (typeof sessionId !== 'string' || !SESSION_ID.test(sessionId)) return json({ error: 'bad-session' }, 400)
    if (typeof command !== 'string' || typeof args !== 'string' || args.length > MAX_ARGS) return json({ error: 'bad-request' }, 400)
    const word = args.trim().toLowerCase()
    if (command === COMMAND_NAME && SWITCH_WORDS.includes(word)) return switchLine(sessionId, word)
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
    const current = state(sessionId)
    return json({ ...current, text: stateText(current) })
  }

  return { menu, prepare, switch: toggle }
}
