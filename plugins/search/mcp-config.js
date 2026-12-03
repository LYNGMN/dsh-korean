/**
 * What the web-search MCP server reads from DSH: the Search plugin's settings in
 * the desktop profile patch, and API keys from the DSH credential file's `refs`.
 * Both stay where the plugin page writes them, so other harnesses follow the
 * order, counts and keys set in DSH. YAML is read with the system Ruby (as
 * ~/.dsh/tools/check_research_preset.sh does), so this needs no npm package.
 * Key values never leave this module except as the resolver's return value.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export const PLUGIN_NAME = '@dsh-korean/search'

/** Where DSH keeps the files this server reads. `env` is usually process.env. */
export function dshPaths(env = process.env) {
  const home = env.DSH_HOME || join(homedir(), '.dsh')
  return {
    home,
    credentials: join(home, '.credentials.yaml'),
    profile: env.DSH_SEARCH_PROFILE || join(home, 'profiles', 'desktop', 'cordis.patch.yml')
  }
}

const RUBY = existsSync('/usr/bin/ruby') ? '/usr/bin/ruby' : 'ruby'

// Loads ARGV[0] as YAML (safe_load on both old and new Psych) and prints the
// part ARGV[1] asks for as JSON: "search" = the Search plugin's config,
// "refs" = the credential file's refs (string values only).
const RUBY_READER = `
require 'yaml'; require 'json'; require 'date'
text = File.read(ARGV[0], encoding: 'UTF-8')
data = begin
  YAML.safe_load(text, permitted_classes: [Date, Time], aliases: true)
rescue ArgumentError
  YAML.safe_load(text, [Date, Time], [], true)
end
out = {}
if ARGV[1] == 'search'
  row = data.is_a?(Array) ? data.find { |x| x.is_a?(Hash) && x['name'] == ARGV[2] } : nil
  out = row['config'] if row.is_a?(Hash) && row['config'].is_a?(Hash)
elsif ARGV[1] == 'refs'
  refs = data.is_a?(Hash) ? data['refs'] : nil
  out = refs.select { |_, v| v.is_a?(String) } if refs.is_a?(Hash)
end
print JSON.generate(out)
`

function readPart(file, part) {
  const output = execFileSync(RUBY, ['-e', RUBY_READER, file, part, PLUGIN_NAME], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    timeout: 10000
  })
  return JSON.parse(output)
}

/** Reads `file` again only when its size or modification time changed. */
function cachedReader(part) {
  const cache = new Map()
  return (file) => {
    let stat
    try {
      stat = statSync(file)
    } catch {
      cache.delete(file)
      return {}
    }
    const stamp = `${stat.mtimeMs}:${stat.size}`
    const hit = cache.get(file)
    if (hit?.stamp === stamp) return hit.value
    let value = {}
    try {
      value = readPart(file, part)
    } catch {
      // An unreadable file behaves like a missing one: defaults, or the environment for keys.
    }
    cache.set(file, { stamp, value })
    return value
  }
}

const readSearch = cachedReader('search')
const readRefs = cachedReader('refs')

/** The Search plugin's config in a DSH profile patch; {} when there is none. */
export function readSearchConfig(profile = dshPaths().profile) {
  return readSearch(profile)
}

/**
 * A key lookup like the plugin's own: the DSH credential file first, then the
 * environment. A missing key is ''.
 */
export function createKeyResolver({ credentials = dshPaths().credentials, env = process.env } = {}) {
  return async (name) => {
    if (!name) return ''
    const refs = readRefs(credentials)
    if (typeof refs[name] === 'string' && refs[name] !== '') return refs[name]
    return env[name] ?? ''
  }
}
