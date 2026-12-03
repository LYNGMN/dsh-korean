import { DEFAULT_OVERLAY, DEFAULT_ROOTS, aiAlsoFor, discover, hintsFor, labelsFor, loadOverlay, withBuiltinSkills } from './skills.js'
import { createSync, DEFAULT_SCRIPT } from './sync.js'
import { createText, registerLocalized, resolveLocale, watchLocale } from './host-locale.js'

/**
 * 스킬 힌트 — 감싸개 설명 방식(`dsh-sync-skills`)을 돕는다.
 *
 * 1. 입력 안내: 화면 번들(client.js)이 `/스킬` 뒤에 회색 입력 안내를 그리도록 안내 목록을 내준다.
 * 2. 언어 맞추기: DSH 언어가 바뀌면(그리고 켜질 때) 감싸개 설명을 그 언어로 다시 쓰고,
 *    켜져 있는 DSH는 메뉴를 다시 읽지 않으니 화면에 재시작 알림을 띄우게 한다.
 * 3. `/skill-hints` 명령 하나: 상태를 보여 주고 `/skill-hints sync`로 바로 맞춘다.
 *
 * 스킬 제공자는 쓰지 않는다. DSH는 작업 모드마다 스킬 파일을 다시 읽어 플러그인 쪽 같은 이름을 덮는다.
 */
export const name = 'skill-hints'
export const inject = []
export const ROUTE_PATH = '/api/dsh-skill-hints'
export const COMMAND = 'skill-hints'

