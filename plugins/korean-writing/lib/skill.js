// 플러그인에 실은 한국어 글쓰기 스킬(skills/korean-natural-writing)을 DSH 스킬 정의로 읽는다.
// 런타임 스킬은 ~/.dsh/skills·~/.agents/skills의 같은 이름보다 앞서므로(DSH 스킬 순위 250),
// 사용자가 같은 이름의 스킬을 직접 두었으면 그것을 가리지 않게 올리지 않는다.
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const SKILL_DIR = fileURLToPath(new URL('../skills/korean-natural-writing/', import.meta.url))
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/

function unquote(value) {
  const text = value.trim()
  if (text.startsWith("'") && text.endsWith("'")) return text.slice(1, -1).replace(/''/g, "'")
  if (text.startsWith('"') && text.endsWith('"')) return JSON.parse(text)
  return text
}

/** SKILL.md 글 → { name, description, content }. 머리말에 name·description이 없으면 던진다. */
export function parseSkill(raw) {
  const head = FRONTMATTER.exec(raw)
  if (!head) throw new Error('SKILL.md에 머리말이 없어요')
  const field = (key) => {
    const line = head[1].split(/\r?\n/).find((l) => l.startsWith(`${key}:`))
    return line === undefined ? '' : unquote(line.slice(key.length + 1))
  }
  const name = field('name')
  const description = field('description')
  if (!name || !description) throw new Error('SKILL.md 머리말에 name·description이 없어요')
  return { name, description, content: raw.slice(head[0].length).trim() }
}

/** DSH ctx.skills.register에 넘길 정의. */
export function loadSkill(dir = SKILL_DIR) {
  const skill = parseSkill(readFileSync(join(dir, 'SKILL.md'), 'utf8'))
  return {
    ...skill,
    source: 'plugin',
    provider: 'dsh-korean-writing',
    resourceBase: { kind: 'directory', path: join(dir).split(sep).join('/').replace(/\/$/, '') },
  }
}

/** 사용자 스킬 폴더(~/.dsh/skills, ~/.agents/skills)에 같은 이름의 스킬이 있으면 그 SKILL.md 경로, 없으면 null. */
export function userSkillPath(name, env = process.env, home = homedir()) {
  const pick = (value, fallback) => (value && value.trim() ? value : fallback)
  const roots = [join(pick(env.DSH_HOME, join(home, '.dsh')), 'skills'), join(pick(env.DSH_AGENTS_HOME, join(home, '.agents')), 'skills')]
  return roots.map((root) => join(root, name, 'SKILL.md')).find((file) => existsSync(file)) ?? null
}
