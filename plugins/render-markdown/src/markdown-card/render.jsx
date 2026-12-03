// 채팅 안 마크다운 코드 블록을 안전한 React 요소로 그리는 경량 렌더러(innerHTML 미사용).
import React from 'react'

const SAFE_HREF = /^(?:https?:\/\/|mailto:)/i
const TABLE_SEP = /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)*\|?\s*$/

/** 첫 번째 # 제목에서 저장용 .md 파일 이름(확장자 제외)을 뽑는다. */
export function fileStem(code, fallback = 'prompt') {
  const text = String(code ?? '').replace(/\r\n?/g, '\n')
  const match = text.match(/^\s*#{1,6}\s+(.+)$/m)
  const raw = match ? match[1].replace(/[`*_~[\]()]/g, '').trim() : ''
  const cleaned = raw
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
  return cleaned || fallback
}

function splitTableRow(line) {
  let trimmed = line.trim()
  if (!trimmed.includes('|')) return null
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1)
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1)
  return trimmed.split('|').map((cell) => cell.trim())
}

function parseTableHeader(headerLine, sepLine) {
  if (!headerLine || !sepLine || !TABLE_SEP.test(sepLine)) return null
  const cells = splitTableRow(headerLine)
  const seps = splitTableRow(sepLine)
  if (!cells || !seps || cells.length === 0 || cells.length !== seps.length) return null
  const align = seps.map((s) => {
    const left = s.startsWith(':')
    const right = s.endsWith(':')
    if (left && right) return 'center'
    if (right) return 'right'
    return 'left'
  })
  return { cells, align }
}

/** 인라인 문법(`code`, **bold**, *italic*, ~~strike~~, [label](url))을 React 노드로 변환한다. */
export function renderInline(text, keyBase) {
  const str = String(text ?? '')
  const out = []
  const pattern = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*|__[^_\n]+__)|(~~[^~\n]+~~)|(\*[^*\n]+\*)|(\[[^\]\n]+\]\((?:<[^>\n]+>|[^)\n]+)\))/g
  let last = 0
  let match
  let idx = 0
  while ((match = pattern.exec(str)) !== null) {
    if (match.index > last) out.push(str.slice(last, match.index))
    const token = match[0]
    const key = `${keyBase}-i${idx++}`
    if (match[1]) {
      out.push(<code key={key} className="dshmdc-inline-code">{token.slice(1, -1)}</code>)
    } else if (match[2]) {
      out.push(<strong key={key}>{renderInline(token.slice(2, -2), key)}</strong>)
    } else if (match[3]) {
      out.push(<del key={key}>{renderInline(token.slice(2, -2), key)}</del>)
    } else if (match[4]) {
      out.push(<em key={key}>{renderInline(token.slice(1, -1), key)}</em>)
    } else if (match[5]) {
      const splitAt = token.indexOf('](')
      const label = token.slice(1, splitAt)
      const href = token.slice(splitAt + 2, -1).trim().replace(/^<([^>]+)>$/, '$1')
      if (SAFE_HREF.test(href) && !/\s/.test(href)) {
        out.push(
          <a key={key} className="dshmdc-link" href={href} target="_blank" rel="noopener noreferrer">
            {renderInline(label, key)}
          </a>,
        )
      } else {
        out.push(token)
      }
    }
    last = match.index + token.length
  }
  if (last < str.length) out.push(str.slice(last))
  return out
}

const LIST_ITEM_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
const FENCE_OPEN_RE = /^(\s*)(`{3,}|~{3,})\s*([^\s`]*)\s*$/
const HEADING_RE = /^(#{1,6})\s+(.*)$/
const SETEXT_RE = /^ {0,3}(=+|-+)\s*$/
const HR_RE = /^\s*(?:[-*_]\s*){3,}$/
const QUOTE_RE = /^\s*>\s?(.*)$/

function startsSpecialBlock(line, nextLine) {
  if (!line || line.trim() === '') return true
  if (FENCE_OPEN_RE.test(line)) return true
  if (HEADING_RE.test(line)) return true
  if (HR_RE.test(line)) return true
  if (QUOTE_RE.test(line)) return true
  if (LIST_ITEM_RE.test(line)) return true
  if (parseTableHeader(line, nextLine)) return true
  return false
}

function renderLinesWithBreaks(lines, keyBase) {
  return lines.flatMap((line, i) => [
    i > 0 ? <br key={`${keyBase}-br${i}`} /> : null,
    ...renderInline(line, `${keyBase}-l${i}`),
  ])
}

function renderList(lines, startIndex, baseIndent, keyBase) {
  const firstMatch = LIST_ITEM_RE.exec(lines[startIndex])
  const ordered = /^\d+[.)]$/.test(firstMatch[2])
  const items = []
  let i = startIndex

  while (i < lines.length) {
    const match = LIST_ITEM_RE.exec(lines[i])
    if (!match) break
    const indent = match[1].replace(/\t/g, '  ').length
    const isOrdered = /^\d+[.)]$/.test(match[2])
    if (indent < baseIndent || (indent === baseIndent && isOrdered !== ordered)) break
    if (indent > baseIndent) {
      const sub = renderList(lines, i, indent, `${keyBase}-sub${i}`)
      if (items.length > 0) {
        items[items.length - 1].children.push(sub.node)
      } else {
        items.push({ textLines: [], task: null, children: [sub.node] })
      }
      i = sub.nextIndex
      continue
    }

    let content = match[3]
    let task = null
    const taskMatch = /^\[([ xX])\]\s+(.*)$/.exec(content)
    if (taskMatch) {
      task = taskMatch[1].toLowerCase() === 'x'
      content = taskMatch[2]
    }
    const textLines = [content]
    i += 1

    while (i < lines.length) {
      const next = lines[i]
      if (next.trim() === '') break
      if (LIST_ITEM_RE.test(next) || FENCE_OPEN_RE.test(next) || HEADING_RE.test(next) || HR_RE.test(next) || QUOTE_RE.test(next)) break
      const nextIndent = next.match(/^\s*/)[0].replace(/\t/g, '  ').length
      if (nextIndent > baseIndent) {
        textLines.push(next.trim())
        i += 1
      } else {
        break
      }
    }

    items.push({ textLines, task, children: [] })
  }

  const Tag = ordered ? 'ol' : 'ul'
  const hasTask = items.some((it) => it.task !== null)
  const node = (
    <Tag key={keyBase} className={hasTask ? 'dshmdc-list dshmdc-task-list' : 'dshmdc-list'}>
      {items.map((item, idx) => (
        <li key={`${keyBase}-li${idx}`} className={item.task !== null ? 'dshmdc-task-item' : undefined}>
          {item.task !== null ? (
            <span className="dshmdc-check" data-checked={item.task ? 'true' : 'false'} aria-hidden="true">
              {item.task ? '✓' : ''}
            </span>
          ) : null}
          <span className="dshmdc-li-body">
            {renderLinesWithBreaks(item.textLines, `${keyBase}-li${idx}`)}
            {item.children}
          </span>
        </li>
      ))}
    </Tag>
  )
  return { node, nextIndex: i }
}

/** 마크다운 원문을 React 블록 목록으로 파싱한다. */
export function renderMarkdownBlocks(code, keyPrefix = 'md') {
  const lines = String(code ?? '').replace(/\r\n?/g, '\n').split('\n')
  const blocks = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const key = `${keyPrefix}-b${i}`

    if (line.trim() === '') {
      i += 1
      continue
    }

    const fence = FENCE_OPEN_RE.exec(line)
    if (fence) {
      const markerChar = fence[2][0]
      const markerLen = fence[2].length
      const lang = fence[3]
      const closeRe = new RegExp(`^\\s*${markerChar}{${markerLen},}\\s*$`)
      const body = []
      i += 1
      while (i < lines.length && !closeRe.test(lines[i])) {
        body.push(lines[i++])
      }
      if (i < lines.length) i += 1
      blocks.push(
        <div key={key} className="dshmdc-subcode">
          {lang ? <div className="dshmdc-subcode-lang">{lang}</div> : null}
          <pre tabIndex={0}><code>{body.join('\n')}</code></pre>
        </div>,
      )
      continue
    }

    const heading = HEADING_RE.exec(line)
    if (heading) {
      const level = heading[1].length
      const Tag = `h${Math.min(6, level)}`
      blocks.push(
        <Tag key={key} className={`dshmdc-h dshmdc-h${level}`}>
          {renderInline(heading[2].replace(/\s+#+\s*$/, ''), key)}
        </Tag>,
      )
      i += 1
      continue
    }

    if (HR_RE.test(line)) {
      blocks.push(<hr key={key} className="dshmdc-hr" />)
      i += 1
      continue
    }

    if (QUOTE_RE.test(line)) {
      const quoted = []
      while (i < lines.length && QUOTE_RE.test(lines[i])) {
        quoted.push(QUOTE_RE.exec(lines[i])[1])
        i += 1
      }
      blocks.push(
        <blockquote key={key} className="dshmdc-quote">
          {renderMarkdownBlocks(quoted.join('\n'), `${key}-q`)}
        </blockquote>,
      )
      continue
    }

    const listMatch = LIST_ITEM_RE.exec(line)
    if (listMatch) {
      const baseIndent = listMatch[1].replace(/\t/g, '  ').length
      const res = renderList(lines, i, baseIndent, key)
      blocks.push(res.node)
      i = res.nextIndex
      continue
    }

    const tableHeader = parseTableHeader(line, lines[i + 1])
    if (tableHeader) {
      const rows = []
      i += 2
      while (i < lines.length && lines[i].trim() !== '' && lines[i].includes('|') && !startsSpecialBlock(lines[i], lines[i + 1])) {
        const cells = splitTableRow(lines[i])
        if (cells) rows.push(cells)
        i += 1
      }
      blocks.push(
        <div key={key} className="dshmdc-table-wrap" tabIndex={0}>
          <table className="dshmdc-table">
            <thead>
              <tr>
                {tableHeader.cells.map((cell, c) => (
                  <th key={c} scope="col" style={{ textAlign: tableHeader.align[c] }}>
                    {renderInline(cell, `${key}-th${c}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r}>
                  {tableHeader.cells.map((_, c) => (
                    <td key={c} style={{ textAlign: tableHeader.align[c] }}>
                      {renderInline(row[c] ?? '', `${key}-td${r}-${c}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }

    const setext = SETEXT_RE.exec(lines[i + 1] ?? '')
    if (setext) {
      const level = setext[1][0] === '=' ? 1 : 2
      const Tag = `h${level}`
      blocks.push(
        <Tag key={key} className={`dshmdc-h dshmdc-h${level}`}>
          {renderInline(line.trim(), key)}
        </Tag>,
      )
      i += 2
      continue
    }

    const para = []
    while (i < lines.length && !startsSpecialBlock(lines[i], lines[i + 1])) {
      para.push(lines[i++])
      if (para.length > 0 && SETEXT_RE.test(lines[i + 1] ?? '') && lines[i]?.trim()) break
    }
    if (para.length > 0) {
      blocks.push(<p key={key} className="dshmdc-p">{renderLinesWithBreaks(para, key)}</p>)
    } else {
      i += 1
    }
  }

  return blocks
}

export function MarkdownDocument({ code }) {
  const blocks = React.useMemo(() => renderMarkdownBlocks(code), [code])
  return <div className="dshmdc-doc">{blocks}</div>
}
