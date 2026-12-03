// GPSM 명령 — 화면 쪽. 세 가지를 한다.
// 1. `/` 메뉴에 "GPSM" 묶음을 넣는다. 줄은 한국어 역할 이름(리뷰·테스트…)이고 뒤에 명령 이름(gpsm-review)이 붙는다.
//    역할 이름, 명령 이름, 앞의 gpsm-을 뗀 이름 어느 것으로 쳐도 찾는다. 한글은 치는 중(조합 중)에도 찾아진다.
// 2. 고르면 입력창에 "GPSM · 리뷰" 칩이 들어간다. 보낼 때 칩은 그 역할의 안내문 전체로 바뀌어 AI에게 간다.
//    AI는 안내문의 「AI가 할 일」대로 스킬 목록을 보여 주고, 메시지의 나머지 글(상황)을 보고 1~2개를 추천한 뒤 사용자가 고르기를 기다린다.
// 3. 보낸 메시지에서는 긴 안내문 대신 같은 칩만 보인다(대화창 글 규칙).
// 안내 목록은 호스트 경로 `api/dsh-gpsm`에서 받는다(플러그인에 든 안내, 또는 ~/.agents/skills/gpsm). 본문은 호스트가 이 컴퓨터에 맞춰 채운다.
// 4. `/gpsm-setup`(호스트 명령) 줄에 아이콘·이름을 붙이고, 새 세션에서도 결과가 보이게 한다.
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
    // 호스트 명령: 네 묶음이 DSH에 깔렸는지 보고 빠진 것을 채운다.
    const SETUP_COMMAND = 'gpsm-setup'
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
    function rankGuides(guides, query) {
      const q = fold(query).trim()
      if (q === '') return [...guides]
      const scored = []
      guides.forEach((guide, index) => {
        const nameFold = guide._nameFold ?? fold(guide.name)
        const keys = guide._keys ?? [guide.name, guide.name.replace(/^gpsm?-?/u, ''), guide.title, ...String(guide.title ?? '').split(/[\s·,/]+/u), ...allTitles(guide.name)].map(fold).filter((key) => key !== '')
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
      const title = localizedTitle(guide.name, guide.title, lang)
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

    /** `/gpsm-setup` 줄 이름·찾기 낱말과 메뉴 줄 끝 설치 안내(DSH 언어). */
    const SETUP_UI = {
      ko: { label: 'GPSM 설치', words: ['GPSM 설치', '설치', '스킬 묶음'], missing: (n) => `설치 안 된 스킬 ${n}개`, pending: (n) => `GPSM 이름 없는 스킬 ${n}개`, sep: ', ' },
      en: { label: 'GPSM Setup', words: ['GPSM setup', 'install', 'skill packs'], missing: (n) => `${n} skills not installed`, pending: (n) => `${n} skills without a GPSM name`, sep: ', ' },
      zh: { label: 'GPSM 安装', words: ['GPSM 安装', '安装', '技能包'], missing: (n) => `${n} 个技能未安装`, pending: (n) => `${n} 个技能缺少 GPSM 名称`, sep: '，' },
      ja: { label: 'GPSM セットアップ', words: ['GPSM セットアップ', 'インストール', 'スキルパック'], missing: (n) => `未インストールのスキル ${n} 件`, pending: (n) => `GPSM 名のないスキル ${n} 件`, sep: '、' },
      es: { label: 'Instalar GPSM', words: ['instalar GPSM', 'instalar', 'paquetes de habilidades'], missing: (n) => `${n} habilidades sin instalar`, pending: (n) => `${n} habilidades sin nombre GPSM`, sep: ', ' },
      fr: { label: 'Installer GPSM', words: ['installer GPSM', 'installer', 'packs de skills'], missing: (n) => `${n} skills non installés`, pending: (n) => `${n} skills sans nom GPSM`, sep: ', ' },
      de: { label: 'GPSM einrichten', words: ['GPSM einrichten', 'installieren', 'Skill-Pakete'], missing: (n) => `${n} Skills nicht installiert`, pending: (n) => `${n} Skills ohne GPSM-Namen`, sep: ', ' },
      ru: { label: 'Установка GPSM', words: ['установка GPSM', 'установить', 'пакеты навыков'], missing: (n) => `не установлено навыков: ${n}`, pending: (n) => `навыков без имени GPSM: ${n}`, sep: ', ' },
      pt: { label: 'Instalar GPSM', words: ['instalar GPSM', 'instalar', 'pacotes de skills'], missing: (n) => `${n} skills não instaladas`, pending: (n) => `${n} skills sem nome GPSM`, sep: ', ' },
    }

    let localeService
    function currentLang() {
      let raw
      try { raw = localeService?.getLocale?.()?.active } catch { raw = undefined }
      if (!raw && typeof document !== 'undefined') raw = document.documentElement?.lang
      if (typeof raw !== 'string' || raw.trim() === '') return 'ko'
      const primary = raw.trim().split(/[-_]/u)[0].toLowerCase()
      return SETUP_UI[primary] !== undefined ? primary : 'en'
    }
    const setupUi = () => SETUP_UI[currentLang()]

    // ── 역할 줄 글(DSH 언어) ─────────────────────────────────────
    // 안내 파일은 한국어라, 한국어가 아니면 이름(`gpsm-test`)으로 제목·힌트를 찾아 바꾼다. 모르는 안내는 그대로 둔다.
    /** 안내 이름 → 언어 → [제목, 힌트]. */
    const ROLE_TEXT = {
      'gpsm': { en: ['Skill Guide by Role', '[role name or what you want to do]'], zh: ['按角色的技能指引', '[角色名称或想做的事]'], ja: ['役割別スキルガイド', '[役割名ややりたいこと]'], es: ['Guía de habilidades por rol', '[rol o lo que quieres hacer]'], fr: ['Guide des skills par rôle', '[rôle ou ce que vous voulez faire]'], de: ['Skill-Leitfaden nach Rolle', '[Rolle oder Vorhaben]'], ru: ['Навыки по ролям', '[роль или задача]'], pt: ['Guia de skills por função', '[função ou o que quer fazer]'] },
      'gpsm-plan': { en: ['Planning', '[what you want to build or are weighing]'], zh: ['规划', '[想做的东西或当前的困扰]'], ja: ['企画', '[作りたいものや今の悩み]'], es: ['Planificación', '[lo que quieres crear o te preocupa]'], fr: ['Planification', '[ce que vous voulez créer ou votre question]'], de: ['Planung', '[was du bauen willst oder abwägst]'], ru: ['Планирование', '[что хотите сделать или обдумываете]'], pt: ['Planejamento', '[o que quer criar ou sua dúvida]'] },
      'gpsm-architect': { en: ['Architecture', '[feature or change to design]'], zh: ['架构设计', '[要设计的功能或改动]'], ja: ['設計', '[設計する機能や変更]'], es: ['Arquitectura', '[función o cambio a diseñar]'], fr: ['Architecture', '[fonction ou changement à concevoir]'], de: ['Architektur', '[zu entwerfende Funktion oder Änderung]'], ru: ['Архитектура', '[функция или изменение для проектирования]'], pt: ['Arquitetura', '[recurso ou mudança a projetar]'] },
      'gpsm-code': { en: ['Coding', '[feature to build or plan]'], zh: ['编码', '[要实现的功能或计划]'], ja: ['コーディング', '[作る機能や計画書]'], es: ['Programación', '[función a crear o plan]'], fr: ['Codage', '[fonction à créer ou plan]'], de: ['Programmierung', '[zu bauende Funktion oder Plan]'], ru: ['Написание кода', '[функция или план]'], pt: ['Programação', '[recurso a criar ou plano]'] },
      'gpsm-test': { en: ['Testing', '[feature or bug to test]'], zh: ['测试', '[要测试的功能或 bug]'], ja: ['テスト', '[テストする機能やバグ]'], es: ['Pruebas', '[función o error a probar]'], fr: ['Tests', '[fonction ou bug à tester]'], de: ['Tests', '[zu testende Funktion oder Bug]'], ru: ['Тестирование', '[функция или баг для проверки]'], pt: ['Testes', '[recurso ou bug a testar]'] },
      'gpsm-debug': { en: ['Debugging', '[symptom or error]'], zh: ['调试', '[现象或错误]'], ja: ['デバッグ', '[症状やエラー]'], es: ['Depuración', '[síntoma o error]'], fr: ['Débogage', '[symptôme ou erreur]'], de: ['Debugging', '[Symptom oder Fehler]'], ru: ['Отладка', '[симптом или ошибка]'], pt: ['Depuração', '[sintoma ou erro]'] },
      'gpsm-review': { en: ['Review', '[branch, PR or change to review]'], zh: ['代码审查', '[要审查的分支、PR 或改动]'], ja: ['レビュー', '[レビューするブランチ・PR・変更]'], es: ['Revisión', '[rama, PR o cambio a revisar]'], fr: ['Revue', '[branche, PR ou changement à relire]'], de: ['Review', '[zu prüfender Branch, PR oder Änderung]'], ru: ['Ревью', '[ветка, PR или изменение для ревью]'], pt: ['Revisão', '[branch, PR ou mudança a revisar]'] },
      'gpsm-check': { en: ['Done Check', '[change to check]'], zh: ['完成确认', '[要确认的改动]'], ja: ['完了確認', '[確認する変更]'], es: ['Verificación final', '[cambio a verificar]'], fr: ['Vérification finale', '[changement à vérifier]'], de: ['Abschlussprüfung', '[zu prüfende Änderung]'], ru: ['Проверка готовности', '[изменение для проверки]'], pt: ['Verificação final', '[mudança a verificar]'] },
      'gpsm-refactor': { en: ['Refactoring', '[code or scope to clean up]'], zh: ['代码整理', '[要整理的代码或范围]'], ja: ['コード整理', '[整理するコードや範囲]'], es: ['Refactorización', '[código o alcance a ordenar]'], fr: ['Refactorisation', '[code ou périmètre à nettoyer]'], de: ['Refactoring', '[aufzuräumender Code oder Bereich]'], ru: ['Рефакторинг', '[код или область для чистки]'], pt: ['Refatoração', '[código ou escopo a organizar]'] },
      'gpsm-ui': { en: ['Design & UI', '[screen to build or fix]'], zh: ['设计与界面', '[要制作或修改的界面]'], ja: ['デザイン・画面', '[作る・直す画面]'], es: ['Diseño e interfaz', '[pantalla a crear o arreglar]'], fr: ['Design et interface', '[écran à créer ou corriger]'], de: ['Design & Oberfläche', '[zu bauende oder zu ändernde Oberfläche]'], ru: ['Дизайн и интерфейс', '[экран для создания или правки]'], pt: ['Design e interface', '[tela a criar ou corrigir]'] },
      'gpsm-perf': { en: ['Performance', '[slow spot or what to measure]'], zh: ['性能', '[慢的地方或要测量的内容]'], ja: ['パフォーマンス', '[遅い所や測るもの]'], es: ['Rendimiento', '[parte lenta o qué medir]'], fr: ['Performance', '[point lent ou mesure à faire]'], de: ['Leistung', '[langsame Stelle oder Messgröße]'], ru: ['Производительность', '[медленное место или что измерить]'], pt: ['Desempenho', '[ponto lento ou o que medir]'] },
      'gpsm-security': { en: ['Security', '[code or work to audit]'], zh: ['安全', '[要检查的代码或工作]'], ja: ['セキュリティ', '[点検するコードや作業]'], es: ['Seguridad', '[código o trabajo a auditar]'], fr: ['Sécurité', '[code ou travail à auditer]'], de: ['Sicherheit', '[zu prüfender Code oder Arbeit]'], ru: ['Безопасность', '[код или работа для проверки]'], pt: ['Segurança', '[código ou trabalho a auditar]'] },
      'gpsm-explain': { en: ['Understanding Code', '[code or behavior you wonder about]'], zh: ['理解代码', '[想了解的代码或行为]'], ja: ['コード理解', '[知りたいコードや動作]'], es: ['Entender el código', '[código o comportamiento que te intriga]'], fr: ['Comprendre le code', '[code ou comportement à comprendre]'], de: ['Code verstehen', '[unklarer Code oder Verhalten]'], ru: ['Понимание кода', '[непонятный код или поведение]'], pt: ['Entender o código', '[código ou comportamento a entender]'] },
      'gpsm-docs': { en: ['Docs & Writing', '[doc to write or text to polish]'], zh: ['文档与写作', '[要写的文档或要润色的文字]'], ja: ['ドキュメント・文章', '[書く文書や整える文章]'], es: ['Documentos y textos', '[documento a escribir o texto a pulir]'], fr: ['Docs et rédaction', '[document à écrire ou texte à retoucher]'], de: ['Doku & Texte', '[zu schreibendes Dokument oder zu glättender Text]'], ru: ['Документы и тексты', '[документ или текст для правки]'], pt: ['Documentos e textos', '[documento a escrever ou texto a revisar]'] },
      'gpsm-parallel': { en: ['Multiple AIs Together', '[work to split]'], zh: ['多个 AI 协作', '[要分配的工作]'], ja: ['複数の AI で協力', '[分担する作業]'], es: ['Varias IA juntas', '[trabajo a repartir]'], fr: ['Plusieurs IA ensemble', '[travail à répartir]'], de: ['Mehrere KIs gemeinsam', '[aufzuteilende Arbeit]'], ru: ['Несколько ИИ вместе', '[работа для разделения]'], pt: ['Várias IAs juntas', '[trabalho a dividir]'] },
      'gpsm-ship': { en: ['Shipping', '[branch or PR to ship]'], zh: ['发布', '[要发布的分支或 PR]'], ja: ['リリース', '[リリースするブランチや PR]'], es: ['Publicación', '[rama o PR a publicar]'], fr: ['Livraison', '[branche ou PR à livrer]'], de: ['Release', '[zu veröffentlichender Branch oder PR]'], ru: ['Релиз', '[ветка или PR для релиза]'], pt: ['Lançamento', '[branch ou PR a lançar]'] },
      'gpsm-retro': { en: ['Retro & Handoff', '[work or session to look back on]'], zh: ['复盘与交接', '[要复盘的工作或会话]'], ja: ['ふりかえり・引き継ぎ', '[振り返る作業やセッション]'], es: ['Retrospectiva y traspaso', '[trabajo o sesión a revisar]'], fr: ['Rétro et passation', '[travail ou session à revoir]'], de: ['Retro & Übergabe', '[Arbeit oder Sitzung zum Rückblick]'], ru: ['Ретро и передача', '[работа или сессия для разбора]'], pt: ['Retrospectiva e passagem', '[trabalho ou sessão a revisar]'] },
    }
    const ROLE_SUMMARY = {
      en: (title) => `Pick skills for ${title}`,
      zh: (title) => `选择${title}技能`,
      ja: (title) => `${title}のスキルを選ぶ`,
      es: (title) => `Elegir habilidades: ${title}`,
      fr: (title) => `Choisir des skills : ${title}`,
      de: (title) => `Skills wählen: ${title}`,
      ru: (title) => `Выбор навыков: ${title}`,
      pt: (title) => `Escolher skills: ${title}`,
    }
    const INDEX_SUMMARY = { en: 'Skill list by role', zh: '按角色的技能列表', ja: '役割別のスキル一覧', es: 'Lista de habilidades por rol', fr: 'Liste des skills par rôle', de: 'Skill-Liste nach Rolle', ru: 'Список навыков по ролям', pt: 'Lista de skills por função' }
    const GENERIC_HINT = { en: '[task or target]', zh: '[任务或对象]', ja: '[タスクや対象]', es: '[tarea u objetivo]', fr: '[tâche ou cible]', de: '[Aufgabe oder Ziel]', ru: '[задача или цель]', pt: '[tarefa ou alvo]' }
    const MISSING_GUIDE = {
      ko: (ref) => `GPSM: 안내 "${ref}"를 찾지 못했어요`,
      en: (ref) => `GPSM: could not find the guide "${ref}"`,
      zh: (ref) => `GPSM：找不到指引“${ref}”`,
      ja: (ref) => `GPSM: ガイド「${ref}」が見つかりませんでした`,
      es: (ref) => `GPSM: no se encontró la guía "${ref}"`,
      fr: (ref) => `GPSM : guide « ${ref} » introuvable`,
      de: (ref) => `GPSM: Leitfaden „${ref}“ nicht gefunden`,
      ru: (ref) => `GPSM: руководство «${ref}» не найдено`,
      pt: (ref) => `GPSM: guia "${ref}" não encontrado`,
    }
    const HANGUL = /[가-힣]/u

    /** 이 언어의 역할 제목. 한국어이거나 번역이 없으면 안내 파일 제목. */
    function localizedTitle(name, title, lang = currentLang()) {
      return lang === 'ko' ? title : (ROLE_TEXT[name]?.[lang]?.[0] ?? title)
    }
    /** 메뉴 줄 설명의 요약·힌트. 번역이 없는 한국어 힌트는 언어별 일반 힌트로 바꾼다. */
    function localizedSummary(guide, lang = currentLang()) {
      if (lang === 'ko' || ROLE_TEXT[guide.name]?.[lang] === undefined) return guide.summary
      if (guide.name === 'gpsm') return INDEX_SUMMARY[lang]
      return ROLE_SUMMARY[lang](localizedTitle(guide.name, guide.title, lang))
    }
    function localizedHint(guide, lang = currentLang()) {
      if (lang === 'ko' || typeof guide.hint !== 'string' || guide.hint === '') return guide.hint
      return ROLE_TEXT[guide.name]?.[lang]?.[1] ?? (HANGUL.test(guide.hint) ? GENERIC_HINT[lang] : guide.hint)
    }
    /** 찾기 낱말: 어느 언어로 쳐도 그 역할이 걸리게 모든 언어 제목을 넣는다. */
    const allTitles = (name) => Object.values(ROLE_TEXT[name] ?? {}).map(([title]) => title)

    /** 메뉴 줄 끝 설치 안내: 설치 안 된 스킬, GPSM 이름(`/<묶음>-<이름>`)이 아직 없는 스킬. */
    function setupNote(guide) {
      const ui = setupUi()
      const parts = []
      if (guide.missing > 0) parts.push(ui.missing(guide.missing))
      if (guide.pending > 0) parts.push(ui.pending(guide.pending))
      return parts.length === 0 ? '' : `${parts.join(ui.sep)} · /${SETUP_COMMAND}`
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
                  _keys: [guide.name, guide.name.replace(/^gpsm?-?/u, ''), guide.title, ...String(guide.title ?? '').split(/[\s·,/]+/u), ...allTitles(guide.name)]
                    .map(fold).filter((key) => key !== ''),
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
        return rankGuides(guides, query).map((guide) => ({
          name: guide.name,
          label: localizedTitle(guide.name, guide.title, lang),
          description: [localizedSummary(guide, lang), localizedHint(guide, lang), setupNote(guide)]
            .filter((part) => typeof part === 'string' && part !== '').join(' · '),
          icon: MenuCompassIcon,
        }))
      },
      warm() {
        void store.refresh()
      },
      onPick({ candidate }) {
        const guide = store.find(candidate.name)
        if (guide === undefined) return undefined
        return { insert: { source: SOURCE, ref: guide.name, label: chipLabel(localizedTitle(guide.name, guide.title)), clipboardText: `/${guide.name}` } }
      },
      codec: {
        clipboardText: (ref) => `/${ref}`,
        async serialize(ref, signal) {
          if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : new Error('aborted')
          // 보낼 때는 늘 새로 받아, 안내를 고친 뒤 DSH를 다시 켜지 않아도 새 본문이 간다.
          await store.refresh({ force: true, signal })
          if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : new Error('aborted')
          const guide = store.find(ref)
          if (guide === undefined) throw new Error((MISSING_GUIDE[currentLang()] ?? MISSING_GUIDE.en)(ref))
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
      const label = chipLabel(localizedTitle(node.data.name, node.data.title))
      return h('span', { className: `${PLUGIN}-chip`, title: `/${node.data.name}`, 'data-dsh-gpsm': node.data.name },
        h(CompassIcon), h('span', { className: `${PLUGIN}-chip-label` }, label))
    }

    // 칩 글자는 강조색에 본문 글자색을 섞는다. 강조색만으로는 옅은 바탕에서 약 4:1이라 WCAG 작은 글자 기준(4.5:1)에 못 미친다.
    const CSS = `
.${PLUGIN}-chip{display:inline-flex;align-items:center;gap:4px;max-width:100%;padding:0 6px;margin:0 2px;border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.12));color:color-mix(in srgb,var(--dsw-alias-state-business-primary,#3d7be0) 75%,var(--dsw-alias-label-primary,#1f1f1f));font-size:inherit;line-height:inherit;vertical-align:baseline;white-space:nowrap}
.${PLUGIN}-chip-icon{flex:none;display:block}
.${PLUGIN}-chip-label{overflow:hidden;text-overflow:ellipsis}
`

    // ── `/` 메뉴 줄 모양과 새 세션의 결과 ─────────────────────────
    // DSH는 기본 명령 줄에만 아이콘과 번역 이름을 준다. Host 명령 줄은 `/` 메뉴의 `command` 공급원
    // 후보를 감싸 붙인다. 메시지를 보내기 전인 새 세션에는 DSH가 명령 기록 줄을 그리지 않으므로,
    // 그때만 결과를 입력창 알림으로 보인다. 알림 칸은 줄바꿈을 무시하므로 줄마다 끊어 보이게 한다.
    // 키트 플러그인마다 같은 코드를 둔다(플러그인끼리 코드를 나눠 쓰지 않는다).
    const CORDIS_ORIGINAL = Symbol.for('cordis.original')
    const NOTICE_LINES_CSS = '[role="status"][class$="_notice"]{white-space:pre-line}'

    /** Whether a typed menu query names the row by one of its non-ASCII words ("모델", "승인"). */
    function namesRow(query, words) {
      const fold = (value) => String(value ?? '').normalize('NFC').toLowerCase().replace(/\s+/gu, '')
      const q = fold(query)
      if (q === '' || !/[^\x00-\x7f]/u.test(q)) return false
      return words.map(fold).some((word) => word !== '' && word.includes(q))
    }

    /**
     * Give one Host command row of the `/` command source its icon and title.
     * The wrapper stays in place if another plugin wrapped the source after it,
     * but stops changing rows once disposed.
     * @param {{ command: string, label: () => string, words: () => string[], icon: Function }} face
     */
    function wrapCommandRow(service, face) {
      const target = service?.[CORDIS_ORIGINAL] ?? service
      if (target === null || typeof target !== 'object') return () => {}
      let active = true
      const wrapped = new Map()
      const dress = (row) => (row?.name === face.command ? { ...row, label: face.label(), icon: face.icon } : row)
      const patch = (source) => {
        if (source?.trigger !== '/' || source.name !== 'command' || typeof source.candidates !== 'function') return
        if (wrapped.has(source) || Object.isFrozen(source)) return
        const original = source.candidates
        const wrapper = async (session, request) => {
          const rows = await original.call(source, session, request)
          if (!active || !Array.isArray(rows)) return rows
          if (rows.some((row) => row?.name === face.command) || request?.position !== 'leading' || !namesRow(request?.query, [face.label(), ...face.words()])) return rows.map(dress)
          // A translated title is not in the source's own name search: add the row from the full list.
          const all = await original.call(source, session, { ...request, query: '' })
          const row = Array.isArray(all) ? all.find((candidate) => candidate?.name === face.command) : undefined
          return row === undefined ? rows.map(dress) : [...rows.map(dress), dress(row)]
        }
        wrapped.set(source, { original, wrapper })
        source.candidates = wrapper
      }
      for (const source of target.live?.sources ?? []) patch(source)
      const register = target.registerSource
      const own = Object.prototype.hasOwnProperty.call(target, 'registerSource')
      let registerWrapper
      if (typeof register === 'function') {
        registerWrapper = function (source, ...rest) {
          if (active) patch(source)
          return register.call(this, source, ...rest)
        }
        target.registerSource = registerWrapper
      }
      return () => {
        active = false
        if (registerWrapper !== undefined && target.registerSource === registerWrapper) {
          if (own) target.registerSource = register
          else delete target.registerSource
        }
        for (const [source, { original, wrapper }] of wrapped) if (source.candidates === wrapper) source.candidates = original
        wrapped.clear()
      }
    }

    /** Show a command result as the composer notice, only in a Session that has no turn yet. */
    function showInBlankSession(sessions, sessionId, result) {
      if (typeof result?.text !== 'string' || result.text === '') return false
      try {
        if (sessions?.binding?.(sessionId)?.session?.getSnapshot?.()?.blank !== true) return false
        const actx = sessions.scope?.(sessionId)
        const input = actx?.get?.('conversation')?.input?.for?.(actx)
        if (typeof input?.notify !== 'function') return false
        input.notify(result.kind === 'error' ? 'error' : 'info', result.text)
        return true
      } catch {
        return false
      }
    }

    /** Row face, blank-Session results and multi-line notices for one Host command. */
    function installCommandFace(ctx, face) {
      if (typeof ctx.inject !== 'function') return
      ctx.inject(['inputTriggers'], (scope) => {
        scope.effect(() => wrapCommandRow(scope.inputTriggers, face), `${face.command}: / menu row`)
      })
      ctx.inject(['sessions'], (scope) => {
        // A line sent through DSH's own command path reports here once the Host ran it.
        scope.effect(() => scope.on('command/executed', (sessionId, name, result) => {
          if (name === face.command) showInBlankSession(scope.sessions, sessionId, result)
        }), `${face.command}: result in a blank session`)
      })
      ctx.effect(() => {
        if (typeof document === 'undefined') return () => {}
        const tag = document.createElement('style')
        tag.dataset.dshNoticeLines = face.command
        tag.textContent = NOTICE_LINES_CSS
        document.head.appendChild(tag)
        return () => tag.remove()
      }, `${face.command}: notice lines`)
    }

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
      installCommandFace(ctx, { command: SETUP_COMMAND, label: () => setupUi().label, words: () => setupUi().words, icon: MenuCompassIcon })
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
