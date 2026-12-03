// 키트 플러그인을 DSH 둘러보기 인덱스(format 1)로 묶어 market/dist에 쓴다. `npm run index:build`.
// 설치 버튼은 인덱스에 적힌 커밋을 GitHub에서 받으므로, GitHub에 올라간 커밋(origin/main)만 적는다.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))

export const readConfig = (path = join(ROOT, 'market/index.config.json')) => JSON.parse(readFileSync(path, 'utf8'))

function gitIn(root) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] })
  const json = (commit, path) => {
    try {
      return JSON.parse(git('show', `${commit}:${path}`))
    } catch {
      return undefined
    }
  }
  return { git, json, text: (commit, path) => git('show', `${commit}:${path}`) }
}

/**
 * 버전마다 그 버전이던 가장 새 커밋을 고른다.
 * @param history 새 커밋이 먼저인 `{ commit, time, manifest }` 목록(지연 계산 가능)
 */
export function pickVersions(history, name, max) {
  const picked = new Map()
  for (const { commit, time, manifest } of history) {
    if (picked.size >= max) break
    if (manifest?.name !== name || typeof manifest.version !== 'string' || picked.has(manifest.version)) continue
    picked.set(manifest.version, { version: manifest.version, commit, time, engines: manifest.engines })
  }
  return [...picked.values()]
}

const localized = (en, ko) => ({ en, ...(ko ? { ko } : {}) })

/** 플러그인 하나의 인덱스 항목. 버전은 저장소 안 `plugins/<폴더>`를 커밋에 고정해 받는다. */
export function entryOf({ folder, manifest, en, ko, versions, config }) {
  const directory = `plugins/${folder}`
  const category = config.plugins[folder]
  return {
    name: manifest.name,
    title: localized(en.title, ko?.title),
    description: localized(en.description, ko?.description),
    icon: `icons/${folder}.svg`,
    author: config.author,
    homepage: `${config.repository}/tree/${config.branch}/${directory}`,
    repository: { url: config.repository, directory },
    metadata: {
      ...(category ? { category } : {}),
      keywords: manifest.keywords ?? [],
      labels: [],
      sortKeys: { updated: versions[0].time },
    },
    versions: versions.map(({ version, commit, time, engines }) => ({
      version,
      publishTimestamp: time,
      source: { type: 'git', url: config.repository, commit, path: directory },
      engines: engines?.dsh ? { dsh: engines.dsh } : {},
    })),
  }
}

/** 항목들을 인덱스 문서로 묶는다. 순서는 설정의 `plugins` 순서, 분류는 쓰인 것만 선언한다. */
export function indexOf(entries, config) {
  const order = Object.keys(config.plugins)
  const rank = (entry) => {
    const at = order.indexOf(entry.repository.directory.slice('plugins/'.length))
    return at === -1 ? order.length : at
  }
  const plugins = [...entries].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
  const used = new Set(plugins.map((entry) => entry.metadata.category))
  const categories = Object.fromEntries(
    Object.entries(config.categories).filter(([id]) => used.has(id)).map(([id, { en, ko }]) => [id, { title: localized(en, ko) }]),
  )
  return {
    format: 1,
    title: config.title,
    description: config.description,
    metadata: {
      categories,
      labels: {},
      sortKeys: { updated: { title: { en: 'Recently updated', ko: '최근 업데이트' }, order: 'desc' } },
    },
    plugins,
  }
}

/** `ref` 시점의 플러그인 폴더를 읽어 항목과 아이콘을 모은다. */
export function collect({ root = ROOT, ref, config }) {
  const { git, json, text } = gitIn(root)
  const head = git('rev-parse', '--verify', `${ref}^{commit}`).trim()
  const headTime = Number(git('show', '-s', '--format=%ct', head).trim())
  const folders = git('ls-tree', '-d', '--name-only', head, 'plugins/').split('\n').filter(Boolean).map((path) => path.slice('plugins/'.length))
  const entries = []
  const icons = []
  for (const folder of folders) {
    if (config.exclude.includes(folder)) continue
    const dir = `plugins/${folder}`
    const manifest = json(head, `${dir}/package.json`)
    if (!manifest) continue
    const log = git('log', '--first-parent', '--format=%H %ct', head, '--', dir).split('\n').filter(Boolean)
    const commits = log.length ? log.map((line) => line.split(' ')) : [[head, String(headTime)]]
    const history = (function* () {
      for (const [commit, time] of commits) yield { commit, time: Number(time), manifest: json(commit, `${dir}/package.json`) }
    })()
    const versions = pickVersions(history, manifest.name, config.maxVersions)
    const en = json(head, `${dir}/locale/en.json`)?.meta
    const ko = json(head, `${dir}/locale/ko.json`)?.meta
    if (!versions.length || !en) continue
    entries.push(entryOf({ folder, manifest, en, ko, versions, config }))
    icons.push({ file: `${folder}.svg`, svg: text(head, `${dir}/${manifest.exports['./icon'].replace(/^\.\//, '')}`) })
  }
  return { head, entries, icons }
}

