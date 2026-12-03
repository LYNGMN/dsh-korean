import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync, existsSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { MARK, findPackRoot, humanName, listSkills, locate, places } from './skills.js'
import { setupText } from './setup-text.js'

/**
 * `/gpsm-setup` — 네 묶음을 DSH에서 `/<묶음>-<이름>`으로 부를 수 있게 맞춘다.
 * DSH 안에서는 만든이의 접두사 원칙을 따른다. 다른 도구에서 원래 이름(`review`)으로 깐 사람에게도
 * DSH에는 `/gstack-review`를 더하자고 제안하고, 사람이 `/gpsm-setup 설치`를 칠 때 만든다.
 *
 * 1. 원본: 이미 있는 곳(~/.agents/sources, Claude 기본 자리, Claude·Codex 플러그인 사본)을 읽기만 한다.
 *    없으면 packs.json의 고정 커밋 하나만 받는다(git fetch --depth 1). 받은 코드는 실행하지 않는다.
 * 2. 감싸개: DSH가 그 스킬을 접두사 이름으로 부를 수 없을 때 `~/.dsh/skills/<묶음>-<이름>.md`를 만든다.
 *    원래 이름으로만 있던 스킬도 이때 접두사 이름이 생긴다(원래 이름 파일은 그대로 둔다). 남이 만든 파일은 건드리지 않고, 표식(MARK)이 있는 파일만 고친다.
 *    AI가 스스로 부르는 원래 이름 감싸개는 만들지 않는다(다른 사람 DSH에 자동 스킬을 몰래 늘리지 않는다).
 */

// 고정 커밋 하나를 받았을 때 디스크에 쓰는 크기(MB, 2026-12-03 실제로 받아 잼).
const SIZE_HINT = { gstack: 130, superpowers: 3, pstack: 11, matt: 2 }

/** 표식 줄과 경로를 뺀 묶음 안내. 원본 본문이 다른 스킬을 원래 이름으로 부를 때 읽을 길을 적는다. */
export function packNotes(pack, root, home = homedir()) {
  if (pack.id === 'gstack') {
    const notes = [
      `다른 gstack 스킬을 부르거나 이어서 하라는 지시(\`/ship\`, \`/review\`, \`/qa\`, "run /이름" 등)는 스킬 도구로 부르지 말고 \`${join(root, '<이름>', 'SKILL.md')}\`를 읽고 따른다.`,
      '사용자에게 명령 이름을 알릴 때는 `/<이름>` 대신 `/gstack-<이름>`으로 쓴다(`/gstack-upgrade`처럼 이미 `gstack-`로 시작하면 그대로).',
    ]
    let claude
    try { claude = realpathSync(join(home, '.claude', 'skills', 'gstack')) } catch { claude = undefined }
    if (claude !== root) {
      notes.push(`원본 안의 \`~/.claude/skills/gstack\` 경로는 \`${root}\`로 바꿔 읽는다. 그 안의 \`bin/\` 실행 도구가 없거나 실패하면 그 단계는 건너뛰고, gstack 공식 설치(\`./setup\`)가 있어야 된다고 사용자에게 알린다.`)
    }
    return notes
  }
  const skills = join(root, pack.skillsDir)
  const renamed = Object.entries(pack.renames ?? {}).map(([original, human]) => `\`${original}\` → \`/${human}\``).join(', ')
  const own = renamed === '' ? '' : ` 따로 정한 이름: ${renamed}.`
  const notes = []
  if (pack.id === 'pstack') {
    notes.push(`스킬 안의 Cursor 이름(\`Task\`, \`AskQuestion\` 등)은 \`${join(skills, 'poteto-mode', 'SKILL.md')}\`의 Harness 절대로 이 도구에 맞춰 읽는다.`)
  }
  const where = pack.pluginJson ? `\`${skills}\` 아래 \`<이름>\` 폴더의 \`SKILL.md\`` : `\`${join(skills, '<이름>', 'SKILL.md')}\``
  notes.push(
    `원본이 다른 ${pack.id} 스킬을 원래 이름(\`${pack.id}:<이름>\`, \`/<이름>\`, "the <이름> skill")으로 부르라고 하면, 스킬 도구로 부르지 말고 ${where}를 읽고 따른다.`,
    `사용자에게 명령 이름을 알릴 때는 \`/<이름>\` 대신 \`/${pack.id}-<이름>\`으로 쓴다(이미 \`${pack.id}-\`로 시작하면 그대로).${own}`,
  )
  if (pack.id === 'pstack') {
    notes.push(`\`poteto-agent\`·\`comment-sicko\` 하위 에이전트는 등록돼 있지 않다. 일반 하위 에이전트를 띄우고 그 지시 맨 앞에 \`${join(root, 'agents', '<이름>.md')}\`를 끝까지 읽으라고 적는다.`)
  }
  return notes
}

