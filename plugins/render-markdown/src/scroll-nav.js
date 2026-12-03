/**
 * Floating Scroll Navigation (Top / Bottom) for DSH /plan & Markdown Previews.
 *
 * Adapted from Bluesky Composer's scroll-fab behavior:
 * - Shows a compact floating capsule with ↑ (Top) and ↓ (Bottom) buttons.
 * - Hides unneeded edge buttons (< 80px from top/bottom) and only activates when scrollable (> 160px).
 * - Highlights the active scroll direction when both buttons are visible.
 * - Supports 'auto' (reveal on scroll, auto-hide on idle, pause on hover/focus) and 'always' modes.
 * - Anchors inside each document/plan scrollport's visible viewport rect so it never covers chat or other panes.
 */
export const NS = 'dsh-scroll-nav'
export const FAB_ATTR = 'data-dsh-scroll-nav'
export const STYLE_ID = 'dsh-scroll-nav-style'

export const EDGE_THRESHOLD = 80
export const SCROLLABLE_THRESHOLD = 160
export const DESKTOP_IDLE_HIDE_MS = 2200
export const MOBILE_IDLE_HIDE_MS = 1400
export const MOBILE_REVEAL_DISTANCE = 24
export const DIRECTION_DELTA_PX = 6

const EXPLICIT_SCOPE = '[data-plan-preview], [data-document-markdown], [data-markdown-variant="document"], [data-plan-markdown], [data-plan-document]'
const MARKDOWN_ANY = '[data-markdown-variant], .ds-markdown, .markdown-body'
const PANE_SCOPE = '[role="tabpanel"], aside, [data-sidebar], [data-sidebar-right], [data-panel]'
const EXCLUDE_ANCESTOR = '[data-plugin], .dshmdc, .dpv-root, .dpv-panel, #local-footnote-hover-tip, [data-footnotes], [data-message-id], [data-turn-id], [data-conversation-message], .chat-message'
const NON_DOC_DESCENDANT = 'textarea, [contenteditable="true"], [role="switch"], .cm-editor, .monaco-editor, .xterm'
const MD_BLOCK_TAGS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'TABLE', 'PRE', 'BLOCKQUOTE'])
const FILE_TEXT_SCOPE = '[data-textpreview-plain]'
const CODE_CONTENT = '[data-code-block-content]'
const CODE_PREVIEW = '[data-code-preview]'
const READING_VIEW = '[data-dshrd-view]'

export const ko = {
  navLabel: '문서 이동',
  toTop: '맨 위로 이동',
  toBottom: '맨 아래로 이동',
}

export const en = {
  navLabel: 'Document navigation',
  toTop: 'Scroll to top',
  toBottom: 'Scroll to bottom',
}

export const zh = en

function wrapT(rawT, doc) {
  const isKo = String(doc?.documentElement?.lang || 'ko').startsWith('ko')
  const fallback = isKo ? ko : en
  return (key) => {
    let value
    try { value = typeof rawT === 'function' ? rawT(key) : undefined } catch { value = undefined }
    if (typeof value === 'string' && value !== '' && value !== key && !value.endsWith(`.${key}`)) return value
    return fallback[key] ?? en[key] ?? key
  }
}

// Lucide "arrow-up" and "arrow-down" (ISC License).
const ICON_UP = '<svg class="dshsn-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>'
const ICON_DOWN = '<svg class="dshsn-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>'

