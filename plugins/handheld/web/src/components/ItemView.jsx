// One row of a conversation. Rows are rebuilt only when their item changes.
import { Component } from 'preact'
import { copyText } from '../lib/copy.js'
import { Reasoning } from './Reasoning.jsx'
import { Markdown } from '../lib/markdown.jsx'
import { update } from '../store.js'
import { Icon } from './Icon.jsx'
import { t } from '../lib/i18n.js'

const OUTCOME = { completed: 'state.done', cancelled: 'state.stopped', interrupted: 'state.stopped', error: 'outcome.error', failed: 'outcome.error' }

function openDiff(title, files) {
  update((s) => { s.openDiff = { title, files } })
}

export function diffsOf(row) {
  return [...(row.call?.diffs ?? []), ...(row.result?.diffs ?? [])]
}

class ToolRow extends Component {
  constructor() {
    super()
    this.state = { open: false }
  }

  render({ row }, { open }) {
    const { call, result } = row
    const status = !result ? (row.ended ? 'stopped' : 'running') : result.isError ? 'error' : 'done'
    const diffs = diffsOf(row)
    const id = `tool-${String((call ?? result).seq)}`
    return (
      <div class={`tool tool-${status}`}>
        <button type="button" class="tool-head" aria-expanded={open} aria-controls={id} onClick={() => this.setState({ open: !open })}>
          <span class="tool-icon" aria-hidden="true">{status === 'running' ? <span class="spinner" /> : <Icon name={status === 'error' ? 'alert' : status === 'stopped' ? 'stop' : 'check'} size={16} />}</span>
          <span class="tool-title one-line">{call?.title ?? t('toolcall.result')}</span>
          <span class="visually-hidden">{t(status === 'running' ? 'state.running' : status === 'error' ? 'state.error' : status === 'stopped' ? 'state.noResult' : 'state.done')}</span>
          <Icon name="chevron" size={16} class={`tool-chevron${open ? ' up' : ''}`} />
        </button>
        {diffs.length > 0 ? (
          <button type="button" class="link-btn" onClick={() => openDiff(call?.title ?? t('diff.fallback'), diffs)}>
            <Icon name="diff" size={16} />{t('diff.view', { count: diffs.length })}
          </button>
        ) : null}
        {open ? (
          <div class="tool-body" id={id}>
            {call?.input ? <pre class="pre" role="group" tabIndex={0} aria-label={t('toolcall.input')}>{call.input}</pre> : null}
            {result?.output ? <pre class={`pre${result.isError ? ' pre-error' : ''}`} role="group" tabIndex={0} aria-label={t('toolcall.output')}>{result.output}</pre> : null}
            {result?.truncated ? <p class="muted small">{t('toolcall.truncated')}</p> : null}
            {!call?.input && !result?.output ? <p class="muted small">{t('toolcall.nothing')}</p> : null}
          </div>
        ) : null}
      </div>
    )
  }
}

function Assistant({ item, sessionId }) {
  return (
    <div class="msg msg-assistant">
      <Reasoning text={item.reasoning} />
      {item.text ? <Markdown text={item.text} sessionId={sessionId} /> : null}
    </div>
  )
}

function MessageAction({ icon, label, disabled, onClick }) {
  const resetTooltip = (event) => { delete event.currentTarget.dataset.tooltipDismissed }
  return (
    <button type="button" class="icon-btn message-action" aria-label={label} disabled={disabled} onClick={onClick}
      onBlur={resetTooltip} onMouseLeave={resetTooltip}>
      <Icon name={icon} size={14} />
      <span class="message-action-label" aria-hidden="true">{label}</span>
    </button>
  )
}

function CopyButton({ text, label }) {
  return <MessageAction icon="copy" label={label} onClick={(event) => copyText(text, event.currentTarget)} />
}

export class ItemView extends Component {
  shouldComponentUpdate(next) {
    return next.row !== this.props.row || next.language !== this.props.language
      || (next.row.forkAt !== undefined && next.forking !== this.props.forking)
  }

