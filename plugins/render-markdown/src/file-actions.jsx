// 오른쪽 사이드바 파일 미리 보기(텍스트·마크다운·코드·CSV·HTML) 머리줄에 읽기 모드(눈)·전체 복사·다운로드 버튼을 붙인다.
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { copyText, downloadData } from './doc-export.js'
import { ACTIVE_ATTR, READING, ReadingView, findPreviewBody } from './reading-view.jsx'

export const NS = 'dsh-file-actions'
export const ACTION_SLOT = 'sidebar.right.tab.document.action'
export const SERVICES = ['remote.workspaceFiles']

const VIEWER = '@deepseek-ai/dsh-client-ui-sidebar-documentpreview'
/** DSH 문서 미리 보기 보기 종류(이름 → id). 머리줄 버튼 자리는 고른 보기 id로 나뉜다. */
export const VIEWERS = {
  text: `${VIEWER}/text`,
  markdown: `${VIEWER}/markdown`,
  code: `${VIEWER}/code`,
  excel: `${VIEWER}/excel`,
  html: `${VIEWER}/html`,
}
export const VIEWER_KEYS = Object.values(VIEWERS)

/** 통째로 받는 보기(표·HTML) 가운데 글자 파일로 다룰 확장자. xlsx 같은 이진 파일은 빼요. */
const TEXT_BYTE_EXTENSIONS = new Set(['csv', 'tsv', 'html', 'htm'])
const FEEDBACK_MS = 1800
const FILE_ADDRESS_PREFIX = 'dsh-resource://file/'

const MIME_BY_EXTENSION = {
  txt: 'text/plain', log: 'text/plain', text: 'text/plain',
  md: 'text/markdown', markdown: 'text/markdown',
  csv: 'text/csv', tsv: 'text/tab-separated-values',
  html: 'text/html', htm: 'text/html', css: 'text/css', xml: 'application/xml', svg: 'image/svg+xml',
  json: 'application/json', js: 'text/javascript', mjs: 'text/javascript', cjs: 'text/javascript',
  yaml: 'application/yaml', yml: 'application/yaml',
}

export const ko = {
  group: '파일 도구',
  reading: '읽기 모드',
  readingOnTitle: '원문(Raw)으로 봐요',
  readingOffTitle: '서식을 적용한 읽기 모드로 봐요',
  copy: '파일 내용 전체 복사',
  copyTitle: '파일 내용을 모두 복사해요',
  download: '파일 다운로드',
  downloadTitle: '{name} 파일로 저장해요',
  copiedStatus: '파일 내용을 모두 복사했어요.',
  copyFailedStatus: '파일 내용을 복사하지 못했어요.',
  notTextStatus: '글자로 읽을 수 없는 파일이라 복사하지 못했어요.',
  downloadedStatus: '{name} 파일을 저장했어요.',
  downloadFailedStatus: '파일을 저장하지 못했어요.',
}

export const en = {
  group: 'File tools',
  reading: 'Reading view',
  readingOnTitle: 'Show the raw source',
  readingOffTitle: 'Show a formatted reading view',
  copy: 'Copy entire file',
  copyTitle: 'Copy the whole file content',
  download: 'Download file',
  downloadTitle: 'Save as {name}',
  copiedStatus: 'Copied the whole file.',
  copyFailedStatus: 'Could not copy the file.',
  notTextStatus: 'This file is not text, so it could not be copied.',
  downloadedStatus: 'Saved {name}.',
  downloadFailedStatus: 'Could not save the file.',
}

export const zh = en
export const dictionaries = { ko, en, zh }

const fill = (template, params) => String(template).replace(/\{(\w+)\}/g, (m, k) => (params && k in params ? String(params[k]) : m))