const CSS = `
[${FAB_ATTR}]{
  --dshsn-bg:rgba(255,255,255,.86);
  --dshsn-border:var(--dsw-alias-border-l1,rgba(15,23,42,.12));
  --dshsn-fg:var(--dsw-alias-label-secondary,#5a6270);
  --dshsn-accent:var(--dsw-alias-state-business-primary,#3d7be0);
  --dshsn-accent-soft:var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.12));
  --dshsn-shadow:0 8px 24px rgba(15,23,42,.11),0 2px 6px rgba(15,23,42,.06),inset 0 1px 0 rgba(255,255,255,.72);
  --dshsn-ring:var(--dsw-focus-ring-color,var(--dshsn-accent));
  position:fixed;
  z-index:2147482000;
  box-sizing:border-box;
  display:flex;
  flex-direction:column;
  align-items:center;
  padding:4px;
  border-radius:9999px;
  background:var(--dshsn-bg);
  border:1px solid var(--dshsn-border);
  box-shadow:var(--dshsn-shadow);
  backdrop-filter:blur(14px) saturate(160%);
  -webkit-backdrop-filter:blur(14px) saturate(160%);
  opacity:0;
  visibility:hidden;
  transform:translateY(10px) scale(.94);
  pointer-events:none;
  user-select:none;
  -webkit-user-select:none;
}
body[data-ds-dark-theme] [${FAB_ATTR}],:root[data-theme="dark"] [${FAB_ATTR}]{
  --dshsn-bg:rgba(28,30,36,.86);
  --dshsn-border:var(--dsw-alias-border-l1,rgba(255,255,255,.14));
  --dshsn-fg:var(--dsw-alias-label-secondary,#b4b8c0);
  --dshsn-accent:var(--dsw-alias-state-business-primary,#7aaaff);
  --dshsn-accent-soft:var(--dsw-alias-state-business-tertiary,rgba(122,170,255,.18));
  --dshsn-shadow:0 10px 28px rgba(0,0,0,.55),0 2px 8px rgba(0,0,0,.38),inset 0 1px 0 rgba(255,255,255,.08);
}
[${FAB_ATTR}][data-layout="horizontal"]{
  flex-direction:row;
  padding:3px;
}
[${FAB_ATTR}].is-visible{
  opacity:1;
  visibility:visible;
  transform:translateY(0) scale(1);
  pointer-events:auto;
}
[${FAB_ATTR}] .dshsn-btn{
  position:relative;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  box-sizing:border-box;
  width:44px;
  height:44px;
  margin:0;
  padding:0;
  border:0;
  border-radius:9999px;
  background:transparent;
  color:var(--dshsn-fg);
  cursor:pointer;
  -webkit-tap-highlight-color:transparent;
}
[${FAB_ATTR}] .dshsn-btn[hidden],[${FAB_ATTR}] .dshsn-divider[hidden]{
  display:none;
}
[${FAB_ATTR}] .dshsn-btn.is-active-dir{
  background:var(--dshsn-accent-soft);
  color:var(--dshsn-accent);
}
[${FAB_ATTR}] .dshsn-icon{
  display:block;
  flex:none;
  width:18px;
  height:18px;
  pointer-events:none;
}
@media (hover:hover){
  [${FAB_ATTR}] .dshsn-btn:hover{
    background:var(--dshsn-accent-soft);
    color:var(--dshsn-accent);
  }
  [${FAB_ATTR}] .dshsn-btn--up:hover .dshsn-icon{
    transform:translateY(-2px);
  }
  [${FAB_ATTR}] .dshsn-btn--down:hover .dshsn-icon{
    transform:translateY(2px);
  }
}
[${FAB_ATTR}] .dshsn-btn:active{
  transform:scale(.92);
  background:var(--dshsn-accent-soft);
  color:var(--dshsn-accent);
}
[${FAB_ATTR}] .dshsn-btn:focus{
  outline:none;
}
[${FAB_ATTR}] .dshsn-btn:focus-visible{
  outline:2px solid var(--dshsn-ring);
  outline-offset:-2px;
}
[${FAB_ATTR}] .dshsn-divider{
  flex:none;
  width:22px;
  height:1px;
  margin:2px 0;
  background:var(--dshsn-border);
  opacity:.75;
}
[${FAB_ATTR}][data-layout="horizontal"] .dshsn-divider{
  width:1px;
  height:20px;
  margin:0 2px;
}
@media (prefers-reduced-motion:no-preference){
  [${FAB_ATTR}]{
    transition:opacity .24s ease,transform .24s cubic-bezier(.16,1,.3,1),visibility .24s ease;
  }
  [${FAB_ATTR}] .dshsn-btn{
    transition:background-color .16s ease,color .16s ease,transform .14s ease;
  }
  [${FAB_ATTR}] .dshsn-icon{
    transition:transform .16s cubic-bezier(.16,1,.3,1);
  }
}
@media (prefers-reduced-motion:reduce){
  [${FAB_ATTR}],[${FAB_ATTR}] .dshsn-btn,[${FAB_ATTR}] .dshsn-icon{
    transition:none;
  }
}
`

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
  const kids = Array.from(container.children ?? []).filter((c) => !c.hasAttribute?.('data-dsh-doc-export-bar'))
  const blockCount = kids.filter((c) => MD_BLOCK_TAGS.has(c.tagName)).length
  const hasHeading = kids.some((c) => c.tagName === 'H1' || c.tagName === 'H2')
  return hasHeading && blockCount >= 2
}

