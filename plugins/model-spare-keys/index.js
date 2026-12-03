import { createHash } from 'node:crypto'
import {
  activeSlot, classifyFailure, describeSlots, discoverProviders, firstSlot, isVisibleChunk, nextUsableSlot, normalizeOptions
} from './failover-core.js'
import { createText, registerLocalized } from './host-locale.js'

/**
 * Model-key failover for DSH model providers.
 *
 * Every provider that authenticates with a named key (`apiKeyEnv`) is found
 * from the adapter's configurable-provider directory and the Host's settings,
 * so a provider added later needs no change here. This includes the official
 * DeepSeek single connection as well as the pi-ai provider map.
 * For a provider whose key reference is `ACME_API_KEY`, spare keys live in
 * `ACME_API_KEY_2` … `ACME_API_KEY_5` and `ACME_API_KEY_1` keeps a copy of the
 * key typed on the Models page. The provider's own reference always keeps that
 * typed key: the key in use is kept in `ACME_ACTIVE_KEY`, and the credential
 * seam answers the provider's lookup of `ACME_API_KEY` with it. A failover
 * therefore never rewrites the main key the user typed.
 *
 * When the upstream rejects the key in use before any output, the `llm/stream`
 * hook writes the next usable key to the active reference and sends the SAME
 * request again through the same provider.
 *
 * A rate-limited key only rests for a short while; a rejected or exhausted key
 * rests much longer. Rest state is kept in memory, never on disk.
 *
 * Self-contained by design: linked profile packages cannot import the
 * installation's @deepseek-ai/* packages, so this file uses only the services
 * the Host exposes on the plugin context.
 *
 * Command descriptions, hints and results follow the DSH language
 * (host-locale.js); the `/model-keys` command is registered again when it changes.
 */

// The model service is the one hard dependency. Settings, credentials and
// commands are looked up through ctx.get / ctx.inject so the plugin still
// activates in a composition that does not mount them.
export const inject = ['llm']

const DISCOVERY_TTL_MS = 3000

/**
 * The Host's original `credentials.resolve`, kept on the service under this
 * symbol so this plugin's own reads bypass the active-key redirection.
 */
const ORIGINAL_RESOLVE = Symbol.for('@dsh-korean/model-spare-keys/original-resolve')

function toError(message, code) {
  const error = new Error(message)
  error.code = code
  return error
}

function fingerprint(value) {
  return createHash('sha256').update(value).digest('hex').slice(0, 16)
}

async function resolveKey(ctx, ref) {
  if (typeof ref !== 'string' || ref.length === 0) return undefined
  const credentials = ctx.get('credentials')
  if (credentials !== undefined) {
    try {
      // Read the stored layer, never the redirection installed below: this
      // plugin must see the main key and slot values exactly as they are.
      const original = credentials[ORIGINAL_RESOLVE]
      const hit = original !== undefined ? await original(ref) : await credentials.resolve(ref)
      if (typeof hit?.value === 'string' && hit.value.trim() !== '') return hit.value.trim()
    } catch {
      // A broken store falls through to the environment.
    }
  }
  const launchEnvironment = ctx.get('launchEnvironment')
  const fromEnvironment = launchEnvironment?.get?.(ref)?.value ?? process.env[ref]
  return typeof fromEnvironment === 'string' && fromEnvironment.trim() !== '' ? fromEnvironment.trim() : undefined
}

async function storeKey(ctx, ref, value) {
  const credentials = ctx.get('credentials')
  if (credentials === undefined) throw toError('credential service is unavailable', 'MISSING_CREDENTIAL')
  if (typeof value !== 'string' || value.length === 0) {
    await credentials.unset?.(ref)
    return
  }
  await credentials.set(ref, value)
}

/** Read every slot for one provider, in order. */
async function readSlots(ctx, provider) {
  const values = []
  for (const slot of provider.keySlots) values.push(await resolveKey(ctx, slot))
  return values
}

/**
 * The failover runtime: provider discovery, rest bookkeeping, and the key
 * operations the hook and the commands share.
 */