function wrapT(rawT, doc) {
  const isKo = String(doc?.documentElement?.lang || 'ko').startsWith('ko')
  const fallback = isKo ? ko : en
  return (key, params) => {
    let value
    try { value = typeof rawT === 'function' ? rawT(key, params) : undefined } catch { value = undefined }
    if (typeof value === 'string' && value !== '' && value !== key && !value.endsWith(`.${key}`)) return fill(value, params)
    return fill(fallback[key] ?? en[key] ?? key, params)
  }
}

/** `dsh-resource://file/session/<id>/<경로>` 주소를 세션 id와 경로로 나눠요. 다른 주소면 null. */
export function parseSessionFile(address) {
  const value = String(address ?? '')
  if (!value.startsWith(FILE_ADDRESS_PREFIX)) return null
  const end = value.search(/[?#]/)
  const [scope, id, ...segments] = value.slice(FILE_ADDRESS_PREFIX.length, end === -1 ? undefined : end).split('/')
  if (scope !== 'session' || !id || segments.length === 0) return null
  try {
    const path = segments.map(decodeURIComponent).join('/')
    return path ? { sessionId: decodeURIComponent(id), path } : null
  } catch {
    return null
  }
}

export function baseNameOf(path) {
  const parts = String(path ?? '').split(/[\\/]/).filter(Boolean)
  return parts.at(-1) || 'file.txt'
}

export function extensionOf(name) {
  const base = baseNameOf(name)
  const dot = base.lastIndexOf('.')
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : ''
}

export function mimeTypeOf(name) {
  const type = MIME_BY_EXTENSION[extensionOf(name)] ?? 'text/plain'
  return type.startsWith('text/') || type.endsWith('json') || type.endsWith('xml') ? `${type};charset=utf-8` : type
}

/** 버튼을 띄울 내용인지: 쪽 단위 글자는 늘 띄우고, 통째로 받은 바이트는 글자 파일 확장자만 띄워요. */
export function supportsContent(content, path) {
  if (content?.kind === 'text') return true
  if (content?.kind === 'bytes') return TEXT_BYTE_EXTENSIONS.has(extensionOf(path))
  return false
}

export function decodeUtf8(bytes, Decoder = globalThis.TextDecoder) {
  return new Decoder('utf-8', { fatal: true }).decode(bytes)
}

class FileActionError extends Error {
  constructor(code) {
    super(code)
    this.code = code
  }
}

/**
 * 파일 전체 바이트를 구해요. 미리 보기가 쪽 단위로 일부만 읽었을 수 있어 DSH 파일 읽기로 원본을 다시 받아요.
 * 읽기를 쓸 수 없고 미리 보기가 끝까지 읽었으면 null을 돌려 글자를 쓰게 해요.
 */
export async function loadFileBytes({ content, file, read, signal }) {
  if (content?.kind === 'bytes') return content.data
  if (typeof read === 'function' && file) {
    const result = await read(file.sessionId, file.path, signal)
    if (result?.ok && result.value?.data && result.value.eof !== false) return result.value.data
    if (content?.kind === 'text' && content.eof) return null
    throw new FileActionError(result?.ok ? 'incomplete' : 'read')
  }
  if (content?.kind === 'text' && content.eof) return null
  throw new FileActionError('incomplete')
}

/** 복사할 글자: 미리 보기가 끝까지 읽었으면 그 글자, 아니면 파일 전체를 받아 UTF-8로 풀어요. */
export async function loadFileText({ content, file, read, signal, Decoder }) {
  if (content?.kind === 'text' && content.eof) return content.text
  const bytes = await loadFileBytes({ content, file, read, signal })
  if (bytes === null) return content.text
  try {
    return decodeUtf8(bytes, Decoder)
  } catch {
    throw new FileActionError('notText')
  }
}

/** 받은 원본 바이트를 그대로, 없으면 미리 보기 글자를 원래 파일 이름으로 저장해요. */
export async function saveFile({ content, file, read, signal, win }) {
  const name = baseNameOf(file?.path)
  const bytes = await loadFileBytes({ content, file, read, signal })
  const data = bytes ?? String(content?.text ?? '')
  return { name, ok: downloadData(data, name, mimeTypeOf(name), win) }
}

export const CSS = `
.dshfa-group{position:relative;display:inline-flex;flex:none;align-items:center;gap:4px}
.dshfa-btn{display:inline-flex;flex:none;align-items:center;justify-content:center;box-sizing:border-box;width:28px;height:28px;margin:0;padding:6px;border:none;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary,#5a6270);line-height:1;cursor:pointer}
.dshfa-btn svg{display:block;flex:none;width:15px;height:15px;pointer-events:none}
.dshfa-btn svg>g{transform-box:view-box;transform-origin:50% 50%}
.dshfa-btn svg[data-icon="copy"]>g{transform:scale(.9);stroke-width:2.222}
.dshfa-btn svg[data-icon="download"]>g{transform:translateY(-1.6px) scale(1.1);stroke-width:1.818}
@media (hover:hover){.dshfa-btn:hover{color:var(--dsw-alias-label-primary,#1f2329);background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.08))}}
.dshfa-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0));outline-offset:-2px}
.dshfa-btn[data-state="done"]{color:var(--dsw-alias-state-business-primary,#3d7be0)}
.dshfa-btn[data-state="error"]{color:var(--dsw-alias-state-error-primary,#c9372c)}
.dshfa-btn[aria-busy="true"]{cursor:progress;opacity:.6}
.dshfa-btn[aria-pressed="true"]{color:var(--dsw-alias-label-primary,#1f2329);background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.08))}
.dshfa-live{position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
@media (pointer:coarse){.dshfa-btn{width:44px;height:44px;padding:14.5px}}
`

// Lucide eye · copy · download · check · x (ISC License). 복사·다운로드는 measure-icon-optics.mjs로 보이는 크기·중심을 맞춰요.
const svgProps = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false' }
function IconCopy() {
  return <svg {...svgProps} data-icon="copy"><g><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></g></svg>
}
function IconDownload() {
  return <svg {...svgProps} data-icon="download"><g><path d="M12 15V3" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /></g></svg>
}
function IconEye() {
  return <svg {...svgProps} data-icon="eye"><g><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" /></g></svg>
}
function IconCheck() {
  return <svg {...svgProps}><path d="M20 6 9 17l-5-5" /></svg>
}
function IconX() {
  return <svg {...svgProps}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
}

function stateIcon(state, Idle) {
  if (state === 'done') return <IconCheck />
  if (state === 'error') return <IconX />
  return <Idle />
}

const NO_MODES = { isFlipped: () => false, toggle() {}, subscribe: () => () => {} }

/**
 * @param {{ getRead: () => ((sessionId: string, path: string, signal?: AbortSignal) => Promise<any>) | null, win: Window,
 *   viewer?: keyof typeof VIEWERS, modes?: ReturnType<typeof import('./reading-view.jsx').createModeStore> }} deps
 */
export function createFileActions({ getRead, win, viewer, modes = NO_MODES }) {
  const reading = READING[viewer] ?? null
  return function FileActions({ content, useTabInfo, t: rawT }) {
    const tab = typeof useTabInfo === 'function' ? useTabInfo()?.tab : undefined
    const [copyState, setCopyState] = useState('idle')
    const [saveState, setSaveState] = useState('idle')
    const [status, setStatus] = useState('')
    const [body, setBody] = useState(null)
    const rootRef = useRef(null)
    const timers = useRef({})
    const flipped = useSyncExternalStore(modes.subscribe, () => modes.isFlipped(tab?.id))
    const overlayOn = !!reading && flipped && content?.kind === 'text'
    useEffect(() => () => {
      for (const id of Object.values(timers.current)) win.clearTimeout(id)
    }, [])
    // 본문은 다시 읽기·보기 바꾸기 때 새로 그려질 수 있어 그릴 때마다 다시 찾아요.
    useEffect(() => {
      if (!reading) return
      const next = findPreviewBody(rootRef.current)
      setBody((prev) => (prev === next ? prev : next))
    })
    useEffect(() => {
      if (!body || !overlayOn) return undefined
      body.setAttribute(ACTIVE_ATTR, '')
      return () => body.removeAttribute(ACTIVE_ATTR)
    }, [body, overlayOn])

    const file = parseSessionFile(tab?.contentId)
    if (!file || !supportsContent(content, file.path)) return null
    const t = wrapT(rawT, win.document)
    const name = baseNameOf(file.path)

    const announce = (message) => {
      setStatus('')
      if (timers.current.status) win.clearTimeout(timers.current.status)
      timers.current.status = win.setTimeout(() => setStatus(message), 20)
    }

    const flash = (key, setState, state) => {
      setState(state)
      if (timers.current[key]) win.clearTimeout(timers.current[key])
      timers.current[key] = state === 'busy' ? 0 : win.setTimeout(() => setState('idle'), FEEDBACK_MS)
    }

    const onCopy = async (event) => {
      event.preventDefault()
      event.stopPropagation()
      if (copyState === 'busy') return
      flash('copy', setCopyState, 'busy')
      let message
      try {
        const text = await loadFileText({ content, file, read: getRead(), signal: tab?.signal })
        const ok = await copyText(text, win)
        message = t(ok ? 'copiedStatus' : 'copyFailedStatus')
        flash('copy', setCopyState, ok ? 'done' : 'error')
      } catch (error) {
        message = t(error?.code === 'notText' ? 'notTextStatus' : 'copyFailedStatus')
        flash('copy', setCopyState, 'error')
      }
      announce(message)
    }

    const onDownload = async (event) => {
      event.preventDefault()
      event.stopPropagation()
      if (saveState === 'busy') return
      flash('save', setSaveState, 'busy')
      let ok = false
      try {
        ok = (await saveFile({ content, file, read: getRead(), signal: tab?.signal, win })).ok
      } catch {
        ok = false
      }
      flash('save', setSaveState, ok ? 'done' : 'error')
      announce(t(ok ? 'downloadedStatus' : 'downloadFailedStatus', { name }))
    }

    const visual = (state) => (state === 'idle' || state === 'busy' ? undefined : state)
    const readingOn = reading ? reading.readingByDefault !== flipped : false
    return (
      <span ref={rootRef} className="dshfa-group" role="group" aria-label={t('group')} data-dsh-file-actions="">
        {reading && content?.kind === 'text' ? (
          <button
            type="button"
            className="dshfa-btn"
            data-action="reading"
            aria-pressed={readingOn ? 'true' : 'false'}
            aria-label={t('reading')}
            title={t(readingOn ? 'readingOnTitle' : 'readingOffTitle')}
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              if (tab?.id !== undefined) modes.toggle(tab.id)
            }}
          >
            <IconEye />
          </button>
        ) : null}
        <button
          type="button"
          className="dshfa-btn"
          data-action="copy"
          data-state={visual(copyState)}
          aria-busy={copyState === 'busy' ? 'true' : undefined}
          aria-label={t('copy')}
          title={t('copyTitle')}
          onClick={onCopy}
        >
          {stateIcon(copyState, IconCopy)}
        </button>
        <button
          type="button"
          className="dshfa-btn"
          data-action="download"
          data-state={visual(saveState)}
          aria-busy={saveState === 'busy' ? 'true' : undefined}
          aria-label={t('download')}
          title={t('downloadTitle', { name })}
          onClick={onDownload}
        >
          {stateIcon(saveState, IconDownload)}
        </button>
        <span className="dshfa-live" role="status" aria-live="polite">{status}</span>
        {overlayOn && body ? createPortal(<ReadingView overlay={reading.overlay} text={content.text} />, body) : null}
      </span>
    )
  }
}
