// 플러그인 상세 페이지(`plugins.bundle.config`)에 들어가는 기능 켜고 끄기 카드.
import React, { useId, useMemo, useState, useSyncExternalStore } from 'react'
import { SCROLL_KEY, SCROLL_MODES } from './options.js'

export const OPTIONS_NS = 'dsh-markdown-options'

export const ko = {
  summary: '각주 미리 보기, 다이어그램, 경로 바로가기, 마크다운 코드 블록 미리 보기, 문서 스크롤 버튼을 따로 설정해요.',
  heading: '기능 켜고 끄기',
  hint: '바꾸면 다시 켜지 않아도 열려 있는 대화와 미리 보기에 바로 적용돼요.',
  'feature.footnote.title': '각주 미리 보기',
  'feature.footnote.desc': '채팅 답과 마크다운 미리 보기에서 각주 번호에 마우스를 올리면 내용을 미리 보고, 누르면 본문·각주 사이를 오가요.',
  'feature.mermaid.title': '다이어그램',
  'feature.mermaid.desc': '채팅 답의 Mermaid 코드 블록을 DSH 테마 색 그림 카드로 보여 주고, 전체 화면·원문 보기·SVG/PNG 저장을 지원해요.',
  'feature.pathLinks.title': '경로 바로가기',
  'feature.pathLinks.desc': '마크다운 미리 보기에서 코드로 적힌 절대 경로를 누르면 새 탭으로 열고, 옆 ↗로 Finder에서 보여 줘요.',
  'feature.markdownCard.title': '마크다운 코드 블록 미리 보기',
  'feature.markdownCard.desc': '채팅 답의 markdown·md 코드 블록을 서식이 적용된 카드로 보여 주고, 원문 전환·복사·.md 파일 저장을 지원해요.',
  'feature.scrollNav.title': '문서 스크롤 버튼',
  'feature.scrollNav.desc': '계획(/plan) 미리 보기·계획 탭·마크다운 문서·텍스트와 코드 파일을 읽을 때 맨 위로/맨 아래로 이동 버튼을 띄워요.',
  'feature.scrollNav.mode.off': '끄기',
  'feature.scrollNav.mode.auto': '스크롤 시',
  'feature.scrollNav.mode.always': '항상',
  'feature.scrollNav.state.off': '문서 스크롤 버튼을 껐어요.',
  'feature.scrollNav.state.auto': '문서 스크롤 버튼을 스크롤 시 표시로 바꿨어요.',
  'feature.scrollNav.state.always': '문서 스크롤 버튼을 항상 표시로 바꿨어요.',
  'state.on': '{name} 기능을 켰어요.',
  'state.off': '{name} 기능을 껐어요.'
}

export const en = {
  summary: 'Configure footnote preview, diagrams, path links, markdown code block preview, and document scroll buttons.',
  heading: 'Features',
  hint: 'Changes apply immediately to open chats and markdown previews without restarting.',
  'feature.footnote.title': 'Footnote Preview',
  'feature.footnote.desc': 'Previews footnotes on hover in chat answers and the markdown preview, and jumps between the text and each note.',
  'feature.mermaid.title': 'Diagrams',
  'feature.mermaid.desc': 'Draws Mermaid code blocks in chat answers as DSH-themed diagrams with full-screen zoom, source toggle, and SVG/PNG export.',
  'feature.pathLinks.title': 'Path Links',
  'feature.pathLinks.desc': 'Click an absolute path written as inline code in the markdown preview to open the file, or click ↗ to reveal it in Finder.',
  'feature.markdownCard.title': 'Markdown Code Block Preview',
  'feature.markdownCard.desc': 'Renders markdown and md code blocks in chat answers with formatting applied, plus source toggle, copy, and .md download.',
  'feature.scrollNav.title': 'Document Scroll Buttons',
  'feature.scrollNav.desc': 'Shows floating scroll-to-top and scroll-to-bottom buttons when reading /plan views, markdown documents, and text or code files.',
  'feature.scrollNav.mode.off': 'Off',
  'feature.scrollNav.mode.auto': 'On scroll',
  'feature.scrollNav.mode.always': 'Always',
  'feature.scrollNav.state.off': 'Turned off document scroll buttons.',
  'feature.scrollNav.state.auto': 'Set document scroll buttons to show on scroll.',
  'feature.scrollNav.state.always': 'Set document scroll buttons to always show.',
  'state.on': 'Turned on {name}.',
  'state.off': 'Turned off {name}.'
}

