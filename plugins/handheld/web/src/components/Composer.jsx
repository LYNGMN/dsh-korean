// Multi-line message input. Drafts survive reloads per session.
import { useEffect, useRef, useState } from 'preact/hooks'
import { api, sessionPath } from '../api.js'
import { feedOf, toast, update } from '../store.js'
import { storageGet, storageSet } from '../lib/util.js'
import { sendsOnEnter } from '../lib/enter-keys.js'
import { radioProps } from '../lib/radio.js'
import { Icon } from './Icon.jsx'
import { speechLang, t } from '../lib/i18n.js'
import { commandNameOf, matchingCommands } from '../lib/commands.js'
import { Sheet } from './Sheet.jsx'

export const BUSY_ENTER_STORAGE = 'busy-enter'
const MODES = ['queue', 'steer']
const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition ?? window.webkitSpeechRecognition : undefined
export const voiceSupported = () => Boolean(Recognition)

function useVoice(onText) {
  const [listening, setListening] = useState(false)
  const rec = useRef(null)
  useEffect(() => () => rec.current?.abort(), [])
  const toggle = (base) => {
    if (listening) {
      rec.current?.stop()
      return
    }
    const r = new Recognition()
    r.lang = speechLang()
    r.interimResults = true
    r.continuous = true
    r.onresult = (event) => {
      let heard = ''
      for (const result of event.results) heard += result[0].transcript
      const glue = base && !/\s$/.test(base) ? ' ' : ''
      onText(base + glue + heard.trim())
    }
    r.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') toast(t('voice.denied'), { tone: 'error' })
      else if (event.error !== 'aborted' && event.error !== 'no-speech') toast(t('voice.failed'), { tone: 'error' })
    }
    r.onend = () => setListening(false)
    rec.current = r
    r.start()
    setListening(true)
  }
  return { listening, toggle }
}

/** Slash commands DSH accepts in this session; empty until loaded or when DSH has none. */
function useCommands(sessionId) {
  const [commands, setCommands] = useState([])
  useEffect(() => {
    let alive = true
    api(`${sessionPath(sessionId)}/commands`).then((r) => { if (alive) setCommands(r.items) }).catch(() => {})
    return () => { alive = false }
  }, [sessionId])
  return commands
}

