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
    function rankGuides(guides, query) {
      const q = fold(query).trim()
      if (q === '') return [...guides]
      const scored = []
      guides.forEach((guide, index) => {
        const nameFold = guide._nameFold ?? fold(guide.name)
        const keys = guide._keys ?? [guide.name, guide.name.replace(/^gpsm?-?/u, ''), guide.title, ...String(guide.title ?? '').split(/[\s·,/]+/u)].map(fold).filter((key) => key !== '')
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

    /** 칩이 AI에게 가는 모양: 표시용 머리표 + 안내 본문. */
    function serializeGuide(guide) {
      // 본문에 우연히 닫는 태그가 섞여 있으면 보낸 말 칩 규칙이 중간에 끊길 수 있어 이스케이프한다.
      const safeBody = String(guide.body).replace(/<\/(gpsm|gps)-guide>/giu, '&lt;/$1-guide>')
      return [
        `<gpsm-guide name="${guide.name}" title="${escapeAttr(guide.title)}">`,
        `사용자가 DSH 입력창의 GPSM 메뉴에서 고른 안내 스킬 \`${guide.name}\`의 본문이다. 아래 「AI가 할 일」을 그대로 따른다. 이 메시지에서 이 블록 밖에 쓴 글이 이 스킬의 인자(사용자 상황)이고, 없으면 인자 없이 시작한다.`,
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
                  _keys: [guide.name, guide.name.replace(/^gpsm?-?/u, ''), guide.title, ...String(guide.title ?? '').split(/[\s·,/]+/u)]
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
        return rankGuides(guides, query).map((guide) => ({
          name: guide.name,
          label: guide.title,
          description: [guide.summary, guide.hint].filter((part) => typeof part === 'string' && part !== '').join(' · '),
          icon: MenuCompassIcon,
        }))
      },
      warm() {
        void store.refresh()
      },
      onPick({ candidate }) {
        const guide = store.find(candidate.name)
        if (guide === undefined) return undefined
        return { insert: { source: SOURCE, ref: guide.name, label: chipLabel(guide.title), clipboardText: `/${guide.name}` } }
      },
      codec: {
        clipboardText: (ref) => `/${ref}`,
        async serialize(ref, signal) {
          if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : new Error('aborted')
          // 보낼 때는 늘 새로 받아, 안내를 고친 뒤 DSH를 다시 켜지 않아도 새 본문이 간다.
          await store.refresh({ force: true, signal })
          if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : new Error('aborted')
          const guide = store.find(ref)
          if (guide === undefined) throw new Error(`GPSM: 안내 "${ref}"를 찾지 못했어요(~/.agents/skills/gpsm)`)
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
      const label = chipLabel(node.data.title)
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
