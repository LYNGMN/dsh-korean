// 채팅 안 Mermaid 카드와 전체 화면 보기.
import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './icons.jsx'
import { en, ko, translator } from './labels.js'
import { describeError, detectKind, fileStem } from './source.js'
import { MAX_TEXT } from './theme.js'
import { copyPng, copyText, pngBlob, saveBlob, standaloneSvg } from './export.js'
import { fitView, inlineWidth, keepVisible, STEP, wheelFactor, zoomAt } from './viewport.js'

const SHADOW_CSS = ':host{display:block}svg{display:block;width:100%!important;height:auto!important;max-width:none!important}'

/** 렌더된 SVG를 Shadow DOM에 넣어 Mermaid의 <style>이 채팅 화면으로 새지 않게 한다. */
function ShadowSvg({ svg, className, style }) {
  const host = useRef(null)
  useLayoutEffect(() => {
    const el = host.current
    if (!el) return
    const root = el.shadowRoot ?? el.attachShadow({ mode: 'open' })
    root.innerHTML = `<style>${SHADOW_CSS}</style>${svg}`
  }, [svg])
  return <div ref={host} className={className} style={style} data-dsh-mermaid="" />
}

/** 처음 화면 가까이 왔을 때 true가 되고, 그 뒤로는 true로 남는다. */
function useSeen(ref) {
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    if (seen) return undefined
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') { setSeen(true); return undefined }
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { setSeen(true); io.disconnect() }
    }, { rootMargin: '600px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [seen, ref])
  return seen
}

function useWidth(ref, key) {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return undefined
    setWidth(el.clientWidth)
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(() => setWidth(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [key])
  return width
}

/** 잠깐 보이는 상태 글자(복사했어요 등). 화면 읽기 프로그램에도 읽힌다. */
function useFlash() {
  const [flash, setFlash] = useState(null)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const show = useCallback((text, tone = 'ok') => {
    clearTimeout(timer.current)
    setFlash({ text, tone, at: Date.now() })
    timer.current = setTimeout(() => setFlash(null), 1800)
  }, [])
  return [flash, show]
}

/** 원문 보기: 줄 번호와 오류 줄 표시. */
function CodeView({ code, errorLine, t }) {
  const lines = useMemo(() => String(code).replace(/\r\n?/g, '\n').split('\n'), [code])
  const width = String(lines.length).length
  return (
    <pre className="dshm-code" style={{ '--dshm-gutter': `${width}ch` }} tabIndex={0}>
      <code>
        {lines.map((line, i) => {
          const bad = errorLine === i + 1
          return (
            <span key={i} className="dshm-line" data-bad={bad ? '' : undefined}>
              <span className="dshm-ln" aria-hidden="true">{i + 1}</span>
              <span className="dshm-lc">{line === '' ? '​' : line}</span>
              {bad ? <span className="dshm-sr">{` (${t('error.line', { line: i + 1 })})`}</span> : null}
              {'\n'}
            </span>
          )
        })}
      </code>
    </pre>
  )
}

/** 저장 메뉴: 버튼 아래(자리가 없으면 위)에, 화면 안에 열린다. */
function SaveMenu({ anchor, items, onClose, label }) {
  const menu = useRef(null)
  const [pos, setPos] = useState(null)
  useLayoutEffect(() => {
    const place = () => {
      const a = anchor.current?.getBoundingClientRect()
      const m = menu.current
      if (!a || !m) return
      const EDGE = 8
      const mw = m.offsetWidth
      const mh = m.offsetHeight
      let left = Math.min(a.right - mw, window.innerWidth - EDGE - mw)
      left = Math.max(EDGE, left)
      let top = a.bottom + 6
      if (top + mh > window.innerHeight - EDGE) top = Math.max(EDGE, a.top - 6 - mh)
      setPos({ left, top })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true) }
  }, [anchor])
  // 숨긴 채(visibility: hidden) 자리를 재는 동안에는 초점을 줄 수 없어서, 자리가 정해진 뒤 첫 항목에 준다.
  const focused = useRef(false)
  useEffect(() => {
    if (!pos || focused.current) return
    focused.current = true
    menu.current?.querySelector('[role=menuitem]')?.focus()
  }, [pos])
  useEffect(() => {
    const onDown = e => {
      if (menu.current?.contains(e.target) || anchor.current?.contains(e.target)) return
      onClose(false)
    }
    document.addEventListener('pointerdown', onDown, true)
    return () => document.removeEventListener('pointerdown', onDown, true)
  }, [anchor, onClose])
  const onKeyDown = e => {
    const all = [...menu.current.querySelectorAll('[role=menuitem]')]
    const i = all.indexOf(document.activeElement)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const next = e.key === 'ArrowDown' ? (i + 1) % all.length : (i - 1 + all.length) % all.length
      all[next]?.focus()
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      all[e.key === 'Home' ? 0 : all.length - 1]?.focus()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      onClose(true)
    } else if (e.key === 'Tab') {
      onClose(false)
    }
  }
  return createPortal(
    <div ref={menu} className="dshm-menu" role="menu" aria-label={label} onKeyDown={onKeyDown}
      style={pos ? { left: pos.left, top: pos.top } : { visibility: 'hidden', left: 0, top: 0 }}>
      {items.map(item => (
        <button key={item.id} type="button" role="menuitem" className="dshm-menuitem" tabIndex={-1}
          onClick={() => { onClose(true); item.run() }}>
          <Icon name={item.icon} />
          <span>{item.label}</span>
        </button>
      ))}
    </div>,
    document.body,
  )
}

