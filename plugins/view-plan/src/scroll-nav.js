// 계획 탭(.dpv-root)에서 맨 위로 / 맨 아래로 이동하는 플로팅 스크롤 버튼.
// scripts/build.mjs의 인라인 규칙을 따르므로 모든 전역 식별자에 DPV_SCROLL_ / dpv 접두사를 쓰고,
// 같은 폴더 외 import 없이 작성한다.

export const DPV_SCROLL_STORAGE_KEY = 'dsh-markdown:options'
export const DPV_SCROLL_OPTIONS_EVENT = 'dsh-markdown:options-changed'
export const DPV_SCROLL_ATTR = 'data-dpv-scroll-nav'
export const DPV_SCROLL_EDGE = 80
export const DPV_SCROLL_MIN_RANGE = 160
export const DPV_SCROLL_DESKTOP_HIDE_MS = 2200
export const DPV_SCROLL_MOBILE_HIDE_MS = 1400
export const DPV_SCROLL_MOBILE_DISTANCE = 24
export const DPV_SCROLL_DELTA = 6

const DPV_SCROLL_OVERFLOW = new Set(['auto', 'scroll', 'overlay'])
const DPV_SCROLL_ICON_UP = '<svg class="dpv-scroll-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>'
const DPV_SCROLL_ICON_DOWN = '<svg class="dpv-scroll-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>'

export function dpvNormalizeScrollMode(value) {
  if (value === 'off' || value === 'auto' || value === 'always') return value
  if (value === false) return 'off'
  return 'auto'
}

export function dpvReadScrollMode(win) {
  try {
    const raw = win?.localStorage?.getItem?.(DPV_SCROLL_STORAGE_KEY)
    if (!raw) return 'auto'
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return dpvNormalizeScrollMode(parsed.scrollNav)
    }
    return 'auto'
  } catch {
    return 'auto'
  }
}

export function dpvFindScrollHost(rootEl, doc, win) {
  if (!rootEl || !doc) return null
  for (let cur = rootEl.parentElement; cur && cur.nodeType === 1; cur = cur.parentElement) {
    if (cur === doc.body || cur === doc.documentElement) {
      const scroller = doc.scrollingElement || doc.documentElement || doc.body
      return scroller ? { scroller, isRoot: true } : null
    }
    const overflowY = win?.getComputedStyle?.(cur)?.overflowY || cur.style?.overflowY || ''
    if (DPV_SCROLL_OVERFLOW.has(overflowY)) return { scroller: cur, isRoot: false }
  }
  const fallback = doc.scrollingElement || doc.documentElement || doc.body
  return fallback ? { scroller: fallback, isRoot: true } : null
}

export function dpvComputeScrollState({
  scrollTop = 0,
  scrollHeight = 0,
  clientHeight = 0,
  lastScrollTop = 0,
  scrollDirection = null,
  mobileAccumulatedDelta = 0,
}) {
  const maxScroll = Math.max(0, scrollHeight - clientHeight)
  const isScrollable = maxScroll > DPV_SCROLL_MIN_RANGE
  const delta = scrollTop - lastScrollTop
  let nextDirection = scrollDirection
  let nextLastScrollTop = lastScrollTop
  let nextMobileAccumulatedDelta = mobileAccumulatedDelta

  if (Math.abs(delta) >= DPV_SCROLL_DELTA) {
    const dir = delta > 0 ? 'down' : 'up'
    if (nextDirection && nextDirection !== dir) nextMobileAccumulatedDelta = 0
    nextDirection = dir
    nextMobileAccumulatedDelta += Math.abs(delta)
    nextLastScrollTop = scrollTop
  }

  return {
    isScrollable,
    maxScroll,
    showUp: isScrollable && scrollTop > DPV_SCROLL_EDGE,
    showDown: isScrollable && scrollTop < maxScroll - DPV_SCROLL_EDGE,
    nextDirection,
    nextLastScrollTop,
    nextMobileAccumulatedDelta,
  }
}

