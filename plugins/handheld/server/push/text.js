// Notification wording in the language chosen on the phone (settings.lang).
export const LANGS = ['ko', 'en', 'ja', 'zh-CN', 'zh-TW', 'es', 'fr', 'de', 'ru', 'pt']
export const DEFAULT_LANG = 'ko'

const TEXT = {
  ko: {
    session: '세션', tool: '도구',
    approval: '승인 요청 · {session}', approvalBody: '{tool} 실행 승인이 필요합니다',
    question: '질문 · {session}', questionBody: '답이 필요합니다',
    review: '계획 검토 · {session}', reviewBody: '계획을 검토해 주세요',
    turnEnd: '작업 끝 · {session}', turnEndBody: '답변이 끝났습니다',
    test: '알림이 잘 옵니다',
    reject: '거부', allow: '허용', allowed: '허용했습니다', rejected: '거부했습니다',
    gone: '이미 답한 요청입니다', failed: '답하지 못했습니다. 앱에서 확인해 주세요.',
  },
  en: {
    session: 'Session', tool: 'Tool',
    approval: 'Approval request · {session}', approvalBody: '{tool} needs your permission to run',
    question: 'Question · {session}', questionBody: 'An answer is needed',
    review: 'Plan review · {session}', reviewBody: 'A plan needs your review',
    turnEnd: 'Work finished · {session}', turnEndBody: 'The reply is complete',
    test: 'Notifications are working',
    reject: 'Deny', allow: 'Allow', allowed: 'Allowed', rejected: 'Denied',
    gone: 'This request was already answered', failed: 'Could not answer. Check in the app.',
  },
  ja: {
    session: 'セッション', tool: 'ツール',
    approval: '承認リクエスト · {session}', approvalBody: '{tool} の実行には許可が必要です',
    question: '質問 · {session}', questionBody: '回答が必要です',
    review: 'プランのレビュー · {session}', reviewBody: 'プランを確認してください',
    turnEnd: '作業完了 · {session}', turnEndBody: '返信が完了しました',
    test: '通知は正常に届いています',
    reject: '拒否', allow: '許可', allowed: '許可しました', rejected: '拒否しました',
    gone: 'すでに回答済みのリクエストです', failed: '回答できませんでした。アプリで確認してください。',
  },
  'zh-CN': {
    session: '会话', tool: '工具',
    approval: '审批请求 · {session}', approvalBody: '运行 {tool} 需要你的许可',
    question: '提问 · {session}', questionBody: '需要你的回答',
    review: '计划审阅 · {session}', reviewBody: '请审阅计划',
    turnEnd: '工作完成 · {session}', turnEndBody: '回复已完成',
    test: '通知工作正常',
    reject: '拒绝', allow: '允许', allowed: '已允许', rejected: '已拒绝',
    gone: '该请求已被回答', failed: '未能回答，请在应用中查看。',
  },
  'zh-TW': {
    session: '工作階段', tool: '工具',
    approval: '核准要求 · {session}', approvalBody: '執行 {tool} 需要你的許可',
    question: '提問 · {session}', questionBody: '需要你的回答',
    review: '計畫審閱 · {session}', reviewBody: '請審閱計畫',
    turnEnd: '工作完成 · {session}', turnEndBody: '回覆已完成',
    test: '通知運作正常',
    reject: '拒絕', allow: '允許', allowed: '已允許', rejected: '已拒絕',
    gone: '這個要求已經回答過了', failed: '無法回答，請在 App 中查看。',
  },
  es: {
    session: 'Sesión', tool: 'Herramienta',
    approval: 'Solicitud de aprobación · {session}', approvalBody: '{tool} necesita tu permiso para ejecutarse',
    question: 'Pregunta · {session}', questionBody: 'Se necesita tu respuesta',
    review: 'Revisión del plan · {session}', reviewBody: 'Un plan necesita tu revisión',
    turnEnd: 'Trabajo terminado · {session}', turnEndBody: 'La respuesta está lista',
    test: 'Las notificaciones funcionan',
    reject: 'Denegar', allow: 'Permitir', allowed: 'Permitido', rejected: 'Denegado',
    gone: 'Esta solicitud ya fue respondida', failed: 'No se pudo responder. Revísalo en la app.',
  },
  fr: {
    session: 'Session', tool: 'Outil',
    approval: 'Demande d’approbation · {session}', approvalBody: '{tool} nécessite votre permission pour s’exécuter',
    question: 'Question · {session}', questionBody: 'Une réponse est nécessaire',
    review: 'Revue du plan · {session}', reviewBody: 'Un plan doit être vérifié',
    turnEnd: 'Travail terminé · {session}', turnEndBody: 'La réponse est complète',
    test: 'Les notifications fonctionnent',
    reject: 'Refuser', allow: 'Autoriser', allowed: 'Autorisé', rejected: 'Refusé',
    gone: 'Cette demande a déjà reçu une réponse', failed: 'Impossible de répondre. Vérifiez dans l’application.',
  },
  de: {
    session: 'Sitzung', tool: 'Tool',
    approval: 'Freigabeanfrage · {session}', approvalBody: '{tool} benötigt deine Erlaubnis zum Ausführen',
    question: 'Frage · {session}', questionBody: 'Eine Antwort wird benötigt',
    review: 'Planprüfung · {session}', reviewBody: 'Ein Plan wartet auf deine Prüfung',
    turnEnd: 'Arbeit abgeschlossen · {session}', turnEndBody: 'Die Antwort ist fertig',
    test: 'Benachrichtigungen funktionieren',
    reject: 'Ablehnen', allow: 'Erlauben', allowed: 'Erlaubt', rejected: 'Abgelehnt',
    gone: 'Diese Anfrage wurde bereits beantwortet', failed: 'Antwort fehlgeschlagen. Bitte in der App prüfen.',
  },
  ru: {
    session: 'Сессия', tool: 'Инструмент',
    approval: 'Запрос подтверждения · {session}', approvalBody: '{tool} требует разрешения на запуск',
    question: 'Вопрос · {session}', questionBody: 'Нужен ваш ответ',
    review: 'Проверка плана · {session}', reviewBody: 'План ожидает проверки',
    turnEnd: 'Работа завершена · {session}', turnEndBody: 'Ответ готов',
    test: 'Уведомления работают',
    reject: 'Отклонить', allow: 'Разрешить', allowed: 'Разрешено', rejected: 'Отклонено',
    gone: 'На этот запрос уже дан ответ', failed: 'Не удалось ответить. Проверьте в приложении.',
  },
  pt: {
    session: 'Sessão', tool: 'Ferramenta',
    approval: 'Pedido de aprovação · {session}', approvalBody: '{tool} precisa de permissão para executar',
    question: 'Pergunta · {session}', questionBody: 'Uma resposta é necessária',
    review: 'Revisão do plano · {session}', reviewBody: 'Um plano precisa de sua revisão',
    turnEnd: 'Trabalho concluído · {session}', turnEndBody: 'A resposta está pronta',
    test: 'As notificações estão funcionando',
    reject: 'Negar', allow: 'Permitir', allowed: 'Permitido', rejected: 'Negado',
    gone: 'Esta solicitação já foi respondida', failed: 'Não foi possível responder. Confira no app.',
  },
}