/** Find rendered document / plan markdown containers in the document. */
export function findDocumentRoots(doc) {
  if (!doc || typeof doc.querySelectorAll !== 'function') return []
  const picked = []
  const add = (el) => {
    if (!el || el === doc.body || el === doc.documentElement) return
    if (el.closest?.(EXCLUDE_ANCESTOR)) return
    if (!isVisibleInTree(el)) return
    if (picked.some((p) => p === el || p.contains?.(el) || el.contains?.(p))) return
    picked.push(el)
  }

  for (const el of Array.from(doc.querySelectorAll(EXPLICIT_SCOPE))) {
    if (el.parentElement?.closest?.(EXPLICIT_SCOPE)) continue
    add(el)
  }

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

  const panes = Array.from(doc.querySelectorAll(PANE_SCOPE))
  const roots = panes.length > 0 ? panes : (!hasComposer && doc.body ? [doc.body] : [])
  for (const pane of roots) {
    if (!isVisibleInTree(pane)) continue
    if (pane.closest?.(EXCLUDE_ANCESTOR)) continue
    if (pane.querySelector?.(NON_DOC_DESCENDANT)) continue
    if (picked.some((p) => pane.contains?.(p) || p.contains?.(pane))) continue
    const heading = pane.querySelector?.('h1, h2')
    const host = heading?.parentElement
    if (host && isMarkdownDocContainer(host, doc)) add(host)
  }

  // Plain-text (.txt, .log, ...) and code file previews in the right sidebar.
  for (const el of Array.from(doc.querySelectorAll(FILE_TEXT_SCOPE))) add(el)
  for (const el of Array.from(doc.querySelectorAll(CODE_CONTENT))) {
    if (el.closest?.(CODE_PREVIEW)) add(el)
  }
  // Raw / formatted reading view the eye button draws over a file preview.
  for (const el of Array.from(doc.querySelectorAll(READING_VIEW))) add(el)

  return picked
}

const SCROLL_OVERFLOW = new Set(['auto', 'scroll', 'overlay'])

/**
 * Resolve the actual vertical scroll container for a document/plan root element.
 * Never ascends into containers holding chat composers or settings switches.
 */
export function findScrollContainer(docEl, doc, win) {
  if (!docEl || !doc) return null
  const hasComposer = !!doc.querySelector?.(NON_DOC_DESCENDANT)
  for (let cur = docEl; cur && cur.nodeType === 1; cur = cur.parentElement) {
    if (cur.closest?.(EXCLUDE_ANCESTOR) && cur !== docEl) return null
    if (cur === doc.body || cur === doc.documentElement) {
      if (hasComposer) return null
      return doc.scrollingElement || doc.documentElement || doc.body
    }
    if (cur.querySelector?.(NON_DOC_DESCENDANT)) return null
    if (typeof cur.matches === 'function' && cur.matches('[data-plan-preview], [data-textpreview-body]')) {
      return cur
    }
    const overflowY = win?.getComputedStyle?.(cur)?.overflowY || cur.style?.overflowY || ''
    if (SCROLL_OVERFLOW.has(overflowY)) return cur
  }
  return hasComposer ? null : (doc.scrollingElement || doc.documentElement || null)
}