const TEXT = {
  en: {
    commandDescription: 'Check the skill menu descriptions and match them to your DSH language',
    commandHint: '[sync]',
    title: 'Skill Hints',
    language: 'Language: {name}',
    skills: 'Skills you can call with /: {total} (user-only {userOnly}, with input hints {hinted})',
    missing: 'User-only skills without a Korean summary: {count}',
    scriptMissing: 'Sync script not found: {path}. Menu descriptions stay as the skill files have them.',
    inSync: 'The skill menu is up to date for this language.',
    outOfSync: '{count} skill menu entries need updating (descriptions or new skills). Run /skill-hints sync.',
    checkFailed: 'Could not check the skill menu (the sync script failed).',
    synced: 'Updated {count} skill menu entries.',
    nothingToSync: 'Nothing to update.',
    syncFailed: 'The sync script failed. Run ~/.agents/bin/dsh-sync-skills --apply in a terminal to see why.',
    restart: 'Quit DSH completely (⌘Q) and open it again to see the new descriptions in the / menu.',
    unknown: 'Unknown option "{arg}". Use /skill-hints or /skill-hints sync.',
  },
  ko: {
    commandDescription: '스킬 메뉴 설명 상태를 보고 DSH 언어에 맞춰요',
    commandHint: '[sync]',
    title: '스킬 힌트',
    language: '언어: {name}',
    skills: '/로 부를 수 있는 스킬: {total}개 (사용자 전용 {userOnly}개, 입력 안내 있음 {hinted}개)',
    missing: '한국어 요약이 없는 사용자 전용 스킬: {count}개',
    scriptMissing: '맞추는 스크립트가 없어요: {path}. 메뉴 설명은 스킬 파일에 적힌 그대로예요.',
    inSync: '스킬 메뉴가 지금 언어와 맞아요.',
    outOfSync: '스킬 메뉴에서 맞출 것이 {count}건 있어요(설명이나 새 스킬). /skill-hints sync로 맞출 수 있어요.',
    checkFailed: '스킬 메뉴를 확인하지 못했어요(맞추는 스크립트가 실패했어요).',
    synced: '스킬 메뉴 {count}건을 맞췄어요.',
    nothingToSync: '맞출 것이 없어요.',
    syncFailed: '맞추는 스크립트가 실패했어요. 터미널에서 ~/.agents/bin/dsh-sync-skills --apply를 실행하면 이유가 보여요.',
    restart: 'DSH를 완전히 종료(⌘Q)했다가 다시 켜야 / 메뉴에 새 설명이 보여요.',
    unknown: '"{arg}"는 모르는 옵션이에요. /skill-hints 또는 /skill-hints sync를 써 주세요.',
  },
  zh: {
    commandDescription: '检查技能菜单说明状态并匹配当前 DSH 语言',
    commandHint: '[sync]',
    title: '技能提示',
    language: '语言：{name}',
    skills: '可通过 / 调用的技能：{total} 个（仅用户 {userOnly} 个，含输入提示 {hinted} 个）',
    missing: '缺少韩语摘要的仅用户技能：{count} 个',
    scriptMissing: '未找到同步脚本：{path}。菜单说明保持技能文件中的原始内容。',
    inSync: '技能菜单已与当前语言保持一致。',
    outOfSync: '技能菜单有 {count} 项待同步（说明变更或新技能）。请运行 /skill-hints sync。',
    checkFailed: '无法检查技能菜单（同步脚本执行失败）。',
    synced: '已同步 {count} 项技能菜单说明。',
    nothingToSync: '没有需要更新的内容。',
    syncFailed: '同步脚本执行失败。请在终端运行 ~/.agents/bin/dsh-sync-skills --apply 查看详情。',
    restart: '请完全退出（⌘Q）并重新打开 DSH，以在 / 菜单中查看新说明。',
    unknown: '未知选项“{arg}”。请使用 /skill-hints 或 /skill-hints sync。',
  },
  ja: {
    commandDescription: 'スキルメニュー説明の状態を確認し、DSH の言語に合わせます',
    commandHint: '[sync]',
    title: 'スキルヒント',
    language: '言語：{name}',
    skills: '/ で呼べるスキル：{total} 件（ユーザー専用 {userOnly} 件、入力ヒントあり {hinted} 件）',
    missing: '韓国語要約のないユーザー専用スキル：{count} 件',
    scriptMissing: '同期スクリプトが見つかりません：{path}。メニュー説明はスキルファイルのまま表示されます。',
    inSync: 'スキルメニューは現在の言語と一致しています。',
    outOfSync: 'スキルメニューで {count} 件の更新が必要です。/skill-hints sync を実行してください。',
    checkFailed: 'スキルメニューを確認できませんでした（同期スクリプトが失敗しました）。',
    synced: 'スキルメニュー {count} 件を更新しました。',
    nothingToSync: '更新する項目はありません。',
    syncFailed: '同期スクリプトが失敗しました。ターミナルで ~/.agents/bin/dsh-sync-skills --apply を実行して確認してください。',
    restart: '/ メニューの新しい説明を表示するには DSH を完全に終了（⌘Q）して再起動してください。',
    unknown: '不明なオプション「{arg}」です。/skill-hints または /skill-hints sync を使用してください。',
  },
  es: {
    commandDescription: 'Comprueba las descripciones del menú de habilidades y ajústalas al idioma de DSH',
    commandHint: '[sync]',
    title: 'Sugerencias de habilidades',
    language: 'Idioma: {name}',
    skills: 'Habilidades invocables con /: {total} (solo usuario {userOnly}, con pistas {hinted})',
    missing: 'Habilidades solo usuario sin resumen en coreano: {count}',
    scriptMissing: 'No se encontró el script de sincronización: {path}. Las descripciones quedan como en los archivos.',
    inSync: 'El menú de habilidades está al día para este idioma.',
    outOfSync: 'Hay {count} entradas por actualizar. Ejecuta /skill-hints sync.',
    checkFailed: 'No se pudo comprobar el menú de habilidades (falló el script).',
    synced: 'Se actualizaron {count} entradas del menú.',
    nothingToSync: 'Nada que actualizar.',
    syncFailed: 'Falló el script. Ejecuta ~/.agents/bin/dsh-sync-skills --apply en una terminal para ver el motivo.',
    restart: 'Sal por completo (⌘Q) y vuelve a abrir DSH para ver las nuevas descripciones en el menú /.',
    unknown: 'Opción desconocida "{arg}". Usa /skill-hints o /skill-hints sync.',
  },
  fr: {
    commandDescription: 'Vérifie les descriptions du menu des compétences et les aligne sur la langue DSH',
    commandHint: '[sync]',
    title: 'Astuces de compétences',
    language: 'Langue : {name}',
    skills: 'Compétences appelables avec / : {total} (utilisateur seul {userOnly}, avec indices {hinted})',
    missing: 'Compétences utilisateur seul sans résumé coréen : {count}',
    scriptMissing: 'Script de synchronisation introuvable : {path}. Les descriptions restent telles quelles.',
    inSync: 'Le menu des compétences est à jour pour cette langue.',
    outOfSync: '{count} entrées doivent être mises à jour. Lancez /skill-hints sync.',
    checkFailed: 'Impossible de vérifier le menu des compétences (échec du script).',
    synced: '{count} entrées mises à jour.',
    nothingToSync: 'Rien à mettre à jour.',
    syncFailed: 'Le script a échoué. Lancez ~/.agents/bin/dsh-sync-skills --apply dans un terminal.',
    restart: 'Quittez complètement (⌘Q) puis relancez DSH pour voir les nouvelles descriptions dans le menu /.',
    unknown: 'Option inconnue « {arg} ». Utilisez /skill-hints ou /skill-hints sync.',
  },
  de: {
    commandDescription: 'Skill-Menübeschreibungen prüfen und an die DSH-Sprache anpassen',
    commandHint: '[sync]',
    title: 'Skill-Hinweise',
    language: 'Sprache: {name}',
    skills: 'Mit / aufrufbare Skills: {total} (nur Benutzer {userOnly}, mit Eingabehinweisen {hinted})',
    missing: 'Benutzer-Skills ohne koreanische Zusammenfassung: {count}',
    scriptMissing: 'Sync-Skript nicht gefunden: {path}. Beschreibungen bleiben wie in den Skill-Dateien.',
    inSync: 'Das Skill-Menü ist für diese Sprache aktuell.',
    outOfSync: '{count} Einträge müssen aktualisiert werden. Führe /skill-hints sync aus.',
    checkFailed: 'Skill-Menü konnte nicht geprüft werden (Sync-Skript fehlgeschlagen).',
    synced: '{count} Einträge aktualisiert.',
    nothingToSync: 'Nichts zu aktualisieren.',
    syncFailed: 'Sync-Skript fehlgeschlagen. Führe ~/.agents/bin/dsh-sync-skills --apply im Terminal aus.',
    restart: 'Beende DSH vollständig (⌘Q) und öffne es erneut, um die neuen Beschreibungen im /-Menü zu sehen.',
    unknown: 'Unbekannte Option „{arg}“. Nutze /skill-hints oder /skill-hints sync.',
  },
  ru: {
    commandDescription: 'Проверить описания меню навыков и привести к языку DSH',
    commandHint: '[sync]',
    title: 'Подсказки навыков',
    language: 'Язык: {name}',
    skills: 'Навыки через /: {total} (только польз. {userOnly}, с подсказками {hinted})',
    missing: 'Пользовательские навыки без корейского описания: {count}',
    scriptMissing: 'Скрипт синхронизации не найден: {path}. Описания остаются из файлов навыков.',
    inSync: 'Меню навыков соответствует текущему языку.',
    outOfSync: 'Требуется обновить {count} записей. Выполните /skill-hints sync.',
    checkFailed: 'Не удалось проверить меню навыков (ошибка скрипта).',
    synced: 'Обновлено записей: {count}.',
    nothingToSync: 'Обновления не требуются.',
    syncFailed: 'Ошибка скрипта. Запустите ~/.agents/bin/dsh-sync-skills --apply в терминале.',
    restart: 'Полностью закройте (⌘Q) и снова откройте DSH, чтобы увидеть новые описания в меню /.',
    unknown: 'Неизвестный параметр «{arg}». Используйте /skill-hints или /skill-hints sync.',
  },
  pt: {
    commandDescription: 'Verifica as descrições do menu de skills e alinha ao idioma do DSH',
    commandHint: '[sync]',
    title: 'Dicas de skills',
    language: 'Idioma: {name}',
    skills: 'Skills chamáveis com /: {total} (somente usuário {userOnly}, com dicas {hinted})',
    missing: 'Skills somente usuário sem resumo em coreano: {count}',
    scriptMissing: 'Script de sincronização não encontrado: {path}. Descrições permanecem como nos arquivos.',
    inSync: 'O menu de skills está atualizado para este idioma.',
    outOfSync: '{count} entradas precisam de atualização. Execute /skill-hints sync.',
    checkFailed: 'Não foi possível verificar o menu de skills (o script falhou).',
    synced: '{count} entradas atualizadas.',
    nothingToSync: 'Nada a atualizar.',
    syncFailed: 'O script falhou. Execute ~/.agents/bin/dsh-sync-skills --apply no terminal para ver o motivo.',
    restart: 'Feche o DSH completamente (⌘Q) e reabra para ver as novas descrições no menu /.',
    unknown: 'Opção desconhecida "{arg}". Use /skill-hints ou /skill-hints sync.',
  },
}
const LANGUAGE_NAME = {
  ko: '한국어',
  en: 'English',
  zh: '简体中文',
  ja: '日本語',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  ru: 'Русский',
  pt: 'Português',
}

