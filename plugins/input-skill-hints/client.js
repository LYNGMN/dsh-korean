// 스킬 힌트 — 화면 쪽. 네 가지를 한다.
// 1. 입력창이 `/스킬이름` 하나뿐이면 그 뒤에 회색 입력 안내를 보여 준다.
//    DSH 명령이 쓰는 방법(입력창의 CSS 변수 `--dsh-composer-hint`)을 그대로 빌려, DSH가 안내를 쓰지 않을 때만 넣는다.
//    안내에 적힌 옵션(`--diff 변경분만 | polish 다듬기`)의 앞 글자를 치면 남은 글자를 회색으로 보이고,
//    Tab이나 →를 누르면 남은 글자와 공백 하나를 가짜 붙여넣기로 채운다. 메뉴가 열려 있거나 한글 조합 중이거나
//    커서가 글 끝이 아니면 키를 지나보내, DSH 메뉴 Tab 고르기·Tab 포커스 이동·enter-keys가 그대로 동작한다.
// 2. 호스트가 메뉴 설명을 새 언어로 다시 썼으면 입력창 아래 띠에 "다시 시작" 알림을 띄운다.
// 3. `/` 메뉴의 스킬 줄 표시를 뒤집는다. DSH는 사용자 전용 스킬마다 "사용자 전용 · "(`menu.userOnly`)을 붙이는데,
//    사용자 스킬 대부분이 사용자 전용이라 같은 말이 줄마다 반복된다. 그 표시를 지우고, 표시가 없던 줄(AI도 스스로
//    부를 수 있는 스킬)에 "AI 호출 가능 · "을 붙인다. 그런 스킬의 파일 설명은 AI가 읽는 글이라 영어 원문 그대로 두고,
//    한국어면 메뉴에서만 한국어 요약(호스트가 주는 labels)으로 바꿔 보인다.
// 4. `/` 메뉴에서 한국어(단어·조합 중 자모·초성)나 영문 보조 키워드(2글자 이상)를 치면 스킬 짧은 설명
//    (사용자 전용 설명과 AI 스킬의 한국어 요약)에 해당 키워드가 포함된 스킬을 찾아 보여 준다.
// 안내 목록, AI 스킬 메뉴 요약, 알림 여부는 호스트 경로 `api/dsh-skill-hints`에서 받는다.
window.__ModuleLoader__.load({
  id: '@dsh-korean/input-skill-hints',
  factory(require) {
    const React = require('react')
    const { useEffect, useRef, useState } = React
    const h = React.createElement

    const PLUGIN = 'dsh-skill-hints'
    const ROUTE = 'api/dsh-skill-hints'
    const CARD = '[data-composer-card]'
    const INPUT = '[data-composer-input]'
    const VAR = '--dsh-composer-hint'
    const SKILL_TOKEN = /^\/([a-z0-9]+(?:-[a-z0-9]+)*)([ \t\u00a0]*)$/u
    const DISMISS_KEY = `${PLUGIN}:restart-dismissed`
    const MENU = '[data-trigger-menu]'
    // MenuView의 optionId(`dsh-slash-option-${source}-${index}`) 가운데 스킬 묶음 줄.
    const SKILL_ROW = '[role="option"][id^="dsh-slash-option-skill-"]'
    // DSH `menu.userOnly` 문구(zh·en·ja·es·fr·de·ru·pt)와 한국어 언어팩 번역.
    const USER_ONLY_LABELS = [
      '사용자 전용', 'user-only', '仅用户', 'ユーザー専用', 'solo usuario',
      'utilisateur uniquement', 'Nur für Benutzer', 'только для пользователей', 'somente usuário',
    ]
    const SEPARATOR = ' · '
    // AI도 스스로 부를 수 있는 스킬에 붙이는 표시.
    const AI_LABELS = {
      ko: 'AI 호출 가능',
      en: 'AI-callable',
      zh: 'AI 可调用',
      ja: 'AI 呼び出し可',
      es: 'invocable por IA',
      fr: 'appelable par l’IA',
      de: 'KI-aufrufbar',
      ru: 'доступно ИИ',
      pt: 'chamável por IA',
    }
    const TEXT = {
      ko: { restart: '스킬 메뉴를 새로 맞췄어요. DSH를 완전히 종료(⌘Q)했다가 다시 켜면 반영돼요.', close: '알림 닫기' },
      en: { restart: 'The skill menu was updated. Quit DSH (⌘Q) and open it again to see the change.', close: 'Dismiss' },
      zh: { restart: '技能菜单已更新。请完全退出（⌘Q）并重新打开 DSH 以使变更生效。', close: '关闭提示' },
      ja: { restart: 'スキルメニューを更新しました。DSH を完全に終了（⌘Q）して再起動すると反映されます。', close: '通知を閉じる' },
      es: { restart: 'Se actualizó el menú de habilidades. Cierra DSH por completo (⌘Q) y vuelve a abrirlo.', close: 'Cerrar' },
      fr: { restart: 'Le menu des compétences a été mis à jour. Quittez (⌘Q) et relancez DSH.', close: 'Fermer' },
      de: { restart: 'Das Skill-Menü wurde aktualisiert. Beende DSH (⌘Q) und starte es neu.', close: 'Schließen' },
      ru: { restart: 'Меню навыков обновлено. Полностью закройте (⌘Q) и снова откройте DSH.', close: 'Закрыть' },
      pt: { restart: 'O menu de skills foi atualizado. Feche (⌘Q) e reabra o DSH para aplicar.', close: 'Dispensar' },
    }

    /** 입력창 글이 `/이름` 하나뿐이고 그 스킬에 안내가 있으면 붙일 글. 아니면 null. */
    function ghostHint(text, hints) {
      const m = SKILL_TOKEN.exec(String(text ?? ''))
      if (m === null) return null
      const hint = hints?.[m[1]]
      if (typeof hint !== 'string' || hint === '') return null
      return m[2] === '' ? ` ${hint}` : hint
    }

    // ── 옵션 자동완성(순수 함수) ────────────────────────────────
    // 고를 말 낱말: 소문자 영어·숫자·하이픈, 앞에 대시 0~2개(`--diff`, `polish`, `pre-commit`).
    const KEYWORD = /^-{0,2}[a-z0-9][a-z0-9-]*$/u
    // `/이름` 뒤에 공백과 인자가 있는 글.
    const SKILL_ARGS = /^\/([a-z0-9]+(?:-[a-z0-9]+)*)\s+(\S[\s\S]*)$/u
    // 치는 중인 옵션 토큰: 대시 둘 뒤에 한 글자 이상.
    const TYPED_OPTION = /^--[a-z0-9][a-z0-9-]*$/u
    const TYPED_WORD = /^[a-z0-9][a-z0-9-]*$/u

    /**
     * 안내 문자열에서 고를 말을 안내 순서대로 뽑는다. `[…]` 묶음마다 `|`로 나눈 선택지의
     * 앞부분 소문자 영어 낱말(여러 개면 이어서)이 고를 말이다.
     * - `|`로 둘 이상 나뉜 선택지(`[prompt|fix|reset]`, `[off|메시지]`)는 설명 없는 소문자 낱말도 고를 말로 쓴다.
     * - 단일 `[…]` 묶음은 뒤에 설명이 붙은 것만 쓰고, `[URL]`·`[경로]`·`[task]` 같은 자리 표시는 뺀다.
     * @returns {{ word: string, option: boolean }[]} option은 `-`로 시작하는 옵션인지.
     */
    function hintChoices(hint) {
      const out = []
      for (const group of String(hint ?? '').match(/\[(?:[^\[\]]|\[[^\]]*\])*\]/gu) ?? []) {
        const parts = group.slice(1, -1).split('|')
        const allowBare = parts.length >= 2
        for (const part of parts) {
          const words = part.trim().split(/\s+/u).filter(Boolean)
          let n = 0
          while (n < words.length && KEYWORD.test(words[n])) n += 1
          if (n === 0 || (!allowBare && n === words.length)) continue
          const word = words.slice(0, n).join(' ')
          if (!out.some((choice) => choice.word === word)) out.push({ word, option: word.startsWith('-') })
        }
      }
      return out
    }

    /**
     * 인자 문자열(`args`)이 안내(`hint`)의 고를 말과 맞을 때 남은 글자를 돌려준다. 없으면 null.
     * - `--`로 시작하는 토큰은 인자 어디서나 옵션과 맞춘다. 이미 친 옵션은 다시 권하지 않는다.
     * - 그냥 낱말은 앞 인자가 옵션뿐일 때(첫 인자)만 하위 명령과 맞춘다. `branch diff`처럼 두 낱말이면 이어서 맞춘다.
     * - 공백으로 끝나거나, 다 쳤거나, 맞는 것이 없으면 null.
     */
    function completeArgs(args, hint) {
      const raw = String(args ?? '')
      if (raw === '' || /\s$/u.test(raw)) return null
      if (typeof hint !== 'string' || hint === '') return null
      const trimmed = raw.trimStart()
      if (trimmed === '') return null
      const tokens = trimmed.split(/\s+/u)
      const typed = tokens[tokens.length - 1]
      const before = tokens.slice(0, -1)
      let phrase
      let option
      if (typed.startsWith('-')) {
        if (!TYPED_OPTION.test(typed)) return null
        phrase = typed
        option = true
      } else {
        if (!TYPED_WORD.test(typed)) return null
        phrase = [...before.filter((token) => !token.startsWith('-')), typed].join(' ')
        option = false
      }
      for (const choice of hintChoices(hint)) {
        if (choice.option !== option || choice.word === phrase || !choice.word.startsWith(phrase)) continue
        if (option && before.includes(choice.word)) continue
        return choice.word.slice(phrase.length)
      }
      return null
    }

    /** 입력이 `/이름 … 치는중` 모양일 때 안내의 고를 말 가운데 첫 번째로 맞는 것의 남은 글자. 없으면 null. */
    function completeOption(text, hints) {
      const m = SKILL_ARGS.exec(String(text ?? ''))
      if (m === null) return null
      return completeArgs(m[2], hints?.[m[1]])
    }

    /** CSS 문자열 값(`"[prompt|fix|reset]"`)에서 따옴표와 양끝 공백을 뗀다. 아니면 null. */
    function unquoteCssString(raw) {
      const trimmed = String(raw ?? '').trim()
      if (trimmed.length < 2) return null
      try {
        const parsed = JSON.parse(trimmed)
        if (typeof parsed !== 'string') return null
        const clean = parsed.trim()
        return clean === '' ? null : clean
      } catch {
        return null
      }
    }

    /** "사용자 전용 · "을 뗀 설명. 그 표시로 시작하지 않으면 null. */
    function stripUserOnly(text) {
      if (typeof text !== 'string') return null
      for (const label of USER_ONLY_LABELS) {
        const prefix = label + SEPARATOR
        if (text.startsWith(prefix)) return text.slice(prefix.length)
      }
      return null
    }

    /**
     * DSH가 그린 스킬 설명(원문)을 메뉴에 보일 글로 바꾼다. 사용자 전용은 표시를 떼고, 나머지는 AI 표시를 붙인다.
     * 호스트가 현재 언어의 짧은 요약(label)을 주면 사용자 전용·AI 호출 가능 줄 모두 원문 대신 그것을 보인다.
     * 사용자 전용 이름이라도 AI가 다른 이름으로 같은 스킬을 부를 수 있으면(aiAlso) AI 표시를 붙인다.
     */
    function relabel(original, locale, label, aiAlso = false) {
      const userOnly = stripUserOnly(original)
      const custom = typeof label === 'string' && label !== '' ? label : null
      if (userOnly !== null) {
        const body = custom ?? userOnly
        return aiAlso ? `${AI_LABELS[locale] ?? AI_LABELS.en}${SEPARATOR}${body}` : body
      }
      const body = custom ?? original
      return `${AI_LABELS[locale] ?? AI_LABELS.en}${SEPARATOR}${body}`
    }

    // 우리가 쓴 글자를 기억한다(text 노드 → { shown, original }). DSH가 새 원문을 쓰면 shown과 달라져 다시 고친다.
    const written = new WeakMap()

    /** 줄의 설명 칸: 글자 하나만 든 span 가운데 이름(첫 칸)이 아닌 마지막 것. 없으면 null. */
    function descriptionNode(row) {
      const spans = [...row.children].filter((span) => span.tagName === 'SPAN' && span.childNodes.length === 1 && span.firstChild.nodeType === 3)
      return spans.length >= 2 && spans[0] === row.children[0] ? spans[spans.length - 1].firstChild : null
    }

    /** 카드 안 `/` 메뉴의 스킬 줄 설명 표시를 맞춘다. 고친 칸 수를 돌려준다. */
    function cleanMenu(card, locale = 'en', labels = {}, aiAlso = []) {
      const aiSet = aiAlso instanceof Set ? aiAlso : new Set(aiAlso)
      let changed = 0
      for (const menu of card.querySelectorAll(MENU)) {
        for (const row of menu.querySelectorAll(SKILL_ROW)) {
          const node = descriptionNode(row)
          if (node === null) continue
          const memo = written.get(node)
          const original = memo !== undefined && memo.shown === node.nodeValue ? memo.original : node.nodeValue
          const name = String(row.children[0].textContent ?? '').trim().replace(/^\//u, '')
          const shown = relabel(original, locale, labels?.[name], aiSet.has(name))
          if (shown === node.nodeValue) continue
          node.nodeValue = shown
          written.set(node, { shown, original })
          changed += 1
        }
      }
      return changed
    }

    // ── 4. 설명 기반 `/` 스킬 검색(한국어 · 초성 · 영문 보조) ────
    const HAS_KOREAN = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/u
    const HAS_ASCII_ALNUM = /[a-z0-9]/u
    const INITIAL = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
    const INITIAL_SET = new Set([...INITIAL])
    const MEDIAL = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ']
    const FINAL = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
    const WORD_SPLIT = /[\s·,/()[\]]+/u
    const ASCII_SUBTOKEN_SPLIT = /[^a-z0-9]+/u
    const MAX_PREPARED_CACHE = 2000
    const preparedCache = new Map()

    /** 비교용 글: 소문자, 한글 음절·조합 자모를 호환 낱자로 푼다. */
    function fold(value) {
      let out = ''
      for (const ch of String(value ?? '').normalize('NFC').toLowerCase()) {
        const cp = ch.codePointAt(0)
        const syl = cp - 0xac00
        if (syl >= 0 && syl < 11172) {
          out += INITIAL[Math.floor(syl / 588)] + MEDIAL[Math.floor((syl % 588) / 28)] + FINAL[syl % 28]
        } else if (cp >= 0x1100 && cp <= 0x1112) {
          out += INITIAL[cp - 0x1100]
        } else if (cp >= 0x1161 && cp <= 0x1175) {
          out += MEDIAL[cp - 0x1161]
        } else if (cp >= 0x11a8 && cp <= 0x11c2) {
          out += FINAL[cp - 0x11a7]
        } else {
          out += ch
        }
      }
      return out
    }

    /** 한글 음절·조합 초성을 호환 초성 자음으로 뽑는다. koreanOnly면 초성 외 글자는 뺀다. */
    function chosungOf(value, koreanOnly = false) {
      let out = ''
      for (const ch of String(value ?? '').normalize('NFC').toLowerCase()) {
        const cp = ch.codePointAt(0)
        const syl = cp - 0xac00
        if (syl >= 0 && syl < 11172) {
          out += INITIAL[Math.floor(syl / 588)]
        } else if (cp >= 0x1100 && cp <= 0x1112) {
          out += INITIAL[cp - 0x1100]
        } else if (INITIAL_SET.has(ch)) {
          out += ch
        } else if (!koreanOnly) {
          out += ch
        }
      }
      return out
    }

    /** 설명 문자열에서 영문·숫자 단어(원 토큰과 기호 분리 토큰)를 뽑는다. */
    function extractAsciiWords(text) {
      const out = []
      const seen = new Set()
      const add = (w) => {
        if (w !== '' && HAS_ASCII_ALNUM.test(w) && !seen.has(w)) {
          seen.add(w)
          out.push(w)
        }
      }
      for (const word of text.split(WORD_SPLIT)) {
        if (!word) continue
        add(word)
        for (const sub of word.split(ASCII_SUBTOKEN_SPLIT)) add(sub)
      }
      return out
    }

    /** 짧은 설명 한 건의 검색용 전처리 결과를 캐시한다. */
    function prepareDescription(desc) {
      const cached = preparedCache.get(desc)
      if (cached !== undefined) return cached
      const sep = desc.indexOf(SEPARATOR)
      const summary = (sep >= 0 ? desc.slice(0, sep) : desc).normalize('NFC').toLowerCase()
      const rest = (sep >= 0 ? desc.slice(sep + SEPARATOR.length) : '').normalize('NFC').toLowerCase()
      const words = summary.split(WORD_SPLIT).filter(Boolean)
      const summaryCompact = summary.replace(/\s+/gu, '')
      const restCompact = rest.replace(/\s+/gu, '')
      const entry = {
        summary,
        rest,
        words,
        summaryFoldWords: words.map(fold),
        summaryCompact,
        summaryFold: fold(summary),
        summaryFoldCompact: fold(summaryCompact),
        restCompact,
        restFoldCompact: fold(restCompact),
        summaryChosungWords: words.map((w) => chosungOf(w, true)).filter(Boolean),
        summaryChosungCompact: chosungOf(summaryCompact),
        summaryChosungKoreanOnly: chosungOf(summaryCompact, true),
        restChosungCompact: chosungOf(restCompact),
        restChosungKoreanOnly: chosungOf(restCompact, true),
        summaryAsciiWords: extractAsciiWords(summary),
        restAsciiWords: rest === '' ? [] : extractAsciiWords(rest),
      }
      if (preparedCache.size >= MAX_PREPARED_CACHE) preparedCache.clear()
      preparedCache.set(desc, entry)
      return entry
    }

    /** 스킬 줄에 실제로 보이는 짧은 설명(현재 언어 요약 우선, 없으면 "사용자 전용 · " 제외 원문). */
    function shortDescriptionOf(item, labels) {
      const label = labels?.[item?.name]
      if (typeof label === 'string' && label !== '') return label
      const stripped = stripUserOnly(item?.description)
      if (stripped !== null) return stripped
      return String(item?.description ?? '')
    }

    /** 입력이 2글자 이상 순수 초성 자음만으로 이뤄져 있으면 호환 초성열을, 아니면 빈 문자열을 돌려준다. */
    function chosungQueryOf(qRaw) {
      let out = ''
      for (const ch of qRaw) {
        const cp = ch.codePointAt(0)
        if (cp >= 0x1100 && cp <= 0x1112) out += INITIAL[cp - 0x1100]
        else if (INITIAL_SET.has(ch)) out += ch
        else return ''
      }
      return out.length >= 2 ? out : ''
    }

    /**
     * 한국어 키워드(완성 글자 · 조합 중 자모 · 2글자 이상 초성)로 스킬을 짧은 설명 기준에서 찾는다.
     * - 본 요약(` · ` 앞부분)의 낱말 시작 → 본 요약 포함 → 공백 뺀 본 요약 → 조합 중 낱자 일치 → 입력 안내(`[...]`) → 초성 순서.
     * - 반환 항목 객체(`{ name, description }`)는 원본 그대로 두어 `cleanMenu` 표시와 충돌하지 않게 한다.
     */
    function rankSkillsByDescription(items, query, labels = {}) {
      const qRaw = String(query ?? '').normalize('NFC').toLowerCase().replace(/\s+/gu, '')
      if (qRaw === '') return [...items]
      const qFold = fold(qRaw)
      const qChosung = chosungQueryOf(qRaw)
      const chosungSearch = qChosung !== ''
      const scored = []
      items.forEach((item, index) => {
        const desc = shortDescriptionOf(item, labels)
        if (!desc) return
        const p = prepareDescription(desc)
        let score = -1
        if (p.words.some((w) => w.startsWith(qRaw))) score = 0
        else if (p.summary.includes(qRaw)) score = 1
        else if (p.summaryCompact.includes(qRaw)) score = 2
        else if (p.summaryFoldWords.some((w) => w.startsWith(qFold))) score = 3
        else if (p.summaryFold.includes(qFold)) score = 4
        else if (p.summaryFoldCompact.includes(qFold)) score = 5
        else if (p.rest !== '' && (p.restCompact.includes(qRaw) || p.restFoldCompact.includes(qFold))) score = 6
        else if (chosungSearch) {
          if (p.summaryChosungWords.some((w) => w.startsWith(qChosung))) score = 7
          else if (p.summaryChosungCompact.includes(qChosung) || p.summaryChosungKoreanOnly.includes(qChosung)) score = 8
          else if (p.rest !== '' && (p.restChosungCompact.includes(qChosung) || p.restChosungKoreanOnly.includes(qChosung))) score = 9
        }
        if (score >= 0) scored.push({ item, index, score })
      })
      return scored.sort((a, b) => a.score - b.score || a.index - b.index).map((entry) => entry.item)
    }

    /**
     * 영문·숫자 2글자 이상 검색어일 때 짧은 설명에 포함된 영문 단어(PR, GIF, CLI, Workers 등)로 보조 검색한다.
     * 이름 일치 결과 뒤에 이어 붙이는 용도다.
     */
    function rankSkillsByAsciiDescription(items, query, labels = {}) {
      const qRaw = String(query ?? '').normalize('NFC').toLowerCase().replace(/\s+/gu, '')
      if (qRaw.length < 2 || !HAS_ASCII_ALNUM.test(qRaw)) return []
      const scored = []
      items.forEach((item, index) => {
        const desc = shortDescriptionOf(item, labels)
        if (!desc) return
        const p = prepareDescription(desc)
        let score = -1
        if (p.summaryAsciiWords.some((w) => w === qRaw)) score = 0
        else if (p.summaryAsciiWords.some((w) => w.startsWith(qRaw))) score = 1
        else if (qRaw.length >= 3 && p.summaryAsciiWords.some((w) => w.includes(qRaw))) score = 2
        else if (p.restAsciiWords.some((w) => w === qRaw)) score = 3
        else if (p.restAsciiWords.some((w) => w.startsWith(qRaw))) score = 4
        else if (qRaw.length >= 3 && p.restAsciiWords.some((w) => w.includes(qRaw))) score = 5
        if (score >= 0) scored.push({ item, index, score })
      })
      return scored.sort((a, b) => a.score - b.score || a.index - b.index).map((entry) => entry.item)
    }

    const CORDIS_ORIGINAL = Symbol.for('cordis.original')

    function unwrapService(service) {
      if (!service || typeof service !== 'object') return null
      return service[CORDIS_ORIGINAL] ?? service
    }

    const HAS_NON_ASCII = /[^\x00-\x7f]/u

    /** 비영어 다국어(중국어·일본어·러시아어·악센트 문자 등) 검색어로 현재 언어의 짧은 설명을 찾는다. */
    function rankSkillsByLocalizedText(items, query, labels = {}) {
      const qRaw = String(query ?? '').normalize('NFC').toLowerCase().trim()
      if (qRaw === '') return []
      const qCompact = qRaw.replace(/\s+/gu, '')
      const scored = []
      items.forEach((item, index) => {
        const desc = shortDescriptionOf(item, labels)
        if (!desc) return
        const p = prepareDescription(desc)
        let score = -1
        if (p.words.some((w) => w.startsWith(qRaw))) score = 0
        else if (p.summary.includes(qRaw)) score = 1
        else if (qCompact !== '' && p.summaryCompact.includes(qCompact)) score = 2
        else if (p.rest !== '' && (p.rest.includes(qRaw) || (qCompact !== '' && p.restCompact.includes(qCompact)))) score = 3
        if (score >= 0) scored.push({ item, index, score })
      })
      return scored.sort((a, b) => a.score - b.score || a.index - b.index).map((entry) => entry.item)
    }

    /** `inputTriggers`의 `skill` 소스 `candidates`를 감싸 한국어·다국어·영문 설명 키워드로도 찾는다. */
    function installSkillSearch(scope) {
      const service = unwrapService(scope.inputTriggers)
      if (service === null) return
      const patched = new Map()

      const patchSource = (src) => {
        if (!src || src.trigger !== '/' || src.name !== 'skill' || typeof src.candidates !== 'function') return
        if (patched.has(src) || Object.isFrozen(src)) return
        const origCandidates = src.candidates
        patched.set(src, origCandidates)
        src.candidates = async (session, request) => {
          const query = request?.query
          if (typeof query !== 'string' || query === '') {
            return origCandidates.call(src, session, request)
          }
          if (HAS_KOREAN.test(query)) {
            const all = await origCandidates.call(src, session, { ...request, query: '' })
            if (request?.signal?.aborted) return []
            return rankSkillsByDescription(all, query, store.get().labels)
          }
          if (HAS_NON_ASCII.test(query)) {
            const [nameMatches, all] = await Promise.all([
              origCandidates.call(src, session, request),
              origCandidates.call(src, session, { ...request, query: '' }),
            ])
            if (request?.signal?.aborted) return []
            const seen = new Set(nameMatches.map((item) => item.name))
            const extra = rankSkillsByLocalizedText(
              all.filter((item) => !seen.has(item.name)),
              query,
              store.get().labels,
            )
            return extra.length === 0 ? nameMatches : [...nameMatches, ...extra]
          }
          const qLower = query.trim().toLowerCase()
          if (qLower.length < 2 || !HAS_ASCII_ALNUM.test(qLower)) {
            return origCandidates.call(src, session, request)
          }
          const [nameMatches, all] = await Promise.all([
            origCandidates.call(src, session, request),
            origCandidates.call(src, session, { ...request, query: '' }),
          ])
          if (request?.signal?.aborted) return []
          const seen = new Set(nameMatches.map((item) => item.name))
          const extra = rankSkillsByAsciiDescription(
            all.filter((item) => !seen.has(item.name)),
            qLower,
            store.get().labels,
          )
          return extra.length === 0 ? nameMatches : [...nameMatches, ...extra]
        }
      }

      const refreshOpen = () => {
        const controllers = service.live?.controllers?.values
        if (!controllers) return
        for (const controller of controllers) controller.refreshOpenMenu?.()
      }

      scope.effect(() => {
        for (const src of service.live?.sources ?? []) patchSource(src)

        const hadOwnRegister = Object.prototype.hasOwnProperty.call(service, 'registerSource')
        const origRegister = service.registerSource
        let wrappedRegister
        if (typeof origRegister === 'function') {
          wrappedRegister = function (src, ...rest) {
            patchSource(src)
            return origRegister.call(this, src, ...rest)
          }
          service.registerSource = wrappedRegister
        }

        let lastLabelsKey = JSON.stringify(store.get().labels)
        const offStore = store.subscribe(() => {
          const nextLabelsKey = JSON.stringify(store.get().labels)
          if (nextLabelsKey === lastLabelsKey) return
          lastLabelsKey = nextLabelsKey
          refreshOpen()
        })

        refreshOpen()
        return () => {
          offStore()
          if (wrappedRegister !== undefined && service.registerSource === wrappedRegister) {
            if (hadOwnRegister) service.registerSource = origRegister
            else delete service.registerSource
          }
          for (const [src, origCandidates] of patched) {
            if (src.candidates !== origCandidates) src.candidates = origCandidates
          }
          patched.clear()
          refreshOpen()
        }
      }, `${PLUGIN}: skill search`)
    }

    // ── 호스트 상태(창 하나에 하나) ─────────────────────────────
    const SUPPORTED_LOCALES = new Set(['ko', 'en', 'zh', 'ja', 'es', 'fr', 'de', 'ru', 'pt'])
    function normalizeClientLocale(raw) {
      if (typeof raw !== 'string' || raw.trim() === '') return undefined
      const primary = raw.trim().split(/[-_]/u)[0].toLowerCase()
      return SUPPORTED_LOCALES.has(primary) ? primary : 'en'
    }

    function createStore() {
      let value = {
        locale: normalizeClientLocale(typeof document !== 'undefined' ? document.documentElement?.lang : '') ?? 'en',
        hints: {},
        labels: {},
        aiAlso: [],
        restart: false,
      }
      let inflight = null
      const listeners = new Set()
      const refresh = () => {
        inflight ??= fetch(ROUTE, { cache: 'no-store' })
          .then((response) => (response.ok ? response.json() : null))
          .then((body) => {
            if (body && typeof body === 'object') {
              const fallback = normalizeClientLocale(typeof document !== 'undefined' ? document.documentElement?.lang : '') ?? 'en'
              value = {
                locale: normalizeClientLocale(body.locale) ?? fallback,
                hints: body.hints ?? {},
                labels: body.labels ?? {},
                aiAlso: Array.isArray(body.aiAlso) ? body.aiAlso : [],
                restart: body.restart === true,
              }
              for (const listener of listeners) listener()
            }
          })
          .catch(() => { })
          .finally(() => { inflight = null })
        return inflight
      }
      return {
        get: () => value,
        refresh,
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      }
    }
    const store = createStore()

    function useStore() {
      const [, tick] = useState(0)
      useEffect(() => store.subscribe(() => tick((n) => n + 1)), [])
      return store.get()
    }

    // ── 1. 입력 안내 ────────────────────────────────────────────
    // `/`·`@` 자동완성 메뉴와 명령 인자 고르기 창(enter-keys와 같은 표시). 열려 있으면 Tab은 DSH 몫이다.
    const OPEN_MENU = '[data-trigger-menu], [data-composer-overlay] [role="listbox"]'
    const ACCEPT_KEYS = new Set(['Tab', 'ArrowRight'])

    /** 커서가 한 점이고 편집 루트 글의 맨 끝인지. 회색 안내는 마지막 줄 끝에 그려지므로 그 자리에서만 채운다. */
    function caretAtEnd(input) {
      const selection = window.getSelection?.()
      if (!selection || selection.rangeCount === 0 || !selection.isCollapsed) return false
      const caret = selection.getRangeAt(0)
      if (!input.contains(caret.startContainer)) return false
      const after = document.createRange()
      after.setStart(caret.startContainer, caret.startOffset)
      after.setEnd(input, input.childNodes.length)
      return after.toString() === ''
    }

    /** 커서 자리에 글을 넣는다. DSH 키맵의 붙여넣기(PASTE_COMMAND → pasteText)가 받아 넣는다(enter-keys와 같은 길). */
    function insertViaPaste(input, text) {
      const data = new DataTransfer()
      data.setData('text/plain', text)
      const event = new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true })
      input.dispatchEvent(event)
      return event.defaultPrevented
    }

    /** 한 `<p>` 안에 Shift+Enter(`LineBreakNode`)로 생긴 `<br>` 줄바꿈이 있는지. */
    function hasInlineLineBreak(input) {
      const brs = input.querySelectorAll('br')
      if (brs.length >= 2) return true
      if (brs.length === 0) return false
      const br = brs[0]
      return br.previousSibling !== null && br.nextSibling !== null
    }

    /** 카드 하나를 지켜보며 입력창 안내 변수를 넣고 빼고, 메뉴 표시를 맞춘다. DSH가 넣은 안내는 건드리지 않는다. */
    function attachHint(card) {
      let ours = null
      // 지금 보이는 회색 글이 옵션 자동완성이면 그 남은 글자(Tab·→로 채울 것).
      let completion = null
      // DSH 명령이 띄웠던 `--dsh-composer-hint`를 기억해 두어, 인자 일부를 칠 때 Tab 자동완성에 쓴다.
      const observedHints = Object.create(null)
      // 명령 칩이 입력창 바깥에 있어 `input.textContent`가 빈 채로 DSH 안내가 떴을 때의 안내.
      let activeClaimHint = null
      let observer = null
      let updating = false
      const update = () => {
        if (updating) return
        updating = true
        try {
          cleanMenu(card, store.get().locale, store.get().labels, store.get().aiAlso) // 3. 메뉴가 열리거나 다시 그려질 때·언어가 바뀔 때마다 표시를 맞춘다.
          const input = card.querySelector(INPUT)
          if (input === null) return
          const current = input.style.getPropertyValue(VAR)
          const text = input.textContent
          if (current !== '' && current !== ours) {
            const observed = unquoteCssString(current)
            if (observed !== null) {
              const m = SKILL_TOKEN.exec(String(text ?? ''))
              if (m !== null) {
                observedHints[m[1]] = observed
                activeClaimHint = null
              } else if (String(text ?? '').trim() === '') {
                activeClaimHint = observed
              }
            }
            ours = null
            completion = null
            return
          } // DSH 명령 안내가 쓰는 중
          const single = input.querySelectorAll('p').length <= 1 && !hasInlineLineBreak(input)
          const composing = input.hasAttribute('data-composer-composing')
          const { hints } = store.get()
          const trimmed = String(text ?? '').trim()
          if (trimmed === '' || trimmed.startsWith('/')) activeClaimHint = null
          const whole = single ? ghostHint(text, hints) : null
          if (single && whole === null && !composing) {
            completion = trimmed.startsWith('/')
              ? completeOption(text, { ...observedHints, ...hints })
              : activeClaimHint !== null ? completeArgs(text, activeClaimHint) : null
          } else {
            completion = null
          }
          const hint = whole ?? completion
          const next = hint === null ? null : JSON.stringify(hint)
          if (next === ours && current === (ours ?? '')) return
          if (next === null) input.style.removeProperty(VAR)
          else input.style.setProperty(VAR, next)
          ours = next
        } finally {
          observer?.takeRecords()
          updating = false
        }
      }
      // 옵션 자동완성이 보일 때만 Tab·→를 받는다. 나머지는 모두 지나보낸다.
      const onKeyDown = (event) => {
        if (completion === null || !ACCEPT_KEYS.has(event.key) || event.isTrusted === false) return
        if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return
        if (event.isComposing || event.keyCode === 229) return
        const input = card.querySelector(INPUT)
        if (input === null || !(event.target instanceof Node) || !input.contains(event.target)) return
        if (input.hasAttribute('data-composer-composing')) return
        if (ours === null || input.style.getPropertyValue(VAR) !== ours) return // DSH 안내가 대신 보이는 중
        if (card.querySelector(OPEN_MENU) !== null || document.querySelector('[data-trigger-menu]') !== null) return
        if (!caretAtEnd(input)) return
        if (typeof DataTransfer !== 'function' || typeof ClipboardEvent !== 'function') return
        event.preventDefault()
        event.stopImmediatePropagation()
        const fill = `${completion} `
        if (!insertViaPaste(input, fill)) {
          try { console.warn(`[${PLUGIN}] 옵션을 채우지 못했어요`) } catch { /* 콘솔 없음 */ }
        }
      }
      card.addEventListener('keydown', onKeyDown, true)
      observer = new MutationObserver(update)
      observer.observe(card, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style'] })
      const off = store.subscribe(update)
      update()
      return () => {
        card.removeEventListener('keydown', onKeyDown, true)
        observer.disconnect()
        off()
        const input = card.querySelector(INPUT)
        if (input !== null && ours !== null && input.style.getPropertyValue(VAR) === ours) input.style.removeProperty(VAR)
      }
    }

    function ComposerHint() {
      const ref = useRef(null)
      useEffect(() => {
        const card = ref.current?.closest(CARD) ?? null
        return card === null ? undefined : attachHint(card)
      }, [])
      return h('span', { ref, hidden: true, 'data-dsh-skill-hints': '' })
    }

    // ── 2. 다시 시작 알림 ───────────────────────────────────────
    function dismissed() {
      try { return sessionStorage.getItem(DISMISS_KEY) === '1' } catch { return false }
    }

    function RestartNotice() {
      const { restart, locale } = useStore()
      const [closed, setClosed] = useState(dismissed)
      if (!restart || closed) return null
      const t = TEXT[locale] ?? TEXT.en
      const close = () => {
        try { sessionStorage.setItem(DISMISS_KEY, '1') } catch { /* 이번 화면에서만 닫힘 */ }
        setClosed(true)
      }
      return h('div', { className: `${PLUGIN}-notice`, role: 'status' },
        h('span', { className: `${PLUGIN}-notice-text` }, t.restart),
        h('button', { type: 'button', className: `${PLUGIN}-notice-close`, 'aria-label': t.close, title: t.close, onClick: close },
          h('svg', { viewBox: '0 0 24 24', width: 16, height: 16, 'aria-hidden': true, fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' },
            h('path', { d: 'M18 6 6 18M6 6l12 12' }))))
    }

    // ── 5. 명령 출력 상자 원클릭 복사 버튼 ──────────────────────
    const CMD_COPY_ATTR = 'data-dsh-cmd-copy-bar'
    // 오른쪽 사이드바 파일 미리 보기(본문·머리줄)와 마크다운 플러그인의 복사·다운로드 막대는 명령 출력 상자가 아니에요.
    const CMD_COPY_EXCLUDE = '[data-composer-card], [data-plugin], .ds-markdown, [data-markdown-variant], .markdown-body, .dshmdc, .dshtr-root, .dpv-root, .dpv-panel, .xterm, .cm-editor, .monaco-editor, nav, aside, [data-textpreview-body], [data-document-markdown], [data-dsh-doc-export-bar], [data-dsh-file-actions], [data-textpreview-path]'
    const CMD_COPY_TEXT = {
      ko: { copy: '복사', copied: '복사됨', failed: '복사 실패', label: '명령 출력 전체 복사' },
      en: { copy: 'Copy', copied: 'Copied', failed: 'Failed', label: 'Copy full command output' },
      zh: { copy: '复制', copied: '已复制', failed: '复制失败', label: '复制完整命令输出' },
      ja: { copy: 'コピー', copied: 'コピー済み', failed: 'コピー失敗', label: 'コマンド出力をすべてコピー' },
      es: { copy: 'Copiar', copied: 'Copiado', failed: 'Error al copiar', label: 'Copiar toda la salida del comando' },
      fr: { copy: 'Copier', copied: 'Copié', failed: 'Échec', label: 'Copier toute la sortie de la commande' },
      de: { copy: 'Kopieren', copied: 'Kopiert', failed: 'Fehlgeschlagen', label: 'Gesamte Befehlsausgabe kopieren' },
      ru: { copy: 'Копировать', copied: 'Скопировано', failed: 'Ошибка', label: 'Копировать весь вывод команды' },
      pt: { copy: 'Copiar', copied: 'Copiado', failed: 'Falha ao copiar', label: 'Copiar toda a saída do comando' },
    }
    const ICON_COPY = '<svg class="dshsh-copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>'
    const ICON_CHECK = '<svg class="dshsh-copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>'

    /** 명령 출력 상자 안의 실제 텍스트만 추출한다(주입한 복사 버튼 바는 제외). */
    function commandOutputText(box) {
      if (!box) return ''
      const parts = []
      for (const node of box.childNodes ?? []) {
        if (node.nodeType === 1 && node.hasAttribute?.(CMD_COPY_ATTR)) continue
        parts.push(node.textContent ?? '')
      }
      return parts.join('').trim()
    }

    function isHiddenEl(el) {
      if (!el || el.nodeType !== 1) return true
      if (el.hidden || el.getAttribute?.('aria-hidden') === 'true') return true
      if (el.style?.display === 'none' || el.style?.visibility === 'hidden') return true
      return false
    }

    function isVisibleEl(el) {
      for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
        if (isHiddenEl(cur)) return false
      }
      return true
    }

    function hasToggleButton(el) {
      let cur = el?.parentElement ?? null
      for (let depth = 0; depth < 4 && cur; depth += 1, cur = cur.parentElement) {
        if (cur.querySelector?.('button, [role="button"]') !== null) return true
      }
      return false
    }

    function isCopyableCommandBox(el) {
      if (!el || el.nodeType !== 1) return false
      if (el.closest?.(CMD_COPY_EXCLUDE)) return false
      if (!isVisibleEl(el)) return false
      if (el.querySelector?.('textarea, input, [contenteditable="true"], .ds-markdown, [data-markdown-variant], .markdown-body')) return false
      const text = commandOutputText(el)
      return text.includes('\n') || text.length >= 20
    }

    function findNextPanel(btn) {
      let anchor = btn
      for (let depth = 0; depth < 3 && anchor; depth += 1, anchor = anchor.parentElement) {
        if (anchor.matches?.(CMD_COPY_EXCLUDE)) return null
        const sib = anchor.nextElementSibling
        if (sib && isVisibleEl(sib)) return sib
      }
      return null
    }

    /** 채팅 화면에서 펼쳐진 슬래시 명령 출력 상자(`/tool-repairs prompt` 등)를 찾는다. */
    function findCommandOutputBoxes(doc) {
      if (!doc || typeof doc.querySelectorAll !== 'function') return []
      const picked = []
      const add = (el) => {
        if (!isCopyableCommandBox(el)) return
        if (picked.some((p) => p === el || p.contains?.(el) || el.contains?.(p))) return
        picked.push(el)
      }
      for (const pre of doc.querySelectorAll('pre')) {
        if (hasToggleButton(pre)) add(pre)
      }
      for (const btn of doc.querySelectorAll('button, [role="button"]')) {
        if (btn.closest?.(CMD_COPY_EXCLUDE)) continue
        const expanded = btn.getAttribute?.('aria-expanded')
        if (expanded === 'false') continue
        const label = String(btn.textContent ?? '').trim()
        if (label === '') continue
        const sib = findNextPanel(btn)
        if (!sib) continue
        const innerPre = sib.tagName === 'PRE' ? sib : sib.querySelector?.('pre')
        if (innerPre) {
          add(innerPre)
          continue
        }
        if (sib.tagName !== 'DIV' || sib.querySelector?.('button, [role="button"], input, textarea')) continue
        const bodyText = commandOutputText(sib)
        // aria-expanded="true"가 명시되지 않은 토글 버튼은 여러 줄 출력 상자일 때만 잡는다.
        if (expanded === 'true' || (bodyText.includes('\n') && bodyText.length >= 40)) {
          add(sib)
        }
      }
      return picked
    }

    async function copyPlainText(text, win = typeof window !== 'undefined' ? window : undefined) {
      const value = String(text ?? '')
      if (value === '') return false
      const nav = win?.navigator
      if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
        try {
          await nav.clipboard.writeText(value)
          return true
        } catch {
          // 클립보드 API가 막힌 환경이면 아래 execCommand로 폴백한다.
        }
      }
      const doc = win?.document
      if (!doc || typeof doc.createElement !== 'function' || typeof doc.execCommand !== 'function' || !doc.body) {
        return false
      }
      const area = doc.createElement('textarea')
      area.value = value
      area.setAttribute?.('readonly', '')
      if (area.style) {
        area.style.position = 'fixed'
        area.style.top = '-9999px'
        area.style.opacity = '0'
      }
      doc.body.appendChild(area)
      try {
        area.focus?.()
        area.select?.()
        return doc.execCommand('copy') === true
      } catch {
        return false
      } finally {
        area.remove?.()
      }
    }

    /** 펼쳐진 명령 출력 상자 상단 오른쪽에 원클릭 복사 버튼을 붙인다. */
    function installCommandCopy(win) {
      const doc = win?.document
      if (!doc || !doc.body || typeof win.MutationObserver !== 'function') return () => {}
      const timers = new Set()
      const schedule = (fn, ms) => {
        const id = win.setTimeout(() => { timers.delete(id); fn() }, ms)
        timers.add(id)
        return id
      }
      const labelSet = () => CMD_COPY_TEXT[store.get().locale] ?? CMD_COPY_TEXT.en
      const setBtn = (btn, state) => {
        const t = labelSet()
        const icon = state === 'done' ? ICON_CHECK : ICON_COPY
        const text = state === 'done' ? t.copied : state === 'error' ? t.failed : t.copy
        if (state === 'idle') btn.removeAttribute('data-state')
        else btn.setAttribute('data-state', state)
        btn.setAttribute('aria-label', t.label)
        btn.title = t.label
        btn.innerHTML = `${icon}<span>${text}</span>`
      }
      const createBar = (box) => {
        const bar = doc.createElement('div')
        bar.setAttribute(CMD_COPY_ATTR, '')
        const btn = doc.createElement('button')
        btn.type = 'button'
        btn.className = `${PLUGIN}-copy-btn`
        setBtn(btn, 'idle')
        let resetTimer = 0
        btn.addEventListener('click', async (event) => {
          event.preventDefault()
          event.stopPropagation()
          const ok = await copyPlainText(commandOutputText(box), win)
          setBtn(btn, ok ? 'done' : 'error')
          if (resetTimer) win.clearTimeout(resetTimer)
          resetTimer = schedule(() => setBtn(btn, 'idle'), 1800)
        })
        bar.appendChild(btn)
        return bar
      }
      const isOwnNode = (node) => node?.nodeType === 1 && (node.hasAttribute?.(CMD_COPY_ATTR) || node.closest?.(`[${CMD_COPY_ATTR}]`))
      const decorate = () => {
        const boxes = findCommandOutputBoxes(doc)
        const boxSet = new Set(boxes)
        for (const box of boxes) {
          const existing = Array.from(box.children ?? []).find((c) => c.hasAttribute?.(CMD_COPY_ATTR))
          if (!existing) {
            const bar = createBar(box)
            if (typeof box.prepend === 'function') box.prepend(bar)
            else box.insertBefore(bar, box.firstChild)
          }
        }
        for (const bar of Array.from(doc.querySelectorAll(`[${CMD_COPY_ATTR}]`))) {
          if (!boxSet.has(bar.parentElement)) bar.remove()
        }
      }
      const relabelAll = () => {
        for (const btn of Array.from(doc.querySelectorAll(`[${CMD_COPY_ATTR}] .${PLUGIN}-copy-btn`))) {
          setBtn(btn, btn.getAttribute('data-state') || 'idle')
        }
      }
      let frame = 0
      const scheduleDecorate = () => {
        if (frame) return
        const raf = typeof win.requestAnimationFrame === 'function' ? win.requestAnimationFrame.bind(win) : (cb) => win.setTimeout(cb, 0)
        frame = raf(() => {
          frame = 0
          decorate()
        })
      }
      const observer = new win.MutationObserver((records) => {
        if (records.every((r) => isOwnNode(r.target) || (r.type === 'childList' && [...r.addedNodes, ...r.removedNodes].every(isOwnNode)))) return
        scheduleDecorate()
      })
      observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-expanded', 'hidden', 'style', 'data-state'] })
      const offStore = store.subscribe(relabelAll)
      decorate()
      return () => {
        observer.disconnect()
        offStore()
        if (frame && typeof win.cancelAnimationFrame === 'function') win.cancelAnimationFrame(frame)
        for (const id of timers) win.clearTimeout(id)
        timers.clear()
        for (const bar of Array.from(doc.querySelectorAll(`[${CMD_COPY_ATTR}]`))) bar.remove()
      }
    }

    const CSS = `
.${PLUGIN}-notice{display:flex;align-items:center;gap:4px;margin:6px 0 0;padding:0 0 0 12px;border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.12));color:var(--dsw-alias-label-primary,#1f2329);font-size:13px;line-height:20px;word-break:keep-all;overflow-wrap:break-word}
.${PLUGIN}-notice-text{flex:1;min-width:0;padding:12px 0;text-wrap:pretty}
.${PLUGIN}-notice-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-secondary,#646a73);cursor:pointer;border-radius:var(--dsw-radius-sm,6px)}
@media (hover:hover){.${PLUGIN}-notice-close:hover{color:var(--dsw-alias-label-primary,#1f2329)}}
.${PLUGIN}-notice-close:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,#3d7be0);outline-offset:-4px}
.${PLUGIN}-notice-close svg{display:block}
[${CMD_COPY_ATTR}]{position:sticky;top:0;z-index:2;display:flex;justify-content:flex-end;align-items:center;width:100%;box-sizing:border-box;margin:0 0 6px;padding:0;white-space:normal;font-family:var(--dsw-font-family,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Segoe UI",sans-serif);word-break:keep-all}
.${PLUGIN}-copy-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;min-height:28px;padding:0 10px;margin:0;border:1px solid var(--dsw-alias-border-l2,rgba(15,23,42,.12));border-radius:7px;background:var(--dsw-alias-bg-layer-2,rgba(15,23,42,.04));color:var(--dsw-alias-label-secondary,#5a6270);font:inherit;font-size:12px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer;user-select:none;-webkit-user-select:none}
body[data-ds-dark-theme] .${PLUGIN}-copy-btn,:root[data-theme="dark"] .${PLUGIN}-copy-btn{background:var(--dsw-alias-bg-layer-2,rgba(255,255,255,.06));border-color:var(--dsw-alias-border-l2,rgba(255,255,255,.14));color:var(--dsw-alias-label-secondary,#b4b8c0)}
@media (hover:hover){
  .${PLUGIN}-copy-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(38,49,72,.08));color:var(--dsw-alias-label-primary,#1f2329)}
  body[data-ds-dark-theme] .${PLUGIN}-copy-btn:hover,:root[data-theme="dark"] .${PLUGIN}-copy-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(255,255,255,.12));color:var(--dsw-alias-label-primary,#eef1f4)}
}
.${PLUGIN}-copy-btn[data-state="done"]{color:var(--dsw-alias-state-business-primary,#3d7be0)}
body[data-ds-dark-theme] .${PLUGIN}-copy-btn[data-state="done"],:root[data-theme="dark"] .${PLUGIN}-copy-btn[data-state="done"]{color:var(--dsw-alias-state-business-primary,#7aaaff)}
.${PLUGIN}-copy-btn[data-state="error"]{color:var(--dsw-alias-state-error-primary,#c9372c)}
.${PLUGIN}-copy-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0));outline-offset:1px}
.${PLUGIN}-copy-btn .dshsh-copy-icon{display:block;flex:none;width:14px;height:14px;pointer-events:none}
@media (pointer:coarse){.${PLUGIN}-copy-btn{min-height:44px;padding:0 12px}}
`

    // ── `/` 메뉴 줄 모양과 새 세션의 결과 ─────────────────────────
    // DSH는 기본 명령 줄에만 아이콘과 번역 이름을 준다. Host 명령 줄은 `/` 메뉴의 `command` 공급원
    // 후보를 감싸 붙인다. 메시지를 보내기 전인 새 세션에는 DSH가 명령 기록 줄을 그리지 않으므로,
    // 그때만 결과를 입력창 알림으로 보인다. 알림 칸은 줄바꿈을 무시하므로 줄마다 끊어 보이게 한다.
    // 키트 플러그인마다 같은 코드를 둔다(플러그인끼리 코드를 나눠 쓰지 않는다).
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

    /** Lucide `lightbulb` (ISC) moved to the 16-unit menu grid with a 1-unit line, like DSH menu icons. */
    function HintsIcon({ size = 16, className }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, className, 'aria-hidden': true, focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 1.389, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('g', { transform: 'translate(8 8) scale(0.72) translate(-12 -11.85)' },
          h('path', { d: 'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5' }),
          h('path', { d: 'M9 18h6' }), h('path', { d: 'M10 22h4' })))
    }
    const HINTS_FACE = {
      ko: '스킬 힌트',
      en: 'Skill Hints',
      zh: '技能提示',
      ja: 'スキルヒント',
      es: 'Sugerencias de habilidades',
      fr: 'Astuces de compétences',
      de: 'Skill-Hinweise',
      ru: 'Подсказки навыков',
      pt: 'Dicas de skills',
    }
    const HINTS_WORDS = ['스킬 힌트', '힌트', '입력 안내', '技能提示', 'スキルヒント', 'Sugerencias', 'Astuces', 'Hinweise', 'Подсказки', 'Dicas']

    function apply(ctx) {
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
      }, `${PLUGIN}: host state`)
      ctx.effect(() => installCommandCopy(window), `${PLUGIN}: command copy`)
      ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
        name: 'conversation.input.overlay', id: PLUGIN, order: 1001,
      }, ComposerHint))
      ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
        name: 'conversation.composer.dock', id: PLUGIN, order: 5,
      }, RestartNotice))
      if (typeof ctx.inject === 'function') {
        ctx.inject(['inputTriggers'], (scope) => installSkillSearch(scope))
        installCommandFace(ctx, { command: 'skill-hints', label: () => HINTS_FACE[store.get().locale] ?? HINTS_FACE.en, words: () => HINTS_WORDS, icon: HintsIcon })
        ctx.inject(['locale'], (scope) => {
          if (!scope?.locale) return
          let prev = scope.locale.getLocale?.()?.active
          const attach = () => (typeof scope.locale.subscribe === 'function'
            ? scope.locale.subscribe(() => {
                const next = scope.locale.getLocale?.()?.active
                if (next === prev) return
                prev = next
                void store.refresh()
              })
            : () => {})
          if (typeof scope.effect === 'function') scope.effect(attach, `${PLUGIN}: locale`)
          else return attach()
        })
      }
    }
    // 시험용: 순수 함수와 카드 붙이기를 연다.
    apply.testing = {
      ghostHint, hintChoices, completeArgs, completeOption, unquoteCssString, attachHint, store, stripUserOnly, relabel, cleanMenu,
      commandOutputText, findCommandOutputBoxes, copyPlainText, installCommandCopy,
      USER_ONLY_LABELS, AI_LABELS, fold, chosungOf, shortDescriptionOf, rankSkillsByDescription,
      rankSkillsByAsciiDescription, rankSkillsByLocalizedText, installSkillSearch,
      HintsIcon, wrapCommandRow, showInBlankSession,
    }

    return { inject: ['slots'], apply }
  },
})
