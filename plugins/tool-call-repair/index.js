/**
 * Tool call repair for DSH.
 *
 * 1. Repair: when the model finishes a tool call, the finished tool-call block
 *    (`llm/stream` `block-end`) is checked against that tool's schema from the
 *    same request, and only certain mistakes are fixed (see repair.js). The
 *    host logs, shows, reviews, runs and replays the fixed block, so the record
 *    and what ran never differ, and the conversation stops teaching the broken
 *    shape. Real values the model left out are never made up.
 * 2. Error hints: a call that still fails on its arguments gets a concrete fix
 *    appended (required fields, what was sent, what is missing); the same
 *    mistake twice in a row gets a firmer one.
 * 3. Learning: repairs and failures are counted by tool and field (never
 *    values) in $DSH_HOME/dsh-tool-arg-hints/stats.json. At start, mistakes
 *    seen at least `learnThreshold` times become short prompt rules.
 *    `/tool-repairs` shows the record; `/tool-repairs reset` clears it.
 *
 * Nothing is approved or run by this plugin, and commands are never changed.
 */
import { randomUUID } from 'node:crypto'
import {
  FALLBACK_ORDER,
  SECTION_NAME,
  SECTION_OFFSET,
  classify,
  errorText,
  hintFor,
  mistakeKey,
  normalizeConfig,
  promptText,
  withHint
} from './core.js'
import { createText, registerLocalized } from './host-locale.js'
import { FIX_THRESHOLD, buildFixPrompt, createStore, diagnoseFindings, learnedRules, sentKeysOf, tally } from './learn.js'
import { repairBlock, schemaFor } from './repair.js'

export const name = 'tool-arg-hints'

/** The prompt registry; the model stream and tool events need no service. */
export const inject = ['systemPrompt']

/** Order right after the host's bash section, with a fixed fallback. */
function sectionOrder(systemPrompt) {
  const base = systemPrompt.getSectionOrder?.('TOOL_BASH')
  return Number.isFinite(base) ? base + SECTION_OFFSET : FALLBACK_ORDER
}

/**
 * Pass every chunk through, replacing only a finished tool-call block that
 * needs repair. The host builds the message from `block-end` blocks, so the
 * streamed deltas may stay as the model wrote them.
 */
function rawSentKeys(raw) {
  if (typeof raw !== 'string') return []
  try {
    return sentKeysOf(JSON.parse(raw))
  } catch {
    return []
  }
}

async function* repairStream(tools, next, onRepair, seenSchemas) {
  if (Array.isArray(tools) && seenSchemas !== undefined) {
    for (const tool of tools) {
      if (typeof tool?.name === 'string' && tool.parameters !== undefined) {
        seenSchemas.set(tool.name, tool.parameters)
      }
    }
  }
  for await (const chunk of next()) {
    if (chunk !== null && typeof chunk === 'object' && chunk.type === 'block-end') {
      const repaired = repairBlock(chunk.block, tools)
      if (repaired !== undefined) {
        onRepair?.(repaired.block.name, repaired.changes, { sentKeys: rawSentKeys(chunk.block.arguments) })
        yield { ...chunk, block: repaired.block }
        continue
      }
    }
    yield chunk
  }
}

/** Calls without an agent share one bucket for repeat counting. */
const NO_AGENT = {}

/**
 * Count the same mistake made by the same agent with the same tool:
 * both consecutive repeats (reset on success) and session-wide totals.
 */
function createRepeats() {
  const byAgent = new WeakMap()
  const totalsByAgent = new WeakMap()
  return {
    observe(exec, codes) {
      const agent = exec?.agent ?? NO_AGENT
      const tool = String(exec?.name ?? '')
      let tools = byAgent.get(agent)
      if (tools === undefined) {
        tools = new Map()
        byAgent.set(agent, tools)
      }
      if (codes === undefined) {
        tools.delete(tool)
        return { consecutive: 0, sessionTotal: 0 }
      }
      const key = mistakeKey(exec, codes)
      const last = tools.get(tool)
      const consecutive = last?.key === key ? last.count + 1 : 1
      tools.set(tool, { key, count: consecutive })

      let totals = totalsByAgent.get(agent)
      if (totals === undefined) {
        totals = new Map()
        totalsByAgent.set(agent, totals)
      }
      const sessionTotal = (totals.get(key) ?? 0) + 1
      totals.set(key, sessionTotal)
      return { consecutive, sessionTotal }
    }
  }
}

/** Append the fix to a failed result and record the mistake; pass everything else through. */
async function addHint(exec, result, next, { hints = true, repeats, store, resolveSchema } = {}) {
  const decision = await next()
  if (result?.isError !== true) {
    repeats?.observe(exec, undefined)
    return decision
  }
  const codes = classify(exec, result)
  if (codes === undefined) return decision
  const observed = repeats?.observe(exec, codes)
  const consecutive = observed?.consecutive ?? 1
  const sessionTotal = observed?.sessionTotal ?? 1
  store?.record(String(exec?.name ?? 'unknown'), 'failed', codes, {
    sentKeys: sentKeysOf(exec?.arguments),
    pattern: errorText(result)
  })
  if (!hints) return decision
  if (decision === null || typeof decision !== 'object' || decision.kind !== 'accept') return decision
  if (Object.hasOwn(decision, 'value')) return decision
  const hint = hintFor(exec, result, consecutive, { schema: resolveSchema?.(exec), sessionTotal })
  if (hint === undefined) return decision
  const content = withHint(decision.content ?? result.content, hint)
  if (content === undefined) return decision
  return { ...decision, content }
}

