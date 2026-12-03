#!/usr/bin/env node
// src/를 묶어 DSH 모듈 로더용 파일 두 개를 만든다.
//   lib/client.js          화면 코드. DSH가 처음부터 싣는다.
//   lib/client.mermaid.js  Mermaid 본체(수 MB). 첫 다이어그램이 보일 때 require.async로 싣는다.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build as esbuild } from 'esbuild'

export const ROOT = join(fileURLToPath(import.meta.url), '..', '..')
export const ID = '@dsh-korean/render-markdown'
export const CHUNK = 'client.mermaid.js'

const pkg = () => JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))

/** 화면 코드: CommonJS로 묶고 DSH 로더의 factory(require) 안에 넣는다. react·react-dom은 DSH 공용 모듈. */
export async function buildClient() {
  const out = await esbuild({
    absWorkingDir: ROOT,
    entryPoints: ['src/plugin.jsx'],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    external: ['react', 'react-dom'],
    jsx: 'transform',
    jsxFactory: 'React.createElement',
    jsxFragment: 'React.Fragment',
    loader: { '.css': 'text' },
    minifyWhitespace: false,
    legalComments: 'inline',
    charset: 'utf8',
    define: { __DSHM_VERSION__: JSON.stringify(pkg().version) },
  })
  const body = out.outputFiles[0].text
  return [
    `// DSH Markdown 화면 번들 ${pkg().version}. scripts/build.mjs가 src/로 만든다. 직접 고치지 않는다.`,
    'window.__ModuleLoader__.load({',
    `  id: '${ID}',`,
    '  factory(require) {',
    '    const module = { exports: {} }',
    '    const exports = module.exports',
    '    ;(function (module, exports, require) {',
    body.replace(/^/gm, '      ').trimEnd(),
    '    })(module, exports, require)',
    '    return module.exports.createPlugin(require)',
    '  },',
    '})',
    '',
  ].join('\n')
}

/** Mermaid 조각: IIFE로 묶어 한 번에 싣는다(조각 안에서 다시 나누지 않음). 라이선스 주석은 끝에 모은다. */
export async function buildChunk() {
  const out = await esbuild({
    absWorkingDir: ROOT,
    entryPoints: ['src/mermaid/mermaid-entry.js'],
    bundle: true,
    write: false,
    format: 'iife',
    globalName: '__dshMermaidLib',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    legalComments: 'eof',
    charset: 'utf8',
  })
  const require = createRequire(join(ROOT, 'package.json'))
  const mermaidVersion = JSON.parse(readFileSync(require.resolve('mermaid/package.json'), 'utf8')).version
  const body = out.outputFiles[0].text
  return [
    `// Mermaid ${mermaidVersion ?? ''} (MIT, https://github.com/mermaid-js/mermaid) for DSH Markdown. Built by scripts/build.mjs; do not edit.`,
    'window.__ModuleLoader__.load({',
    `  id: '${ID}/${CHUNK}',`,
    '  factory() {',
    body,
    '    return { default: __dshMermaidLib.default }',
    '  },',
    '})',
    '',
  ].join('\n')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const client = await buildClient()
  writeFileSync(join(ROOT, 'lib/client.js'), client)
  console.log(`lib/client.js: ${(client.length / 1024).toFixed(1)}KB`)
  if (!process.argv.includes('--client-only')) {
    const chunk = await buildChunk()
    writeFileSync(join(ROOT, 'lib', CHUNK), chunk)
    console.log(`lib/${CHUNK}: ${(chunk.length / 1024 / 1024).toFixed(2)}MB`)
  }
}
