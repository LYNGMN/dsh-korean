// DSH 테마(밝음·어두움, 사용자 테마 토큰, 글꼴)를 지켜보다가 바뀌면 알린다. 모든 블록이 하나를 같이 쓴다.
import { paletteKey, readPalette } from './theme.js'

export function createPaletteStore(win = window) {
  const doc = win.document
  let current = null
  let key = ''
  const listeners = new Set()
  let observer = null
  let media = null

  const compute = () => {
    const body = doc.body
    if (!body) return readPalette(() => '', false, '')
    const style = win.getComputedStyle(body)
    const dark = body.hasAttribute('data-ds-dark-theme')
    return readPalette(name => style.getPropertyValue(name), dark, style.fontFamily)
  }

  const refresh = () => {
    const next = compute()
    const nextKey = paletteKey(next)
    if (nextKey === key) return
    current = next
    key = nextKey
    for (const fn of listeners) fn()
  }

  let frame = 0
  const schedule = () => {
    if (frame) return
    frame = win.requestAnimationFrame(() => { frame = 0; refresh() })
  }

  const start = () => {
    observer = new win.MutationObserver(schedule)
    const opts = { attributes: true, attributeFilter: ['data-ds-dark-theme', 'style', 'class', 'data-ds-theme-source', 'data-theme'] }
    observer.observe(doc.documentElement, opts)
    if (doc.body) observer.observe(doc.body, opts)
    // 사용자 테마 토큰은 <style> 교체로 바뀌므로 head도 본다.
    if (doc.head) observer.observe(doc.head, { childList: true, subtree: true, characterData: true })
    media = win.matchMedia?.('(prefers-color-scheme: dark)')
    media?.addEventListener?.('change', schedule)
  }
  const stop = () => {
    observer?.disconnect()
    observer = null
    media?.removeEventListener?.('change', schedule)
    media = null
    if (frame) win.cancelAnimationFrame(frame)
    frame = 0
  }

  return {
    getSnapshot() {
      if (!current) { current = compute(); key = paletteKey(current) }
      return current
    },
    subscribe(fn) {
      listeners.add(fn)
      if (listeners.size === 1) start()
      return () => {
        listeners.delete(fn)
        if (listeners.size === 0) stop()
      }
    },
    refresh,
  }
}
