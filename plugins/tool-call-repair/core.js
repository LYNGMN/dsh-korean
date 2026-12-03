/**
 * Tool call repair: configuration, the prompt rule, and error hints.
 *
 * Some models (seen with DeepSeek-V4.1-Flash via River) write the long field
 * of a tool call first (`command`, `content`, `new_string`) and then close the
 * call without a short required field. Because a rejected call stays in the
 * conversation, the model copies its shape into the next call.
 *
 * Model-facing text here stays in English so the request does not change with
 * the GUI language. User-facing text lives in index.js (host-locale.js).
 */
import { hasText, isRecord, requiredOf, schemaFor } from './repair.js'

/** Defaults for every tunable value. */
export const DEFAULTS = Object.freeze({
  enabled: true,
  repairArgs: true,
  promptGuide: true,
  errorHints: true,
  learn: true,
  learnThreshold: 2,
  learnWindowDays: 14,
  learnMaxRules: 5
})

/** Section name in the system prompt. */
export const SECTION_NAME = 'lyngmn:tool-arg-hints'

/** Placed right after the host's own bash section (TOOL_BASH = 1000). */
export const SECTION_OFFSET = 5
export const FALLBACK_ORDER = 1005

/** Model-facing rule, kept short because it is sent with every request. */
export const PROMPT_TEXT = [
  'Tool arguments: write the short required fields of a call first (`description`, `file_path`, `old_string`, `query`, ...), before long text such as `command`, `content` or `new_string`, and never leave a required field out.',
  'For `bash`, put a brief plain-language summary in `description` (never copy `[auto]` or the shell command into `description`), then write `command`.',
  'For `write`, write `file_path` first, then `content`; for `edit`, write `file_path` and `old_string` before `new_string`.',
  '`justification` is not a description. Send it only together with `sandbox_permissions` (`"workspace-write"` or `"danger-full-access"`), and only when retrying a call the sandbox just denied (never when already in `danger-full-access`); otherwise leave both out.'
].join(' ')

/** Header of the learned rules appended to the prompt rule. */
export const LEARNED_HEADER = 'Mistakes made with these tools before; avoid them:'

/** The prompt section text: the rule, then learned rules when there are any. */
export function promptText(rules = []) {
  if (rules.length === 0) return PROMPT_TEXT
  return [PROMPT_TEXT, LEARNED_HEADER, ...rules.map((rule) => `- ${rule}`)].join('\n')
}

/** Marks a hint this plugin added, so a result never gets it twice. */
export const HINT_MARK = '[tool-arg-hints]'