function createRuntime(ctx, options, now = () => Date.now()) {
  let cache
  /** route → Map(slot index → { until, print }) */
  const resting = new Map()
  /** provider key reference → the key the provider must use when it is a spare */
  const activeKeys = new Map()

  function providers() {
    if (cache !== undefined && now() - cache.at < DISCOVERY_TTL_MS) return cache.value
    let descriptors = []
    try {
      descriptors = ctx.get('settings')?.describe?.() ?? []
    } catch {
      // Settings may still be starting; keep the last good answer.
      if (cache !== undefined) return cache.value
    }
    let directory = []
    try {
      // The route, settings address, and display name each adapter declares.
      // This is what brings in a single-connection family such as the official
      // DeepSeek route, whose settings section has no `providers` map.
      directory = ctx.llm?.listConfigurableProviders?.() ?? []
    } catch {
      // A composition without the directory falls back to the settings maps.
    }
    cache = { at: now(), value: discoverProviders(descriptors, options, directory) }
    return cache.value
  }

  function restTest(provider, values) {
    const marks = resting.get(provider.provider)
    const restingPrints = new Set()
    if (marks !== undefined) {
      for (const [slotIdx, mark] of marks.entries()) {
        if (mark.until <= now() || typeof values[slotIdx] !== 'string' || mark.print !== fingerprint(values[slotIdx])) {
          marks.delete(slotIdx)
        } else {
          restingPrints.add(mark.print)
        }
      }
    }
    return (index) => {
      const value = values[index]
      if (typeof value !== 'string' || value.length === 0) return false
      return restingPrints.has(fingerprint(value))
    }
  }

  function rest(provider, index, value, reason) {
    if (index < 0) return
    const duration = reason === 'rate-limit' ? options.rateLimitCooldownMs : options.rejectedCooldownMs
    if (!resting.has(provider.provider)) resting.set(provider.provider, new Map())
    resting.get(provider.provider).set(index, { until: now() + duration, print: fingerprint(value) })
  }

  /** Remember which key the provider must use for this reference. */
  function remember(provider, active, main) {
    if (typeof active === 'string' && active.length > 0 && active !== main) {
      activeKeys.set(provider.keyRef, active)
    } else {
      activeKeys.delete(provider.keyRef)
    }
  }

  /** Forget the redirection for one provider, e.g. after a failed read. */
  function clear(provider) {
    activeKeys.delete(provider.keyRef)
  }

  /** Write a reference only when its stored value actually changes. */
  async function ensureKey(context, ref, current, desired) {
    if (typeof desired !== 'string' || desired.length === 0 || desired === current) return
    await storeKey(context, ref, desired)
  }

  /**
   * Bring one provider's keys into a consistent state and report it.
   *
   * The provider's own reference always keeps the key typed on the Models
   * page. The key in use lives in its `activeRef`; the credential seam is
   * redirected for that one reference, so a failover never rewrites the main
   * key. Nothing is written for a provider that has no spare key.
   */
  async function sync(provider) {
    const values = await readSlots(ctx, provider)
    let main = await resolveKey(ctx, provider.keyRef)
    let active = await resolveKey(ctx, provider.activeRef)
    let persistedActive = active
    const hasSpare = values.slice(1).some((value) => typeof value === 'string' && value.length > 0)

    if (!hasSpare) {
      clear(provider)
      return { values, active: main, enabled: false }
    }

    // Repair the earlier layout that wrote the key in use into the provider's
    // own reference. The key the user typed survives in slot 1, and the key
    // that was in use becomes the active key, so the running session keeps
    // working while the main field returns to its own value.
    if (main !== undefined && values[0] !== undefined && values[0] !== main
        && activeSlot(values, main) > 0 && (activeSlot(values, active) < 0 || active === main)) {
      const inUse = main
      const typed = values[0]
      await ensureKey(ctx, provider.keyRef, main, typed)
      main = typed
      values[0] = typed
      active = inUse
      await ensureKey(ctx, provider.activeRef, persistedActive, inUse)
      persistedActive = inUse
    }

    if (main === undefined) {
      // A provider can run on spare keys alone; do not invent a main key.
      if (activeSlot(values, active) < 0) active = values[firstSlot(values)]
      await ensureKey(ctx, provider.activeRef, persistedActive, active)
    } else if (values[0] !== main) {
      // The user typed a new main key on the Models page. Slot 1 follows it
      // and the new key becomes the one in use.
      await ensureKey(ctx, provider.keySlots[0], values[0], main)
      values[0] = main
      active = main
      await ensureKey(ctx, provider.activeRef, persistedActive, main)
    } else if (activeSlot(values, active) < 0) {
      // No saved active key, or it is no longer configured: use the main key.
      active = main
      await ensureKey(ctx, provider.activeRef, persistedActive, main)
    }

    remember(provider, active, main)
    return { values, active, enabled: true }
  }

  /** Make the key in `index` the one the provider uses. */
  async function use(provider, values, index, main) {
    const next = values[index]
    if (typeof next !== 'string' || next.length === 0) {
      throw toError(`slot ${index + 1} holds no key`, 'MISSING_KEY')
    }
    await storeKey(ctx, provider.activeRef, next)
    const currentMain = main !== undefined ? main : await resolveKey(ctx, provider.keyRef)
    remember(provider, next, currentMain)
    return next
  }

  /**
   * After `failedKey` failed for `reason`, move the provider to another key.
   * The provider's main reference is never touched.
   * @returns whether the request is worth sending again, the slot numbers
   *   (1-based, never key values) it moved between, and the key now in use.
   */
  async function failover(provider, failedKey, reason) {
    const values = await readSlots(ctx, provider)
    const main = await resolveKey(ctx, provider.keyRef)
    const active = await resolveKey(ctx, provider.activeRef)
    const failedIndex = activeSlot(values, failedKey)
    rest(provider, failedIndex, failedKey, reason)
    const isResting = restTest(provider, values)
    const from = failedIndex + 1
    // Another request already moved this provider on: just use its choice.
    const movedOn = activeSlot(values, active)
    if (active !== undefined && active !== failedKey && movedOn >= 0 && !isResting(movedOn)) {
      remember(provider, active, main)
      return { again: true, from, to: movedOn + 1, key: active }
    }
    const next = nextUsableSlot(values, failedIndex, isResting)
    if (next < 0) {
      const configured = values.filter((value) => typeof value === 'string' && value.length > 0).length
      return { again: false, from, to: 0, configured }
    }
    const key = await use(provider, values, next, main)
    return { again: true, from, to: next + 1, key }
  }

  async function describe(provider) {
    const { values, active } = await sync(provider)
    return {
      route: provider.provider,
      displayName: provider.displayName,
      keyRef: provider.keyRef,
      activeRef: provider.activeRef,
      slots: describeSlots(provider.keySlots, values, active, restTest(provider, values))
    }
  }

  return {
    providers,
    sync,
    failover,
    describe,
    restTest,
    use,
    clear,
    activeKey: (ref) => activeKeys.get(ref),
    forget: (provider) => resting.delete(provider.provider),
    invalidate: () => { cache = undefined }
  }
}

