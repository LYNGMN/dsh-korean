// 키트에 든 모든 플러그인이 같은 이름 규칙·카드 규칙을 지키는지 본다.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

const ROOT = new URL('..', import.meta.url).pathname
const PLUGINS = readdirSync(join(ROOT, 'plugins'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(join(ROOT, 'plugins', entry.name, 'package.json')))
  .map((entry) => entry.name)
// 카드(제목·설명·아이콘)에 이름이나 로고가 드러나는 다른 플랫폼. 공식 아님 문장에 DeepSeek 앞으로 붙인다.
const PLATFORMS = {
  'commands-agy': ['Antigravity'],
  'view-stages': ['Git'],
  search: ['Exa', 'Brave'],
}
// 공식 아님 문장은 본문과 빈 줄 하나를 두고 따로 쓴다(상세 화면에서 한 줄 띄워 보인다).
const notOfficialKo = (names) => `\n\n${[...names, 'DeepSeek'].join('·')} 공식 플러그인이 아니에요.`
const notOfficialEn = (names) => {
  const all = [...names, 'DeepSeek']
  const list = all.length === 1 ? all[0] : `${all.slice(0, -1).join(', ')} or ${all.at(-1)}`
  return `\n\nNot an official ${list} plugin.`
}

// 공식 아님 문장은 첫 소개 문단 바로 아래(첫 `## ` 앞)에 한 번만 둔다. 맨 끝에 두면 제작자·라이선스 절에 붙은 말처럼 읽힌다.
function assertNotOfficialUnderIntro(lines, sentence, where = '') {
  const firstSection = lines.findIndex((line) => line.startsWith('## '))
  const intro = (firstSection === -1 ? lines : lines.slice(0, firstSection)).filter((line) => line.trim() !== '')
  assert.equal(intro.at(-1), sentence, `${where}공식 아님 문장은 첫 소개 문단 바로 아래(첫 ## 앞)에 둔다`)
  assert.equal(lines.filter((line) => line.trim() === sentence).length, 1, `${where}공식 아님 문장은 한 번만 쓴다`)
}
// docs/plugin-detail-template.md의 필수 구간 순서와 제한 사항 점검표 열 가지.
const DETAIL_SECTIONS = ['## 어떻게 쓰나요', '## 할 수 있는 것', '## 제한 사항']
const LIMITS = ['수량·크기', '호출 제한', '로그인·권한', '데이터 시점', '안 되는 기능', '서비스 상태', '비용', '개인정보·저장', '지역·언어', '네트워크']
const read = (folder, path) => readFileSync(join(ROOT, 'plugins', folder, path), 'utf8')
const pkg = (folder) => JSON.parse(read(folder, 'package.json'))

test('키트에 플러그인이 들어 있다', () => {
  assert.ok(PLUGINS.length >= 8, PLUGINS.join(', '))
})

for (const folder of PLUGINS) {
  test(`${folder}: 이름 앞에 @dsh-korean/ 단체 이름을 붙이고 만든이와 저장소 위치를 밝힌다`, () => {
    const manifest = pkg(folder)
    assert.equal(manifest.name, `@dsh-korean/${folder}`)
    assert.equal(manifest.author, '이영민 (https://github.com/LYNGMN)')
    assert.equal(manifest.repository?.directory, `plugins/${folder}`)
    assert.equal(manifest.license, 'MIT')
    assert.ok(manifest.scripts?.test, '루트 npm test가 이 플러그인 시험도 돌리게 test 명령을 둔다')
  })

  test(`${folder}: DSH 묶음 설정과 화면 번들 id가 패키지 이름과 같다`, () => {
    const name = pkg(folder).name
    assert.match(read(folder, 'cordis.patch.yml'), new RegExp(`name: '${name}'`))
    // 화면 번들은 DSH 모듈 로더에 패키지 이름을 id로 알린다.
    for (const client of ['client.js', 'lib/client.js']) {
      if (!existsSync(join(ROOT, 'plugins', folder, client))) continue
      const ids = [...read(folder, client).matchAll(/^\s{0,2}id: '([^']+)'/gm)].map((match) => match[1])
      assert.deepEqual(ids, [name], client)
    }
  })

  test(`${folder}: 카드 아이콘은 출처를 밝힌 SVG이고 제목·설명은 한국어가 기본이다`, () => {
    const manifest = pkg(folder)
    assert.equal(manifest.exports['./icon'], './icon.svg')
    assert.equal(manifest.exports['./locale/*.json'], './locale/*.json')
    const svg = read(folder, 'icon.svg')
    assert.match(svg, /<svg[\s>]/)
    assert.match(svg, /<!--[^]*?(Lucide "[a-z0-9-]+" \(ISC License|https:\/\/)/, '아이콘 출처를 주석으로 남긴다')
    const ko = JSON.parse(read(folder, 'locale/ko.json')).meta
    // 서비스 이름(Brave Search 등)은 제목에 그대로 두므로, 한국어는 설명으로 확인한다.
    assert.ok(ko.title)
    assert.match(ko.description, /[가-힣]/)
    const en = JSON.parse(read(folder, 'locale/en.json')).meta
    assert.ok(en.title && en.description)
  })

  test(`${folder}: 카드 설명은 빈 줄 뒤 같은 꼴의 한 문장으로 DeepSeek·함께 쓰는 플랫폼의 공식 플러그인이 아님을 밝히고, 패키지 설명은 영어 카드 설명을 한 줄로 만든 것과 같다`, () => {
    const ko = JSON.parse(read(folder, 'locale/ko.json')).meta.description
    const en = JSON.parse(read(folder, 'locale/en.json')).meta.description
    const names = PLATFORMS[folder] ?? []
    assert.ok(ko.endsWith(notOfficialKo(names)), ko)
    assert.ok(en.endsWith(notOfficialEn(names)), en)
    assert.equal(ko.match(/공식/g).length, 1, '공식 아님 문장은 한 번만 쓴다')
    assert.equal(ko.split('\n\n').length, 2, '빈 줄은 공식 아님 문장 앞 한 곳에만 둔다')
    assert.equal(pkg(folder).description, en.replace('\n\n', ' '), 'npm 설명은 한 줄로 둔다')
  })

  const ko = JSON.parse(read(folder, 'locale/ko.json')).meta
  if (ko.detail) {
    test(`${folder}: 상세 설명은 docs/plugin-detail-template.md 양식을 따르고 제한 사항 열 가지를 빼지 않는다`, () => {
      const lines = read(folder, ko.detail).split('\n')
      assert.equal(lines[0], `# ${ko.title}`, '첫 줄은 카드 제목과 같은 # 제목')
      const at = DETAIL_SECTIONS.map((heading) => lines.indexOf(heading))
      for (const [index, heading] of DETAIL_SECTIONS.entries()) assert.ok(at[index] > 0, `${heading} 구간이 없다`)
      assert.deepEqual([...at].sort((a, b) => a - b), at, `구간 순서: ${DETAIL_SECTIONS.join(' → ')}`)
      const after = lines.slice(at[2] + 1)
      const end = after.findIndex((line) => line.startsWith('## '))
      const limits = (end === -1 ? after : after.slice(0, end)).join('\n')
      for (const name of LIMITS) assert.match(limits, new RegExp(`^- \\*\\*${name}\\*\\*: \\S`, 'm'), `제한 사항 "${name}"이 없거나 비었다`)
      assertNotOfficialUnderIntro(lines, notOfficialKo(PLATFORMS[folder] ?? []).trim())
    })
  }
}

// 같은 플러그인을 곳마다 다른 이름으로 부르지 않는다: README 표 이름·플러그인 README 제목은 카드 제목(meta.title)과 같다.
const readmeNames = (file) => {
  const text = readFileSync(join(ROOT, file), 'utf8')
  const rows = [...text.matchAll(/plugins\/([\w-]+)\/icon\.svg[\s\S]*?<strong>([^<]+)<\/strong>/g)]
  return new Map(rows.map(([, folder, name]) => [folder, name]))
}
const README_NAMES = { ko: readmeNames('README.md'), en: readmeNames('README.en.md') }

for (const folder of PLUGINS) {
  test(`${folder}: README 표·플러그인 README가 카드 제목과 같은 이름으로 부른다`, () => {
    for (const lang of ['ko', 'en']) {
      const title = JSON.parse(read(folder, `locale/${lang}.json`)).meta.title
      assert.equal(README_NAMES[lang].get(folder), title, `README${lang === 'en' ? '.en' : ''}.md 표`)
    }
    const heading = existsSync(join(ROOT, 'plugins', folder, 'README.md')) && read(folder, 'README.md').match(/^# (.+)$/m)?.[1]
    if (heading) assert.equal(heading, JSON.parse(read(folder, 'locale/ko.json')).meta.title, 'plugins/<폴더>/README.md 첫 제목')
    const readme = heading && read(folder, 'README.md')
    if (readme && readme.includes('공식 플러그인이 아니에요.')) assertNotOfficialUnderIntro(readme.split('\n'), notOfficialKo(PLATFORMS[folder] ?? []).trim(), 'plugins/<폴더>/README.md: ')
  })
}

test('README에는 제작자 바로 위에 DSH Korean 절을 두고 GitHub 단체와 빈 Discord 줄을 둔다', () => {
  for (const [file, header, maker] of [['README.md', '| 서비스 | 계정 |', '## 제작자'], ['README.en.md', '| Service | Account |', '## Maker']]) {
    const text = readFileSync(join(ROOT, file), 'utf8')
    const start = text.search(/^## DSH Korean$/m)
    assert.ok(start >= 0, `${file} DSH Korean 절`)
    const section = text.slice(start).split(/^## (?!DSH Korean)/m)[0]
    assert.ok(text.slice(start + section.length).startsWith(maker), `${file} 제작자 바로 위`)
    assert.ok(section.includes(header), `${file} 표 머리`)
    assert.ok(section.includes('| GitHub | [@dsh-korean](https://github.com/dsh-korean) |'), `${file} GitHub`)
    assert.match(section, /^\| Discord \| \|$/m, `${file} Discord 자리`)
  }
})

test('README 제작자 절은 언어에 맞는 이름과 서비스·계정 표에 GitHub·X·Bluesky만 둔다', () => {
  for (const [file, header, name] of [['README.md', '| 서비스 | 계정 |', '**이영민** (李榮敏)'], ['README.en.md', '| Service | Account |', '**Youngmin Lee** (이영민)']]) {
    const text = readFileSync(join(ROOT, file), 'utf8')
    const section = text.slice(text.search(/^## (제작자|Maker)$/m)).split(/^## (?!제작자|Maker)/m)[0]
    assert.ok(section.includes(name), `${file} 이름`)
    assert.ok(section.includes(header), `${file} 표 머리`)
    assert.deepEqual([...section.matchAll(/^\| (GitHub|X|Bluesky|[^|]+?) \| \[/gm)].map((m) => m[1]), ['GitHub', 'X', 'Bluesky'], file)
  }
})
