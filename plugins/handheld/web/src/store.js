// App state in one object. Components read it with useStore() and rerender on
// any change; long lists keep cost down by memoizing per item (ItemView).
import { useEffect, useState } from 'preact/hooks'

const listeners = new Set()

export const state = {
  me: null,
  authExpired: false,
  socket: 'connecting',
  upstream: 'connecting',
  sessions: [],
  sessionsLoaded: false,
  workspaces: null,
  workspaceBySession: new Map(),
  pending: [],
  /** @type {Record<string, Feed>} */
  feeds: {},
  toasts: [],
  /** Titles of subagent conversations seen so far, by id: they are not in `sessions`. */
  subagentTitles: {},
}

/**
 * @typedef {object} Feed
 * @property {Array<object>} items     ascending by seq
 * @property {number | null} lastSeq   resume cursor
 * @property {boolean} synced          first items frame arrived
 * @property {boolean} hasMore         older history may exist
 * @property {boolean} loadingOlder
 * @property {object | null} plan       newest submitted plan, independent of the message window
 * @property {object | null} checklist  newest durable checklist
 * @property {{attemptId: string, text: string, reasoning: string, tool: string|null, ended: boolean} | null} stream
 */

export function feedOf(sessionId) {
  if (!state.feeds[sessionId]) {
    state.feeds[sessionId] = { items: [], lastSeq: null, synced: false, hasMore: true, loadingOlder: false, plan: null, checklist: null, stream: null, activity: null }
  }
  return state.feeds[sessionId]
}

let scheduled = false
let version = 0
export function update(mutate) {
  mutate(state)
  version += 1
  if (scheduled) return
  scheduled = true
  queueMicrotask(() => {
    scheduled = false
    for (const listener of [...listeners]) listener()
  })
}

export function useStore(select) {
  const [, force] = useState(0)
  const seen = version
  useEffect(() => {
    const listener = () => force((n) => n + 1)
    listeners.add(listener)
    // Effects run after paint; catch up on changes made before we subscribed.
    if (version !== seen) listener()
    return () => listeners.delete(listener)
  }, [])
  return select(state)
}

/** Merge items into a feed, dropping duplicates by seq. */
export function mergeItems(feed, items, { reset = false } = {}) {
  const bySeq = new Map((reset ? [] : feed.items).map((i) => [i.seq, i]))
  for (const item of items) {
    bySeq.set(item.seq, item)
    const plan = item.kind === 'plan' ? item : item.plan
    if (plan && plan.seq >= (feed.plan?.seq ?? -1)) feed.plan = plan
    if (item.kind === 'checklist' && item.seq >= (feed.checklist?.seq ?? -1)) feed.checklist = item
  }
  feed.items = [...bySeq.values()].sort((a, b) => a.seq - b.seq)
  const last = feed.items.at(-1)
  if (last && (feed.lastSeq === null || last.seq > feed.lastSeq || reset)) feed.lastSeq = last.seq
  if (reset && !last) feed.lastSeq = null
}

/** Drop copies whose durable user message has already arrived. */
export function pendingMessages(feed) {
  if (!feed.activity?.queue.length) return []
  const committed = new Set(feed.items.filter((item) => item.kind === 'user' && item.requestId).map((item) => item.requestId))
  return feed.activity.queue.filter((item) => !committed.has(item.requestId))
}

let toastId = 0
export function toast(message, { tone = 'info', ms = 4000 } = {}) {
  const id = ++toastId
  update((s) => { s.toasts = [...s.toasts, { id, message, tone }] })
  setTimeout(() => update((s) => { s.toasts = s.toasts.filter((t) => t.id !== id) }), ms)
}
