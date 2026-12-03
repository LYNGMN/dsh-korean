/**
 * Footnote Preview for DSH — browser feature module.
 *
 * Adds hover preview cards, click/keyboard jumps, and ↩ back-reference jumps
 * on top of DSH's rendered footnotes without moving or wrapping React's nodes.
 */
export const NS = 'footnote-hover'
export const ATTR = 'data-fn-hover'          // a reference number in the text
export const LI_ATTR = 'data-fn-li'          // a footnote item with references
export const BACK_ATTR = 'data-fn-backref'   // a back-reference number in a footnote item (value k)
export const NUM_ATTR = 'data-fn-backnum'    // the `1` this plugin adds after the first ↩
export const MARK_ATTR = 'data-fn-arrived'   // briefly marks where a jump landed
export const STYLE_ID = 'local-footnote-hover-style'
export const TIP_ID = 'local-footnote-hover-tip'
export const BACK_ID = 'local-footnote-hover-back'
const EDGE = 8          // keep cards and buttons this far from the window edges
const GAP = 6           // space between the number and the card
const SHOW_DELAY = 180  // ms the pointer must rest before the card appears
const HIDE_DELAY = 250  // ms; lets the pointer travel from the number into the card
const MARK_TIME = 1600  // ms the landing mark stays
const ARROW = '↩'

export const en = {
  label: 'Footnote {n}',
  goTo: 'Go to footnote',
  backToText: 'Back to text',
  backTo: 'Back to reference {k}',
  backToOnly: 'Back to reference'
}
export const ko = {
  label: '각주 {n}',
  goTo: '각주로 가기',
  backToText: '본문으로',
  backTo: '본문 {k}번째 위치로 돌아가기',
  backToOnly: '본문으로 돌아가기'
}
export const zh = {
  label: '脚注 {n}',
  goTo: '跳到脚注',
  backToText: '返回正文',
  backTo: '返回正文第 {k} 处',
  backToOnly: '返回正文'
}

const fill = (template, params) => template.replace(/\{(\w+)\}/g, (m, name) => (params && name in params ? String(params[name]) : m))
const fallbackT = (key, params) => fill(en[key] ?? key, params)

const ICON_BACK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"/></svg>'
const ICON_DOWN = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>'