const normalizeLang = (lang) => {
  if (typeof lang !== 'string') return lang
  if (lang === 'zh' || lang === 'zh_CN') return 'zh-CN'
  if (lang === 'zh_TW' || lang === 'zh-HK' || lang === 'zh-MO') return 'zh-TW'
  const base = lang.split(/[-_]/)[0].toLowerCase()
  return TEXT[lang] ? lang : (TEXT[base] ? base : lang)
}
const table = (lang) => TEXT[normalizeLang(lang)] ?? TEXT[DEFAULT_LANG]
const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '')

function reasonIn(note, lang) {
  const own = note.reasons?.[lang] ?? note.reasons?.[lang.split('-')[0]]
  return typeof own === 'string' && own ? own : note.reason
}

/** Title and body of the notification for one hub note. */
export function noteText(note, lang) {
  const text = table(lang)
  const session = note.session || text.session
  if (note.kind === 'approval') {
    const tool = note.tool || text.tool
    const reason = reasonIn(note, lang)
    return { title: fill(text.approval, { session }), body: reason ? `${tool}: ${reason}` : fill(text.approvalBody, { tool }) }
  }
  if (note.kind === 'question') {
    if (note.review) return { title: fill(text.review, { session }), body: note.plan || text.reviewBody }
    return { title: fill(text.question, { session }), body: note.question || text.questionBody }
  }
  return { title: fill(text.turnEnd, { session }), body: text.turnEndBody }
}

/** Words the service worker needs for the notification's own buttons and their result. */
export function actionTexts(lang) {
  const { reject, allow, allowed, rejected, gone, failed } = table(lang)
  return { reject, allow, allowed, rejected, gone, failed }
}

export const testText = (lang) => table(lang).test