/** 상태 보고 글. 순수 함수라 시험에서 바로 부른다. */
export function reportText(t, { locale, skills, check, applied, restart, script }) {
  const lines = [t('title'), '', `- ${t('language', { name: LANGUAGE_NAME[locale] ?? locale })}`]
  const userOnly = skills.filter((skill) => skill.userOnly)
  lines.push(`- ${t('skills', { total: skills.length, userOnly: userOnly.length, hinted: skills.filter((skill) => skill.hint).length })}`)
  if (locale === 'ko') {
    const missing = userOnly.filter((skill) => !skill.summary).map((skill) => skill.name)
    lines.push(`- ${t('missing', { count: missing.length })}${missing.length ? `: ${missing.slice(0, 20).join(', ')}${missing.length > 20 ? ' …' : ''}` : ''}`)
  }
  if (applied !== undefined) {
    if (!applied.available) lines.push(`- ${t('scriptMissing', { path: script })}`)
    else if (!applied.ok) lines.push(`- ${t('syncFailed')}`)
    else lines.push(`- ${applied.changed > 0 ? t('synced', { count: applied.changed }) : t('nothingToSync')}`)
  } else if (check !== undefined) {
    if (!check.available) lines.push(`- ${t('scriptMissing', { path: script })}`)
    else if (!check.ok) lines.push(`- ${t('checkFailed')}`)
    else lines.push(`- ${check.changed > 0 ? t('outOfSync', { count: check.changed }) : t('inSync')}`)
  }
  if (restart) lines.push('', t('restart'))
  return lines.join('\n')
}