function IconButton({ icon, label, onClick, pressed, expanded, buttonRef, tone, haspopup }) {
  return (
    <button ref={buttonRef} type="button" className="dshm-btn" data-action={icon} data-tone={tone} aria-label={label} title={label}
      aria-pressed={pressed} aria-expanded={expanded} aria-haspopup={haspopup} onClick={onClick}>
      <Icon name={icon} />
    </button>
  )
}

/** 전체 화면 보기: 드래그·휠·키보드·두 손가락으로 확대·이동. */
function Viewer({ result, title, heading, t, onClose, saveItems, background }) {
  const stage = useRef(null)
  const dialog = useRef(null)
  const [frame, setFrame] = useState({ width: 0, height: 0 })
  const [view, setView] = useState(null)
  const pointers = useRef(new Map())
  const gesture = useRef(null)
  const content = useMemo(() => ({ width: result.width || 400, height: result.height || 300 }), [result])
  const helpId = useId()

  useLayoutEffect(() => {
    const el = stage.current
    const measure = () => setFrame({ width: el.clientWidth, height: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // 처음과 창 크기가 바뀌면 맞춤. 사용자가 이미 움직였으면 위치만 화면 안으로 묶는다.
  const touched = useRef(false)
  useEffect(() => {
    if (!frame.width) return
    setView(v => (!v || !touched.current ? fitView(content, frame) : keepVisible(v, content, frame)))
  }, [frame, content])

  useEffect(() => {
    const opener = document.activeElement
    // 열려 있는 동안 뒤 화면(body의 다른 자식)을 inert로 막는다. 초점이 body에서 출발하거나
    // 화면 읽기 프로그램의 가상 커서가 움직여도 뒤 채팅 단추에 닿지 않게. 원래 inert였던 것은 건드리지 않는다.
    const blocked = []
    for (const el of document.body.children) {
      if (el === dialog.current || el.inert || /^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(el.tagName)) continue
      el.inert = true
      blocked.push(el)
    }
    stage.current?.focus({ preventScroll: true })
    const prevOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      for (const el of blocked) el.inert = false
      document.documentElement.style.overflow = prevOverflow
      if (opener && opener.isConnected) opener.focus?.({ preventScroll: true })
    }
  }, [])

  const apply = useCallback(fn => {
    touched.current = true
    setView(v => (v ? keepVisible(fn(v), content, frame) : v))
  }, [content, frame])
  const zoomBy = useCallback((factor, px = frame.width / 2, py = frame.height / 2) => apply(v => zoomAt(v, v.scale * factor, px, py)), [apply, frame])
  const fit = useCallback(() => { touched.current = false; setView(fitView(content, frame)) }, [content, frame])
  const actual = useCallback(() => apply(v => zoomAt(v, 1, frame.width / 2, frame.height / 2)), [apply, frame])

  // React의 onWheel은 수동(passive) 리스너라 기본 스크롤을 막지 못해 직접 단다.
  useEffect(() => {
    const el = stage.current
    const onWheel = e => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      if (e.ctrlKey || e.metaKey) {
        zoomBy(wheelFactor(e.deltaY, e.deltaMode), e.clientX - r.left, e.clientY - r.top)
      } else {
        const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? r.height : 1
        apply(v => ({ ...v, x: v.x - e.deltaX * k, y: v.y - e.deltaY * k }))
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomBy, apply])

  const onPointerDown = e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    // 끄는 동안 그림 속 글자가 선택되지 않게 하고, 키보드 조작이 바로 되도록 무대에 초점을 둔다.
    e.preventDefault()
    stage.current.focus({ preventScroll: true })
    stage.current.setPointerCapture?.(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    gesture.current = null
  }
  const onPointerMove = e => {
    const map = pointers.current
    if (!map.has(e.pointerId)) return
    const prev = [...map.values()]
    map.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const now = [...map.values()]
    const r = stage.current.getBoundingClientRect()
    if (now.length === 1) {
      const dx = now[0].x - prev[0].x
      const dy = now[0].y - prev[0].y
      if (dx || dy) apply(v => ({ ...v, x: v.x + dx, y: v.y + dy }))
    } else if (now.length >= 2) {
      const dist = p => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)
      const mid = p => ({ x: (p[0].x + p[1].x) / 2 - r.left, y: (p[0].y + p[1].y) / 2 - r.top })
      const d0 = dist(prev)
      const d1 = dist(now)
      const m0 = mid(prev)
      const m1 = mid(now)
      apply(v => {
        const z = d0 > 0 ? zoomAt(v, v.scale * (d1 / d0), m1.x, m1.y) : v
        return { ...z, x: z.x + (m1.x - m0.x), y: z.y + (m1.y - m0.y) }
      })
    }
  }
  const onPointerUp = e => { pointers.current.delete(e.pointerId) }
  const onDoubleClick = e => {
    const r = stage.current.getBoundingClientRect()
    zoomBy(e.shiftKey ? 1 / 2 : 2, e.clientX - r.left, e.clientY - r.top)
  }

  const onKeyDown = e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); return }
    if (e.key === 'Tab') {
      // 창 안에서만 돌게 한다.
      const items = [...dialog.current.querySelectorAll('button,[tabindex="0"]')].filter(el => !el.disabled)
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      return
    }
    if (e.target !== stage.current) return
    const PAN = e.shiftKey ? 160 : 48
    const keys = {
      '+': () => zoomBy(STEP), '=': () => zoomBy(STEP), '-': () => zoomBy(1 / STEP), '_': () => zoomBy(1 / STEP),
      0: fit, 1: actual,
      ArrowLeft: () => apply(v => ({ ...v, x: v.x + PAN })), ArrowRight: () => apply(v => ({ ...v, x: v.x - PAN })),
      ArrowUp: () => apply(v => ({ ...v, y: v.y + PAN })), ArrowDown: () => apply(v => ({ ...v, y: v.y - PAN })),
    }
    const fn = keys[e.key]
    if (fn) { e.preventDefault(); fn() }
  }

  const [menuOpen, setMenuOpen] = useState(false)
  const saveButton = useRef(null)
  const closeMenu = useCallback(refocus => { setMenuOpen(false); if (refocus) saveButton.current?.focus() }, [])
  const percent = view ? Math.round(view.scale * 100) : 100

  return createPortal(
    <div className="dshm-viewer" ref={dialog} role="dialog" aria-modal="true" aria-label={title} onKeyDown={onKeyDown}>
      <div className="dshm-vbar">
        <span className="dshm-vtitle" title={heading}>{heading}</span>
        <div className="dshm-vtools">
          <IconButton icon="zoomOut" label={t('viewer.zoomOut')} onClick={() => zoomBy(1 / STEP)} />
          <button type="button" className="dshm-zoom" onClick={actual} title={t('viewer.actual')} aria-label={`${t('viewer.actual')}, ${percent}%`}>
            {percent}%
          </button>
          <IconButton icon="zoomIn" label={t('viewer.zoomIn')} onClick={() => zoomBy(STEP)} />
          <IconButton icon="fit" label={t('viewer.fit')} onClick={fit} />
          <span className="dshm-vsep" aria-hidden="true" />
          <IconButton icon="download" label={t('action.saveMenu')} buttonRef={saveButton} haspopup="menu" expanded={menuOpen} onClick={() => setMenuOpen(o => !o)} />
          <IconButton icon="x" label={t('viewer.close')} onClick={onClose} />
        </div>
      </div>
      <div className="dshm-stage" ref={stage} tabIndex={0} role="application" aria-roledescription={title} aria-describedby={helpId}
        style={{ background }}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick}>
        {view ? (
          <div className="dshm-canvas" style={{ width: content.width, height: content.height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}>
            <ShadowSvg svg={result.svg} />
          </div>
        ) : null}
      </div>
      <p className="dshm-vhelp" id={helpId}>{t('viewer.help')}</p>
      {menuOpen ? <SaveMenu anchor={saveButton} items={saveItems} onClose={closeMenu} label={t('action.saveMenu')} /> : null}
    </div>,
    document.body,
  )
}

