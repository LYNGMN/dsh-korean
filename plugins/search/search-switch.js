import { AsyncLocalStorage } from 'node:async_hooks'

/**
 * Search per chat: the composer's search button (client.js), `/search off` and
 * `/search on` pick, for one session, how its web searches run.
 *
 *   auto      the default: web_search uses the engine set for DSH (this
 *             bundle's automatic engine unless the profile picked another)
 *   <engine>  web_search in that chat uses this engine (`naver`, `korea`, …)
 *   off       web_search, engine_search, exa_search and brave_search are taken
 *             from that chat's agent; web_fetch stays, so a page the user
 *             names can still be read
 *
 * An engine is applied by an agent-scoped `web_search` that shadows DSH's own
 * one: it runs DSH's tool unchanged (same arguments, same card in the chat)
 * inside `pinnedEngine`, and this bundle's web_search providers then hand the
 * search to that engine. So it works while DSH's web search engine is one of
 * this bundle's (the default); with another one the pin has no effect.
 *
 * The state lives in memory only: every chat starts on auto, and a DSH
 * restart puts every chat back on auto. When DSH recreates a session's agent
 * (resume, clear, compaction) the state is applied to the new one.
 */
export const SEARCH_TOOLS = Object.freeze(['web_search', 'engine_search', 'exa_search', 'brave_search'])
export const AUTO_MODE = 'auto'
export const OFF_MODE = 'off'

/** The engine a chat pinned, for the duration of one web_search call. */
export const pinnedEngine = new AsyncLocalStorage()

/**
 * @param {{ getAgent: (sessionId: string) => any, getWebSearch: () => any, tools?: readonly string[], log?: { warn?: Function } }} options
 */
export function createSearchModes({ getAgent, getWebSearch, tools = SEARCH_TOOLS, log } = {}) {
  /** sessionId → { mode, disposers } for every chat not on auto. */
  const chats = new Map()
  /** sessionId → the mode a chat had when search was turned off, for `/search on`. */
  const beforeOff = new Map()

  const lift = (disposers) => {
    for (const dispose of disposers ?? []) {
      try {
        dispose()
      } catch {
        // Already gone with the agent's scope.
      }
    }
  }

  /** Deny each tool on its own: restrict throws on a name no plugin registered (Exa or Brave without a key). */
  const turnOff = (agent) => {
    if (typeof agent?.ctx?.tools?.restrict !== 'function') return []
    const disposers = []
    for (const name of tools) {
      try {
        const dispose = agent.ctx.tools.restrict({ deny: [name] })
        if (typeof dispose === 'function') disposers.push(dispose)
      } catch {
        // Not registered for this agent; nothing to turn off.
      }
    }
    return disposers
  }

  /** Shadow DSH's web_search in this agent with the same tool run under the pinned engine. */
  const pin = (agent, engine) => {
    if (typeof agent?.ctx?.tools?.register !== 'function') return []
    let shared
    try {
      shared = getWebSearch()
    } catch {
      shared = undefined
    }
    if (typeof shared?.execute !== 'function') {
      log?.warn?.('search: DSH web_search is not registered, so a chat engine cannot be applied')
      return []
    }
    try {
      const dispose = agent.ctx.tools.register({
        ...shared,
        execute: (args, exec) => pinnedEngine.run(engine, () => shared.execute(args, exec))
      })
      return typeof dispose === 'function' ? [dispose] : []
    } catch (error) {
      log?.warn?.(`search: could not apply the chat engine "${engine}": ${error?.message ?? error}`)
      return []
    }
  }

  const applyTo = (agent, mode) => {
    if (agent === undefined || agent === null) return []
    return mode === OFF_MODE ? turnOff(agent) : pin(agent, mode)
  }

  const agentOf = (sessionId) => {
    try {
      return getAgent(sessionId)
    } catch {
      return undefined
    }
  }

  const set = (sessionId, mode) => {
    const current = chats.get(sessionId)
    const previous = current?.mode ?? AUTO_MODE
    if (previous === mode) return mode
    if (mode === OFF_MODE) beforeOff.set(sessionId, previous)
    else beforeOff.delete(sessionId)
    lift(current?.disposers)
    chats.delete(sessionId)
    if (mode === AUTO_MODE) return mode
    // A chat with no live agent yet gets its state when the agent is created.
    chats.set(sessionId, { mode, disposers: applyTo(agentOf(sessionId), mode) })
    return mode
  }

  return {
    modeOf: (sessionId) => chats.get(sessionId)?.mode ?? AUTO_MODE,
    isOn: (sessionId) => chats.get(sessionId)?.mode !== OFF_MODE,
    /** Set one chat to auto, off or an engine id (already checked by the caller); returns the new mode. */
    set,
    /** Turn an off chat back on to the mode it had before (auto when unknown); an on chat stays as it is. */
    turnOn(sessionId) {
      const mode = chats.get(sessionId)?.mode ?? AUTO_MODE
      return mode === OFF_MODE ? set(sessionId, beforeOff.get(sessionId) ?? AUTO_MODE) : mode
    },
    /** Re-apply a chat's state to its new agent (the `agent/created` event). */
    attach(agent) {
      const sessionId = agent?.id
      const current = typeof sessionId === 'string' ? chats.get(sessionId) : undefined
      if (current === undefined) return
      lift(current.disposers)
      current.disposers = applyTo(agent, current.mode)
      if (current.disposers.length === 0) log?.warn?.(`search: could not apply "${current.mode}" to the new agent of ${sessionId}`)
    }
  }
}
