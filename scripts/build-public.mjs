#!/usr/bin/env node
// 공개판 만들기: 설치·실행에 필요한 파일만 골라 다른 폴더에 옮기고, 작업 메모·개인 정보가 섞였는지 검사한다.
// 사용법: node scripts/build-public.mjs <빈 폴더>   (폴더 없이 부르면 검사만 한다)
// 검사에 걸리면 아무것도 쓰지 않고 실패한다.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

/** 키트 맨 위에서 공개판에 넣는 파일. 플러그인은 각자 package.json `files`(npm pack)로 고른다. */
export const ROOT_FILES = [
  'README.md',
  'README.en.md',
  'LICENSE',
  'CHANGELOG.md',
  'install.sh',
  'package.json',
  'package-lock.json',
  '.gitignore',
  'docs/install-with-ai.md',
  'docs/logo.svg'
]

/** 공개판에 있으면 안 되는 글. [이름, 정규식] */
export const FORBIDDEN = [
  ['내 컴퓨터 경로', /\/Users\/(?!<)[A-Za-z]/],
  ['개인 작업 폴더', /~\/Dev\b/],
  ['개인 계정 이름', /youngmin(?!\.kr)/],
  ['이메일 주소', /[\w.+-]+@(gmail|naver|daum|kakao|icloud|outlook)\.[a-z]+/i],
  ['다른 개인 프로젝트 이름', /bluesky-composer|summarize-(meta|workspace)|youtube-meta-finder/],
  ['작업 중 결정 메모', /사용자 (결정|판단|요청)|\d{4}-\d{2}-\d{2} 사용자|사용자 \d{4}-\d{2}-\d{2}/],
  ['날짜를 붙인 작업 메모', /(광학 보정|결정)\(\d{4}-\d{2}-\d{2}|\d{4}-\d{2}-\d{2}[^\n]*(바꿈|합침|붙임)$/],
  ['아직 없는 커뮤니티 자리 표시', /discord[^\n]*(준비 ?중|coming soon)/i],
  ['에이전트 지침 파일', /(^|\/)(AGENTS|CLAUDE)(\.local)?\.md$/]
]

const TEXT = /\.(js|mjs|cjs|json|md|ya?ml|sh|svg|css|html|txt|webmanifest)$|(^|\/)(LICENSE|NOTICE|\.gitignore)$/
/** 다른 사람이 만든 그대로 싣는 파일(번들한 라이브러리)은 본문 검사에서 뺀다. */
const VENDORED = [/^plugins\/render-markdown\/lib\/client\.mermaid\.js$/, /\/web\/dist\/assets\/[^/]+\.js$/]

/** 플러그인마다 npm pack이 담는 파일. */
export function pluginFiles(root = ROOT) {
  const files = []
  for (const name of readdirSync(join(root, 'plugins')).sort()) {
    const dir = join(root, 'plugins', name)
    if (!existsSync(join(dir, 'package.json'))) continue
    const out = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    for (const file of JSON.parse(out)[0].files) files.push(`plugins/${name}/${file.path}`)
  }
  return files
}

/** 공개판 package.json: 시험·빌드 명령은 공개판에 없는 파일을 부르므로 뺀다. */
export function publicManifest(text) {
  const manifest = JSON.parse(text)
  delete manifest.scripts
  return `${JSON.stringify(manifest, null, 2)}\n`
}

/** 걸린 줄 목록. 비어 있으면 통과. */
export function findForbidden(files, read) {
  const hits = []
  for (const file of files) {
    for (const [label, pattern] of FORBIDDEN) {
      if (label === '에이전트 지침 파일' && pattern.test(file)) hits.push({ file, line: 0, label })
    }
    if (!TEXT.test(file) || VENDORED.some((pattern) => pattern.test(file))) continue
    read(file).split('\n').forEach((text, index) => {
      for (const [label, pattern] of FORBIDDEN) {
        if (label !== '에이전트 지침 파일' && pattern.test(text)) hits.push({ file, line: index + 1, label, text: text.trim().slice(0, 120) })
      }
    })
  }
  return hits
}

/** 공개판 마크다운의 상대 링크·그림이 공개판 안 파일을 가리키는지. 깨진 링크 목록. */
export function findBrokenLinks(files, read) {
  const present = new Set(files)
  const broken = []
  for (const file of files.filter((name) => name.endsWith('.md'))) {
    const text = read(file)
    const targets = [...text.matchAll(/\]\(([^)\s]+)\)|<img[^>]+src="([^"]+)"/g)].map((match) => match[1] ?? match[2])
    for (const target of targets) {
      // 바깥 주소·같은 문서 안 절·채울 자리(<이름>, {값}, …)는 파일이 아니다.
      if (/^(https?:|mailto:|#)/.test(target) || /[<>{}…?=]/.test(target)) continue
      const path = join(dirname(file), target.split('#')[0]).replace(/\\/g, '/')
      if (!present.has(path)) broken.push({ file, target })
    }
  }
  return broken
}

/** 공개판 코드가 불러오는 상대 경로 파일(import·require·import())이 공개판 안에 있는지. 빠진 목록. */
export function findMissingImports(files, read) {
  const present = new Set(files)
  const missing = []
  for (const file of files.filter((name) => /\.(m?js|cjs)$/.test(name) && !VENDORED.some((pattern) => pattern.test(name)))) {
    const text = read(file)
    const specifiers = [...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s+)['"](\.{1,2}\/[^'"]+)['"]/gm)].map((match) => match[1])
    for (const specifier of specifiers) {
      const path = join(dirname(file), specifier).replace(/\\/g, '/')
      const candidates = [path, `${path}.js`, `${path}.mjs`, `${path}/index.js`]
      if (!candidates.some((candidate) => present.has(candidate))) missing.push({ file, target: specifier })
    }
  }
  return missing
}

export function publicFiles(root = ROOT) {
  return [...ROOT_FILES, ...pluginFiles(root)]
}

function main() {
  const target = process.argv[2]
  const files = publicFiles()
  const read = (file) => file === 'package.json' ? publicManifest(readFileSync(join(ROOT, file), 'utf8')) : readFileSync(join(ROOT, file), 'utf8')
  const hits = findForbidden(files, read)
  for (const { file, target } of findBrokenLinks(files, read)) hits.push({ file, line: 0, label: '공개판에 없는 파일로 가는 링크', text: target })
  for (const { file, target } of findMissingImports(files, read)) hits.push({ file, line: 0, label: '공개판에 없는 파일을 불러옴', text: target })
  if (hits.length > 0) {
    for (const hit of hits) console.error(`${hit.file}:${hit.line} ${hit.label}${hit.text ? `: ${hit.text}` : ''}`)
    console.error(`공개판에 넣으면 안 되는 내용 ${hits.length}곳이 있어 만들지 않았어요.`)
    process.exitCode = 1
    return
  }
  if (!target) {
    console.log(`검사 통과: 파일 ${files.length}개`)
    return
  }
  if (existsSync(target) && readdirSync(target).some((name) => name !== '.git')) {
    console.error(`${target}이 비어 있지 않아요(.git만 있어도 돼요).`)
    process.exitCode = 1
    return
  }
  for (const file of files) {
    const to = join(target, file)
    mkdirSync(dirname(to), { recursive: true })
    if (file === 'package.json') writeFileSync(to, read(file))
    else copyFileSync(join(ROOT, file), to)
  }
  console.log(`공개판 ${files.length}개 파일을 ${relative(process.cwd(), target) || target}에 만들었어요.`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