const SEMVER = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/
const NAME = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/
const COMMIT = /^[0-9a-f]{40}$/
const SEGMENT = /^[A-Za-z0-9._@+-]+$/

/** DSH 인덱스 검사기(dsh-plugin-market-index)가 이 스크립트 출력에서 막을 수 있는 규칙을 본다. 문제 목록을 돌려준다. */
export function checkIndex(index) {
  const problems = []
  const need = (ok, message) => {
    if (!ok) problems.push(message)
  }
  const hasEn = (text) => (typeof text === 'string' ? text.trim() !== '' : typeof text?.en === 'string' && text.en.trim() !== '')
  need(index.format === 1, 'format은 1이어야 해요')
  need(hasEn(index.title), '인덱스 제목에 en이 있어야 해요')
  const names = new Set()
  for (const plugin of index.plugins) {
    const at = plugin.name
    need(plugin.name.length <= 214 && NAME.test(plugin.name), `${at}: npm 패키지 이름 꼴이 아니에요`)
    need(!names.has(plugin.name), `${at}: 이름이 겹쳐요`)
    names.add(plugin.name)
    need(hasEn(plugin.title) && hasEn(plugin.description), `${at}: 제목·설명에 en이 있어야 해요`)
    need(!/^[a-z][a-z0-9+.-]*:/i.test(plugin.icon), `${at}: 아이콘은 인덱스와 같은 곳의 상대 주소로 둬요`)
    const { category, sortKeys } = plugin.metadata
    need(category === undefined || Object.hasOwn(index.metadata.categories, category), `${at}: 선언하지 않은 분류 ${category}`)
    for (const [id, value] of Object.entries(sortKeys)) {
      need(Object.hasOwn(index.metadata.sortKeys, id) && Number.isFinite(value), `${at}: 정렬 값 ${id}`)
    }
    need(plugin.versions.length > 0, `${at}: 버전이 하나도 없어요`)
    need(new Set(plugin.versions.map((v) => v.version)).size === plugin.versions.length, `${at}: 버전이 겹쳐요`)
    for (const { version, publishTimestamp, source } of plugin.versions) {
      need(SEMVER.test(version), `${at}@${version}: 정확한 SemVer가 아니에요`)
      need(Number.isInteger(publishTimestamp) && publishTimestamp >= 0 && publishTimestamp < 1e11, `${at}@${version}: 시각`)
      need(source.type === 'git' && source.url === new URL(source.url).href && source.url.startsWith('https://'), `${at}@${version}: 저장소 주소`)
      need(COMMIT.test(source.commit), `${at}@${version}: 커밋은 40자 소문자 16진수예요`)
      need(source.path.split('/').every((segment) => segment !== '.' && segment !== '..' && SEGMENT.test(segment)), `${at}@${version}: 폴더`)
    }
  }
  return problems
}

export function writeIndex(out, index, icons) {
  rmSync(out, { recursive: true, force: true })
  mkdirSync(join(out, 'icons'), { recursive: true })
  for (const { file, svg } of icons) writeFileSync(join(out, 'icons', file), svg)
  writeFileSync(join(out, 'index.json'), `${JSON.stringify(index, null, 2)}\n`)
}

function main(argv) {
  const config = readConfig()
  const { values } = parseArgs({
    args: argv,
    options: {
      ref: { type: 'string', default: `origin/${config.branch}` },
      out: { type: 'string', default: join(ROOT, 'market/dist') },
      offline: { type: 'boolean', default: false },
    },
  })
  const { git } = gitIn(ROOT)
  if (!values.offline) git('fetch', '--quiet', 'origin', config.branch)
  const published = `origin/${config.branch}`
  try {
    git('merge-base', '--is-ancestor', values.ref, published)
  } catch {
    console.error(`${values.ref}는 GitHub ${published}에 없는 커밋이에요. 설치 버튼이 받을 수 없어서 인덱스에 적지 않아요. 먼저 Push하세요.`)
    return 1
  }
  const { head, entries, icons } = collect({ ref: values.ref, config })
  const index = indexOf(entries, config)
  const problems = checkIndex(index)
  if (problems.length) {
    console.error(`인덱스 규칙에 맞지 않아 쓰지 않았어요:\n- ${problems.join('\n- ')}`)
    return 1
  }
  const out = resolve(values.out)
  writeIndex(out, index, icons)
  console.log(`${head.slice(0, 7)} 기준 플러그인 ${index.plugins.length}개를 ${out}/index.json에 썼어요.`)
  for (const plugin of index.plugins) {
    const [latest] = plugin.versions
    const note = plugin.metadata.category ? '' : '  ← 분류 없음: market/index.config.json plugins에 더하세요'
    console.log(`- ${plugin.name}@${latest.version} (${latest.source.commit.slice(0, 7)}, 버전 ${plugin.versions.length}개)${note}`)
  }
  return 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2))
