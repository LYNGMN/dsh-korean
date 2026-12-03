// 제출된 계획 문서(마크다운)의 전체 복사와 .md 파일 저장 순수 헬퍼.
// import는 같은 폴더 모듈만 써야 scripts/build.mjs가 번들에 넣는다.
import { UNTITLED_PLAN } from './plan.js'

const DEFAULT_STEM = 'plan'

// 계획 제목에서 안전한 .md 파일 이름을 만든다.
export function planFilenameOf(title, fallback = DEFAULT_STEM) {
  const raw = String(title ?? '').trim()
  if (raw === '' || raw === UNTITLED_PLAN) return `${fallback}.md`
  const cleaned = raw
    .replace(/[`*_~[\]()]/g, '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 60)
    .replace(/^[-.]+|[-.]+$/g, '')
  return `${cleaned || fallback}.md`
}

// 계획 문서 마크다운 전체를 클립보드에 복사한다.
// navigator.clipboard를 먼저 쓰고, 없으면 임시 textarea + execCommand로 폴백한다.
export async function copyPlanMarkdown(markdown, deps = {}) {
  const text = String(markdown ?? '')
  const nav = deps.navigator ?? (typeof navigator !== 'undefined' ? navigator : undefined)
  if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
    try {
      await nav.clipboard.writeText(text)
      return true
    } catch {
      // 클립보드 권한이 막힌 환경(file:// 등)이면 아래 폴백을 시도한다.
    }
  }
  const doc = deps.document ?? (typeof document !== 'undefined' ? document : undefined)
  if (!doc || typeof doc.createElement !== 'function' || typeof doc.execCommand !== 'function' || !doc.body) {
    return false
  }
  const area = doc.createElement('textarea')
  area.value = text
  area.setAttribute?.('readonly', '')
  if (area.style) {
    area.style.position = 'fixed'
    area.style.top = '-9999px'
    area.style.opacity = '0'
  }
  doc.body.appendChild(area)
  try {
    area.focus?.()
    area.select?.()
    return doc.execCommand('copy') === true
  } catch {
    return false
  } finally {
    area.remove?.()
  }
}

// 계획 문서 마크다운 전체를 UTF-8 .md 파일로 다운로드한다.
export function downloadPlanMarkdown(markdown, title, deps = {}) {
  const filename = planFilenameOf(title)
  const doc = deps.document ?? (typeof document !== 'undefined' ? document : undefined)
  const urlApi = deps.URL ?? (typeof URL !== 'undefined' ? URL : undefined)
  const BlobCtor = deps.Blob ?? (typeof Blob !== 'undefined' ? Blob : undefined)
  const schedule = deps.setTimeout ?? (typeof setTimeout !== 'undefined' ? setTimeout : undefined)
  if (!doc || typeof doc.createElement !== 'function' || !doc.body || !urlApi || typeof urlApi.createObjectURL !== 'function' || typeof BlobCtor !== 'function') {
    return { ok: false, filename }
  }
  try {
    const blob = new BlobCtor([String(markdown ?? '')], { type: 'text/markdown;charset=utf-8' })
    const href = urlApi.createObjectURL(blob)
    const link = doc.createElement('a')
    link.href = href
    link.download = filename
    doc.body.appendChild(link)
    try {
      link.click()
    } finally {
      link.remove?.()
      if (typeof urlApi.revokeObjectURL === 'function') {
        if (typeof schedule === 'function') schedule(() => urlApi.revokeObjectURL(href), 1000)
        else urlApi.revokeObjectURL(href)
      }
    }
    return { ok: true, filename }
  } catch {
    return { ok: false, filename }
  }
}