/**
 * Answer the provider's lookup of its own key reference with the key in use.
 *
 * The Models page writes and reads the provider's reference directly, so it
 * keeps showing the key the user typed. Only the adapter's `resolve` sees the
 * active spare. This is the one seam that does not require rewriting either
 * the settings document or the stored main key on every failover.
 *
 * `ctx.get` is strict: while the credential service is still starting it
 * answers `undefined`. Installing once at plugin start therefore could leave
 * the redirection missing for the whole run, and a failover would then record
 * a spare key the adapter never sees. `ensure()` is called again before every
 * managed request, and also follows a credential service that was replaced.
 */
function createActiveResolution(ctx, runtime, journal) {
  /** { credentials, wrapper, original } of the installed redirection. */
  let installed

  function restore() {
    if (installed === undefined) return
    const { credentials, wrapper, original } = installed
    if (credentials.resolve === wrapper) credentials.resolve = original
    if (credentials[ORIGINAL_RESOLVE] === original) delete credentials[ORIGINAL_RESOLVE]
    installed = undefined
  }

  function current() {
    let service
    try {
      service = ctx.get('credentials')
    } catch {
      return undefined
    }
    if (service === undefined || typeof service.resolve !== 'function') return undefined
    // `ctx.get` returns Cordis's tracing proxy. The proxy's set trap writes to
    // a transient shadow, so the method is replaced on the original service the
    // adapter receives through its own lookup.
    return service[Symbol.for('cordis.original')] ?? service
  }

  function isInstalled() {
    const credentials = current()
    return credentials !== undefined && installed?.credentials === credentials && credentials.resolve === installed.wrapper
  }

  function ensure() {
    if (isInstalled()) return true
    const credentials = current()
    if (credentials === undefined) return false
    restore()
    const prototype = Object.getPrototypeOf(credentials)
    const previous = credentials[ORIGINAL_RESOLVE]
    // Re-base on the provider's own method, not on a wrapper left by an earlier
    // load of this plugin, so a reload cannot stack two redirections.
    const base = typeof prototype?.resolve === 'function'
      ? prototype.resolve
      : typeof previous === 'function' ? previous : credentials.resolve
    const original = base.bind(credentials)
    const wrapper = async (ref) => {
      const active = runtime.activeKey(ref)
      if (active !== undefined) return { value: active, source: 'file' }
      return original(ref)
    }
    try {
      credentials[ORIGINAL_RESOLVE] = original
      credentials.resolve = wrapper
    } catch (error) {
      delete credentials[ORIGINAL_RESOLVE]
      journal.note('-', 'redirect-failed', errorText(error), 'warn')
      return false
    }
    if (credentials.resolve !== wrapper) {
      // A frozen or proxied service silently refused the assignment.
      delete credentials[ORIGINAL_RESOLVE]
      journal.note('-', 'redirect-refused', 'credentials.resolve could not be replaced', 'warn')
      return false
    }
    installed = { credentials, wrapper, original }
    journal.note('-', 'redirect-installed', '', 'info')
    return true
  }

  ctx.effect(() => restore, 'model-key-failover: active key resolution')
  ensure()
  return { ensure, isInstalled }
}

