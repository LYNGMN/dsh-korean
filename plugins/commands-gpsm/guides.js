import { readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** 만든이처럼 안내를 직접 고쳐 쓰는 사람의 묶음(`~/.agents/skills/gpsm/<이름>/SKILL.md`). 있으면 이쪽이 먼저다. */
export const DEFAULT_ROOT = join(homedir(), '.agents', 'skills', 'gpsm')
/** 플러그인에 든 안내. 위 묶음이 없는 사람은 이것을 쓴다. */
export const BUNDLED_ROOT = join(dirname(fileURLToPath(import.meta.url)), 'guides')
/** 메뉴 한 줄 요약(`summary`)을 가져오는 한국어 힌트 목록. */
export const DEFAULT_OVERLAY = join(homedir(), '.agents', 'skill-hints.json')

const NAME = /^gpsm(?:-[a-z0-9]+)*$/u

function read(path) {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return undefined
  }
}

function unquote(value) {
  const trimmed = value.trim()
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    try { return JSON.parse(trimmed) } catch { return trimmed.slice(1, -1) }
  }
  if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) return trimmed.slice(1, -1).replaceAll("''", "'")
  return trimmed
}

/**
 * 머리말(한 줄 값만)과 본문을 나눈다. 머리말이 없으면 전체가 본문이다.
 * @param {string} text SKILL.md 글
 * @returns {{ meta: Record<string, string>, body: string }}
 */
export function splitFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/u.exec(text)
  if (match === null) return { meta: {}, body: text }
  const meta = {}
  const lines = match[1].split(/\r?\n/u)
  for (let i = 0; i < lines.length; i += 1) {
    const pair = /^([A-Za-z][\w-]*):(.*)$/u.exec(lines[i])
    if (pair === null) continue
    const raw = pair[2].trim()
    if (raw === '|' || raw === '>') {
      const joined = []
      while (i + 1 < lines.length && (/^[ \t]+\S/.test(lines[i + 1]) || lines[i + 1].trim() === '')) {
        i += 1
        if (lines[i].trim() !== '') joined.push(lines[i].trim())
      }
      meta[pair[1]] = joined.join(' ')
    } else {
      meta[pair[1]] = unquote(pair[2])
    }
  }
  return { meta, body: text.slice(match[0].length) }
}

/**
 * SKILL.md 하나를 안내 한 건으로 읽는다. 이름이 gpsm으로 시작하지 않으면 null.
 * 제목은 본문 첫 `# gpsm-review · 리뷰` 줄의 가운뎃점 뒤를 쓴다.
 * @param {string} text SKILL.md 글
 */
export function parseGuide(text) {
  const { meta, body } = splitFrontmatter(text)
  const name = meta.name ?? ''
  if (!NAME.test(name)) return null
  const heading = /^#[ \t]+(.+?)[ \t]*$/mu.exec(body)?.[1] ?? ''
  const dot = heading.indexOf(' · ')
  const title = (dot >= 0 ? heading.slice(dot + 3) : '').trim() || name
  return { name, title, description: meta.description ?? '', hint: meta['argument-hint'] ?? '', body: body.trim() }
}

/**
 * 목록 순서: 목록 안내(`gpsm`)를 맨 앞에, 그다음은 목록 안내 표(`| \`/gpsm-…\` |` 줄)의 차례, 나머지는 이름순.
 * @param {{ name: string, body: string }[]} guides
 */
export function orderGuides(guides) {
  const index = guides.find((guide) => guide.name === 'gpsm')
  const rank = new Map()
  if (index !== undefined) {
    rank.set('gpsm', -1)
    for (const match of index.body.matchAll(/^\|[ \t]*`\/(gpsm-[a-z0-9]+(?:-[a-z0-9]+)*)`/gmu)) {
      if (!rank.has(match[1])) rank.set(match[1], rank.size)
    }
  }
  const at = (guide) => rank.get(guide.name) ?? Number.MAX_SAFE_INTEGER
  return [...guides].sort((a, b) => at(a) - at(b) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
}

/**
 * 묶음 폴더의 안내를 모두 읽는다. 폴더가 없으면 빈 목록이다.
 * 메뉴 요약은 힌트 목록의 `summary`, 없으면 머리말 `description`을 쓴다.
 * @param {string} [root] 묶음 폴더
 * @param {string} [overlayPath] skill-hints.json 경로
 * @returns {{ name: string, title: string, summary: string, hint: string, body: string }[]}
 */
export function readGuides(root = DEFAULT_ROOT, overlayPath = DEFAULT_OVERLAY) {
  let entries
  try {
    entries = readdirSync(root, { withFileTypes: true })
  } catch {
    return []
  }
  let overlay = {}
  try {
    overlay = JSON.parse(read(overlayPath) ?? '{}')?.skills ?? {}
  } catch {
    overlay = {}
  }
  const seen = new Set()
  const guides = []
  for (const entry of entries) {
    if (entry.name.startsWith('.') || !(entry.isDirectory() || entry.isSymbolicLink())) continue
    const file = join(root, entry.name, 'SKILL.md')
    const text = read(file)
    const guide = text === undefined ? null : parseGuide(text)
    if (guide === null || seen.has(guide.name)) continue
    seen.add(guide.name)
    const extra = overlay[guide.name] ?? {}
    guides.push({
      name: guide.name,
      title: guide.title,
      summary: String(extra.summary ?? '').trim() || guide.description,
      hint: guide.hint || String(extra.hint ?? '').trim(),
      body: guide.body,
      file,
    })
  }
  return orderGuides(guides)
}

/** 앞의 묶음부터 읽어 안내가 하나라도 있는 첫 묶음을 쓴다. */
export function readFirstGuides(roots, overlayPath = DEFAULT_OVERLAY) {
  for (const root of roots) {
    const guides = readGuides(root, overlayPath)
    if (guides.length > 0) return guides
  }
  return []
}
