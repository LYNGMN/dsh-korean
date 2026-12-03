// 작업 단계 플러그인이 DSH에 올리는 커밋·PR 글쓰기 스킬을 원본에서 복사한다. `npm run sync`.
// 원본은 공용 선반의 git-message-writing 스킬과 원칙 문서이고, 공개판에 맞지 않는 문구(개인 경로·내부 링크)만 정해 둔 대로 바꾼다.
// 바꿀 문구가 원본에서 사라지면 멈춘다. 그때 아래 표를 원본에 맞게 고친다.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const DEST = 'plugins/view-stages/skills/git-message-writing'

export const SOURCES = {
  skillDir: process.env.GIT_MESSAGE_SKILL_DIR ?? join(homedir(), '.agents', 'skills', 'git-message-writing'),
  rulesFile: process.env.GIT_MESSAGE_RULES ?? join(homedir(), 'Dev', 'docs', 'git-message-rules.md'),
}

const RULES_EDITS = [
  ['`~/Dev` 아래 모든 저장소에서', '모든 저장소에서'],
  [' 바뀐 경위와 남은 일은 [변경 기록](./agent-rules-changelog.md)에 있습니다.', ''],
  ['[`~/Dev/AGENTS.md`](../AGENTS.md) 9.1의 `<도구>/<종류>/<목적>` 규칙을 따릅니다', '그 저장소 작업 지침의 브랜치 규칙을 따릅니다'],
  ['([`~/Dev/AGENTS.md`](../AGENTS.md) 6절)', ''],
  ['`~/Dev` 같은 경로는', '`~/work` 같은 경로는'],
  ['([`~/Dev/AGENTS.md`](../AGENTS.md) 9.5)', ''],
]

const SKILL_EDITS = [
  ['`~/Dev` 아래 저장소의', '저장소의'],
  ['규칙 원본은 `/Users/youngmin/Dev/docs/git-message-rules.md` 하나입니다.', '규칙 원본은 이 스킬 폴더의 `references/git-message-rules.md` 하나입니다.'],
  ['- 규칙을 바꾸려면 원본 문서를 먼저 고치고, 경위는 `/Users/youngmin/Dev/docs/agent-rules-changelog.md`에 적습니다. 원본은 늘 최종판으로 둡니다.\n', '- 이 폴더는 작업 단계 플러그인이 싣는 사본입니다. 여기서 고치지 않습니다.\n'],
  ['- 검사기를 고치면 `node --test scripts/*.test.mjs`로 시험을 돌립니다.\n', ''],
]

const CHECKER_EDITS = [
  ['~/Dev/docs/git-message-rules.md 원칙으로', 'references/git-message-rules.md 원칙으로'],
]

export function applyEdits(text, edits, label) {
  let out = text
  for (const [from, to] of edits) {
    if (!out.includes(from)) throw new Error(`${label}: 바꿀 문구가 원본에 없어요. scripts/sync-skill.mjs 표를 고쳐 주세요: ${from.slice(0, 60)}`)
    out = out.split(from).join(to)
  }
  return out
}

/** 원본 → { 사본 안 상대 경로: 내용 } */
export function buildSkillCopy({ skillDir, rulesFile } = SOURCES) {
  const read = (path) => readFileSync(path, 'utf8')
  return {
    'SKILL.md': applyEdits(read(join(skillDir, 'SKILL.md')), SKILL_EDITS, 'SKILL.md'),
    'scripts/check-message.mjs': applyEdits(read(join(skillDir, 'scripts', 'check-message.mjs')), CHECKER_EDITS, 'check-message.mjs'),
    'scripts/suggest-topics.mjs': read(join(skillDir, 'scripts', 'suggest-topics.mjs')),
    'references/git-message-rules.md': applyEdits(read(rulesFile), RULES_EDITS, 'git-message-rules.md'),
  }
}

export function sourcesExist(sources = SOURCES) {
  return existsSync(join(sources.skillDir, 'SKILL.md')) && existsSync(sources.rulesFile)
}

export function syncSkill(root = ROOT, sources = SOURCES) {
  const changed = []
  for (const [rel, content] of Object.entries(buildSkillCopy(sources))) {
    const to = join(root, DEST, rel)
    if (existsSync(to) && readFileSync(to, 'utf8') === content) continue
    mkdirSync(dirname(to), { recursive: true })
    writeFileSync(to, content)
    changed.push(join(DEST, rel))
  }
  return changed
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!sourcesExist()) {
    console.log('스킬 원본이 이 컴퓨터에 없어 건너뛰어요. GIT_MESSAGE_SKILL_DIR·GIT_MESSAGE_RULES로 자리를 알려 줄 수 있어요.')
  } else {
    const changed = syncSkill()
    console.log(changed.length ? `스킬 사본을 맞췄어요: ${changed.join(', ')}` : '스킬 사본이 원본과 같아요.')
  }
}
