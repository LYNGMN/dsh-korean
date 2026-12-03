import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

/**
 * 사용자 스킬 폴더를 DSH 파일 제공자와 같은 규칙으로 읽는다.
 * 같은 이름이면 앞 폴더가 이긴다. 감싸개(`<이름>.md`)는 그 안에 적힌 실제 SKILL.md의 입력 안내를 쓴다.
 */
const HOME = homedir()
/** DSH가 사용자 스킬을 읽는 순서(같은 이름이면 앞쪽이 이긴다). */
export const DEFAULT_ROOTS = [join(HOME, '.dsh', 'skills'), join(HOME, '.agents', 'skills')]
/** 한국어 요약·입력 안내 목록(`{ skills: { 이름: { summary, hint } } }`). */
export const DEFAULT_OVERLAY = join(HOME, '.agents', 'skill-hints.json')
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u

function read(path) {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return undefined
  }
}

function unquote(value) {
  const v = value.trim()
  if (v.length >= 2 && v[0] === v.at(-1) && (v[0] === '"' || v[0] === "'")) {
    return v[0] === '"' ? v.slice(1, -1).replace(/\\"/gu, '"').replace(/\\\\/gu, '\\') : v.slice(1, -1)
  }
  return v
}

const FRONTMATTER_BLOCK = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/u
const EMPTY_FRONTMATTER = /^---\r?\n---[ \t]*(?:\r?\n|$)/u
const TRUE_VALUES = new Set(['true', 'yes', 'on', '1'])
const FALSE_VALUES = new Set(['false', 'no', 'off', '0'])

function isFlagTrue(value) {
  return typeof value === 'string' && TRUE_VALUES.has(value.trim().toLowerCase())
}

function isFlagFalse(value) {
  return typeof value === 'string' && FALSE_VALUES.has(value.trim().toLowerCase())
}

/** SKILL.md 머리말에서 한 줄짜리·접은 칸을 읽는다(YAML 라이브러리 없이). */
export function frontmatter(text) {
  if (typeof text !== 'string') return {}
  if (EMPTY_FRONTMATTER.test(text)) return {}
  const blockMatch = FRONTMATTER_BLOCK.exec(text)
  if (!blockMatch) return {}
  const lines = blockMatch[1].split(/\r?\n/u)
  const out = {}
  for (let i = 0; i < lines.length; i++) {
    const m = /^([A-Za-z][\w-]*):\s*(.*)$/u.exec(lines[i])
    if (!m) continue
    let value = m[2].trim()
    if (value === '' || /^[|>][+-]?$/u.test(value)) {
      const block = []
      while (i + 1 < lines.length && (/^\s/u.test(lines[i + 1]) || lines[i + 1] === '')) block.push(lines[++i].trim())
      value = block.filter(Boolean).join(' ')
    } else {
      value = unquote(value)
    }
    out[m[1]] = value
  }
  return out
}

/**
 * 감싸개(.md)가 가리키는 실제 SKILL.md 후보 경로 목록.
 * pack_notes의 안내 예시(`<이름>`)가 먼저 나오므로 `1. ` 지시 줄을 1순위로 두고 `<`, `>`가 없는 경로만 뽑는다.
 */
function wrappedCandidates(text) {
  const seen = new Set()
  const out = []
  const add = (p) => {
    if (p && !seen.has(p)) {
      seen.add(p)
      out.push(p)
    }
  }
  const step1 = /^\s*1\.\s+`(\/[^`<>\n]+\/SKILL\.md)`/mu.exec(text)
  if (step1) add(step1[1])
  for (const m of text.matchAll(/`(\/[^`<>\n]+\/SKILL\.md)`/gu)) add(m[1])
  return out
}

function realPath(path) {
  try {
    return realpathSync(path)
  } catch {
    return path
  }
}

function isWithinRoots(candidateReal, allowedRealRoots) {
  return allowedRealRoots.some((root) => {
    if (candidateReal === root) return true
    const prefix = root.endsWith('/') ? root : `${root}/`
    return candidateReal.startsWith(prefix)
  })
}

function entries(root) {
  try {
    return readdirSync(root).filter((entry) => !entry.startsWith('.')).sort((a, b) => a.localeCompare(b))
  } catch {
    return []
  }
}

function isDir(path) {
  try {
    return statSync(path).isDirectory()
  } catch {
    return false
  }
}