/** Pure scroll state calculation matching Bluesky Composer's scroll-fab rules. */
export function computeScrollNavState({
  scrollTop = 0,
  scrollHeight = 0,
  clientHeight = 0,
  lastScrollTop = 0,
  scrollDirection = null,
  mobileAccumulatedDelta = 0,
}) {
  const maxScroll = Math.max(0, scrollHeight - clientHeight)
  const isScrollable = maxScroll > SCROLLABLE_THRESHOLD
  const delta = scrollTop - lastScrollTop
  let nextDirection = scrollDirection
  let nextLastScrollTop = lastScrollTop
  let nextMobileAccumulatedDelta = mobileAccumulatedDelta

  if (Math.abs(delta) >= DIRECTION_DELTA_PX) {
    const dir = delta > 0 ? 'down' : 'up'
    if (nextDirection && nextDirection !== dir) {
      nextMobileAccumulatedDelta = 0
    }
    nextDirection = dir
    nextMobileAccumulatedDelta += Math.abs(delta)
    nextLastScrollTop = scrollTop
  }

  const showUp = isScrollable && scrollTop > EDGE_THRESHOLD
  const showDown = isScrollable && scrollTop < maxScroll - EDGE_THRESHOLD

  return {
    isScrollable,
    maxScroll,
    showUp,
    showDown,
    nextDirection,
    nextLastScrollTop,
    nextMobileAccumulatedDelta,
  }
}

/** Compute fixed viewport coordinates inside a root or pane scrollport. */
export function computeFabPlacement({
  isRoot = false,
  rect = null,
  viewportWidth = 0,
  viewportHeight = 0,
  fabWidth = 52,
  mobile = false,
}) {
  if (isRoot) {
    if (mobile) {
      const left = Math.round(Math.max(8, (viewportWidth - fabWidth) / 2))
      return { visible: true, horizontal: true, left, right: null, bottom: 12 }
    }
    return { visible: true, horizontal: false, left: null, right: 24, bottom: 24 }
  }
  if (!rect) return { visible: false, horizontal: false, left: null, right: 16, bottom: 16 }
  const visLeft = Math.max(0, rect.left)
  const visRight = Math.min(viewportWidth, rect.right)
  const visTop = Math.max(0, rect.top)
  const visBottom = Math.min(viewportHeight, rect.bottom)
  const visW = visRight - visLeft
  const visH = visBottom - visTop
  if (visW < 120 || visH < 160) {
    return { visible: false, horizontal: false, left: null, right: 16, bottom: 16 }
  }
  if (mobile) {
    const rawLeft = visLeft + (visW - fabWidth) / 2
    const left = Math.round(Math.min(Math.max(8, rawLeft), Math.max(8, viewportWidth - fabWidth - 8)))
    const bottom = Math.round(Math.max(8, viewportHeight - visBottom + 12))
    return { visible: true, horizontal: true, left, right: null, bottom }
  }
  const inset = visW < 260 ? 10 : 16
  const right = Math.round(Math.max(8, viewportWidth - visRight + inset))
  const bottom = Math.round(Math.max(8, viewportHeight - visBottom + inset))
  return { visible: true, horizontal: false, left: null, right, bottom }
}

function getScrollMetrics(scroller, isRoot, doc, win) {
  if (isRoot) {
    const el = doc.scrollingElement || doc.documentElement || doc.body
    const scrollTop = win.scrollY ?? el?.scrollTop ?? 0
    const clientHeight = win.innerHeight || doc.documentElement?.clientHeight || el?.clientHeight || 0
    const scrollHeight = Math.max(el?.scrollHeight || 0, doc.body?.scrollHeight || 0)
    return { scrollTop, clientHeight, scrollHeight }
  }
  return {
    scrollTop: scroller.scrollTop || 0,
    clientHeight: scroller.clientHeight || 0,
    scrollHeight: scroller.scrollHeight || 0,
  }
}

function scrollTargetTo(scroller, top, behavior, isRoot, win) {
  if (isRoot) {
    if (typeof win.scrollTo === 'function') win.scrollTo({ top, behavior })
    else scroller.scrollTop = top
    return
  }
  if (typeof scroller.scrollTo === 'function') scroller.scrollTo({ top, behavior })
  else scroller.scrollTop = top
}

