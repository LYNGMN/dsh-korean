// 터미널로 흘러가는 출력(제어 문자 섞인 글자)을 채팅 안 실행 화면에 보여 줄 글로 바꾸는 규칙.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { loadPlugin, plain } from './load.mjs'

const { createScreen } = loadPlugin().plugin.internals
const render = (...chunks) => { const screen = createScreen(); for (const chunk of chunks) screen.feed(chunk); return screen.text() }
const ESC = '\u001b'

test('줄바꿈(\\r\\n)으로 나뉜 글은 줄 그대로 보인다', () => {
  assert.equal(render('one\r\ntwo\r\n'), 'one\ntwo')
})

test('색·굵기 같은 꾸밈 표시와 창 제목 표시는 글에서 뺀다', () => {
  assert.equal(render(`${ESC}[1;32mok${ESC}[0m done\r\n${ESC}]0;title\u0007next${ESC}]7;file://x${ESC}\\!`), 'ok done\nnext!')
})

test('\\r 로 같은 줄을 덮어쓰는 진행 표시는 마지막 모습만 남는다', () => {
  assert.equal(render('10%\r50%\r100%\r\ndone'), '100%\ndone')
  assert.equal(render(`loading...\r${ESC}[Kok`), 'ok')
})

test('커서를 위로 올려 다시 그리는 출력(스피너 등)은 그 줄을 고쳐 쓴다', () => {
  assert.equal(render(`step 1\r\nworking\r\n${ESC}[1A${ESC}[2Kfinished\r\n`), 'step 1\nfinished')
})

test('지우기(Backspace)와 화면 지우기(clear)를 따른다', () => {
  assert.equal(render('abc\b\bX'), 'aXc')
  assert.equal(render(`old\r\nstuff\r\n${ESC}[H${ESC}[2Jfresh`), 'fresh')
})

test('제어 표시가 조각 사이에서 끊겨 와도 글자로 새지 않는다', () => {
  assert.equal(render(`a${ESC}`, '[31', 'mb', `${ESC}]0;ti`, 'tle\u0007c'), 'abc')
})

test('줄 끝 빈칸과 맨 끝 빈 줄은 떼고, 오래된 줄은 버린다', () => {
  assert.equal(render('a   \r\n\r\nb\r\n\r\n\r\n'), 'a\n\nb')
  const screen = createScreen(3)
  screen.feed('1\r\n2\r\n3\r\n4\r\n5')
  assert.equal(screen.text(), '3\n4\n5')
})

test('reset 뒤에는 빈 화면에서 다시 시작한다', () => {
  const screen = createScreen()
  screen.feed('before\r\n')
  screen.reset()
  screen.feed('after')
  assert.equal(screen.text(), 'after')
})

test('lines()는 ANSI SGR 16색·256색·트루컬러·굵기·기울임·밑줄·반전을 보존하고 text()는 글자만 남긴다', () => {
  const screen = createScreen()
  screen.feed(`${ESC}[1;32mPASS${ESC}[0m ${ESC}[38;5;208mwarn${ESC}[0m ${ESC}[38;2;10;20;30;4mrgb${ESC}[0m`)
  assert.equal(screen.text(), 'PASS warn rgb')
  const [line] = screen.lines()
  assert.equal(line[0].text, 'PASS')
  assert.equal(line[0].style.bold, true)
  assert.equal(line[0].style.fg, '#56d364')
  assert.equal(line[1].text, ' ')
  assert.equal(line[1].style, null)
  assert.equal(line[2].text, 'warn')
  assert.match(line[2].style.fg, /^rgb\(/)
  assert.equal(line[4].text, 'rgb')
  assert.equal(line[4].style.fg, 'rgb(10,20,30)')
  assert.equal(line[4].style.underline, true)
})

test('CUP(ESC[row;colH) 커서 이동과 64바이트 넘는 깨진 제어 표시 복원, stats() 줄 수·잘림 집계를 따른다', () => {
  const screen = createScreen(3)
  screen.feed('a\r\nb\r\nc\r\nd\r\n')
  assert.deepEqual(plain(screen.stats()), { lines: 2, truncated: true, trimmed: 2 })
  screen.feed(`${ESC}[1;2HX`)
  assert.equal(screen.text().split('\n')[0], 'cX')
  // 64바이트를 넘는 닫히지 않은 OSC 조각은 이후 출력을 영원히 막지 않는다.
  screen.reset()
  screen.feed(`${ESC}]0;${'x'.repeat(80)}`)
  screen.feed('after')
  assert.equal(screen.text(), 'after')
})

const wrapped = (cols, ...chunks) => { const screen = createScreen(400, () => cols); for (const chunk of chunks) screen.feed(chunk); return screen }

test('터미널 폭을 알면 그 폭에서 줄을 꺾고, 보여 줄 때는 다시 한 줄로 잇는다', () => {
  const screen = wrapped(10, 'abcdefghijKLMNO\r\nnext')
  assert.equal(screen.text(), 'abcdefghijKLMNO\nnext')
  assert.equal(screen.stats().lines, 2, '꺾인 줄은 한 줄로 센다')
})

test('셸이 커서를 꺾인 줄 수만큼 올려 다시 그려도 겹치지 않는다(긴 명령을 붙여 넣고 Enter)', () => {
  // 10열 터미널: 프롬프트와 명령이 두 줄을 차지하고, zsh는 커서를 1줄 올려 명령 첫 칸으로 간 뒤 다시 쓴다.
  assert.equal(wrapped(10, '% ', 'echo 123456789', `${ESC}[1A${ESC}[4D`, 'echo 123456789', '\r\r\n').text(), '% echo 123456789')
})

test('한글처럼 두 칸 글자는 두 칸으로 세고, 마지막 한 칸에 못 들어가면 다음 줄로 넘긴다', () => {
  const screen = wrapped(5, 'ab키키\r\n')
  assert.equal(screen.text(), 'ab키키')
  assert.equal(wrapped(10, `가나다${ESC}[4D라`).text(), '가라다', '커서 이동도 두 칸 기준이다')
  assert.equal(wrapped(4, `가나${ESC}[2D다`).text(), ' 다', '두 칸 글자의 반쪽을 덮으면 남은 반쪽은 빈칸이 된다(xterm과 같음)')
})

test('마지막 칸까지 쓴 뒤 \\r 은 줄을 넘기지 않는다(zsh 프롬프트 앞 표시)', () => {
  assert.equal(wrapped(5, '%    \r \r\rok').text(), 'ok')
})

test('폭을 모르면 줄을 꺾지 않는다', () => {
  const screen = createScreen()
  screen.feed('x'.repeat(300))
  assert.equal(screen.text(), 'x'.repeat(300))
})

test('실제 zsh 출력: 40열에서 긴 here-document 블록을 넣어도 첫 줄이 겹치지 않는다', () => {
  const { cols, data } = JSON.parse(readFileSync(new URL('./fixtures/zsh-paste-40cols.json', import.meta.url), 'utf8'))
  const screen = createScreen(400, () => cols)
  for (let i = 0; i < data.length; i += 37) screen.feed(data.slice(i, i + 37))
  const path = '"Library/Application Support/kakao-search-monitor/extra-keys.txt"'
  assert.equal(screen.text(), [
    `youngmin@MacBookAir Dev % cat > ${path} <<'EOF'`,
    'Summarize=키', 'ATProtocol=키', 'DSH전용=키', 'EOF',
    `chmod 600 ${path}`,
    'youngmin@MacBookAir Dev %',
  ].join('\n'))
})