export function loadOverlay(path = DEFAULT_OVERLAY) {
  try {
    const skills = JSON.parse(read(path) ?? '{}').skills
    return skills && typeof skills === 'object' ? skills : {}
  } catch {
    return {}
  }
}

/**
 * 사람이 `/`로 부를 수 있는 스킬(`user-invocable: false`가 아닌 것)을 찾는다.
 * 사용자 전용 스킬이라도 같은 원본 `SKILL.md`를 AI가 다른 이름으로 부를 수 있으면(dsh-sync-skills의
 * `user-invocable: false` 모델 호출용 감싸개 등) `aiAlso: true`를 붙인다.
 * @returns {{ name: string, userOnly: boolean, description: string, hint?: string, summary?: string, aiAlso?: boolean }[]}
 */
export function discover(roots = DEFAULT_ROOTS, overlay = loadOverlay()) {
  const seen = new Set()
  const found = []
  const origins = new Map() // 사용자 전용 스킬 → 원본 SKILL.md 위치
  const modelOrigins = new Set() // AI가 부를 수 있는 이름이 가리키는 원본 SKILL.md 위치
  const allowedRealRoots = [realPath(HOME), ...roots.map(realPath)]
  for (const root of roots) {
    for (const entry of entries(root)) {
      const path = join(root, entry)
      const file = isDir(path) ? join(path, 'SKILL.md') : entry.endsWith('.md') ? path : undefined
      if (file === undefined) continue
      const own = read(file)
      if (own === undefined) continue
      const meta = frontmatter(own)
      if (!meta.name || !meta.description || !SKILL_NAME.test(meta.name) || seen.has(meta.name)) continue
      // 감싸개가 가리키는 경로 중 HOME·roots 범위 안의 유효한 대상만 고른다.
      const candidates = wrappedCandidates(own).filter((c) => isWithinRoots(realPath(c), allowedRealRoots))
      let target
      let targetText
      for (const candidate of candidates) {
        const text = read(candidate)
        if (text !== undefined) {
          target = candidate
          targetText = text
          break
        }
      }
      if (target === undefined && candidates.length > 0) target = candidates[0]
      const origin = realPath(target ?? file)
      if (!isWithinRoots(origin, allowedRealRoots)) continue
      seen.add(meta.name)
      const modelDisabled = isFlagTrue(meta['disable-model-invocation'])
      if (!modelDisabled) modelOrigins.add(origin)
      if (isFlagFalse(meta['user-invocable'])) continue
      const source = targetText !== undefined ? frontmatter(targetText) : meta
      const extra = overlay[meta.name] ?? overlay[source.name] ?? {}
      const skill = { name: meta.name, userOnly: modelDisabled, description: meta.description }
      const hint = String(source['argument-hint'] || extra.hint || '').trim()
      if (hint) skill.hint = hint
      const summary = String(extra.summary ?? '').trim()
      if (summary) skill.summary = summary
      if (skill.userOnly) origins.set(skill, origin)
      found.push(skill)
    }
  }
  for (const [skill, origin] of origins) if (modelOrigins.has(origin)) skill.aiAlso = true
  return found
}

/** 사용자 전용이지만 AI도 다른 이름으로 부를 수 있는 스킬 이름들. 메뉴에서 "AI 호출 가능"으로 보인다. */
export function aiAlsoFor(skills) {
  return skills.filter((skill) => skill.aiAlso).map((skill) => skill.name)
}

/**
 * 화면에 넘길 AI 호출 가능 스킬의 메뉴 설명 `{ 이름: '요약 · 안내' }`. 한국어일 때만 준다.
 * 이런 스킬은 AI가 읽는 설명이라 파일은 원문 그대로 두고, `/` 메뉴 글자만 이 요약으로 바꾼다.
 */
export function labelsFor(skills, locale) {
  if (locale !== 'ko') return {}
  const out = {}
  for (const skill of skills) {
    if (skill.userOnly || !skill.summary) continue
    out[skill.name] = skill.hint ? `${skill.summary} · ${skill.hint}` : skill.summary
  }
  return out
}

/** 화면에 넘길 입력 안내 `{ 이름: 안내 }`. 안내 글이 한국어로 쓰여 있어 한국어일 때만 준다. */
export function hintsFor(skills, locale) {
  if (locale !== 'ko') return {}
  const out = {}
  for (const skill of skills) if (skill.hint) out[skill.name] = skill.hint
  return out
}
