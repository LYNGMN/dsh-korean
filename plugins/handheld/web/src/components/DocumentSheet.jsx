import { useEffect, useState } from 'preact/hooks'
import { api, sessionPath } from '../api.js'
import { Markdown } from '../lib/markdown.jsx'
import { t } from '../lib/i18n.js'
import { Sheet } from './Sheet.jsx'

const ERRORS = {
  'document/missing': 'document.missing',
  'document/outside': 'document.outside',
  'document/large': 'document.large',
}

export function DocumentSheet({ document, onClose }) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    let active = true
    api(sessionPath(document.sessionId) + '/document', { method: 'POST', body: { href: document.href } })
      .then(({ text }) => { if (active) setResult({ text }) })
      .catch((error) => { if (active) setResult({ error: ERRORS[error.code] ?? 'document.failed' }) })
    return () => { active = false }
  }, [document])
  return (
    <Sheet title={document.label} labelId="document-sheet-title" onClose={onClose} full>
      {result === null ? <p role="status">{t('loading')}</p> : result.error ? (
        <p role="alert">{t(result.error)}</p>
      ) : <Markdown text={result.text} />}
    </Sheet>
  )
}