/** Error text for the journal. Key values never reach it: errors here come from the stores, not the upstream. */
function errorText(error) {
  const text = error instanceof Error ? `${error.code ?? error.name}: ${error.message}` : String(error)
  return text.length > 200 ? `${text.slice(0, 200)}…` : text
}

/**
 * A small in-memory record of what the failover decided, so a failover that
 * did not happen can be explained afterwards (`/model-keys log`). Entries name
 * routes, slot numbers and failure classes only — never key values.
 */
function createJournal(ctx, limit = 50, now = () => Date.now()) {
  const entries = []
  const once = new Set()
  function note(route, event, detail = '', level = 'info') {
    entries.push({ at: now(), route, event, detail })
    if (entries.length > limit) entries.splice(0, entries.length - limit)
    try {
      const logger = ctx.logger
      const line = `model-key-failover: ${route} ${event}${detail === '' ? '' : ` — ${detail}`}`
      if (level === 'warn') logger?.warn?.(line)
      else logger?.info?.(line)
    } catch {
      // Logging must never break a model request.
    }
  }
  return {
    note,
    /** Record an event only the first time for this route, e.g. a route that is passed through. */
    noteOnce(route, event, detail, level) {
      const key = `${route}\u0000${event}`
      if (once.has(key)) return
      once.add(key)
      note(route, event, detail, level)
    },
    list: (route) => entries.filter((entry) => route === undefined || entry.route === route || entry.route === '-')
  }
}

/**
 * Register the failover hook. The first attempt uses the wrapped `next()`.
 * A retry calls the model service again for the same provider, because a
 * waterfall `next()` may be called only once; that call passes through this
 * hook again, which is what handles a second failing key.
 */
