#!/usr/bin/env node
// install.sh가 부르는 설치 안전장치: 프로필 설정 스냅숏·되돌리기, 진단, 데이터 폴더 백업.
// 의존성 없이 Node 내장 모듈만 쓴다. 대화 기록·키 파일 내용은 읽거나 찍지 않는다.
import { createHash } from 'node:crypto'
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

/** 키트가 바꾸는 프로필 설정 파일. 대화 기록·node_modules는 넣지 않는다(잠금 파일로 다시 받음). */
export const PROFILE_FILES = ['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'cordis.yml', 'cordis.patch.yml']
export const KEEP = 5
const MANIFEST = 'snapshot.json'

const sha256 = (buffer) => createHash('sha256').update(buffer).digest('hex')
const pad = (n, width = 2) => String(n).padStart(width, '0')

function stampOf(date) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}-${pad(date.getMilliseconds(), 3)}`
}

/** 스냅숏 폴더 이름 목록(오래된 것부터). */
export function listSnapshots(backups) {
  if (!existsSync(backups)) return []
  return readdirSync(backups).filter((name) => existsSync(join(backups, name, MANIFEST))).sort()
}

/** 프로필 설정 파일을 backups/<STAMP>/에 복사하고 snapshot.json을 쓴다. 최근 keep개만 남긴다. 만든 폴더 이름을 돌려준다. */
export function snapshot({ profileDir, backups, reason, kitVersion = '', dshVersion = '', keep = KEEP, now = new Date() }) {
  const files = PROFILE_FILES.filter((name) => existsSync(join(profileDir, name)))
  if (files.length === 0) return null
  mkdirSync(backups, { recursive: true })
  let id = stampOf(now)
  for (let n = 2; existsSync(join(backups, id)); n += 1) id = `${stampOf(now)}-${n}`
  const dir = join(backups, id)
  mkdirSync(dir)
  const entries = files.map((name) => {
    const data = readFileSync(join(profileDir, name))
    writeFileSync(join(dir, name), data)
    return { name, sha256: sha256(data) }
  })
  const manifest = { format: 1, createdAt: now.toISOString(), reason, kitVersion, dshVersion, profile: basename(profileDir), files: entries }
  writeFileSync(join(dir, MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`)
  const all = listSnapshots(backups)
  for (const old of all.slice(0, Math.max(0, all.length - keep))) rmSync(join(backups, old), { recursive: true, force: true })
  return id
}

/** 스냅숏을 읽고 sha256을 확인한다. 깨졌으면 던진다. */
export function readSnapshot(backups, id) {
  const dir = join(backups, id)
  const manifest = JSON.parse(readFileSync(join(dir, MANIFEST), 'utf8'))
  const files = manifest.files.map(({ name, sha256: expected }) => {
    if (!PROFILE_FILES.includes(name)) throw new Error(`스냅숏에 모르는 파일이 적혀 있어요: ${name}`)
    const data = readFileSync(join(dir, name))
    if (sha256(data) !== expected) throw new Error(`스냅숏 파일이 바뀌었어요: ${id}/${name}`)
    return { name, data }
  })
  return { manifest, files }
}

/**
 * 스냅숏 id(없으면 가장 새 것)로 프로필 설정 파일을 되돌린다. 되돌리기 전 지금 상태도 스냅숏으로 남겨
 * 되돌린 것을 다시 되돌릴 수 있게 한다. 스냅숏에 없던 파일은 지운다. { restored, before }를 돌려준다.
 */