/** DSH 사람용 감싸개(`~/.dsh/skills/<묶음>-<이름>.md`). 만든이 환경의 dsh-sync-skills 감싸개와 같은 꼴이다. */
export function wrapperText({ pack, root, skill, summary, home = homedir() }) {
  const human = humanName(pack, skill.original)
  let description = summary
  if (!description) {
    let text = ''
    try { text = readFileSync(join(skill.dir, 'SKILL.md'), 'utf8') } catch { text = '' }
    description = /^description:[ \t]*(.*)$/mu.exec(/^---\r?\n([\s\S]*?)\r?\n---/u.exec(text)?.[1] ?? '')?.[1]?.trim().replace(/^"(.*)"$/u, '$1') || human
  }
  if (description.length > 480) description = `${description.slice(0, 477).trimEnd()}...`
  const notes = packNotes(pack, root, home).map((note) => `- ${note}\n`).join('')
  return [
    '---',
    `name: ${human}`,
    `description: ${JSON.stringify(description)}`,
    'disable-model-invocation: true',
    '---',
    MARK,
    '',
    `# ${human}`,
    '',
    `이 스킬은 \`${pack.id}\` 묶음의 \`${skill.original}\`이다.`,
    '',
    `${notes}`,
    `1. \`${join(skill.dir, 'SKILL.md')}\`를 끝까지 읽고 그대로 따른다.`,
    `2. 그 안의 상대 경로(\`references/\`, \`scripts/\` 등)는 \`${skill.dir}\` 기준으로 찾는다.`,
    '',
  ].join('\n')
}

/**
 * 지금 상태. 묶음마다 원본 자리와 스킬별 DSH 상태를 돌려준다(아무것도 쓰지 않음).
 * @param {{ packs: object[], exclude: string[] }} data packs.json
 */
export function survey(data, home = homedir()) {
  const where = places(home)
  const exclude = new Set(data.exclude ?? [])
  return data.packs.map((pack) => {
    const root = findPackRoot(where, pack, home)
    const skills = root === undefined ? [] : listSkills(pack, root.dir).map((skill) => ({
      ...skill,
      human: humanName(pack, skill.original),
      excluded: exclude.has(skill.original),
      at: locate(where, pack, skill.original),
    }))
    return { pack, root, skills }
  })
}

/**
 * git 한 번. 강제 종료는 프로세스가 실제로 떴을 때만(pid > 0) 한다. 뜨지 못한 git에 kill을 부르면
 * 자기 프로세스 묶음(DSH 포함)에 신호가 가기 때문이다. 중단 신호는 spawn에 넘기지 않고 직접 듣는다.
 */
export function runGit(args, { cwd, signal, timeoutMs = 5 * 60_000 } = {}) {
  return new Promise((resolve, reject) => {
    let child
    try {
      child = spawn('git', ['-c', 'core.hooksPath=/dev/null', ...args], { cwd, stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })
    } catch (error) {
      reject(error)
      return
    }
    let settled = false
    let stderr = ''
    const stop = () => { if (child.pid > 0 && child.exitCode === null) child.kill('SIGTERM') }
    const timer = setTimeout(stop, timeoutMs)
    signal?.addEventListener('abort', stop, { once: true })
    const finish = (error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      signal?.removeEventListener('abort', stop)
      if (error) reject(error)
      else resolve()
    }
    child.stderr?.on('data', (chunk) => { stderr = `${stderr}${chunk}`.slice(-2000) })
    child.on('error', (error) => finish(error))
    child.on('close', (code) => finish(code === 0 ? undefined : new Error(stderr.trim().split('\n').at(-1) || `git ${args[0]} exited with ${code}`)))
  })
}

