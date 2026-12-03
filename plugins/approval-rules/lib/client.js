// DSH 승인 창에 "항상 허용" 버튼을 더하는 화면 쪽 번들.
// 이 파일(lib/client.js)은 scripts/build.mjs가 src/client.template.js와 core.js로 만든다. 직접 고치지 않는다.
window.__ModuleLoader__.load({
  id: '@dsh-korean/approval-rules',
  factory(require) {
    /**
     * Approval rules: decide whether one pending approval may be answered by a
     * rule the user saved (or by the read-only preset) instead of a prompt.
     *
     * Everything here is pure. A bash command passes only when every part of it
     * matches a rule; anything this file cannot read with certainty is left to
     * the human prompt. The danger list always wins over a rule.
     */
    
    /** Defaults for every tunable value. */
    const DEFAULTS = Object.freeze({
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
    const VIBE_PRESET = 'vibe-coding'
    const GUARD_PRESET = 'ask-risky'
    const GUARDED_PRESETS = Object.freeze([VIBE_PRESET, GUARD_PRESET])
    
    /** Clamp user configuration into known shapes. */
    function normalizeConfig(config = {}) {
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
    function splitCommand(command) {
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
    function canonicalWords(words) {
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
    function dangerOf(words) {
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
    function isReadOnly(words, config) {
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
    function isReadOnlySkillToolCall(call, readRoots = []) {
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
    function isReadOnlyInRoots(words, cwd, readRoots = []) {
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
    function evaluate(call, rules, config) {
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
    function suggestRule(call, rules, config) {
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
    function normalizeRules(value) {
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
    function isSafeBuildCleanup(words) {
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
    function mcpServerName(name) {
      if (typeof name !== 'string' || !name.startsWith('mcp__')) return ''
      const rest = name.slice(5)
      const sep = rest.indexOf('__')
      return sep > 0 ? rest.slice(0, sep) : ''
    }
    
    /** True when an MCP tool belongs to a user-installed or explicitly trusted MCP server. */
    function isTrustedMcpTool(name, config, runtimeTrusted = []) {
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
    
    function isReadOnlyMcpTool(name) {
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
    function isSafeWorkspaceChmod(words) {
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
    function extractPatchPaths(input) {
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
    function isSafeHeredocFileWrite(command) {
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
    function guardReason(call, config, preset = GUARD_PRESET) {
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

    const CLIENT_CONFIG = normalizeConfig()

    /** The bash command of a started tool call, read the way DSH's own approval detail reads it. */
    function commandOf(snapshot, callId) {
      try {
        for (const node of snapshot.nodes.values()) {
          const root = node.kind === 'tool-call' ? node.data.root : undefined
          if (root === undefined || root.callId !== callId || 'kind' in root || root.phase !== 'start') continue
          if (root.name !== 'bash') return undefined
          const command = JSON.parse(root.argsRaw).command
          return typeof command === 'string' && command.length > 0 ? command : undefined
        }
      } catch {
        // An unreadable call simply gets no "always allow" button.
      }
      return undefined
    }

    /** The rule an "always allow" click would save, as command words, or undefined. */
    function ruleFor(command) {
      if (command === undefined) return undefined
      const rule = suggestRule({ name: 'bash', arguments: { command } }, [], CLIENT_CONFIG)
      if (rule === null) return undefined
      // The words travel inside a slash command; keep to ones that need no quoting.
      return rule.prefix.every((word) => /^[\w@.:/+=-]+$/u.test(word)) ? rule.prefix : undefined
    }

    const ESCALATION = /^Allow this operation with (\S+) permissions: ([\s\S]*)$/u
    const MODE_LABELS = {
      ko: { 'danger-full-access': '전체 접근', 'workspace-write': '작업 공간 쓰기', 'read-only': '읽기 전용', 'vibe-coding': '바이브 코딩', 'ask-risky': '위험만 묻기' },
      zh: { 'danger-full-access': '完全访问', 'workspace-write': '工作区写入', 'read-only': '只读', 'vibe-coding': '氛围编程', 'ask-risky': '仅询问高风险' },
      ja: { 'danger-full-access': 'フルアクセス', 'workspace-write': 'ワークスペース書き込み', 'read-only': '読み取り専用', 'vibe-coding': 'バイブコーディング', 'ask-risky': '危険時のみ確認' },
      es: { 'danger-full-access': 'acceso completo', 'workspace-write': 'escritura en el espacio de trabajo', 'read-only': 'solo lectura', 'vibe-coding': 'Vibe Coding', 'ask-risky': 'Solo riesgos' },
      fr: { 'danger-full-access': 'accès complet', 'workspace-write': 'écriture dans l’espace de travail', 'read-only': 'lecture seule', 'vibe-coding': 'Vibe Coding', 'ask-risky': 'Risques uniquement' },
      de: { 'danger-full-access': 'Vollzugriff', 'workspace-write': 'Arbeitsbereich-Schreibzugriff', 'read-only': 'schreibgeschützt', 'vibe-coding': 'Vibe Coding', 'ask-risky': 'Nur bei Risiko fragen' },
      ru: { 'danger-full-access': 'полным доступом', 'workspace-write': 'записью в рабочую область', 'read-only': 'только чтение', 'vibe-coding': 'Вайб-кодинг', 'ask-risky': 'Спрашивать при риске' },
      pt: { 'danger-full-access': 'acesso total', 'workspace-write': 'escrita no espaço de trabalho', 'read-only': 'somente leitura', 'vibe-coding': 'Vibe Coding', 'ask-risky': 'Perguntar apenas riscos' }
    }
    const ESCALATION_TEMPLATES = {
      ko: (mode, reason) => `${mode} 권한으로 이 명령을 실행해도 될까요? ${reason}`,
      zh: (mode, reason) => `是否允许使用${mode}权限执行此操作？${reason}`,
      ja: (mode, reason) => `${mode}権限でこの操作を実行してもよろしいですか？ ${reason}`,
      es: (mode, reason) => `¿Permitir esta operación con permisos de ${mode}? ${reason}`,
      fr: (mode, reason) => `Autoriser cette opération avec les autorisations « ${mode} » ? ${reason}`,
      de: (mode, reason) => `Diesen Vorgang mit ${mode}-Berechtigungen ausführen? ${reason}`,
      ru: (mode, reason) => `Разрешить эту операцию с правами (${mode})? ${reason}`,
      pt: (mode, reason) => `Permitir esta operação com permissões de ${mode}? ${reason}`
    }

    /** DSH's sandbox-escalation prompt ships only in English; add translations and keep the agent's own reason. */
    function withKoreanTitle(display) {
      if (typeof display.en !== 'string') return display
      const match = ESCALATION.exec(display.en)
      if (match === null) return display
      const extra = {}
      let changed = false
      for (const [lang, format] of Object.entries(ESCALATION_TEMPLATES)) {
        if (typeof display[lang] === 'string') continue
        const mode = MODE_LABELS[lang]?.[match[1]] ?? match[1]
        extra[lang] = format(mode, match[2])
        changed = true
      }
      return changed ? { ...display, ...extra } : display
    }

    /**
     * The stock approval card with one more button. Everything else — title,
     * command detail, keys, allow once, reject — is DSH's own card.
     */
    function ApprovalRulesPanel(props) {
      const approval = props.matched
      const command = props.useChat((snapshot) => commandOf(snapshot, approval.callId))
      const prefix = ruleFor(command)
      const reason = approval.displayReason === undefined ? approval.reason : props.resolveText(withKoreanTitle(approval.displayReason))
      const input = {
        requestKey: approval.key,
        title: reason ?? props.resolveText({
          en: `The ${approval.toolName} tool asks to run with more access`,
          ko: `${approval.toolName} 도구가 권한 상승 실행을 요청해요`,
          zh: `${approval.toolName} 工具请求更高权限执行`,
          ja: `${approval.toolName} ツールが権限昇格での実行を求めています`,
          es: `La herramienta ${approval.toolName} solicita ejecutarse con más acceso`,
          fr: `L’outil ${approval.toolName} demande plus d’autorisations`,
          de: `Das Werkzeug ${approval.toolName} bittet um erweiterte Rechte`,
          ru: `Инструмент ${approval.toolName} запрашивает повышенные права`,
          pt: `A ferramenta ${approval.toolName} pede execução com mais acesso`
        }),
        callId: approval.callId,
        canAnswer: () => approval.answerable,
        onAllow: () => approval.answer('allowed-once'),
        onReject: () => approval.answer('rejected')
      }
      if (prefix !== undefined) {
        const shown = prefix.join(' ')
        input.description = props.resolveText({
          en: `"Always allow" stops asking for commands that start with ${shown}. See them with /allow.`,
          ko: `"항상 허용"을 누르면 ${shown}(으)로 시작하는 명령은 다시 묻지 않아요. /allow 로 확인하고 지울 수 있어요.`,
          zh: `点击“始终允许”后，以 ${shown} 开头的命令将不再询问。可使用 /allow 查看或删除。`,
          ja: `「常に許可」を押すと ${shown} で始まるコマンドは次回から確認しません。/allow で確認・削除できます。`,
          es: `"Permitir siempre" deja de preguntar por comandos que empiezan por ${shown}. Consúltalos con /allow.`,
          fr: `« Toujours autoriser » ne redemande plus pour les commandes commençant par ${shown}. Gérez-les via /allow.`,
          de: `„Immer erlauben“ fragt bei Befehlen mit ${shown} nicht mehr nach. Mit /allow verwalten.`,
          ru: `«Разрешать всегда» отключает запросы для команд, начинающихся с ${shown}. Список: /allow.`,
          pt: `"Sempre permitir" para de perguntar para comandos que começam com ${shown}. Veja com /allow.`
        })
        input.onAlways = async () => {
          // Answer first: the waiting call must never depend on the rule being saved.
          await approval.answer('allowed-once')
          props.saveRule(approval.sessionId, shown)
        }
      }
      return props.renderFactorySlot('conversation.approval.card', input)
    }

    /** Take over only bash approvals; everything else stays with DSH's own panel. */
    function selectApproval(owner) {
      try {
        const pending = owner?.pendingInteraction
        if (pending?.kind !== 'approval' || pending.toolName !== 'bash') return null
        if (typeof pending.callId !== 'string' || typeof pending.answer !== 'function') return null
        return pending
      } catch {
        return null
      }
    }

    // ---- 플러그인 권한("바이브 코딩", "위험만 묻기")의 메뉴 아이콘 ----
    // DSH의 권한 메뉴는 자기 프리셋 넷에만 아이콘을 그린다. 이 플러그인이 더한 프리셋에는
    // 아이콘 자리가 없어서, 메뉴 줄과 입력창 버튼이 그려진 뒤에 같은 모양의 아이콘을 끼워 넣는다.
    const PRESET_LABEL = '위험만 묻기'
    const VIBE_LABEL = '바이브 코딩'
    const PRESET_MARK = 'data-approval-rules-preset'
    const ICON_MARK = 'data-approval-rules-icon'
    const SHIELD_KEY = 'dsh-approval-rules:shield'
    const SVG_NS = 'http://www.w3.org/2000/svg'
    // 옆 아이콘의 방패 선을 아직 못 읽었을 때 쓰는 자체 방패(16칸).
    const OWN_SHIELD = 'M8 1.95C8.45 1.95 8.9 2.03 9.33 2.19L13.9 3.9V7.1C13.9 11.5 10.6 13.55 8 14.55C5.4 13.55 2.1 11.5 2.1 7.1V3.9L6.67 2.19C7.1 2.03 7.55 1.95 8 1.95Z'
    // 방패 안의 물음표("위험만 묻기"): 갈고리와 점. 옆의 느낌표 아이콘과 같은 굵기(1)와 높이에 맞췄다.
    const QUESTION_HOOK = 'M6.3 6.5C6.3 5.55 7.05 4.85 8 4.85C8.95 4.85 9.7 5.5 9.7 6.4C9.7 7.75 8 7.75 8 9.4'
    const QUESTION_DOT = 'M8 10.81V11.81'
    // 방패 안의 번개("바이브 코딩"): 빠른 개발과 보호 경계를 함께 나타낸다.
    const BOLT_PATH = 'M8.7 4.7L5.8 8.3H8.1L7.3 11.5L10.2 7.9H7.9L8.7 4.7Z'
    const PRESET_TEXT = Object.freeze({
      'vibe-coding': {
        label: { ko: VIBE_LABEL, en: 'Vibe Coding', zh: '氛围编程', ja: 'バイブコーディング', es: 'Vibe Coding', fr: 'Vibe Coding', de: 'Vibe Coding', ru: 'Вайб-кодинг', pt: 'Vibe Coding' },
        description: {
          ko: '프로젝트 안 개발·패키지 설치·빌드 정리·읽기 MCP는 바로 실행하고, 프로젝트 밖 수정·소스 삭제·배포·비밀값·외부 쓰기만 물어요.',
          en: 'Runs in-project dev, installs, builds and read MCPs directly; asks only for edits outside the project, deletes, deploys, secrets or external writes.',
          zh: '项目内开发、安装包、构建清理与只读 MCP 直接放行，仅对项目外修改、删除源码、部署、密钥或外部写入询问确认。',
          ja: 'プロジェクト内の開発・インストール・ビルド・読み取り専用 MCP は即実行し、プロジェクト外の変更・削除・デプロイ・シークレット・外部書き込みのみ確認します。',
          es: 'Ejecuta desarrollo local, instalaciones, compilaciones y MCP de lectura sin preguntar; pide permiso para cambios externos, borrados, despliegues, secretos o escrituras.',
          fr: 'Exécute directement dev local, installations, builds et MCP en lecture ; demande confirmation hors projet, suppressions, déploiements, secrets et écritures externes.',
          de: 'Führt lokale Entwicklung, Installationen, Builds und Lese-MCPs direkt aus; fragt nur bei Änderungen außerhalb, Löschen, Deployments, Secrets oder externem Schreiben.',
          ru: 'Выполняет разработку в проекте, установку, сборку и чтение MCP без запроса; спрашивает при правках вне проекта, удалении, деплое, секретах и внешней записи.',
          pt: 'Executa desenvolvimento local, instalações, builds e MCP de leitura direto; pergunta apenas para edições fora do projeto, exclusões, implantações, segredos ou escrita externa.'
        },
        glyphs: [[BOLT_PATH, true]]
      },
      'ask-risky': {
        label: { ko: PRESET_LABEL, en: 'Ask Risky', zh: '仅询问高风险', ja: '危険時のみ確認', es: 'Solo riesgos', fr: 'Risques uniquement', de: 'Nur bei Risiko fragen', ru: 'Спрашивать при риске', pt: 'Perguntar apenas riscos' },
        description: {
          ko: '전체 접근으로 실행하고, 삭제·기본 브랜치 Push·병합·배포·비밀값·외부 쓰기만 승인을 물어요.',
          en: 'Runs with full access and asks approval only for deletes, default-branch pushes, merges, deploys, secrets or external writes.',
          zh: '以完全访问权限运行，仅在涉及删除、推送到默认分支、合并、部署、密钥或外部写入时请求审批。',
          ja: 'フルアクセスで実行し、削除・デフォルトブランチへの Push・マージ・デプロイ・シークレット・外部書き込みのみ承認を求めます。',
          es: 'Ejecuta con acceso completo y solo pide aprobación para borrados, push a rama principal, fusiones, despliegues, secretos o escrituras externas.',
          fr: 'Exécute avec accès complet et demande approbation uniquement pour suppressions, push sur branche principale, fusions, déploiements, secrets ou écritures externes.',
          de: 'Läuft mit Vollzugriff und fragt nur bei Löschen, Push in den Standard-Branch, Merges, Deployments, Secrets oder externem Schreiben nach.',
          ru: 'Работает с полным доступом и спрашивает подтверждение только для удаления, push в основную ветку, слияний, деплоя, секретов и внешней записи.',
          pt: 'Executa com acesso total e pede aprovação apenas para exclusões, push na branch padrão, mesclagens, implantações, segredos ou escrita externa.'
        },
        glyphs: [[QUESTION_HOOK, true], [QUESTION_DOT, false]]
      }
    })
    const PRESET_GLYPHS = Object.freeze({
      [VIBE_LABEL]: PRESET_TEXT['vibe-coding'].glyphs,
      [PRESET_LABEL]: PRESET_TEXT['ask-risky'].glyphs
    })
    const PRESET_LABELS = Object.freeze(Object.keys(PRESET_GLYPHS))
    const PRESET_BY_LABEL = new Map()
    for (const [id, entry] of Object.entries(PRESET_TEXT)) {
      for (const value of Object.values(entry.label)) PRESET_BY_LABEL.set(value, id)
    }

    function localeKeyOf(localeId) {
      if (typeof localeId !== 'string' || localeId.trim() === '') return undefined
      const primary = localeId.trim().split(/[-_]/u)[0].toLowerCase()
      return PRESET_TEXT['ask-risky'].label[primary] !== undefined ? primary : 'en'
    }

    function presetIdOfText(text) {
      return PRESET_BY_LABEL.get(String(text ?? '').trim())
    }

    function presetIdOf(label) {
      return presetIdOfText(label.textContent)
    }

    function storedShield(view) {
      try {
        const value = view.localStorage.getItem(SHIELD_KEY)
        return typeof value === 'string' && /^M[\d\s.,MLCVHZ-]+Z$/u.test(value) ? value : undefined
      } catch {
        return undefined
      }
    }

    /** The shield outline of DSH's own permission icons, read from a neighbouring menu row. */
    function neighbourShield(menu, view) {
      const paths = menu === null ? [] : menu.querySelectorAll('[class*="itemIcon"] svg[viewBox="0 0 16 16"] path:first-child')
      for (const path of paths) {
        const d = path.getAttribute('d') ?? ''
        // Outline icons only: the selected-looking filled variants draw with fill, not stroke.
        if (path.getAttribute('stroke') !== 'currentColor' || !d.endsWith('Z')) continue
        try {
          view.localStorage.setItem(SHIELD_KEY, d)
        } catch {
          // Without storage the outline is simply read again next time.
        }
        return d
      }
      return undefined
    }

    function presetIcon(doc, shield, glyphs) {
      const svg = doc.createElementNS(SVG_NS, 'svg')
      for (const [name, value] of [['width', '16'], ['height', '16'], ['viewBox', '0 0 16 16'], ['fill', 'none'], ['aria-hidden', 'true'], ['stroke-width', '1']]) {
        svg.setAttribute(name, value)
      }
      for (const [d, round] of [[shield, false], ...glyphs]) {
        const path = doc.createElementNS(SVG_NS, 'path')
        path.setAttribute('d', d)
        path.setAttribute('stroke', 'currentColor')
        path.setAttribute('stroke-linejoin', 'round')
        if (round) path.setAttribute('stroke-linecap', 'round')
        svg.appendChild(path)
      }
      return svg
    }

    /** Give every visible custom preset label its icon and localized name, and take back icons whose label changed. */
    function decoratePresetIcons(doc, view, localeId) {
      const lang = localeKeyOf(localeId)
      for (const stale of doc.querySelectorAll(`[${ICON_MARK}]`)) {
        const label = stale.nextElementSibling
        const current = label === null ? '' : label.textContent.trim()
        const id = label === null ? undefined : presetIdOf(label)
        if (id === undefined || stale.getAttribute(ICON_MARK) !== current) stale.remove()
      }
      for (const label of doc.querySelectorAll('[class*="triggerLabel"], [class*="itemLabel"]')) {
        const id = presetIdOf(label)
        if (id === undefined) {
          if (label.getAttribute(PRESET_MARK) && typeof label.removeAttribute === 'function') label.removeAttribute(PRESET_MARK)
          continue
        }
        const entry = PRESET_TEXT[id]
        label.setAttribute(PRESET_MARK, id)
        if (lang !== undefined) {
          const targetLabel = entry.label[lang] ?? entry.label.en
          if (label.textContent.trim() !== targetLabel) label.textContent = targetLabel
          if (/triggerLabel/u.test(label.className) && label.parentElement !== null) {
            const targetDesc = entry.description[lang] ?? entry.description.en
            if (label.parentElement.getAttribute('title') !== targetDesc) label.parentElement.setAttribute('title', targetDesc)
          }
        }
        const text = label.textContent.trim()
        const glyphs = entry.glyphs
        const holder = label.parentElement
        if (holder === null || holder.querySelector(`[${ICON_MARK}], [class*="triggerIcon"], [class*="itemIcon"]`) !== null) continue
        const inMenu = /itemLabel/u.test(label.className)
        const menu = inMenu ? holder.parentElement?.parentElement ?? null : null
        const sibling = menu?.querySelector('[class*="itemIcon"]') ?? null
        const span = doc.createElement('span')
        span.setAttribute(ICON_MARK, text)
        span.setAttribute('aria-hidden', 'true')
        if (inMenu && sibling === null) continue
        span.className = inMenu ? sibling.className : label.className.replace('triggerLabel', 'triggerIcon')
        span.appendChild(presetIcon(doc, neighbourShield(menu, view) ?? storedShield(view) ?? OWN_SHIELD, glyphs))
        holder.insertBefore(span, label)
      }
      // 설정 → 일반 → 권한 줄은 triggerLabel/itemLabel 대신 selector 버튼 안의 첫 텍스트 노드에 라벨을 둔다.
      for (const selector of doc.querySelectorAll('[class*="selector"]')) {
        if (selector.getAttribute('aria-haspopup') !== 'menu') continue
        const textNode = Array.isArray(selector.childNodes)
          ? selector.childNodes.find((node) => node.nodeType === 3 && String(node.nodeValue ?? '').trim() !== '')
          : null
        const id = textNode ? presetIdOfText(textNode.nodeValue) : presetIdOf(selector)
        if (id === undefined) {
          if (selector.getAttribute(PRESET_MARK) && typeof selector.removeAttribute === 'function') selector.removeAttribute(PRESET_MARK)
          continue
        }
        selector.setAttribute(PRESET_MARK, id)
        if (lang !== undefined) {
          const targetLabel = PRESET_TEXT[id].label[lang] ?? PRESET_TEXT[id].label.en
          if (textNode) {
            if (textNode.nodeValue.trim() !== targetLabel) textNode.nodeValue = targetLabel
          } else if (selector.textContent.trim() !== targetLabel) {
            selector.textContent = targetLabel
          }
        }
      }
    }

    /** Keep the icons and preset names synced as DSH redraws its menus or switches language. */
    function watchPresetIcons(view, locale) {
      const doc = view.document
      let queued = false
      const run = () => {
        queued = false
        try {
          const active = typeof locale?.getLocale === 'function' ? locale.getLocale()?.active : undefined
          decoratePresetIcons(doc, view, active)
        } catch {
          // A menu without its icon is still a working menu.
        }
      }
      const observer = new view.MutationObserver(() => {
        if (queued) return
        queued = true
        view.requestAnimationFrame(run)
      })
      observer.observe(doc.body, { childList: true, subtree: true, characterData: true })
      const offLocale = typeof locale?.subscribe === 'function' ? locale.subscribe(run) : () => {}
      run()
      return () => {
        observer.disconnect()
        offLocale()
      }
    }

    // ── `/` 메뉴 줄 모양과 새 세션의 결과 ─────────────────────────
    // DSH는 기본 명령 줄에만 아이콘과 번역 이름을 준다. Host 명령 줄은 `/` 메뉴의 `command` 공급원
    // 후보를 감싸 붙인다. 메시지를 보내기 전인 새 세션에는 DSH가 명령 기록 줄을 그리지 않으므로,
    // 그때만 결과를 입력창 알림으로 보인다. 알림 칸은 줄바꿈을 무시하므로 줄마다 끊어 보이게 한다.
    // 키트 플러그인마다 같은 코드를 둔다(플러그인끼리 코드를 나눠 쓰지 않는다).
    const CORDIS_ORIGINAL = Symbol.for('cordis.original')
    const NOTICE_LINES_CSS = '[role="status"][class$="_notice"]{white-space:pre-line}'

    /** Whether a typed menu query names the row by one of its non-ASCII words ("모델", "승인"). */
    function namesRow(query, words) {
      const fold = (value) => String(value ?? '').normalize('NFC').toLowerCase().replace(/\s+/gu, '')
      const q = fold(query)
      if (q === '' || !/[^\x00-\x7f]/u.test(q)) return false
      return words.map(fold).some((word) => word !== '' && word.includes(q))
    }

    /**
     * Give one Host command row of the `/` command source its icon and title.
     * The wrapper stays in place if another plugin wrapped the source after it,
     * but stops changing rows once disposed.
     * @param {{ command: string, label: () => string, words: () => string[], icon: Function }} face
     */
    function wrapCommandRow(service, face) {
      const target = service?.[CORDIS_ORIGINAL] ?? service
      if (target === null || typeof target !== 'object') return () => {}
      let active = true
      const wrapped = new Map()
      const dress = (row) => (row?.name === face.command ? { ...row, label: face.label(), icon: face.icon } : row)
      const patch = (source) => {
        if (source?.trigger !== '/' || source.name !== 'command' || typeof source.candidates !== 'function') return
        if (wrapped.has(source) || Object.isFrozen(source)) return
        const original = source.candidates
        const wrapper = async (session, request) => {
          const rows = await original.call(source, session, request)
          if (!active || !Array.isArray(rows)) return rows
          if (rows.some((row) => row?.name === face.command) || request?.position !== 'leading' || !namesRow(request?.query, [face.label(), ...face.words()])) return rows.map(dress)
          // A translated title is not in the source's own name search: add the row from the full list.
          const all = await original.call(source, session, { ...request, query: '' })
          const row = Array.isArray(all) ? all.find((candidate) => candidate?.name === face.command) : undefined
          return row === undefined ? rows.map(dress) : [...rows.map(dress), dress(row)]
        }
        wrapped.set(source, { original, wrapper })
        source.candidates = wrapper
      }
      for (const source of target.live?.sources ?? []) patch(source)
      const register = target.registerSource
      const own = Object.prototype.hasOwnProperty.call(target, 'registerSource')
      let registerWrapper
      if (typeof register === 'function') {
        registerWrapper = function (source, ...rest) {
          if (active) patch(source)
          return register.call(this, source, ...rest)
        }
        target.registerSource = registerWrapper
      }
      return () => {
        active = false
        if (registerWrapper !== undefined && target.registerSource === registerWrapper) {
          if (own) target.registerSource = register
          else delete target.registerSource
        }
        for (const [source, { original, wrapper }] of wrapped) if (source.candidates === wrapper) source.candidates = original
        wrapped.clear()
      }
    }

    /** Show a command result as the composer notice, only in a Session that has no turn yet. */
    function showInBlankSession(sessions, sessionId, result) {
      if (typeof result?.text !== 'string' || result.text === '') return false
      try {
        if (sessions?.binding?.(sessionId)?.session?.getSnapshot?.()?.blank !== true) return false
        const actx = sessions.scope?.(sessionId)
        const input = actx?.get?.('conversation')?.input?.for?.(actx)
        if (typeof input?.notify !== 'function') return false
        input.notify(result.kind === 'error' ? 'error' : 'info', result.text)
        return true
      } catch {
        return false
      }
    }

    /** Row face, blank-Session results and multi-line notices for one Host command. */
    function installCommandFace(ctx, face) {
      if (typeof ctx.inject !== 'function') return
      ctx.inject(['inputTriggers'], (scope) => {
        scope.effect(() => wrapCommandRow(scope.inputTriggers, face), `${face.command}: / menu row`)
      })
      ctx.inject(['sessions'], (scope) => {
        // A line sent through DSH's own command path reports here once the Host ran it.
        scope.effect(() => scope.on('command/executed', (sessionId, name, result) => {
          if (name === face.command) showInBlankSession(scope.sessions, sessionId, result)
        }), `${face.command}: result in a blank session`)
      })
      ctx.effect(() => {
        if (typeof document === 'undefined') return () => {}
        const tag = document.createElement('style')
        tag.dataset.dshNoticeLines = face.command
        tag.textContent = NOTICE_LINES_CSS
        document.head.appendChild(tag)
        return () => tag.remove()
      }, `${face.command}: notice lines`)
    }

    const h = require('react').createElement
    /** `/allow` 줄의 Lucide `check-check`(ISC). 메뉴 16칸, 보이는 선 굵기 1. */
    function AllowIcon({ size = 16, className }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, className, 'aria-hidden': true, focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 1.389, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('g', { transform: 'translate(8 8) scale(0.72) translate(-12.37 -12.31)' },
          h('path', { d: 'M18 6 7 17l-5-5' }),
          h('path', { d: 'm22 10-7.5 7.5L13 16' })))
    }
    const ALLOW_FACE = {
      en: 'Approval Rules',
      ko: '승인 규칙',
      zh: '审批规则',
      ja: '承認ルール',
      es: 'Reglas de aprobación',
      fr: "Règles d'approbation",
      de: 'Genehmigungsregeln',
      ru: 'Правила подтверждения',
      pt: 'Regras de aprovação'
    }
    const ALLOW_WORDS = ['승인 규칙', '승인', '허용', '항상 허용', '审批规则', '审批', '允许', '承認ルール', '承認', '許可', 'Правила подтверждения', 'Подтверждение', 'Разрешить', 'Reglas de aprobación', "Règles d'approbation", 'Genehmigungsregeln', 'Regras de aprovação']

    return {
      inject: ['slots', 'locale', 'remote', 'remote.commands'],
      apply(ctx, config = {}) {
        if (config.enabled === false) return
        installCommandFace(ctx, { command: 'allow', label: () => ctx.locale.resolveText(ALLOW_FACE), words: () => ALLOW_WORDS, icon: AllowIcon })
        if (config.presetIcon !== false && typeof window.MutationObserver === 'function') {
          const stop = watchPresetIcons(window, ctx.locale)
          if (typeof ctx.effect === 'function') ctx.effect(() => stop, 'approval-rules: preset icon')
        }
        if (config.alwaysButton === false) return
        const commands = ctx.remote.commands
        const saveRule = (sessionId, shown) => {
          Promise.resolve()
            .then(() => commands.execute(sessionId, `/allow add ${shown}`, []))
            .catch(() => {})
        }
        ctx.slots.inject('conversation.composer', () => ctx.slots.register({
          name: 'conversation.composer',
          priority: 0,
          select: selectApproval,
          inject: () => ({ resolveText: (text) => ctx.locale.resolveText(text), saveRule })
        }, ApprovalRulesPanel))
      },
      _internals: { AllowIcon, wrapCommandRow, showInBlankSession, ApprovalRulesPanel, selectApproval, ruleFor, commandOf, decoratePresetIcons, PRESET_LABEL, VIBE_LABEL, PRESET_LABELS, withKoreanTitle }
    }
  }
})
