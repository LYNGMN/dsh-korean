import { toast } from '../store.js'
import { t } from './i18n.js'

// For browsers that refuse the clipboard API (older WebViews, some in-app browsers).
function copyBySelection(text) {
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'
  // Inside an open sheet only the sheet can take focus.
  const host = document.querySelector('dialog[open]') ?? document.body
  host.append(area)
  try {
    area.select()
    return document.execCommand('copy')
  } finally {
    area.remove()
  }
}

export async function copyText(text, opener) {
  let done = false
  try {
    await navigator.clipboard.writeText(text)
    done = true
  } catch {
    try { done = copyBySelection(text) } catch { done = false }
    opener?.focus({ preventScroll: true })
  }
  if (done) toast(t('copy.done'))
  else toast(t('copy.failed'), { tone: 'error' })
}
