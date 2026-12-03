/**
 * Document / Plan Markdown Export Toolbar for DSH.
 *
 * Adds "전체 복사" (Copy all) and "다운로드" (Download .md) buttons at the top
 * right of DSH's document / plan markdown preview ([data-document-markdown] /
 * [data-markdown-variant="document"]).
 */
export const NS = 'dsh-doc-export'
export const BAR_ATTR = 'data-dsh-doc-export-bar'
export const GROUP_ATTR = 'data-dsh-doc-export-group'
export const STYLE_ID = 'dsh-doc-export-style'
export const LIVE_ID = 'dsh-doc-export-live'

const EXPLICIT_SCOPE = '[data-document-markdown], [data-markdown-variant="document"], [data-plan-markdown], [data-plan-document], [data-plan-preview]'
const MARKDOWN_ANY = '[data-markdown-variant], .ds-markdown, .markdown-body'
const PANE_SCOPE = '[role="tabpanel"], aside, [data-sidebar], [data-sidebar-right], [data-panel]'
const EXCLUDE_ANCESTOR = '[data-plugin], .dshmdc, .dpv-root, .dpv-panel, #local-footnote-hover-tip, [data-message-id], [data-turn-id], [data-conversation-message], .chat-message'
const NON_DOC_DESCENDANT = 'textarea, [contenteditable="true"], [role="switch"], .cm-editor, .monaco-editor, .xterm'
// Sidebar file previews (.md included) get copy/download icons in their header instead (file-actions.jsx).
const FILE_PREVIEW = '[data-textpreview-body]'
const MD_BLOCK_TAGS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'TABLE', 'PRE', 'BLOCKQUOTE'])
const FEEDBACK_MS = 1800

export const ko = {
  copy: '전체 복사',
  copied: '복사됨',
  copyFailed: '복사 실패',
  copyLabel: '마크다운 문서 전체 복사',
  copyTitle: '문서 전체를 마크다운으로 복사해요',
  copiedStatus: '문서 전체를 마크다운으로 복사했어요.',
  copyFailedStatus: '문서를 복사하지 못했어요.',
  download: '다운로드',
  downloaded: '저장됨',
  downloadFailed: '저장 실패',
  downloadLabel: '마크다운 파일 다운로드',
  downloadTitle: '.md 파일로 저장해요',
  downloadedStatus: '{name} 파일을 저장했어요.',
  downloadFailedStatus: '문서를 저장하지 못했어요.',
}

export const en = {
  copy: 'Copy all',
  copied: 'Copied',
  copyFailed: 'Failed',
  copyLabel: 'Copy full markdown document',
  copyTitle: 'Copy the full document as Markdown',
  copiedStatus: 'Copied full markdown document.',
  copyFailedStatus: 'Could not copy document.',
  download: 'Download',
  downloaded: 'Saved',
  downloadFailed: 'Failed',
  downloadLabel: 'Download markdown file',
  downloadTitle: 'Save as .md file',
  downloadedStatus: 'Saved {name}.',
  downloadFailedStatus: 'Could not save document.',
}

export const zh = en

const fill = (template, params) => String(template).replace(/\{(\w+)\}/g, (m, k) => (params && k in params ? String(params[k]) : m))

function createFallbackT(doc) {
  const isKo = String(doc?.documentElement?.lang || 'ko').startsWith('ko')
  const dict = isKo ? ko : en
  return (key, params) => fill(dict[key] ?? en[key] ?? key, params)
}

function wrapT(rawT, doc) {
  const fallback = createFallbackT(doc)
  return (key, params) => {
    let value
    try { value = typeof rawT === 'function' ? rawT(key, params) : undefined } catch { value = undefined }
    if (typeof value === 'string' && value !== '' && value !== key && !value.endsWith(`.${key}`)) return fill(value, params)
    return fallback(key, params)
  }
}

const ICON_COPY = '<svg class="dshde-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>'
const ICON_DOWNLOAD = '<svg class="dshde-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/></svg>'
const ICON_CHECK = '<svg class="dshde-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>'