const TEXT = {
  en: {
    commandDescription: 'Show tool calls this plugin repaired or saw fail, learned rules, and code-fix prompts',
    commandHint: '[prompt|fix|reset]',
    off: 'Recording is off (learn: false in this plugin\'s settings).',
    title: 'Tool call repair, last {days} days',
    repaired: 'Repaired automatically: {count}',
    failed: 'Failed on arguments: {count}',
    nothing: 'Nothing yet.',
    active: 'Rules the AI gets now (learned at start):',
    pending: 'Rules for the next start (mistakes seen {threshold}+ times):',
    none: '(none)',
    codeFixes: 'Needs a real code or schema fix (not just a prompt rule):',
    modelHabits: 'Model habits, no code fix (the automatic repair, error hints and rules keep them down):',
    onlyModel: 'Nothing a code fix can remove. These are model habits on built-in DSH tools; another model or a fix on the provider side removes them:',
    fixHint: 'Run /tool-repairs fix to ask the agent here to fix these directly, or /tool-repairs prompt to copy the instructions.',
    nothingToFix: 'Nothing needs a code fix yet (no uncategorized errors or repeated workarounds above threshold).',
    fixStarted: 'Sent {count} diagnostic finding(s) to this chat to investigate and fix directly.',
    fixManual: 'Could not start an agent turn here. Copy this fix prompt into a coding session:',
    fixFailed: 'Could not start the fix turn: {message}',
    file: 'Record: {file}',
    resetHint: '/tool-repairs reset clears the record. Rules leave the prompt at the next start.',
    resetDone: 'Cleared the record. Learned rules leave the prompt at the next start.',
    unknownArg: 'Unknown option "{arg}". Use /tool-repairs, /tool-repairs prompt, /tool-repairs fix, or /tool-repairs reset.',
    statuses: {
      uncategorized: 'uncategorized',
      'recurring-failure': 'recurring failure',
      'workaround-heavy': 'frequent auto-repair'
    },
    labels: {
      'description-filled': 'description filled',
      'description-from-justification': 'justification moved to description',
      'justification-dropped': 'justification removed',
      'justification-lone': 'justification without sandbox_permissions',
      'justification-missing': 'justification missing',
      'justification-empty': 'empty justification',
      'escalation-not-wider': 'unnecessary sandbox_permissions',
      'sandbox-default-dropped': 'default sandbox_permissions removed',
      invalid: 'invalid arguments',
      'parsed:': '{field} parsed from text',
      'dropped:': '{field} removed',
      'missing:': '{field} missing',
      'empty:': '{field} empty',
      'enum:': '{field} invalid option',
      'type:': '{field} wrong type',
      'invalid:': '{field} invalid value',
      'unknown:': '{field} not accepted'
    }
  },
  ko: {
    commandDescription: '복구·실패 기록과 배운 규칙을 보고, 반복 원인의 코드 수정까지 바로 요청해요',
    commandHint: '[prompt|fix|reset]',
    off: '기록이 꺼져 있어요(플러그인 설정 learn: false).',
    title: '도구 호출 복구 기록 (최근 {days}일)',
    repaired: '자동으로 고친 호출 {count}건',
    failed: '인자 오류로 실패한 호출 {count}건',
    nothing: '아직 없어요.',
    active: '지금 AI에게 주는 규칙 (DSH를 켤 때 배운 것):',
    pending: '다음에 켤 때 적용될 규칙 ({threshold}번 이상 반복된 실수):',
    none: '(없음)',
    codeFixes: '프롬프트 임시 대응을 넘어 코드·스키마를 직접 고쳐야 할 항목:',
    modelHabits: '모델 버릇이라 코드로 못 고치는 항목 (자동 수정·오류 안내·규칙으로 줄이는 중):',
    onlyModel: '코드로 원인을 없앨 항목이 없어요. 아래는 DSH 내장 도구에서 나온 모델 버릇이라, 다른 모델을 쓰거나 모델·공급자 쪽에서 고쳐야 없어져요:',
    fixHint: '이 대화에서 바로 고치려면 /tool-repairs fix, 다른 곳에 옮겨 쓰려면 /tool-repairs prompt를 입력하세요.',
    nothingToFix: '아직 코드·스키마를 직접 고쳐야 할 누적 항목이 없어요.',
    fixStarted: '진단 항목 {count}건의 근본 원인 수정을 이 대화 에이전트에 요청했어요.',
    fixManual: '여기서는 바로 대화를 시작할 수 없어요. 아래 수정 지시문을 코딩 세션에 붙여 넣어 주세요:',
    fixFailed: '수정 요청을 보내지 못했어요: {message}',
    file: '기록 파일: {file}',
    resetHint: '/tool-repairs reset으로 기록을 지워요. 배운 규칙은 다음에 켤 때 빠져요.',
    resetDone: '기록을 지웠어요. 배운 규칙은 다음에 DSH를 켤 때 빠져요.',
    unknownArg: '모르는 옵션 "{arg}"예요. /tool-repairs, /tool-repairs prompt, /tool-repairs fix, /tool-repairs reset을 쓰세요.',
    statuses: {
      uncategorized: '미분류 사각지대',
      'recurring-failure': '반복 실패',
      'workaround-heavy': '임시 복구 반복'
    },
    labels: {
      'description-filled': '설명 채움',
      'description-from-justification': 'justification을 설명으로 옮김',
      'justification-dropped': 'justification 뺌',
      'justification-lone': 'sandbox_permissions 없이 justification만 보냄',
      'justification-missing': 'justification 빠짐',
      'justification-empty': '빈 justification',
      'escalation-not-wider': '불필요한 sandbox_permissions',
      'sandbox-default-dropped': '기본 sandbox_permissions 뺌',
      invalid: '인자 오류',
      'parsed:': '{field} 글자열 풀기',
      'dropped:': '{field} 뺌',
      'missing:': '{field} 빠짐',
      'empty:': '{field} 비어 있음',
      'enum:': '{field} 허용값 아님',
      'type:': '{field} 형식 다름',
      'invalid:': '{field} 값 오류',
      'unknown:': '모르는 칸 {field}'
    }
  },
  zh: {
    commandDescription: '查看修复与失败记录、已学规则，并直接请求代码层面修复重复原因',
    commandHint: '[prompt|fix|reset]',
    off: '记录功能已关闭（插件设置 learn: false）。',
    title: '工具调用修复记录（最近 {days} 天）',
    repaired: '自动修复的调用 {count} 次',
    failed: '因参数错误失败的调用 {count} 次',
    nothing: '暂无记录。',
    active: '当前提供给 AI 的规则（DSH 启动时学习）：',
    pending: '下次启动将生效的规则（重复 {threshold} 次以上）：',
    none: '（无）',
    codeFixes: '需要直接修改代码或模式（而非仅靠提示词规避）的项目：',
    modelHabits: '属于模型习惯无法靠代码消除的项目（正通过自动修复、错误提示与规则缓解）：',
    onlyModel: '没有需要修改代码的项目。以下均为内置 DSH 工具上的模型习惯，更换模型或由模型侧改进方可消除：',
    fixHint: '输入 /tool-repairs fix 可让当前对话的智能体直接修改，或用 /tool-repairs prompt 复制修复指令。',
    nothingToFix: '暂无需要直接修改代码或模式的累计项目。',
    fixStarted: '已将 {count} 项诊断结果发送至当前对话以直接排查并修复根因。',
    fixManual: '无法在此直接发起对话回合。请将以下修复指令粘贴到编程会话中：',
    fixFailed: '未能发送修复请求：{message}',
    file: '记录文件：{file}',
    resetHint: '使用 /tool-repairs reset 清空记录。已学规则将在下次启动时移除。',
    resetDone: '已清空记录。已学规则将在下次启动 DSH 时移除。',
    unknownArg: '未知选项“{arg}”。请使用 /tool-repairs、/tool-repairs prompt、/tool-repairs fix 或 /tool-repairs reset。',
    statuses: {
      uncategorized: '未分类盲区',
      'recurring-failure': '重复失败',
      'workaround-heavy': '频繁临时修复'
    },
    labels: {
      'description-filled': '填充 description',
      'description-from-justification': '将 justification 移至 description',
      'justification-dropped': '移除 justification',
      'justification-lone': '缺少 sandbox_permissions 仅发送 justification',
      'justification-missing': '缺少 justification',
      'justification-empty': '空 justification',
      'escalation-not-wider': '多余的 sandbox_permissions',
      'sandbox-default-dropped': '移除默认 sandbox_permissions',
      invalid: '参数错误',
      'parsed:': '展开 {field} 字符串',
      'dropped:': '移除 {field}',
      'missing:': '缺少 {field}',
      'empty:': '{field} 为空',
      'enum:': '{field} 非允许值',
      'type:': '{field} 类型不符',
      'invalid:': '{field} 值无效',
      'unknown:': '未知字段 {field}'
    }
  },
  ja: {
    commandDescription: '修復・失敗履歴と学習ルールを表示し、反復原因のコード修正も直接依頼します',
    commandHint: '[prompt|fix|reset]',
    off: '記録は無効になっています（設定 learn: false）。',
    title: 'ツール呼び出し修復履歴（直近 {days} 日）',
    repaired: '自動修復した呼び出し {count} 件',
    failed: '引数エラーで失敗した呼び出し {count} 件',
    nothing: 'まだありません。',
    active: '現在 AI に渡しているルール（起動時に学習）：',
    pending: '次回起動時に適用されるルール（{threshold} 回以上繰り返したミス）：',
    none: '（なし）',
    codeFixes: 'プロンプト回避ではなくコードやスキーマ自体の修正が必要な項目：',
    modelHabits: 'モデルの癖のためコードでは直せない項目（自動修復・エラー案内・ルールで軽減中）：',
    onlyModel: 'コード修正で解消できる項目はありません。以下は DSH 内蔵ツールに対するモデルの癖であり、別モデル利用やプロバイダー側の改善が必要です：',
    fixHint: 'この会話で直接修正を頼むには /tool-repairs fix、他に貼り付けるには /tool-repairs prompt を入力してください。',
    nothingToFix: 'コードやスキーマを直接修正すべき項目はまだありません。',
    fixStarted: '診断項目 {count} 件の根本修正をこの会話のエージェントに依頼しました。',
    fixManual: 'ここでは直接ターンを開始できません。次の修正指示をコーディングセッションに貼り付けてください：',
    fixFailed: '修正依頼を送信できませんでした：{message}',
    file: '記録ファイル：{file}',
    resetHint: '/tool-repairs reset で履歴を消去できます。学習済みルールは次回起動時に外れます。',
    resetDone: '履歴を消去しました。学習済みルールは次回 DSH 起動時に外れます。',
    unknownArg: '不明なオプション「{arg}」です。/tool-repairs、/tool-repairs prompt、/tool-repairs fix、/tool-repairs reset を使ってください。',
    statuses: {
      uncategorized: '未分類の盲点',
      'recurring-failure': '反復失敗',
      'workaround-heavy': '暫定修復の反復'
    },
    labels: {
      'description-filled': 'description を補完',
      'description-from-justification': 'justification を description へ移動',
      'justification-dropped': 'justification を削除',
      'justification-lone': 'sandbox_permissions なしで justification のみ送信',
      'justification-missing': 'justification 欠落',
      'justification-empty': '空の justification',
      'escalation-not-wider': '不要な sandbox_permissions',
      'sandbox-default-dropped': '既定 sandbox_permissions を削除',
      invalid: '引数エラー',
      'parsed:': '{field} 文字列を展開',
      'dropped:': '{field} を削除',
      'missing:': '{field} 欠落',
      'empty:': '{field} が空',
      'enum:': '{field} 許容値外',
      'type:': '{field} 型不一致',
      'invalid:': '{field} 値エラー',
      'unknown:': '未知の項目 {field}'
    }
  },
  es: {
    commandDescription: 'Muestra llamadas reparadas o fallidas, reglas aprendidas y prompts de corrección',
    commandHint: '[prompt|fix|reset]',
    off: 'El registro está desactivado (learn: false).',
    title: 'Reparación de llamadas, últimos {days} días',
    repaired: 'Reparadas automáticamente: {count}',
    failed: 'Fallidas por argumentos: {count}',
    nothing: 'Nada aún.',
    active: 'Reglas actuales para la IA (aprendidas al iniciar):',
    pending: 'Reglas para el próximo inicio (errores vistos {threshold}+ veces):',
    none: '(ninguna)',
    codeFixes: 'Requiere corrección real en código o esquema:',
    modelHabits: 'Hábitos del modelo sin arreglo en código (mitigados con reparación y reglas):',
    onlyModel: 'Nada que corregir en código. Son hábitos del modelo en herramientas integradas de DSH:',
    fixHint: 'Ejecuta /tool-repairs fix para pedir al agente arreglarlo aquí, o /tool-repairs prompt para copiarlo.',
    nothingToFix: 'Aún no hay elementos que requieran corrección en código o esquema.',
    fixStarted: 'Se enviaron {count} hallazgos diagnósticos a este chat para investigarlos y corregirlos.',
    fixManual: 'No se pudo iniciar un turno aquí. Copia este prompt en una sesión de programación:',
    fixFailed: 'No se pudo iniciar la corrección: {message}',
    file: 'Registro: {file}',
    resetHint: '/tool-repairs reset borra el registro. Las reglas salen en el próximo inicio.',
    resetDone: 'Registro borrado. Las reglas aprendidas saldrán al reiniciar DSH.',
    unknownArg: 'Opción desconocida "{arg}". Usa /tool-repairs, prompt, fix o reset.',
    statuses: {
      uncategorized: 'sin clasificar',
      'recurring-failure': 'fallo recurrente',
      'workaround-heavy': 'reparación frecuente'
    },
    labels: {
      'description-filled': 'descripción rellenada',
      'description-from-justification': 'justification movida a description',
      'justification-dropped': 'justification eliminada',
      'justification-lone': 'justification sin sandbox_permissions',
      'justification-missing': 'falta justification',
      'justification-empty': 'justification vacía',
      'escalation-not-wider': 'sandbox_permissions innecesario',
      'sandbox-default-dropped': 'sandbox_permissions por defecto eliminado',
      invalid: 'argumentos inválidos',
      'parsed:': '{field} analizado desde texto',
      'dropped:': '{field} eliminado',
      'missing:': 'falta {field}',
      'empty:': '{field} vacío',
      'enum:': '{field} opción inválida',
      'type:': '{field} tipo incorrecto',
      'invalid:': '{field} valor inválido',
      'unknown:': '{field} no aceptado'
    }
  },
  fr: {
    commandDescription: 'Affiche les appels réparés ou échoués, les règles apprises et les prompts correctifs',
    commandHint: '[prompt|fix|reset]',
    off: 'L’enregistrement est désactivé (learn: false).',
    title: 'Réparation d’appels, {days} derniers jours',
    repaired: 'Réparés automatiquement : {count}',
    failed: 'Échoués sur arguments : {count}',
    nothing: 'Rien pour l’instant.',
    active: 'Règles actives pour l’IA (apprises au démarrage) :',
    pending: 'Règles au prochain démarrage (erreurs vues {threshold}+ fois) :',
    none: '(aucune)',
    codeFixes: 'Nécessite une correction réelle du code ou du schéma :',
    modelHabits: 'Habitudes du modèle (réduites par réparation auto, indices et règles) :',
    onlyModel: 'Rien à corriger dans le code. Ce sont des habitudes du modèle sur les outils DSH :',
    fixHint: 'Lancez /tool-repairs fix pour corriger ici, ou /tool-repairs prompt pour copier les instructions.',
    nothingToFix: 'Rien ne nécessite encore de correction de code ou de schéma.',
    fixStarted: '{count} élément(s) de diagnostic envoyé(s) dans cette discussion pour correction.',
    fixManual: 'Impossible de lancer un tour ici. Copiez ce prompt dans une session de code :',
    fixFailed: 'Impossible de lancer la correction : {message}',
    file: 'Journal : {file}',
    resetHint: '/tool-repairs reset efface le journal. Les règles sortent au prochain démarrage.',
    resetDone: 'Journal effacé. Les règles apprises partiront au prochain lancement.',
    unknownArg: 'Option inconnue « {arg} ». Utilisez /tool-repairs, prompt, fix ou reset.',
    statuses: {
      uncategorized: 'non classé',
      'recurring-failure': 'échec récurrent',
      'workaround-heavy': 'réparation fréquente'
    },
    labels: {
      'description-filled': 'description remplie',
      'description-from-justification': 'justification déplacée vers description',
      'justification-dropped': 'justification supprimée',
      'justification-lone': 'justification sans sandbox_permissions',
      'justification-missing': 'justification manquante',
      'justification-empty': 'justification vide',
      'escalation-not-wider': 'sandbox_permissions inutile',
      'sandbox-default-dropped': 'sandbox_permissions par défaut supprimé',
      invalid: 'arguments invalides',
      'parsed:': '{field} extrait du texte',
      'dropped:': '{field} supprimé',
      'missing:': '{field} manquant',
      'empty:': '{field} vide',
      'enum:': '{field} option invalide',
      'type:': '{field} mauvais type',
      'invalid:': '{field} valeur invalide',
      'unknown:': '{field} refusé'
    }
  },
  de: {
    commandDescription: 'Zeigt reparierte/fehlgeschlagene Aufrufe, gelernte Regeln und Fix-Prompts',
    commandHint: '[prompt|fix|reset]',
    off: 'Aufzeichnung ist aus (learn: false).',
    title: 'Werkzeugaufruf-Reparatur, letzte {days} Tage',
    repaired: 'Automatisch repariert: {count}',
    failed: 'An Argumenten gescheitert: {count}',
    nothing: 'Noch nichts.',
    active: 'Aktive Regeln für die KI (beim Start gelernt):',
    pending: 'Regeln für den nächsten Start ({threshold}+× gesehen):',
    none: '(keine)',
    codeFixes: 'Erfordert echte Code- oder Schema-Korrektur:',
    modelHabits: 'Modellgewohnheiten ohne Code-Fix (durch Reparatur & Regeln gedämpft):',
    onlyModel: 'Nichts im Code zu beheben. Dies sind Modellgewohnheiten bei DSH-Bordmitteln:',
    fixHint: 'Führe /tool-repairs fix zur direkten Behebung aus oder /tool-repairs prompt zum Kopieren.',
    nothingToFix: 'Derzeit nichts für eine Code- oder Schema-Korrektur.',
    fixStarted: '{count} Diagnosepunkt(e) zur direkten Behebung an diesen Chat gesendet.',
    fixManual: 'Konnte hier keinen Zug starten. Kopiere diesen Prompt in eine Coding-Sitzung:',
    fixFailed: 'Fix-Zug konnte nicht gestartet werden: {message}',
    file: 'Protokoll: {file}',
    resetHint: '/tool-repairs reset löscht das Protokoll. Gelernte Regeln entfallen beim nächsten Start.',
    resetDone: 'Protokoll gelöscht. Gelernte Regeln entfallen beim nächsten DSH-Start.',
    unknownArg: 'Unbekannte Option „{arg}“. Nutze /tool-repairs, prompt, fix oder reset.',
    statuses: {
      uncategorized: 'unkategorisiert',
      'recurring-failure': 'wiederkehrender Fehler',
      'workaround-heavy': 'häufige Auto-Reparatur'
    },
    labels: {
      'description-filled': 'description ergänzt',
      'description-from-justification': 'justification nach description verschoben',
      'justification-dropped': 'justification entfernt',
      'justification-lone': 'justification ohne sandbox_permissions',
      'justification-missing': 'justification fehlt',
      'justification-empty': 'leere justification',
      'escalation-not-wider': 'unnötiges sandbox_permissions',
      'sandbox-default-dropped': 'Standard-sandbox_permissions entfernt',
      invalid: 'ungültige Argumente',
      'parsed:': '{field} aus Text geparst',
      'dropped:': '{field} entfernt',
      'missing:': '{field} fehlt',
      'empty:': '{field} leer',
      'enum:': '{field} ungültige Option',
      'type:': '{field} falscher Typ',
      'invalid:': '{field} ungültiger Wert',
      'unknown:': '{field} nicht akzeptiert'
    }
  },
  ru: {
    commandDescription: 'Показывает исправленные и ошибочные вызовы, правила и запросы на исправление',
    commandHint: '[prompt|fix|reset]',
    off: 'Запись отключена (learn: false).',
    title: 'Исправление вызовов за {days} дн.',
    repaired: 'Исправлено автоматически: {count}',
    failed: 'Ошибок в аргументах: {count}',
    nothing: 'Пока пусто.',
    active: 'Текущие правила для ИИ (изучены при запуске):',
    pending: 'Правила для следующего запуска (ошибки от {threshold}+ раз):',
    none: '(нет)',
    codeFixes: 'Требует исправления в коде или схеме:',
    modelHabits: 'Привычки модели без правки кода (сглаживаются автоисправлением и правилами):',
    onlyModel: 'В коде править нечего. Это привычки модели на встроенных инструментах DSH:',
    fixHint: 'Выполните /tool-repairs fix для исправления здесь или /tool-repairs prompt для копирования.',
    nothingToFix: 'Пока нет проблем, требующих правки кода или схемы.',
    fixStarted: 'В чат отправлено диагностических пунктов: {count}.',
    fixManual: 'Не удалось запустить ход здесь. Скопируйте промпт в сеанс разработки:',
    fixFailed: 'Не удалось запустить исправление: {message}',
    file: 'Файл: {file}',
    resetHint: '/tool-repairs reset очищает журнал. Правила исчезнут при следующем запуске.',
    resetDone: 'Журнал очищен. Изученные правила исчезнут при следующем запуске.',
    unknownArg: 'Неизвестный параметр «{arg}». Используйте /tool-repairs, prompt, fix или reset.',
    statuses: {
      uncategorized: 'без категории',
      'recurring-failure': 'повторяющийся сбой',
      'workaround-heavy': 'частое автоисправление'
    },
    labels: {
      'description-filled': 'заполнено description',
      'description-from-justification': 'justification перенесено в description',
      'justification-dropped': 'удалено justification',
      'justification-lone': 'justification без sandbox_permissions',
      'justification-missing': 'пропущено justification',
      'justification-empty': 'пустое justification',
      'escalation-not-wider': 'лишнее sandbox_permissions',
      'sandbox-default-dropped': 'удалено базовое sandbox_permissions',
      invalid: 'неверные аргументы',
      'parsed:': '{field} разобрано из строки',
      'dropped:': '{field} удалено',
      'missing:': 'пропущено {field}',
      'empty:': '{field} пусто',
      'enum:': '{field} недопустимое значение',
      'type:': '{field} неверный тип',
      'invalid:': '{field} ошибка значения',
      'unknown:': 'неизвестное поле {field}'
    }
  },
  pt: {
    commandDescription: 'Mostra chamadas reparadas ou com falha, regras aprendidas e prompts de correção',
    commandHint: '[prompt|fix|reset]',
    off: 'O registro está desativado (learn: false).',
    title: 'Reparo de chamadas, últimos {days} dias',
    repaired: 'Reparadas automaticamente: {count}',
    failed: 'Falhas por argumentos: {count}',
    nothing: 'Nada ainda.',
    active: 'Regras atuais para a IA (aprendidas ao iniciar):',
    pending: 'Regras para a próxima abertura (erros vistos {threshold}+ vezes):',
    none: '(nenhuma)',
    codeFixes: 'Precisa de correção real no código ou schema:',
    modelHabits: 'Hábitos do modelo sem correção em código (reduzidos por reparo e regras):',
    onlyModel: 'Nada para corrigir no código. São hábitos do modelo em ferramentas nativas do DSH:',
    fixHint: 'Execute /tool-repairs fix para corrigir aqui ou /tool-repairs prompt para copiar as instruções.',
    nothingToFix: 'Ainda não há itens exigindo correção em código ou schema.',
    fixStarted: 'Enviados {count} achado(s) diagnóstico(s) para este chat investigar e corrigir.',
    fixManual: 'Não foi possível iniciar um turno aqui. Copie este prompt para uma sessão de código:',
    fixFailed: 'Não foi possível iniciar a correção: {message}',
    file: 'Registro: {file}',
    resetHint: '/tool-repairs reset limpa o registro. Regras saem na próxima abertura.',
    resetDone: 'Registro limpo. Regras aprendidas sairão ao reiniciar o DSH.',
    unknownArg: 'Opção desconhecida "{arg}". Use /tool-repairs, prompt, fix ou reset.',
    statuses: {
      uncategorized: 'não categorizado',
      'recurring-failure': 'falha recorrente',
      'workaround-heavy': 'reparo frequente'
    },
    labels: {
      'description-filled': 'description preenchido',
      'description-from-justification': 'justification movido para description',
      'justification-dropped': 'justification removido',
      'justification-lone': 'justification sem sandbox_permissions',
      'justification-missing': 'justification ausente',
      'justification-empty': 'justification vazio',
      'escalation-not-wider': 'sandbox_permissions desnecessário',
      'sandbox-default-dropped': 'sandbox_permissions padrão removido',
      invalid: 'argumentos inválidos',
      'parsed:': '{field} convertido de texto',
      'dropped:': '{field} removido',
      'missing:': '{field} ausente',
      'empty:': '{field} vazio',
      'enum:': '{field} opção inválida',
      'type:': '{field} tipo incorreto',
      'invalid:': '{field} valor inválido',
      'unknown:': '{field} não aceito'
    }
  }
}