export function restore({ profileDir, backups, id, kitVersion = '', dshVersion = '', dry = false, now = new Date() }) {
  const all = listSnapshots(backups)
  const target = id ?? all.at(-1)
  if (!target) throw new Error('되돌릴 스냅숏이 없어요.')
  if (!all.includes(target)) throw new Error(`스냅숏 ${target}을(를) 찾지 못했어요. 목록은 --restore list로 봐요.`)
  const { files } = readSnapshot(backups, target)
  const keepNames = new Set(files.map((f) => f.name))
  const removed = PROFILE_FILES.filter((name) => !keepNames.has(name) && existsSync(join(profileDir, name)))
  if (dry) return { restored: target, before: null, files: [...keepNames], removed }
  const before = snapshot({ profileDir, backups, reason: `restore ${target} 전`, kitVersion, dshVersion, keep: KEEP + 1, now })
  mkdirSync(profileDir, { recursive: true })
  for (const name of removed) unlinkSync(join(profileDir, name))
  for (const { name, data } of files) writeFileSync(join(profileDir, name), data)
  return { restored: target, before, files: [...keepNames], removed }
}

/** desktopVersion을 앱 안 runtime.json에서 읽는다. 없으면 ''. */
export function desktopVersion(app) {
  try {
    return JSON.parse(readFileSync(join(app, 'Contents/Resources/runtime/primary-runtime/runtime.json'), 'utf8')).desktopVersion ?? ''
  } catch {
    return ''
  }
}

/** a·b가 semver면 -1·0·1, 비교할 수 없으면 null. 미리 보기 꼬리(-rc.5)는 숫자 조각끼리 비교한다. */
export function compareVersions(a, b) {
  const parse = (v) => {
    const m = /^(\d+)\.(\d+)\.(\d+)(?:-([\w.]+))?$/.exec(v)
    return m ? { core: [Number(m[1]), Number(m[2]), Number(m[3])], pre: m[4] ? m[4].split('.') : [] } : null
  }
  const x = parse(a)
  const y = parse(b)
  if (!x || !y) return null
  for (let i = 0; i < 3; i += 1) if (x.core[i] !== y.core[i]) return x.core[i] < y.core[i] ? -1 : 1
  if (!x.pre.length || !y.pre.length) return x.pre.length === y.pre.length ? 0 : x.pre.length ? -1 : 1
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i += 1) {
    const p = x.pre[i]
    const q = y.pre[i]
    if (p === undefined || q === undefined) return p === undefined ? -1 : 1
    if (p === q) continue
    const pn = /^\d+$/.test(p)
    const qn = /^\d+$/.test(q)
    if (pn && qn) return Number(p) < Number(q) ? -1 : 1
    if (pn !== qn) return pn ? -1 : 1
    return p < q ? -1 : 1
  }
  return 0
}

/** cordis.patch.yml의 흔한 고장(BOM, 탭 들여쓰기, 같은 id 두 번)을 줄 번호로만 짚는다. 값은 찍지 않는다. */
export function checkPatch(text) {
  const problems = []
  if (text.charCodeAt(0) === 0xfeff) problems.push('맨 앞에 BOM 글자가 있어요(메모장 등에서 UTF-8 BOM 없이 저장해 주세요).')
  const ids = new Map()
  text.split(/\r?\n/).forEach((line, index) => {
    if (/^\t/.test(line) || /^ *\t/.test(line)) problems.push(`${index + 1}번째 줄을 탭으로 들여썼어요(YAML은 공백만 받아요).`)
    const m = /^\s*-\s*id:\s*["']?([^"'\s#]+)/.exec(line)
    if (m) ids.set(m[1], [...(ids.get(m[1]) ?? []), index + 1])
  })
  for (const [id, at] of ids) if (at.length > 1) problems.push(`id ${id}이(가) ${at.join('·')}번째 줄에 두 번 이상 있어요.`)
  return problems
}

/** dir이 parent 안(같은 곳 포함)인지. 실제 경로로 비교한다. */
function inside(dir, parent) {
  const real = (p) => {
    let at = resolve(p)
    const rest = []
    while (!existsSync(at) && dirname(at) !== at) { rest.unshift(basename(at)); at = dirname(at) }
    return join(realpathSync(at), ...rest)
  }
  const rel = relative(real(parent), real(dir))
  return rel === '' || (!rel.startsWith('..') && !rel.startsWith(sep) && rel !== '..')
}

/**
 * 데이터 폴더를 <parent>/dsh-home-<STAMP>로 통째로 복사한다(cache·node_modules 뺌). <이름>.partial에 먼저 복사한 뒤
 * 이름을 바꿔, 중간에 멈춰도 반쪽 백업이 완성본처럼 보이지 않게 한다. 키 파일도 들어가므로 권한을 700으로 둔다.
 */
export function backupHome({ home, parent, now = new Date() }) {
  if (!existsSync(home)) throw new Error(`데이터 폴더가 없어요: ${home}`)
  if (inside(parent, home)) throw new Error('백업은 데이터 폴더 바깥에 만들어야 해요.')
  mkdirSync(parent, { recursive: true })
  const target = join(parent, `dsh-home-${stampOf(now)}`)
  const partial = `${target}.partial`
  rmSync(partial, { recursive: true, force: true })
  cpSync(home, partial, {
    recursive: true,
    verbatimSymlinks: true,
    filter: (src) => {
      const rel = relative(home, src)
      if (rel === 'cache' || rel.startsWith(`cache${sep}`)) return false
      return !rel.split(sep).includes('node_modules')
    }
  })
  chmodSync(partial, 0o700)
  renameSync(partial, target)
  return target
}

// ---- install.sh에서 부르는 명령 ----

function parseArgs(argv) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[i + 1] ?? ''
    else { out._.push(argv[i]); continue }
    i += 1
  }
  return out
}