function installHook(ctx, runtime, resolution, journal, text) {
  const attemptsByOptions = new WeakMap()
  const handler = async function* failoverStream(options, next) {
    // The waterfall calls listeners with the emitting model service as `this`.
    // A retry goes back through that same service, so a request raised in
    // another isolate (the hook is global) is never re-sent elsewhere.
    const llm = typeof this?.stream === 'function' ? this : ctx.llm
    const route = typeof options?.provider === 'string' ? options.provider : ''
    const provider = runtime.providers().get(route)
    if (provider === undefined) {
      if (route !== '') journal.noteOnce(route, 'not-managed', 'no named key (apiKeyEnv) was found for this route')
      yield* next()
      return
    }
    journal.noteOnce(route, 'hook-active', `key ${provider.keyRef}`)
    resolution.ensure()
    let state
    try {
      state = await runtime.sync(provider)
    } catch (error) {
      journal.note(route, 'sync-error', errorText(error), 'warn')
      runtime.clear(provider)
      state = { enabled: false }
    }
    if (!state.enabled) {
      journal.noteOnce(route, 'no-spare-key', 'no spare key is configured; requests pass through')
      yield* next()
      return
    }

    // A resting key is not worth a request while another key is free.
    const isResting = runtime.restTest(provider, state.values)
    if (isResting(activeSlot(state.values, state.active))) {
      const free = nextUsableSlot(state.values, activeSlot(state.values, state.active), isResting)
      if (free >= 0) state.active = await runtime.use(provider, state.values, free)
    }
    const usedKey = state.active

    const buffered = []
    let bufferedBytes = 0
    const MAX_BUFFERED_CHUNKS = 512
    const MAX_BUFFERED_BYTES = 512 * 1024
    let visible = false
    let terminal
    let failed
    try {
      for await (const chunk of next()) {
        if (visible) {
          yield chunk
          continue
        }
        if (isVisibleChunk(chunk)) {
          visible = true
          for (const held of buffered) yield held
          buffered.length = 0
          yield chunk
          continue
        }
        if (chunk?.type === 'finish') {
          terminal = chunk
          break
        }
        if (buffered.length < MAX_BUFFERED_CHUNKS && bufferedBytes < MAX_BUFFERED_BYTES) {
          buffered.push(chunk)
          bufferedBytes += JSON.stringify(chunk)?.length ?? 64
        }
      }
    } catch (error) {
      if (visible) throw error
      failed = error
    }

    if (visible) {
      if (terminal !== undefined) yield terminal
      return
    }

    const reason = failed !== undefined
      ? classifyFailure({ kind: 'error', failure: { code: failed.code, message: failed.message } })
      : classifyFailure(terminal?.reason)
    const giveUp = function* () {
      if (failed !== undefined) throw failed
      for (const held of buffered) yield held
      if (terminal !== undefined) yield terminal
    }
    if (reason === undefined || reason === 'network') {
      yield* giveUp()
      return
    }
    const failedSlot = activeSlot(state.values, usedKey) + 1
    journal.note(route, 'key-failed', `slot ${failedSlot || '?'} (${reason})`, 'warn')

    // Only a failover the adapter will actually see is worth a retry.
    if (!resolution.ensure()) {
      journal.note(route, 'redirect-missing', 'the credential service could not be redirected; not switching', 'warn')
      yield* annotated(giveUp(), text('redirectMissing', { name: provider.displayName }))
      return
    }
    let outcome
    try {
      outcome = await runtime.failover(provider, usedKey, reason)
    } catch (error) {
      journal.note(route, 'failover-error', errorText(error), 'warn')
      yield* annotated(giveUp(), text('failoverError', { name: provider.displayName }))
      return
    }
    if (!outcome.again) {
      journal.note(route, 'no-other-key', `${outcome.configured} key(s) configured, none free`, 'warn')
      yield* annotated(giveUp(), text('allKeysFailed', { name: provider.displayName, count: outcome.configured }))
      return
    }
    // Check the switch through the same seam the adapter reads.
    let seen
    try {
      seen = (await ctx.get('credentials')?.resolve?.(provider.keyRef))?.value
    } catch (error) {
      seen = undefined
      journal.note(route, 'verify-error', errorText(error), 'warn')
    }
    if (seen !== outcome.key) {
      journal.note(route, 'redirect-ineffective', `slot ${outcome.to} was chosen, but the adapter would still read another key`, 'warn')
      yield* annotated(giveUp(), text('redirectMissing', { name: provider.displayName }))
      return
    }
    journal.note(route, 'switched', `slot ${outcome.from || '?'} → slot ${outcome.to}`, 'info')
    const tracker = (options !== null && typeof options === 'object') ? (attemptsByOptions.get(options) ?? { count: 0, prints: new Set() }) : null
    if (tracker !== null) {
      tracker.prints.add(fingerprint(usedKey))
      tracker.count += 1
      attemptsByOptions.set(options, tracker)
      if (tracker.count >= state.values.length || tracker.prints.has(fingerprint(outcome.key))) {
        journal.note(route, 'loop-guard', 'stopped failover loop for repeated or exhausted keys', 'warn')
        yield* annotated(giveUp(), text('allKeysFailed', { name: provider.displayName, count: state.values.filter((v) => typeof v === 'string' && v.length > 0).length }))
        return
      }
    }
    yield* llm.stream(options)
  }

  ctx.effect(() => ctx.on('llm/stream', handler, { global: true }), 'model-key-failover: llm/stream hook')
}

/**
 * Pass a given-up stream through, adding why no spare key took over to the
 * terminal failure message. The failure code is kept, so DSH's own handling of
 * the error does not change.
 */
function* annotated(chunks, note) {
  for (const chunk of chunks) {
    if (chunk?.type === 'finish' && chunk.reason?.kind === 'error' && chunk.reason.failure !== undefined) {
      const failure = chunk.reason.failure
      yield { ...chunk, reason: { ...chunk.reason, failure: { ...failure, message: `${failure.message ?? ''}\n\n${note}` } } }
    } else {
      yield chunk
    }
  }
}