function createController(scroller, isRoot, doc, win, t, initialMode) {
  let mode = initialMode === 'always' ? 'always' : 'auto'
  let rafId = 0
  let hideTimer = 0
  let isInteracting = false
  let scrollDirection = null
  let mobileAccumulatedDelta = 0
  let lastScrollTop = getScrollMetrics(scroller, isRoot, doc, win).scrollTop

  const fab = doc.createElement('div')
  fab.className = 'dshsn-fab'
  fab.setAttribute(FAB_ATTR, '')
  fab.setAttribute('role', 'group')
  fab.setAttribute('aria-label', t('navLabel'))

  const topBtn = doc.createElement('button')
  topBtn.type = 'button'
  topBtn.className = 'dshsn-btn dshsn-btn--up'
  topBtn.setAttribute('data-dir', 'up')
  topBtn.setAttribute('aria-label', t('toTop'))
  topBtn.title = t('toTop')
  topBtn.innerHTML = ICON_UP

  const divider = doc.createElement('span')
  divider.className = 'dshsn-divider'
  divider.setAttribute('aria-hidden', 'true')

  const bottomBtn = doc.createElement('button')
  bottomBtn.type = 'button'
  bottomBtn.className = 'dshsn-btn dshsn-btn--down'
  bottomBtn.setAttribute('data-dir', 'down')
  bottomBtn.setAttribute('aria-label', t('toBottom'))
  bottomBtn.title = t('toBottom')
  bottomBtn.innerHTML = ICON_DOWN

  fab.appendChild(topBtn)
  fab.appendChild(divider)
  fab.appendChild(bottomBtn)
  doc.body.appendChild(fab)

  const isMobileViewport = () => (
    win.matchMedia?.('(max-width: 768px)')?.matches === true
    || win.matchMedia?.('(pointer: coarse)')?.matches === true
  )

  const isFormInputFocused = () => {
    const el = doc.activeElement
    return !!(el && typeof el.matches === 'function' && el.matches('input, textarea, select, [contenteditable="true"]'))
  }

  const getScrollBehavior = () => (
    win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'auto' : 'smooth'
  )

  const hideFab = () => {
    win.clearTimeout(hideTimer)
    hideTimer = 0
    mobileAccumulatedDelta = 0
    fab.classList.remove('is-visible')
  }

  const scheduleAutoHide = () => {
    win.clearTimeout(hideTimer)
    if (mode === 'always' || isInteracting) return
    const delay = isMobileViewport() ? MOBILE_IDLE_HIDE_MS : DESKTOP_IDLE_HIDE_MS
    hideTimer = win.setTimeout(() => {
      if (mode !== 'always' && !isInteracting) {
        fab.classList.remove('is-visible')
      }
    }, delay)
  }

  const sync = ({ reveal = false } = {}) => {
    rafId = 0
    if (!scroller.isConnected) {
      hideFab()
      return
    }
    const mobile = isMobileViewport()
    const metrics = getScrollMetrics(scroller, isRoot, doc, win)
    const state = computeScrollNavState({
      ...metrics,
      lastScrollTop,
      scrollDirection,
      mobileAccumulatedDelta,
    })
    scrollDirection = state.nextDirection
    lastScrollTop = state.nextLastScrollTop
    mobileAccumulatedDelta = state.nextMobileAccumulatedDelta

    if (!state.isScrollable || (mobile && isFormInputFocused()) || (!state.showUp && !state.showDown)) {
      hideFab()
      return
    }

    const viewportWidth = win.innerWidth || doc.documentElement?.clientWidth || 0
    const viewportHeight = win.innerHeight || doc.documentElement?.clientHeight || 0
    const rect = isRoot ? null : scroller.getBoundingClientRect?.()
    const placement = computeFabPlacement({
      isRoot,
      rect,
      viewportWidth,
      viewportHeight,
      fabWidth: fab.offsetWidth || (mobile ? 86 : 52),
      mobile,
    })

    if (!placement.visible) {
      hideFab()
      return
    }

    fab.setAttribute('data-layout', placement.horizontal ? 'horizontal' : 'vertical')
    fab.style.bottom = `${placement.bottom}px`
    if (placement.left !== null) {
      fab.style.left = `${placement.left}px`
      fab.style.right = 'auto'
    } else {
      fab.style.left = 'auto'
      fab.style.right = `${placement.right}px`
    }

    topBtn.hidden = !state.showUp
    bottomBtn.hidden = !state.showDown
    divider.hidden = !(state.showUp && state.showDown)

    topBtn.classList.toggle('is-active-dir', state.showUp && state.showDown && scrollDirection === 'up')
    bottomBtn.classList.toggle('is-active-dir', state.showUp && state.showDown && scrollDirection === 'down')

    if (mode === 'always') {
      win.clearTimeout(hideTimer)
      fab.classList.add('is-visible')
      return
    }

    if (reveal) {
      if (mobile && !fab.classList.contains('is-visible') && mobileAccumulatedDelta < MOBILE_REVEAL_DISTANCE) {
        return
      }
      fab.classList.add('is-visible')
      scheduleAutoHide()
    }
  }

  const scheduleSync = ({ reveal = false } = {}) => {
    if (rafId) return
    rafId = win.requestAnimationFrame(() => sync({ reveal }))
  }

  const scrollTarget = isRoot ? win : scroller
  const onScroll = () => scheduleSync({ reveal: true })
  const onResize = () => scheduleSync({ reveal: mode === 'always' })

  scrollTarget.addEventListener('scroll', onScroll, { passive: true })
  win.addEventListener('resize', onResize, { passive: true })

  let ro = null
  if (typeof win.ResizeObserver === 'function') {
    ro = new win.ResizeObserver(onResize)
    ro.observe(scroller)
    if (!isRoot && scroller.firstElementChild) ro.observe(scroller.firstElementChild)
    if (doc.body && doc.body !== scroller) ro.observe(doc.body)
  }

  const onTopClick = (e) => {
    e.preventDefault()
    e.stopPropagation()
    scrollTargetTo(scroller, 0, getScrollBehavior(), isRoot, win)
    if (mode === 'auto') {
      if (isMobileViewport()) hideFab()
      else scheduleAutoHide()
    }
  }
  const onBottomClick = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const { scrollHeight } = getScrollMetrics(scroller, isRoot, doc, win)
    scrollTargetTo(scroller, scrollHeight, getScrollBehavior(), isRoot, win)
    if (mode === 'auto') {
      if (isMobileViewport()) hideFab()
      else scheduleAutoHide()
    }
  }
  const onPointerEnter = () => {
    if (isMobileViewport()) return
    isInteracting = true
    win.clearTimeout(hideTimer)
  }
  const onPointerLeave = () => {
    if (isMobileViewport()) return
    isInteracting = false
    if (mode === 'auto' && fab.classList.contains('is-visible')) scheduleAutoHide()
  }
  const onFocusIn = () => {
    isInteracting = true
    win.clearTimeout(hideTimer)
  }
  const onFocusOut = (e) => {
    if (fab.contains(e.relatedTarget)) return
    isInteracting = false
    if (mode === 'auto' && fab.classList.contains('is-visible')) scheduleAutoHide()
  }
  const onDocFocusIn = () => {
    if (isMobileViewport() && isFormInputFocused()) hideFab()
  }
  const onDocPointerDown = (e) => {
    if (mode === 'auto' && isMobileViewport() && fab.classList.contains('is-visible') && !fab.contains(e.target)) {
      hideFab()
    }
  }

  topBtn.addEventListener('click', onTopClick)
  bottomBtn.addEventListener('click', onBottomClick)
  fab.addEventListener('pointerenter', onPointerEnter)
  fab.addEventListener('pointerleave', onPointerLeave)
  fab.addEventListener('focusin', onFocusIn)
  fab.addEventListener('focusout', onFocusOut)
  doc.addEventListener('focusin', onDocFocusIn)
  doc.addEventListener('pointerdown', onDocPointerDown, { passive: true })

  sync({ reveal: mode === 'always' })

  return {
    setMode(nextMode) {
      const normalized = nextMode === 'always' ? 'always' : 'auto'
      if (mode === normalized) return
      mode = normalized
      if (mode === 'always') {
        win.clearTimeout(hideTimer)
        sync({ reveal: true })
      } else {
        hideFab()
      }
    },
    relabel() {
      fab.setAttribute('aria-label', t('navLabel'))
      topBtn.setAttribute('aria-label', t('toTop'))
      topBtn.title = t('toTop')
      bottomBtn.setAttribute('aria-label', t('toBottom'))
      bottomBtn.title = t('toBottom')
    },
    refresh() {
      scheduleSync({ reveal: mode === 'always' })
    },
    dispose() {
      if (rafId) win.cancelAnimationFrame(rafId)
      win.clearTimeout(hideTimer)
      ro?.disconnect()
      scrollTarget.removeEventListener('scroll', onScroll)
      win.removeEventListener('resize', onResize)
      topBtn.removeEventListener('click', onTopClick)
      bottomBtn.removeEventListener('click', onBottomClick)
      fab.removeEventListener('pointerenter', onPointerEnter)
      fab.removeEventListener('pointerleave', onPointerLeave)
      fab.removeEventListener('focusin', onFocusIn)
      fab.removeEventListener('focusout', onFocusOut)
      doc.removeEventListener('focusin', onDocFocusIn)
      doc.removeEventListener('pointerdown', onDocPointerDown)
      fab.remove()
    },
  }
}