/**
 * @param {object} ctx DSH Host 플러그인 문맥
 * @param {{ roots?: string[], overlay?: string, script?: string, sync?: ReturnType<typeof createSync> }} [config]
 */
/** DSH의 `/` 스킬 메뉴에 실제로 보이는 (이름, 설명) 쌍의 지문. */
function menuSignature(list) {
  return JSON.stringify(
    list
      .map((skill) => [skill.name, skill.description])
      .sort((a, b) => a[0].localeCompare(b[0]))
  )
}

export function apply(ctx, config = {}) {
  const roots = Array.isArray(config?.roots) && config.roots.length > 0 ? config.roots : DEFAULT_ROOTS
  const includeBuiltins = config?.includeBuiltins ?? (config?.roots === undefined)
  const overlayPath = config?.overlay ?? DEFAULT_OVERLAY
  const script = config?.script ?? DEFAULT_SCRIPT
  const sync = config?.sync ?? createSync({ script })
  const t = createText(ctx, TEXT)
  const logger = typeof ctx?.logger === 'function' ? ctx.logger('dsh-skill-hints') : undefined
  const state = { restart: false }
  const CACHE_TTL_MS = 2000
  let cachedSkills = null
  let cachedLocale = null
  let cachedAt = 0
  const invalidateSkills = () => {
    cachedSkills = null
    cachedLocale = null
    cachedAt = 0
  }
  const skills = (locale = resolveLocale(ctx)) => {
    const now = Date.now()
    if (cachedSkills !== null && cachedLocale === locale && now - cachedAt < CACHE_TTL_MS) return cachedSkills
    const overlay = loadOverlay(overlayPath)
    const discovered = discover(roots, overlay, locale)
    const result = includeBuiltins ? withBuiltinSkills(discovered, overlay, locale) : discovered
    cachedSkills = result
    cachedLocale = locale
    cachedAt = now
    return result
  }
  // 앱이 켜질 때 DSH가 메모리에 읽어들인 스킬 메뉴 설명 지문을 기록해 둔다.
  // 실제 메뉴 설명이 이 지문과 달라졌을 때만 재시작 알림을 켠다.
  const bootSignature = menuSignature(skills('ko'))
  let settled = false
  let disposed = false
  let lastLocale
  let matchQueue = Promise.resolve()
  if (typeof ctx?.effect === 'function') {
    ctx.effect(() => () => {
      disposed = true
      invalidateSkills()
    })
  }

  /** 감싸개 설명을 지금 언어로 다시 쓴다. 시작 시점 대비 실제 메뉴 설명이 바뀐 경우에만 재시작 알림을 켠다. */
  const match = ({ force = false } = {}) => {
    // 여러 호출이 겹치지 않도록 직렬로 실행한다(lastLocale 갱신 경쟁 방지).
    const job = matchQueue.then(async () => {
      if (disposed) return { available: true, ok: true, changed: 0 }
      const locale = resolveLocale(ctx)
      if (!force && locale === lastLocale) return { available: true, ok: true, changed: 0 }
      const prevLocale = lastLocale
      lastLocale = locale
      const beforeSig = menuSignature(discover(roots, loadOverlay(overlayPath), locale))
      const result = await sync.apply(locale)
      if (!result.ok && result.available && lastLocale === locale) lastLocale = prevLocale
      if (result.ok) {
        invalidateSkills()
        const afterSig = menuSignature(skills(locale))
        const changedOnDisk = afterSig !== beforeSig
        const differsFromBoot = afterSig !== bootSignature
        state.restart = differsFromBoot
        if (result.changed > 0 && changedOnDisk && differsFromBoot) {
          logger?.info?.(`rewrote ${result.changed} skill descriptions for ${locale}; restart DSH to see them`)
        }
      } else if (result.available && !result.ok) {
        logger?.warn?.('dsh-sync-skills failed')
      }
      return result
    })
    matchQueue = job.catch(() => { })
    return job
  }
  // 부팅 중에는 settings와 locale 플러그인이 모두 활성화된 뒤에 한 번만 맞춘다.
  // Cordis rc.12는 inject 없이 ctx.root를 읽으면 던지므로 로더는 ctx.get('loader')로 받는다.
  const loader = ctx?.get?.('loader')
  const hasLoader = typeof loader?.await === 'function'
  const ready = (async () => {
    if (hasLoader) {
      await loader.await().catch(() => { })
      await Promise.resolve()
    }
    if (disposed) return
    settled = true
    return match({ force: true })
  })()
  watchLocale(ctx, () => { if (settled && !disposed) void match() })

  const json = (body) => Response.json(body, { headers: { 'cache-control': 'no-store' } })
  const route = async () => {
    await ready.catch(() => { })
    if (disposed) return new Response('gone', { status: 503 })
    const locale = resolveLocale(ctx)
    const found = skills(locale)
    return json({ locale, hints: hintsFor(found), labels: labelsFor(found), aiAlso: aiAlsoFor(found), restart: state.restart })
  }

  const handler = async (invocation) => {
    const arg = String(invocation?.rawInput ?? '').trim().toLowerCase()
    if (arg !== '' && arg !== 'sync') return { kind: 'error', text: t('unknown', { arg }) }
    await ready.catch(() => { })
    if (disposed) return { kind: 'error', text: t('checkFailed') }
    const locale = resolveLocale(ctx)
    if (arg === 'sync') {
      invalidateSkills()
      const applied = await match({ force: true })
      return { kind: applied.available && !applied.ok ? 'error' : 'success', text: reportText(t, { locale, skills: skills(locale), applied, restart: state.restart, script }) }
    }
    const check = await sync.check(locale)
    return { kind: 'success', text: reportText(t, { locale, skills: skills(locale), check, restart: state.restart, script }) }
  }

  if (typeof ctx?.inject === 'function') {
    ctx.inject(['connection'], (scope) => {
      scope.effect(() => scope.connection.fetch.register({ path: ROUTE_PATH, methods: ['GET'], requestBody: 'buffered', fetch: route }), 'dsh-skill-hints: route')
    })
    ctx.inject(['commands'], (scope) => {
      // 설명·안내는 등록할 때 정해지므로 언어가 바뀌면 다시 등록한다.
      registerLocalized(scope, (locale) => scope.commands.register({
        name: COMMAND,
        description: t('commandDescription', undefined, locale),
        input: { hint: t('commandHint', undefined, locale) },
        recordInput: false,
        handler,
      }))
    })
  }
  return { state, ready, route, handler }
}