/** User-facing command text, by DSH language. Key values never appear here. */
export const TEXT = Object.freeze({
  en: {
    commandDescription: 'Model spare keys: status, next, sync, log, set, describe',
    commandHint: '<status|next|sync|log|set|describe> [provider]',
    unknownSubcommand: 'Unknown sub-command "{sub}". Use one of:\n{list}',
    statusDescription: 'Show which model key slots are configured and which one is in use',
    describeDescription: 'Describe one provider\'s key slots as JSON, without key values',
    nextDescription: 'Move a provider to its next configured key',
    syncDescription: 'Use a provider\'s first configured key again and clear resting keys',
    setDescription: 'Store model spare keys from REF=value lines',
    optionalProviderHint: '[provider]',
    setHint: '<ACME_API_KEY_2=...>',
    providerHint: '<provider>',
    slotActive: 'active',
    slotResting: 'resting',
    slotReady: 'ready',
    noProvider: 'No model provider with a named key was found.',
    unknownProvider: 'Unknown provider "{route}". Use one of: {list}.',
    none: '(none)',
    noOtherKey: '{name}: no other key is configured.',
    noSpareKey: '{name}: no spare key is configured.',
    noLines: 'Send at least one REF=value line.',
    notRefValue: 'A line is not REF=value. Nothing was written.',
    unknownSlot: 'Unknown key slot "{ref}". Nothing was written.',
    badValue: 'The value for "{ref}" contains characters no HTTP header can carry. Nothing was written.',
    saved: 'Saved {count} key slot(s): {refs}.',
    logDescription: 'Show recent spare-key decisions, so a missed switch can be explained',
    logInstalled: 'Spare-key redirection: installed',
    logMissing: 'Spare-key redirection: NOT installed — a switch would not reach the model',
    logEmpty: 'Nothing recorded yet. Records start when this plugin loads and are kept in memory only.',
    allKeysFailed: '[Model spare keys] {name}: no spare key could take over ({count} key(s) configured; the others are failing or resting). Run /model-keys log to see why.',
    redirectMissing: '[Model spare keys] {name}: did not switch to a spare key, because the key in use could not be redirected. Run /model-keys log to see why.',
    failoverError: '[Model spare keys] {name}: switching to a spare key failed. Run /model-keys log to see why.'
  },
  ko: {
    commandDescription: '모델 예비 키: 상태·다음 키·처음 키·기록·저장·키 칸 보기',
    commandHint: '<status|next|sync|log|set|describe> [공급자]',
    unknownSubcommand: '알 수 없는 하위 명령 "{sub}"예요. 다음 가운데 하나를 쓰세요:\n{list}',
    statusDescription: '모델 키 칸 가운데 설정된 칸과 지금 쓰는 칸을 보여 줘요',
    describeDescription: '공급자 하나의 키 칸을 JSON으로 보여 줘요(키 값은 빼고)',
    nextDescription: '공급자를 설정된 다음 키로 바꿔요',
    syncDescription: '공급자를 첫 번째 설정 키로 되돌리고 쉬는 키를 풀어요',
    setDescription: 'REF=값 줄로 모델 예비 키를 저장해요',
    optionalProviderHint: '[공급자]',
    setHint: '<ACME_API_KEY_2=...>',
    providerHint: '<공급자>',
    slotActive: '사용 중',
    slotResting: '쉬는 중',
    slotReady: '대기',
    noProvider: '이름 붙은 키를 쓰는 모델 공급자를 찾지 못했어요.',
    unknownProvider: '알 수 없는 공급자 "{route}"예요. 다음 가운데 하나를 쓰세요: {list}.',
    none: '(없음)',
    noOtherKey: '{name}: 설정된 다른 키가 없어요.',
    noSpareKey: '{name}: 설정된 예비 키가 없어요.',
    noLines: 'REF=값 줄을 하나 이상 보내 주세요.',
    notRefValue: 'REF=값 형식이 아닌 줄이 있어요. 아무것도 저장하지 않았어요.',
    unknownSlot: '알 수 없는 키 칸 "{ref}"예요. 아무것도 저장하지 않았어요.',
    badValue: '"{ref}" 값에 HTTP 헤더로 보낼 수 없는 글자가 있어요. 아무것도 저장하지 않았어요.',
    saved: '키 칸 {count}개를 저장했어요: {refs}.',
    logDescription: '예비 키 전환 기록을 보여 줘요(왜 안 넘어갔는지 확인)',
    logInstalled: '예비 키 바꿔 끼우기: 설치됨',
    logMissing: '예비 키 바꿔 끼우기: 설치 안 됨 — 전환해도 모델에 전달되지 않아요',
    logEmpty: '아직 기록이 없어요. 기록은 플러그인이 켜진 뒤부터 메모리에만 남아요.',
    allKeysFailed: '[모델 예비 키] {name}: 넘어갈 예비 키가 없어요(설정된 키 {count}개, 나머지는 실패했거나 쉬는 중). /model-keys log로 이유를 볼 수 있어요.',
    redirectMissing: '[모델 예비 키] {name}: 사용 키를 바꿔 끼울 수 없어서 예비 키로 넘기지 않았어요. /model-keys log로 이유를 볼 수 있어요.',
    failoverError: '[모델 예비 키] {name}: 예비 키로 넘기다가 오류가 났어요. /model-keys log로 이유를 볼 수 있어요.'
  }
})