const CSS = `
sup[${ATTR}],sup[${BACK_ATTR}]{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;font-weight:600;line-height:1;font-variant-numeric:tabular-nums;border-radius:999px;text-decoration:none;cursor:pointer;user-select:none;-webkit-user-select:none;color:var(--dsw-alias-link,var(--dsw-static-deepseek-600,#3558b5));background:var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.1));border:1px solid color-mix(in srgb,var(--dsw-alias-link,#3558b5) 18%,transparent)}
sup[${ATTR}]{min-width:1.45em;height:1.45em;padding:0 .38em;margin:0 1px 0 2px;vertical-align:super;font-size:.72em}
sup[${BACK_ATTR}]{min-width:1.6em;height:1.6em;padding:0 .48em;margin:0 2px;vertical-align:baseline;font-size:.78em}
sup[${BACK_ATTR}][data-fn-single]{padding:0 .6em}
li[${LI_ATTR}] sup[${BACK_ATTR}]:first-of-type{margin-left:6px}
body[data-ds-dark-theme] sup[${ATTR}],body[data-ds-dark-theme] sup[${BACK_ATTR}]{color:var(--dsw-alias-link,#7aaaff);background:var(--dsw-alias-state-business-tertiary,rgba(122,170,255,.15));border-color:color-mix(in srgb,var(--dsw-alias-link,#7aaaff) 24%,transparent)}
sup[${ATTR}]:hover,sup[${BACK_ATTR}]:hover{background:color-mix(in srgb,var(--dsw-alias-link,#3558b5) 18%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-link,#3558b5) 36%,transparent)}
sup[${ATTR}][aria-expanded=true]{background:var(--dsw-static-deepseek-600,#3558b5);border-color:var(--dsw-static-deepseek-600,#3558b5);color:#fff}
body[data-ds-dark-theme] sup[${ATTR}]:hover,body[data-ds-dark-theme] sup[${BACK_ATTR}]:hover{background:color-mix(in srgb,var(--dsw-alias-link,#7aaaff) 24%,transparent);border-color:color-mix(in srgb,var(--dsw-alias-link,#7aaaff) 42%,transparent)}
body[data-ds-dark-theme] sup[${ATTR}][aria-expanded=true]{background:var(--dsw-alias-link,#7aaaff);border-color:var(--dsw-alias-link,#7aaaff);color:#0f172a}
sup[${ATTR}]:focus-visible,sup[${BACK_ATTR}]:focus-visible,#${BACK_ID}:focus-visible,#${TIP_ID} .fn-hover-go button:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0));outline-offset:2px}
section[data-footnotes]:has(li[${LI_ATTR}]){margin-top:20px;padding-top:14px;border-top:1px solid var(--dsw-alias-border-l1,rgba(15,23,42,.1))}
body[data-ds-dark-theme] section[data-footnotes]:has(li[${LI_ATTR}]){border-top-color:var(--dsw-alias-border-l1,rgba(255,255,255,.12))}
li[${LI_ATTR}]{scroll-margin:72px 0;padding:4px 8px;margin:2px -8px;border-radius:8px}
li[${LI_ATTR}]:focus{outline:none}
li[${LI_ATTR}][data-fn-hot]{cursor:pointer}
sup[${ATTR}]{scroll-margin:72px 0}
[${MARK_ATTR}]{background:var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.1));outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0))!important;outline-offset:2px;border-radius:8px}
sup[${MARK_ATTR}]{outline-offset:2px;border-radius:999px}
@keyframes fn-card-in{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:no-preference){
  sup[${ATTR}],sup[${BACK_ATTR}],li[${LI_ATTR}],#${TIP_ID} .fn-hover-go button,#${BACK_ID}{transition:background-color .14s ease,border-color .14s ease,color .14s ease}
  [${MARK_ATTR}]{transition:outline-color .3s ease,background-color .3s ease}
  #${TIP_ID}[data-kind=card]{animation:fn-card-in .14s cubic-bezier(.16,1,.3,1)}
  #${BACK_ID}{transition:opacity .12s ease,background-color .14s ease,border-color .14s ease}
}
#${TIP_ID},#${BACK_ID}{--fn-bg:var(--dsw-specific-menu,var(--dsw-alias-card-fill,#ffffff));--fn-bg-sub:var(--dsw-alias-bg-layer-2,rgba(15,23,42,.035));--fn-fg:var(--dsw-alias-label-primary,#1f2329);--fn-fg-muted:var(--dsw-alias-label-secondary,#5a6270);--fn-link:var(--dsw-alias-link,var(--dsw-static-deepseek-600,#3558b5));--fn-accent-soft:var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.1));--fn-border:var(--dsw-alias-border-l1,rgba(15,23,42,.12));--fn-hover:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.06));--fn-shadow:var(--dsw-elevation-panel,var(--dsw-shadow-lv3,0 12px 32px rgba(15,23,42,.14),0 2px 6px rgba(15,23,42,.06)));--fn-ring:var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0))}
body[data-ds-dark-theme] #${TIP_ID},body[data-ds-dark-theme] #${BACK_ID}{--fn-bg:var(--dsw-specific-menu,var(--dsw-alias-card-fill,#1f2329));--fn-bg-sub:var(--dsw-alias-bg-layer-2,rgba(255,255,255,.05));--fn-fg:var(--dsw-alias-label-primary,#f1f3f5);--fn-fg-muted:var(--dsw-alias-label-secondary,#a6adb7);--fn-link:var(--dsw-alias-link,#7aaaff);--fn-accent-soft:var(--dsw-alias-state-business-tertiary,rgba(122,170,255,.15));--fn-border:var(--dsw-alias-border-l1,rgba(255,255,255,.14));--fn-hover:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.09));--fn-shadow:var(--dsw-elevation-panel,var(--dsw-shadow-lv3,0 14px 36px rgba(0,0,0,.48),0 2px 8px rgba(0,0,0,.28)))}
#${TIP_ID}{position:fixed;z-index:2147483000;box-sizing:border-box;left:0;top:0;max-width:min(560px,calc(100vw - ${EDGE * 2}px));max-height:min(60vh,calc(100vh - ${EDGE * 2}px));border-radius:var(--dsw-radius-lg,14px);border:1px solid var(--fn-border);background:var(--fn-bg);color:var(--fn-fg);box-shadow:var(--fn-shadow);backdrop-filter:var(--dsw-menu-backdrop-filter,none);font-family:var(--dsw-font-family,system-ui,-apple-system,sans-serif);font-size:13.5px;line-height:1.62;text-align:left;word-break:keep-all;overflow-wrap:anywhere}
#${TIP_ID}[data-kind=card]{display:flex;flex-direction:column;min-width:min(230px,calc(100vw - ${EDGE * 2}px));overflow:hidden;padding:0}
#${TIP_ID}[data-kind=hint]{padding:5px 11px;border-radius:999px;font-size:12px;font-weight:500;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#${TIP_ID}[hidden]{display:none!important}
#${TIP_ID} .fn-hover-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:none;padding:10px 14px 2px}
#${TIP_ID} .fn-hover-label{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;line-height:1.35;letter-spacing:.01em;font-variant-numeric:tabular-nums;color:var(--fn-link);background:var(--fn-accent-soft)}
#${TIP_ID} .fn-hover-body{flex:1 1 auto;min-height:0;overflow:auto;overscroll-behavior:contain;padding:6px 14px 10px;scrollbar-width:thin;scrollbar-color:var(--dsh-scrollbar-thumb,var(--dsw-alias-scrollbar-bg-l2,rgba(127,127,127,.35))) transparent}
#${TIP_ID} .fn-hover-body p{margin:0}
#${TIP_ID} .fn-hover-body p+p{margin-top:8px}
#${TIP_ID} .fn-hover-body ul,#${TIP_ID} .fn-hover-body ol{margin:6px 0;padding-left:18px}
#${TIP_ID} .fn-hover-body li+li{margin-top:3px}
#${TIP_ID} .fn-hover-body blockquote{margin:6px 0;padding:2px 0 2px 10px;border-left:2px solid var(--fn-border);color:var(--fn-fg-muted)}
#${TIP_ID} .fn-hover-body code{padding:1px 5px;border-radius:5px;background:var(--fn-hover);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:.88em}
#${TIP_ID} .fn-hover-body pre{margin:6px 0;padding:8px 10px;border-radius:8px;background:var(--fn-hover);overflow-x:auto}
#${TIP_ID} .fn-hover-body pre code{padding:0;background:transparent}
#${TIP_ID} .fn-hover-body a{color:var(--fn-link);font-weight:500;text-decoration:underline;text-decoration-color:color-mix(in srgb,currentColor 38%,transparent);text-underline-offset:3px}
#${TIP_ID} .fn-hover-body a:hover{text-decoration-color:currentColor}
#${TIP_ID} .fn-hover-body a:focus-visible{outline:2px solid var(--fn-ring);outline-offset:2px;border-radius:3px}
#${TIP_ID} .fn-hover-body svg{display:inline-block;vertical-align:-.25em;flex:none;margin-right:5px}
#${TIP_ID} .fn-hover-go{display:flex;justify-content:flex-end;flex:none;padding:2px 12px 10px}
#${TIP_ID} .fn-hover-go button,#${BACK_ID}{display:inline-flex;align-items:center;justify-content:center;gap:5px;margin:0;font:inherit;font-size:12px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer}
#${TIP_ID} .fn-hover-go button{min-height:28px;padding:0 10px;border:1px solid var(--fn-border);border-radius:999px;background:var(--fn-bg-sub);color:var(--fn-fg-muted)}
#${TIP_ID} .fn-hover-go button:hover{background:var(--fn-hover);color:var(--fn-link);border-color:color-mix(in srgb,var(--fn-link) 35%,transparent)}
#${TIP_ID} .fn-hover-go button svg,#${BACK_ID} svg{display:block;vertical-align:0;flex:none;margin:0;color:var(--fn-link)}
#${BACK_ID}{position:fixed;z-index:2147483000;left:0;top:0;box-sizing:border-box;height:28px;padding:0 11px;border:1px solid var(--fn-border);border-radius:999px;background:color-mix(in srgb,var(--fn-bg) 92%,transparent);color:var(--fn-fg);box-shadow:var(--fn-shadow);backdrop-filter:blur(10px);font-family:var(--dsw-font-family,system-ui,-apple-system,sans-serif)}
#${BACK_ID}:hover{background:var(--fn-bg);border-color:color-mix(in srgb,var(--fn-link) 35%,transparent);color:var(--fn-link)}
#${BACK_ID}[hidden]{display:none!important}
@media (pointer:coarse){#${TIP_ID} .fn-hover-go button,#${BACK_ID}{min-height:44px;height:auto;padding:0 14px}}
`

