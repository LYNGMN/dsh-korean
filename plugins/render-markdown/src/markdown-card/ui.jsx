// 채팅 답의 markdown/md 코드 블록을 보기 좋게 서식 적용된 카드로 표시한다.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MarkdownDocument, fileStem } from './render.jsx'

export const MARKDOWN_CARD_NS = 'dsh-markdown-card'
export const MARKDOWN_LANGS = ['markdown', 'md']

export const ko = {
  title: '마크다운',
  'view.group': '보기 전환',
  'view.preview': '미리 보기',
  'view.source': '원문',
  'action.copy': '마크다운 원문 복사',
  'action.copied': '복사했어요',
  'action.copyFailed': '복사하지 못했어요',
  'action.save': '.md 파일로 저장',
  'action.saved': '{name} 저장했어요',
  'action.saveFailed': '저장하지 못했어요',
}

export const en = {
  title: 'Markdown',
  'view.group': 'View mode',
  'view.preview': 'Preview',
  'view.source': 'Source',
  'action.copy': 'Copy markdown source',
  'action.copied': 'Copied',
  'action.copyFailed': 'Could not copy',
  'action.save': 'Save as .md file',
  'action.saved': 'Saved {name}',
  'action.saveFailed': 'Could not save',
}

const fill = (template, params) => String(template).replace(/\{(\w+)\}/g, (m, k) => (params && k in params ? String(params[k]) : m))

function createTranslator(rawT) {
  const dict = typeof document !== 'undefined' && String(document.documentElement?.lang || 'ko').startsWith('ko') ? ko : en
  return (key, params) => {
    let value
    try { value = typeof rawT === 'function' ? rawT(key, params) : undefined } catch { value = undefined }
    if (typeof value === 'string' && value !== '' && value !== key && !value.endsWith(`.${key}`)) return fill(value, params)
    return fill(dict[key] ?? key, params)
  }
}

function CardIcon({ name }) {
  if (name === 'markdown') {
    return (
      <svg className="dshmdc-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <rect width="20" height="14" x="2" y="5" rx="2" />
        <path d="M6 15V9l3 3 3-3v6" />
        <path d="M17 9v6" />
        <path d="m14.5 12.5 2.5 2.5 2.5-2.5" />
      </svg>
    )
  }
  if (name === 'check') {
    return (
      <svg className="dshmdc-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M20 6 9 17l-5-5" />
      </svg>
    )
  }
  if (name === 'download') {
    return (
      <svg className="dshmdc-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="M12 15V3" />
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <path d="m7 10 5 5 5-5" />
      </svg>
    )
  }
  return (
    <svg className="dshmdc-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
      <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  )
}

async function copyText(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }
  throw new Error('clipboard unavailable')
}

function downloadMarkdown(code, filename) {
  const blob = new Blob([String(code ?? '')], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function MarkdownCard({ code, lang = 'markdown', t: rawT }) {
  const t = useMemo(() => createTranslator(rawT), [rawT])
  const [mode, setMode] = useState('preview')
  const [flash, setFlash] = useState(null)
  const timer = useRef(0)

  useEffect(() => () => clearTimeout(timer.current), [])

  const showFlash = useCallback((text, tone = 'ok') => {
    clearTimeout(timer.current)
    setFlash({ text, tone })
    timer.current = setTimeout(() => setFlash(null), 1800)
  }, [])

  const filename = useMemo(() => `${fileStem(code)}.md`, [code])

  const onCopy = async () => {
    try {
      await copyText(String(code ?? ''))
      showFlash(t('action.copied'), 'ok')
    } catch {
      showFlash(t('action.copyFailed'), 'bad')
    }
  }

  const onSave = () => {
    try {
      downloadMarkdown(code, filename)
      showFlash(t('action.saved', { name: filename }), 'ok')
    } catch {
      showFlash(t('action.saveFailed'), 'bad')
    }
  }

  const isPreview = mode === 'preview'
  const copiedNow = flash?.text === t('action.copied')

  return (
    <div className="md-code-block dshmdc" data-plugin={MARKDOWN_CARD_NS} data-mode={mode}>
      <div className="dshmdc-head">
        <div className="dshmdc-title">
          <CardIcon name="markdown" />
          <span className="dshmdc-name">{t('title')}</span>
          <span className="dshmdc-lang">{lang || 'md'}</span>
        </div>
        <div className="dshmdc-actions">
          <div className="dshmdc-seg" role="group" aria-label={t('view.group')}>
            <button type="button" aria-pressed={isPreview} onClick={() => setMode('preview')}>
              {t('view.preview')}
            </button>
            <button type="button" aria-pressed={!isPreview} onClick={() => setMode('source')}>
              {t('view.source')}
            </button>
          </div>
          <button
            type="button"
            className="dshmdc-btn"
            data-action="copy"
            aria-label={t('action.copy')}
            title={t('action.copy')}
            onClick={onCopy}
          >
            <CardIcon name={copiedNow ? 'check' : 'copy'} />
          </button>
          <button
            type="button"
            className="dshmdc-btn"
            data-action="save"
            aria-label={t('action.save')}
            title={`${t('action.save')} (${filename})`}
            onClick={onSave}
          >
            <CardIcon name="download" />
          </button>
        </div>
        <span className={`dshmdc-flash${flash ? ' is-on' : ''}`} data-tone={flash?.tone} role="status" aria-live="polite">
          {flash?.text ?? ''}
        </span>
      </div>
      <div className="dshmdc-body">
        {isPreview ? (
          <MarkdownDocument code={code} />
        ) : (
          <pre className="dshmdc-source" tabIndex={0}>
            <code>{code}</code>
          </pre>
        )}
      </div>
    </div>
  )
}

export function createMarkdownFenceLayer() {
  const canClass = typeof React.Component === 'function' && !!React.Component.prototype
  const MarkdownBoundary = canClass
    ? class extends React.Component {
      constructor(props) {
        super(props)
        this.state = { failed: false }
      }
      static getDerivedStateFromError() {
        return { failed: true }
      }
      componentDidCatch(error) {
        console.warn('[dsh-markdown] 마크다운 카드를 그리지 못해 원래 코드 블록을 보여 줘요', error)
      }
      render() {
        return this.state.failed ? this.props.fallback : this.props.children
      }
    }
    : ({ children }) => children
  return function MarkdownFenceLayer(props) {
    const { lang, code, streaming, children, t } = props
    if (streaming) return children ?? null
    return (
      <MarkdownBoundary fallback={children ?? null}>
        <MarkdownCard code={code} lang={lang} t={t} />
      </MarkdownBoundary>
    )
  }
}
