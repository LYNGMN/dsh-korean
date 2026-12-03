// 코드 블록 글자를 "터미널에 넣을 명령"으로 읽는 규칙과, 터미널에 써 넣는 글자를 만드는 규칙.
import assert from 'node:assert/strict'
import test from 'node:test'
import { loadPlugin, plain } from './load.mjs'

const { parseCommands, payloadFor } = loadPlugin().plugin.internals
const kinds = (parsed) => plain(parsed.lines.map((line) => line.kind))

test('한 줄 명령은 그대로 명령 하나다', () => {
  const parsed = parseCommands('npm install')
  assert.deepEqual(plain(parsed.commands), ['npm install'])
  assert.equal(parsed.single, true)
  assert.equal(parsed.runnable, true)
})

test('프롬프트($)가 붙은 블록은 프롬프트 줄만 명령이고 나머지는 출력이다', () => {
  const parsed = parseCommands('$ npm test\nok 1\nok 2')
  assert.deepEqual(plain(parsed.commands), ['npm test'])
  assert.deepEqual(kinds(parsed), ['command', 'output', 'output'])
  assert.equal(parsed.lines[0].text, 'npm test', '프롬프트는 화면 글자에서 뗀다(카드가 따로 그린다)')
  assert.equal(parsed.single, true)
  assert.equal(parsed.copyText, 'npm test', '복사에도 프롬프트와 출력은 넣지 않는다')
})

test('% 와 ❯ 프롬프트도 뗀다', () => {
  assert.deepEqual(plain(parseCommands('% ls -la').commands), ['ls -la'])
  assert.deepEqual(plain(parseCommands('❯ git status').commands), ['git status'])
})

test('빈 줄과 주석만 있는 줄은 명령으로 세지 않는다', () => {
  const parsed = parseCommands('# 설치\nnpm i\n\nnpm run dev')
  assert.deepEqual(plain(parsed.commands), ['npm i', 'npm run dev'])
  assert.deepEqual(kinds(parsed), ['comment', 'command', 'blank', 'command'])
  assert.equal(parsed.single, false)
  assert.equal(parsed.pasteText, 'npm i\nnpm run dev')
})

test('명령 뒤 주석은 실행 글자에서 뗀다(zsh는 주석을 인자로 넘긴다). 따옴표 안의 #과 붙은 #은 둔다', () => {
  assert.deepEqual(plain(parseCommands('npm install # 의존성 받기').commands), ['npm install'])
  assert.deepEqual(plain(parseCommands('echo "a # b"').commands), ['echo "a # b"'])
  assert.deepEqual(plain(parseCommands("echo 'x # y' # 끝").commands), ["echo 'x # y'"])
  assert.deepEqual(plain(parseCommands('echo a#b').commands), ['echo a#b'])
  assert.deepEqual(plain(parseCommands('echo \\# c').commands), ['echo \\# c'])
})

test('줄 끝 \\ 로 이어진 줄은 명령 하나로 합친다', () => {
  const parsed = parseCommands('docker run \\\n  -p 80:80 \\\n  nginx')
  assert.deepEqual(plain(parsed.commands), ['docker run -p 80:80 nginx'])
  assert.equal(parsed.single, true)
  assert.deepEqual(kinds(parsed), ['command', 'continued', 'continued'])
})

test('프롬프트 블록에서도 \\ 로 이어진 다음 줄은 출력이 아니라 명령이다', () => {
  const parsed = parseCommands('$ curl -s \\\n    https://example.com\n<html>')
  assert.deepEqual(plain(parsed.commands), ['curl -s https://example.com'])
  assert.deepEqual(kinds(parsed), ['command', 'continued', 'output'])
})

test('제어 문자(ESC·벨 등)는 지운다: AI가 쓴 글이 터미널을 조종하지 못하게', () => {
  const parsed = parseCommands('echo hi\u001b[201~\u0007; ls\r')
  assert.deepEqual(plain(parsed.commands), ['echo hi[201~; ls'])
  assert.doesNotMatch(parsed.pasteText, /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/)
})

test('#! 로 시작하면 스크립트 파일 내용이라 실행 대상이 아니다', () => {
  const parsed = parseCommands('#!/bin/bash\nset -e\necho hi')
  assert.equal(parsed.script, true)
  assert.equal(parsed.runnable, false)
})

test('명령이 없으면(빈 블록·주석뿐) 실행 대상이 아니다', () => {
  assert.equal(parseCommands('').runnable, false)
  assert.equal(parseCommands('# 메모만').runnable, false)
})

test('here-document가 있으면 여러 줄로 보고, 넣을 글은 빈 줄·# 줄까지 그대로 둔다', () => {
  const code = 'cat <<EOF > a.txt\nhello\n\n# 주석 아님\nEOF'
  const parsed = parseCommands(code)
  assert.equal(parsed.single, false)
  assert.equal(parsed.pasteText, code)
})

