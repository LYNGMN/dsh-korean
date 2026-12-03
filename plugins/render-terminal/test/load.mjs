// 시험용: client.js를 DSH 모듈 로더 흉내에 올려 플러그인 객체를 돌려준다.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import vm from 'node:vm'

export const ROOT = new URL('..', import.meta.url).pathname
export const read = (file) => readFileSync(join(ROOT, file), 'utf8')

/** 아무 속성이나 불러도 되는 React 흉내(순수 함수·등록 시험에는 진짜 React가 필요 없다). */
export const fakeReact = new Proxy({ Component: class {} }, { get: (target, key) => target[key] ?? (() => null) })

export function loadPlugin() {
  const entries = []
  const styles = []
  const document = {
    createElement: () => ({ dataset: {}, remove() { styles.splice(styles.indexOf(this), 1) } }),
    head: { appendChild: (tag) => styles.push(tag) },
    documentElement: { lang: 'ko' },
  }
  const window = { document, __ModuleLoader__: { load: (entry) => entries.push(entry) } }
  vm.runInNewContext(read('client.js'), { window, document, setTimeout, clearTimeout, Promise, console })
  const requested = []
  const plugin = entries[0]?.factory((name) => { requested.push(name); return name === 'react' ? fakeReact : null })
  return { entries, plugin, styles, window, requested }
}

/** vm 안에서 만든 값은 원형이 달라 deepEqual이 어긋나므로 JSON으로 한 번 옮긴다. */
export const plain = (value) => JSON.parse(JSON.stringify(value))