/** Footnote definition list items of one rendered markdown block. */
function definitionItems(section) {
  const list = Array.from(section.children).find((el) => el.tagName === 'OL')
  return list ? Array.from(list.children).filter((el) => el.tagName === 'LI') : []
}

/** Reference numbers (`<sup>n</sup>`) that belong to this footnote section's block. */
function referenceNumbers(section) {
  const root = section.parentElement
  if (!root) return []
  return Array.from(root.querySelectorAll('sup')).filter((sup) => {
    if (section.contains(sup) || sup.closest('section[data-footnotes]')) return false
    if (sup.children.length > 0 || !/^\d{1,3}$/.test(sup.textContent.trim())) return false
    // Skip numbers that sit inside a nested block with its own footnotes.
    let el = sup.parentElement
    while (el && el !== root) {
      if (Array.from(el.children).some((c) => c.matches('section[data-footnotes]'))) return false
      el = el.parentElement
    }
    return true
  })
}

/** Pair each reference with its definition: reference n → n-th list item. */
export function pairFootnotes(doc) {
  const pairs = []
  for (const section of doc.querySelectorAll('section[data-footnotes]')) {
    const items = definitionItems(section)
    if (items.length === 0) continue
    for (const sup of referenceNumbers(section)) {
      const li = items[Number(sup.textContent.trim()) - 1]
      if (li) pairs.push([sup, li])
    }
  }
  return pairs
}

