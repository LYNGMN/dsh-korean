/**
 * Schema-driven repair of one finished tool call.
 *
 * Only mistakes whose fix is certain are repaired. A real value the model left
 * out (`file_path`, `old_string`, ...) is never made up; the call goes to the
 * host unchanged and fails, and the error hint takes over.
 *
 * Repairs, in order:
 * 1. `parsed:<field>`  an array/object/boolean/number/integer field sent as a
 *    JSON/scalar string is parsed when its schema declares that type.
 * 2. `sandbox-default-dropped`  a Codex-style default `sandbox_permissions`
 *    value (`use_default`, `default`, `none`, `""`) without a justification is
 *    removed so the call runs under the default sandbox.
 * 3. `description-from-justification` / `description-filled`  a required
 *    string `description` (a UI label) that is missing or blank is filled from
 *    a stray `justification`, else with `[auto] ` and the start of the call's
 *    main text.
 * 4. `justification-dropped`  a `justification` without `sandbox_permissions`
 *    asks for nothing and is rejected, so it is removed.
 * 5. `dropped:<field>`  a field the schema closes out
 *    (`additionalProperties: false`) is removed, but only when every required
 *    field is then present, so the call becomes valid.
 */

/** Marks a description this plugin filled in, for the user and the model alike. */
export const AUTO_PREFIX = '[auto] '

/** Longest part of the main text copied into a filled description. */
export const SUMMARY_CHARS = 60

/** The field that best describes the call, for tools that have one. */
const MAIN_FIELD = Object.freeze({ bash: 'command', run_code: 'code' })

/**
 * Used only when a request carries no schema for these tools (for example a
 * deferred tool). Mirrors the host's own `bash` / `run_code` parameters.
 */
const FALLBACK_SCHEMAS = Object.freeze({
  bash: {
    type: 'object',
    required: ['description', 'command'],
    properties: {
      description: { type: 'string' },
      command: { type: 'string' },
      timeoutMs: { type: 'number' },
      workdir: { type: 'string' },
      run_in_background: { type: 'boolean' },
      sandbox_permissions: { type: 'string', enum: ['workspace-write', 'danger-full-access'] },
      justification: { type: 'string' }
    }
  },
  run_code: {
    type: 'object',
    required: ['code', 'description'],
    properties: {
      code: { type: 'string' },
      description: { type: 'string' },
      sandbox_permissions: { type: 'string', enum: ['workspace-write', 'danger-full-access'] },
      justification: { type: 'string' }
    }
  },
  write: {
    type: 'object',
    required: ['file_path', 'content'],
    properties: {
      file_path: { type: 'string' },
      content: { type: 'string' },
      sandbox_permissions: { type: 'string', enum: ['workspace-write', 'danger-full-access'] },
      justification: { type: 'string' }
    }
  },
  edit: {
    type: 'object',
    required: ['file_path', 'old_string', 'new_string'],
    properties: {
      file_path: { type: 'string' },
      old_string: { type: 'string' },
      new_string: { type: 'string' },
      replace_all: { type: 'boolean' },
      sandbox_permissions: { type: 'string', enum: ['workspace-write', 'danger-full-access'] },
      justification: { type: 'string' }
    }
  }
})

export function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function hasText(value) {
  return typeof value === 'string' && value.trim() !== ''
}

/** The parameter schema of a tool: from the request when it has one, else the fallback. */
export function schemaFor(name, tools) {
  if (typeof name !== 'string') return undefined
  const found = Array.isArray(tools) ? tools.find((tool) => tool?.name === name) : undefined
  const params = found?.parameters
  if (isRecord(params) && isRecord(params.properties)) return params
  return Object.hasOwn(FALLBACK_SCHEMAS, name) ? FALLBACK_SCHEMAS[name] : undefined
}

/** Required field names of a schema. */
export function requiredOf(schema) {
  return Array.isArray(schema?.required) ? schema.required.filter((key) => typeof key === 'string') : []
}

/** First non-empty line of a text, squeezed and cut to a short label. */
export function summarize(source, max = SUMMARY_CHARS) {
  if (typeof source !== 'string') return ''
  const line = source.split('\n').map((part) => part.trim()).find((part) => part !== '') ?? ''
  const squeezed = line.replace(/\s+/gu, ' ')
  return squeezed.length > max ? `${squeezed.slice(0, max - 1)}…` : squeezed
}

/** The text a filled description is made from. */
function mainText(name, args, schema) {
  const preferred = Object.hasOwn(MAIN_FIELD, name) ? MAIN_FIELD[name] : undefined
  if (preferred !== undefined && hasText(args[preferred])) return args[preferred]
  for (const key of requiredOf(schema)) {
    if (key !== 'description' && hasText(args[key])) return args[key]
  }
  return ''
}