function CommandRows({ commands, onPick }) {
  return (
    <ul class="list cmd-list">
      {commands.map((c) => (
        <li key={c.name}>
          <button type="button" class="row" data-qa-multiline onClick={() => onPick(c)}>
            <span class="row-main">
              <span class="cmd-name one-line">/{c.name}{c.hint ? <span class="cmd-hint"> {c.hint}</span> : null}</span>
              {c.description ? <span class="row-meta cmd-desc">{c.description}</span> : null}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function Composer({ sessionId, running, fill = null }) {
  const draftKey = `draft:${sessionId}`
  const [text, setText] = useState(() => storageGet(draftKey, ''))
  const [mode, setMode] = useState(() => storageGet(BUSY_ENTER_STORAGE, 'queue'))
  const [sending, setSending] = useState(false)
  const inFlight = useRef(false)
  const composing = useRef(false)
  const sendAfterCompose = useRef(null)
  const area = useRef(null)
  const voice = useVoice((value) => setText(value))
  const commands = useCommands(sessionId)
  const [browsing, setBrowsing] = useState(false)
  const suggestions = matchingCommands(text, commands)
  // A picked command goes into the box, never straight to DSH: it runs when the person sends it.
  const pickCommand = (command) => {
    setBrowsing(false)
    setText(`/${command.name} `)
    setTimeout(() => area.current?.focus(), 0)
  }

  // A request from the stage sheet goes after what the person already typed. Sending stays with the person.
  useEffect(() => {
    if (!fill) return
    setText((prev) => (prev.trim() ? `${prev.replace(/\s+$/, '')}\n${fill.text}` : fill.text))
    setTimeout(() => area.current?.focus(), 0)
  }, [fill?.n])

  useEffect(() => {
    const timer = setTimeout(() => storageSet(draftKey, text), 300)
    return () => clearTimeout(timer)
  }, [text, draftKey])

  useEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    const borders = el.offsetHeight - el.clientHeight
    el.style.height = `${String(Math.min(el.scrollHeight + borders, Math.round(window.innerHeight * 0.4)))}px`
  }, [text])

  const send = async (chosen = mode) => {
    // A Korean syllable still being composed is not in the value yet: wait for it.
    if (composing.current) {
      sendAfterCompose.current = chosen
      return
    }
    const value = (area.current?.value ?? text).trim()
    // Prevent a duplicate submission before the button's disabled state renders.
    if (!value || inFlight.current) return
    inFlight.current = true
    setSending(true)
    try {
      // A line that starts with a command DSH listed runs as that command; anything else is a message.
      const command = commandNameOf(value, commands)
      const ran = command ? await api(`${sessionPath(sessionId)}/command`, { method: 'POST', body: { line: value } }) : null
      if (ran?.ran) toast(ran.text ? ran.text.slice(0, 200) : t(ran.ok ? 'cmd.ran' : 'cmd.failed', { line: `/${command}` }), ran.ok ? {} : { tone: 'error' })
      else {
        const feed = feedOf(sessionId)
        const previous = feed.activity
        const { activity } = await api(sessionPath(sessionId) + '/prompt', {
          method: 'POST',
          body: { text: value, mode: running ? chosen : 'queue', requestId: crypto.randomUUID() },
        })
        if (activity && feed.activity === previous) update(() => { feed.activity = activity })
      }
      // Keep anything typed while the request was in flight.
      if ((area.current?.value ?? '').trim() === value) {
        setText('')
        storageSet(draftKey, '')
      }
    } catch (error) {
      toast(t('sendFailed', { error: error.message }), { tone: 'error' })
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  const onKeyDown = (event) => {
    if (!sendsOnEnter(event, composing.current)) return
    event.preventDefault()
    void send(mode)
  }

  return (
    <form class="composer" onSubmit={(e) => { e.preventDefault(); void send(mode) }}>
      {running ? (
        <div class="mode" style={{ '--i': MODES.indexOf(mode) }} role="radiogroup" aria-label={t('mode.label')}>
          <span class="seg-thumb" aria-hidden="true" />
          {MODES.map((value) => (
            <button key={value} type="button" data-qa-multiline {...radioProps(MODES, mode, setMode, value)} class={`mode-btn${mode === value ? ' on' : ''}`}>
              <span class="mode-name">{t(`mode.${value}`)}</span>
              <span class="mode-hint">{t(`mode.${value}Hint`)}</span>
            </button>
          ))}
        </div>
      ) : null}
      {suggestions.length > 0 ? (
        <section class="cmd-suggest" aria-label={t('cmd.title')}>
          <CommandRows commands={suggestions} onPick={pickCommand} />
        </section>
      ) : null}
      <div class="composer-row">
        {commands.length > 0 ? (
          <button type="button" class="icon-btn round" aria-label={t('cmd.title')} aria-haspopup="dialog" onClick={() => setBrowsing(true)}>
            <Icon name="command" />
          </button>
        ) : null}
        <label class="visually-hidden" for="composer-input">{t('composer.label')}</label>
        <textarea
          id="composer-input"
          ref={area}
          rows={1}
          value={text}
          placeholder={t('composer.placeholder')}
          enterKeyHint="enter"
          autocomplete="off"
          onInput={(e) => setText(e.currentTarget.value)}
          onKeyDown={onKeyDown}
          oncompositionstart={() => { composing.current = true }}
          oncompositionend={(e) => {
            composing.current = false
            setText(e.currentTarget.value)
            const chosen = sendAfterCompose.current
            if (chosen) {
              sendAfterCompose.current = null
              setTimeout(() => void send(chosen), 0)
            }
          }}
        />
        {voiceSupported() ? (
          <button type="button" class={`icon-btn round${voice.listening ? ' listening' : ''}`} aria-pressed={voice.listening} aria-label={voice.listening ? t('voice.stop') : t('voice.start')} onClick={() => voice.toggle(text)}>
            <Icon name={voice.listening ? 'stop' : 'mic'} />
          </button>
        ) : null}
        <button type="submit" class="icon-btn round primary" aria-label={t('send')} disabled={sending || text.trim().length === 0}>
          {sending ? <span class="spinner light" aria-hidden="true" /> : <Icon name="send" />}
        </button>
      </div>
      {browsing ? (
        <Sheet title={t('cmd.title')} onClose={() => setBrowsing(false)}>
          <p class="muted small">{t('cmd.note')}</p>
          <CommandRows commands={commands} onPick={pickCommand} />
        </Sheet>
      ) : null}
    </form>
  )
}