/** 렌더 상태 훅: 화면에 보이면 그리고, 테마가 바뀌면 다시 그린다. 다시 그리는 동안은 이전 그림을 둔다. */
function useDiagram(renderer, code, palette, active) {
  const [state, setState] = useState({ status: 'idle', result: null, error: null })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!active) return undefined
    let alive = true
    setState(s => ({ status: s.result ? 'refreshing' : 'loading', result: s.result, error: null }))
    renderer.render(code, palette).then(
      result => { if (alive) setState({ status: 'ok', result, error: null }) },
      error => { if (alive) setState({ status: error?.code === 'LOAD' ? 'loadFailed' : 'error', result: null, error }) },
    )
    return () => { alive = false }
  }, [renderer, code, palette, active, attempt])
  const retry = useCallback(() => setAttempt(n => n + 1), [])
  return [state, retry]
}

/** 채팅에 들어가는 Mermaid 카드 하나. */
export function MermaidCard({ code, renderer, paletteStore, t: rawT, fallback }) {
  const t = useMemo(() => translator(rawT, String(document.documentElement.lang || 'ko').startsWith('ko') ? ko : en), [rawT])
  const palette = useSyncExternalStore(paletteStore.subscribe, paletteStore.getSnapshot)
  const root = useRef(null)
  const body = useRef(null)
  const seen = useSeen(root)
  const [mode, setMode] = useState('diagram')
  const [state, retry] = useDiagram(renderer, code, palette, seen)
  const [flash, showFlash] = useFlash()
  const [menuOpen, setMenuOpen] = useState(false)
  const [viewerOpen, setViewerOpen] = useState(false)
  const saveButton = useRef(null)
  const scroller = useRef(null)
  const available = useWidth(body, state.status === 'loadFailed')

  const kind = useMemo(() => detectKind(code), [code])
  const kindLabel = t(`kind.${kind}`)
  const result = state.result
  const failure = state.status === 'error' ? describeError(state.error) : null
  const tooBig = state.error?.code === 'TOO_BIG'
  const stem = useMemo(() => fileStem(code, kind), [code, kind])

  const onCopy = async () => {
    try { await copyText(code); showFlash(t('action.copied')) } catch { showFlash(t('action.copyFailed'), 'bad') }
  }
  const fileSvg = () => standaloneSvg(result.svg, { width: result.width, height: result.height, background: palette.surface })
  const saveItems = result ? [
    { id: 'copy-png', icon: 'image', label: t('action.copyImage'), run: async () => {
      try { await copyPng(pngBlob(fileSvg(), { ...result, background: palette.surface })); showFlash(t('action.imageCopied')) } catch { showFlash(t('action.copyFailed'), 'bad') }
    } },
    { id: 'svg', icon: 'fileCode', label: t('action.saveSvg'), run: () => {
      try { saveBlob(new Blob([fileSvg()], { type: 'image/svg+xml' }), `${stem}.svg`); showFlash(t('action.saved', { name: `${stem}.svg` })) } catch { showFlash(t('action.saveFailed'), 'bad') }
    } },
    { id: 'png', icon: 'fileImage', label: t('action.savePng'), run: async () => {
      try { saveBlob(await pngBlob(fileSvg(), { ...result, background: palette.surface }), `${stem}.png`); showFlash(t('action.saved', { name: `${stem}.png` })) } catch { showFlash(t('action.saveFailed'), 'bad') }
    } },
    { id: 'mmd', icon: 'fileDown', label: t('action.saveSource'), run: () => {
      try { saveBlob(new Blob([code], { type: 'text/plain;charset=utf-8' }), `${stem}.mmd`); showFlash(t('action.saved', { name: `${stem}.mmd` })) } catch { showFlash(t('action.saveFailed'), 'bad') }
    } },
  ] : []
  const closeMenu = useCallback(refocus => { setMenuOpen(false); if (refocus) saveButton.current?.focus() }, [])

  // 좁은 칸에서 가로로 넘치는 그림은 처음에 가운데를 보여 준다(순서도의 시작이 보통 가운데 위에 있다).
  const centered = useRef(null)
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el || !result || centered.current === result.svg) return
    if (el.scrollWidth > el.clientWidth + 1) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
    centered.current = result.svg
  }, [result])

  // Mermaid 본체를 못 불러오면 DSH 원래 코드 블록으로 돌아간다.
  if (state.status === 'loadFailed') {
    return (
      <div className="dshm-fallback" ref={root}>
        <div className="dshm-notice" role="status">
          <Icon name="alert" />
          <span>{t('state.loadFailed')}</span>
          <button type="button" className="dshm-textbtn" onClick={retry}>{t('state.retry')}</button>
        </div>
        {fallback}
      </div>
    )
  }

  const showDiagram = mode === 'diagram'
  const width = result ? inlineWidth(result.width, available) : 0
  const label = kindLabel

  return (
    <div className="md-code-block dshm" ref={root} data-mode={mode} data-status={state.status}>
      <div className="dshm-banner">
        <span className="dshm-kind">
          <Icon name="workflow" />
          <span className="dshm-kind-text" title={label}>{label}</span>
        </span>
        <div className="dshm-actions">
          <div className="dshm-seg" role="group" aria-label={t('view.group')}>
            <button type="button" aria-pressed={showDiagram} onClick={() => setMode('diagram')}>{t('view.diagram')}</button>
            <button type="button" aria-pressed={!showDiagram} onClick={() => setMode('code')}>{t('view.code')}</button>
          </div>
          <IconButton icon={flash && flash.text === t('action.copied') ? 'check' : 'copy'} label={t('action.copy')} onClick={onCopy} />
          {result ? (
            <>
              <IconButton icon="download" label={t('action.saveMenu')} buttonRef={saveButton} haspopup="menu" expanded={menuOpen} onClick={() => setMenuOpen(o => !o)} />
              <IconButton icon="expand" label={t('action.expand')} onClick={() => setViewerOpen(true)} />
            </>
          ) : null}
        </div>
        <span className={`dshm-flash${flash ? ' is-on' : ''}`} data-tone={flash?.tone} role="status" aria-live="polite">{flash?.text ?? ''}</span>
      </div>
      <div className="dshm-body" ref={body}>
        {!showDiagram ? (
          <CodeView code={code} errorLine={failure?.line ?? null} t={t} />
        ) : result ? (
          <div className="dshm-scroll" ref={scroller} tabIndex={width > available + 1 ? 0 : undefined}>
            <div className="dshm-figure" role="button" tabIndex={0}
              aria-label={`${t('a11y.diagram', { kind: kindLabel })} ${t('a11y.openHint')}`}
              onClick={() => setViewerOpen(true)}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setViewerOpen(true) } }}>
              <ShadowSvg svg={result.svg} style={{ width: width || undefined }} />
            </div>
          </div>
        ) : state.status === 'error' ? (
          <div className="dshm-error" role="alert">
            <div className="dshm-error-head">
              <Icon name="alert" />
              <strong>{t('error.title')}</strong>
              {failure?.line ? <span className="dshm-error-line">{t('error.line', { line: failure.line })}</span> : null}
            </div>
            {tooBig ? <p>{t('error.tooBig', { max: MAX_TEXT.toLocaleString() })}</p> : (
              <>
                {failure?.summary ? <p className="dshm-error-msg">{failure.summary}</p> : null}
                <p className="dshm-error-hint">{t('error.hint')}</p>
              </>
            )}
            <CodeView code={code} errorLine={failure?.line ?? null} t={t} />
          </div>
        ) : (
          <div className="dshm-loading" role="status" style={{ minHeight: Math.min(420, Math.max(96, String(code).split('\n').length * 22)) }}>
            <span>{t('state.loading')}</span>
          </div>
        )}
      </div>
      {menuOpen && result ? <SaveMenu anchor={saveButton} items={saveItems} onClose={closeMenu} label={t('action.saveMenu')} /> : null}
      {viewerOpen && result ? (
        <Viewer result={result} title={t('viewer.title', { kind: kindLabel })} heading={kindLabel} t={t} background={palette.surface}
          onClose={() => setViewerOpen(false)} saveItems={saveItems} />
      ) : null}
    </div>
  )
}

/**
 * fence 자리(`conversation.chat.markdown.fence`)에 들어가는 층.
 * 답변이 흐르는 동안은 DSH 원래 코드 블록(children)을 그대로 두고, 끝나면 카드로 바꾼다.
 */
export function createFenceLayer({ renderer, paletteStore }) {
  return function MermaidFenceLayer(props) {
    const { code, streaming, children, t } = props
    if (streaming) return children ?? null
    return <MermaidCard code={code} renderer={renderer} paletteStore={paletteStore} t={t} fallback={children} />
  }
}