/** Non-escalating sandbox_permissions tokens models sometimes copy from other harnesses. */
const DEFAULT_SANDBOX_WORDS = new Set(['', 'default', 'use_default', 'none'])

function parseStringValue(type, raw) {
  const trimmed = raw.trim()
  if (type === 'boolean') {
    const lower = trimmed.toLowerCase()
    if (lower === 'true') return { ok: true, value: true }
    if (lower === 'false') return { ok: true, value: false }
    return { ok: false }
  }
  if (type === 'number' || type === 'integer') {
    if (!/^-?\d+(?:\.\d+)?$/u.test(trimmed)) return { ok: false }
    const num = Number(trimmed)
    if (!Number.isFinite(num)) return { ok: false }
    if (type === 'integer' && !Number.isInteger(num)) return { ok: false }
    return { ok: true, value: num }
  }
  if (type !== 'array' && type !== 'object') return { ok: false }
  try {
    const value = JSON.parse(raw)
    if (type === 'array' ? Array.isArray(value) : isRecord(value)) return { ok: true, value }
  } catch {
    // Unparseable JSON stays untouched for the host to reject.
  }
  return { ok: false }
}

/**
 * Repair the arguments of one finished tool call.
 * @param {string} name tool name.
 * @param {string} raw the call's arguments as the model wrote them.
 * @param {object | undefined} schema the tool's parameter schema.
 * @returns {{ arguments: string, changes: string[] } | undefined} undefined when nothing changes.
 */
export function repairCall(name, raw, schema) {
  if (!isRecord(schema) || !isRecord(schema.properties) || typeof raw !== 'string') return undefined
  let args
  try {
    args = JSON.parse(raw)
  } catch {
    return undefined
  }
  if (!isRecord(args)) return undefined

  const props = schema.properties
  const required = requiredOf(schema)
  const next = { ...args }
  const changes = []

  for (const key of Object.keys(next)) {
    const type = props[key]?.type
    if (typeof next[key] !== 'string') continue
    const parsed = parseStringValue(type, next[key])
    if (parsed.ok) {
      next[key] = parsed.value
      changes.push(`parsed:${key}`)
    }
  }

  if (
    Object.hasOwn(props, 'sandbox_permissions') &&
    typeof next.sandbox_permissions === 'string' &&
    DEFAULT_SANDBOX_WORDS.has(next.sandbox_permissions.trim().toLowerCase()) &&
    !hasText(next.justification)
  ) {
    delete next.sandbox_permissions
    if (Object.hasOwn(next, 'justification')) delete next.justification
    changes.push('sandbox-default-dropped')
  }

  const escalates = Object.hasOwn(props, 'sandbox_permissions') && Object.hasOwn(props, 'justification')
  const loneJustification = escalates && Object.hasOwn(next, 'justification') && next.sandbox_permissions === undefined

  let addedDescription = false
  if (required.includes('description') && props.description?.type === 'string' && !hasText(next.description)) {
    if (loneJustification && hasText(next.justification)) {
      next.description = summarize(next.justification, 120)
      changes.push('description-from-justification')
      addedDescription = true
    } else {
      const summary = summarize(mainText(name, next, schema))
      if (summary !== '') {
        next.description = `${AUTO_PREFIX}${summary}`
        changes.push('description-filled')
        addedDescription = true
      }
    }
  }

  if (loneJustification) {
    delete next.justification
    changes.push('justification-dropped')
  }

  if (schema.additionalProperties === false) {
    const unknown = Object.keys(next).filter((key) => !Object.hasOwn(props, key))
    const complete = required.every((key) => next[key] !== undefined)
    if (unknown.length > 0 && complete) {
      for (const key of unknown) {
        delete next[key]
        changes.push(`dropped:${key}`)
      }
    }
  }

  if (changes.length === 0) return undefined
  const ordered = addedDescription ? (({ description, ...rest }) => ({ description, ...rest }))(next) : next
  return { arguments: JSON.stringify(ordered), changes }
}

/**
 * The tool-call block with repaired arguments, or undefined when it is fine.
 * @returns {{ block: object, changes: string[] } | undefined}
 */
export function repairBlock(block, tools) {
  if (!isRecord(block) || block.type !== 'tool-call') return undefined
  const repaired = repairCall(block.name, block.arguments, schemaFor(block.name, tools))
  if (repaired === undefined) return undefined
  return { block: { ...block, arguments: repaired.arguments }, changes: repaired.changes }
}