export function dpvComputeFabPlacement({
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

function dpvScrollMetricsOf(scroller, isRoot, doc, win) {
  if (isRoot) {
    const el = doc.scrollingElement || doc.documentElement || doc.body
    return {
      scrollTop: win.scrollY ?? el?.scrollTop ?? 0,
      clientHeight: win.innerHeight || doc.documentElement?.clientHeight || el?.clientHeight || 0,
      scrollHeight: Math.max(el?.scrollHeight || 0, doc.body?.scrollHeight || 0),
    }
  }
  return {
    scrollTop: scroller.scrollTop || 0,
    clientHeight: scroller.clientHeight || 0,
    scrollHeight: scroller.scrollHeight || 0,
  }
}

function dpvScrollTargetTo(scroller, top, behavior, isRoot, win) {
  if (isRoot) {
    if (typeof win.scrollTo === 'function') win.scrollTo({ top, behavior })
    else scroller.scrollTop = top
    return
  }
  if (typeof scroller.scrollTo === 'function') scroller.scrollTo({ top, behavior })
  else scroller.scrollTop = top
}

export function dpvMountScrollNav(rootEl, win = typeof window !== 'undefined' ? window : undefined) {
  const doc = win?.document
  if (!rootEl || !doc?.body) return () => {}
  const host = dpvFindScrollHost(rootEl, doc, win)
  if (!host) return () => {}
  const { scroller, isRoot } = host

  let mode = dpvReadScrollMode(win)
  let activeCleanup = null

  const startFab = () => {
    let rafId = 0
    let hideTimer = 0
    let isInteracting = false
    let scrollDirection = null
    let mobileAccumulatedDelta = 0
    let lastScrollTop = dpvScrollMetricsOf(scroller, isRoot, doc, win).scrollTop

    const fab = doc.createElement('div')
    fab.className = 'dpv-scroll-fab'
    fab.setAttribute(DPV_SCROLL_ATTR, '')
    fab.setAttribute('role', 'group')
    fab.setAttribute('aria-label', '문서 이동')

    const topBtn = doc.createElement('button')
    topBtn.type = 'button'
    topBtn.className = 'dpv-scroll-btn dpv-scroll-btn--up'
    topBtn.setAttribute('data-dir', 'up')
    topBtn.setAttribute('aria-label', '맨 위로 이동')
    topBtn.title = '맨 위로 이동'
    topBtn.innerHTML = DPV_SCROLL_ICON_UP

    const divider = doc.createElement('span')
    divider.className = 'dpv-scroll-divider'
    divider.setAttribute('aria-hidden', 'true')

    const bottomBtn = doc.createElement('button')
    bottomBtn.type = 'button'
    bottomBtn.className = 'dpv-scroll-btn dpv-scroll-btn--down'
    bottomBtn.setAttribute('data-dir', 'down')
    bottomBtn.setAttribute('aria-label', '맨 아래로 이동')
    bottomBtn.title = '맨 아래로 이동'
    bottomBtn.innerHTML = DPV_SCROLL_ICON_DOWN

    fab.appendChild(topBtn)
    fab.appendChild(divider)
    fab.appendChild(bottomBtn)
    doc.body.appendChild(fab)

    const isMobile = () => (
      win.matchMedia?.('(max-width: 768px)')?.matches === true
      || win.matchMedia?.('(pointer: coarse)')?.matches === true
    )

    const isInputFocused = () => {
      const el = doc.activeElement
      return !!(el && typeof el.matches === 'function' && el.matches('input, textarea, select, [contenteditable="true"]'))
    }

    const scrollBehavior = () => (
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
      const delay = isMobile() ? DPV_SCROLL_MOBILE_HIDE_MS : DPV_SCROLL_DESKTOP_HIDE_MS
      hideTimer = win.setTimeout(() => {
        if (mode !== 'always' && !isInteracting) fab.classList.remove('is-visible')
      }, delay)
    }

    const sync = ({ reveal = false } = {}) => {
      rafId = 0
      if (!rootEl.isConnected || !scroller.isConnected) {
        hideFab()
        return
      }
      const mobile = isMobile()
      const metrics = dpvScrollMetricsOf(scroller, isRoot, doc, win)
      const state = dpvComputeScrollState({
        ...metrics,
        lastScrollTop,
        scrollDirection,
        mobileAccumulatedDelta,
      })
      scrollDirection = state.nextDirection
      lastScrollTop = state.nextLastScrollTop
      mobileAccumulatedDelta = state.nextMobileAccumulatedDelta

      if (!state.isScrollable || (mobile && isInputFocused()) || (!state.showUp && !state.showDown)) {
        hideFab()
        return
      }

      const viewportWidth = win.innerWidth || doc.documentElement?.clientWidth || 0
      const viewportHeight = win.innerHeight || doc.documentElement?.clientHeight || 0
      const rect = isRoot ? null : scroller.getBoundingClientRect?.()
      const placement = dpvComputeFabPlacement({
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
        if (mobile && !fab.classList.contains('is-visible') && mobileAccumulatedDelta < DPV_SCROLL_MOBILE_DISTANCE) {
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
      ro.observe(rootEl)
      if (scroller !== rootEl) ro.observe(scroller)
      if (doc.body && doc.body !== scroller && doc.body !== rootEl) ro.observe(doc.body)
    }

    const onTopClick = (e) => {
      e.preventDefault()
      e.stopPropagation()
      dpvScrollTargetTo(scroller, 0, scrollBehavior(), isRoot, win)
      if (mode === 'auto') {
        if (isMobile()) hideFab()
        else scheduleAutoHide()
      }
    }
    const onBottomClick = (e) => {
      e.preventDefault()
      e.stopPropagation()
      const { scrollHeight } = dpvScrollMetricsOf(scroller, isRoot, doc, win)
      dpvScrollTargetTo(scroller, scrollHeight, scrollBehavior(), isRoot, win)
      if (mode === 'auto') {
        if (isMobile()) hideFab()
        else scheduleAutoHide()
      }
    }
    const onPointerEnter = () => {
      if (isMobile()) return
      isInteracting = true
      win.clearTimeout(hideTimer)
    }
    const onPointerLeave = () => {
      if (isMobile()) return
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
      if (isMobile() && isInputFocused()) hideFab()
    }
    const onDocPointerDown = (e) => {
      if (mode === 'auto' && isMobile() && fab.classList.contains('is-visible') && !fab.contains(e.target)) {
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
      refreshMode(nextMode) {
        if (nextMode === 'always') {
          win.clearTimeout(hideTimer)
          sync({ reveal: true })
        } else {
          hideFab()
        }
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

  const syncMode = (nextMode) => {
    mode = nextMode
    if (mode === 'off') {
      activeCleanup?.dispose()
      activeCleanup = null
      return
    }
    if (!activeCleanup) activeCleanup = startFab()
    else activeCleanup.refreshMode(mode)
  }

  syncMode(mode)

  const onStorage = (event) => {
    if (!event || event.key === null || event.key === DPV_SCROLL_STORAGE_KEY) {
      syncMode(dpvReadScrollMode(win))
    }
  }
  const onOptionsEvent = (event) => {
    const next = event?.detail?.scrollNav !== undefined
      ? dpvNormalizeScrollMode(event.detail.scrollNav)
      : dpvReadScrollMode(win)
    syncMode(next)
  }

  win.addEventListener('storage', onStorage)
  win.addEventListener(DPV_SCROLL_OPTIONS_EVENT, onOptionsEvent)

  return () => {
    win.removeEventListener('storage', onStorage)
    win.removeEventListener(DPV_SCROLL_OPTIONS_EVENT, onOptionsEvent)
    activeCleanup?.dispose()
    activeCleanup = null
  }
}
