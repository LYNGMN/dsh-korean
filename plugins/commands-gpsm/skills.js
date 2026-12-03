import { lstatSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 네 묶음(gstack·pstack·superpowers·matt) 스킬이 이 컴퓨터 어디에, 어떤 이름으로 깔려 있는지 찾는다.
 *
 * 만든이는 `/<묶음>-<이름>`(접두사) 이름으로 깔지만, 다른 사람은 보통 원래 이름(`review`, `tdd`)이나
 * Claude·Codex 플러그인(`superpowers:brainstorming`)으로 깐다. 그래서 이미 있는 것은 그 이름을 그대로 쓰고,
 * DSH가 부를 수 없는 것만 설치기(setup.js)가 접두사 이름으로 채운다.
 * 원래 이름은 묶음끼리(retro·tdd·teach) 그리고 다른 스킬과 겹치므로, 찾은 파일이 정말 그 묶음 것인지 확인한다.
 */

export const PACKS_FILE = join(dirname(fileURLToPath(import.meta.url)), 'packs.json')
/** 이 플러그인이 만든 감싸개 표식. 이 줄이 있는 파일만 고치거나 지운다. */
export const MARK = '<!-- @dsh-korean/commands-gpsm가 만든 파일: /gpsm-setup이 다시 만들거나 지운다 -->'

export function loadPacks(path = PACKS_FILE) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

/** DSH가 스킬을 읽는 두 곳과, DSH는 못 읽지만 다른 도구가 쓰는 곳. */
export function places(home = homedir()) {
  return {
    dshSkills: join(home, '.dsh', 'skills'),
    agentsSkills: join(home, '.agents', 'skills'),
    sources: join(home, '.agents', 'sources'),
    ownSources: join(home, '.dsh', 'dsh-gpsm', 'sources'),
    claudeSkills: join(home, '.claude', 'skills'),
    pluginCaches: [join(home, '.claude', 'plugins', 'cache'), join(home, '.codex', 'plugins', 'cache')],
  }
}

/** 사람이 부르는 이름: 따로 정한 이름 → 이미 `<묶음>-`이면 그대로 → 앞에 `<묶음>-`. */
export function humanName(pack, original) {
  const renamed = pack.renames?.[original]
  if (renamed) return renamed
  return original.startsWith(`${pack.id}-`) ? original : `${pack.id}-${original}`
}

/** `/gstack-review` 같은 사람 이름 → { pack, original }. 네 묶음 것이 아니면 undefined. */
export function parseHuman(packs, human) {
  for (const pack of packs) {
    const renamed = Object.entries(pack.renames ?? {}).find(([, name]) => name === human)
    if (renamed) return { pack, original: renamed[0] }
  }
  const pack = packs.find((candidate) => human.startsWith(`${candidate.id}-`))
  return pack === undefined ? undefined : { pack, original: human.slice(pack.id.length + 1) }
}

const isFile = (path) => {
  try { return statSync(path).isFile() } catch { return false }
}
const isDir = (path) => {
  try { return statSync(path).isDirectory() } catch { return false }
}
const read = (path) => {
  try { return readFileSync(path, 'utf8') } catch { return undefined }
}
const real = (path) => {
  try { return realpathSync(path) } catch { return undefined }
}

/** 머리말 한 줄 값(name, description). */
export function frontmatterValue(text, key) {
  const head = /^---\r?\n([\s\S]*?)\r?\n---/u.exec(text ?? '')?.[1] ?? ''
  const raw = new RegExp(`^${key}:[ \\t]*(.*)$`, 'mu').exec(head)?.[1]?.trim()
  if (raw === undefined || raw === '') return undefined
  if (raw.startsWith('"')) {
    try { return JSON.parse(raw) } catch { return raw.slice(1, -1) }
  }
  return raw.replace(/^'(.*)'$/u, '$1')
}

/**
 * 폴더가 이 묶음 저장소(또는 그 사본)인가. 저장소 원격 주소, 플러그인 정보 파일 이름, gstack 고유 파일로 본다.
 * @returns {boolean}
 */
export function isPackRoot(pack, dir) {
  const config = read(join(dir, '.git', 'config'))
  if (config !== undefined && config.toLowerCase().includes(`github.com/${pack.source.toLowerCase()}`)) return true
  for (const file of ['.claude-plugin/plugin.json', '.codex-plugin/plugin.json', '.cursor-plugin/plugin.json', 'plugin.json']) {
    const text = read(join(dir, file))
    if (text === undefined) continue
    try {
      if (pack.pluginNames.includes(JSON.parse(text)?.name)) return true
    } catch { /* 깨진 파일은 표식이 아니다 */ }
  }
  if (pack.id === 'gstack') {
    return isFile(join(dir, 'ETHOS.md')) && isFile(join(dir, 'SKILL.md.tmpl')) && frontmatterValue(read(join(dir, 'SKILL.md')), 'name') === 'gstack'
  }
  return false
}

/** SKILL.md 실제 경로가 이 묶음 안에 있는지. 위로 여덟 단계까지 본다. */
export function belongsTo(pack, skillFile) {
  const path = real(skillFile)
  if (path === undefined) return false
  let dir = dirname(path)
  for (let depth = 0; depth < 8 && dir !== dirname(dir); depth += 1) {
    if (isPackRoot(pack, dir)) return true
    dir = dirname(dir)
  }
  return false
}

/** DSH `~/.dsh/skills/<이름>.md` 감싸개가 가리키는 원본 SKILL.md(마지막 절대 경로). */
function wrapperTarget(text) {
  const all = [...String(text ?? '').matchAll(/`(\/[^`\n]*\/SKILL\.md)`/gu)]
  return all.at(-1)?.[1]
}

/**
 * DSH가 `name`으로 부를 수 있는 스킬 파일. `~/.dsh/skills/<이름>.md`(파일·링크), `~/.dsh/skills/<이름>/SKILL.md`,
 * `~/.agents/skills/<이름>/SKILL.md` 순서. 없으면 undefined.
 * @returns {{ file: string, target: string, ours: boolean } | undefined} target은 그 스킬이 따르는 원본 SKILL.md
 */
export function dshEntry(where, name) {
  const md = join(where.dshSkills, `${name}.md`)
  if (isFile(md)) {
    const linked = lstatSync(md).isSymbolicLink()
    const text = read(md)
    const target = linked ? md : (wrapperTarget(text) ?? md)
    return { file: md, target, ours: !linked && text.includes(MARK) }
  }
  for (const file of [join(where.dshSkills, name, 'SKILL.md'), join(where.agentsSkills, name, 'SKILL.md')]) {
    if (isFile(file)) return { file, target: file, ours: false }
  }
  return undefined
}

/**
 * 스킬 하나가 DSH에서 어떻게 불리는지.
 * - `prefixed`: `/<묶음>-<이름>`으로 부를 수 있다(만든이 방식이거나 이 플러그인이 넣음).
 * - `original`: 같은 묶음 것을 원래 이름 `/<이름>`으로 부를 수 있다(다른 사람 방식).
 * - `missing`: DSH에서 부를 수 없다.
 * @returns {{ state: 'prefixed'|'original'|'missing', name?: string, file?: string, ours?: boolean, modelToo?: boolean }}
 */
export function locate(where, pack, original) {
  const human = humanName(pack, original)
  const originalEntry = dshEntry(where, original)
  const originalOk = originalEntry !== undefined && belongsTo(pack, originalEntry.target)
  const prefixed = dshEntry(where, human)
  // 원래 이름도 같은 묶음 것으로 DSH에 있으면 AI가 알아서 부를 수도 있다(안내의 "AI도 알아서 써요").
  if (prefixed !== undefined) return { state: 'prefixed', name: human, file: prefixed.file, ours: prefixed.ours, modelToo: originalOk }
  if (originalOk) return { state: 'original', name: original, file: originalEntry.file, ours: false, modelToo: true }
  return { state: 'missing' }
}

/** 최신 판(폴더 이름을 숫자 차례로) 하나. */
function newest(dirs) {
  return [...dirs].sort((a, b) => basename(b).localeCompare(basename(a), 'en', { numeric: true }))[0]
}

/**
 * 묶음 원본이 이미 이 컴퓨터에 있는 곳. 받을 필요가 없게 해 준다.
 * 순서: ~/.agents/sources/<owner>/<repo> → Claude 기본 자리(gstack) → Claude·Codex 플러그인 사본 → 이 플러그인이 받은 자리.
 * @returns {{ dir: string, kind: 'sources'|'claude'|'plugin'|'own' } | undefined}
 */
export function findPackRoot(where, pack, home = homedir()) {
  const sources = join(where.sources, ...pack.source.split('/'))
  if (isDir(sources) && isPackRoot(pack, sources)) return { dir: sources, kind: 'sources' }
  if (pack.claudeDir) {
    const dir = real(join(home, pack.claudeDir))
    if (dir !== undefined && isPackRoot(pack, dir)) return { dir, kind: 'claude' }
  }
  for (const cache of where.pluginCaches) {
    let markets = []
    try { markets = readdirSync(cache) } catch { continue }
    for (const market of markets) {
      for (const plugin of pack.pluginNames) {
        let versions = []
        try { versions = readdirSync(join(cache, market, plugin)).map((version) => join(cache, market, plugin, version)) } catch { continue }
        const dir = newest(versions.filter((version) => isPackRoot(pack, version)))
        if (dir !== undefined) return { dir, kind: 'plugin' }
      }
    }
  }
  const own = join(where.ownSources, ...pack.source.split('/'))
  if (isDir(own) && isPackRoot(pack, own)) return { dir: own, kind: 'own' }
  return undefined
}

/**
 * 묶음 원본 안의 스킬 목록. 원래 이름은 머리말 `name`(없으면 폴더 이름)이고, 같은 이름은 폴더 이름이 같은 쪽을 쓴다.
 * matt는 plugin.json `skills`에 실린 정식 스킬만.
 * @returns {{ original: string, dir: string }[]}
 */
export function listSkills(pack, root) {
  let dirs = []
  if (pack.pluginJson) {
    try {
      dirs = JSON.parse(readFileSync(join(root, pack.pluginJson), 'utf8')).skills.map((path) => join(root, path))
    } catch {
      dirs = []
    }
  } else {
    const base = join(root, pack.skillsDir)
    try {
      dirs = readdirSync(base, { withFileTypes: true })
        .filter((entry) => !entry.name.startsWith('.') && (entry.isDirectory() || entry.isSymbolicLink()))
        .map((entry) => join(base, entry.name))
    } catch {
      dirs = []
    }
  }
  const found = new Map()
  const rows = dirs
    .filter((dir) => isFile(join(dir, 'SKILL.md')))
    .map((dir) => ({ original: frontmatterValue(read(join(dir, 'SKILL.md')), 'name') ?? basename(dir), dir }))
    .sort((a, b) => Number(basename(b.dir) === b.original) - Number(basename(a.dir) === a.original) || a.dir.localeCompare(b.dir))
  for (const row of rows) if (!found.has(row.original)) found.set(row.original, row)
  return [...found.values()].sort((a, b) => a.original.localeCompare(b.original))
}

