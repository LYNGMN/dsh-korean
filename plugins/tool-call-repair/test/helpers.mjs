import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply, inject } from '../index.js'
import { createStore } from '../learn.js'

/** A store in a throwaway folder; never the real ~/.dsh. */
export function tempStore(t, options = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'tool-arg-hints-'))
  t?.after?.(() => rmSync(dir, { recursive: true, force: true }))
  return createStore({ file: join(dir, 'dsh-tool-arg-hints', 'stats.json'), ...options })
}

/** A fake host: records listeners, prompt sections and commands. */
export function host({ config, store, now, locale = 'en', tools, sectionOrder = (name) => (name === 'TOOL_BASH' ? 1000 : undefined) } = {}) {
  // The DSH language setting, so results never depend on this machine's language.
  const settings = { describe: () => [{ ns: 'locale', value: { preference: locale } }] }
  const toolMap = tools instanceof Map ? tools : new Map(Object.entries(tools ?? {}))
  const toolsService = { get: (name) => toolMap.get(name) }
  const sections = []
  const listeners = {}
  const listenOptions = {}
  const commands = []
  const effects = []
  const allowedCtxProps = new Set(['effect', 'on', 'get', 'inject', ...(inject ?? [])])
  const rawCtx = {
    effect(run) {
      const dispose = run()
      if (typeof dispose === 'function') effects.push(dispose)
    },
    on(event, handler, options) {
      listeners[event] ??= []
      listeners[event].push(handler)
      listenOptions[event] = options
      return () => {}
    },
    get(key) {
      if (key === 'settings') return settings
      if (key === 'tools') return toolsService
      return undefined
    },
    inject(_names, callback) {
      callback({ commands: { register(command) { commands.push(command); return () => {} } } })
    },
    systemPrompt: {
      section(section) { sections.push(section) },
      getSectionOrder: sectionOrder
    }
  }
  // Mirror Cordis's inject guard: reading an un-injected service property throws.
  const ctx = new Proxy(rawCtx, {
    get(target, prop, receiver) {
      if (typeof prop === 'string' && !allowedCtxProps.has(prop)) {
        throw new Error(`cannot get property "${prop}" without inject`)
      }
      return Reflect.get(target, prop, receiver)
    }
  })
  apply(ctx, config, { store: store ?? createStore({ file: '/dev/null/never-written' }), now })
  return { sections, listeners, listenOptions, commands, dispose: () => effects.forEach((dispose) => dispose()) }
}

/** Run the post-execute waterfall the way the host does, ending in a plain accept. */
export function postExecute(h, exec, result, tail = () => Promise.resolve({ kind: 'accept' })) {
  const chain = h.listeners['tools/post-execute'] ?? []
  let index = -1
  const dispatch = () => {
    index += 1
    if (index >= chain.length) return tail()
    return chain[index](exec, result, dispatch)
  }
  return dispatch()
}

export function failure(message, code = 'INVALID_ARGS') {
  return Object.freeze({
    isError: true,
    error: { message, info: { name: 'Error', code } },
    content: [{ type: 'text', text: `Error: ${message}` }]
  })
}

export const SUCCESS = Object.freeze({ isError: false, value: { exitCode: 0 }, content: [{ type: 'text', text: 'ok' }] })

export async function collect(iterable) {
  const out = []
  for await (const chunk of iterable) out.push(chunk)
  return out
}
