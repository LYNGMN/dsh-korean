import { t } from '../lib/i18n.js'

export function Reasoning({ text }) {
  return text ? (
    <details class="reasoning">
      <summary>{t('reasoning.title')}</summary>
      <p class="reasoning-text">{text}</p>
    </details>
  ) : null
}