/** 고정 커밋 하나만 임시 폴더에 받은 뒤 제자리로 옮긴다. 실패하면 임시 폴더를 지운다. */
export async function fetchPack(pack, target, { git = runGit, signal } = {}) {
  const part = `${target}.part-${process.pid}`
  rmSync(part, { recursive: true, force: true })
  mkdirSync(part, { recursive: true })
  try {
    await git(['init', '--quiet'], { cwd: part, signal })
    await git(['remote', 'add', 'origin', pack.url], { cwd: part, signal })
    await git(['fetch', '--quiet', '--depth', '1', 'origin', pack.commit], { cwd: part, signal })
    await git(['checkout', '--quiet', '--detach', 'FETCH_HEAD'], { cwd: part, signal })
    mkdirSync(dirname(target), { recursive: true })
    renameSync(part, target)
  } catch (error) {
    rmSync(part, { recursive: true, force: true })
    throw error
  }
}

/**
 * 받기와 감싸개 쓰기. 사람이 `/gpsm-setup 설치`를 칠 때만 부른다.
 * @returns {Promise<{ fetched: string[], written: string[], updated: string[], failed: string[] }>}
 */
export async function install(data, { home = homedir(), git = runGit, signal } = {}) {
  const where = places(home)
  const result = { fetched: [], written: [], updated: [], failed: [] }
  for (const pack of data.packs) {
    if (signal?.aborted) break
    if (findPackRoot(where, pack, home) !== undefined) continue
    // 만든이와 같은 자리(~/.agents/sources)가 비어 있으면 그곳에, 남의 폴더가 있으면 플러그인 자리에 받는다.
    const shared = join(where.sources, ...pack.source.split('/'))
    const target = existsSync(shared) ? join(where.ownSources, ...pack.source.split('/')) : shared
    try {
      await fetchPack(pack, target, { git, signal })
      result.fetched.push(pack.id)
    } catch (error) {
      result.failed.push(`${pack.id}: ${error?.message ?? error}`)
    }
  }
  mkdirSync(where.dshSkills, { recursive: true })
  for (const { pack, root, skills } of survey(data, home)) {
    if (root === undefined) continue
    for (const skill of skills) {
      if (skill.excluded) continue
      const { at } = skill
      if (at.state === 'prefixed' && !at.ours) continue
      const file = join(where.dshSkills, `${skill.human}.md`)
      const text = wrapperText({ pack, root: root.dir, skill, summary: data.summaries?.[skill.human], home })
      let before
      try { before = readFileSync(file, 'utf8') } catch { before = undefined }
      if (before === text) continue
      if (before !== undefined && !before.includes(MARK)) continue
      writeFileSync(file, text)
      result[before === undefined ? 'written' : 'updated'].push(skill.human)
    }
  }
  return result
}

/** `/gpsm-setup` 점검 글(사람이 읽음). locale은 DSH 언어(setup-text.js). */
export function statusText(state, home = homedir(), locale = 'ko') {
  const t = setupText(locale)
  const short = (path) => (path.startsWith(`${home}/`) ? `~/${path.slice(home.length + 1)}` : path)
  const lines = [t('title')]
  let need = 0
  let size = 0
  for (const { pack, root, skills } of state) {
    if (root === undefined) {
      need += 1
      size += SIZE_HINT[pack.id] ?? 10
      lines.push(t('packMissing', { pack: pack.id, size: SIZE_HINT[pack.id] ?? 10 }))
      continue
    }
    const usable = skills.filter((skill) => !skill.excluded)
    const missing = usable.filter((skill) => skill.at.state === 'missing').length
    const original = usable.filter((skill) => skill.at.state === 'original').length
    if (missing + original > 0) need += 1
    const parts = [t('ready', { ready: usable.length - missing - original, total: usable.length })]
    if (original > 0) parts.push(t('original', { n: original }))
    if (missing > 0) parts.push(t('needed', { n: missing }))
    const from = root.kind === 'sources' ? '' : `${t(`kind.${root.kind}`)} `
    lines.push(t('packLine', { pack: pack.id, parts: parts.join(t('sep')), from, dir: short(root.dir) }))
  }
  lines.push('')
  if (need === 0) {
    lines.push(t('allReady'))
  } else {
    lines.push(t('propose', { download: size > 0 ? t('download', { size }) : '' }))
  }
  return lines.join('\n')
}

/** 설치 결과 글. */
export function installText(result, state, home = homedir(), locale = 'ko') {
  const t = setupText(locale)
  const lines = []
  if (result.fetched.length > 0) lines.push(t('fetched', { packs: result.fetched.join(', ') }))
  lines.push(t('wrappers', { written: result.written.length, updated: result.updated.length }))
  for (const failure of result.failed) lines.push(t('failure', { reason: failure }))
  lines.push('', statusText(state, home, locale))
  if (result.written.length > 0) lines.push('', t('restart'))
  return lines.join('\n')
}