const englishText = createText(undefined, TEXT)
const ENGLISH = (key, params) => englishText(key, params, 'en')

function slotWord(slot, text) {
  if (!slot.configured) return '—'
  if (slot.active) return text('slotActive')
  return text(slot.resting ? 'slotResting' : 'slotReady')
}

/** Read the current state as plain text for a command result. */
async function statusText(runtime, list, text = ENGLISH) {
  const lines = []
  for (const provider of list) {
    const state = await runtime.describe(provider)
    lines.push(`${state.displayName} (${state.route}) → ${state.slots.map((slot) => `${slot.slot}:${slotWord(slot, text)}`).join(' ')}`)
  }
  return lines.length === 0 ? text('noProvider') : lines.join('\n')
}

/** The one command; its sub-commands are the first word of the input. */
export const COMMAND = 'model-keys'
export const PROVIDERS_PATH = '/api/dsh-model-key-failover/providers'

/** Sub-commands in menu order, with the words that name each (English, then Korean). */
export const SUBCOMMANDS = Object.freeze([
  { name: 'status', words: ['status', '상태'], hint: 'optionalProviderHint', description: 'statusDescription' },
  { name: 'next', words: ['next', '다음'], hint: 'providerHint', description: 'nextDescription' },
  { name: 'sync', words: ['sync', '처음', '되돌리기'], hint: 'providerHint', description: 'syncDescription' },
  { name: 'log', words: ['log', '기록'], hint: 'optionalProviderHint', description: 'logDescription' },
  { name: 'set', words: ['set', '저장'], hint: 'setHint', description: 'setDescription' },
  { name: 'describe', words: ['describe', 'json'], hint: 'providerHint', description: 'describeDescription' }
])

