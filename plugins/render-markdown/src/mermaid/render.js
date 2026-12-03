// Mermaid 본체를 처음 필요할 때 한 번만 불러오고, 렌더를 한 줄로 세워 결과를 기억한다.
import { MAX_TEXT, mermaidConfig, paletteKey } from './theme.js'

/** SVG 글자에서 viewBox 크기를 읽는다. 없으면 width/height 속성. */
export function svgSize(svg) {
  const open = /<svg\b[^>]*>/i.exec(svg)?.[0] ?? ''
  const vb = /viewBox\s*=\s*["']\s*([-\d.e]+)[\s,]+([-\d.e]+)[\s,]+([\d.e]+)[\s,]+([\d.e]+)\s*["']/i.exec(open)
  if (vb) return { width: +vb[3], height: +vb[4] }
  const w = /\bwidth\s*=\s*["']([\d.]+)(px)?["']/i.exec(open)
  const h = /\bheight\s*=\s*["']([\d.]+)(px)?["']/i.exec(open)
  return { width: w ? +w[1] : 0, height: h ? +h[1] : 0 }
}

/**
 * 렌더기. 같은 문서 안 모든 블록이 하나를 같이 쓴다.
 * @param {() => Promise<any>} loadLibrary - mermaid 객체를 돌려주는 함수(DSH에서는 require.async 조각)
 */
export function createRenderer(loadLibrary, { cacheSize = 60 } = {}) {
  let library = null
  let seq = 0
  let tail = Promise.resolve()
  let configured = ''
  const cache = new Map() // 열쇠 → Promise<{svg,width,height,diagramType}>

  const load = () => {
    if (!library) {
      library = Promise.resolve().then(loadLibrary).then(mod => {
        const m = mod?.default?.render ? mod.default : mod?.mermaid?.render ? mod.mermaid : mod
        if (!m || typeof m.render !== 'function') throw new Error('mermaid module has no render()')
        return m
      })
      // 실패하면 다음에 다시 시도할 수 있게 비운다.
      library.catch(() => { library = null })
    }
    return library
  }

  /** 한 번에 하나씩: initialize(테마)와 render가 다른 블록의 렌더와 섞이지 않게. */
  const serial = job => {
    const run = tail.then(job, job)
    tail = run.then(() => {}, () => {})
    return run
  }

  function remember(key, promise) {
    cache.set(key, promise)
    promise.catch(() => {}) // 오류도 기억하지만, 처리 안 된 거절로 남기지 않는다.
    while (cache.size > cacheSize) cache.delete(cache.keys().next().value)
    return promise
  }

  /**
   * @param {string} code - Mermaid 원문
   * @param {object} palette - theme.readPalette 결과
   * @returns {Promise<{svg: string, width: number, height: number, diagramType: string}>}
   */
  function render(code, palette) {
    const text = String(code ?? '')
    if (text.length > MAX_TEXT) {
      const error = new Error('too big')
      error.code = 'TOO_BIG'
      return Promise.reject(error)
    }
    const key = `${paletteKey(palette)}\u0000${text}`
    const hit = cache.get(key)
    if (hit) {
      // 최근에 쓴 것을 뒤로 옮겨 오래 남게 한다.
      cache.delete(key)
      cache.set(key, hit)
      return hit
    }
    const loaded = load().catch(error => {
      // 본체를 못 받은 실패는 기억하지 않는다. 다시 시도하면 다시 받는다.
      cache.delete(key)
      const wrapped = new Error(String(error?.message ?? error))
      wrapped.code = 'LOAD'
      throw wrapped
    })
    return remember(key, loaded.then(mermaid => serial(async () => {
      const themeKey = paletteKey(palette)
      if (configured !== themeKey) {
        mermaid.initialize(mermaidConfig(palette))
        configured = themeKey
      }
      // 렌더마다 새 id: mermaid는 같은 id의 요소를 문서에서 지운 뒤 그린다.
      const id = `dsh-mermaid-${Date.now().toString(36)}-${++seq}`
      try {
        await mermaid.parse(text)
        const result = await mermaid.render(id, text)
        const size = svgSize(result.svg)
        return { svg: result.svg, diagramType: result.diagramType ?? '', ...size }
      } finally {
        // 실패한 렌더가 body에 남긴 임시 요소를 치운다.
        const strays = typeof document === 'undefined' ? [] : document.querySelectorAll(`#d${id}, #${id}, #i${id}`)
        for (const stray of strays) {
          if (!stray.closest('[data-dsh-mermaid]')) stray.remove()
        }
      }
    })))
  }

  return { render, load, get loaded() { return library !== null } }
}