  render({ row, fork, forking, sessionId }) {
    switch (row.kind) {
      case 'user':
        return (
          <div class="msg-user-wrap" data-seq={row.item.seq}>
            <div class="msg msg-user">
              <p class="user-text">{row.item.text}{row.item.images ? <span class="muted small">{t('msg.images', { count: row.item.images })}</span> : null}</p>
            </div>
            {row.item.text.trim() ? <div class="message-actions"><CopyButton text={row.item.text} label={t('msg.copyUser')} /></div> : null}
          </div>
        )
      case 'assistant': {
        const canFork = fork && row.forkAt !== undefined
        return (
          <div data-seq={row.item.seq}>
            <Assistant item={row.item} sessionId={sessionId} />
            {row.item.text.trim() ? (
              <div class="message-actions">
                <CopyButton text={row.item.text} label={t('msg.copyResponse')} />
                {canFork ? (
                  <MessageAction icon="fork" label={t('msg.forkLabel')} disabled={forking} onClick={() => fork(row.forkAt)} />
                ) : null}
              </div>
            ) : null}
          </div>
        )
      }
      case 'tool':
        return <div data-seq={(row.call ?? row.result).seq}><ToolRow row={row} /></div>
      case 'approval': {
        const { phase, decision, tool } = row.item
        const allowed = decision === 'allowed-once' || decision === 'allowed'
        const state = phase === 'asked' ? 'asked' : decision === 'rejected' ? 'rejected' : allowed ? 'allowed' : 'answered'
        return (
          <p class={`note note-${state}`} data-seq={row.item.seq}>
            <Icon name={state === 'rejected' ? 'close' : state === 'allowed' ? 'check' : 'shield'} size={16} />
            {state === 'asked' ? t('note.asked', { tool: tool ?? t('tool.fallback') }) : t(state === 'rejected' ? 'note.rejected' : state === 'allowed' ? 'note.allowed' : 'note.answered')}
          </p>
        )
      }
      case 'changes':
        return row.diffs.length > 0 ? (
          <div class="note" data-seq={row.item.seq}>
            <Icon name="diff" size={16} />
            <span>{t('turn.changed', { count: row.diffs.length })}</span>
            <button type="button" class="link-btn" onClick={() => openDiff(t('turn.diffTitle'), row.diffs)}>{t('turn.viewAll')}</button>
          </div>
        ) : null
      case 'turnEnd':
        return <p class="turn-end" data-seq={row.item.seq}><span>{t(OUTCOME[row.item.outcome] ?? 'turn.end')}</span></p>
      default:
        return null
    }
  }
}

/**
 * Items -> rows: pairs tool calls with results and gathers each turn's diffs.
 * Keeps row objects stable for unchanged items so ItemView can skip them.
 */
export function buildRows(items, previous = new Map()) {
  const rows = []
  const tools = new Map()
  let finalReply = null
  const next = new Map()
  const keep = (key, row, same) => {
    const old = previous.get(key)
    const value = old && same(old) ? old : row
    next.set(key, value)
    return value
  }
  for (const item of items) {
    if (item.kind === 'tool') {
      finalReply = null
      const row = { kind: 'tool', key: `t${String(item.seq)}`, call: item, result: null }
      tools.set(item.callId, row)
      rows.push(row)
    } else if (item.kind === 'toolResult') {
      finalReply = null
      const row = tools.get(item.callId)
      if (row) row.result = item
      else rows.push({ kind: 'tool', key: `r${String(item.seq)}`, call: null, result: item })
    } else if (item.kind === 'turn' && item.phase === 'end') {
      if (finalReply && finalReply.item.turn === item.turn && item.outcome === 'completed') finalReply.forkAt = item.seq
      finalReply = null
      for (const open of tools.values()) if (!open.result) open.ended = true
      if (item.outcome !== 'completed') rows.push({ kind: 'turnEnd', key: `e${String(item.seq)}`, item })
    } else if (item.kind === 'changes') {
      rows.push({ kind: 'changes', key: `c${String(item.seq)}`, item })
    } else if (item.kind === 'user' || item.kind === 'assistant' || item.kind === 'approval') {
      const row = { kind: item.kind, key: `${item.kind[0]}${String(item.seq)}`, item }
      rows.push(row)
      if (item.kind === 'assistant') finalReply = item.turn !== undefined && item.text.trim() ? row : null
      if (item.kind === 'user') finalReply = null
    }
  }
  // Second pass: collect diffs per turn and stabilise identities.
  let collected = []
  const out = []
  for (const row of rows) {
    if (row.kind === 'tool') {
      collected.push(...diffsOf(row))
      out.push(keep(row.key, row, (old) => old.call === row.call && old.result === row.result && old.ended === row.ended))
    } else if (row.kind === 'changes') {
      const files = latestPerPath(collected)
      collected = []
      const value = { kind: 'changes', key: row.key, item: row.item, diffs: files }
      out.push(keep(row.key, value, (old) => old.item === row.item && old.diffs.length === files.length))
    } else {
      if (row.kind === 'user') collected = []
      out.push(keep(row.key, row, (old) => old.item === row.item && old.forkAt === row.forkAt))
    }
  }
  return { rows: out, cache: next }
}

/** When a file changed several times in a turn, show first-old to last-new. */
function latestPerPath(diffs) {
  const byPath = new Map()
  for (const d of diffs) {
    const prev = byPath.get(d.path)
    byPath.set(d.path, prev ? { path: d.path, oldText: prev.oldText, newText: d.newText } : d)
  }
  return [...byPath.values()]
}
