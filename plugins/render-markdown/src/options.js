/**
 * Feature toggle store for @dsh-korean/render-markdown.
 *
 * Persists per-feature enabled flags in localStorage so changes made on the
 * plugin detail page take effect immediately across open chats and previews
 * without restarting DSH.
 */
export const STORAGE_KEY = 'dsh-markdown:options'
export const OPTIONS_CHANGED_EVENT = 'dsh-markdown:options-changed'

export const FEATURES = Object.freeze(['footnote', 'mermaid', 'pathLinks', 'markdownCard'])
export const SCROLL_KEY = 'scrollNav'
export const SCROLL_MODES = Object.freeze(['off', 'auto', 'always'])

export const DEFAULT_OPTIONS = Object.freeze({
  footnote: true,
  mermaid: true,
  pathLinks: true,
  markdownCard: true,
  scrollNav: 'auto',
})

export function normalizeScrollMode(value) {
  if (value === 'off' || value === 'auto' || value === 'always') return value
  if (value === false) return 'off'
  return DEFAULT_OPTIONS.scrollNav
}

/** Normalize raw JSON/object into a frozen options record; unknown/missing fields use defaults. */
export function normalizeOptions(raw) {
  let source = raw
  if (typeof source === 'string') {
    try { source = JSON.parse(source) } catch { source = null }
  }
  const obj = source && typeof source === 'object' && !Array.isArray(source) ? source : {}
  const next = {}
  for (const key of FEATURES) {
    next[key] = typeof obj[key] === 'boolean' ? obj[key] : DEFAULT_OPTIONS[key]
  }
  next[SCROLL_KEY] = normalizeScrollMode(obj[SCROLL_KEY])
  return Object.freeze(next)
}

export function sameOptions(a, b) {
  return FEATURES.every((key) => a[key] === b[key]) && a[SCROLL_KEY] === b[SCROLL_KEY]
}

export function browserStorage(win = typeof window !== 'undefined' ? window : undefined) {
  try { return win?.localStorage ?? null } catch { return null }
}

/**
 * Create a reactive store backed by localStorage (optional in headless/unit tests).
 */
export function createOptionsStore(storage = browserStorage(), win = typeof window !== 'undefined' ? window : undefined) {
  const read = () => {
    try {
      return normalizeOptions(storage?.getItem?.(STORAGE_KEY) ?? null)
    } catch {
      return DEFAULT_OPTIONS
    }
  }

  let current = read()
  const listeners = new Set()

  const publish = (next) => {
    if (sameOptions(current, next)) return
    current = next
    for (const listener of listeners) listener()
  }

  const onStorage = (event) => {
    if (!event || event.key === null || event.key === STORAGE_KEY) publish(read())
  }
  if (typeof win?.addEventListener === 'function') {
    win.addEventListener('storage', onStorage)
  }

  return {
    get: () => current,
    isEnabled: (key) => (key === SCROLL_KEY ? current[SCROLL_KEY] !== 'off' : current[key] !== false),
    getScrollMode: () => current[SCROLL_KEY],
    set(key, value) {
      if (!FEATURES.includes(key) && key !== SCROLL_KEY) return current
      const normalized = key === SCROLL_KEY ? normalizeScrollMode(value) : Boolean(value)
      const next = normalizeOptions({ ...current, [key]: normalized })
      try {
        storage?.setItem?.(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // Storage may be unavailable or full; keep the in-memory toggle working.
      }
      publish(next)
      if (typeof win?.dispatchEvent === 'function' && typeof win?.CustomEvent === 'function') {
        try {
          win.dispatchEvent(new win.CustomEvent(OPTIONS_CHANGED_EVENT, { detail: next }))
        } catch {
          // Ignore environments that restrict CustomEvent dispatch.
        }
      }
      return next
    },
    toggle(key) {
      if (key === SCROLL_KEY) {
        return this.set(SCROLL_KEY, current[SCROLL_KEY] === 'off' ? 'auto' : 'off')
      }
      return this.set(key, !this.isEnabled(key))
    },
    refresh: () => publish(read()),
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    dispose() {
      if (typeof win?.removeEventListener === 'function') {
        win.removeEventListener('storage', onStorage)
      }
      listeners.clear()
    },
  }
}

/**
 * Mounts a DOM side-effect feature only while its toggle is enabled.
 * Turning the toggle off runs the cleanup immediately without restarting DSH.
 */
export function mountToggleFeature(store, key, start) {
  let dispose = null
  const sync = () => {
    const on = store.isEnabled(key)
    if (on && !dispose) {
      dispose = start() || null
    } else if (!on && dispose) {
      try { dispose() } finally { dispose = null }
    }
  }
  const off = store.subscribe(sync)
  sync()
  return () => {
    off()
    if (dispose) {
      try { dispose() } finally { dispose = null }
    }
  }
}

/**
 * Mounts the scroll navigation feature according to `scrollNav` ('off' | 'auto' | 'always').
 * Calls `controller.setMode(mode)` when switching between active modes, or cleans up when 'off'.
 */
export function mountScrollNavFeature(store, start) {
  let instance = null
  const teardown = () => {
    if (!instance) return
    try {
      if (typeof instance === 'function') instance()
      else instance.dispose?.()
    } finally {
      instance = null
    }
  }
  const sync = () => {
    const mode = store.getScrollMode()
    if (mode === 'off') {
      teardown()
      return
    }
    if (!instance) {
      instance = start(mode) || null
    } else if (typeof instance.setMode === 'function') {
      instance.setMode(mode)
    } else {
      teardown()
      instance = start(mode) || null
    }
  }
  const off = store.subscribe(sync)
  sync()
  return () => {
    off()
    teardown()
  }
}