/** One record code in the user's language. */
function label(what, locale) {
  const labels = (TEXT[locale] ?? TEXT.en).labels
  if (Object.hasOwn(labels, what)) return labels[what]
  const colon = what.indexOf(':')
  if (colon > 0) {
    const template = labels[what.slice(0, colon + 1)]
    if (template !== undefined) return template.replace('{field}', what.slice(colon + 1))
  }
  return what
}

/** Lines of one kind, grouped by tool: `- bash: description filled 3 · justification removed 1`. */
function groupLines(rows, locale) {
  const byTool = new Map()
  for (const row of rows) {
    const parts = byTool.get(row.tool) ?? []
    parts.push(`${label(row.what, locale)} ${row.count}`)
    byTool.set(row.tool, parts)
  }
  return [...byTool.entries()].map(([tool, parts]) => `- ${tool}: ${parts.join(' · ')}`)
}

function habitLines(habits, locale) {
  return habits.map((item) => `- ${item.tool}: ${label(item.what, locale)} ${item.count}`)
}

function steerMessage(text) {
  return Object.freeze({
    role: 'user',
    id: randomUUID(),
    content: Object.freeze([Object.freeze({ type: 'text', text })]),
    source: Object.freeze({ kind: 'user' })
  })
}

function findingsFor({ store, settings, now }) {
  return diagnoseFindings({
    events: store.events(),
    diagnostics: store.diagnostics?.() ?? [],
    now,
    days: settings.learnWindowDays,
    learnThreshold: settings.learnThreshold,
    fixThreshold: FIX_THRESHOLD
  })
}

