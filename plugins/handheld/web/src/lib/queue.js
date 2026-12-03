// Waiting messages ("queued" and "steering" in DSH) the phone can steer, edit or remove.

/** Messages waiting for the next turn; these can be steered, edited or removed. */
export function queuedOf(messages) {
  return messages.filter((item) => item.placement === 'queued')
}

/** Messages marked to steer into the running turn; still editable or removable until DSH picks them up. */
export function steeringOf(messages) {
  return messages.filter((item) => item.placement === 'steering')
}

/** Only queued items need a steer button; steering items are already marked to steer. */
export function canSteer(message) {
  return message.placement === 'queued'
}

/** An attachment-only or non-text message has nothing to edit here (DSH edits text only). */
export function editable(message) {
  return message.text.trim().length > 0 && message.attachments === 0
}

/** Steering needs a running agent; the reason is shown instead of hiding the button. */
export function steerBlocked(running) {
  return running ? null : 'queue.steerOff'
}

/** Ask the gateway to change one waiting message; resolves to the fresh activity when it has one. */
export async function changeQueue(api, sessionPath, sessionId, itemId, action, text) {
  const result = await api(`${sessionPath(sessionId)}/queue/${encodeURIComponent(itemId)}`, {
    method: 'POST',
    body: text === undefined ? { action } : { action, text },
  })
  return result.activity ?? null
}