export function apply(ctx, config = {}) {
  const options = normalizeOptions(config)
  const runtime = createRuntime(ctx, options)
  const journal = createJournal(ctx)
  const resolution = createActiveResolution(ctx, runtime, journal)
  // Failure notes follow the DSH language at the moment they are written.
  const noteText = createText(ctx, TEXT)
  installHook(ctx, runtime, resolution, journal, (key, params) => noteText(key, params))

  // A changed provider set must be seen by the next request and the next
  // settings page read, not only after the cache runs out.
  for (const event of ['loader/volatile-update', 'settings/document-updated', 'llm/adapters-updated']) {
    try {
      ctx.effect(() => ctx.on(event, () => runtime.invalidate()), `model-key-failover: ${event}`)
    } catch {
      // An event this composition does not declare is simply not listened to.
    }
  }

  // Results read the language when they are produced.
  const localized = createText(ctx, TEXT)
  const t = (key, params) => localized(key, params)

  const pick = (rawInput) => {
    const route = String(rawInput ?? '').trim()
    const all = runtime.providers()
    const provider = all.get(route)
    if (provider !== undefined) return { provider }
    return { error: t('unknownProvider', { route, list: [...all.keys()].join(', ') || t('none') }) }
  }

  /** Each sub-command's handler, keyed by its name, given the text after it. */
  const handlers = {
    status: async (rest) => {
      if (rest === '') return { kind: 'success', text: await statusText(runtime, [...runtime.providers().values()], t) }
      const { provider, error } = pick(rest)
      if (error !== undefined) return { kind: 'error', text: error }
      return { kind: 'success', text: await statusText(runtime, [provider], t) }
    },
    next: async (rest) => {
      const { provider, error } = pick(rest)
      if (error !== undefined) return { kind: 'error', text: error }
      const { values, active, enabled } = await runtime.sync(provider)
      const next = enabled ? nextUsableSlot(values, activeSlot(values, active)) : -1
      if (next < 0) return { kind: 'error', text: t('noOtherKey', { name: provider.displayName }) }
      await runtime.use(provider, values, next)
      return { kind: 'success', text: await statusText(runtime, [provider], t) }
    },
    sync: async (rest) => {
      const { provider, error } = pick(rest)
      if (error !== undefined) return { kind: 'error', text: error }
      const { values, enabled } = await runtime.sync(provider)
      const first = firstSlot(values)
      if (!enabled || first < 0) return { kind: 'error', text: t('noSpareKey', { name: provider.displayName }) }
      runtime.forget(provider)
      await runtime.use(provider, values, first)
      return { kind: 'success', text: await statusText(runtime, [provider], t) }
    },
    log: async (rest) => {
      const header = t(resolution.isInstalled() ? 'logInstalled' : 'logMissing')
      const entries = journal.list(rest === '' ? undefined : rest)
      if (entries.length === 0) return { kind: 'success', text: `${header}\n${t('logEmpty')}` }
      const lines = entries.map((entry) => {
        const time = new Date(entry.at).toTimeString().slice(0, 8)
        return `${time} ${entry.route} ${entry.event}${entry.detail === '' ? '' : ` — ${entry.detail}`}`
      })
      return { kind: 'success', text: [header, ...lines].join('\n') }
    },
    set: async (rest) => {
      const lines = rest
        .replace(/\\n/g, '\n')
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && !line.startsWith('#'))
      if (lines.length === 0) return { kind: 'error', text: t('noLines') }
      const known = new Set([...runtime.providers().values()].flatMap((provider) => provider.keySlots))
      const accepted = []
      for (const line of lines) {
        const separator = line.indexOf('=')
        if (separator <= 0) return { kind: 'error', text: t('notRefValue') }
        const ref = line.slice(0, separator).trim()
        const value = line.slice(separator + 1).trim()
        if (!known.has(ref)) return { kind: 'error', text: t('unknownSlot', { ref }) }
        if (!/^[\x21-\x7E]+$/.test(value)) return { kind: 'error', text: t('badValue', { ref }) }
        accepted.push([ref, value])
      }
      for (const [ref, value] of accepted) await storeKey(ctx, ref, value)
      return { kind: 'success', text: t('saved', { count: accepted.length, refs: accepted.map(([ref]) => ref).join(', ') }) }
    },
    describe: async (rest) => {
      const { provider, error } = pick(rest)
      if (error !== undefined) return { kind: 'error', text: error }
      // Machine-readable on purpose: the JSON keeps its field names.
      return { kind: 'success', text: JSON.stringify(await runtime.describe(provider)) }
    }
  }

  /** `next deepseek` → { sub: 'next', rest: 'deepseek' }; an empty line is the status of every provider. */
  const usage = () => SUBCOMMANDS.map(({ name, hint, description }) => `${name} ${t(hint)} — ${t(description)}`).join('\n')
  const run = async (rawInput) => {
    const text = String(rawInput ?? '').trim()
    const space = text.search(/\s/u)
    const word = (space === -1 ? text : text.slice(0, space)).toLowerCase()
    const rest = space === -1 ? '' : text.slice(space).trim()
    if (word === '') return handlers.status('')
    const sub = SUBCOMMANDS.find((entry) => entry.words.includes(word))
    if (sub === undefined) return { kind: 'error', text: t('unknownSubcommand', { sub: word, list: usage() }) }
    return handlers[sub.name](rest)
  }

  ctx.inject(['commands'], (scope) => {
    // Settings are read from the plugin context; the language listener lives
    // in this scope so it leaves together with the command it re-registers.
    const host = {
      get: (name) => ctx.get(name),
      on: (event, listener) => (typeof scope.on === 'function' ? scope.on(event, listener) : ctx.on(event, listener))
    }
    registerLocalized(host, (locale) => scope.commands.register({
      name: COMMAND,
      description: localized('commandDescription', undefined, locale),
      input: { hint: localized('commandHint', undefined, locale) },
      recordInput: false,
      handler: (invocation) => run(invocation?.rawInput)
    }))
  }, 'model-key-failover: commands')

  // The browser half's `/model-keys` popup lists the providers by this route.
  ctx.inject(['connection'], (scope) => {
    const route = async () => Response.json(
      { providers: [...runtime.providers().values()].map((provider) => ({ route: provider.provider, name: provider.displayName })) },
      { headers: { 'cache-control': 'no-store' } }
    )
    scope.effect(() => scope.connection.fetch.register({ path: PROVIDERS_PATH, methods: ['GET'], requestBody: 'buffered', fetch: route }), 'model-key-failover: providers route')
  }, 'model-key-failover: providers route')

  return { run }
}

export const _internals = { resolveKey, storeKey, readSlots, createRuntime, createActiveResolution, createJournal, installHook, statusText }