/** The `/tool-repairs` report. */
export function report({ store, settings, activeRules, locale, now = new Date(), schemaForTool, t }) {
  const rows = tally(store.events(), { now, days: settings.learnWindowDays })
  const repaired = rows.filter((row) => row.kind === 'repaired')
  const failed = rows.filter((row) => row.kind === 'failed')
  const sum = (list) => list.reduce((total, row) => total + row.count, 0)
  const pending = learnedRules(store.events(), {
    now,
    days: settings.learnWindowDays,
    threshold: settings.learnThreshold,
    max: settings.learnMaxRules,
    schemaForTool
  })
  const findings = findingsFor({ store, settings, now })
  const statuses = (TEXT[locale] ?? TEXT.en).statuses
  const rules = (list) => (list.length > 0 ? list.map((rule) => `- ${rule}`) : [t('none')])
  const lines = [t('title', { days: settings.learnWindowDays })]
  if (rows.length === 0) lines.push(t('nothing'))
  else {
    lines.push(t('repaired', { count: sum(repaired) }), ...groupLines(repaired, locale))
    lines.push(t('failed', { count: sum(failed) }), ...groupLines(failed, locale))
  }
  lines.push('', t('active'), ...rules(activeRules))
  if (pending.join('\n') !== activeRules.join('\n')) {
    lines.push('', t('pending', { threshold: settings.learnThreshold }), ...rules(pending))
  }
  const fixable = findings.filter((item) => item.cause !== 'model')
  const habits = findings.filter((item) => item.cause === 'model')
  if (fixable.length > 0) {
    lines.push('', t('codeFixes'))
    for (const item of fixable) {
      const keys = item.sentKeys.length > 0 ? ` · ${item.sentKeys[0]}` : ''
      lines.push(`- ${item.tool}: ${label(item.what, locale)} ${item.count} (${statuses[item.status]}${keys})`)
    }
    lines.push(t('fixHint'))
  }
  if (habits.length > 0) {
    lines.push('', t('modelHabits'), ...habitLines(habits, locale))
  }
  lines.push('', t('file', { file: store.file }), t('resetHint'))
  return lines.join('\n')
}

