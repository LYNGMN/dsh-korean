/**
 * Approval rules: decide whether one pending approval may be answered by a
 * rule the user saved (or by the read-only preset) instead of a prompt.
 *
 * Everything here is pure. A bash command passes only when every part of it
 * matches a rule; anything this file cannot read with certainty is left to
 * the human prompt. The danger list always wins over a rule.
 */

/** Defaults for every tunable value. */
export const DEFAULTS = Object.freeze({
  enabled: true,
  readOnlyPreset: true,
  curlHosts: Object.freeze(['api.github.com']),
  allowDangerRules: false,
  guardMcpTools: true,
  allowInstalledMcp: true,
  trustedMcpServers: Object.freeze([]),
  skillFolders: true,
  skillReadPreset: true,
  workspaceBoundary: true,
  extraWritableRoots: Object.freeze([])
})

/** Permission presets this plugin adds: workspace-scoped vibe coding and full-access risky-only gate. */
export const VIBE_PRESET = 'vibe-coding'
export const GUARD_PRESET = 'ask-risky'
export const GUARDED_PRESETS = Object.freeze([VIBE_PRESET, GUARD_PRESET])

/** Clamp user configuration into known shapes. */
export function normalizeConfig(config = {}) {
  const source = config !== null && typeof config === 'object' ? config : {}
  const flag = (value, fallback) => (typeof value === 'boolean' ? value : fallback)
  const mcpGuard = source.guardMcpTools === 'write-only' ? 'write-only' : flag(source.guardMcpTools, DEFAULTS.guardMcpTools)
  const hosts = Array.isArray(source.curlHosts)
    ? source.curlHosts.filter((host) => typeof host === 'string' && /^[a-z0-9.-]+$/iu.test(host)).map((host) => host.toLowerCase())
    : [...DEFAULTS.curlHosts]
  const trustedMcp = Array.isArray(source.trustedMcpServers)
    ? source.trustedMcpServers.filter((name) => typeof name === 'string' && name.trim() !== '').map((name) => name.trim())
    : []
  const extraRoots = Array.isArray(source.extraWritableRoots)
    ? source.extraWritableRoots.filter((dir) => typeof dir === 'string' && dir.trim() !== '').map((dir) => dir.trim())
    : []
  return {
    enabled: flag(source.enabled, DEFAULTS.enabled),
    readOnlyPreset: flag(source.readOnlyPreset, DEFAULTS.readOnlyPreset),
    curlHosts: hosts,
    allowDangerRules: flag(source.allowDangerRules, DEFAULTS.allowDangerRules),
    guardMcpTools: mcpGuard,
    allowInstalledMcp: flag(source.allowInstalledMcp, DEFAULTS.allowInstalledMcp),
    trustedMcpServers: trustedMcp,
    skillFolders: flag(source.skillFolders, DEFAULTS.skillFolders),
    skillReadPreset: flag(source.skillReadPreset, DEFAULTS.skillReadPreset),
    workspaceBoundary: flag(source.workspaceBoundary, DEFAULTS.workspaceBoundary),
    extraWritableRoots: extraRoots
  }
}

/** Redirections that write nowhere a rule needs to care about. */
const SAFE_REDIRECT = /^(?:[12]?>&[12]|[12&]?>{1,2}\/dev\/null)$/u

/**
 * Split a shell command into its parts (`&&`, `||`, `;`, `|`, newline), each a
 * list of words with quotes removed. Returns null when the command uses
 * something this reader does not follow: command substitution, backticks,
 * process substitution, background `&`, redirection to a file, a here-doc, or
 * an unterminated quote.
 */