const LONE_JUSTIFICATION = /justification is only valid together with sandbox_permissions/u
const MISSING_JUSTIFICATION = /sandbox_permissions requires a justification/u
const EMPTY_JUSTIFICATION = /invalid justification: expected a non-empty sentence/u
const NOT_WIDER_ESCALATION = /sandbox escalation to "([^"]+)" is not strictly wider than this call's current "([^"]+)" mode/u
const INVALID_ARGS = /invalid arguments:/u
const MISSING_FIELD = /missing required property "([^"]+)"/gu
const UNKNOWN_FIELD = /"([^"]+)" is not a (?:known argument|declared property)/gu
const NON_EMPTY_FIELD = /(?:^|:\s*|;\s*)"?([a-zA-Z_][\w]*)"? must be a non-empty string\b/gu
const INVALID_NON_EMPTY = /(?:^|:\s*|;\s*)invalid ([a-zA-Z_][\w]*): expected a non-empty string\b/gu
const PARAM_REQUIRED = /Parameter `([^`]+)` is (required|empty)\b/gu
const ENUM_FIELD = /(?:^|:\s*|;\s*)"([^"]+)" must be one of ([^\n;]+)/gu
const TYPE_FIELD = /(?:^|:\s*|;\s*)"([^"]+)" must be (?:an? )?(array|object|string|number|integer|finite JSON number|boolean|null)\b/gu
const INVALID_EXPECTED = /(?:^|:\s*|;\s*)invalid ([a-zA-Z_][\w]*): expected (?!a non-empty string)([^\n;]+)/gu
const WHOLE_NUMBER_FIELD = /(?:^|:\s*|;\s*)"([a-zA-Z_][\w]*)" must be a whole number[^\n;]*/gu
const AT_LEAST_FIELD = /(?:^|:\s*|;\s*)([a-zA-Z_][\w]*) must contain at least\b/gu

/** The error text of a failed result: its message, else its text blocks. */
export function errorText(result) {
  if (!isRecord(result) || result.isError !== true) return ''
  const message = result.error?.message
  if (hasText(message)) return message
  if (!Array.isArray(result.content)) return ''
  return result.content
    .filter((block) => block?.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n')
}

function quoted(keys) {
  return keys.map((key) => `"${key}"`).join(', ')
}

/** The call's arguments as an object, or an empty object when unreadable. */
function argsOf(exec) {
  return isRecord(exec?.arguments) ? exec.arguments : {}
}

function toolName(exec) {
  return typeof exec?.name === 'string' && exec.name !== '' ? exec.name : 'this tool'
}

function rootField(name) {
  return name.includes('.') || name.includes('[') ? name.replace(/\[.*$/, '').split('.')[0] : name
}

function classifyNonEmpty(field, args) {
  if (!Object.hasOwn(args, field) || args[field] === undefined) return `missing:${field}`
  return typeof args[field] === 'string' || Array.isArray(args[field]) ? `empty:${field}` : `type:${field}`
}

function parseEnumChoices(raw) {
  const text = String(raw ?? '').trim()
  if (text.startsWith('[')) {
    try {
      const parsed = JSON.parse(text)
      if (Array.isArray(parsed)) return parsed
    } catch {
      // Fall through to plain list parsing.
    }
  }
  return text.split(',').map((item) => item.trim()).filter(Boolean)
}

function fieldDetails(text) {
  const enums = new Map()
  for (const match of text.matchAll(ENUM_FIELD)) {
    enums.set(rootField(match[1]), parseEnumChoices(match[2]))
  }
  const types = new Map()
  for (const match of text.matchAll(TYPE_FIELD)) {
    types.set(rootField(match[1]), match[2])
  }
  const invalid = new Map()
  for (const match of text.matchAll(INVALID_EXPECTED)) {
    invalid.set(rootField(match[1]), `expected ${match[2].trim()}`)
  }
  for (const match of text.matchAll(WHOLE_NUMBER_FIELD)) {
    invalid.set(rootField(match[1]), match[0].replace(/^[:;\s]+/, '').trim())
  }
  return { enums, types, invalid }
}

/**
 * What went wrong with one failed call, as short codes for the record and the
 * learned rules (field names only, never values), or undefined when the error
 * is not an argument mistake.
 * Codes: `missing:<field>`, `empty:<field>`, `enum:<field>`, `type:<field>`,
 * `invalid:<field>`, `unknown:<field>`, `justification-lone`,
 * `justification-missing`, `invalid`.
 */
export function classify(exec, result) {
  const text = errorText(result)
  if (text === '') return undefined
  if (LONE_JUSTIFICATION.test(text)) return ['justification-lone']
  if (MISSING_JUSTIFICATION.test(text)) return ['justification-missing']
  if (EMPTY_JUSTIFICATION.test(text)) return ['justification-empty']
  if (NOT_WIDER_ESCALATION.test(text)) return ['escalation-not-wider']
  if (!INVALID_ARGS.test(text) && result?.error?.info?.code !== 'INVALID_ARGS') return undefined
  const args = argsOf(exec)
  const codes = [
    ...[...text.matchAll(MISSING_FIELD)].map((match) => `missing:${rootField(match[1])}`),
    ...[...text.matchAll(UNKNOWN_FIELD)].map((match) => `unknown:${rootField(match[1])}`),
    ...[...text.matchAll(NON_EMPTY_FIELD)].map((match) => classifyNonEmpty(match[1], args)),
    ...[...text.matchAll(INVALID_NON_EMPTY)].map((match) => classifyNonEmpty(match[1], args)),
    ...[...text.matchAll(AT_LEAST_FIELD)].map((match) => classifyNonEmpty(match[1], args)),
    ...[...text.matchAll(PARAM_REQUIRED)].map((match) =>
      match[2] === 'required' || !Object.hasOwn(args, match[1]) || args[match[1]] === undefined
        ? `missing:${match[1]}`
        : `empty:${match[1]}`
    ),
    ...[...text.matchAll(ENUM_FIELD)].map((match) => `enum:${rootField(match[1])}`),
    ...[...text.matchAll(TYPE_FIELD)].map((match) => `type:${rootField(match[1])}`),
    ...[...text.matchAll(INVALID_EXPECTED)].map((match) => `invalid:${match[1]}`),
    ...[...text.matchAll(WHOLE_NUMBER_FIELD)].map((match) => `invalid:${match[1]}`)
  ].filter((code) => !code.endsWith(':'))
  return codes.length > 0 ? [...new Set(codes)] : ['invalid']
}

const FILE_FIELDS = new Set(['old_string', 'new_string', 'old_str', 'new_str', 'file_path', 'path'])

const ORDER_HINTS = [
  { missing: 'description', before: ['command', 'code'], note: 'Put a short summary in "description" FIRST, before "command".' },
  { missing: 'file_path', before: ['content'], note: 'Put "file_path" FIRST, before "content".' },
  { missing: 'old_string', before: ['new_string'], note: 'Put "file_path" and "old_string" BEFORE "new_string".' },
  { missing: 'query', before: ['engine', 'count'], note: 'Put "query" FIRST, before "engine" or "count".' }
]

function ofPrefix(codes, prefix) {
  return codes.filter((code) => code.startsWith(prefix)).map((code) => code.slice(prefix.length))
}

/**
 * The fix to show for one failed call, or undefined when the error is not an
 * argument mistake.
 * @param exec the failed call (name, arguments, schema).
 * @param result the failed result.
 * @param repeats how many times in a row this agent made this same mistake (1 = first).
 * @param options optional resolved schema and session-wide repeat count.
 */
export function hintFor(exec, result, repeats = 1, options = {}) {
  const codes = classify(exec, result)
  if (codes === undefined) return undefined
  const tool = toolName(exec)
  const args = argsOf(exec)

  if (codes[0] === 'justification-lone') {
    return [
      `${HINT_MARK} How to fix: send this same call again without "justification".`,
      '"justification" goes only with "sandbox_permissions", when you retry a command the sandbox just denied.',
      'Say what the call does in "description".'
    ].join(' ')
  }
  if (codes[0] === 'justification-missing') {
    return `${HINT_MARK} How to fix: "sandbox_permissions" needs "justification": one sentence for the user on why this exact call needs wider access. Add it and send the call again, or leave out "sandbox_permissions" if you do not need wider access.`
  }
  if (codes[0] === 'justification-empty') {
    return `${HINT_MARK} How to fix: "justification" cannot be blank when "sandbox_permissions" is set. Write one concrete sentence on why this call needs wider access, or leave out both "sandbox_permissions" and "justification".`
  }
  if (codes[0] === 'escalation-not-wider') {
    const match = NOT_WIDER_ESCALATION.exec(errorText(result))
    const requested = match?.[1] ?? 'that mode'
    const current = match?.[2] ?? 'current'
    if (current === 'danger-full-access') {
      return `${HINT_MARK} How to fix: this session is already running in "danger-full-access" (full access). Send this same ${tool} call again WITHOUT "sandbox_permissions" and WITHOUT "justification".`
    }
    return `${HINT_MARK} How to fix: "${requested}" is not wider than the current "${current}" sandbox. Send this same ${tool} call again WITHOUT "sandbox_permissions" and WITHOUT "justification", or request a strictly wider mode only after a sandbox denial.`
  }

  const schema = options?.schema ?? exec?.schema?.parameters ?? schemaFor(tool, undefined)
  const required = requiredOf(schema)
  const sent = Object.keys(args)
  const missing = [
    ...required.filter((key) => args[key] === undefined),
    ...ofPrefix(codes, 'missing:')
  ].filter((key, index, all) => all.indexOf(key) === index && !key.includes('.') && !key.includes('['))
  const empty = ofPrefix(codes, 'empty:')
  const unknown = ofPrefix(codes, 'unknown:')
  const enumFields = ofPrefix(codes, 'enum:')
  const typeFields = ofPrefix(codes, 'type:')
  const invalidFields = ofPrefix(codes, 'invalid:')
  const details = fieldDetails(errorText(result))

  const parts = [`${HINT_MARK} How to fix this ${exec?.name ? `${tool} ` : ''}call:`]
  if (required.length > 0) parts.push(`it needs ${quoted(required)}.`)
  parts.push(sent.length > 0 ? `You sent ${quoted(sent)}.` : 'You sent no arguments.')
  if (missing.length > 0) parts.push(`Missing: ${quoted(missing)}.`)
  if (empty.length > 0) parts.push(`Empty: ${quoted(empty)} (must be non-empty).`)
  if (unknown.length > 0) parts.push(`Not accepted: ${quoted(unknown)}; leave ${unknown.length === 1 ? 'it' : 'them'} out.`)
  for (const field of enumFields) {
    const schemaChoices = schema?.properties?.[field]?.enum
    const choices = Array.isArray(schemaChoices) && schemaChoices.length > 0 ? schemaChoices : details.enums.get(field)
    if (Array.isArray(choices) && choices.length > 0) {
      const omitNote = field === 'sandbox_permissions' ? ' (or leave it out for default permissions)' : ''
      parts.push(`Invalid option for "${field}": must be one of ${choices.map((v) => JSON.stringify(v)).join(', ')}${omitNote}.`)
    } else {
      parts.push(`Invalid option for "${field}": use an allowed value from the schema.`)
    }
  }
  for (const field of typeFields) {
    const expected = schema?.properties?.[field]?.type ?? details.types.get(field)
    if (expected) {
      const jsonNote = expected === 'array' || expected === 'object' ? ' (not a JSON string)' : ''
      parts.push(`Wrong type for "${field}": expected ${expected}${jsonNote}.`)
    } else {
      parts.push(`Wrong type for "${field}".`)
    }
  }
  for (const field of invalidFields) {
    const detail = details.invalid.get(field)
    parts.push(detail ? `Invalid "${field}": ${detail}.` : `Invalid value for "${field}".`)
  }
  if (missing.includes('description') && hasText(args.justification) && args.sandbox_permissions === undefined) {
    parts.push('"justification" is not a description: put that text into "description" and leave "justification" out.')
  }
  if (missing.includes('command') && typeof args.description === 'string' && args.description.startsWith('[auto] ')) {
    parts.push('Do not put the command inside "description" with "[auto]": put a short summary in "description" and put the shell command in "command".')
  }
  for (const rule of ORDER_HINTS) {
    if (missing.includes(rule.missing) && rule.before.some((key) => args[key] !== undefined)) {
      parts.push(rule.note)
    }
  }
  parts.push('Write the short required fields first, before long text, then send the call again. Do not resend it unchanged.')
  if (repeats >= 2) {
    const need = [...missing, ...empty].filter((key, idx, all) => key !== 'description' && all.indexOf(key) === idx)
    if (need.length > 0) {
      const fileHint = need.some((key) => FILE_FIELDS.has(key))
        ? `If you do not have a value for ${quoted(need)} yet, get it first (for example, read the file) instead of calling ${tool} again.`
        : `Write a non-empty value for ${quoted(need)} first in the arguments before calling ${tool} again.`
      parts.push(`This is the same mistake ${repeats} times in a row. ${fileHint}`)
    } else {
      parts.push(`This is the same mistake ${repeats} times in a row. Fix the arguments listed above before calling ${tool} again.`)
    }
  } else if (Number.isInteger(options?.sessionTotal) && options.sessionTotal >= 2) {
    parts.push(`You repeated this ${tool} argument error ${options.sessionTotal} times in this session; check the arguments listed above before calling ${tool} again.`)
  }
  return parts.join(' ')
}

/** A stable signature of one mistake, for counting repeats. */
export function mistakeKey(exec, codes) {
  return `${toolName(exec)}\u0000${[...codes].sort().join('\u0000')}`
}

/** Content with the hint appended once, or undefined when nothing changes. */
export function withHint(content, hint) {
  const blocks = Array.isArray(content) ? content : []
  if (blocks.some((block) => block?.type === 'text' && typeof block.text === 'string' && block.text.includes(HINT_MARK))) {
    return undefined
  }
  return [...blocks, { type: 'text', text: hint }]
}

function boolean(value, fallback) {
  return typeof value === 'boolean' ? value : fallback
}

function integer(value, fallback, min, max) {
  return Number.isInteger(value) ? Math.min(max, Math.max(min, value)) : fallback
}

/** Unknown keys are ignored; a wrong type falls back to the default. */
export function normalizeConfig(config = {}) {
  const input = isRecord(config) ? config : {}
  return {
    enabled: boolean(input.enabled, DEFAULTS.enabled),
    repairArgs: boolean(input.repairArgs, DEFAULTS.repairArgs),
    promptGuide: boolean(input.promptGuide, DEFAULTS.promptGuide),
    errorHints: boolean(input.errorHints, DEFAULTS.errorHints),
    learn: boolean(input.learn, DEFAULTS.learn),
    learnThreshold: integer(input.learnThreshold, DEFAULTS.learnThreshold, 1, 100),
    learnWindowDays: integer(input.learnWindowDays, DEFAULTS.learnWindowDays, 1, 365),
    learnMaxRules: integer(input.learnMaxRules, DEFAULTS.learnMaxRules, 0, 20)
  }
}