export function install(win, i18n = {}, initialMode = 'auto') {
  const doc = win?.document
  if (!doc || !doc.head || !doc.body) {
    return { setMode() {}, dispose() {} }
  }
  const t = wrapT(i18n.t, doc)
  let mode = initialMode === 'always' ? 'always' : 'auto'

  const style = doc.createElement('style')
  style.id = STYLE_ID
  style.textContent = CSS
  doc.head.appendChild(style)

  const controllers = new Map()
  let scanFrame = 0

  const isRootScroller = (el) => el === doc.documentElement || el === doc.body || el === doc.scrollingElement

  const reconcile = () => {
    scanFrame = 0
    const roots = findDocumentRoots(doc)
    const activeScrollers = new Set()
    for (const root of roots) {
      const scroller = findScrollContainer(root, doc, win)
      if (scroller && isVisibleInTree(scroller)) activeScrollers.add(scroller)
    }
    for (const [scroller, ctrl] of controllers) {
      if (!activeScrollers.has(scroller) || !scroller.isConnected) {
        ctrl.dispose()
        controllers.delete(scroller)
      } else {
        ctrl.refresh()
      }
    }
    for (const scroller of activeScrollers) {
      if (!controllers.has(scroller)) {
        controllers.set(scroller, createController(scroller, isRootScroller(scroller), doc, win, t, mode))
      }
    }
  }

  const scheduleReconcile = () => {
    if (scanFrame) return
    scanFrame = win.requestAnimationFrame(reconcile)
  }

  const isOwnNode = (node) => {
    if (!node) return false
    return node.nodeType === 1 && (node.hasAttribute?.(FAB_ATTR) || !!node.closest?.(`[${FAB_ATTR}]`))
  }

  const observer = new win.MutationObserver((records) => {
    if (records.every((r) => isOwnNode(r.target) || (r.type === 'childList' && [...r.addedNodes, ...r.removedNodes].every(isOwnNode)))) return
    scheduleReconcile()
  })
  observer.observe(doc.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['hidden', 'aria-hidden', 'data-state', 'data-active', 'style'],
  })
  reconcile()

  const unsubscribe = typeof i18n.subscribe === 'function'
    ? i18n.subscribe(() => {
      for (const ctrl of controllers.values()) ctrl.relabel()
    })
    : null

  return {
    setMode(nextMode) {
      mode = nextMode === 'always' ? 'always' : 'auto'
      for (const ctrl of controllers.values()) ctrl.setMode(mode)
    },
    dispose() {
      observer.disconnect()
      if (scanFrame) win.cancelAnimationFrame(scanFrame)
      unsubscribe?.()
      for (const ctrl of controllers.values()) ctrl.dispose()
      controllers.clear()
      style.remove()
    },
  }
}

export const dictionaries = { en, ko, zh }