/** Text nodes of `root` that hold a back-reference mark, in document order. */
function arrowNodes(root, doc) {
  const walker = doc.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */)
  const nodes = []
  while (walker.nextNode()) if (walker.currentNode.nodeValue.includes(ARROW)) nodes.push(walker.currentNode)
  return nodes
}

/** `<sup>k</sup>` right after a `↩` mark (or already marked as a back-reference). */
function isBackNumber(sup) {
  if (sup.hasAttribute(NUM_ATTR) || sup.hasAttribute(BACK_ATTR)) return true
  const prev = sup.previousSibling
  return !!(prev && prev.nodeType === 3 && /↩\s*$/.test(prev.nodeValue))
}

/** The definition's content for the card: no back-reference marks or their numbers. */
export function cardContent(li, doc) {
  const copy = li.cloneNode(true)
  copy.removeAttribute('id')
  for (const el of copy.querySelectorAll('[id]')) el.removeAttribute('id')
  for (const sup of Array.from(copy.querySelectorAll('sup'))) if (isBackNumber(sup)) sup.remove()
  for (const node of arrowNodes(copy, doc)) node.nodeValue = node.nodeValue.replace(/\s*↩/g, '')
  for (const el of copy.querySelectorAll(`[${ATTR}],[${BACK_ATTR}]`)) {
    for (const a of [ATTR, BACK_ATTR, 'tabindex', 'role', 'aria-label']) el.removeAttribute(a)
  }
  const frag = doc.createDocumentFragment()
  while (copy.firstChild) frag.appendChild(copy.firstChild)
  return frag
}

/** Where the card goes: above the anchor, or below when there is no room; inside the window. */
export function placeCard(anchor, card, view) {
  const width = Math.min(card.width, view.width - EDGE * 2)
  const height = Math.min(card.height, view.height - EDGE * 2)
  let left = anchor.left + anchor.width / 2 - width / 2
  left = Math.max(EDGE, Math.min(left, view.width - EDGE - width))
  let top = anchor.top - GAP - height
  let side = 'above'
  if (top < EDGE) {
    top = anchor.bottom + GAP
    side = 'below'
    if (top + height > view.height - EDGE) {
      // Neither side fits: use whichever side has more room and let the card scroll.
      const roomAbove = anchor.top - GAP - EDGE
      const roomBelow = view.height - EDGE - (anchor.bottom + GAP)
      if (roomAbove > roomBelow) { side = 'above'; top = EDGE; return { left, top, side, maxHeight: Math.max(48, roomAbove) } }
      return { left, top, side, maxHeight: Math.max(48, roomBelow) }
    }
  }
  return { left, top, side, maxHeight: null }
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}

/**
 * @param {Window} win
 * @param {{ t?: (key: string, params?: object) => string, subscribe?: (fn: () => void) => () => void }} [i18n]
 */