export function splitCommand(command) {
  if (typeof command !== 'string') return null
  const parts = []
  let words = []
  let word = ''
  let hasWord = false
  let quote = ''

  const endWord = () => {
    if (hasWord) words.push(word)
    word = ''
    hasWord = false
  }
  const endPart = () => {
    endWord()
    if (words.length > 0) parts.push(words)
    words = []
  }

  for (let i = 0; i < command.length; i += 1) {
    const ch = command[i]
    const next = command[i + 1]

    if (quote === "'") {
      if (ch === "'") quote = ''
      else word += ch
      continue
    }
    if (ch === '`') return null
    if (ch === '$' && (next === '(' || next === '{' || next === "'")) return null
    if (quote === '"') {
      if (ch === '"') quote = ''
      else if (ch === '$' && next !== undefined && !/[\s"\\]/.test(next)) return null
      else if (ch === '\\' && (next === '"' || next === '\\' || next === '$' || next === '`')) {
        word += next
        i += 1
      } else word += ch
      continue
    }

    if (ch === '$') return null
    if (ch === "'" || ch === '"') {
      quote = ch
      hasWord = true
      continue
    }
    if (ch === '\\') {
      if (next === undefined) return null
      if (next !== '\n') {
        word += next
        hasWord = true
      }
      i += 1
      continue
    }
    if (ch === ' ' || ch === '\t') {
      endWord()
      continue
    }
    if (ch === '\n' || ch === ';') {
      endPart()
      continue
    }
    if (ch === '|') {
      if (next === '&') return null
      if (next === '|') i += 1
      endPart()
      continue
    }
    if (ch === '&') {
      if (next === '&') {
        i += 1
        endPart()
        continue
      }
      if (next !== '>') return null
    }
    if (ch === '<') return null
    if (ch === '>' || ((ch === '1' || ch === '2' || ch === '&') && !hasWord && next === '>')) {
      const rest = /^[12&]?>{1,2}\s*(?:&[12]|[^\s;|&<>]*)/u.exec(command.slice(i))
      if (rest === null) return null
      if (!SAFE_REDIRECT.test(rest[0].replace(/\s+/gu, ''))) return null
      endWord()
      i += rest[0].length - 1
      continue
    }
    if (ch === '(' || ch === ')' || ch === '{' || ch === '}') return null
    word += ch
    hasWord = true
  }

  if (quote !== '') return null
  endPart()
  return parts
}

/** Pure POSIX path helpers (safe in both Node and browser tests). */
function basenamePosix(word) {
  if (typeof word !== 'string') return ''
  const trimmed = word.replace(/\/+$/u, '')
  const idx = trimmed.lastIndexOf('/')
  return idx >= 0 ? trimmed.slice(idx + 1) : trimmed
}

function normalizePosix(input) {
  const abs = input.startsWith('/')
  const parts = []
  for (const seg of input.split('/')) {
    if (seg === '' || seg === '.') continue
    if (seg === '..') {
      if (parts.length > 0 && parts[parts.length - 1] !== '..') parts.pop()
      else if (!abs) parts.push('..')
    } else parts.push(seg)
  }
  return (abs ? '/' : '') + parts.join('/') || (abs ? '/' : '.')
}

/** Wrappers that run the words after them. */
const WRAPPERS = new Set(['npx', 'pnpm', 'bunx', 'command', 'time', 'nice'])
const WRAPPER_VALUE_FLAGS = new Set(['-n', '--adjustment', '-p'])

/** Drop `npx`-style wrappers and `git -C <dir>` so rules see the real command. */
export function canonicalWords(words) {
  let rest = words
  while (rest.length > 1 && WRAPPERS.has(rest[0])) {
    const w = rest[0]
    if (w === 'pnpm' && (rest[1] === 'exec' || rest[1] === 'dlx')) {
      rest = rest.slice(2)
      continue
    }
    let idx = 1
    while (idx < rest.length - 1 && rest[idx].startsWith('-')) {
      const flag = rest[idx]
      if (w === 'nice' && (flag === '-n' || flag === '--adjustment')) {
        idx += 2
        continue
      }
      if (WRAPPER_VALUE_FLAGS.has(flag) && w !== 'nice') {
        idx += 1
        continue
      }
      if (/^-[a-zA-Z0-9-]+$/u.test(flag)) {
        idx += 1
        continue
      }
      break
    }
    rest = rest.slice(idx)
  }
  if (rest[0] === 'git') {
    const out = ['git']
    let i = 1
    while (i < rest.length && rest[i] === '-C' && i + 1 < rest.length) i += 2
    return out.concat(rest.slice(i))
  }
  return rest
}

const GIT_GLOBAL_VALUE_FLAGS = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--exec-path', '--config-env'])
const GIT_GLOBAL_FLAGS = new Set(['--no-pager', '-p', '--paginate', '--bare', '--literal-pathspecs', '--glob-pathspecs', '--noglob-pathspecs', '--icase-pathspecs', '--no-replace-objects', '--no-optional-locks'])

function gitSubcommandIndex(canon) {
  let i = 1
  while (i < canon.length) {
    const arg = canon[i]
    if (GIT_GLOBAL_VALUE_FLAGS.has(arg)) { i += 2; continue }
    if (arg.startsWith('--git-dir=') || arg.startsWith('--work-tree=') || arg.startsWith('--namespace=') || arg.startsWith('--exec-path=') || arg.startsWith('--config-env=')) { i += 1; continue }
    if (GIT_GLOBAL_FLAGS.has(arg)) { i += 1; continue }
    if (arg.startsWith('-')) { i += 1; continue }
    return i
  }
  return -1
}

function ghSubcommandIndex(canon) {
  let i = 1
  while (i < canon.length) {
    const arg = canon[i]
    if (arg === '-R' || arg === '--repo' || arg === '--hostname') { i += 2; continue }
    if (arg.startsWith('--repo=') || arg.startsWith('--hostname=')) { i += 1; continue }
    if (arg.startsWith('-')) { i += 1; continue }
    return i
  }
  return -1
}

/** Files whose contents must never ride along with an auto-approved command (template files like .env.example are excluded). */
const SECRET_PATH = /(?:^|[\s/"'=:])\.env(?:\.(?!(?:example|sample|template|dist)(?=$|[\s"'/]))[\w.-]+)?(?=$|[\s"'/])|\.credentials|\bcredentials\.(?:json|ya?ml)\b|\bid_(?:rsa|dsa|ecdsa|ed25519)\b|\.pem\b|\.p12\b|\.ssh\/|\.npmrc\b|\.netrc\b|\.aws\/|\.dev\.vars\b/iu

/** Commands that delete, escalate or change the system, wherever they appear (`xargs rm`). */
const DANGER_ANYWHERE = new Set([
  'rm', 'rmdir', 'sudo', 'su', 'doas', 'dd', 'mkfs', 'shred', 'chmod', 'chown',
  'kill', 'pkill', 'killall', 'shutdown', 'reboot', 'launchctl'
])

/** Commands that run other text as a command. */
const DANGER_HEAD = new Set(['eval', 'exec', 'sh', 'bash', 'zsh', 'source', '.', 'xargs', 'env'])

/** Interpreters: a rule for one must name the script, and inline code always asks. */
const INTERPRETERS = new Set(['node', 'deno', 'bun', 'python', 'python3', 'ruby', 'perl', 'php', 'osascript', 'tsx', 'ts-node'])
const INLINE_CODE_FLAG = /^(?:-e|-p|-c|-pe|--eval|--print|-)$/u

/** The script an interpreter command runs, or undefined for inline code or stdin. */
function scriptOf(canon) {
  if (canon.slice(1).some((arg) => INLINE_CODE_FLAG.test(arg))) return undefined
  if (canon[1] === 'run' || canon[1] === 'eval' || canon[1] === 'repl') return undefined
  return canon.slice(1).find((arg) => !arg.startsWith('-'))
}

const CURL_WRITE_FLAG = /^(?:-[A-Za-z]*[dXFTK][A-Za-z]*|--data(?:-[a-z]+)?|--request|--form(?:-string)?|--upload-file|--json|--method|--config)(?:=|$)/u
const DEFAULT_BRANCH = /(?:^|[:+/])(?:main|master)$/u

function hasPair(words, first, second) {
  return words.some((word, i) => word === first && words[i + 1] === second)
}

/**
 * Why one part of a command is never auto-approved, or '' when it is not on
 * the danger list. The list is deliberately wider than strictly necessary: a
 * false match only costs one prompt.
 */
export function dangerOf(words) {
  const canon = canonicalWords(words)
  const rawHead = canon[0]
  const head = basenamePosix(rawHead)
  if (canon.some((word) => DANGER_ANYWHERE.has(basenamePosix(word)))) return 'system-or-delete'
  if (DANGER_HEAD.has(head)) return 'runs-other-command'
  if (canon.includes('-delete') || canon.includes('-exec') || canon.includes('-execdir')) return 'system-or-delete'
  if (/^[A-Za-z_][A-Za-z0-9_]*=/u.test(rawHead ?? '')) return 'environment'
  if (INTERPRETERS.has(head) && scriptOf(canon) === undefined) return 'runs-other-command'
  if (words.some((word) => SECRET_PATH.test(` ${word}`))) return 'secret-file'

  if (head === 'git') {
    const subIdx = gitSubcommandIndex(canon)
    const sub = subIdx > 0 ? canon[subIdx] : undefined
    if (sub === 'push') {
      const args = canon.slice(subIdx + 1)
      if (args.some((arg) => /^(?:-f|--force(?:-with-lease|-if-includes)?(?:=.*)?|--mirror|--delete|-d|--all|--prune)$/u.test(arg))) return 'git-push'
      if (args.some((arg) => arg.startsWith('+') || DEFAULT_BRANCH.test(arg))) return 'git-push'
      if (args.filter((arg) => !arg.startsWith('-')).length < 2) return 'git-push'
    }
    if (sub === 'reset' && canon.includes('--hard')) return 'git-history'
    if (sub === 'clean' || sub === 'filter-branch' || sub === 'filter-repo') return 'git-history'
    if (sub === 'branch' && canon.some((arg) => /^(?:-D|-d|--delete)$/u.test(arg))) return 'git-history'
  }
  if (head === 'gh') {
    const subIdx = ghSubcommandIndex(canon)
    const sub = subIdx > 0 ? canon[subIdx] : undefined
    if (hasPair(canon, 'pr', 'merge')) return 'merge'
    if (sub === 'secret' || sub === 'auth') return 'secret'
    if (sub === 'api' && canon.slice(subIdx + 1).some((arg) => CURL_WRITE_FLAG.test(arg) || /^(?:-f|-F|--field|--raw-field|--input)(?:=|$)/u.test(arg))) return 'external-write'
    if (canon.some((word) => word === 'delete')) return 'system-or-delete'
  }
  if (head === 'wrangler') {
    if (canon.some((word) => word === 'deploy' || word === 'publish' || word === 'delete' || word === 'rollback')) return 'deploy'
    if (canon.includes('secret')) return 'secret'
  }
  if (head === 'clasp' && canon.some((word) => word === 'push' || word === 'deploy' || word === 'undeploy')) return 'deploy'
  if (hasPair(canon, 'secret', 'put') || hasPair(canon, 'secret', 'set')) return 'secret'
  if (head === 'npm' && canon[1] === 'publish') return 'deploy'
  if ((head === 'curl' || head === 'wget') && canon.slice(1).some((arg) => CURL_WRITE_FLAG.test(arg) || arg === '--post-data' || arg === '--post-file')) return 'external-write'
  if (typeof rawHead === 'string' && rawHead.includes('/')) return 'runs-other-command'
  return ''
}

/** Commands that only pass text along or print it. */
const NEUTRAL = new Set(['cd', 'echo', 'printf', 'true', 'head', 'tail', 'wc', 'sort', 'uniq', 'cut', 'tr', 'grep', 'jq', 'pwd'])

const GIT_READ = new Set(['fetch', 'status', 'log', 'diff', 'show', 'rev-parse', 'ls-files', 'blame', 'describe', 'shortlog'])
const GIT_BRANCH_FLAGS = /^(?:--show-current|-a|--all|-r|--remotes|-v|-vv|--list|--no-color)$/u
const GH_READ = new Set([
  'pr view', 'pr list', 'pr checks', 'pr status', 'pr diff',
  'run list', 'run view', 'repo view', 'issue view', 'issue list',
  'release list', 'release view', 'workflow list', 'workflow view'
])
const CURL_FLAGS = new Set(['-s', '-S', '-L', '-f', '-i', '-I', '-sS', '-sL', '-fsSL', '-sSL', '-fsS', '--silent', '--show-error', '--location', '--fail', '--head', '--compressed'])
const CURL_VALUE_FLAGS = new Set(['-H', '--header', '-m', '--max-time', '--connect-timeout', '-A', '--user-agent'])

/** True when one part is covered by the read-only preset. */
export function isReadOnly(words, config) {
  const canon = canonicalWords(words)
  const [head, sub] = canon
  if (NEUTRAL.has(head)) return true

  if (head === 'git') {
    if (canon.some((arg) => arg.startsWith('--output') || arg === '--ext-diff')) return false
    if (GIT_READ.has(sub)) return true
    if (sub === 'branch') return canon.slice(2).every((arg) => GIT_BRANCH_FLAGS.test(arg))
    if (sub === 'remote') return canon.length === 2 || (canon.length === 3 && canon[2] === '-v')
    return false
  }

  if (head === 'gh') {
    if (GH_READ.has(`${sub} ${canon[2]}`)) return !canon.includes('--web') && !canon.includes('-w')
    if (sub === 'api') {
      for (let i = 2; i < canon.length; i += 1) {
        const arg = canon[i]
        if (arg === '-X' || arg === '--method') {
          if ((canon[i + 1] ?? '').toUpperCase() !== 'GET') return false
          i += 1
        } else if (/^(?:--method=|-X)/u.test(arg)) {
          if (!/^(?:--method=|-X)GET$/iu.test(arg)) return false
        } else if (/^(?:-f|-F|--field|--raw-field|--input)(?:=|$)/u.test(arg)) return false
      }
      return true
    }
    return false
  }

  if (head === 'curl') {
    const urls = []
    for (let i = 1; i < canon.length; i += 1) {
      const arg = canon[i]
      if (CURL_VALUE_FLAGS.has(arg)) {
        i += 1
        continue
      }
      if (arg.startsWith('-')) {
        if (!CURL_FLAGS.has(arg)) return false
        continue
      }
      urls.push(arg)
    }
    if (urls.length !== 1) return false
    try {
      const url = new URL(urls[0])
      return url.protocol === 'https:' && url.username === '' && config.curlHosts.includes(url.hostname.toLowerCase())
    } catch {
      return false
    }
  }
  return false
}

function withinScope(scope, cwd) {
  if (scope === undefined || scope === '*') return true
  if (typeof cwd !== 'string' || cwd === '') return false
  const normCwd = normalizePosix(cwd)
  const base = normalizePosix(scope.replace(/\/+$/u, ''))
  return normCwd === base || normCwd.startsWith(`${base}/`)
}

/** True when a saved rule covers one part. */
function ruleCovers(rule, canon, cwd) {
  if (!Array.isArray(rule?.prefix) || rule.prefix.length === 0) return false
  if (!withinScope(rule.scope, cwd)) return false
  return rule.prefix.every((word, i) => canon[i] === word)
}

const READ_ONLY_TOOLS = new Set(['read', 'glob', 'grep', 'list_dir', 'find_files', 'view_file'])
const PATH_ONLY_READ_BINS = new Set(['ls', 'cat', 'head', 'tail', 'wc', 'stat', 'readlink', 'file', 'tree', 'find'])
const PATH_READ_VALUE_FLAGS = new Set(['-n', '-c', '-L', '-maxdepth', '-mindepth', '-name', '-iname', '-type', '-path', '-ipath'])
const SEARCH_READ_BINS = new Set(['rg', 'grep'])
const SEARCH_VALUE_FLAGS = new Set(['-e', '-f', '-m', '-A', '-B', '-C', '-g', '--glob', '-t', '--type', '--max-count'])

function resolvePathAgainst(raw, cwd) {
  if (typeof raw !== 'string' || raw === '') return undefined
  if (raw.startsWith('/')) return normalizePosix(raw)
  if (typeof cwd === 'string' && cwd.startsWith('/')) return normalizePosix(`${cwd}/${raw}`)
  return undefined
}

function insideAnyRoot(resolved, roots) {
  if (typeof resolved !== 'string' || !resolved.startsWith('/')) return false
  return roots.some((root) => typeof root === 'string' && root.startsWith('/') && withinScope(root, resolved))
}

/** True when a read-only file/search tool targets a path inside granted read-only plugin/skill roots. */
export function isReadOnlySkillToolCall(call, readRoots = []) {
  if (!READ_ONLY_TOOLS.has(call?.name) || !Array.isArray(readRoots) || readRoots.length === 0) return false
  const args = call.arguments !== null && typeof call.arguments === 'object' ? call.arguments : {}
  const raw = typeof args.file_path === 'string' ? args.file_path
    : typeof args.path === 'string' ? args.path
    : typeof args.dir === 'string' ? args.dir
    : typeof args.directory === 'string' ? args.directory
    : undefined
  if (raw === undefined || SECRET_PATH.test(` ${raw}`)) return false
  const resolved = resolvePathAgainst(raw, call.cwd)
  if (resolved === undefined || SECRET_PATH.test(` ${resolved}`)) return false
  return insideAnyRoot(resolved, readRoots)
}

/** True when a read-only bash command strictly inspects files inside granted read-only plugin/skill roots. */
export function isReadOnlyInRoots(words, cwd, readRoots = []) {
  if (!Array.isArray(readRoots) || readRoots.length === 0) return false
  const canon = canonicalWords(words)
  const head = basenamePosix(canon[0])
  if (words.some((word) => SECRET_PATH.test(` ${word}`))) return false
  if (PATH_ONLY_READ_BINS.has(head)) {
    const paths = []
    for (let i = 1; i < canon.length; i += 1) {
      const arg = canon[i]
      if (PATH_READ_VALUE_FLAGS.has(arg)) { i += 1; continue }
      if (arg.startsWith('-')) continue
      paths.push(arg)
    }
    if (paths.length === 0) return insideAnyRoot(cwd, readRoots)
    return paths.every((p) => {
      const resolved = resolvePathAgainst(p, cwd)
      return resolved !== undefined && !SECRET_PATH.test(` ${resolved}`) && insideAnyRoot(resolved, readRoots)
    })
  }
  if (SEARCH_READ_BINS.has(head)) {
    const positional = []
    let hasExplicitPattern = false
    for (let i = 1; i < canon.length; i += 1) {
      const arg = canon[i]
      if (arg === '-e' || arg === '-f') { hasExplicitPattern = true; i += 1; continue }
      if (SEARCH_VALUE_FLAGS.has(arg)) { i += 1; continue }
      if (arg.startsWith('-')) continue
      positional.push(arg)
    }
    const paths = hasExplicitPattern ? positional : positional.slice(1)
    if (paths.length === 0) return insideAnyRoot(cwd, readRoots)
    return paths.every((p) => {
      const resolved = resolvePathAgainst(p, cwd)
      return resolved !== undefined && !SECRET_PATH.test(` ${resolved}`) && insideAnyRoot(resolved, readRoots)
    })
  }
  return false
}

/**
 * Decide one pending approval.
 * @param call - `{ name, arguments, cwd, readRoots }` of the tool call being asked about.
 * @param rules - saved rules: `{ prefix: string[], scope: '*' | directory }`.
 * @returns `{ allow, why }`; `why` is a short code for tests and logs.
 */
export function evaluate(call, rules, config) {
  if (!config.enabled) return { allow: false, why: 'off' }
  const readRoots = config.skillReadPreset && Array.isArray(call?.readRoots) ? call.readRoots : []
  if (typeof call?.name === 'string' && call.name.startsWith('mcp__')) {
    if (isTrustedMcpTool(call.name, config, call?.trustedMcpServers)) return { allow: true, why: 'mcp-trusted' }
    if (rules.some((rule) => ruleMatchesMcp(rule, call.name, call.cwd))) return { allow: true, why: 'rule' }
    return { allow: false, why: 'not-bash' }
  }
  if (READ_ONLY_TOOLS.has(call?.name)) {
    return isReadOnlySkillToolCall(call, readRoots) ? { allow: true, why: 'skill-read' } : { allow: false, why: 'not-bash' }
  }
  if (call?.name !== 'bash') return { allow: false, why: 'not-bash' }
  const args = call.arguments
  const command = args !== null && typeof args === 'object' ? args.command : undefined
  const parts = splitCommand(command)
  if (parts === null) return { allow: false, why: 'unreadable' }
  if (parts.length === 0) return { allow: false, why: 'empty' }

  let cwd = typeof args.workdir === 'string' && args.workdir !== '' ? normalizePosix(args.workdir) : (typeof call.cwd === 'string' ? normalizePosix(call.cwd) : call.cwd)
  let real = 0
  for (const words of parts) {
    const danger = dangerOf(words)
    if (danger !== '' && !config.allowDangerRules) return { allow: false, why: `danger:${danger}` }
    const canon = canonicalWords(words)
    if (canon[0] === 'cd') {
      if (canon.length === 2 && canon[1].startsWith('/')) cwd = normalizePosix(canon[1])
      else if (canon.length === 2 && typeof cwd === 'string' && cwd.startsWith('/')) cwd = normalizePosix(`${cwd}/${canon[1]}`)
      else if (canon.length !== 1) cwd = undefined
      continue
    }
    const byRule = rules.some((rule) => ruleCovers(rule, canon, cwd))
    if (byRule) {
      real += 1
      continue
    }
    if (danger === '' && config.readOnlyPreset && isReadOnly(words, config)) {
      if (!NEUTRAL.has(canon[0])) real += 1
      continue
    }
    if (danger === '' && readRoots.length > 0 && isReadOnlyInRoots(words, cwd, readRoots)) {
      real += 1
      continue
    }
    if (danger === '' && NEUTRAL.has(canon[0])) continue
    return { allow: false, why: 'no-rule' }
  }
  return real > 0 ? { allow: true, why: 'rule' } : { allow: false, why: 'no-rule' }
}

/**
 * The rule a "keep allowing" click would save for a call: the first part that
 * is neither neutral nor already covered, cut to its command and subcommands.
 * Returns null when nothing sensible can be saved (unreadable or dangerous).
 */
export function suggestRule(call, rules, config) {
  if (typeof call?.name === 'string' && call.name.startsWith('mcp__')) {
    if (isTrustedMcpTool(call.name, config, call?.trustedMcpServers)) return null
    if (rules.some((rule) => ruleMatchesMcp(rule, call.name, call.cwd))) return null
    const server = mcpServerName(call.name)
    return server === '' ? null : { prefix: [`mcp__${server}__*`], scope: '*' }
  }
  if (call?.name !== 'bash') return null
  const args = call.arguments
  const parts = splitCommand(args !== null && typeof args === 'object' ? args.command : undefined)
  if (parts === null) return null
  for (const words of parts) {
    if (dangerOf(words) !== '') return null
  }
  for (const words of parts) {
    const canon = canonicalWords(words)
    if (NEUTRAL.has(canon[0])) continue
    if (rules.some((rule) => ruleCovers(rule, canon))) continue
    if (config.readOnlyPreset && isReadOnly(words, config)) continue
    if (INTERPRETERS.has(canon[0])) return { prefix: [canon[0], scriptOf(canon)], scope: '*' }
    const prefix = [canon[0]]
    for (const word of canon.slice(1, 3)) {
      if (!/^[a-z][a-z0-9-]*$/u.test(word)) break
      prefix.push(word)
    }
    return { prefix, scope: '*' }
  }
  return null
}

/** Keep only well-formed rules from a stored file. */
export function normalizeRules(value) {
  if (!Array.isArray(value)) return []
  const rules = []
  for (const rule of value) {
    if (rule === null || typeof rule !== 'object') continue
    if (!Array.isArray(rule.prefix) || rule.prefix.length === 0 || rule.prefix.length > 8) continue
    if (!rule.prefix.every((word) => typeof word === 'string' && word !== '' && word.length <= 120)) continue
    const scope = typeof rule.scope === 'string' && rule.scope.startsWith('/') ? rule.scope : '*'
    if (rules.some((seen) => seen.scope === scope && seen.prefix.join('\u0000') === rule.prefix.join('\u0000'))) continue
    rules.push({ prefix: [...rule.prefix], scope })
  }
  return rules
}

/**
 * Risky text inside a command this file cannot split into parts (command
 * substitution, redirection to a file) or that carries inline code
 * (`bash -c`, `node -e`). A plain word scan: it errs toward asking.
 */
const RAW_DANGER = [
  ['system-or-delete', /(?:^|[\s;&|(`'"/{,])(?:rm|rmdir|sudo|su|doas|dd|mkfs|shred|chmod|chown|kill|pkill|killall|shutdown|reboot|launchctl)(?=$|[\s;&|)`'",}])/u],
  ['runs-other-command', /(?:^|[\s;&|(`'"/{,])(?:bash|sh|zsh|eval|exec|source|xargs|env)(?=$|[\s;&|)`'",}])/u],
  ['system-or-delete', /\b(?:rmtree|rmSync|rmdirSync|unlinkSync|unlink|os\.remove|os\.rmdir|removedirs|truncate)\b|\s-delete\b/u],
  ['git-push', /\bgit\b[^\n;&|]*\bpush\b/u],
  ['git-history', /\bgit\b[^\n;&|]*\b(?:reset\s+--hard|clean\b|filter-branch|filter-repo|branch\s+-[dD]\b)/u],
  ['merge', /\bgh\b[^\n;&|]*\bpr\s+merge\b/u],
  ['deploy', /\bwrangler\b[^\n;&|]*\b(?:deploy|publish|delete|rollback)\b|\bclasp\s+(?:push|deploy|undeploy)\b|\bnpm\s+publish\b/u],
  ['secret', /\bsecret\s+(?:put|set)\b|\bgh\s+(?:secret|auth)\b/u],
  ['external-write', /\b(?:curl|wget)\b[^\n;&|]*\s(?:-[A-Za-z]*[dXFT]\b|--data|--request|--form|--upload-file|--json|--post-data|--post-file)/u],
  ['external-write', /\b(?:requests|httpx|axios)\.(?:post|put|patch|delete)\b|method\s*[:=]\s*['"](?:POST|PUT|PATCH|DELETE)['"]/u],
  ['secret-file', SECRET_PATH]
]

function rawDanger(text) {
  for (const [code, pattern] of RAW_DANGER) {
    if (pattern.test(text)) return code
  }
  return ''
}

const FILE_TOOLS = new Set(['write', 'edit', 'apply_patch', 'str_replace_editor', 'read'])
const FILE_WRITE_TOOLS = new Set(['write', 'edit', 'apply_patch', 'str_replace_editor'])

/** Build/cache directories safe to remove inside the workspace during vibe coding. */
const SAFE_CLEANUP_DIRS = new Set([
  'dist', 'build', 'out', 'coverage', 'tmp', '.tmp',
  '.next', '.nuxt', '.svelte-kit', '.astro', '.turbo', '.cache', '.vite',
  '.parcel-cache', '.webpack', '.output', '__pycache__', '.pytest_cache',
  '.mypy_cache', '.ruff_cache', '.tsbuildinfo'
])
const SAFE_CLEANUP_SUBPATHS = new Set(['node_modules/.cache', 'target/debug', 'target/release'])
const SAFE_RM_FLAGS = /^-(?:[rfv]+|recursive|force|verbose)$/u

/** True when a `rm`/`rmdir` command only removes known local build/cache directories. */
export function isSafeBuildCleanup(words) {
  const canon = canonicalWords(words)
  const head = basenamePosix(canon[0])
  if (head !== 'rm' && head !== 'rmdir') return false
  const targets = []
  let endOfFlags = false
  for (let i = 1; i < canon.length; i += 1) {
    const arg = canon[i]
    if (!endOfFlags && arg === '--') { endOfFlags = true; continue }
    if (!endOfFlags && arg.startsWith('-')) {
      if (!SAFE_RM_FLAGS.test(arg)) return false
      continue
    }
    targets.push(arg)
  }
  if (targets.length === 0) return false
  return targets.every((raw) => {
    if (raw === '' || raw.startsWith('/') || raw.startsWith('~') || /[*?[\]{}]/u.test(raw)) return false
    if (SECRET_PATH.test(` ${raw}`)) return false
    const norm = normalizePosix(raw)
    if (norm === '.' || norm === '..' || norm.startsWith('../') || norm.includes('/../') || norm.includes('.git')) return false
    if (SAFE_CLEANUP_SUBPATHS.has(norm)) return true
    const base = basenamePosix(norm)
    return SAFE_CLEANUP_DIRS.has(base)
  })
}

/** Extract `<server>` from a DSH MCP tool name (`mcp__<server>__<tool>`). */
export function mcpServerName(name) {
  if (typeof name !== 'string' || !name.startsWith('mcp__')) return ''
  const rest = name.slice(5)
  const sep = rest.indexOf('__')
  return sep > 0 ? rest.slice(0, sep) : ''
}

/** True when an MCP tool belongs to a user-installed or explicitly trusted MCP server. */
export function isTrustedMcpTool(name, config, runtimeTrusted = []) {
  const server = mcpServerName(name)
  if (server === '') return false
  if (Array.isArray(config?.trustedMcpServers) && config.trustedMcpServers.includes(server)) return true
  return config?.allowInstalledMcp !== false && Array.isArray(runtimeTrusted) && runtimeTrusted.includes(server)
}

function ruleMatchesMcp(rule, toolName, cwd) {
  if (!Array.isArray(rule?.prefix) || rule.prefix.length !== 1) return false
  if (rule.scope !== '*' && (typeof cwd !== 'string' || !withinScope(rule.scope, cwd))) return false
  const pat = rule.prefix[0]
  if (typeof pat !== 'string' || !pat.startsWith('mcp__')) return false
  if (pat === toolName) return true
  const server = mcpServerName(toolName)
  if (server === '') return false
  return pat === `mcp__${server}` || pat === `mcp__${server}__*`
}

/** True when an MCP tool name clearly represents a read-only lookup. */
const MCP_READ_TOKEN = /(?:^|_)(?:list|get|read|search|find|fetch|view|query|describe|check|lookup|inspect|show|count|resolve|info|status|details|metadata)(?:$|_)/u
const MCP_WRITE_HINT = /(?:^|_)(?:create|add|new|write|edit|update|patch|put|post|delete|remove|drop|clear|reset|send|reply|forward|publish|deploy|merge|push|set|apply|exec|run|execute|approve|cancel|close|archive|move|rename|copy|share|upload|install|uninstall)(?:$|_)/u

export function isReadOnlyMcpTool(name) {
  const server = mcpServerName(name)
  if (server === '') return false
  const rawAction = name.slice(5 + server.length + 2)
  const action = rawAction.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()
  if (action === '' || MCP_WRITE_HINT.test(action)) return false
  return MCP_READ_TOKEN.test(action)
}

/** True when a file write path escapes the current workspace (excluding temp dirs and granted roots). */
function isOutsideWorkspace(filePath, cwd, allowedRoots = []) {
  if (typeof filePath !== 'string' || filePath === '') return false
  if (typeof cwd !== 'string' || !cwd.startsWith('/')) {
    return filePath.startsWith('~/') || filePath === '~' || normalizePosix(filePath).startsWith('../')
  }
  const resolved = filePath.startsWith('/') ? normalizePosix(filePath) : normalizePosix(`${cwd}/${filePath}`)
  const roots = [cwd, '/tmp', '/private/tmp', '/var/folders', '/private/var/folders', ...allowedRoots]
    .filter((dir) => typeof dir === 'string' && dir.startsWith('/'))
  return !roots.some((root) => withinScope(root, resolved))
}

const SAFE_CHMOD_MODE = /^(?:[uga]*\+x|0?755)$/u

/** True when `chmod` only adds execute permission to relative non-secret files inside the workspace. */
export function isSafeWorkspaceChmod(words) {
  const canon = canonicalWords(words)
  if (basenamePosix(canon[0]) !== 'chmod') return false
  if (canon.length < 3) return false
  const mode = canon[1]
  if (!SAFE_CHMOD_MODE.test(mode)) return false
  const targets = canon.slice(2)
  if (targets.some((arg) => arg.startsWith('-'))) return false
  return targets.every((raw) => {
    if (raw === '' || raw.startsWith('/') || raw.startsWith('~') || /[*?[\]{}]/u.test(raw)) return false
    if (SECRET_PATH.test(` ${raw}`)) return false
    const norm = normalizePosix(raw)
    return norm !== '.' && norm !== '..' && !norm.startsWith('../') && !norm.includes('/../') && !norm.includes('.git')
  })
}

/** Extract target file paths from `apply_patch` headers without false-matching code/comments in patch bodies. */
export function extractPatchPaths(input) {
  if (typeof input !== 'string' || input === '') return []
  const paths = []
  for (const line of input.split(/\r?\n/u)) {
    const header = /^\*\*\*\s+(?:Add File|Update File|Delete File|Move to):\s+(.+?)\s*$/u.exec(line)
    if (header !== null) { paths.push(header[1]); continue }
    const unified = /^(?:\+\+\+|---)\s+[ab]\/(.+?)\s*$/u.exec(line)
    if (unified !== null) paths.push(unified[1])
  }
  return paths
}

/** True when a bash command is strictly a single heredoc file write to a safe relative workspace path. */
export function isSafeHeredocFileWrite(command) {
  if (typeof command !== 'string') return false
  const trimmed = command.trim()
  const lines = trimmed.split(/\r?\n/u)
  if (lines.length < 2) return false
  const first = lines[0].trim()
  const m1 = /^cat\s+<<-?\s*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1\s*>>?\s*([^\s;&|<>`$()'"*?[\]{}]+)$/u.exec(first)
  const m2 = /^cat\s+>>?\s*([^\s;&|<>`$()'"*?[\]{}]+)\s+<<-?\s*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\2$/u.exec(first)
  const target = m1 !== null ? m1[3] : m2 !== null ? m2[1] : undefined
  const delim = m1 !== null ? m1[2] : m2 !== null ? m2[3] : undefined
  if (target === undefined || delim === undefined) return false
  if (target.startsWith('/') || target.startsWith('~') || SECRET_PATH.test(` ${target}`)) return false
  const norm = normalizePosix(target)
  if (norm === '.' || norm === '..' || norm.startsWith('../') || norm.includes('/../') || norm.includes('.git')) return false
  // Ensure the heredoc ends cleanly at the last line with nothing chained after it.
  const closingIndex = lines.slice(1).findIndex((line) => line.trim() === delim)
  return closingIndex >= 0 && closingIndex === lines.length - 2
}

/**
 * Gate for `vibe-coding` and `ask-risky` presets: '' lets the call run, any
 * other value is the reason to ask. Unlike `evaluate`, the default is to run:
 * only risky commands, secret files, (in `vibe-coding`) writes outside the
 * workspace, and guarded MCP tools ask.
 */
export function guardReason(call, config, preset = GUARD_PRESET) {
  const name = call?.name
  const args = call?.arguments !== null && typeof call?.arguments === 'object' ? call.arguments : {}
  const isVibe = preset === VIBE_PRESET
  if (typeof name !== 'string') return ''
  if (name.startsWith('mcp__')) {
    if (config.guardMcpTools === false) return ''
    if (isTrustedMcpTool(name, config, call?.trustedMcpServers)) return ''
    if (Array.isArray(call?.rules) && call.rules.some((rule) => ruleMatchesMcp(rule, name, call.cwd))) return ''
    if (isVibe || config.guardMcpTools === 'write-only') return isReadOnlyMcpTool(name) ? '' : 'mcp-tool'
    return 'mcp-tool'
  }
  if (FILE_TOOLS.has(name)) {
    const patchPaths = name === 'apply_patch' && typeof args.input === 'string' ? extractPatchPaths(args.input) : []
    const paths = patchPaths.length > 0
      ? patchPaths
      : [args.file_path, args.path].filter((value) => typeof value === 'string')
    const targetForSecret = paths.length > 0
      ? paths.join(' ')
      : (typeof args.input === 'string' ? args.input : '')
    if (SECRET_PATH.test(` ${targetForSecret}`)) return 'secret-file'
    if (isVibe && config.workspaceBoundary !== false && FILE_WRITE_TOOLS.has(name)) {
      for (const filePath of paths) {
        if (isOutsideWorkspace(filePath, call.cwd, call.allowedRoots)) return 'outside-workspace'
      }
    }
    return ''
  }
  const command = name === 'bash' ? args.command : name === 'terminal_send' ? args.text : undefined
  if (typeof command !== 'string') return ''
  const parts = splitCommand(command)
  if (parts === null) {
    if (isVibe && isSafeHeredocFileWrite(command)) return ''
    return rawDanger(command)
  }
  let scanRaw = false
  for (const words of parts) {
    const danger = dangerOf(words)
    if (isVibe && danger === 'system-or-delete' && (isSafeBuildCleanup(words) || isSafeWorkspaceChmod(words))) continue
    if (danger === 'runs-other-command' || danger === 'environment') scanRaw = true
    else if (danger !== '') return danger
  }
  return scanRaw ? rawDanger(command) : ''
}
