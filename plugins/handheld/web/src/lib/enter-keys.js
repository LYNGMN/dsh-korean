// Plain Enter and virtual keyboard line breaks belong to the textarea.
export function sendsOnEnter(event, composing) {
  return event.key === 'Enter' && event.metaKey !== event.ctrlKey
    && !event.shiftKey && !event.altKey && !event.repeat
    && !composing && !event.isComposing && event.keyCode !== 229
}
