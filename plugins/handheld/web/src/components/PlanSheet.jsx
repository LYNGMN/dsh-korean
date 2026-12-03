import { Sheet } from './Sheet.jsx'
import { Markdown } from '../lib/markdown.jsx'
import { t } from '../lib/i18n.js'

const STATUS_LABEL = { completed: 'plan.done', in_progress: 'plan.doing', pending: 'plan.todo' }

export function PlanSheet({ sessionId, markdown, todos, onClose }) {
  return (
    <Sheet title={t('review.plan')} onClose={onClose} labelId="chat-plan-title">
      {markdown ? <div class="plan-document"><Markdown text={markdown} sessionId={sessionId} /></div> : null}
      {todos.length > 0 ? (
        <section class="plan-checklist" aria-labelledby="chat-plan-checklist">
          <h3 id="chat-plan-checklist">{t('plan.checklist')}</h3>
          <ul class="list">
            {todos.map(({ content, status }, index) => (
              <li key={index} class="plan-checklist-item">
                <span class="badge badge-quiet">{t(STATUS_LABEL[status] ?? 'plan.todo')}</span>
                <span>{content}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Sheet>
  )
}
