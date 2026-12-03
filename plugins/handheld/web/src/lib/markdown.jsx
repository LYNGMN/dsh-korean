// A small Markdown subset rendered straight to elements (never innerHTML):
// fenced code, headings, lists, quotes, tables, paragraphs, `code`, **bold**, *em*, links.

import { copyText } from './copy.js'
import { Icon } from '../components/Icon.jsx'
import { t } from './i18n.js'
import { tableCells, tableHeaderOf } from './markdown-table.js'
import { update } from '../store.js'
import { documentLink } from '../../../shared/document-path.js'

const SAFE_LINK = /^https?:\/\//i

function CodeBlock({ lang, code }) {
  const name = lang ? t('code.named', { lang }) : t('code.plain')
  return (
    <div class="md-codeblock">
      <div class="md-code-head">
        <span class="md-code-lang muted small one-line">{lang || t('code.plain')}</span>
        <button type="button" class="link-btn" aria-label={t('code.copyLabel', { name })} onClick={(e) => copyText(code, e.currentTarget)}><Icon name="copy" size={16} />{t('copy')}</button>
      </div>
      <pre class="md-code" tabIndex={0} role="group" aria-label={name}><code>{code}</code></pre>
    </div>
  )
}

function inline(text, keyBase, sessionId) {
  const out = []
  const pattern = /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\*[^*\n]+\*)|(\[[^\]\n]+\]\((?:<[^>\n]+>|[^)\n]+)\))/g
  let last = 0
  let match
  let n = 0
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index))
    const token = match[0]
    const key = `${keyBase}-${String(n++)}`
    if (match[1]) out.push(<code key={key}>{token.slice(1, -1)}</code>)
    else if (match[2]) out.push(<strong key={key}>{token.slice(2, -2)}</strong>)
    else if (match[3]) out.push(<em key={key}>{token.slice(1, -1)}</em>)
    else {
      const label = token.slice(1, token.indexOf(']'))
      const href = token.slice(token.indexOf('](') + 2, -1).trim().replace(/^<([^>]+)>$/, '$1')
      if (SAFE_LINK.test(href) && !/\s/.test(href)) {
        out.push(<a key={key} href={href} target="_blank" rel="noopener noreferrer">{label}</a>)
      } else if (sessionId && documentLink(href, sessionId)) {
        out.push(<button key={key} type="button" class="md-document-link" onClick={() => update((s) => {
          s.openDocument = { sessionId, href, label }
        })}>{label}</button>)
      } else {
        out.push(label + ' (' + href + ')')
      }
    }
    last = match.index + token.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

const startsBlock = (line) => /^\s*(?:\x60{3}|#{1,4}\s|>|(?:[-*+]|\d+[.)])\s+)/.test(line)

export function Markdown({ text, sessionId }) {
  const renderInline = (line, key) => inline(line, key, sessionId)
  const withBreaks = (lines, key) => lines.flatMap((line, i) => [i > 0 ? <br key={i} /> : null, ...renderInline(line, key + '-' + i)])
  const lines = (text ?? '').replace(/\r\n/g, '\n').split('\n')
  const blocks = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    const key = `b${String(i)}`
    const fence = /^\s*```\s*([\w+-]*)/.exec(line)
    if (fence) {
      const body = []
      i += 1
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) body.push(lines[i++])
      i += 1
      blocks.push(<CodeBlock key={key} lang={fence[1]} code={body.join('\n')} />)
      continue
    }
    const heading = /^(#{1,4})\s+(.*)$/.exec(line)
    if (heading) {
      blocks.push(<p key={key} class={`md-h md-h${String(heading[1].length)}`} role="heading" aria-level={Math.min(6, heading[1].length + 2)}>{renderInline(heading[2], key)}</p>)
      i += 1
      continue
    }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]/.test(line)
      const entries = []
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
        entries.push(lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, ''))
        i += 1
      }
      const items = entries.map((entry, n) => <li key={`${key}-${String(n)}`}>{renderInline(entry, `${key}-${String(n)}`)}</li>)
      blocks.push(ordered ? <ol key={key}>{items}</ol> : <ul key={key}>{items}</ul>)
      continue
    }
    if (/^>\s?/.test(line)) {
      const quoted = []
      while (i < lines.length && /^>\s?/.test(lines[i])) quoted.push(lines[i++].replace(/^>\s?/, ''))
      blocks.push(<blockquote key={key}>{withBreaks(quoted, key)}</blockquote>)
      continue
    }
    const header = tableHeaderOf(line, lines[i + 1])
    if (header) {
      const rows = []
      i += 2
      while (i < lines.length && lines[i].trim() && !startsBlock(lines[i]) && !tableHeaderOf(lines[i], lines[i + 1])) {
        rows.push(tableCells(lines[i]) ?? [lines[i].trim()])
        i += 1
      }
      blocks.push(
        <div key={key} class="md-table-scroll" role="group" aria-label={t('md.table')} tabIndex={0}>
          <table>
            <thead><tr>{header.cells.map((cell, col) => (
              <th key={col} scope="col" style={{ textAlign: header.align[col] }}>{renderInline(cell, col)}</th>
            ))}</tr></thead>
            <tbody>{rows.map((row, index) => (
              <tr key={index}>{header.cells.map((_, col) => (
                <td key={col} style={{ textAlign: header.align[col] }}>{renderInline(row[col] ?? '', col)}</td>
              ))}</tr>
            ))}</tbody>
          </table>
        </div>
      )
      continue
    }
    if (line.trim() === '') {
      i += 1
      continue
    }
    const para = []
    while (i < lines.length && lines[i].trim() !== '' && !tableHeaderOf(lines[i], lines[i + 1]) && !/^\s*```/.test(lines[i]) && !/^(#{1,4})\s/.test(lines[i]) && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i]) && !/^>/.test(lines[i])) {
      para.push(lines[i++])
    }
    blocks.push(<p key={key}>{withBreaks(para, key)}</p>)
  }
  return <div class="md">{blocks}</div>
}
