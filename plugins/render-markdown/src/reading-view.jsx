// 파일 미리 보기 눈 아이콘(읽기 모드)이 본문 자리에 겹쳐 그리는 원문·서식 화면과 탭별 보기 상태.
import React from 'react'
import { MarkdownDocument } from './markdown-card/render.jsx'

export const VIEW_ATTR = 'data-dshrd-view'
export const ACTIVE_ATTR = 'data-dshrd-active'
const PREVIEW_BODY = '[data-textpreview-body]'

/**
 * 보기 종류마다 기본 화면과 눈을 눌렀을 때 겹쳐 그릴 화면.
 * - markdown: DSH가 서식을 적용해 그리는 것이 기본(읽기 모드 켜짐), 끄면 원문.
 * - text: DSH 원문이 기본(읽기 모드 꺼짐), 켜면 마크다운 서식 적용.
 */
export const READING = {
  markdown: { readingByDefault: true, overlay: 'raw' },
  text: { readingByDefault: false, overlay: 'formatted' },
}

/** 탭마다 "기본과 다른 화면을 보는 중인지"를 기억해요. 탭을 옮겨 본문이 다시 그려져도 유지돼요. */
export function createModeStore() {
  const flipped = new Set()
  const listeners = new Set()
  const emit = () => { for (const fn of listeners) fn() }
  return {
    isFlipped: (tabId) => flipped.has(tabId),
    toggle(tabId) {
      if (flipped.has(tabId)) flipped.delete(tabId)
      else flipped.add(tabId)
      emit()
    },
    forget(tabId) {
      if (flipped.delete(tabId)) emit()
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
}

/** 머리줄 안 요소에서 같은 미리 보기 틀의 본문(스크롤 상자)을 찾아요. */
export function findPreviewBody(node) {
  for (let cur = node?.parentElement; cur; cur = cur.parentElement) {
    if (cur.matches?.(PREVIEW_BODY)) return null
    const body = cur.querySelector?.(PREVIEW_BODY)
    if (body) return body
  }
  return null
}

export function ReadingView({ overlay, text }) {
  if (overlay === 'raw') {
    return <pre className="dshrd-view dshrd-raw" data-dshrd-view="raw">{text}</pre>
  }
  return (
    <div className="dshrd-view dshrd-read" data-dshrd-view="formatted">
      <MarkdownDocument code={text} />
    </div>
  )
}

export const CSS = `
${PREVIEW_BODY}[${ACTIVE_ATTR}] [data-document-markdown],
${PREVIEW_BODY}[${ACTIVE_ATTR}] [data-textpreview-plain]{display:none !important}
.dshrd-view{box-sizing:border-box;min-width:0;margin:0;color:var(--dsw-alias-label-primary,#1f2329)}
.dshrd-raw{padding:10px 16px;font:12px/20px var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);white-space:pre-wrap;word-break:normal;overflow-wrap:anywhere;tab-size:4}
.dshrd-read{
  --dshmdc-fg:var(--dsw-alias-label-primary,#1f2329);
  --dshmdc-muted:var(--dsw-alias-label-secondary,#5a6270);
  --dshmdc-border:var(--dsw-alias-border-l2,rgba(15,23,42,.12));
  --dshmdc-bg:var(--dsw-alias-bg-layer-1,#ffffff);
  --dshmdc-head-bg:var(--dsw-alias-bg-layer-2,#f6f8fa);
  --dshmdc-code-bg:var(--dsw-alias-bg-layer-2,rgba(15,23,42,.055));
  --dshmdc-hover:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.07));
  --dshmdc-accent:var(--dsw-alias-state-business-primary,#3d7be0);
  --dshmdc-accent-soft:rgba(61,123,224,.12);
  padding:10px 16px 24px;
  font-family:var(--dsw-font-family,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Segoe UI",sans-serif);
  word-break:keep-all;
  overflow-wrap:break-word;
}
`
