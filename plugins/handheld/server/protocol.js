// Phone <-> gateway protocol, version 1. The PWA depends on this file's shapes
// only; nothing here mirrors DSH wire names. Bump PROTOCOL_VERSION on any
// incompatible change and keep the PWA and gateway in one release.

export const PROTOCOL_VERSION = 1

/** Mount point of the PWA and its API on the gateway origin. */
export const BASE_PATH = '/h'
export const LIVE_PATH = `${BASE_PATH}/live`
export const API_PATH = `${BASE_PATH}/api`

/** Seconds between client pings; the server drops a socket silent for 3 intervals. */
export const PING_INTERVAL_SECONDS = 25

/** Largest live frame the server sends; longer history goes out in several frames. */
export const MAX_FRAME_BYTES = 64 * 1024

/** Streaming text is coalesced and flushed at most this often. */
export const STREAM_FLUSH_MS = 100

/**
 * Item kinds the gateway produces from Host history (`items` frames, history pages):
 *   user       { text, images: number, requestId?: string }
 *   assistant  { turn, text, reasoning? }
 *   tool       { callId, name, title, input?, diffs?: Diff[] }      a tool call was made
 *   toolResult { callId, isError, output, truncated?, diffs?: Diff[] } its result (pairs by callId)
 *   turn       { phase: 'start'|'end', turn, outcome? }
 *   approval   { phase: 'asked', id, tool, reason? } | { phase: 'decided', id, decision }
 *   changes    { turn }                                            files changed during that turn
 *   plan       { markdown }                                       submitted plan
 *   checklist  { todos: { content, status }[] }                    durable plan checklist
 *   title      { title }                                           session renamed
 *   other      { type }                     unknown Host event, shown as a quiet marker
 * Every item has { seq, time, kind }. `seq` is the Host's durable per-session
 * sequence, so it is also the resume cursor.
 *
 * Diff: { path, oldText: string|null, newText: string }  (whole file text before/after; null = new file)
 *
 * Live frames, server -> client:
 *   welcome  { v, upstream, email }
 *   status   { upstream: 'connected'|'connecting'|'down', detail? }
 *   sessions { rows: SessionRow[] }                         full list, sent on change
 *   workspaces { items: Workspace[] }
 *   items    { sessionId, items: Item[], reset: boolean, more: boolean, hasOlder?: boolean }
 *            ascending; reset=true replaces what the phone holds; more=true means another frame follows;
 *            hasOlder=false means nothing exists before these items (on resync frames)
 *   history  { sessionId, items: Item[], hasMore: boolean }     reply to an older page request (REST)
 *   stream   { sessionId, attemptId, text, reasoning }        provisional full text of the reply in progress
 *   activity { sessionId, activity: { cursor, running, queue: [{ id, requestId?, placement, text, attachments }] } }
 *   streamEnd{ sessionId, attemptId, committedSeq?: number|null }
 *   pending  { items: Pending[] }                             every unanswered approval/question
 *   pong     { at }
 *   error    { code, message }
 * Live frames, client -> server:
 *   hello    { v, watch: { [sessionId]: lastSeq|null } }
 *   watch    { sessionId, since: number|null }
 *   unwatch  { sessionId }
 *   ping     { at }
 *
 * SessionRow: { id, title, cwd, running, blank, updatedAt }
 * Workspace:  { id, title, path, sessionIds: string[] }
 * Fork:       POST /sessions/:id/fork { atSeq } -> { sessionId }, atSeq is inclusive
 * Plan:       GET /sessions/:id/plan -> { plan: Item|null, checklist: Item|null }
 * Queue:      a waiting message is an `activity.queue` entry. REST: POST /sessions/:id/queue/:itemId
 *             { action: 'steer' | 'remove' | 'edit', text? } -> { ok, activity? }. `steer` only works while the
 *             agent runs; 409 `queue/gone` when DSH already started the message, 409 `queue/steer-unavailable`.
 * Model:      GET /sessions/:id/model -> { groups: { id, name, models: { id, name }[] }[], current: ModelChoice|null }
 *             POST /sessions/:id/model ModelChoice -> { current: ModelChoice|null }
 * ModelChoice: { provider, model }
 * Subagent:   { id, title, mode: 'one-shot'|'continuable'|'unknown', state: 'running'|'done'|'stopped'|'idle', createdAt }
 *             `id` is opaque and works wherever a session id is read (watch, history); a subagent
 *             conversation is view-only, so prompt and cancel refuse it. REST: GET /sessions/:id/subagents
 * Command:    { name, description, hint? }   a slash command of a session, without the leading slash.
 *             REST: GET /sessions/:id/commands, POST /sessions/:id/command { line } -> { ran, ok?, text? }
 *             (`ran: false`: DSH knows no such command)
 * Pending:    { id, sessionId, kind: 'approval', tool?, reason?, reasons?, callId?, at }   callId pairs with the `tool` item;
 *             `reasons` is the reason per language (`{ en, ko, zh }`) when DSH sent one
 *           | { id, sessionId, kind: 'question', questions: Question[], at }
 * Question:   { id, question, header?, detail?, options?: string[], multiSelect: boolean, review? }
 *             `review: { approve, revise }` marks a plan review: `detail` is the plan (markdown) and the answer
 *             selects one of the two option values; `revise` may carry the person's feedback as `custom`
 * Stages:     { facts: GitFacts, todos: Array<{ content, status }>|null }   the session's Git work stage, read-only.
 *             REST: GET /sessions/:id/stages. GitFacts is { repo: false } or { repo: true, folder, branch, base, isBase,
 *             changes, ahead, upstream, unpushed, hadCommits, headTime, pr, prError, tag }; web/src/lib/stages.js
 *             turns it into six stages (same file as plugins/view-stages/src/stages.js)
 * Settings:   { notifyTurnEnd: boolean, lang: 'ko'|'en'|'ja'|'zh-CN'|'zh-TW' }   lang words the notifications
 */

export const UPSTREAM = Object.freeze({ connected: 'connected', connecting: 'connecting', down: 'down' })