function describe(backups, id) {
  try {
    const m = JSON.parse(readFileSync(join(backups, id, MANIFEST), 'utf8'))
    return `${id}  ${m.reason ?? ''}${m.kitVersion ? `, 키트 ${m.kitVersion}` : ''}${m.dshVersion ? `, DSH ${m.dshVersion}` : ''}`
  } catch {
    return id
  }
}

function doctor(args) {
  const { profileDir, backups, app, tested, running, names, legacy, home, agentsHome, latest } = {
    profileDir: args['profile-dir'], backups: args.backups, app: args.app, tested: args.tested, running: args.running === '1',
    names: (args.names ?? '').split(' ').filter(Boolean), legacy: (args.legacy ?? '').split(' ').filter(Boolean),
    home: args.home, agentsHome: args['agents-home'], latest: args.latest ?? ''
  }
  const problems = []
  const lines = []
  const ok = (text) => lines.push(`  ✓ ${text}`)
  const bad = (text) => { problems.push(text); lines.push(`  ✗ ${text}`) }
  const note = (text) => lines.push(`  · ${text}`)

  const version = desktopVersion(app)
  if (!version) note(`DSH 앱 버전을 읽지 못했어요(${app}).`)
  else {
    const order = compareVersions(version, tested)
    if (order === 0) ok(`DSH ${version}: 키트를 확인한 버전과 같아요.`)
    else if (order === 1) bad(`DSH ${version}: 키트는 ${tested}에서 확인했고 이 버전에서는 아직 확인하지 않았어요. 키트 CHANGELOG 사용 안내를 보고, 화면이 깨지면 ./install.sh --restore로 되돌려요.`)
    else bad(`DSH ${version}: 키트는 ${tested}에서 확인했어요. DSH를 올린 뒤 쓰는 것이 좋아요.`)
  }
  note(running ? 'DSH Desktop이 켜져 있어요. 되돌리기·데이터 폴더 백업은 끈(⌘Q) 뒤에 돼요.' : 'DSH Desktop이 꺼져 있어요.')

  const pkgFile = join(profileDir, 'package.json')
  if (!existsSync(pkgFile)) bad(`프로필 폴더에 package.json이 없어요(${profileDir}).`)
  else {
    let deps = {}
    try { deps = JSON.parse(readFileSync(pkgFile, 'utf8')).dependencies ?? {} } catch { bad('프로필 package.json을 읽지 못했어요(JSON 문법).') }
    const have = new Set(Object.keys(deps))
    const missing = names.filter((n) => !have.has(n))
    if (missing.length === 0) ok(`키트 플러그인 ${names.length}개가 모두 프로필에 있어요.`)
    else if (missing.length === names.length) note('키트 플러그인이 프로필에 없어요. ./install.sh로 넣어요.')
    else bad(`빠진 키트 플러그인 ${missing.length}개: ${missing.join(' ')} (./install.sh --repair로 다시 넣어요)`)
    const old = legacy.filter((n) => have.has(n))
    if (old.length) bad(`옛 이름으로 남은 플러그인: ${old.join(' ')} (./install.sh를 돌리면 빼 줘요)`)
  }

  const patchFile = join(profileDir, 'cordis.patch.yml')
  if (existsSync(patchFile)) {
    const found = checkPatch(readFileSync(patchFile, 'utf8'))
    if (found.length === 0) ok('프로필 설정 파일(cordis.patch.yml)에 흔한 고장이 없어요.')
    for (const text of found) bad(`cordis.patch.yml: ${text}`)
  }

  const snaps = listSnapshots(backups)
  if (snaps.length) ok(`가장 최근 스냅숏: ${describe(backups, snaps.at(-1))} (모두 ${snaps.length}개)`)
  else note('아직 키트 스냅숏이 없어요. 다음 설치·제거 때 자동으로 생겨요.')

  const instruction = [join(home, 'AGENTS.md'), join(home, 'CLAUDE.md'), join(agentsHome, 'AGENTS.md'), join(agentsHome, 'CLAUDE.md')].find(existsSync)
  note(instruction ? `전역 지시 글: ${instruction}` : '전역 지시 글이 없어요. ./install.sh가 견본을 만들어 줄 수 있어요.')

  if (latest) {
    const order = compareVersions(args.kit ?? '', latest)
    if (order === -1) note(`키트 새 버전 v${latest}이 나왔어요(지금 ${args.kit}). 새 버전을 받은 뒤 ./install.sh를 돌려요.`)
    else ok(`키트 ${args.kit}이 가장 새 버전이에요.`)
  }

  console.log('키트 진단')
  console.log(lines.join('\n'))
  console.log(problems.length ? `살펴볼 것 ${problems.length}가지가 있어요.` : '문제를 찾지 못했어요.')
  return problems.length ? 1 : 0
}