export function install(win, i18n = {}) {
  const doc = win.document
  if (!doc || !doc.head || !doc.body) return () => {}
  const t = i18n.t || fallbackT
  const owners = new WeakMap()   // reference sup → li
  const uses = new WeakMap()     // li → its reference sups in document order
  const hiddenArrows = new Map() // original Text node → original nodeValue (restored on dispose)
  const reduceMotion = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const style = doc.createElement('style')
  style.id = STYLE_ID
  style.textContent = CSS
  doc.head.appendChild(style)

  const tip = doc.createElement('div')
  tip.id = TIP_ID
  tip.setAttribute('role', 'tooltip')
  tip.hidden = true
  doc.body.appendChild(tip)

  const backButton = doc.createElement('button')
  backButton.id = BACK_ID
  backButton.type = 'button'
  backButton.hidden = true
  doc.body.appendChild(backButton)

  let current = null        // what the card belongs to: a reference sup, or a back-reference anchor (hint)
  let showTimer = 0
  let hideTimer = 0
  let markTimer = 0
  let marked = null
  let lastPointer = 'mouse'
  let openAtDown = null     // the number whose card was already open when the finger went down
  let trip = null           // { from: reference sup, to: li } after a jump to a footnote

  // ---------- decoration ----------
  function labelReference(sup) { sup.setAttribute('aria-label', t('label', { n: sup.textContent.trim() })) }
  function labelBack(sup, k, only) {
    sup.setAttribute('aria-label', only ? t('backToOnly') : t('backTo', { k }))
  }

  /** Back-reference pills of a footnote item without raw `↩` arrows. */
  function decorateItem(li) {
    if (!li.hasAttribute(LI_ATTR)) { li.setAttribute(LI_ATTR, ''); li.tabIndex = -1 }
    // Collect renderer back-numbers (k ≥ 2) BEFORE inserting `ours` or hiding `↩`,
    // otherwise `ours` becomes `<sup>2</sup>`'s previousSibling and hides the `↩` mark.
    const repeats = Array.from(li.querySelectorAll('sup')).filter((s) => !s.hasAttribute(NUM_ATTR) && isBackNumber(s))
    const single = repeats.length === 0
    let ours = li.querySelector(`sup[${NUM_ATTR}]`)
    if (!ours) {
      // The first ↩ must end its own text node; never split or move the renderer's nodes.
      const first = arrowNodes(li, doc)[0]
      if (first && /↩\s*$/.test(first.nodeValue) && first.parentNode) {
        ours = doc.createElement('sup')
        ours.setAttribute(NUM_ATTR, '')
        first.parentNode.insertBefore(ours, first.nextSibling)
      }
    }
    if (ours) {
      if (single) {
        ours.setAttribute('data-fn-single', '')
        if (ours.textContent !== t('backToText')) ours.textContent = t('backToText')
      } else {
        ours.removeAttribute('data-fn-single')
        if (ours.textContent !== '1') ours.textContent = '1'
      }
    }
    const repeatSet = new Set(repeats)
    const numbers = Array.from(li.querySelectorAll('sup')).filter((s) => s === ours || repeatSet.has(s))
    numbers.forEach((sup, i) => {
      const k = i + 1
      if (sup.getAttribute(BACK_ATTR) !== String(k)) {
        sup.setAttribute(BACK_ATTR, String(k))
        sup.setAttribute('role', 'link')
        sup.tabIndex = 0
      }
      labelBack(sup, k, single)
    })
    for (const node of arrowNodes(li, doc)) {
      if (!hiddenArrows.has(node)) hiddenArrows.set(node, node.nodeValue)
      node.nodeValue = node.nodeValue.replace(/\s*↩\s*/g, '')
    }
  }

  function decorate() {
    for (const node of hiddenArrows.keys()) if (!node.isConnected) hiddenArrows.delete(node)
    const byItem = new Map()
    for (const [sup, li] of pairFootnotes(doc)) {
      owners.set(sup, li)
      if (!byItem.has(li)) byItem.set(li, [])
      byItem.get(li).push(sup)
      if (!sup.hasAttribute(ATTR)) {
        sup.setAttribute(ATTR, '')
        sup.tabIndex = 0
        sup.setAttribute('role', 'link')
        labelReference(sup)
      }
    }
    for (const [li, sups] of byItem) { uses.set(li, sups); decorateItem(li) }
  }

  function relabel() {
    for (const sup of doc.querySelectorAll(`sup[${ATTR}]`)) labelReference(sup)
    for (const sup of doc.querySelectorAll(`sup[${BACK_ATTR}]`)) {
      if (sup.hasAttribute('data-fn-single')) sup.textContent = t('backToText')
      const li = itemOf(sup)
      const single = (uses.get(li) || []).length <= 1
      labelBack(sup, Number(sup.getAttribute(BACK_ATTR)), single)
    }
    if (!backButton.hidden) fillBackButton()
    if (current instanceof win.Element && !tip.hidden && tip.dataset.kind === 'card') show(current)
  }

  // ---------- card and hint ----------
  function position(anchorRect) {
    tip.style.maxHeight = ''
    // Measure at the corner: left where it last was, a fixed card shrinks to the room on its right.
    tip.style.left = '0px'
    tip.style.top = '0px'
    const r = tip.getBoundingClientRect()
    const view = { width: doc.documentElement.clientWidth, height: doc.documentElement.clientHeight }
    const spot = placeCard(anchorRect, { width: r.width, height: r.height }, view)
    tip.style.left = `${Math.round(spot.left)}px`
    tip.style.top = `${Math.round(spot.top)}px`
    if (spot.maxHeight !== null) tip.style.maxHeight = `${Math.floor(spot.maxHeight)}px`
    tip.dataset.side = spot.side
  }

  function release() {
    if (current instanceof win.Element) {
      current.setAttribute('aria-expanded', 'false')
      current.removeAttribute('aria-describedby')
    }
  }

  function show(sup) {
    const li = owners.get(sup)
    if (!li || !sup.isConnected) return
    win.clearTimeout(hideTimer)
    win.clearTimeout(showTimer)
    if (current !== sup) release()
    current = sup
    {
      const head = doc.createElement('div')
      head.className = 'fn-hover-head'
      const label = doc.createElement('span')
      label.className = 'fn-hover-label'
      label.textContent = t('label', { n: sup.textContent.trim() })
      head.appendChild(label)

      const body = doc.createElement('div')
      body.className = 'fn-hover-body'
      body.appendChild(cardContent(li, doc))

      const go = doc.createElement('div')
      go.className = 'fn-hover-go'
      const button = doc.createElement('button')
      button.type = 'button'
      button.tabIndex = -1 // keyboard users press Enter on the number itself
      button.dataset.fnGo = ''
      button.innerHTML = `<span>${escapeHtml(t('goTo'))}</span>${ICON_DOWN}`
      go.appendChild(button)
      tip.replaceChildren(head, body, go)
    }
    tip.dataset.kind = 'card'
    tip.hidden = false
    sup.setAttribute('aria-expanded', 'true')
    sup.setAttribute('aria-describedby', TIP_ID)
    position(sup.getBoundingClientRect())
  }

  /** A one-line hint over a back-reference mark: where it goes. */
  function showHint(anchorRect, text, key) {
    win.clearTimeout(hideTimer)
    win.clearTimeout(showTimer)
    release()
    current = key
    tip.replaceChildren(doc.createTextNode(text))
    tip.dataset.kind = 'hint'
    tip.hidden = false
    position(anchorRect)
  }

  function hide() {
    win.clearTimeout(hideTimer)
    win.clearTimeout(showTimer)
    release()
    current = null
    tip.hidden = true
    tip.replaceChildren()
  }

  function hideSoon() {
    win.clearTimeout(showTimer)
    win.clearTimeout(hideTimer)
    hideTimer = win.setTimeout(hide, HIDE_DELAY)
  }

  function showSoon(sup) {
    win.clearTimeout(hideTimer)
    if (current === sup && !tip.hidden) return
    win.clearTimeout(showTimer)
    // A card already open moves straight to the next number; otherwise wait for the pointer to rest.
    if (!tip.hidden && tip.dataset.kind === 'card') return show(sup)
    showTimer = win.setTimeout(() => show(sup), SHOW_DELAY)
  }

  // ---------- jumps ----------
  function mark(el) {
    if (marked) marked.removeAttribute(MARK_ATTR)
    win.clearTimeout(markTimer)
    marked = el
    el.setAttribute(MARK_ATTR, '')
    markTimer = win.setTimeout(() => { el.removeAttribute(MARK_ATTR); if (marked === el) marked = null }, MARK_TIME)
  }

  function land(el) {
    el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' })
    mark(el)
    el.focus({ preventScroll: true })
  }

  function jumpToFootnote(sup) {
    const li = owners.get(sup)
    if (!li) return
    hide()
    trip = { from: sup, to: li }
    land(li)
    showBackButton()
  }

  function jumpBack(target) {
    hide()
    hideBackButton()
    if (target && target.isConnected) land(target)
  }

  /** Which use of a footnote a back-reference points to (k counts from 1). */
  function useOf(li, k) {
    const list = (uses.get(li) || []).filter((s) => s.isConnected)
    return list[k - 1] || list[0] || null
  }

  // ---------- back button ----------
  function fillBackButton() {
    backButton.innerHTML = `${ICON_BACK}<span>${escapeHtml(t('backToText'))}</span>`
    backButton.setAttribute('aria-label', trip ? t('backTo', { k: indexOfUse(trip.from) }) : t('backToText'))
  }

  function indexOfUse(sup) {
    const li = owners.get(sup)
    const list = li ? uses.get(li) || [] : []
    return Math.max(1, list.indexOf(sup) + 1)
  }

  function showBackButton() {
    fillBackButton()
    backButton.hidden = false
    placeBackButton()
  }

  /** Rectangles of the text around a footnote item: the button must not cover any of them. */
  function textRects(li) {
    const rects = []
    for (const el of [li.previousElementSibling, li, li.nextElementSibling]) {
      if (!el) continue
      // Text and small inline pictures only: block boxes span the whole width and would block every spot.
      const walker = doc.createTreeWalker(el, 4 /* SHOW_TEXT */)
      while (walker.nextNode()) {
        if (!walker.currentNode.nodeValue.trim()) continue
        const range = doc.createRange()
        range.selectNodeContents(walker.currentNode)
        for (const r of range.getClientRects()) if (r.width > 0 && r.height > 0) rects.push(r)
      }
      for (const pic of el.querySelectorAll('svg, img')) {
        const r = pic.getBoundingClientRect()
        if (r.width > 0 && r.height > 0) rects.push(r)
      }
    }
    return rects
  }

  function placeBackButton() {
    if (backButton.hidden || !trip) return
    if (!trip.to.isConnected || !(trip.from && trip.from.isConnected)) return hideBackButton()
    const li = trip.to.getBoundingClientRect()
    const view = { width: doc.documentElement.clientWidth, height: doc.documentElement.clientHeight }
    if (li.bottom < 0 || li.top > view.height) { backButton.style.visibility = 'hidden'; return }
    backButton.style.visibility = ''
    backButton.style.left = '0px'
    backButton.style.top = '0px'
    const b = backButton.getBoundingClientRect()
    const rects = textRects(trip.to)
    const clear = (x, y) => x >= EDGE && y >= EDGE && x + b.width <= view.width - EDGE && y + b.height <= view.height - EDGE &&
      rects.every((r) => x + b.width + 4 <= r.left || x - 4 >= r.right || y + b.height + 2 <= r.top || y - 2 >= r.bottom)
    const own = rects.filter((r) => r.top >= li.top - 1 && r.bottom <= li.bottom + 1).sort((a, b) => a.top - b.top || a.left - b.left)
    const firstLine = own[0] || li
    const lastTop = own.length ? own[own.length - 1].top : li.top
    const lastRow = own.filter((r) => Math.abs(r.top - lastTop) < 4)
    const lastLine = lastRow.length ? { top: Math.min(...lastRow.map((r) => r.top)), height: Math.max(...lastRow.map((r) => r.height)), right: Math.max(...lastRow.map((r) => r.right)) } : li
    const right = Math.min(li.right, view.width - EDGE) - b.width - 4
    // Prefer the free end of the item's own lines, then just past its last word, then below or above it.
    const spots = [
      [right, firstLine.top + (firstLine.height - b.height) / 2],
      [right, lastLine.top + (lastLine.height - b.height) / 2],
      [lastLine.right + 12, lastLine.top + (lastLine.height - b.height) / 2],
      [li.left, li.bottom + GAP],
      [li.left, li.top - GAP - b.height]
    ]
    let spot = spots.find(([x, y]) => clear(x, y))
    if (!spot) {
      const [x, y] = spots[3]
      spot = [Math.max(EDGE, Math.min(x, view.width - EDGE - b.width)), Math.max(EDGE, Math.min(y, view.height - EDGE - b.height))]
    }
    backButton.style.left = `${Math.round(spot[0])}px`
    backButton.style.top = `${Math.round(spot[1])}px`
  }

  function hideBackButton() {
    backButton.hidden = true
    trip = null
  }

  // ---------- back-reference hit testing ----------
  /** The back-reference under a point inside a footnote item: { k, rect } or null. */
  function backrefAt(li, x, y) {
    let k = 0
    const pad = 3
    for (const node of arrowNodes(li, doc)) {
      const text = node.nodeValue
      for (let i = text.indexOf(ARROW); i >= 0; i = text.indexOf(ARROW, i + 1)) {
        k++
        const range = doc.createRange()
        range.setStart(node, i)
        range.setEnd(node, i + ARROW.length)
        const r = range.getBoundingClientRect()
        if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) return { k, rect: r }
      }
    }
    return null
  }

  const supOf = (target) => (target instanceof win.Element ? target.closest(`sup[${ATTR}]`) : null)
  const backSupOf = (target) => (target instanceof win.Element ? target.closest(`sup[${BACK_ATTR}]`) : null)
  const itemOf = (target) => (target instanceof win.Element ? target.closest(`li[${LI_ATTR}]`) : null)
  const backLabel = (li, k) => ((uses.get(li) || []).length > 1 ? t('backTo', { k }) : t('backToOnly'))

  // ---------- events ----------
  const listeners = [
    ['pointerdown', (e) => {
      lastPointer = e.pointerType || 'mouse'
      const sup = supOf(e.target)
      openAtDown = sup && current === sup && !tip.hidden ? sup : null
    }],
    ['pointerover', (e) => {
      if (e.pointerType === 'touch') return
      const sup = supOf(e.target)
      if (sup) return showSoon(sup)
      const back = backSupOf(e.target)
      if (back) {
        const li = itemOf(back)
        return showHint(back.getBoundingClientRect(), backLabel(li, Number(back.getAttribute(BACK_ATTR))), back)
      }
      if (tip.contains(e.target)) win.clearTimeout(hideTimer)
    }],
    ['pointerout', (e) => {
      if (e.pointerType === 'touch') return
      const from = supOf(e.target) || backSupOf(e.target) || (tip.contains(e.target) ? tip : null)
      if (!from) return
      const to = e.relatedTarget
      if (to && (tip.contains(to) || (current instanceof win.Element && current.contains(to)))) return
      if (tip.dataset.kind === 'hint') return hide()
      hideSoon()
    }],
    ['pointermove', (e) => {
      if (e.pointerType === 'touch') return
      const li = itemOf(e.target)
      if (!li || backSupOf(e.target)) return
      const hit = backrefAt(li, e.clientX, e.clientY)
      if (hit) {
        li.setAttribute('data-fn-hot', '')
        const key = `${hit.k}@${Math.round(hit.rect.left)},${Math.round(hit.rect.top)}`
        if (current !== key) showHint(hit.rect, backLabel(li, hit.k), key)
      } else {
        li.removeAttribute('data-fn-hot')
        if (typeof current === 'string') hide()
      }
    }],
    ['focusin', (e) => {
      const sup = supOf(e.target)
      if (sup) return show(sup)
      const back = backSupOf(e.target)
      if (back) showHint(back.getBoundingClientRect(), backLabel(itemOf(back), Number(back.getAttribute(BACK_ATTR))), back)
    }],
    ['focusout', (e) => {
      const to = e.relatedTarget
      if (to && (tip.contains(to) || (current instanceof win.Element && current.contains(to)))) return
      if (supOf(e.target) || backSupOf(e.target) || tip.contains(e.target)) hideSoon()
    }],
    ['click', (e) => {
      if (e.target instanceof win.Element && e.target.closest('[data-fn-go]')) {
        e.preventDefault()
        const sup = current instanceof win.Element ? current : null
        if (sup) jumpToFootnote(sup)
        return
      }
      if (backButton.contains(e.target)) { e.preventDefault(); return jumpBack(trip && trip.from) }
      const sup = supOf(e.target)
      if (sup) {
        e.preventDefault()
        // Touch has no hover: the first tap previews, a tap on the open card's number jumps.
        if (lastPointer === 'touch' && openAtDown !== sup) return show(sup)
        return jumpToFootnote(sup)
      }
      const back = backSupOf(e.target)
      if (back) { e.preventDefault(); return jumpBack(useOf(itemOf(back), Number(back.getAttribute(BACK_ATTR)))) }
      const li = itemOf(e.target)
      if (li) {
        const hit = backrefAt(li, e.clientX, e.clientY)
        if (hit) { e.preventDefault(); return jumpBack(useOf(li, hit.k)) }
      }
      if (current && !tip.contains(e.target)) hide()
      if (!backButton.hidden && !(trip && trip.to.contains(e.target))) hideBackButton()
    }],
    ['keydown', (e) => {
      if (e.key === 'Escape') {
        if (current) {
          const back = current instanceof win.Element ? current : null
          hide()
          if (back && (doc.activeElement === back || tip.contains(doc.activeElement))) back.focus()
          return
        }
        if (!backButton.hidden) hideBackButton()
        return
      }
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Backspace') return
      const sup = supOf(e.target)
      if (sup && e.key === 'Enter') { e.preventDefault(); return jumpToFootnote(sup) }
      const back = backSupOf(e.target)
      if (back && e.key === 'Enter') { e.preventDefault(); return jumpBack(useOf(itemOf(back), Number(back.getAttribute(BACK_ATTR)))) }
      // On the footnote item a jump landed on: Enter or Backspace goes back.
      if (trip && e.target === trip.to && (e.key === 'Enter' || e.key === 'Backspace')) { e.preventDefault(); jumpBack(trip.from) }
    }]
  ]
  for (const [type, fn] of listeners) doc.addEventListener(type, fn, true)
  const onMove = (e) => {
    if (e?.target instanceof win.Node && tip.contains(e.target)) return
    if (current) hide()
    placeBackButton()
  }
  win.addEventListener('scroll', onMove, true)
  win.addEventListener('resize', onMove)
  const unsubscribe = typeof i18n.subscribe === 'function' ? i18n.subscribe(relabel) : null

  // Markdown is rendered (and re-rendered while it streams) after load.
  let frame = 0
  const ownNode = (n) => tip.contains(n) || n === tip || backButton.contains(n) || n === backButton
  const ownArrow = (r) => r.type === 'characterData' && hiddenArrows.has(r.target) && !r.target.nodeValue.includes(ARROW)
  const observer = new win.MutationObserver((records) => {
    if (records.every((r) => ownNode(r.target) || ownArrow(r) || (r.type === 'childList' && [...r.addedNodes, ...r.removedNodes].every((n) => n.nodeType === 1 && n.hasAttribute?.(NUM_ATTR))))) return
    if (frame) return
    frame = win.requestAnimationFrame(() => {
      frame = 0
      decorate()
      if (current instanceof win.Element && !current.isConnected) hide()
      placeBackButton()
    })
  })
  observer.observe(doc.body, { childList: true, subtree: true, characterData: true })
  decorate()

  return () => {
    observer.disconnect()
    if (frame) win.cancelAnimationFrame(frame)
    for (const id of [hideTimer, showTimer, markTimer]) win.clearTimeout(id)
    unsubscribe?.()
    for (const [type, fn] of listeners) doc.removeEventListener(type, fn, true)
    win.removeEventListener('scroll', onMove, true)
    win.removeEventListener('resize', onMove)
    for (const el of doc.querySelectorAll(`sup[${NUM_ATTR}]`)) el.remove()
    for (const [node, original] of hiddenArrows) {
      if (node.isConnected && !node.nodeValue.includes(ARROW)) node.nodeValue = original
    }
    hiddenArrows.clear()
    for (const el of doc.querySelectorAll(`sup[${ATTR}],sup[${BACK_ATTR}]`)) {
      for (const a of [ATTR, BACK_ATTR, 'tabindex', 'role', 'aria-label', 'aria-expanded', 'aria-describedby']) el.removeAttribute(a)
    }
    for (const el of doc.querySelectorAll(`li[${LI_ATTR}]`)) {
      for (const a of [LI_ATTR, 'tabindex', 'data-fn-hot']) el.removeAttribute(a)
    }
    for (const el of doc.querySelectorAll(`[${MARK_ATTR}]`)) el.removeAttribute(MARK_ATTR)
    tip.remove()
    backButton.remove()
    style.remove()
  }
}

export const dictionaries = { en, ko, zh }
