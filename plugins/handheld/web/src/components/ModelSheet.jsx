import { useEffect, useRef, useState } from 'preact/hooks'
import { api, sessionPath } from '../api.js'
import { Sheet } from './Sheet.jsx'
import { Icon } from './Icon.jsx'
import { t } from '../lib/i18n.js'

export function ModelSheet({ sessionId, onClose }) {
  const path = sessionPath(sessionId) + '/model'
  const [catalog, setCatalog] = useState(null)
  const [failed, setFailed] = useState(false)
  const [reload, setReload] = useState(0)
  const [saving, setSaving] = useState(false)
  const [selectionFailed, setSelectionFailed] = useState(false)
  const selecting = useRef(false)

  useEffect(() => {
    let mounted = true
    api(path).then((value) => { if (mounted) setCatalog(value) })
      .catch(() => { if (mounted) setFailed(true) })
    return () => { mounted = false }
  }, [path, reload])

  const choose = async (provider, model) => {
    if (selecting.current) return
    selecting.current = true
    setSaving(true)
    setSelectionFailed(false)
    try {
      const { current } = await api(path, { method: 'POST', body: { provider, model } })
      setCatalog({ ...catalog, current })
    } catch {
      setSelectionFailed(true)
    } finally {
      selecting.current = false
      setSaving(false)
    }
  }

  const group = catalog?.groups.find((entry) => entry.id === catalog.current?.provider)
  const current = group?.models.find((entry) => entry.id === catalog.current?.model)?.name ?? catalog?.current?.model
  return (
    <Sheet title={t('model.title')} onClose={onClose} labelId="chat-model-title">
      {failed ? (
        <div>
          <p class="muted">{t('model.loadFailed')}</p>
          <button type="button" class="btn btn-ghost" onClick={() => { setFailed(false); setReload(reload + 1) }}>{t('retry')}</button>
        </div>
      ) : catalog === null ? <p class="muted">{t('loading')}</p> : (
        <section aria-busy={saving}>
          <p class="muted small">{t('model.defaultNote')}</p>
          <p class="muted model-current" role="status">{current ? t('model.current', { model: current }) : null}</p>
          {selectionFailed ? <p class="model-error" role="alert">{t('model.failed')}</p> : null}
          {catalog.groups.length === 0 ? <p class="muted">{t('model.empty')}</p> : null}
          {catalog.groups.map((provider) => (
            <section key={provider.id} class="model-group">
              <h3 class="one-line" title={provider.name}>{provider.name}</h3>
              <ul class="list">
                {provider.models.map((model) => {
                  const selected = catalog.current?.provider === provider.id && catalog.current?.model === model.id
                  return (
                    <li key={model.id}>
                      <button type="button" class="row model-option" aria-pressed={selected} disabled={saving}
                        onClick={() => { if (!selected) void choose(provider.id, model.id) }}>
                        <span class="row-title one-line" title={model.name}>{model.name}</span>
                        {selected ? <Icon name="check" size={16} /> : null}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </section>
      )}
    </Sheet>
  )
}