export const zh = en

const fill = (template, params) => String(template).replace(/\{(\w+)\}/g, (m, k) => (params && k in params ? String(params[k]) : m))

function createFallbackT() {
  const dict = typeof document !== 'undefined' && String(document.documentElement?.lang || 'ko').startsWith('ko') ? ko : en
  return (key, params) => fill(dict[key] ?? key, params)
}

function wrapT(rawT) {
  const fallback = createFallbackT()
  return (key, params) => {
    let value
    try { value = typeof rawT === 'function' ? rawT(key, params) : undefined } catch { value = undefined }
    if (typeof value !== 'string' || value === '' || value === key || value.endsWith(`.${key}`)) return fallback(key, params)
    return value
  }
}

/**
 * 각 기능의 아이콘을 그려 준다.
 * 한 화면에 여러 아이콘이 함께 놓이므로 gradient id를 겹치지 않게 둔다.
 */
export function FeatureIcon({ feature }) {
  if (feature === 'footnote') {
    return (
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true" focusable="false">
        <g transform="translate(18 18) scale(1.2) translate(-12 -12)" stroke="url(#dsh-md-opt-footnote)" strokeWidth="1.67" strokeLinecap="round" strokeLinejoin="round">
          <path d="m4 19 8-8" />
          <path d="m12 19-8-8" />
          <path d="M20 12h-4c0-1.5.442-2 1.5-2.5S20 8.334 20 7.002c0-.472-.17-.93-.484-1.29a2.105 2.105 0 0 0-2.617-.436c-.42.239-.738.614-.899 1.06" />
        </g>
        <defs>
          <linearGradient id="dsh-md-opt-footnote" x1="6" y1="2" x2="18" y2="22" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3D94EE" />
            <stop offset="1" stopColor="#3F77D8" />
          </linearGradient>
        </defs>
      </svg>
    )
  }
  if (feature === 'mermaid') {
    return (
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true" focusable="false">
        <g transform="translate(18.31 17.69) scale(1.09) translate(-12 -12)" stroke="url(#dsh-md-opt-mermaid)" strokeWidth="1.83" strokeLinecap="round" strokeLinejoin="round">
          <rect width="8" height="8" x="3" y="3" rx="2" />
          <path d="M7 11v4a2 2 0 0 0 2 2h4" />
          <rect width="8" height="8" x="13" y="13" rx="2" />
        </g>
        <defs>
          <linearGradient id="dsh-md-opt-mermaid" x1="6" y1="2" x2="18" y2="22" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3D94EE" />
            <stop offset="1" stopColor="#3F77D8" />
          </linearGradient>
        </defs>
      </svg>
    )
  }
  if (feature === 'markdownCard') {
    return (
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true" focusable="false">
        <g transform="translate(18 18) scale(1.0) translate(-12 -12)" stroke="url(#dsh-md-opt-mdcard)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="14" x="2" y="5" rx="2" />
          <path d="M6 15V9l3 3 3-3v6" />
          <path d="M17 9v6" />
          <path d="m14.5 12.5 2.5 2.5 2.5-2.5" />
        </g>
        <defs>
          <linearGradient id="dsh-md-opt-mdcard" x1="2" y1="5" x2="22" y2="19" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3D94EE" />
            <stop offset="1" stopColor="#3F77D8" />
          </linearGradient>
        </defs>
      </svg>
    )
  }
  if (feature === 'scrollNav') {
    return (
      <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true" focusable="false">
        <g transform="translate(18 18) scale(1.0) translate(-12 -12)" stroke="url(#dsh-md-opt-scrollnav)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m7 15 5 5 5-5" />
          <path d="m7 9 5-5 5 5" />
        </g>
        <defs>
          <linearGradient id="dsh-md-opt-scrollnav" x1="7" y1="4" x2="17" y2="20" gradientUnits="userSpaceOnUse">
            <stop stopColor="#3D94EE" />
            <stop offset="1" stopColor="#3F77D8" />
          </linearGradient>
        </defs>
      </svg>
    )
  }
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true" focusable="false">
      <g transform="translate(18 18) scale(0.88) translate(-12 -12)" stroke="url(#dsh-md-opt-path)" strokeWidth="2.27" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h6" />
        <path d="m21 3-9 9" />
        <path d="M15 3h6v6" />
      </g>
      <defs>
        <linearGradient id="dsh-md-opt-path" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3D94EE" />
          <stop offset="1" stopColor="#3F77D8" />
        </linearGradient>
      </defs>
    </svg>
  )
}