const CSS = `
[${BAR_ATTR}]{display:flex;justify-content:flex-end;align-items:center;margin:0 0 12px;padding:0;font-family:var(--dsw-font-family,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Segoe UI",sans-serif);word-break:keep-all}
[${GROUP_ATTR}]{display:inline-flex;align-items:center;gap:4px;padding:3px;border-radius:10px;background:var(--dsw-alias-bg-layer-2,rgba(15,23,42,.035));border:1px solid var(--dsw-alias-border-l2,rgba(15,23,42,.1))}
body[data-ds-dark-theme] [${GROUP_ATTR}],:root[data-theme="dark"] [${GROUP_ATTR}]{background:var(--dsw-alias-bg-layer-2,rgba(255,255,255,.05));border-color:var(--dsw-alias-border-l2,rgba(255,255,255,.12))}
[${BAR_ATTR}] .dshde-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;min-height:28px;padding:0 10px;margin:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary,#5a6270);font:inherit;font-size:12.5px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer;user-select:none;-webkit-user-select:none}
body[data-ds-dark-theme] [${BAR_ATTR}] .dshde-btn,:root[data-theme="dark"] [${BAR_ATTR}] .dshde-btn{color:var(--dsw-alias-label-secondary,#b4b8c0)}
@media (hover:hover){
  [${BAR_ATTR}] .dshde-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.08));color:var(--dsw-alias-label-primary,#1f2329)}
  body[data-ds-dark-theme] [${BAR_ATTR}] .dshde-btn:hover,:root[data-theme="dark"] [${BAR_ATTR}] .dshde-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.1));color:var(--dsw-alias-label-primary,#eef1f4)}
}
[${BAR_ATTR}] .dshde-btn[data-state="done"]{color:var(--dsw-alias-state-business-primary,#3d7be0)}
body[data-ds-dark-theme] [${BAR_ATTR}] .dshde-btn[data-state="done"],:root[data-theme="dark"] [${BAR_ATTR}] .dshde-btn[data-state="done"]{color:var(--dsw-alias-state-business-primary,#7aaaff)}
[${BAR_ATTR}] .dshde-btn[data-state="error"]{color:var(--dsw-alias-state-error-primary,#c9372c)}
[${BAR_ATTR}] .dshde-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0));outline-offset:1px}
[${BAR_ATTR}] .dshde-icon{display:block;flex:none;width:14px;height:14px;pointer-events:none}
#${LIVE_ID}{position:fixed;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
@media (pointer:coarse){
  [${BAR_ATTR}] .dshde-btn{min-height:44px;padding:0 12px}
}
`

const SKIP_SELECTOR = `[${BAR_ATTR}], [data-path-link-reveal], [data-fn-backnum], [data-fn-backref], [data-footnote-backref]`

function shouldSkipElement(el) {
  if (!el || el.nodeType !== 1) return true
  const tag = el.tagName
  if (tag === 'STYLE' || tag === 'SCRIPT' || tag === 'TEMPLATE' || tag === 'NOSCRIPT' || tag === 'BUTTON') return true
  if (typeof el.matches === 'function' && el.matches(SKIP_SELECTOR)) return true
  if (el.getAttribute?.('aria-hidden') === 'true' && tag !== 'SPAN') return true
  return false
}

