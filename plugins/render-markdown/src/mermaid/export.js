// 그린 SVG를 파일·클립보드로 내보낸다.

/** 화면용 SVG를 따로 열어도 같은 모양인 SVG 파일 글자로 바꾼다(크기 고정, 바탕색). */
export function standaloneSvg(svg, { width, height, background }) {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  const root = doc.documentElement
  if (!root || root.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) return svg
  root.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  root.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink')
  if (width > 0 && height > 0) {
    root.setAttribute('width', String(Math.ceil(width)))
    root.setAttribute('height', String(Math.ceil(height)))
  }
  root.removeAttribute('style')
  if (background) root.setAttribute('style', `background-color: ${background}`)
  return new XMLSerializer().serializeToString(root)
}

/** SVG → PNG Blob. scale배로 그린다. */
export async function pngBlob(svgText, { width, height, background, scale = 2 }) {
  const w = Math.max(1, Math.ceil(width))
  const h = Math.max(1, Math.ceil(height))
  // 아주 큰 그림은 캔버스 한도(한 변 16384, 총 픽셀 약 24M)를 넘지 않게 배율을 줄인다.
  const factor = Math.min(scale, 16000 / w, 16000 / h, Math.sqrt(24_000_000 / (w * h)))
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`
  const image = new Image()
  image.decoding = 'async'
  await new Promise((resolve, reject) => {
    image.onload = resolve
    image.onerror = () => reject(new Error('image load failed'))
    image.src = url
  })
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w * factor))
  canvas.height = Math.max(1, Math.round(h * factor))
  const g = canvas.getContext('2d')
  if (!g) throw new Error('canvas 2d unavailable')
  if (background) {
    g.fillStyle = background
    g.fillRect(0, 0, canvas.width, canvas.height)
  }
  g.drawImage(image, 0, 0, canvas.width, canvas.height)
  return await new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'))
}

/** 브라우저 내려받기로 파일 하나를 저장한다. */
export function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.rel = 'noopener'
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}

export async function copyText(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text)
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.cssText = 'position:fixed;left:-9999px;top:0'
  document.body.appendChild(area)
  area.select()
  const ok = document.execCommand('copy')
  area.remove()
  if (!ok) throw new Error('copy failed')
}

export async function copyPng(blobPromise) {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') throw new Error('image clipboard unavailable')
  // Promise를 그대로 넘겨야 Safari·Chromium 모두 사용자 동작 안에서 쓰기를 허락한다.
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })])
}