const ITEMS = ['footnote', 'mermaid', 'pathLinks', 'markdownCard']

export function MarkdownOptionsCard(props) {
  const { t: rawT, view, store } = props
  if (view === 'summary') return wrapT(rawT)('summary')
  return <MarkdownOptionsPanel rawT={rawT} store={store} />
}

function MarkdownOptionsPanel({ rawT, store }) {
  const t = useMemo(() => wrapT(rawT), [rawT])
  const options = useSyncExternalStore(store.subscribe, store.get)
  const [status, setStatus] = useState('')
  const headingId = useId()

  const onToggle = (key) => {
    const next = store.toggle(key)
    const name = t(`feature.${key}.title`)
    setStatus(t(next[key] ? 'state.on' : 'state.off', { name }))
  }

  const onSelectScroll = (mode) => {
    const next = store.set(SCROLL_KEY, mode)
    setStatus(t(`feature.scrollNav.state.${next[SCROLL_KEY]}`))
  }

  const onScrollKeyDown = (event, currentIndex) => {
    let nextIndex = -1
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % SCROLL_MODES.length
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + SCROLL_MODES.length) % SCROLL_MODES.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = SCROLL_MODES.length - 1
    if (nextIndex < 0) return
    event.preventDefault()
    const nextMode = SCROLL_MODES[nextIndex]
    onSelectScroll(nextMode)
    const buttons = event.currentTarget.parentElement?.querySelectorAll?.('[data-scroll-mode]')
    buttons?.[nextIndex]?.focus?.()
  }

  const scrollMode = options[SCROLL_KEY] || 'auto'
  const scrollTitleId = `${headingId}-${SCROLL_KEY}-title`
  const scrollDescId = `${headingId}-${SCROLL_KEY}-desc`

  return (
    <section className="dshmd-card" aria-labelledby={headingId}>
      <div className="dshmd-head">
        <h3 id={headingId} className="dshmd-heading">{t('heading')}</h3>
        <p className="dshmd-hint">{t('hint')}</p>
      </div>
      <ul className="dshmd-list">
        {ITEMS.map((key) => {
          const titleId = `${headingId}-${key}-title`
          const descId = `${headingId}-${key}-desc`
          const checked = options[key] !== false
          return (
            <li key={key} className="dshmd-row" data-feature={key}>
              <span className="dshmd-row-icon">
                <FeatureIcon feature={key} />
              </span>
              <div className="dshmd-row-body">
                <span id={titleId} className="dshmd-row-title">{t(`feature.${key}.title`)}</span>
                <span id={descId} className="dshmd-row-desc">{t(`feature.${key}.desc`)}</span>
              </div>
              <button
                type="button"
                role="switch"
                className="dshmd-switch"
                data-feature-switch={key}
                aria-checked={checked}
                aria-labelledby={titleId}
                aria-describedby={descId}
                onClick={() => onToggle(key)}
              >
                <span className="dshmd-track" aria-hidden="true">
                  <span className="dshmd-knob" />
                </span>
              </button>
            </li>
          )
        })}
        <li className="dshmd-row dshmd-row--choice" data-feature={SCROLL_KEY}>
          <span className="dshmd-row-icon">
            <FeatureIcon feature={SCROLL_KEY} />
          </span>
          <div className="dshmd-row-body">
            <span id={scrollTitleId} className="dshmd-row-title">{t('feature.scrollNav.title')}</span>
            <span id={scrollDescId} className="dshmd-row-desc">{t('feature.scrollNav.desc')}</span>
          </div>
          <div
            className="dshmd-seg"
            role="radiogroup"
            aria-labelledby={scrollTitleId}
            aria-describedby={scrollDescId}
          >
            {SCROLL_MODES.map((mode, idx) => {
              const selected = scrollMode === mode
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  className="dshmd-seg-btn"
                  data-scroll-mode={mode}
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => onSelectScroll(mode)}
                  onKeyDown={(e) => onScrollKeyDown(e, idx)}
                >
                  {t(`feature.scrollNav.mode.${mode}`)}
                </button>
              )
            })}
          </div>
        </li>
      </ul>
      <div className="dshmd-sr" role="status" aria-live="polite">{status}</div>
    </section>
  )
}
