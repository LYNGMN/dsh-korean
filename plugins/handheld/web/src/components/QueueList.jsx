// Waiting messages ("queued" and "steering"). Queued items can be steered, edited or removed;
// steering items can be edited or removed until DSH picks them up. Nothing here sends a new message.
import { useRef, useState } from 'preact/hooks'
import { api, sessionPath } from '../api.js'
import { feedOf, toast, update } from '../store.js'
import { t } from '../lib/i18n.js'
import { Icon } from './Icon.jsx'
import { canSteer, changeQueue, editable, steerBlocked } from '../lib/queue.js'

function QueueRow({ message, running, busy, onChange }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(message.text)
  const area = useRef(null)
  const steerable = canSteer(message)
  const blocked = steerable ? steerBlocked(running) : null
  const blockedId = `queue-blocked-${message.id}`
  const badge = t(message.placement === 'steering' ? 'msg.steering' : 'msg.queue')

  const save = async () => {
    if (busy || draft.trim().length === 0) return
    if (await onChange(message, 'edit', draft)) setEditing(false)
  }

  const cancel = () => {
    setEditing(false)
    setDraft(message.text)
  }

  if (editing) {
    return (
      <li class="queue-row queue-row-editing">
        <label class="visually-hidden" for={`queue-edit-${message.id}`}>{t('queue.editLabel')}</label>
        <textarea
          id={`queue-edit-${message.id}`}
          ref={area}
          class="queue-edit"
          rows={3}
          value={draft}
          onInput={(e) => setDraft(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.isComposing || e.keyCode === 229) return
            if (e.key === 'Escape') { e.preventDefault(); cancel(); return }
            if (e.key === 'Enter' && e.metaKey !== e.ctrlKey && !e.shiftKey && !e.altKey) {
              e.preventDefault()
              void save()
            }
          }}
        />
        <div class="queue-actions queue-actions-2">
          <button type="button" class="btn btn-small btn-ghost" onClick={cancel}>{t('queue.cancel')}</button>
          <button
            type="button"
            class="btn btn-small btn-primary"
            disabled={busy || draft.trim().length === 0}
            onClick={save}
          >{t('queue.save')}</button>
        </div>
      </li>
    )
  }

  return (
    <li class="queue-row queue-row-view">
      <span class="badge badge-quiet">{badge}</span>
      {message.text ? <p class="user-text">{message.text}</p> : null}
      {message.attachments > 0 ? <span class="muted small">{t('msg.pendingAttachments', { count: message.attachments })}</span> : null}
      <div class={steerable ? 'queue-actions' : 'queue-actions queue-actions-2'}>
        {steerable ? (
          <button
            type="button"
            class="btn btn-small btn-primary"
            disabled={busy || blocked !== null}
            aria-describedby={blocked ? blockedId : undefined}
            onClick={() => onChange(message, 'steer')}
          ><Icon name="steer" size={18} /><span class="queue-label">{t('queue.steer')}</span></button>
        ) : null}
        <button
          type="button"
          class="btn btn-small btn-ghost"
          disabled={busy || !editable(message)}
          onClick={() => { setDraft(message.text); setEditing(true) }}
        ><Icon name="edit" size={18} /><span class="queue-label">{t('queue.edit')}</span></button>
        <button type="button" class="btn btn-small btn-ghost" disabled={busy} onClick={() => onChange(message, 'remove')}>
          <Icon name="trash" size={18} /><span class="queue-label">{t('queue.remove')}</span>
        </button>
      </div>
      {blocked ? <p class="muted small queue-note" id={blockedId}>{t(blocked)}</p> : null}
    </li>
  )
}

export function QueueList({ sessionId, messages, running, placement = 'queued' }) {
  const [busy, setBusy] = useState(false)
  if (messages.length === 0) return null

  // Resolves true when DSH accepted the change.
  const onChange = async (message, action, text) => {
    setBusy(true)
    try {
      const feed = feedOf(sessionId)
      const previous = feed.activity
      const activity = await changeQueue(api, sessionPath, sessionId, message.id, action, text)
      if (activity && feed.activity === previous) update(() => { feed.activity = activity })
      return true
    } catch (error) {
      toast(t('queue.failed', { error: error.message }), { tone: 'error' })
      return false
    } finally {
      setBusy(false)
    }
  }

  const label = t(placement === 'steering' ? 'msg.steering' : 'msg.queue')
  return (
    <ul class={`list pending-messages pending-messages-${placement} queue-list`} aria-label={label}>
      {messages.map((message) => (
        <QueueRow key={message.id} message={message} running={running} busy={busy} onChange={onChange} />
      ))}
    </ul>
  )
}