export function main(argv) {
  const [command, ...rest] = argv
  const args = parseArgs(rest)
  try {
    switch (command) {
      case 'snapshot': {
        const id = snapshot({ profileDir: args['profile-dir'], backups: args.backups, reason: args.reason ?? '', kitVersion: args.kit ?? '', dshVersion: args.dsh ?? '' })
        if (id) console.log(join(args.backups, id))
        return 0
      }
      case 'list': {
        const all = listSnapshots(args.backups)
        if (all.length === 0) console.log('아직 스냅숏이 없어요.')
        for (const id of all.reverse()) console.log(`  ${describe(args.backups, id)}`)
        return 0
      }
      case 'restore': {
        const result = restore({ profileDir: args['profile-dir'], backups: args.backups, id: args.id || undefined, kitVersion: args.kit ?? '', dshVersion: args.dsh ?? '', dry: args.dry === '1' })
        console.log(`스냅숏 ${result.restored}의 ${result.files.join(', ')}을(를) 되돌려요.`)
        if (result.removed.length) console.log(`그때 없던 ${result.removed.join(', ')}은(는) 지워요.`)
        if (result.before) console.log(`되돌리기 전 상태는 스냅숏 ${result.before}에 남겼어요.`)
        return 0
      }
      case 'dsh-version':
        console.log(desktopVersion(args.app))
        return 0
      case 'compare': {
        const order = compareVersions(args.a, args.b)
        console.log(order === null ? '?' : String(order))
        return 0
      }
      case 'doctor':
        return doctor(args)
      case 'backup-home':
        console.log(backupHome({ home: args.home, parent: args.to }))
        return 0
      default:
        console.error(`모르는 명령: ${command}`)
        return 2
    }
  } catch (error) {
    console.error(error.message)
    return 1
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = main(process.argv.slice(2))