test('한 줄 명령은 Enter(\\r)까지 붙여 바로 실행하고, 탭은 빈칸으로 바꾼다(자동완성이 뜨지 않게)', () => {
  assert.deepEqual(plain(payloadFor(parseCommands('npm install'), 'zsh')), { data: 'npm install\r', mode: 'run' })
  assert.deepEqual(plain(payloadFor(parseCommands('echo\ta'), 'bash')), { data: 'echo a\r', mode: 'run' })
})

test('여러 줄 명령은 && 로 이어 한 번에 실행한다: 위에서부터 차례로, 중간에 실패하면 멈춘다(셸 종류와 무관)', () => {
  const parsed = parseCommands('# 로그인 바꾸기\ncd app\nnpx wrangler logout\n\nnpx wrangler login')
  for (const shell of ['zsh', 'bash', 'sh', 'fish', undefined]) {
    assert.deepEqual(plain(payloadFor(parsed, shell)), { data: 'cd app && npx wrangler logout && npx wrangler login\r', mode: 'run' }, String(shell))
  }
})

test('&& 로 이을 수 없는 블록(here-document·if/for·뒤에서 돌리기 &·줄 끝 연산자)은 zsh·fish에서 붙여넣기 묶음 + Enter로 통째로 실행한다', () => {
  const blocks = ['cat <<EOF > a.txt\nhello\nEOF', 'for f in *.md; do\n  echo $f\ndone', 'npm run dev &\nnpm test', 'echo a |\n  wc -c', 'if [ -f a ]; then\n  echo ok\nfi']
  for (const code of blocks) {
    const parsed = parseCommands(code)
    for (const shell of ['zsh', '/bin/zsh', '-zsh', 'fish']) {
      assert.deepEqual(plain(payloadFor(parsed, shell)), { data: `\u001b[200~${parsed.pasteText}\u001b[201~\r`, mode: 'run' }, `${shell}: ${code}`)
    }
  }
})

test('&& 로 이을 수 없는 블록을 붙여넣기 묶음을 모를 수 있는 셸(bash·sh·모름)에는 써 넣지 않는다(줄이 뒤섞여 실행될 수 있다)', () => {
  const parsed = parseCommands('for f in *.md; do\n  echo $f\ndone')
  for (const shell of ['bash', '/bin/bash', 'sh', '', undefined]) assert.equal(payloadFor(parsed, shell), null, String(shell))
})

test('실행 대상이 아니면 써 넣을 글도 없다', () => {
  assert.equal(payloadFor(parseCommands('#!/bin/sh\necho'), 'zsh'), null)
})

test('직접 채울 자리(<값>·YOUR_…·=키·=…·따옴표 밖 한글 낱말)를 알아본다', () => {
  const cases = [
    ['cat > keys.txt <<\'EOF\'\nSummarize=키\nATProtocol=키\nEOF', ['키']],
    ['npx wrangler secret put <이름>', ['<이름>']],
    ['export API_KEY=YOUR_API_KEY', ['YOUR_API_KEY']],
    ['curl -H "Authorization: Bearer <token>" https://example.com', ['<token>']],
    ['export TOKEN="토큰값"', ['토큰값']],
    ['export TOKEN=...', ['...']],
    ['git clone 저장소주소', ['저장소주소']],
    ['cd your-project\nnpm install', ['your-project']],
  ]
  for (const [code, expected] of cases) assert.deepEqual(plain(parseCommands(code).placeholders), expected, code)
})

test('채울 자리가 아닌 것은 건드리지 않는다: 따옴표 안 한글, 리디렉션, here-document 표시, ${변수}, 주석', () => {
  const cases = [
    'git commit -m "한글 커밋 메시지"',
    'echo \'안녕하세요\'',
    'sort < in.txt > out.txt',
    'cat > a.txt <<EOF\nhello\nEOF',
    'echo "${HOME}" 2>&1',
    'npm install # 여기에 키를 넣으세요 <키>',
    'ls ~/Library/Application\\ Support',
  ]
  for (const code of cases) assert.deepEqual(plain(parseCommands(code).placeholders), [], code)
})

test('채울 자리가 있으면 Enter 없이 넣기만 한다(파일이 자리표시 글자로 덮이지 않게)', () => {
  assert.deepEqual(plain(payloadFor(parseCommands('npx wrangler secret put <이름>'), 'bash')), { data: 'npx wrangler secret put <이름>', mode: 'insert' })
  const many = parseCommands('cd app\nexport TOKEN=YOUR_TOKEN')
  assert.deepEqual(plain(payloadFor(many, 'zsh')), { data: 'cd app && export TOKEN=YOUR_TOKEN', mode: 'insert' })
  const heredoc = parseCommands('cat > keys.txt <<\'EOF\'\nSummarize=키\nEOF')
  assert.deepEqual(plain(payloadFor(heredoc, 'zsh')), { data: `\u001b[200~${heredoc.pasteText}\u001b[201~`, mode: 'insert' })
  assert.equal(payloadFor(heredoc, 'bash'), null, '붙여넣기 묶음을 모르는 셸에는 넣지 않고 복사로 물러난다')
})
