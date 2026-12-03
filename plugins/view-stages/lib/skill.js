// 플러그인에 실은 커밋·PR 글쓰기 스킬(skills/git-message-writing)을 DSH 스킬 목록에 올린다.
// 런타임 스킬은 ~/.dsh/skills·~/.agents/skills의 같은 이름보다 앞선다(DSH 스킬 순위 250).
import { readFileSync } from 'node:fs'
import { join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const SKILL_DIR = fileURLToPath(new URL('../skills/git-message-writing/', import.meta.url))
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
    provider: 'dsh-view-stages',
    resourceBase: { kind: 'directory', path: join(dir).split(sep).join('/').replace(/\/$/, '') },
  }
}