function escapeInlineCode(text) {
  const value = String(text ?? '')
  const ticks = value.match(/`+/g)
  const max = ticks ? Math.max(...ticks.map((t) => t.length)) : 0
  const fence = '`'.repeat(max + 1)
  const padded = value.startsWith('`') || value.endsWith('`') ? ` ${value} ` : value
  return `${fence}${padded}${fence}`
}

function codeLangOf(pre, code) {
  const cls = `${code?.className ?? ''} ${pre?.className ?? ''}`
  const m = /(?:^|\s)(?:language|lang)-([A-Za-z0-9_+-]+)/.exec(cls)
  if (m) return m[1]
  return code?.getAttribute?.('data-lang') || pre?.getAttribute?.('data-lang') || ''
}

function serializeInline(node) {
  if (!node) return ''
  if (node.nodeType === 3) {
    return String(node.nodeValue ?? '').replace(/\r\n?/g, '\n')
  }
  if (node.nodeType !== 1 || shouldSkipElement(node)) return ''
  const tag = node.tagName
  if (tag === 'BR') return '\n'
  if (tag === 'IMG') {
    const alt = node.getAttribute?.('alt') || ''
    const src = node.getAttribute?.('src') || ''
    return src ? `![${alt}](${src})` : alt
  }
  if (tag === 'CODE') {
    return escapeInlineCode(node.textContent ?? '')
  }
  if (tag === 'INPUT' && node.getAttribute?.('type') === 'checkbox') {
    return ''
  }
  const inner = Array.from(node.childNodes ?? []).map(serializeInline).join('')
  if (tag === 'STRONG' || tag === 'B') return inner.trim() ? `**${inner}**` : inner
  if (tag === 'EM' || tag === 'I') return inner.trim() ? `*${inner}*` : inner
  if (tag === 'DEL' || tag === 'S') return inner.trim() ? `~~${inner}~~` : inner
  if (tag === 'A') {
    const href = node.getAttribute?.('href') || ''
    if (!href || href.startsWith('#')) return inner
    return `[${inner || href}](${href})`
  }
  if (tag === 'SUP') {
    const num = inner.trim()
    if (/^\d{1,3}$/.test(num) && (node.hasAttribute?.('data-fn-hover') || node.querySelector?.('a[href^="#"]'))) {
      return `[^${num}]`
    }
    return inner
  }
  return inner
}

function cleanInline(text) {
  return String(text ?? '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
}

function serializeTable(table) {
  const rows = Array.from(table.querySelectorAll?.('tr') ?? [])
  if (rows.length === 0) return ''
  const matrix = rows.map((tr) =>
    Array.from(tr.children ?? [])
      .filter((cell) => cell.tagName === 'TH' || cell.tagName === 'TD')
      .map((cell) => cleanInline(Array.from(cell.childNodes ?? []).map(serializeInline).join('')).replace(/\|/g, '\\|').replace(/\n+/g, '<br>'))
  ).filter((row) => row.length > 0)
  if (matrix.length === 0) return ''
  const cols = Math.max(...matrix.map((r) => r.length))
  const pad = (row) => Array.from({ length: cols }, (_, i) => row[i] ?? '')
  const head = pad(matrix[0])
  const sep = Array.from({ length: cols }, () => '---')
  const body = matrix.slice(1).map(pad)
  return [
    `| ${head.join(' | ')} |`,
    `| ${sep.join(' | ')} |`,
    ...body.map((row) => `| ${row.join(' | ')} |`),
  ].join('\n')
}

function serializeList(listEl, depth = 0) {
  const ordered = listEl.tagName === 'OL'
  const start = ordered ? Math.max(1, Number(listEl.getAttribute?.('start')) || 1) : 1
  const items = Array.from(listEl.children ?? []).filter((c) => c.tagName === 'LI')
  const indent = '  '.repeat(depth)
  const out = []
  items.forEach((li, index) => {
    const checkbox = li.querySelector?.(':scope > input[type="checkbox"], :scope > p > input[type="checkbox"]')
    const checked = checkbox ? (checkbox.checked || checkbox.hasAttribute?.('checked')) : null
    const marker = ordered ? `${start + index}. ` : (checked === null ? '- ' : (checked ? '- [x] ' : '- [ ] '))
    const inlineParts = []
    const nestedParts = []
    for (const child of Array.from(li.childNodes ?? [])) {
      if (child.nodeType === 1 && (child.tagName === 'UL' || child.tagName === 'OL')) {
        const sub = serializeList(child, depth + 1)
        if (sub) nestedParts.push(sub)
      } else if (child.nodeType === 1 && child.tagName === 'P') {
        const t = cleanInline(Array.from(child.childNodes ?? []).map(serializeInline).join(''))
        if (t) inlineParts.push(t)
      } else if (child.nodeType === 1 && (child.tagName === 'PRE' || child.tagName === 'BLOCKQUOTE' || child.tagName === 'TABLE')) {
        const blk = serializeBlock(child, depth + 1)
        if (blk) nestedParts.push(blk.split('\n').map((l) => `${indent}  ${l}`).join('\n'))
      } else {
        const t = serializeInline(child)
        if (t) inlineParts.push(t)
      }
    }
    const line = cleanInline(inlineParts.join(''))
    out.push(`${indent}${marker}${line}`.trimEnd())
    for (const sub of nestedParts) out.push(sub)
  })
  return out.join('\n')
}

function serializeFootnotes(section) {
  const ol = Array.from(section.children ?? []).find((c) => c.tagName === 'OL')
  if (!ol) return ''
  const items = Array.from(ol.children ?? []).filter((c) => c.tagName === 'LI')
  return items.map((li, i) => {
    const text = cleanInline(Array.from(li.childNodes ?? []).map(serializeInline).join('')).replace(/\s*↩+\s*$/g, '').trim()
    return `[^${i + 1}]: ${text}`
  }).filter(Boolean).join('\n')
}

function serializeBlock(node, depth = 0) {
  if (!node) return ''
  if (node.nodeType === 3) {
    return cleanInline(node.nodeValue)
  }
  if (node.nodeType !== 1 || shouldSkipElement(node)) return ''
  const tag = node.tagName
  if (/^H[1-6]$/.test(tag)) {
    const level = Number(tag[1])
    const text = cleanInline(Array.from(node.childNodes ?? []).map(serializeInline).join(''))
    return text ? `${'#'.repeat(level)} ${text}` : ''
  }
  if (tag === 'P') {
    return cleanInline(Array.from(node.childNodes ?? []).map(serializeInline).join(''))
  }
  if (tag === 'HR') return '---'
  if (tag === 'PRE') {
    const code = node.querySelector?.('code')
    const raw = String((code ? code.textContent : node.textContent) ?? '').replace(/\r\n?/g, '\n').replace(/\n$/, '')
    const lang = codeLangOf(node, code)
    const fences = raw.match(/`{3,}/g)
    const fence = '`'.repeat(fences ? Math.max(...fences.map((f) => f.length)) + 1 : 3)
    return `${fence}${lang}\n${raw}\n${fence}`
  }
  if (tag === 'UL' || tag === 'OL') {
    return serializeList(node, depth)
  }
  if (tag === 'BLOCKQUOTE') {
    const inner = serializeChildren(node, depth)
    if (!inner) return ''
    return inner.split('\n').map((line) => (line ? `> ${line}` : '>')).join('\n')
  }
  if (tag === 'TABLE') {
    return serializeTable(node)
  }
  if (tag === 'SECTION' && node.hasAttribute?.('data-footnotes')) {
    return serializeFootnotes(node)
  }
  return serializeChildren(node, depth)
}

function serializeChildren(container, depth = 0) {
  const parts = []
  for (const child of Array.from(container.childNodes ?? [])) {
    const block = serializeBlock(child, depth)
    if (block) parts.push(block)
  }
  return parts.join('\n\n')
}

/** Convert a rendered DSH markdown container back into clean GFM Markdown. */
export function domToMarkdown(root) {
  if (!root) return ''
  const content = root.querySelector?.('[data-markdown-variant]') || root
  return serializeChildren(content, 0).replace(/\n{3,}/g, '\n\n').trim()
}

function isHiddenElement(el) {
  if (!el || el.nodeType !== 1) return true
  if (el.hidden || el.getAttribute?.('aria-hidden') === 'true') return true
  if (el.style?.display === 'none' || el.style?.visibility === 'hidden') return true
  return false
}

function isVisibleInTree(el) {
  for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
    if (isHiddenElement(cur)) return false
  }
  return true
}

function isMarkdownDocContainer(container, doc) {
  if (!container || container === doc.body || container === doc.documentElement) return false
  if (container.closest?.(EXCLUDE_ANCESTOR)) return false
  if (container.querySelector?.(NON_DOC_DESCENDANT)) return false
  const kids = Array.from(container.children ?? []).filter((c) => !c.hasAttribute?.(BAR_ATTR))
  const blockCount = kids.filter((c) => MD_BLOCK_TAGS.has(c.tagName)).length
  const hasHeading = kids.some((c) => c.tagName === 'H1' || c.tagName === 'H2')
  return hasHeading && blockCount >= 2
}

/** Find all document / plan markdown containers that should receive the export toolbar. */
export function findDocumentContainers(doc) {
  if (!doc || typeof doc.querySelectorAll !== 'function') return []
  const picked = []
  const add = (el) => {
    if (!el || el === doc.body || el === doc.documentElement) return
    if (el.closest?.(EXCLUDE_ANCESTOR)) return
    if (el.closest?.(FILE_PREVIEW)) return
    if (!isVisibleInTree(el)) return
    if (picked.some((p) => p === el || p.contains?.(el) || el.contains?.(p))) return
    picked.push(el)
  }

  // 1. Explicit document / plan markdown containers (e.g. [data-document-markdown]).
  for (const el of Array.from(doc.querySelectorAll(EXPLICIT_SCOPE))) {
    if (el.parentElement?.closest?.(EXPLICIT_SCOPE)) continue
    add(el)
  }

  // 2. Any rendered MarkdownText inside a sidebar/tab panel or detached preview window.
  const hasComposer = !!doc.querySelector?.('textarea, [contenteditable="true"]')
  for (const el of Array.from(doc.querySelectorAll(MARKDOWN_ANY))) {
    if (el.closest?.(EXCLUDE_ANCESTOR)) continue
    const pane = el.closest?.(PANE_SCOPE)
    if (pane) {
      if (pane.querySelector?.(NON_DOC_DESCENDANT)) continue
      add(el)
    } else if (!hasComposer && isMarkdownDocContainer(el, doc)) {
      add(el)
    }
  }

  // 3. Structural fallback for /plan tabs rendered without data-document-markdown or data-markdown-variant.
  const panes = Array.from(doc.querySelectorAll(PANE_SCOPE))
  const roots = panes.length > 0 ? panes : (!hasComposer && doc.body ? [doc.body] : [])
  for (const pane of roots) {
    if (!isVisibleInTree(pane)) continue
    if (pane.closest?.(EXCLUDE_ANCESTOR)) continue
    if (pane.querySelector?.(NON_DOC_DESCENDANT)) continue
    if (picked.some((p) => pane.contains?.(p) || p.contains?.(pane))) continue
    const heading = pane.querySelector?.('h1, h2')
    const host = heading?.parentElement
    if (host && isMarkdownDocContainer(host, doc)) {
      add(host)
    }
  }

  return picked
}

/** Derive a safe .md filename from the first heading or fallback stem. */
export function filenameFromDocument(root, fallback = 'plan') {
  const heading = root?.querySelector?.('h1, h2, h3, h4, h5, h6')
  const raw = String(heading?.textContent ?? '').trim()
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

export async function copyText(text, win = typeof window !== 'undefined' ? window : undefined) {
  const value = String(text ?? '')
  const nav = win?.navigator
  if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
    try {
      await nav.clipboard.writeText(value)
      return true
    } catch {
      // Fallback below when clipboard API is unavailable or blocked.
    }
  }
  const doc = win?.document
  if (!doc || typeof doc.createElement !== 'function' || typeof doc.execCommand !== 'function' || !doc.body) {
    return false
  }
  const area = doc.createElement('textarea')
  area.value = value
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

export function downloadText(text, filename, win = typeof window !== 'undefined' ? window : undefined) {
  return downloadData(String(text ?? ''), filename, 'text/markdown;charset=utf-8', win)
}

/** Save a string or byte array under `filename` through a temporary blob link. */
export function downloadData(data, filename, type, win = typeof window !== 'undefined' ? window : undefined) {
  const doc = win?.document
  const urlApi = win?.URL ?? (typeof URL !== 'undefined' ? URL : undefined)
  const BlobCtor = win?.Blob ?? (typeof Blob !== 'undefined' ? Blob : undefined)
  const schedule = win?.setTimeout ?? (typeof setTimeout !== 'undefined' ? setTimeout : undefined)
  if (!doc || typeof doc.createElement !== 'function' || !doc.body || !urlApi?.createObjectURL || typeof BlobCtor !== 'function') {
    return false
  }
  try {
    const blob = new BlobCtor([data ?? ''], { type: type || 'application/octet-stream' })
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
    return true
  } catch {
    return false
  }
}

export function install(win, i18n = {}) {
  const doc = win?.document
  if (!doc || !doc.head || !doc.body) return () => {}
  const t = wrapT(i18n.t, doc)

  const style = doc.createElement('style')
  style.id = STYLE_ID
  style.textContent = CSS
  doc.head.appendChild(style)

  const live = doc.createElement('div')
  live.id = LIVE_ID
  live.setAttribute('aria-live', 'polite')
  live.setAttribute('role', 'status')
  doc.body.appendChild(live)

  const timers = new Set()
  const schedule = (fn, ms) => {
    const id = win.setTimeout(() => { timers.delete(id); fn() }, ms)
    timers.add(id)
    return id
  }

  function announce(message) {
    live.textContent = ''
    schedule(() => { live.textContent = message }, 20)
  }

  function setButtonVisual(btn, action, state) {
    const icon = state === 'done' ? ICON_CHECK : (action === 'copy' ? ICON_COPY : ICON_DOWNLOAD)
    const textKey = action === 'copy'
      ? (state === 'done' ? 'copied' : state === 'error' ? 'copyFailed' : 'copy')
      : (state === 'done' ? 'downloaded' : state === 'error' ? 'downloadFailed' : 'download')
    if (state === 'idle') btn.removeAttribute('data-state')
    else btn.setAttribute('data-state', state)
    btn.innerHTML = `${icon}<span>${t(textKey)}</span>`
  }

  function createBar(container) {
    const bar = doc.createElement('div')
    bar.setAttribute(BAR_ATTR, '')
    const group = doc.createElement('div')
    group.setAttribute(GROUP_ATTR, '')

    const copyBtn = doc.createElement('button')
    copyBtn.type = 'button'
    copyBtn.className = 'dshde-btn'
    copyBtn.setAttribute('data-action', 'copy')
    copyBtn.setAttribute('aria-label', t('copyLabel'))
    copyBtn.title = t('copyTitle')
    setButtonVisual(copyBtn, 'copy', 'idle')

    const downloadBtn = doc.createElement('button')
    downloadBtn.type = 'button'
    downloadBtn.className = 'dshde-btn'
    downloadBtn.setAttribute('data-action', 'download')
    downloadBtn.setAttribute('aria-label', t('downloadLabel'))
    downloadBtn.title = t('downloadTitle')
    setButtonVisual(downloadBtn, 'download', 'idle')

    let copyReset = 0
    let saveReset = 0

    copyBtn.addEventListener('click', async (e) => {
      e.preventDefault()
      e.stopPropagation()
      const md = domToMarkdown(container)
      const ok = md !== '' && await copyText(md, win)
      setButtonVisual(copyBtn, 'copy', ok ? 'done' : 'error')
      announce(t(ok ? 'copiedStatus' : 'copyFailedStatus'))
      if (copyReset) win.clearTimeout(copyReset)
      copyReset = schedule(() => setButtonVisual(copyBtn, 'copy', 'idle'), FEEDBACK_MS)
    })

    downloadBtn.addEventListener('click', (e) => {
      e.preventDefault()
      e.stopPropagation()
      const md = domToMarkdown(container)
      const filename = filenameFromDocument(container)
      const ok = md !== '' && downloadText(md, filename, win)
      setButtonVisual(downloadBtn, 'download', ok ? 'done' : 'error')
      announce(t(ok ? 'downloadedStatus' : 'downloadFailedStatus', { name: filename }))
      if (saveReset) win.clearTimeout(saveReset)
      saveReset = schedule(() => setButtonVisual(downloadBtn, 'download', 'idle'), FEEDBACK_MS)
    })

    group.appendChild(copyBtn)
    group.appendChild(downloadBtn)
    bar.appendChild(group)
    return bar
  }

  function isOwnNode(node) {
    if (!node) return false
    if (node === live || live.contains?.(node)) return true
    if (node.nodeType === 1 && (node.hasAttribute?.(BAR_ATTR) || node.closest?.(`[${BAR_ATTR}]`))) return true
    return false
  }

  function decorate() {
    const targets = findDocumentContainers(doc)
    const targetSet = new Set(targets)
    for (const el of targets) {
      const existing = Array.from(el.children ?? []).find((c) => c.hasAttribute?.(BAR_ATTR))
      if (!existing) {
        const bar = createBar(el)
        if (typeof el.prepend === 'function') el.prepend(bar)
        else el.insertBefore(bar, el.firstChild)
      }
    }
    for (const bar of Array.from(doc.querySelectorAll(`[${BAR_ATTR}]`))) {
      if (!targetSet.has(bar.parentElement)) bar.remove()
    }
  }

  function relabel() {
    for (const btn of Array.from(doc.querySelectorAll(`[${BAR_ATTR}] .dshde-btn`))) {
      const action = btn.getAttribute('data-action')
      const state = btn.getAttribute('data-state') || 'idle'
      btn.setAttribute('aria-label', t(action === 'copy' ? 'copyLabel' : 'downloadLabel'))
      btn.title = t(action === 'copy' ? 'copyTitle' : 'downloadTitle')
      setButtonVisual(btn, action, state)
    }
  }

  let frame = 0
  function scheduleDecorate() {
    if (frame) return
    frame = win.requestAnimationFrame(() => {
      frame = 0
      decorate()
    })
  }

  const observer = new win.MutationObserver((records) => {
    if (records.every((r) => isOwnNode(r.target) || (r.type === 'childList' && [...r.addedNodes, ...r.removedNodes].every(isOwnNode)))) return
    scheduleDecorate()
  })
  observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-hidden', 'data-state', 'data-active', 'style'] })
  decorate()

  const unsubscribe = typeof i18n.subscribe === 'function' ? i18n.subscribe(relabel) : null

  return () => {
    observer.disconnect()
    if (frame) win.cancelAnimationFrame(frame)
    for (const id of timers) win.clearTimeout(id)
    timers.clear()
    unsubscribe?.()
    for (const bar of Array.from(doc.querySelectorAll(`[${BAR_ATTR}]`))) bar.remove()
    live.remove()
    style.remove()
  }
}

export const dictionaries = { en, ko, zh }
