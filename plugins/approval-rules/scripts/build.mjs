#!/usr/bin/env node
// src/client.template.js에 core.js(규칙 판정)를 넣어 lib/client.js를 만든다.
// 화면과 서버가 같은 판정 코드를 쓰게 해서, 저장할 수 없는 명령에는 버튼이 나오지 않게 한다.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = join(fileURLToPath(import.meta.url), '..', '..')

export function build(root = ROOT) {
  const read = (file) => readFileSync(join(root, file), 'utf8')
  const core = read('core.js')
  if (/^\s*import\b/mu.test(core)) throw new Error('core.js: import 없이 써야 화면 번들에 들어갑니다')
  const pure = core.replace(/^export /gmu, '').trim()
  return read('src/client.template.js').replace('__PURE__', () => pure.replace(/\n/gu, '\n    '))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const output = build()
  writeFileSync(join(ROOT, 'lib/client.js'), output)
  console.log(`lib/client.js 생성: ${(output.length / 1024).toFixed(1)}KB`)
}
