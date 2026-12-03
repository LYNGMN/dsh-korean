// GPSM 명령 — 화면 쪽. 세 가지를 한다.
// 1. `/` 메뉴에 "GPSM" 묶음을 넣는다. 줄은 한국어 역할 이름(리뷰·테스트…)이고 뒤에 명령 이름(gpsm-review)이 붙는다.
//    역할 이름, 명령 이름, 앞의 gpsm-을 뗀 이름 어느 것으로 쳐도 찾는다. 한글은 치는 중(조합 중)에도 찾아진다.
// 2. 고르면 입력창에 "GPSM · 리뷰" 칩이 들어간다. 보낼 때 칩은 그 역할의 안내문 전체로 바뀌어 AI에게 간다.
//    AI는 안내문의 「AI가 할 일」대로 스킬 목록을 보여 주고, 메시지의 나머지 글(상황)을 보고 1~2개를 추천한 뒤 사용자가 고르기를 기다린다.
// 3. 보낸 메시지에서는 긴 안내문 대신 같은 칩만 보인다(대화창 글 규칙).
// 안내 목록은 호스트 경로 `api/dsh-gpsm`에서 받는다(~/.agents/skills/gpsm/*/SKILL.md).
window.__ModuleLoader__.load({
  id: '@dsh-korean/commands-gpsm',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const PLUGIN = 'dsh-gpsm'
    // `/` 메뉴 묶음 제목은 소스 이름이 그대로 나온다(DSH 사전에 없는 이름). 그래서 대문자로 둔다.
    const SOURCE = 'GPSM'
    const ROUTE = 'api/dsh-gpsm'
    // 명령 묶음(1)과 스킬 묶음(2) 사이에 둔다.
    const ORDER = 1.5
    // 과거 대화에 남은 `<gps-guide>`도 깨지지 않도록 새 `<gpsm-guide>`와 함께 인식한다.
    const BLOCK = /<(gpsm|gps)-guide name="((?:gpsm|gps)(?:-[a-z0-9]+)*)" title="([^"\n]*)">[\s\S]*?<\/\1-guide>/gu

    // ── 한글 조합 중에도 찾기 ───────────────────────────────────
    // 음절을 낱자로 풀어 비교한다. "립"(리뷰를 치는 중)도 "ㄹㅣㅂ"이 되어 "ㄹㅣㅂㅠ"의 앞부분으로 찾아진다.
    const INITIAL = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
    const MEDIAL = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ']
    const FINAL = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']

    /** 비교용 글: 소문자, 한글 음절은 낱자로 푼다. */
    function fold(value) {
      let out = ''
      for (const ch of String(value ?? '').normalize('NFC').toLowerCase()) {
        const code = ch.codePointAt(0) - 0xac00
        if (code >= 0 && code < 11172) {
          out += INITIAL[Math.floor(code / 588)] + MEDIAL[Math.floor((code % 588) / 28)] + FINAL[code % 28]
        } else {
          out += ch
        }
      }
      return out
    }

    function subsequence(text, query) {
      let at = 0
      for (const ch of text) if (ch === query[at]) at++
      return at === query.length
    }

    /**
     * 메뉴에 보일 안내와 차례. 빈 검색어면 모두(목록 순서 그대로).
     * 앞부분 일치 → 중간 일치 → 명령 이름의 순서대로 든 글자 차례로 앞에 둔다.
     */
    function rankGuides(guides, query, lang = currentLang()) {
      const q = fold(query).trim()
      if (q === '') return [...guides]
      const scored = []
      guides.forEach((guide, index) => {
        const nameFold = guide._nameFold ?? fold(guide.name)
        const titles = [guide.title, lang === 'ko' ? '' : localizedTitle(guide, lang)]
        const keys = [guide.name, guide.name.replace(/^gpsm?-?/u, ''), ...titles.flatMap((title) => [title, ...String(title ?? '').split(/[\s·,/&]+/u)])].map(fold).filter((key) => key !== '')
        const score = keys.some((key) => key.startsWith(q)) ? 0
          : keys.some((key) => key.includes(q)) ? 1
            : subsequence(nameFold, q) ? 2 : -1
        if (score >= 0) scored.push({ guide, index, score })
      })
      return scored.sort((a, b) => a.score - b.score || a.index - b.index).map((item) => item.guide)
    }

    // ── 보낼 글과 보낸 글 ───────────────────────────────────────
    const escapeAttr = (value) => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('\n', ' ')
    const unescapeAttr = (value) => String(value).replaceAll('&quot;', '"').replaceAll('&amp;', '&')

    const chipLabel = (title) => `GPSM · ${title}`

    const ROLE_TITLE = {
      gpsm: { en: 'Skill Guide by Role', zh: '按角色技能指引', ja: '役割別スキルガイド', es: 'Guía de habilidades por rol', fr: 'Guide par rôle', de: 'Skill-Leitfaden nach Rolle', ru: 'Гид по ролям', pt: 'Guia por função' },
      'gpsm-architect': { en: 'Architecture', zh: '架构设计', ja: 'アーキテクチャ', es: 'Arquitectura', fr: 'Architecture', de: 'Architektur', ru: 'Архитектура', pt: 'Arquitetura' },
      'gpsm-check': { en: 'Checks & QA', zh: '检查与 QA', ja: 'チェック・QA', es: 'Verificación y QA', fr: 'Vérifications & QA', de: 'Prüfung & QA', ru: 'Проверки и QA', pt: 'Verificação e QA' },
      'gpsm-code': { en: 'Implement', zh: '编写实现', ja: '実装', es: 'Implementación', fr: 'Implémentation', de: 'Umsetzung', ru: 'Реализация', pt: 'Implementação' },
      'gpsm-debug': { en: 'Debug', zh: '调试排查', ja: 'デバッグ', es: 'Depuración', fr: 'Débogage', de: 'Debugging', ru: 'Отладка', pt: 'Depuração' },
      'gpsm-docs': { en: 'Docs', zh: '文档编写', ja: 'ドキュメント', es: 'Documentación', fr: 'Documentation', de: 'Dokumentation', ru: 'Документация', pt: 'Documentação' },
      'gpsm-explain': { en: 'Explain', zh: '原理解析', ja: '解説', es: 'Explicación', fr: 'Explication', de: 'Erklärung', ru: 'Объяснение', pt: 'Explicação' },
      'gpsm-parallel': { en: 'Parallel Work', zh: '并行协作', ja: '並列作業', es: 'Trabajo paralelo', fr: 'Travail parallèle', de: 'Parallele Arbeit', ru: 'Параллельная работа', pt: 'Trabalho paralelo' },
      'gpsm-perf': { en: 'Performance', zh: '性能优化', ja: 'パフォーマンス', es: 'Rendimiento', fr: 'Performance', de: 'Leistung', ru: 'Производительность', pt: 'Desempenho' },
      'gpsm-plan': { en: 'Plan', zh: '规划', ja: '計画', es: 'Planificación', fr: 'Planification', de: 'Planung', ru: 'Планирование', pt: 'Planejamento' },
      'gpsm-refactor': { en: 'Refactor', zh: '代码重构', ja: 'リファクタリング', es: 'Refactorización', fr: 'Refactorisation', de: 'Refactoring', ru: 'Рефакторинг', pt: 'Refatoração' },
      'gpsm-retro': { en: 'Retrospective', zh: '复盘回顾', ja: 'ふりかえり', es: 'Retrospectiva', fr: 'Rétrospective', de: 'Retrospektive', ru: 'Ретроспектива', pt: 'Retrospectiva' },
      'gpsm-review': { en: 'Review', zh: '代码审查', ja: 'レビュー', es: 'Revisión', fr: 'Revue', de: 'Review', ru: 'Ревью', pt: 'Revisão' },
      'gpsm-security': { en: 'Security', zh: '安全审计', ja: 'セキュリティ', es: 'Seguridad', fr: 'Sécurité', de: 'Sicherheit', ru: 'Безопасность', pt: 'Segurança' },
      'gpsm-ship': { en: 'Ship & Release', zh: '发布上线', ja: 'リリース', es: 'Publicación', fr: 'Livraison', de: 'Release', ru: 'Релиз', pt: 'Publicação' },
      'gpsm-test': { en: 'Test', zh: '测试', ja: 'テスト', es: 'Pruebas', fr: 'Tests', de: 'Tests', ru: 'Тесты', pt: 'Testes' },
      'gpsm-ui': { en: 'Design & UI', zh: '设计与界面', ja: 'デザイン・UI', es: 'Diseño y UI', fr: 'Design & UI', de: 'Design & UI', ru: 'Дизайн и UI', pt: 'Design e UI' },
    }
    const ROLE_SUMMARY = {
      gpsm: { en: 'Role-based skill index', zh: '按角色查找技能列表', ja: '役割別のスキル案内一覧', es: 'Índice de habilidades por rol', fr: 'Liste des guides par rôle', de: 'Rollenbasierte Skill-Übersicht', ru: 'Каталог навыков по ролям', pt: 'Lista de guias por função' },
      'gpsm-architect': { en: 'Pick architecture & design skills', zh: '选择架构与设计技能', ja: '設計・アーキテクチャスキルを選ぶ', es: 'Elegir habilidad de arquitectura', fr: 'Choisir un guide d’architecture', de: 'Architektur-Skills wählen', ru: 'Выбор навыка архитектуры', pt: 'Escolher skill de arquitetura' },
      'gpsm-check': { en: 'Pick verification & QA skills', zh: '选择检查与 QA 技能', ja: 'チェック・QA スキルを選ぶ', es: 'Elegir habilidad de verificación y QA', fr: 'Choisir un guide de vérification et QA', de: 'Prüf- und QA-Skills wählen', ru: 'Выбор навыка проверки и QA', pt: 'Escolher skill de verificação e QA' },
      'gpsm-code': { en: 'Pick implementation skills', zh: '选择编码实现技能', ja: '実装スキルを選ぶ', es: 'Elegir habilidad de implementación', fr: 'Choisir un guide d’implémentation', de: 'Umsetzungs-Skills wählen', ru: 'Выбор навыка реализации', pt: 'Escolher skill de implementação' },
      'gpsm-debug': { en: 'Pick debugging skills', zh: '选择调试技能', ja: 'デバッグスキルを選ぶ', es: 'Elegir habilidad de depuración', fr: 'Choisir un guide de débogage', de: 'Debugging-Skills wählen', ru: 'Выбор навыка отладки', pt: 'Escolher skill de depuração' },
      'gpsm-docs': { en: 'Pick documentation skills', zh: '选择文档编写技能', ja: 'ドキュメントスキルを選ぶ', es: 'Elegir habilidad de documentación', fr: 'Choisir un guide de documentation', de: 'Dokumentations-Skills wählen', ru: 'Выбор навыка документации', pt: 'Escolher skill de documentação' },
      'gpsm-explain': { en: 'Pick explanation skills', zh: '选择讲解分析技能', ja: '解説スキルを選ぶ', es: 'Elegir habilidad de explicación', fr: 'Choisir un guide d’explication', de: 'Erklärungs-Skills wählen', ru: 'Выбор навыка объяснения', pt: 'Escolher skill de explicação' },
      'gpsm-parallel': { en: 'Pick parallel & agent workflow skills', zh: '选择并行与协同技能', ja: '並列作業スキルを選ぶ', es: 'Elegir habilidad de trabajo paralelo', fr: 'Choisir un guide de travail parallèle', de: 'Parallel-Skills wählen', ru: 'Выбор навыка параллельной работы', pt: 'Escolher skill de trabalho paralelo' },
      'gpsm-perf': { en: 'Pick performance tuning skills', zh: '选择性能优化技能', ja: 'パフォーマンス改善スキルを選ぶ', es: 'Elegir habilidad de rendimiento', fr: 'Choisir un guide de performance', de: 'Performance-Skills wählen', ru: 'Выбор навыка производительности', pt: 'Escolher skill de desempenho' },
      'gpsm-plan': { en: 'Pick planning skills', zh: '选择规划技能', ja: '計画スキルを選ぶ', es: 'Elegir habilidad de planificación', fr: 'Choisir un guide de planification', de: 'Planungs-Skills wählen', ru: 'Выбор навыка планирования', pt: 'Escolher skill de planejamento' },
      'gpsm-refactor': { en: 'Pick refactoring skills', zh: '选择重构整理技能', ja: 'リファクタリングスキルを選ぶ', es: 'Elegir habilidad de refactorización', fr: 'Choisir un guide de refactorisation', de: 'Refactoring-Skills wählen', ru: 'Выбор навыка рефакторинга', pt: 'Escolher skill de refatoração' },
      'gpsm-retro': { en: 'Pick retrospective skills', zh: '选择复盘总结技能', ja: 'ふりかえりスキルを選ぶ', es: 'Elegir habilidad de retrospectiva', fr: 'Choisir un guide de rétrospective', de: 'Retrospektive-Skills wählen', ru: 'Выбор навыка ретроспективы', pt: 'Escolher skill de retrospectiva' },
      'gpsm-review': { en: 'Pick code review skills', zh: '选择代码审查技能', ja: 'コードレビュースキルを選ぶ', es: 'Elegir habilidad de revisión de código', fr: 'Choisir un guide de revue de code', de: 'Code-Review-Skills wählen', ru: 'Выбор навыка код-ревью', pt: 'Escolher skill de revisão de código' },
      'gpsm-security': { en: 'Pick security audit skills', zh: '选择安全审计技能', ja: 'セキュリティ監査スキルを選ぶ', es: 'Elegir habilidad de seguridad', fr: 'Choisir un guide de sécurité', de: 'Sicherheits-Skills wählen', ru: 'Выбор навыка безопасности', pt: 'Escolher skill de segurança' },
      'gpsm-ship': { en: 'Pick shipping & release skills', zh: '选择发布上线技能', ja: 'リリース・公開スキルを選ぶ', es: 'Elegir habilidad de publicación', fr: 'Choisir un guide de livraison', de: 'Release-Skills wählen', ru: 'Выбор навыка релиза', pt: 'Escolher skill de publicação' },
      'gpsm-test': { en: 'Pick testing skills', zh: '选择测试技能', ja: 'テストスキルを選ぶ', es: 'Elegir habilidad de pruebas', fr: 'Choisir un guide de tests', de: 'Test-Skills wählen', ru: 'Выбор навыка тестирования', pt: 'Escolher skill de testes' },
      'gpsm-ui': { en: 'Pick UI & design skills', zh: '选择界面与设计技能', ja: 'デザイン・UI スキルを選ぶ', es: 'Elegir habilidad de diseño y UI', fr: 'Choisir un guide de design et UI', de: 'UI- und Design-Skills wählen', ru: 'Выбор навыка дизайна и UI', pt: 'Escolher skill de design e UI' },
    }
    const MISSING_GUIDE = {
      ko: (ref) => `GPSM: 안내 "${ref}"를 찾지 못했어요(~/.agents/skills/gpsm)`,
      en: (ref) => `GPSM: could not find guide "${ref}" (~/.agents/skills/gpsm)`,
      zh: (ref) => `GPSM：未找到指引 "${ref}"（~/.agents/skills/gpsm）`,
      ja: (ref) => `GPSM: ガイド「${ref}」が見つかりませんでした（~/.agents/skills/gpsm）`,
      es: (ref) => `GPSM: no se encontró la guía "${ref}" (~/.agents/skills/gpsm)`,
      fr: (ref) => `GPSM : guide "${ref}" introuvable (~/.agents/skills/gpsm)`,
      de: (ref) => `GPSM: Leitfaden "${ref}" nicht gefunden (~/.agents/skills/gpsm)`,
      ru: (ref) => `GPSM: руководство "${ref}" не найдено (~/.agents/skills/gpsm)`,
      pt: (ref) => `GPSM: guia "${ref}" não encontrado (~/.agents/skills/gpsm)`,
    }

    let localeService
    function currentLang() {
      let raw
      try { raw = localeService?.getLocale?.()?.active } catch { raw = undefined }
      if (!raw && typeof document !== 'undefined') raw = document.documentElement?.lang
      if (typeof raw !== 'string' || raw.trim() === '') return 'ko'
      const primary = raw.trim().split(/[-_]/u)[0].toLowerCase()
      return MISSING_GUIDE[primary] !== undefined ? primary : 'en'
    }
    function localizedTitle(guide, lang = currentLang()) {
      if (lang === 'ko') return guide.title
      return ROLE_TITLE[guide.name]?.[lang] ?? ROLE_TITLE[guide.name]?.en ?? guide.title
    }
    function localizedSummary(guide, lang = currentLang()) {
      if (lang === 'ko') return guide.summary
      return ROLE_SUMMARY[guide.name]?.[lang] ?? ROLE_SUMMARY[guide.name]?.en ?? guide.summary
    }
    function localizedHint(guide, lang = currentLang()) {
      if (lang === 'ko' || typeof guide.hint !== 'string' || guide.hint === '') return guide.hint
      if (!/[가-힣]/u.test(guide.hint)) return guide.hint
      const fallback = { en: '[task or target]', zh: '[任务或对象]', ja: '[タスクまたは対象]', es: '[tarea u objetivo]', fr: '[tâche ou cible]', de: '[Aufgabe oder Ziel]', ru: '[задача или цель]', pt: '[tarefa ou alvo]' }
      return fallback[lang] ?? fallback.en
    }

    const SERIALIZE_GUIDE = {
      ko: (name) => `사용자가 DSH 입력창의 GPSM 메뉴에서 고른 안내 스킬 \`${name}\`의 본문이다. 아래 「AI가 할 일」을 그대로 따른다. 이 메시지에서 이 블록 밖에 쓴 글이 이 스킬의 인자(사용자 상황)이고, 없으면 인자 없이 시작한다.`,
      en: (name) => `Body of the guide skill \`${name}\` picked from the GPSM menu in the DSH composer. Follow the instructions below as written. Text outside this block in the message is the skill argument (context); if none, start without arguments.`,
      zh: (name) => `这是用户在 DSH 输入框 GPSM 菜单中选择的指引技能 \`${name}\` 的正文。请按下方步骤执行。消息中该块以外的内容为参数（用户场景）；若无则直接开始。`,
      ja: (name) => `DSH 入力欄の GPSM メニューから選ばれたガイドスキル \`${name}\` の本文です。以下の手順に従って実行してください。このブロック外に書かれた文はスキルの引数（状況）となり、なければ引数なしで開始します。`,
      es: (name) => `Cuerpo de la guía \`${name}\` elegida en el menú GPSM de DSH. Sigue las instrucciones de abajo. El texto fuera de este bloque es el argumento (contexto); si está vacío, comienza sin argumentos.`,
      fr: (name) => `Contenu du guide \`${name}\` choisi dans le menu GPSM de DSH. Suivez les instructions ci-dessous. Le texte hors de ce bloc sert d’argument (contexte) ; sinon démarrez sans argument.`,
      de: (name) => `Inhalt des Leitfadens \`${name}\` aus dem GPSM-Menü in DSH. Folge den Anweisungen unten. Text außerhalb dieses Blocks gilt als Argument (Kontext); ohne Text starte ohne Argumente.`,
      ru: (name) => `Текст руководства \`${name}\`, выбранного в меню GPSM в DSH. Следуйте инструкциям ниже. Текст вне этого блока — аргумент (контекст); если его нет, начните без аргументов.`,
      pt: (name) => `Conteúdo do guia \`${name}\` escolhido no menu GPSM do DSH. Siga as instruções abaixo. O texto fora deste bloco é o argumento (contexto); se não houver, comece sem argumentos.`,
    }

    /** 칩이 AI에게 가는 모양: 표시용 머리표 + 안내 본문. */
    function serializeGuide(guide, lang = currentLang()) {
      // 본문에 우연히 닫는 태그가 섞여 있으면 보낸 말 칩 규칙이 중간에 끊길 수 있어 이스케이프한다.
      const safeBody = String(guide.body).replace(/<\/(gpsm|gps)-guide>/giu, '&lt;/$1-guide>')
      const title = localizedTitle(guide, lang)
      const intro = (SERIALIZE_GUIDE[lang] ?? SERIALIZE_GUIDE.en)(guide.name)
      return [
        `<gpsm-guide name="${guide.name}" title="${escapeAttr(title)}">`,
        intro,
        '',
        safeBody,
        '</gpsm-guide>',
      ].join('\n')
    }

    /** 보낸 메시지 글에서 안내 블록 하나를 찾는 대화창 글 규칙. */
    const userTextRule = {
      id: 'gpsm',
      order: 15,
      match(text, from) {
        BLOCK.lastIndex = from
        const found = BLOCK.exec(text)
        if (found === null) return undefined
        return { id: 'gpsm', start: found.index, end: found.index + found[0].length, data: { name: found[2], title: unescapeAttr(found[3]) } }
      },
    }

    // ── 호스트 목록(창 하나에 하나) ─────────────────────────────
    function createStore() {
      let guides = []
      let loaded = false
      let inflight = null
      let generation = 0
      const startFetch = (signal) => {
        const myGen = ++generation
        const init = signal ? { cache: 'no-store', signal } : { cache: 'no-store' }
        const req = fetch(ROUTE, init)
          .then((response) => (response.ok ? response.json() : null))
          .then((body) => {
            if (myGen === generation && body && Array.isArray(body.guides)) {
              guides = body.guides
                .filter((guide) => guide && typeof guide.name === 'string' && typeof guide.body === 'string')
                .map((guide) => ({
                  ...guide,
                  _nameFold: fold(guide.name),
                }))
              loaded = true
            }
          })
          .catch(() => {})
          .finally(() => { if (inflight === req) inflight = null })
        inflight = req
        return req
      }
      const refresh = ({ force = false, signal } = {}) => {
        if (!force && inflight !== null) return inflight
        return startFetch(signal)
      }
      return {
        list: () => guides,
        find: (name) => guides.find((guide) => guide.name === name),
        /** 한 번도 못 받았으면 받아 온 뒤 목록을 돌려준다. */
        async ready() {
          if (!loaded) await refresh()
          return guides
        },
        refresh,
      }
    }
    const store = createStore()

    const source = {
      trigger: '/',
      name: SOURCE,
      order: ORDER,
      async candidates(_session, { query, signal }) {
        const guides = await store.ready()
        if (signal?.aborted) return []
        const lang = currentLang()
        return rankGuides(guides, query, lang).map((guide) => {
          const title = localizedTitle(guide, lang)
          const summary = localizedSummary(guide, lang)
          const hint = localizedHint(guide, lang)
          return {
            name: guide.name,
            label: title,
            description: [summary, hint].filter((part) => typeof part === 'string' && part !== '').join(' · '),
            icon: MenuCompassIcon,
          }
        })
      },
      warm() {
        void store.refresh()
      },
      onPick({ candidate }) {
        const guide = store.find(candidate.name)
        if (guide === undefined) return undefined
        const title = localizedTitle(guide)
        return { insert: { source: SOURCE, ref: guide.name, label: chipLabel(title), clipboardText: `/${guide.name}` } }
      },
      codec: {
        clipboardText: (ref) => `/${ref}`,
        async serialize(ref, signal) {
          if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : new Error('aborted')
          // 보낼 때는 늘 새로 받아, 안내를 고친 뒤 DSH를 다시 켜지 않아도 새 본문이 간다.
          await store.refresh({ force: true, signal })
          if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : new Error('aborted')
          const guide = store.find(ref)
          if (guide === undefined) {
            const lang = currentLang()
            throw new Error((MISSING_GUIDE[lang] ?? MISSING_GUIDE.en)(ref))
          }
          return serializeGuide(guide)
        },
      },
    }

    // ── 보낸 메시지의 칩 ────────────────────────────────────────
    function CompassIcon() {
      return h('svg', { viewBox: '0 0 24 24', width: 14, height: 14, 'aria-hidden': true, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', className: `${PLUGIN}-chip-icon` },
        h('path', { d: 'm16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z' }),
        h('circle', { cx: 12, cy: 12, r: 10 }))
    }

    /** `/` 메뉴 줄의 나침반. Lucide compass(ISC)를 메뉴 아이콘 격자(16칸, 선 1)로 옮겼다. */
    function MenuCompassIcon({ size = 16, className }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, className, 'aria-hidden': true, focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 1, strokeLinejoin: 'round' },
        h('circle', { cx: 8, cy: 8, r: 6.5 }),
        h('path', { d: 'M10.86 5.14 9.22 9.22 5.14 10.86 6.78 6.78Z' }))
    }

    function GpsReference({ node }) {
      const lang = currentLang()
      const title = lang === 'ko' ? node.data.title : (ROLE_TITLE[node.data.name]?.[lang] ?? ROLE_TITLE[node.data.name]?.en ?? node.data.title)
      const label = chipLabel(title)
      return h('span', { className: `${PLUGIN}-chip`, title: `/${node.data.name}`, 'data-dsh-gpsm': node.data.name },
        h(CompassIcon), h('span', { className: `${PLUGIN}-chip-label` }, label))
    }

    // 칩 글자는 강조색에 본문 글자색을 섞는다. 강조색만으로는 옅은 바탕에서 약 4:1이라 WCAG 작은 글자 기준(4.5:1)에 못 미친다.
    const CSS = `
.${PLUGIN}-chip{display:inline-flex;align-items:center;gap:4px;max-width:100%;padding:0 6px;margin:0 2px;border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.12));color:color-mix(in srgb,var(--dsw-alias-state-business-primary,#3d7be0) 75%,var(--dsw-alias-label-primary,#1f1f1f));font-size:inherit;line-height:inherit;vertical-align:baseline;white-space:nowrap}
.${PLUGIN}-chip-icon{flex:none;display:block}
.${PLUGIN}-chip-label{overflow:hidden;text-overflow:ellipsis}
`

    function apply(ctx) {
      try { localeService = typeof ctx?.get === 'function' ? ctx.get('locale') : undefined } catch { localeService = undefined }
      ctx.effect(() => {
        const tag = document.createElement('style')
        tag.dataset.plugin = PLUGIN
        tag.textContent = CSS
        document.head.appendChild(tag)
        return () => tag.remove()
      }, `${PLUGIN}: styles`)
      ctx.effect(() => {
        void store.refresh()
        let lastFocus = 0
        const onFocus = () => {
          const now = Date.now()
          if (now - lastFocus < 5000) return
          lastFocus = now
          void store.refresh()
        }
        window.addEventListener('focus', onFocus)
        return () => window.removeEventListener('focus', onFocus)
      }, `${PLUGIN}: host list`)
      ctx.effect(() => ctx.inputTriggers.registerSource(source), `${PLUGIN}: / source`)
      ctx.effect(() => ctx.uiConversation.userText.register(userTextRule), `${PLUGIN}: user text`)
      ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
        name: 'conversation.user.text.node', key: 'gpsm', priority: 100,
      }, GpsReference))
    }
    // 시험용: 순수 함수와 소스를 연다.
    apply.testing = { fold, rankGuides, serializeGuide, userTextRule, source, store }

    return { inject: ['slots', 'inputTriggers', 'uiConversation'], apply }
  },
})
