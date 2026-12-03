import { locate, parseHuman } from './skills.js'

/**
 * 안내 본문을 이 컴퓨터에 맞춘다(보낼 때마다).
 *
 * - 「실행 파일」 표의 마지막 칸: DSH가 부르는 파일 경로, 없으면 `설치 안 됨`, DSH에서 빼 둔 스킬이면 `DSH에서 쓰지 않음`.
 * - 이름: 안내는 `/gstack-review`처럼 접두사 이름으로 쓰여 있고, DSH에서는 이 원칙을 따른다. 같은 스킬이 원래 이름
 *   (`/review`)으로만 있으면 이름은 그대로 두고 제목 줄에 이 컴퓨터의 지금 이름을 덧붙인 뒤, `gpsm_setup` 도구(또는 `/gpsm-setup 설치`)로
 *   접두사 이름을 더하자고 제안하게 한다. 표의 파일 경로는 지금 있는 파일로 채워 그 전에도 실행은 된다.
 * - `(AI도 알아서 써요)`: 같은 묶음 스킬이 원래 이름으로도 DSH에 있을 때만 맞는 말이라, 아니면 지운다.
 * - 설치 안 된 스킬은 안내문 제목 줄에 `— 설치 안 됨`을 붙이고, AI가 추천하지 않고 설치를 제안하도록 본문 끝에 지시를 더한다.
 */

const AUTO = /[ \t]*\(AI도 알아서 써요\)/u
const PROPOSE = '안내와 추천을 마친 뒤 `gpsm_setup` 도구를 action `install`로 불러 설치를 한 번 제안한다. 도구를 부르면 사용자가 DSH 승인 창에서 직접 정한다. 사용자가 거절하면 다시 부르지 않는다. 그 도구가 없으면 사용자에게 `/gpsm-setup 설치`를 치면 된다고 알린다.'
const MISSING_NOTE = `이 컴퓨터에 설치되지 않은 스킬은 「실행 파일」 표에 \`설치 안 됨\`으로 적혀 있다. 그 스킬은 추천하지 않는다. 사용자가 그 스킬을 고르면 지금은 실행할 수 없다고 알린다.`
const PENDING_NOTE = `제목 줄에 \`이 컴퓨터에서는 아직 /이름\`이 붙은 스킬은 DSH에 GPSM 이름(\`/<묶음>-<이름>\`)이 아직 없다. 표의 파일로 지금도 실행할 수 있다.`

/** 한 스킬 이름의 이 컴퓨터 상태. 네 묶음 것이 아니면 undefined. */
function skillState(context, human) {
  if (context.cache.has(human)) return context.cache.get(human)
  const parsed = parseHuman(context.data.packs, human)
  let state
  if (parsed !== undefined) {
    const excluded = (context.data.exclude ?? []).includes(parsed.original)
    state = { ...locate(context.where, parsed.pack, parsed.original), excluded }
  }
  context.cache.set(human, state)
  return state
}

/** 「실행 파일」 표의 한 줄(`| 번호 | \`/이름\` | 파일 |`). 이름 칸 뒤의 마지막 칸만 바꾼다. */
function fillRow(line, context, guideFiles) {
  const cells = line.trim().split('|')
  if (cells.length < 4 || cells[0] !== '' || cells.at(-1) !== '') return line
  const at = cells.findIndex((cell) => /^`\/[a-z0-9][a-z0-9-]*`$/u.test(cell.trim()))
  if (at < 1 || at >= cells.length - 2) return line
  const name = cells[at].trim().slice(2, -1)
  let value
  if (guideFiles.has(name)) {
    value = `\`${guideFiles.get(name)}\``
  } else {
    const state = skillState(context, name)
    if (state === undefined) return line
    if (state.state !== 'missing') value = `\`${state.file}\``
    else value = state.excluded ? 'DSH에서 쓰지 않음' : '설치 안 됨 — `/gpsm-setup 설치`'
  }
  cells[cells.length - 2] = ` ${value} `
  return cells.join('|')
}

/**
 * @param {{ body: string }} guide
 * @param {{ data: object, where: object, cache?: Map }} context data = packs.json, where = places()
 * @param {Map<string, string>} guideFiles 안내 이름 → SKILL.md 경로(목록 안내의 표에 씀)
 * @returns {{ body: string, missing: number, pending: number }} pending = 원래 이름으로만 있어 접두사 이름이 없는 스킬 수
 */
export function fillGuide(guide, context, guideFiles = new Map()) {
  const ctx = { cache: new Map(), ...context }
  const lines = String(guide.body).split('\n')
  const table = lines.findIndex((line) => /^##[ \t]+실행 파일[ \t]*$/u.test(line))
  const names = new Set()
  for (const match of String(guide.body).matchAll(/`\/([a-z0-9][a-z0-9-]*)`/gu)) names.add(match[1])
  const missing = new Set()
  const pending = new Set()
  const out = lines.map((line, index) => {
    let next = table >= 0 && index > table && line.startsWith('|') ? fillRow(line, ctx, guideFiles) : line
    for (const name of names) {
      if (!next.includes(`\`/${name}\``)) continue
      const state = skillState(ctx, name)
      if (state === undefined) continue
      if (state.state === 'missing' && !state.excluded) missing.add(name)
      if (state.state === 'original') pending.add(name)
      if (/^#{2,4}[ \t]/u.test(next)) {
        if (!state.modelToo) next = next.replace(AUTO, '')
        if (state.state === 'missing') next = `${next.trimEnd()} — ${state.excluded ? 'DSH에서 쓰지 않음' : '설치 안 됨'}`
        if (state.state === 'original') next = `${next.trimEnd()} — 이 컴퓨터에서는 아직 \`/${state.name}\``
      }
    }
    return next
  })
  let body = out.join('\n')
  const notes = [missing.size > 0 ? MISSING_NOTE : '', pending.size > 0 ? PENDING_NOTE : ''].filter(Boolean)
  if (notes.length > 0) body = `${body.trimEnd()}\n\n${[...notes, PROPOSE].join('\n\n')}\n`
  return { body, missing: missing.size, pending: pending.size }
}