export function apply(ctx, config = {}, deps = {}) {
  const settings = normalizeConfig(config)
  if (!settings.enabled) return

  const seenSchemas = new Map()
  const toolsService = () => ctx.get?.('tools')
  const schemaForTool = (tool) => toolsService()?.get?.(tool)?.parameters ?? seenSchemas.get(tool) ?? schemaFor(tool, undefined)
  const resolveSchema = (exec) =>
    exec?.schema?.parameters
    ?? toolsService()?.get?.(exec?.name, exec?.agent, exec?.toolSet)?.parameters
    ?? seenSchemas.get(exec?.name)
    ?? schemaFor(exec?.name, undefined)

  const store = settings.learn ? (deps.store ?? createStore()) : undefined
  const now = deps.now ?? (() => new Date())
  const activeRules = store === undefined
    ? []
    : learnedRules(store.events(), {
        now: now(),
        days: settings.learnWindowDays,
        threshold: settings.learnThreshold,
        max: settings.learnMaxRules,
        schemaForTool
      })
  if (store !== undefined) ctx.effect(() => () => store.flush(), 'tool-arg-hints: save record')

  if (settings.repairArgs) {
    const onRepair = store === undefined ? undefined : (tool, changes, meta) => store.record(tool, 'repaired', changes, meta)
    // global: every agent's model stream (main agent and subagents), like the
    // spare-key failover hook.
    ctx.effect(
      () => ctx.on('llm/stream', (options, next) => repairStream(options?.tools, next, onRepair, seenSchemas), { global: true }),
      'tool-arg-hints: argument repair'
    )
  }

  if (settings.promptGuide) {
    // Read once at start: the prompt stays the same for the whole run.
    ctx.systemPrompt.section({
      name: SECTION_NAME,
      order: sectionOrder(ctx.systemPrompt),
      interpolate: false,
      text: promptText(activeRules)
    })
  }

  if (settings.errorHints || store !== undefined) {
    const repeats = createRepeats()
    const options = { hints: settings.errorHints, repeats, store, resolveSchema }
    ctx.effect(
      () => ctx.on('tools/post-execute', (exec, result, next) => addHint(exec, result, next, options)),
      'tool-arg-hints: error hints'
    )
  }

  const localized = createText(ctx, TEXT)
  if (typeof ctx.inject !== 'function') return
  ctx.inject(['commands'], (scope) => {
    const host = {
      get: (key) => ctx.get?.(key),
      on: (event, listener) => (typeof scope.on === 'function' ? scope.on(event, listener) : ctx.on(event, listener))
    }
    registerLocalized(host, (locale) => scope.commands.register({
      name: 'tool-repairs',
      description: localized('commandDescription', undefined, locale),
      input: { hint: localized('commandHint', undefined, locale) },
      recordInput: false,
      handler: (invocation) => {
        // registerLocalized registers the command again when the language changes.
        const t = (key, params) => localized(key, params, locale)
        const raw = String(invocation?.rawInput ?? '').trim()
        if (store === undefined) return { kind: 'success', text: t('off') }
        if (raw === '') {
          return { kind: 'success', text: report({ store, settings, activeRules, locale, now: now(), schemaForTool, t }) }
        }
        const match = /^(\S+)(?:\s+([\s\S]*))?$/u.exec(raw)
        const sub = match[1].toLowerCase()
        const rest = (match[2] ?? '').trim()
        if (sub === 'reset' && rest === '') {
          store.reset()
          return { kind: 'success', text: t('resetDone') }
        }
        if (sub === 'prompt' || sub === 'fix') {
          const findings = findingsFor({ store, settings, now: now() })
          if (findings.length === 0) return { kind: 'success', text: t('nothingToFix') }
          const fixable = findings.filter((item) => item.cause !== 'model')
          // Model habits alone: nothing for an agent to fix, so nothing is sent.
          if (fixable.length === 0) return { kind: 'success', text: [t('onlyModel'), ...habitLines(findings, locale)].join('\n') }
          const fixPrompt = buildFixPrompt(findings, { locale, note: rest, statsFilePath: store.file })
          if (sub === 'prompt') return { kind: 'success', text: fixPrompt }
          if (typeof invocation?.agent?.steer !== 'function') {
            return { kind: 'success', text: `${t('fixManual')}\n\n${fixPrompt}` }
          }
          try {
            invocation.agent.steer(steerMessage(fixPrompt))
          } catch (error) {
            return { kind: 'error', text: t('fixFailed', { message: error instanceof Error ? error.message : String(error) }) }
          }
          return { kind: 'success', text: t('fixStarted', { count: fixable.length }) }
        }
        return { kind: 'error', text: t('unknownArg', { arg: raw }) }
      }
    }))
  })
}

export const _internals = { addHint, createRepeats, label, repairStream, sectionOrder }
