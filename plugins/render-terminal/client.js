/**
 * 터미널 블록 for DSH — 화면 쪽.
 *
 * 채팅 답의 셸 코드 블록(bash·sh·zsh·shell·fish·console·terminal)을 어두운 터미널 창 모양
 * 카드로 바꿔 그리고, 머리줄의 버튼으로 오른쪽 터미널을 열어 그 명령을 넣는다.
 *
 * - 한 줄 명령: 터미널에 써 넣고 Enter까지 보낸다(바로 실행).
 * - 여러 줄 명령: && 로 이어 위에서부터 차례로 실행한다(하나가 실패하면 멈춘다).
 * - 직접 채울 자리(<이름>·YOUR_KEY·=키 등)가 있으면 실행하지 않고 Enter 없이 넣기만 한다.
 * - 실행하면 터미널로 가는 출력을 옆에서 읽어 카드 아래 실행 화면에 보여 주고, 새 출력을 따라 내려간다.
 * - 실행 중에는 재생 버튼이 중단(■) 버튼으로 바뀌고, 끝나면 재생으로 돌아온다. 실행 중에는 다른 실행을 막고,
 *   이미 실행한 블록은 다시 누르면 한 번 확인한다.
 * - 터미널에 쓸 수 없으면 명령을 복사해 두고 알린다. 조용히 실패하지 않는다.
 *
 * DSH가 열어 둔 자리만 쓴다: 코드 블록 자리 `conversation.chat.markdown.fence`,
 * 서비스 `sidebarRight`(탭 열기)와 `webTerminals`(터미널에 쓰기).
 */
window.__ModuleLoader__.load({
  id: '@dsh-korean/render-terminal',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NAME = '@dsh-korean/render-terminal'
    const NS = 'dsh-terminal-run'
    const SLOT = 'conversation.chat.markdown.fence'
    const LAYER_ID = `${NAME}/fence`
    /** 이 언어 이름의 코드 블록을 터미널 카드로 그린다(`lang`은 DSH가 소문자로 준다). */
    const LANGS = ['bash', 'sh', 'zsh', 'shell', 'fish', 'console', 'terminal']
    /** 붙여넣기 묶음(bracketed paste)을 기본으로 켜 두는 셸. macOS 기본 bash 3.2는 모른다. */
    const PASTE_SHELLS = new Set(['zsh', 'fish'])

    // ───────── 명령 읽기 ─────────

    // 줄바꿈(\n)과 탭(\t)만 남기고 제어 문자를 지운다. ESC가 남으면 AI가 쓴 글이 터미널을 조종할 수 있다.
    const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g
    const PROMPT = /^\s*[$%❯]\s+(?=\S)/
    const HEREDOC = /(^|[^<])<<-?\s*['"\\]?[A-Za-z_]/

    /** 따옴표 밖에서 빈칸 뒤에 오는 #부터 줄 끝까지를 뗀다. */
    function stripComment(line) {
      let quote = ''
      for (let i = 0; i < line.length; i++) {
        const ch = line[i]
        if (ch === '\\' && quote !== "'") { i++; continue }
        if (quote) { if (ch === quote) quote = ''; continue }
        if (ch === '"' || ch === "'") { quote = ch; continue }
        if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i).trimEnd()
      }
      return line
    }

    // 사람이 직접 채워 넣어야 하는 자리. 그대로 실행하면 파일·설정에 자리표시 글자가 들어간다.
    const PLACEHOLDER_RULES = [
      /(?<![<\w$])<[A-Za-z가-힣][^<>\n"'`|&;$()]{0,40}>/g,
      /\b(?:YOUR|MY)_[A-Z0-9_]+\b|\b(?:REPLACE_ME|CHANGE_ME|CHANGEME)\b/g,
      /\byour[-_][A-Za-z0-9][A-Za-z0-9_.-]*/g,
      /=(?:"([가-힣]+)"|'([가-힣]+)'|([가-힣]+)|(\.\.\.|…))(?=$|[\s"'])/g,
    ]
    const QUOTED = /"(?:\\.|[^"\\])*"|'[^']*'/g

    /** 직접 채울 자리를 찾는다. argLines의 줄에서는 따옴표 밖 한글 낱말 인자도 자리로 본다. */
    function findPlaceholders(valueLines, argLines) {
      const found = []
      const add = (piece) => { if (piece && !found.includes(piece)) found.push(piece) }
      for (const line of valueLines) {
        for (const rule of PLACEHOLDER_RULES) {
          for (const match of line.matchAll(rule)) add(match.slice(1).find(Boolean) ?? match[0])
        }
      }
      for (const line of argLines) {
        for (const word of line.replace(QUOTED, ' ').split(/\s+/)) if (/^[가-힣]+$/.test(word)) add(word)
      }
      return found
    }

    /** 줄이 \ 하나로 끝나면(다음 줄로 이어짐) 그 \를 뗀 글을, 아니면 null을 돌려준다. */
    function continuation(line) {
      const body = line.trimEnd()
      const slashes = /\\+$/.exec(body)
      return slashes && slashes[0].length % 2 === 1 ? body.slice(0, -1) : null
    }

    /**
     * 코드 블록 글을 화면에 그릴 줄과 터미널에 넣을 명령으로 나눈다.
     * @param {string} code
     * @returns {{lines: {kind: 'command'|'continued'|'output'|'comment'|'blank'|'script', text: string}[], commands: string[],
     *   single: boolean, runnable: boolean, script: boolean, pasteText: string, copyText: string}}
     */
    function parseCommands(code) {
      const text = String(code ?? '').replace(/\r\n?/g, '\n').replace(CONTROL, '').replace(/\n+$/, '')
      const raw = text === '' ? [] : text.split('\n')
      const script = raw.length > 0 && raw[0].startsWith('#!')
      const heredoc = HEREDOC.test(text)
      const lines = []
      let commands = []

      if (heredoc) {
        // here-document 안의 빈 줄·# 줄은 내용이다. 줄을 고르지 않고 통째로 넣는다.
        raw.forEach((line, i) => lines.push({ kind: line.trim() === '' ? 'blank' : i === 0 ? 'command' : 'continued', text: line }))
        commands = raw.filter((line) => line.trim() !== '')
      } else {
        const hasPrompt = raw.some((line) => PROMPT.test(line))
        let open = null
        const push = (piece) => {
          const more = continuation(piece)
          open.push((more ?? stripComment(piece)).trim())
          if (more === null) { commands.push(open.filter(Boolean).join(' ')); open = null }
        }
        for (const line of raw) {
          if (open) { lines.push({ kind: 'continued', text: line }); push(line); continue }
          if (line.trim() === '') { lines.push({ kind: 'blank', text: '' }); continue }
          if (hasPrompt) {
            if (!PROMPT.test(line)) { lines.push({ kind: 'output', text: line }); continue }
            const body = line.replace(PROMPT, '')
            lines.push({ kind: 'command', text: body })
            open = []
            push(body)
            continue
          }
          if (/^\s*#/.test(line)) { lines.push({ kind: 'comment', text: line }); continue }
          lines.push({ kind: 'command', text: line })
          open = []
          push(line)
        }
        if (open) commands.push(open.filter(Boolean).join(' '))
        commands = commands.filter(Boolean)
        var prompted = hasPrompt
      }

      return {
        // 스크립트 파일 내용은 터미널에 치는 명령이 아니라서 줄 앞에 $를 그리지 않는다.
        lines: script ? lines.map((line) => (line.kind === 'command' ? { kind: 'script', text: line.text } : line)) : lines,
        commands,
        script,
        single: !heredoc && commands.length === 1,
        // here-document처럼 줄을 고르지 않고 통째로 넣어야 하는 블록
        block: heredoc,
        runnable: !script && commands.length > 0,
        // 채울 자리가 있으면 실행하지 않고 넣기만 한다.
        placeholders: heredoc ? findPlaceholders(raw, raw.slice(0, 1)) : findPlaceholders(commands, commands),
        pasteText: heredoc ? text : commands.join('\n'),
        copyText: prompted ? commands.join('\n') : text,
      }
    }

    const shellName = (name) => String(name ?? '').split('/').pop().replace(/^-/, '').toLowerCase()

    // 한 줄로 이으면 뜻이 달라지는 명령: 묶음 낱말(if·for…), 뒤에서 돌리기(&), 다음 줄로 이어지는 연산자, 줄 끝 세미콜론.
    const NOT_CHAINABLE = /^(if|for|while|until|case|select|function|do|then|else|elif|fi|done|esac|[{}()])(\s|$|;)|(\b(do|then|else)|[{(|&;]|\|\||&&)\s*$/

    /**
     * 터미널에 써 넣을 글자. 늘 Enter까지 보내 바로 실행한다(여러 줄도 실제로 실행한다).
     * - 한 줄: 그대로.
     * - 여러 줄: ` && `로 이어 한 줄로 만든다. 위에서부터 차례로 돌고, 하나가 실패하면 거기서 멈춘다.
     *   줄마다 따로 써 넣으면 앞 명령이 뒤 줄을 자기 입력으로 삼켜 버린다(로그인 물음 등).
     * - 이을 수 없는 블록(here-document, if/for 등): zsh·fish에서 붙여넣기 묶음으로 통째로 넣고 Enter.
     *   붙여넣기 묶음을 모를 수 있는 셸이면 null(복사로 물러남).
     * - 직접 채울 자리(<이름>·YOUR_KEY·=키 등)가 있으면 Enter 없이 넣기만 한다(mode 'insert'). 사용자가 터미널에서 고쳐 Enter.
     */
    function payloadFor(parsed, shell) {
      if (!parsed.runnable) return null
      const insert = parsed.placeholders?.length > 0
      const enter = insert ? '' : '\r'
      const mode = insert ? 'insert' : 'run'
      const oneLine = (text) => text.replace(/\t/g, ' ')
      if (parsed.single) return { data: `${oneLine(parsed.commands[0])}${enter}`, mode }
      if (!parsed.block && parsed.commands.every((command) => !NOT_CHAINABLE.test(command))) {
        return { data: `${parsed.commands.map(oneLine).join(' && ')}${enter}`, mode }
      }
      if (!PASTE_SHELLS.has(shellName(shell))) return null
      return { data: `\u001b[200~${parsed.pasteText}\u001b[201~${enter}`, mode }
    }

    // ───────── 실행 화면 글 만들기 ─────────

    // 터미널 출력 한 조각을 글자·제어 문자·제어 표시(색, 커서 이동, 창 제목 등)로 나눈다.
    const TOKEN = /\u001b\[([0-9;?<=>]*)[ -/]*([@-~])|\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)|\u001b[PX^_][^\u001b]*\u001b\\|\u001b[()][0-9A-Za-z]|\u001b[^[\]PX^_()]|[\u0000-\u001a\u001c-\u001f\u007f]|[^\u0000-\u001f\u007f]+/g
    // 조각 끝에서 끊긴 제어 표시(다음 조각과 이어 붙여야 함). dsh-TUI처럼 64바이트 상한을 둔다.
    const PARTIAL = /\u001b(?:\[[0-9;?<=>]*[ -/]*|\][^\u0007\u001b]*\u001b?|[PX^_][^\u001b]*\u001b?|[()])?$/
    const PARTIAL_MAX = 64

    // 어두운 실행 화면(#010409)에서 대비 4.5:1 이상을 유지하는 ANSI 16색 팔레트.
    const ANSI_FG = [
      '#6e7681', '#ff7b72', '#56d364', '#e3b341', '#79c0ff', '#d2a8ff', '#56d4dd', '#e6edf3',
      '#8b949e', '#ffa198', '#7ee787', '#f2cc60', '#a5d6ff', '#e2c5ff', '#76e3ea', '#ffffff',
    ]
    const ANSI_BG = [
      '#161b22', '#6e1d1a', '#194d27', '#5a3d0a', '#163b69', '#432563', '#134952', '#484f58',
      '#30363d', '#8c2824', '#236935', '#78520e', '#1f508d', '#5c3387', '#1a626e', '#6e7681',
    ]
    const CUBE = [0, 95, 135, 175, 215, 255]
    function color256(n, isBg) {
      if (n < 0 || n > 255) return null
      if (n < 16) return (isBg ? ANSI_BG : ANSI_FG)[n]
      if (n < 232) {
        const idx = n - 16
        const r = CUBE[Math.floor(idx / 36)]
        const g = CUBE[Math.floor((idx % 36) / 6)]
        const b = CUBE[idx % 6]
        return `rgb(${r},${g},${b})`
      }
      const v = 8 + (n - 232) * 10
      return `rgb(${v},${v},${v})`
    }
    const clampByte = (v) => Math.max(0, Math.min(255, v | 0))
    const sameStyle = (a, b) => a === b || (!!a && !!b && a.fg === b.fg && a.bg === b.bg && a.bold === b.bold && a.dim === b.dim && a.italic === b.italic && a.underline === b.underline && a.inverse === b.inverse && a.strike === b.strike)
    const isEmptyStyle = (s) => !s || (!s.fg && !s.bg && !s.bold && !s.dim && !s.italic && !s.underline && !s.inverse && !s.strike)

    function applySgr(prev, params) {
      const codes = params === '' ? [0] : params.split(';').map((x) => (x === '' ? 0 : parseInt(x, 10)))
      const next = prev ? { ...prev } : {}
      for (let i = 0; i < codes.length; i++) {
        const c = codes[i]
        if (Number.isNaN(c)) continue
        if (c === 0) { for (const k of Object.keys(next)) delete next[k] }
        else if (c === 1) next.bold = true
        else if (c === 2) next.dim = true
        else if (c === 3) next.italic = true
        else if (c === 4) next.underline = true
        else if (c === 7) next.inverse = true
        else if (c === 9) next.strike = true
        else if (c === 22) { delete next.bold; delete next.dim }
        else if (c === 23) delete next.italic
        else if (c === 24) delete next.underline
        else if (c === 27) delete next.inverse
        else if (c === 29) delete next.strike
        else if (c >= 30 && c <= 37) next.fg = ANSI_FG[c - 30]
        else if (c === 39) delete next.fg
        else if (c >= 90 && c <= 97) next.fg = ANSI_FG[c - 90 + 8]
        else if (c >= 40 && c <= 47) next.bg = ANSI_BG[c - 40]
        else if (c === 49) delete next.bg
        else if (c >= 100 && c <= 107) next.bg = ANSI_BG[c - 100 + 8]
        else if ((c === 38 || c === 48) && codes[i + 1] === 5 && i + 2 < codes.length) {
          const col = color256(codes[i + 2], c === 48)
          if (col) next[c === 38 ? 'fg' : 'bg'] = col
          i += 2
        } else if ((c === 38 || c === 48) && codes[i + 1] === 2 && i + 4 < codes.length) {
          next[c === 38 ? 'fg' : 'bg'] = `rgb(${clampByte(codes[i + 2])},${clampByte(codes[i + 3])},${clampByte(codes[i + 4])})`
          i += 4
        }
      }
      return isEmptyStyle(next) ? null : next
    }

    // 터미널에서 두 칸을 차지하는 글자(한글·한자·가나·전각·그림 문자). xterm과 같은 기준으로 센다.
    const WIDE = /[ᄀ-ᅟ⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏ꥠ-꥿가-힣豈-﫿︰-﹏＀-｠￠-￦\u{1f300}-\u{1f64f}\u{1f900}-\u{1f9ff}\u{20000}-\u{3fffd}]/u
    const ZERO = /[̀-ͯ​-‏️]/u

    /**
     * 터미널 출력을 채팅 안 실행 화면에 보여 줄 글과 ANSI 색·꾸밈(SGR) 조각으로 바꾼다.
     * 줄 덮어쓰기(\r)·커서 이동·줄/화면 지우기·색 표시를 따르고, 오래된 줄은 상한(maxLines)으로 자른다.
     * 터미널 열 수를 알면 실제 터미널처럼 그 폭에서 줄을 꺾는다. 그래야 셸이 "커서 n줄 위로"로 다시 그릴 때
     * 같은 줄을 가리킨다(꺾지 않으면 긴 명령이 겹쳐 보인다). 꺾인 줄은 보여 줄 때 다시 한 줄로 잇는다.
     * @param {number} [maxLines] 이보다 오래된 줄은 버린다
     * @param {() => (number|undefined)} [getCols] 지금 터미널의 열 수. 모르면 꺾지 않는다
     */
    function createScreen(maxLines = 400, getCols = () => undefined) {
      const MAX_COLS = 4096
      // 두 칸 글자의 뒤 칸은 ''로 채운다(글로 이을 때 사라짐).
      const emptyRow = (wrapped = false) => ({ chars: [], styles: [], wrapped })
      let rows = [emptyRow()]
      let row = 0
      let col = 0
      let pending = ''
      let style = null
      let trimmed = 0

      const width = () => {
        const n = Math.floor(Number(getCols?.()))
        return n >= 2 && n < MAX_COLS ? n : MAX_COLS
      }
      // 마지막 칸을 쓴 뒤에는 col이 폭과 같다(꺾임 대기). 커서를 움직이기 전에는 마지막 칸으로 되돌린다.
      const clampCol = () => { col = Math.min(col, width() - 1) }
      const nextRow = (wrapped) => {
        row++
        if (row >= rows.length) rows.push(emptyRow(wrapped))
        else if (wrapped) rows[row].wrapped = true
        if (rows.length > maxLines) {
          const cut = rows.length - maxLines
          rows.splice(0, cut)
          row -= cut
          trimmed += cut
        }
      }
      const put = (ch, w) => {
        const cols = width()
        if (col + w > cols) {
          if (cols === MAX_COLS) return
          nextRow(true)
          col = 0
        }
        const line = rows[row]
        while (line.chars.length < col) { line.chars.push(' '); line.styles.push(null) }
        // 두 칸 글자의 반쪽을 덮으면 나머지 반쪽은 빈칸이 된다.
        if (line.chars[col] === '' && col > 0) line.chars[col - 1] = ' '
        if (line.chars[col + w] === '') line.chars[col + w] = ' '
        line.chars[col] = ch
        line.styles[col] = style
        if (w === 2) { line.chars[col + 1] = ''; line.styles[col + 1] = style }
        col += w
      }
      const write = (text) => {
        for (const ch of text) {
          if (ZERO.test(ch)) continue
          put(ch, WIDE.test(ch) ? 2 : 1)
        }
      }
      const control = (params, final) => {
        if (final === 'm') { style = applySgr(style, params); return }
        if (final === 'H' || final === 'f') {
          const [rRaw, cRaw] = params.split(';')
          const r = Math.max(1, parseInt(rRaw, 10) || 1) - 1
          const c = Math.max(1, parseInt(cRaw, 10) || 1) - 1
          while (rows.length <= r && rows.length < maxLines) rows.push(emptyRow())
          row = Math.min(r, rows.length - 1)
          col = Math.min(c, width() - 1)
          return
        }
        const n = Math.max(1, parseInt(params, 10) || 1)
        const mode = parseInt(params, 10) || 0
        clampCol()
        if (final === 'A') row = Math.max(0, row - n)
        else if (final === 'B') row = Math.min(rows.length - 1, row + n)
        else if (final === 'C') col = Math.min(width() - 1, col + n)
        else if (final === 'D') col = Math.max(0, col - n)
        else if (final === 'G') col = Math.min(width() - 1, n - 1)
        else if (final === 'K') {
          const line = rows[row]
          if (mode === 2) { line.chars.length = 0; line.styles.length = 0 }
          else if (mode === 1) {
            const upto = Math.min(col + 1, line.chars.length)
            for (let i = 0; i < upto; i++) { line.chars[i] = ' '; line.styles[i] = null }
          } else { line.chars.length = Math.min(col, line.chars.length); line.styles.length = line.chars.length }
        } else if (final === 'J') {
          if (mode >= 2) { rows = [emptyRow()]; row = 0; col = 0 }
          else if (mode === 0) {
            const line = rows[row]
            line.chars.length = Math.min(col, line.chars.length)
            line.styles.length = line.chars.length
            rows.length = row + 1
          }
        }
      }
      const blankRow = (r) => rows[r].chars.every((ch) => ch === ' ' || ch === '')
      /** 꺾인 줄을 이은 줄 목록(칸 단위). 끝쪽 빈 줄과 줄 끝 빈칸은 뺀다. */
      const logical = () => {
        let end = rows.length
        while (end > 0 && blankRow(end - 1)) end--
        const out = []
        for (let r = 0; r < end; r++) {
          const cells = []
          rows[r].chars.forEach((ch, i) => { if (ch !== '') cells.push({ ch, style: rows[r].styles[i] }) })
          if (rows[r].wrapped && out.length > 0) out[out.length - 1].push(...cells)
          else out.push(cells)
        }
        for (const cells of out) while (cells.length > 0 && cells[cells.length - 1].ch === ' ') cells.pop()
        return out
      }
      return {
        reset() { rows = [emptyRow()]; row = 0; col = 0; pending = ''; style = null; trimmed = 0 },
        feed(data) {
          let text = pending + String(data ?? '')
          pending = ''
          const cut = PARTIAL.exec(text)
          if (cut && cut[0]) {
            if (cut[0].length <= PARTIAL_MAX) { pending = cut[0]; text = text.slice(0, cut.index) }
            else text = text.slice(0, cut.index)
          }
          for (const token of text.matchAll(TOKEN)) {
            const piece = token[0]
            if (piece[0] === '\u001b') { if (token[2]) control(token[1], token[2]); continue }
            if (piece === '\n') nextRow(false)
            else if (piece === '\r') col = 0
            else if (piece === '\b') { clampCol(); col = Math.max(0, col - 1) }
            else if (piece === '\t') { clampCol(); write(' '.repeat(8 - (col % 8))) }
            else if (piece.charCodeAt(0) >= 32 && piece !== '\u007f') write(piece)
          }
        },
        text() {
          return logical().map((cells) => cells.map((cell) => cell.ch).join('')).join('\n')
        },
        lines() {
          return logical().map((cells) => {
            const runs = []
            for (const { ch, style: s } of cells) {
              const prev = runs[runs.length - 1]
              if (prev && sameStyle(prev.style, s)) prev.text += ch
              else runs.push({ text: ch, style: s })
            }
            return runs
          })
        },
        stats() {
          return { lines: logical().length, truncated: trimmed > 0, trimmed }
        },
      }
    }

    // ───────── 터미널에 넣기 ─────────

    const isReady = (s) => !!s && s.writable === true && s.info?.state === 'running'
    const isDead = (s) => !!s && (s.phase === 'failed' || s.phase === 'closed' || s.info?.state === 'exited' || s.info?.state === 'failed')

    /**
     * 터미널이 입력을 받을 수 있을 때까지 기다린다(`write`는 받을 수 없으면 알림 없이 버린다).
     * settleMs가 있으면 화면이 그만큼 잠잠해질 때까지 더 기다려, 셸이 시작 글을 다 찍은 뒤에 넣는다.
     * @returns {Promise<object|null>} 준비된 상태, 시간 안에 안 되면 null
     */
    function waitWritable(view, timeoutMs, settleMs) {
      return new Promise((resolve) => {
        const store = view.state
        let settleTimer = 0
        let unsubscribe = () => {}
        const finish = (value) => { clearTimeout(limit); clearTimeout(settleTimer); unsubscribe(); resolve(value) }
        const limit = setTimeout(() => { const s = store.getSnapshot(); finish(isReady(s) ? s : null) }, timeoutMs)
        const check = () => {
          const s = store.getSnapshot()
          if (isDead(s)) return finish(null)
          if (!isReady(s)) return
          if (!settleMs) return finish(s)
          clearTimeout(settleTimer)
          settleTimer = setTimeout(() => { const now = store.getSnapshot(); finish(isReady(now) ? now : null) }, settleMs)
        }
        unsubscribe = store.subscribe(check)
        check()
      })
    }

    // 명령이 끝날 때마다(프롬프트를 다시 그리기 직전) 셸이 내보내는 보이지 않는 표시. 숫자는 종료 코드다.
    // DSH는 명령이 끝났는지 화면 쪽에 알려 주지 않아, 플러그인이 연 탭에만 이 장치를 한 번 심는다.
    const MARK = /\u001b\]697;dshtr;(\d+)(?:\u0007|\u001b\\)/g
    const HOOKS = {
      zsh: ` autoload -Uz add-zsh-hook; __dshtr_mark() { printf '\\033]697;dshtr;%s\\007' "$?"; }; add-zsh-hook precmd __dshtr_mark; clear`,
      bash: ` __dshtr_mark() { printf '\\033]697;dshtr;%s\\007' "$?"; }; PROMPT_COMMAND="__dshtr_mark\${PROMPT_COMMAND:+;$PROMPT_COMMAND}"; clear`,
      fish: ` function __dshtr_mark --on-event fish_prompt; printf '\\033]697;dshtr;%s\\a' $status; end; clear`,
    }

    /**
     * @param {{services: () => {sidebarRight?: any, webTerminals?: any}, clipboard: {writeText(text: string): Promise<void>},
     *   timeoutMs?: number, reuseWaitMs?: number, settleMs?: number, emitDelayMs?: number, completion?: boolean, hookWaitMs?: number}} options
     */
    function createRunner({ services, clipboard, timeoutMs = 5000, reuseWaitMs = 1500, settleMs = 350, emitDelayMs = 60, completion = true, hookWaitMs = 2500 }) {
      /** 세션마다 이 플러그인이 연 터미널 탭과 그 출력을 읽는 귀: { tabId, tap }. 사용자가 따로 연 탭에는 쓰지 않는다. */
      const owned = new Map()
      const queues = new Map()
      /** 세션마다 지금 실행 화면을 받는 카드 하나: { key, screen, text, lines, stats, timer } */
      const following = new Map()
      /** 카드(세션 + 코드)마다 실행 화면 글을 듣는 쪽 */
      const watchers = new Map()
      /** 세션마다 지금 실행 중인 카드의 key(끝남 표시를 기다리는 중) */
      const running = new Map()
      /** 세션마다 넣기만 하고 사용자의 Enter를 기다리는 중인가. 값은 중단(Ctrl+C)으로 지웠는가 */
      const waiting = new Map()
      /** 카드마다 끝난 실행 횟수와 마지막 종료 코드 */
      const finished = new Map()
      /** 카드마다 실행 시작 시각과 마지막 소요 시간(ms) */
      const timings = new Map()
      const changeListeners = new Map()
      const watchKey = (sessionId, key) => `${sessionId}\n${key}`
      const emit = (sessionId, entry) => {
        for (const fn of watchers.get(watchKey(sessionId, entry.key)) ?? []) fn(entry.text, entry.lines, entry.stats)
      }
      const changed = (sessionId) => { for (const fn of [...(changeListeners.get(sessionId) ?? [])]) fn() }

      const record = (sessionId, key, exitCode) => {
        const id = watchKey(sessionId, key)
        finished.set(id, { runs: (finished.get(id)?.runs ?? 0) + 1, exitCode })
      }
      const finish = (sessionId, exitCode) => {
        if (!running.has(sessionId)) return
        const key = running.get(sessionId)
        running.delete(sessionId)
        // 넣어 둔 줄을 중단으로 지웠으면 셸마다 다른 종료 코드(zsh 130, bash 1) 대신 중단으로 적는다.
        if (waiting.get(sessionId)) exitCode = 130
        waiting.delete(sessionId)
        const id = watchKey(sessionId, key)
        const prev = timings.get(id)
        if (prev?.startedAt != null) timings.set(id, { startedAt: null, durationMs: Math.max(0, Date.now() - prev.startedAt) })
        record(sessionId, key, exitCode)
        changed(sessionId)
      }
      const release = (sessionId) => {
        owned.get(sessionId)?.tap.stop()
        owned.delete(sessionId)
        finish(sessionId, null)
      }

      /**
       * 터미널 탭으로 가는 출력을 옆에서 읽는다. 읽기만 하고 받았다는 표시(acknowledge)는 탭 본문이
       * 하게 두어, 터미널 화면의 흐름을 바꾸지 않는다. 글자는 실행 화면으로, 끝남 표시는 onMark로 보낸다.
       */
      function listen(sessionId, view) {
        const tap = { view, hook: undefined, onMark: null, stop: () => {} }
        let last = view.state.getSnapshot().render?.revision ?? 0
        let tail = ''
        const flush = (entry) => {
          entry.timer = 0
          entry.text = entry.screen.text()
          entry.lines = entry.screen.lines()
          entry.stats = entry.screen.stats()
          emit(sessionId, entry)
        }
        tap.stop = view.state.subscribe(() => {
          const snapshot = view.state.getSnapshot()
          if (isDead(snapshot) && owned.get(sessionId)?.tap === tap) return release(sessionId)
          const render = snapshot.render
          if (!render || render.revision <= last) return
          last = render.revision
          const entry = following.get(sessionId)
          if (render.frame.type === 'snapshot') {
            tail = ''
            const snap = String(render.frame.screen ?? '')
            if (entry) { entry.screen.reset(); entry.screen.feed(snap) }
            for (const match of snap.matchAll(MARK)) tap.onMark?.(Number(match[1]))
          } else {
            const data = String(render.frame.data ?? '')
            entry?.screen.feed(data)
            // 표시가 조각 사이에서 끊길 수 있어, 끝나지 않은 꼬리는 다음 조각 앞에 붙여 본다(BEL·ST 모두 지원).
            const text = tail + data
            for (const match of text.matchAll(MARK)) tap.onMark?.(Number(match[1]))
            const open = text.lastIndexOf('\u001b')
            const closedBel = open >= 0 && text.indexOf('\u0007', open) >= 0
            const closedSt = open >= 0 && text.indexOf('\u001b\\', open + 1) >= 0
            tail = open >= 0 && !closedBel && !closedSt && text.length - open < 40 ? text.slice(open) : ''
          }
          if (!entry) return
          if (!emitDelayMs) flush(entry)
          else if (!entry.timer) entry.timer = setTimeout(() => flush(entry), emitDelayMs)
        })
        return tap
      }

      /** 이 카드가 실행 화면을 이어받는다. 앞서 받던 카드는 그 시점의 글에서 멈춘다. */
      function follow(sessionId, key) {
        clearTimeout(following.get(sessionId)?.timer)
        // 실제 터미널 폭에서 줄을 꺾어야 셸의 커서 이동과 맞는다.
        const cols = () => owned.get(sessionId)?.tap.view.state.getSnapshot().info?.cols
        const entry = { key, screen: createScreen(400, cols), text: '', lines: [], stats: { lines: 0, truncated: false, trimmed: 0 }, timer: 0 }
        following.set(sessionId, entry)
        emit(sessionId, entry)
      }

      /** 새 탭에 끝남 표시 장치를 심고, 첫 표시(심는 줄이 끝난 프롬프트)가 오는지로 동작을 확인한다. */
      async function installHook(tap, shell) {
        const setup = completion ? HOOKS[shellName(shell)] : undefined
        if (!setup) { tap.hook = false; return }
        const answered = new Promise((resolve) => {
          const timer = setTimeout(() => { tap.onMark = null; resolve(false) }, hookWaitMs)
          tap.onMark = () => { clearTimeout(timer); tap.onMark = null; resolve(true) }
        })
        tap.view.write(`${setup}\r`, true)
        tap.hook = await answered
      }

      const copy = async (text, reason) => {
        try { await clipboard.writeText(text); return { status: 'copied', reason } } catch { return { status: 'failed', reason } }
      }
      const reveal = (sidebarRight, tabId) => {
        try { if (tabId) sidebarRight.focus?.(tabId) } catch { /* 화면에 없는 세션이면 그대로 둔다 */ }
        try { if (typeof sidebarRight.isExpanded === 'function' && !sidebarRight.isExpanded()) sidebarRight.toggleExpanded?.() } catch { /* 위와 같음 */ }
      }
      const terminalTabs = (sidebarRight, sessionId) => sidebarRight.tabsIn(sessionId).filter((tab) => tab.kind === 'terminal')

      async function attempt(sessionId, parsed, key) {
        // 앞 명령이 아직 돌고 있으면 쓰지 않는다. 쓰면 그 글자가 돌고 있는 프로그램의 입력으로 들어간다.
        if (running.has(sessionId)) return { status: 'busy' }
        const text = parsed.pasteText
        let found = {}
        try { found = services() ?? {} } catch { /* 서비스 없음으로 본다 */ }
        const { sidebarRight, webTerminals } = found
        if (!sessionId || !sidebarRight || !webTerminals) return copy(text, 'unavailable')

        let mine
        let snapshot = null
        try {
          mine = owned.get(sessionId)
          const tab = mine && terminalTabs(sidebarRight, sessionId).find((t) => t.id === mine.tabId)
          if (tab) {
            reveal(sidebarRight, tab.id)
            snapshot = await waitWritable(mine.tap.view, reuseWaitMs, 0)
          }
          if (!snapshot) {
            if (mine) release(sessionId)
            // openTabIn은 새 탭 id를 돌려주지 않아, 열기 전후 목록을 견주어 찾는다(DSH 터미널 플러그인과 같은 방법).
            const before = new Set(terminalTabs(sidebarRight, sessionId).map((t) => t.id))
            sidebarRight.openTabIn(sessionId, 'terminal')
            const opened = terminalTabs(sidebarRight, sessionId).find((t) => !before.has(t.id))
            if (!opened) return copy(text, 'unavailable')
            mine = { tabId: opened.id, tap: listen(sessionId, webTerminals.view(sessionId, opened.id, opened.contentId)) }
            owned.set(sessionId, mine)
            reveal(sidebarRight)
            snapshot = await waitWritable(mine.tap.view, timeoutMs, settleMs)
          }
        } catch (error) {
          console.warn('[dsh-terminal-run] 터미널을 열지 못했어요', error)
          return copy(text, 'unavailable')
        }
        if (!snapshot) return copy(text, 'timeout')

        const payload = payloadFor(parsed, snapshot.info?.shell?.name)
        if (!payload) return copy(text, 'shell')
        const { tap } = mine
        const insert = payload.mode === 'insert'
        try {
          if (tap.hook === undefined) await installHook(tap, snapshot.info?.shell?.name)
          follow(sessionId, key)
          if (tap.hook) {
            // 넣기만 한 줄도 실행 중처럼 묶는다. 그 뒤에 다른 명령을 쓰면 넣어 둔 줄에 덧붙는다.
            running.set(sessionId, key)
            if (insert) waiting.set(sessionId, false)
            // 사용자가 고치는 시간은 실행 시간으로 세지 않는다.
            timings.set(watchKey(sessionId, key), { startedAt: insert ? null : Date.now(), durationMs: null })
            tap.onMark = (exitCode) => { tap.onMark = null; finish(sessionId, exitCode) }
            changed(sessionId)
          }
          tap.view.write(payload.data, true)
        } catch (error) {
          console.warn('[dsh-terminal-run] 터미널에 쓰지 못했어요', error)
          tap.onMark = null
          waiting.delete(sessionId)
          if (running.delete(sessionId)) { timings.delete(watchKey(sessionId, key)); changed(sessionId) }
          return copy(text, 'unavailable')
        }
        // 끝남을 알 수 없는 터미널에서는 실행 중으로 묶어 두지 않고, 한 번 실행한 것으로만 적는다(넣기만 했으면 적지 않는다).
        if (!tap.hook && !insert) { record(sessionId, key, null); changed(sessionId) }
        return { status: insert ? 'inserted' : 'ran' }
      }

      return {
        /** 한 세션의 실행은 한 줄로 세운다(여는 도중 또 눌러도 탭을 하나만 연다). */
        run(sessionId, parsed, key) {
          const next = (queues.get(sessionId) ?? Promise.resolve()).then(() => attempt(sessionId, parsed, key))
          queues.set(sessionId, next.catch(() => {}))
          return next
        },
        /**
         * 실행 중인 명령을 멈춘다(Ctrl+C). 실행 중 상태는 프롬프트가 돌아와 끝남 표시가 올 때 풀린다.
         * @returns {boolean} Ctrl+C를 보냈는가
         */
        stop(sessionId) {
          const mine = owned.get(sessionId)
          if (!running.has(sessionId) || !mine) return false
          try { mine.tap.view.write('\u0003', true) } catch { return false }
          if (waiting.has(sessionId)) waiting.set(sessionId, true)
          return true
        },
        /** 이 세션에서 플러그인이 연 오른쪽 터미널 탭을 펼쳐 앞으로 가져온다. */
        focus(sessionId) {
          const mine = owned.get(sessionId)
          if (!mine) return false
          let sidebarRight
          try { sidebarRight = services()?.sidebarRight } catch { return false }
          if (!sidebarRight) return false
          const tab = terminalTabs(sidebarRight, sessionId).find((t) => t.id === mine.tabId)
          if (!tab) return false
          reveal(sidebarRight, tab.id)
          return true
        },
        /** 이 카드의 지금 상태. busy는 그 세션 터미널에서 (어느 카드든) 명령이 돌고 있다는 뜻이다. */
        snapshot(sessionId, key) {
          const done = finished.get(watchKey(sessionId, key))
          const busy = running.has(sessionId)
          const mine = busy && running.get(sessionId) === key
          return { running: mine, busy, runs: done?.runs ?? 0, exitCode: done?.exitCode ?? null, waiting: mine && waiting.has(sessionId) }
        },
        /** 이 카드의 실행 시작 시각과 마지막 소요 시간(ms). */
        timing(sessionId, key) {
          const t = timings.get(watchKey(sessionId, key))
          return { startedAt: t?.startedAt ?? null, durationMs: t?.durationMs ?? null }
        },
        /** 그 세션의 실행 상태가 바뀔 때 알린다. @returns {() => void} 그만 듣기 */
        onChange(sessionId, listener) {
          if (!changeListeners.has(sessionId)) changeListeners.set(sessionId, new Set())
          changeListeners.get(sessionId).add(listener)
          return () => {
            const set = changeListeners.get(sessionId)
            set?.delete(listener)
            if (set && set.size === 0) changeListeners.delete(sessionId)
          }
        },
        dispose() {
          for (const entry of following.values()) clearTimeout(entry.timer)
          for (const sid of [...owned.keys()]) release(sid)
          following.clear()
          watchers.clear()
          changeListeners.clear()
          running.clear()
          waiting.clear()
          finished.clear()
          timings.clear()
          queues.clear()
        },
        /**
         * 카드가 자기 실행 화면 글을 듣는다. 이미 따라가는 중이면 지금까지의 글을 바로 준다
         * (채팅 목록은 보이는 카드만 그려서, 카드가 내려갔다 다시 올라와도 이어 보이게).
         * @returns {() => void} 그만 듣기
         */
        watch(sessionId, key, listener) {
          const id = watchKey(sessionId, key)
          if (!watchers.has(id)) watchers.set(id, new Set())
          watchers.get(id).add(listener)
          const entry = following.get(sessionId)
          if (entry && entry.key === key) listener(entry.text, entry.lines, entry.stats)
          return () => { watchers.get(id)?.delete(listener); if (watchers.get(id)?.size === 0) watchers.delete(id) }
        },
      }
    }

    // ───────── 화면 글자 ─────────

    const ko = {
      name: '터미널',
      run: '터미널에서 실행',
      'run.hint': '오른쪽 터미널을 열고 이 명령을 실행해요',
      'run.hint.many': '오른쪽 터미널을 열고 위에서부터 차례로 실행해요. 중간에 실패하면 멈춰요',
      copy: '명령 복사',
      copied: '복사했어요',
      copyFailed: '복사하지 못했어요',
      wrap: '긴 줄 줄바꿈',
      body: '터미널 명령',
      stop: '실행 중단',
      'stop.hint': '실행 중인 명령을 멈춰요 (Ctrl+C)',
      'running.badge': '실행 중',
      insert: '터미널에 넣기',
      'insert.hint': '직접 채울 자리({list})가 있어 실행하지 않고 오른쪽 터미널에 넣기만 해요',
      'waiting.badge': 'Enter 대기',
      'stop.waiting': '넣은 명령 지우기',
      'stop.waiting.hint': '터미널에 넣어 둔 명령을 실행하지 않고 지워요 (Ctrl+C)',
      'status.inserted': '직접 채울 자리({list})가 있어 터미널에 넣기만 했어요. 터미널에서 고친 뒤 Enter를 눌러 주세요',
      'done.ok': '실행함',
      'done.failed': '실패함',
      'done.stopped': '중단함',
      confirm: '이미 실행한 명령이에요. 다시 실행할까요?',
      'confirm.yes': '다시 실행',
      'confirm.no': '취소',
      'status.opening': '터미널을 여는 중이에요…',
      'status.running': '터미널에서 실행 중이에요. 실행 화면에서 진행을 볼 수 있어요',
      'status.done': '실행이 끝났어요',
      'status.exit': '명령이 오류로 끝났어요 (종료 코드 {code})',
      'status.stopping': '중단하는 중이에요…',
      'status.stopped': '실행을 중단했어요',
      'status.busy': '터미널에서 다른 명령이 실행 중이에요. 끝난 뒤에 다시 눌러 주세요',
      'status.ran': '터미널에서 실행했어요. 실행 화면에서 진행을 볼 수 있어요',
      output: '실행 화면',
      'output.waiting': '출력을 기다리는 중이에요…',
      'output.lines': '{count}줄',
      'output.truncated': '최근 {count}줄',
      'output.copy': '출력 복사',
      'output.copied': '출력을 복사했어요',
      'output.collapse': '실행 화면 접기',
      'output.expand': '실행 화면 펼치기',
      'output.focus': '오른쪽 터미널 보기',
      'output.bottom': '맨 아래로',
      'code.expand': '명령 전체 보기 ({count}줄)',
      'code.collapse': '명령 접기',
      'time.sec': '{n}초',
      'time.min': '{m}분 {s}초',
      'status.copied': '터미널에 바로 넣지 못해 명령을 복사했어요. 터미널에 붙여 넣고 Enter를 눌러 주세요',
      'status.failed': '터미널에 넣지 못했어요. 명령을 복사해서 직접 실행해 주세요',
    }
    const en = {
      name: 'Terminal',
      run: 'Run in terminal',
      'run.hint': 'Opens the terminal on the right and runs this command',
      'run.hint.many': 'Opens the terminal on the right and runs these from the top. Stops if one fails',
      copy: 'Copy command',
      copied: 'Copied',
      copyFailed: 'Could not copy',
      wrap: 'Wrap long lines',
      body: 'Terminal command',
      stop: 'Stop',
      'stop.hint': 'Stops the running command (Ctrl+C)',
      'running.badge': 'Running',
      insert: 'Put in terminal',
      'insert.hint': 'Has blanks to fill in ({list}), so it only puts the command in the terminal without running it',
      'waiting.badge': 'Waiting for Enter',
      'stop.waiting': 'Clear the command',
      'stop.waiting.hint': 'Clears the command put in the terminal without running it (Ctrl+C)',
      'status.inserted': 'Has blanks to fill in ({list}), so it was only put in the terminal. Edit it there and press Enter',
      'done.ok': 'Ran',
      'done.failed': 'Failed',
      'done.stopped': 'Stopped',
      confirm: 'You already ran this command. Run it again?',
      'confirm.yes': 'Run again',
      'confirm.no': 'Cancel',
      'status.opening': 'Opening the terminal…',
      'status.running': 'Running in the terminal. Follow it in the run screen',
      'status.done': 'Finished',
      'status.exit': 'The command ended with an error (exit code {code})',
      'status.stopping': 'Stopping…',
      'status.stopped': 'Stopped the command',
      'status.busy': 'Another command is running in the terminal. Try again when it finishes',
      'status.ran': 'Ran it in the terminal. Follow it in the run screen',
      output: 'Run screen',
      'output.waiting': 'Waiting for output…',
      'output.lines': '{count} lines',
      'output.truncated': 'Last {count} lines',
      'output.copy': 'Copy output',
      'output.copied': 'Output copied',
      'output.collapse': 'Collapse run screen',
      'output.expand': 'Expand run screen',
      'output.focus': 'Focus terminal',
      'output.bottom': 'Jump to bottom',
      'code.expand': 'Show all ({count} lines)',
      'code.collapse': 'Collapse commands',
      'time.sec': '{n}s',
      'time.min': '{m}m {s}s',
      'status.copied': 'Could not put it in the terminal, so the command was copied. Paste it there and press Enter',
      'status.failed': 'Could not put it in the terminal. Copy the command and run it yourself',
    }
    const zh = {
      name: '终端',
      run: '在终端中运行',
      'run.hint': '打开右侧终端并运行此命令',
      'run.hint.many': '打开右侧终端并从上到下依次运行；若某一步失败则停止',
      copy: '复制命令',
      copied: '已复制',
      copyFailed: '无法复制',
      wrap: '长行自动换行',
      body: '终端命令',
      stop: '停止运行',
      'stop.hint': '停止正在运行的命令 (Ctrl+C)',
      'running.badge': '运行中',
      insert: '填入终端',
      'insert.hint': '包含需手动填写的占位符（{list}），仅填入右侧终端而不立即执行',
      'waiting.badge': '等待 Enter',
      'stop.waiting': '清除已填入的命令',
      'stop.waiting.hint': '清除已填入终端但尚未执行的命令 (Ctrl+C)',
      'status.inserted': '包含需手动填写的占位符（{list}），已仅填入终端。请在终端中修改后按 Enter',
      'done.ok': '已运行',
      'done.failed': '失败',
      'done.stopped': '已停止',
      confirm: '该命令已运行过，要重新运行吗？',
      'confirm.yes': '重新运行',
      'confirm.no': '取消',
      'status.opening': '正在打开终端…',
      'status.running': '正在终端中运行，可在运行屏幕中查看进度',
      'status.done': '运行已完成',
      'status.exit': '命令出错退出（退出码 {code}）',
      'status.stopping': '正在停止…',
      'status.stopped': '已停止运行',
      'status.busy': '终端中正在运行其他命令，请结束后再试',
      'status.ran': '已在终端中运行，可在运行屏幕中查看进度',
      output: '运行屏幕',
      'output.waiting': '正在等待输出…',
      'output.lines': '{count} 行',
      'output.truncated': '最近 {count} 行',
      'output.copy': '复制输出',
      'output.copied': '已复制输出',
      'output.collapse': '折叠运行屏幕',
      'output.expand': '展开运行屏幕',
      'output.focus': '聚焦右侧终端',
      'output.bottom': '跳到底部',
      'code.expand': '展开全部命令（{count} 行）',
      'code.collapse': '收起命令',
      'time.sec': '{n}秒',
      'time.min': '{m}分 {s}秒',
      'status.copied': '无法直接写入终端，已复制命令。请粘贴到终端并按 Enter',
      'status.failed': '无法写入终端，请复制命令手动运行',
    }
    const ja = {
      name: 'ターミナル',
      run: 'ターミナルで実行',
      'run.hint': '右側のターミナルを開いてこのコマンドを実行します',
      'run.hint.many': '右側のターミナルを開いて上から順に実行します。途中で失敗すると停止します',
      copy: 'コマンドをコピー',
      copied: 'コピーしました',
      copyFailed: 'コピーできませんでした',
      wrap: '長い行を折り返す',
      body: 'ターミナルコマンド',
      stop: '実行を停止',
      'stop.hint': '実行中のコマンドを停止します (Ctrl+C)',
      'running.badge': '実行中',
      insert: 'ターミナルに入力',
      'insert.hint': '入力が必要な箇所（{list}）があるため実行せず右側のターミナルにのみ入力します',
      'waiting.badge': 'Enter 待ち',
      'stop.waiting': '入力したコマンドを消去',
      'stop.waiting.hint': 'ターミナルに入力済みの未実行コマンドを消去します (Ctrl+C)',
      'status.inserted': '入力が必要な箇所（{list}）があるためターミナルに入力のみ行いました。修正して Enter を押してください',
      'done.ok': '実行済み',
      'done.failed': '失敗',
      'done.stopped': '停止',
      confirm: 'このコマンドは既に実行しました。もう一度実行しますか？',
      'confirm.yes': '再実行',
      'confirm.no': 'キャンセル',
      'status.opening': 'ターミナルを開いています…',
      'status.running': 'ターミナルで実行中です。実行画面で進捗を確認できます',
      'status.done': '実行が完了しました',
      'status.exit': 'コマンドがエラーで終了しました（終了コード {code}）',
      'status.stopping': '停止しています…',
      'status.stopped': '実行を停止しました',
      'status.busy': 'ターミナルで別のコマンドが実行中です。終了後にもう一度お試しください',
      'status.ran': 'ターミナルで実行しました。実行画面で進捗を確認できます',
      output: '実行画面',
      'output.waiting': '出力を待っています…',
      'output.lines': '{count} 行',
      'output.truncated': '直近 {count} 行',
      'output.copy': '出力をコピー',
      'output.copied': '出力をコピーしました',
      'output.collapse': '実行画面を折りたたむ',
      'output.expand': '実行画面を展開',
      'output.focus': '右側のターミナルを表示',
      'output.bottom': '一番下へ',
      'code.expand': 'すべて表示（{count} 行）',
      'code.collapse': 'コマンドを折りたたむ',
      'time.sec': '{n}秒',
      'time.min': '{m}分 {s}秒',
      'status.copied': 'ターミナルに直接入力できないためコマンドをコピーしました。貼り付けて Enter を押してください',
      'status.failed': 'ターミナルに入力できませんでした。コマンドをコピーして手動で実行してください',
    }
    const es = {
      name: 'Terminal',
      run: 'Ejecutar en terminal',
      'run.hint': 'Abre la terminal de la derecha y ejecuta este comando',
      'run.hint.many': 'Abre la terminal de la derecha y ejecuta en orden. Se detiene si uno falla',
      copy: 'Copiar comando',
      copied: 'Copiado',
      copyFailed: 'No se pudo copiar',
      wrap: 'Ajustar líneas largas',
      body: 'Comando de terminal',
      stop: 'Detener',
      'stop.hint': 'Detiene el comando en ejecución (Ctrl+C)',
      'running.badge': 'En ejecución',
      insert: 'Insertar en terminal',
      'insert.hint': 'Tiene huecos por rellenar ({list}), así que solo se inserta sin ejecutar',
      'waiting.badge': 'Esperando Enter',
      'stop.waiting': 'Borrar comando',
      'stop.waiting.hint': 'Borra el comando insertado sin ejecutarlo (Ctrl+C)',
      'status.inserted': 'Tiene huecos ({list}), así que solo se insertó en la terminal. Edítalo ahí y pulsa Enter',
      'done.ok': 'Ejecutado',
      'done.failed': 'Error',
      'done.stopped': 'Detenido',
      confirm: 'Ya ejecutaste este comando. ¿Ejecutarlo de nuevo?',
      'confirm.yes': 'Ejecutar de nuevo',
      'confirm.no': 'Cancelar',
      'status.opening': 'Abriendo la terminal…',
      'status.running': 'Ejecutándose en la terminal. Puedes seguirlo en la pantalla de salida',
      'status.done': 'Finalizado',
      'status.exit': 'El comando terminó con error (código {code})',
      'status.stopping': 'Deteniendo…',
      'status.stopped': 'Ejecución detenida',
      'status.busy': 'Hay otro comando en ejecución. Inténtalo cuando termine',
      'status.ran': 'Ejecutado en la terminal. Puedes seguirlo en la pantalla de salida',
      output: 'Salida',
      'output.waiting': 'Esperando salida…',
      'output.lines': '{count} líneas',
      'output.truncated': 'Últimas {count} líneas',
      'output.copy': 'Copiar salida',
      'output.copied': 'Salida copiada',
      'output.collapse': 'Contraer salida',
      'output.expand': 'Expandir salida',
      'output.focus': 'Ir a la terminal',
      'output.bottom': 'Ir al final',
      'code.expand': 'Mostrar todo ({count} líneas)',
      'code.collapse': 'Contraer comandos',
      'time.sec': '{n}s',
      'time.min': '{m}m {s}s',
      'status.copied': 'No se pudo escribir en la terminal, así que se copió el comando. Pégalo ahí y pulsa Enter',
      'status.failed': 'No se pudo escribir en la terminal. Copia el comando y ejecútalo manualmente',
    }
    const fr = {
      name: 'Terminal',
      run: 'Exécuter dans le terminal',
      'run.hint': 'Ouvre le terminal à droite et exécute cette commande',
      'run.hint.many': 'Ouvre le terminal à droite et exécute dans l’ordre. S’arrête en cas d’échec',
      copy: 'Copier la commande',
      copied: 'Copié',
      copyFailed: 'Impossible de copier',
      wrap: 'Retour à la ligne',
      body: 'Commande terminal',
      stop: 'Arrêter',
      'stop.hint': 'Arrête la commande en cours (Ctrl+C)',
      'running.badge': 'En cours',
      insert: 'Mettre dans le terminal',
      'insert.hint': 'Contient des champs à remplir ({list}), inséré sans exécution',
      'waiting.badge': 'En attente d’Entrée',
      'stop.waiting': 'Effacer la commande',
      'stop.waiting.hint': 'Efface la commande saisie sans l’exécuter (Ctrl+C)',
      'status.inserted': 'Contient des champs ({list}), inséré uniquement. Modifiez-le dans le terminal puis appuyez sur Entrée',
      'done.ok': 'Exécuté',
      'done.failed': 'Échec',
      'done.stopped': 'Arrêté',
      confirm: 'Vous avez déjà exécuté cette commande. La relancer ?',
      'confirm.yes': 'Relancer',
      'confirm.no': 'Annuler',
      'status.opening': 'Ouverture du terminal…',
      'status.running': 'Exécution dans le terminal. Suivez-la dans l’écran d’exécution',
      'status.done': 'Terminé',
      'status.exit': 'La commande s’est terminée avec une erreur (code {code})',
      'status.stopping': 'Arrêt…',
      'status.stopped': 'Commande arrêtée',
      'status.busy': 'Une autre commande s’exécute dans le terminal. Réessayez une fois terminée',
      'status.ran': 'Exécuté dans le terminal. Suivez-le dans l’écran d’exécution',
      output: 'Écran d’exécution',
      'output.waiting': 'En attente de sortie…',
      'output.lines': '{count} lignes',
      'output.truncated': '{count} dernières lignes',
      'output.copy': 'Copier la sortie',
      'output.copied': 'Sortie copiée',
      'output.collapse': 'Réduire la sortie',
      'output.expand': 'Développer la sortie',
      'output.focus': 'Afficher le terminal',
      'output.bottom': 'Aller en bas',
      'code.expand': 'Tout afficher ({count} lignes)',
      'code.collapse': 'Réduire les commandes',
      'time.sec': '{n} s',
      'time.min': '{m} min {s} s',
      'status.copied': 'Impossible d’écrire dans le terminal, la commande a été copiée. Collez-la et appuyez sur Entrée',
      'status.failed': 'Impossible d’écrire dans le terminal. Copiez la commande et exécutez-la vous-même',
    }
    const de = {
      name: 'Terminal',
      run: 'Im Terminal ausführen',
      'run.hint': 'Öffnet das Terminal rechts und führt diesen Befehl aus',
      'run.hint.many': 'Öffnet das Terminal rechts und führt der Reihe nach aus. Stoppt bei Fehler',
      copy: 'Befehl kopieren',
      copied: 'Kopiert',
      copyFailed: 'Konnte nicht kopiert werden',
      wrap: 'Lange Zeilen umbrechen',
      body: 'Terminalbefehl',
      stop: 'Stoppen',
      'stop.hint': 'Stoppt den laufenden Befehl (Ctrl+C)',
      'running.badge': 'Läuft',
      insert: 'Ins Terminal einfügen',
      'insert.hint': 'Enthält Platzhalter ({list}) und wird nur ohne Ausführung eingefügt',
      'waiting.badge': 'Wartet auf Enter',
      'stop.waiting': 'Befehl löschen',
      'stop.waiting.hint': 'Löscht den eingefügten Befehl ohne Ausführung (Ctrl+C)',
      'status.inserted': 'Enthält Platzhalter ({list}) und wurde nur eingefügt. Dort bearbeiten und Enter drücken',
      'done.ok': 'Ausgeführt',
      'done.failed': 'Fehlgeschlagen',
      'done.stopped': 'Gestoppt',
      confirm: 'Diesen Befehl haben Sie bereits ausgeführt. Erneut ausführen?',
      'confirm.yes': 'Erneut ausführen',
      'confirm.no': 'Abbrechen',
      'status.opening': 'Terminal wird geöffnet…',
      'status.running': 'Läuft im Terminal. Verlauf im Ausgabebereich verfolgen',
      'status.done': 'Abgeschlossen',
      'status.exit': 'Befehl mit Fehler beendet (Exit-Code {code})',
      'status.stopping': 'Wird gestoppt…',
      'status.stopped': 'Befehl gestoppt',
      'status.busy': 'Im Terminal läuft bereits ein anderer Befehl. Danach erneut versuchen',
      'status.ran': 'Im Terminal gestartet. Verlauf im Ausgabebereich verfolgen',
      output: 'Ausgabe',
      'output.waiting': 'Warten auf Ausgabe…',
      'output.lines': '{count} Zeilen',
      'output.truncated': 'Letzte {count} Zeilen',
      'output.copy': 'Ausgabe kopieren',
      'output.copied': 'Ausgabe kopiert',
      'output.collapse': 'Ausgabe einklappen',
      'output.expand': 'Ausgabe ausklappen',
      'output.focus': 'Terminal anzeigen',
      'output.bottom': 'Nach unten',
      'code.expand': 'Alle anzeigen ({count} Zeilen)',
      'code.collapse': 'Befehle einklappen',
      'time.sec': '{n} s',
      'time.min': '{m} Min. {s} s',
      'status.copied': 'Konnte nicht direkt ins Terminal schreiben, daher wurde der Befehl kopiert. Einfügen und Enter drücken',
      'status.failed': 'Konnte nicht ins Terminal schreiben. Befehl kopieren und selbst ausführen',
    }
    const ru = {
      name: 'Терминал',
      run: 'Выполнить в терминале',
      'run.hint': 'Открывает терминал справа и выполняет эту команду',
      'run.hint.many': 'Открывает терминал справа и выполняет по порядку. Останавливается при ошибке',
      copy: 'Копировать команду',
      copied: 'Скопировано',
      copyFailed: 'Не удалось скопировать',
      wrap: 'Переносить длинные строки',
      body: 'Команда терминала',
      stop: 'Остановить',
      'stop.hint': 'Останавливает выполняемую команду (Ctrl+C)',
      'running.badge': 'Выполняется',
      insert: 'Вставить в терминал',
      'insert.hint': 'Есть поля для заполнения ({list}), поэтому команда только вставляется без запуска',
      'waiting.badge': 'Ожидает Enter',
      'stop.waiting': 'Очистить команду',
      'stop.waiting.hint': 'Удаляет вставленную команду без запуска (Ctrl+C)',
      'status.inserted': 'Есть поля для заполнения ({list}), команда только вставлена. Отредактируйте её и нажмите Enter',
      'done.ok': 'Выполнено',
      'done.failed': 'Ошибка',
      'done.stopped': 'Остановлено',
      confirm: 'Вы уже выполняли эту команду. Выполнить снова?',
      'confirm.yes': 'Выполнить снова',
      'confirm.no': 'Отмена',
      'status.opening': 'Открытие терминала…',
      'status.running': 'Выполняется в терминале. Следите за ходом на экране вывода',
      'status.done': 'Завершено',
      'status.exit': 'Команда завершилась с ошибкой (код {code})',
      'status.stopping': 'Остановка…',
      'status.stopped': 'Команда остановлена',
      'status.busy': 'В терминале уже выполняется другая команда. Попробуйте после завершения',
      'status.ran': 'Запущено в терминале. Следите на экране вывода',
      output: 'Экран вывода',
      'output.waiting': 'Ожидание вывода…',
      'output.lines': '{count} строк',
      'output.truncated': 'Последние {count} строк',
      'output.copy': 'Копировать вывод',
      'output.copied': 'Вывод скопирован',
      'output.collapse': 'Свернуть вывод',
      'output.expand': 'Развернуть вывод',
      'output.focus': 'Показать терминал',
      'output.bottom': 'Вниз',
      'code.expand': 'Показать всё ({count} строк)',
      'code.collapse': 'Свернуть команды',
      'time.sec': '{n} с',
      'time.min': '{m} м {s} с',
      'status.copied': 'Не удалось вставить напрямую, поэтому команда скопирована. Вставьте её в терминал и нажмите Enter',
      'status.failed': 'Не удалось вставить в терминал. Скопируйте команду и выполните вручную',
    }
    const pt = {
      name: 'Terminal',
      run: 'Executar no terminal',
      'run.hint': 'Abre o terminal à direita e executa este comando',
      'run.hint.many': 'Abre o terminal à direita e executa em ordem. Para se algum falhar',
      copy: 'Copiar comando',
      copied: 'Copiado',
      copyFailed: 'Não foi possível copiar',
      wrap: 'Quebrar linhas longas',
      body: 'Comando do terminal',
      stop: 'Parar',
      'stop.hint': 'Interrompe o comando em execução (Ctrl+C)',
      'running.badge': 'Em execução',
      insert: 'Colocar no terminal',
      'insert.hint': 'Há campos para preencher ({list}), então só insere sem executar',
      'waiting.badge': 'Aguardando Enter',
      'stop.waiting': 'Limpar comando',
      'stop.waiting.hint': 'Remove o comando inserido sem executá-lo (Ctrl+C)',
      'status.inserted': 'Há campos para preencher ({list}), então foi apenas inserido no terminal. Edite lá e pressione Enter',
      'done.ok': 'Executado',
      'done.failed': 'Falhou',
      'done.stopped': 'Interrompido',
      confirm: 'Você já executou este comando. Executar novamente?',
      'confirm.yes': 'Executar novamente',
      'confirm.no': 'Cancelar',
      'status.opening': 'Abrindo o terminal…',
      'status.running': 'Executando no terminal. Acompanhe na tela de saída',
      'status.done': 'Concluído',
      'status.exit': 'O comando terminou com erro (código {code})',
      'status.stopping': 'Parando…',
      'status.stopped': 'Comando interrompido',
      'status.busy': 'Outro comando está em execução no terminal. Tente quando terminar',
      'status.ran': 'Executado no terminal. Acompanhe na tela de saída',
      output: 'Tela de saída',
      'output.waiting': 'Aguardando saída…',
      'output.lines': '{count} linhas',
      'output.truncated': 'Últimas {count} linhas',
      'output.copy': 'Copiar saída',
      'output.copied': 'Saída copiada',
      'output.collapse': 'Recolher saída',
      'output.expand': 'Expandir saída',
      'output.focus': 'Focar terminal',
      'output.bottom': 'Ir para o fim',
      'code.expand': 'Mostrar tudo ({count} linhas)',
      'code.collapse': 'Recolher comandos',
      'time.sec': '{n}s',
      'time.min': '{m}m {s}s',
      'status.copied': 'Não foi possível enviar ao terminal, então o comando foi copiado. Cole lá e pressione Enter',
      'status.failed': 'Não foi possível enviar ao terminal. Copie o comando e execute manualmente',
    }
    const DICTIONARIES = { ko, en, zh, ja, es, fr, de, ru, pt }

    /** DSH 사전(t)에서 찾고, 못 찾으면 화면 언어에 맞는 내 사전을 쓴다. */
    function translator(rawT) {
      const lang = String(window.document?.documentElement?.lang || 'ko').trim().toLowerCase().split(/[-_]/)[0]
      const own = DICTIONARIES[lang] ?? en
      return (key) => {
        let value
        try { value = typeof rawT === 'function' ? rawT(key) : undefined } catch { value = undefined }
        return typeof value === 'string' && value !== '' && value !== key ? value : own[key] ?? key
      }
    }

    function formatDuration(ms, t) {
      if (ms == null || !Number.isFinite(ms)) return ''
      const totalSec = Math.max(0, ms / 1000)
      if (totalSec < 10) return t('time.sec').replace('{n}', totalSec < 1 ? totalSec.toFixed(1) : String(Math.round(totalSec * 10) / 10))
      const whole = Math.round(totalSec)
      if (whole < 60) return t('time.sec').replace('{n}', String(whole))
      return t('time.min').replace('{m}', String(Math.floor(whole / 60))).replace('{s}', String(whole % 60))
    }

    // ───────── 카드 ─────────

    // Lucide 아이콘(ISC License, https://lucide.dev, lucide-static 1.80.0)을 24칸 그대로 옮겼다.
    const ICONS = {
      terminal: [['path', { d: 'm7 11 2-2-2-2' }], ['path', { d: 'M11 13h4' }], ['rect', { width: 18, height: 18, x: 3, y: 3, rx: 2, ry: 2 }]],
      wrap: [['path', { d: 'm16 16-3 3 3 3' }], ['path', { d: 'M3 12h14.5a1 1 0 0 1 0 7H13' }], ['path', { d: 'M3 19h6' }], ['path', { d: 'M3 5h18' }]],
      copy: [['rect', { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2 }], ['path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' }]],
      check: [['path', { d: 'M20 6 9 17l-5-5' }]],
      play: [['path', { d: 'M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z' }]],
      stop: [['rect', { width: 18, height: 18, x: 3, y: 3, rx: 2 }]],
      x: [['path', { d: 'M18 6 6 18' }], ['path', { d: 'm6 6 12 12' }]],
      chevronDown: [['path', { d: 'm6 9 6 6 6-6' }]],
      chevronUp: [['path', { d: 'm18 15-6-6-6 6' }]],
      arrowDown: [['path', { d: 'M12 5v14' }], ['path', { d: 'm19 12-7 7-7-7' }]],
      panelRight: [['rect', { width: 18, height: 18, x: 3, y: 3, rx: 2 }], ['path', { d: 'M15 3v18' }]],
    }

    // 광학 보정: 같은 묶음에서 보이는 크기(±5%)와 눈에 보이는 중심(0.5px)을 맞춘다(measure-icon-optics.mjs로 잼). 상자 크기는 16px 그대로다.
    // 키운 만큼 선을 가늘게 해(2 ÷ 배율) 화면에서는 모두 같은 굵기로 보인다.
    const TUNE = {
      wrap: { transform: 'translate(12 12) scale(1.1) translate(-13 -12.9)', strokeWidth: 1.82 },
      play: { transform: 'translate(12 12) scale(1.3) translate(-12 -12)', strokeWidth: 1.54 },
    }

    function Icon({ name }) {
      return h('svg', {
        className: 'dshtr-icon', 'data-icon': name, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2,
        strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false',
      }, h('g', TUNE[name] ?? null, ...ICONS[name].map(([tag, attrs], i) => h(tag, { key: i, ...attrs }))))
    }

    const DONE_ICONS = { ok: 'check', failed: 'x', stopped: 'stop' }
    const TONES = { ran: 'ok', inserted: 'warn', copied: 'warn', failed: 'bad', busy: 'warn' }
    const URL_RE = /https?:\/\/[^\s<>"'`)\]]+/g
    const FOLD_THRESHOLD = 14
    const FOLD_PREVIEW = 10

    function sgrToCss(style) {
      if (!style) return undefined
      const css = {}
      if (style.inverse) {
        css.color = style.bg || '#010409'
        css.backgroundColor = style.fg || '#e6edf3'
      } else {
        if (style.fg) css.color = style.fg
        if (style.bg) css.backgroundColor = style.bg
      }
      if (style.bold) css.fontWeight = 600
      if (style.dim) css.opacity = 0.72
      if (style.italic) css.fontStyle = 'italic'
      if (style.underline && style.strike) css.textDecoration = 'underline line-through'
      else if (style.underline) css.textDecoration = 'underline'
      else if (style.strike) css.textDecoration = 'line-through'
      return css
    }

    function renderRunContent(text, keyPrefix) {
      URL_RE.lastIndex = 0
      if (!URL_RE.test(text)) return text
      URL_RE.lastIndex = 0
      const parts = []
      let pos = 0
      for (const m of text.matchAll(URL_RE)) {
        if (m.index > pos) parts.push(text.slice(pos, m.index))
        const url = m[0].replace(/[.,;:!?]+$/, '')
        parts.push(h('a', { key: `${keyPrefix}-u${m.index}`, className: 'dshtr-link', href: url, target: '_blank', rel: 'noopener noreferrer' }, url))
        pos = m.index + url.length
      }
      if (pos < text.length) parts.push(text.slice(pos))
      return parts
    }

    function renderOutputLines(lines, compact) {
      if (!lines || lines.length === 0) return null
      const slice = compact && lines.length > 2 ? lines.slice(-2) : lines
      return slice.map((runs, idx) => h('span', { key: idx, className: 'dshtr-out-line' },
        runs.length === 0 ? '\n' : runs.map((run, j) => {
          const content = renderRunContent(run.text, `${idx}-${j}`)
          return run.style ? h('span', { key: j, style: sgrToCss(run.style) }, content) : h(React.Fragment, { key: j }, content)
        })))
    }

    function createFenceLayer({ runner, clipboard }) {
      function Card({ lang, code, sessionId, rawT }) {
        const t = React.useMemo(() => translator(rawT), [rawT])
        const parsed = React.useMemo(() => parseCommands(code), [code])
        const blanks = parsed.placeholders.slice(0, 3).join(', ')
        const foldable = parsed.lines.length > FOLD_THRESHOLD
        const [codeExpanded, setCodeExpanded] = React.useState(false)
        const [wrapped, setWrapped] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [copied, setCopied] = React.useState(false)
        const [outCopied, setOutCopied] = React.useState(false)
        const [outCompact, setOutCompact] = React.useState(false)
        const [status, setStatus] = React.useState(null)
        const [output, setOutput] = React.useState(null)
        const [outLines, setOutLines] = React.useState([])
        const [outStats, setOutStats] = React.useState({ lines: 0, truncated: false, trimmed: 0 })
        const [atBottom, setAtBottom] = React.useState(true)
        const outputBox = React.useRef(null)
        // 사용자가 위로 올려 보고 있으면 따라 내려가지 않는다.
        const pinned = React.useRef(true)
        React.useEffect(() => {
          setOutput(null)
          setOutLines([])
          setOutStats({ lines: 0, truncated: false, trimmed: 0 })
          setStatus(null)
          setConfirming(false)
          announced.current = runner.snapshot(sessionId, code).runs
          return runner.watch(sessionId, code, (text, lines, stats) => {
            setOutput(text)
            setOutLines(lines ?? [])
            if (stats) setOutStats(stats)
          })
        }, [sessionId, code])
        React.useEffect(() => {
          const box = outputBox.current
          if (box && pinned.current && !outCompact) box.scrollTop = box.scrollHeight
        }, [output, outCompact])
        const onOutputScroll = (event) => {
          const box = event.currentTarget
          const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 24
          pinned.current = nearBottom
          setAtBottom(nearBottom)
        }
        const jumpToBottom = () => {
          const box = outputBox.current
          pinned.current = true
          setAtBottom(true)
          if (box) box.scrollTop = box.scrollHeight
        }
        // 실행 상태(실행 중인지, 몇 번 끝났는지)는 runner가 들고 있다. 카드가 다시 그려져도 이어진다.
        const [, refresh] = React.useState(0)
        React.useEffect(() => runner.onChange(sessionId, () => refresh((n) => n + 1)), [sessionId])
        const state = runner.snapshot(sessionId, code)
        const timing = runner.timing ? runner.timing(sessionId, code) : { startedAt: null, durationMs: null }
        // 실행 중 실시간 경과 시간 (탭이 비활성이면 갱신을 멈춰 자원을 아낀다).
        const [elapsedMs, setElapsedMs] = React.useState(0)
        React.useEffect(() => {
          if (!state.running || timing.startedAt == null) { setElapsedMs(0); return }
          const update = () => { if (!window.document?.hidden) setElapsedMs(Math.max(0, Date.now() - timing.startedAt)) }
          update()
          const id = setInterval(update, 1000)
          return () => clearInterval(id)
        }, [state.running, timing.startedAt])
        const [confirming, setConfirming] = React.useState(false)
        const announced = React.useRef(state.runs)
        React.useEffect(() => {
          if (state.runs === announced.current) return
          announced.current = state.runs
          if (state.exitCode === null) return
          const dur = timing.durationMs != null ? formatDuration(timing.durationMs, t) : ''
          if (state.exitCode === 0) setStatus({ text: dur ? `${t('status.done')} (${dur})` : t('status.done'), tone: 'ok' })
          else if (state.exitCode === 130) setStatus({ text: dur ? `${t('status.stopped')} (${dur})` : t('status.stopped'), tone: 'warn' })
          else setStatus({ text: t('status.exit').replace('{code}', dur ? `${state.exitCode} · ${dur}` : String(state.exitCode)), tone: 'bad' })
        }, [state.runs])
        const alive = React.useRef(true)
        const timers = React.useRef(new Set())
        React.useEffect(() => {
          alive.current = true
          return () => { alive.current = false; timers.current.forEach(clearTimeout); timers.current.clear() }
        }, [])
        const later = (fn, ms) => {
          const id = setTimeout(() => { timers.current.delete(id); if (alive.current) fn() }, ms)
          timers.current.add(id)
        }

        const onCopy = async () => {
          try {
            await clipboard.writeText(parsed.copyText)
            setCopied(true)
            setStatus({ text: t('copied'), tone: 'ok' })
            later(() => setCopied(false), 2000)
          } catch { setStatus({ text: t('copyFailed'), tone: 'bad' }) }
        }
        const onCopyOutput = async () => {
          if (!output) return
          try {
            await clipboard.writeText(output)
            setOutCopied(true)
            setStatus({ text: t('output.copied'), tone: 'ok' })
            later(() => setOutCopied(false), 2000)
          } catch { setStatus({ text: t('copyFailed'), tone: 'bad' }) }
        }
        const onFocusTerminal = () => { runner.focus?.(sessionId) }
        const start = async () => {
          setConfirming(false)
          setOutCompact(false)
          setBusy(true)
          setStatus({ text: t('status.opening'), tone: 'info' })
          let result
          pinned.current = true
          setAtBottom(true)
          try { result = await runner.run(sessionId, parsed, code) } catch { result = { status: 'failed' } }
          if (!alive.current) return
          setBusy(false)
          if (result.status === 'ran' && runner.snapshot(sessionId, code).running) setStatus({ text: t('status.running'), tone: 'info' })
          else setStatus({ text: t(`status.${result.status}`).replace('{list}', blanks), tone: TONES[result.status] ?? 'bad' })
        }
        const onRun = () => {
          if (busy) return
          // 앞 명령이 돌고 있는 터미널에 또 쓰면 그 글자가 돌고 있는 프로그램으로 들어간다.
          if (state.busy) return setStatus({ text: t('status.busy'), tone: 'warn' })
          // 이미 실행한 블록은 한 번 더 물어, 실수로 두 번 실행하지 않게 한다.
          if (state.runs > 0 && !confirming) return setConfirming(true)
          start()
        }
        const onStop = () => { if (runner.stop(sessionId)) setStatus({ text: t('status.stopping'), tone: 'info' }) }
        const doneKey = state.exitCode === 130 ? 'stopped' : state.exitCode ? 'failed' : 'ok'
        const doneDur = timing.durationMs != null ? formatDuration(timing.durationMs, t) : ''
        const doneLabel = doneDur ? `${t(`done.${doneKey}`)} · ${doneDur}` : t(`done.${doneKey}`)
        const liveLabel = state.waiting ? t('waiting.badge') : elapsedMs >= 1000 ? `${t('running.badge')} · ${formatDuration(elapsedMs, t)}` : t('running.badge')
        const visibleCodeLines = foldable && !codeExpanded ? parsed.lines.slice(0, FOLD_PREVIEW) : parsed.lines
        const lineMeta = outStats.lines > 0
          ? t(outStats.truncated ? 'output.truncated' : 'output.lines').replace('{count}', String(outStats.lines))
          : ''

        const insertOnly = parsed.placeholders.length > 0
        const runLabel = t(insertOnly ? 'insert' : 'run')
        const runHint = insertOnly ? t('insert.hint').replace('{list}', blanks) : t(parsed.single ? 'run.hint' : 'run.hint.many')
        return h('div', { className: 'dshtr', 'data-plugin': NS, 'data-wrap': wrapped ? 'true' : 'false' },
          h('div', { className: 'dshtr-head' },
            h('div', { className: 'dshtr-title' },
              h(Icon, { name: 'terminal' }),
              h('span', { className: 'dshtr-name' }, t('name')),
              h('span', { className: 'dshtr-lang' }, lang),
              state.running
                ? h('span', { className: 'dshtr-live', title: liveLabel }, h('span', { className: 'dshtr-dot', 'aria-hidden': 'true' }), h('span', { className: 'dshtr-done-text' }, liveLabel))
                : state.runs > 0
                  ? h('span', { className: 'dshtr-done', 'data-tone': doneKey, title: doneLabel }, h(Icon, { name: DONE_ICONS[doneKey] }), h('span', { className: 'dshtr-done-text' }, doneLabel))
                  : null),
            h('div', { className: 'dshtr-actions' },
              h('button', { type: 'button', className: 'dshtr-btn', 'data-action': 'wrap', 'aria-label': t('wrap'), title: t('wrap'), 'aria-pressed': wrapped, onClick: () => setWrapped((on) => !on) },
                h(Icon, { name: 'wrap' })),
              h('button', { type: 'button', className: 'dshtr-btn', 'data-action': 'copy', 'aria-label': t('copy'), title: t('copy'), onClick: onCopy },
                h(Icon, { name: copied ? 'check' : 'copy' })),
              !parsed.runnable ? null : state.running
                ? h('button', { type: 'button', className: 'dshtr-run', 'data-action': 'stop', 'aria-label': t(state.waiting ? 'stop.waiting' : 'stop'), title: t(state.waiting ? 'stop.waiting.hint' : 'stop.hint'), onClick: onStop },
                  h(Icon, { name: 'stop' }))
                : h('button', { type: 'button', className: 'dshtr-run', 'data-action': 'run', 'aria-label': runLabel, title: state.busy ? t('status.busy') : `${runLabel} — ${runHint}`, 'aria-busy': busy || undefined, 'aria-disabled': busy || state.busy || undefined, onClick: onRun },
                  h(Icon, { name: 'play' })))),
          h('div', { className: 'dshtr-body', role: 'group', 'aria-label': t('body'), tabIndex: 0 },
            visibleCodeLines.map((line, i) => h('span', { key: i, className: 'dshtr-line', 'data-kind': line.kind }, line.text === '' ? '\n' : line.text))),
          !foldable ? null : h('button', { type: 'button', className: 'dshtr-fold', 'data-action': 'fold-code', 'aria-expanded': codeExpanded, onClick: () => setCodeExpanded((v) => !v) },
            h(Icon, { name: codeExpanded ? 'chevronUp' : 'chevronDown' }),
            h('span', null, codeExpanded ? t('code.collapse') : t('code.expand').replace('{count}', String(parsed.lines.length)))),
          output === null ? null : h('div', { className: 'dshtr-out', 'data-compact': outCompact ? 'true' : 'false' },
            h('div', { className: 'dshtr-out-head' },
              h('div', { className: 'dshtr-out-meta' },
                h('span', { className: 'dshtr-out-label' }, t('output')),
                lineMeta ? h('span', { className: 'dshtr-out-count' }, lineMeta) : null),
              h('div', { className: 'dshtr-out-actions' },
                !output ? null : h('button', { type: 'button', className: 'dshtr-btn', 'data-action': 'copy-output', 'aria-label': t('output.copy'), title: t('output.copy'), onClick: onCopyOutput },
                  h(Icon, { name: outCopied ? 'check' : 'copy' })),
                h('button', { type: 'button', className: 'dshtr-btn', 'data-action': 'focus-terminal', 'aria-label': t('output.focus'), title: t('output.focus'), onClick: onFocusTerminal },
                  h(Icon, { name: 'panelRight' })),
                h('button', { type: 'button', className: 'dshtr-btn', 'data-action': 'toggle-output', 'aria-label': t(outCompact ? 'output.expand' : 'output.collapse'), title: t(outCompact ? 'output.expand' : 'output.collapse'), 'aria-expanded': !outCompact, onClick: () => setOutCompact((v) => !v) },
                  h(Icon, { name: outCompact ? 'chevronDown' : 'chevronUp' })))),
            h('div', { className: 'dshtr-out-wrap' },
              h('div', { className: 'dshtr-out-text', ref: outputBox, role: 'group', 'aria-label': t('output'), tabIndex: 0, onScroll: onOutputScroll },
                output === '' ? h('span', { className: 'dshtr-out-wait' }, t('output.waiting')) : renderOutputLines(outLines, outCompact) ?? output),
              !atBottom && !outCompact ? h('button', { type: 'button', className: 'dshtr-jump', 'data-action': 'jump-bottom', onClick: jumpToBottom },
                h(Icon, { name: 'arrowDown' }),
                h('span', null, t('output.bottom'))) : null)),
          !confirming ? null : h('div', { className: 'dshtr-confirm', role: 'group', 'aria-label': t('confirm') },
            h('span', { className: 'dshtr-confirm-text' }, t('confirm')),
            h('span', { className: 'dshtr-confirm-actions' },
              h('button', { type: 'button', className: 'dshtr-textbtn', 'data-action': 'rerun', onClick: start }, t('confirm.yes')),
              h('button', { type: 'button', className: 'dshtr-textbtn', 'data-action': 'cancel', onClick: () => setConfirming(false) }, t('confirm.no')))),
          h('div', { className: 'dshtr-status', role: 'status', 'aria-live': 'polite', 'data-tone': status?.tone }, status ? status.text : null))
      }

      /** 카드가 그리다 넘어지면 DSH 원래 코드 블록으로 돌아간다. */
      class Boundary extends React.Component {
        constructor(props) { super(props); this.state = { failed: false } }
        static getDerivedStateFromError() { return { failed: true } }
        componentDidCatch(error) { console.warn('[dsh-terminal-run] 카드를 그리지 못해 원래 코드 블록을 보여 줘요', error) }
        render() { return this.state.failed ? this.props.fallback : this.props.children }
      }

      /** 답이 흐르는 동안은 DSH 원래 코드 블록(children)을 두고, 끝나면 터미널 카드로 바꾼다. */
      return function TerminalFenceLayer(props) {
        const { lang, code, streaming, children, sessionId, t } = props
        if (streaming) return children
        return h(Boundary, { fallback: children }, h(Card, { lang, code, sessionId, rawT: t }))
      }
    }

    // 밝은 테마에서도 늘 어두운 터미널 창으로 그린다.
    // 딥시크 브랜드 파란색 계열은 브랜드·초점·상호작용·강조에만 쓰고 본문은 중립 회색을 유지한다(글자 대비 모두 4.5:1 이상).
    const STYLE_TEXT = `
.dshtr{container-type:inline-size;box-sizing:border-box;border:1px solid #30363d;border-radius:var(--dsw-radius-lg,12px);overflow:hidden;background:#0d1117;color:#d0d7de;color-scheme:dark;font-family:var(--dsw-font-family,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Segoe UI",sans-serif);word-break:keep-all;text-align:left}
.dshtr *{box-sizing:border-box}
.dshtr-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:40px;padding:6px 8px 6px 12px;background:#161b22;border-bottom:1px solid #30363d}
.dshtr-title{display:flex;align-items:center;gap:8px;min-width:0}
.dshtr-title>.dshtr-icon{color:#6cb6ff}
.dshtr-icon{display:block;width:16px;height:16px;flex:none;overflow:visible}
.dshtr-name{font-size:13px;font-weight:600;line-height:20px;white-space:nowrap;color:#d0d7de}
.dshtr-lang{flex:none;padding:0 6px;border-radius:4px;background:#21262d;color:#9198a1;font:500 11px/18px var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);white-space:nowrap}
.dshtr-actions{display:flex;align-items:center;gap:4px;flex:none}
.dshtr-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;margin:0;padding:0;border:0;border-radius:6px;background:transparent;color:#c9d1d9;cursor:pointer}
.dshtr-btn:hover{background:rgba(255,255,255,.1);color:#fff}
.dshtr-btn[aria-pressed="true"]{background:rgba(61,148,238,.22);color:#79c0ff}
.dshtr-run{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;margin:0;padding:0;border:0;border-radius:6px;background:#2f66c7;color:#fff;cursor:pointer}
.dshtr-run:hover{background:#2554a8}
.dshtr-run[data-action="stop"]{background:#da3633}
.dshtr-run[data-action="stop"]:hover{background:#b62324}
.dshtr-run[aria-disabled="true"]{cursor:not-allowed;background:#30363d;color:#9198a1}
.dshtr-run[aria-busy="true"]{cursor:progress}
.dshtr-live{position:relative;display:inline-flex;min-height:18px;align-items:center;flex:none;gap:5px;padding:0 6px;border-radius:4px;background:rgba(61,148,238,.2);color:#79c0ff;font-size:11px;font-weight:600;line-height:18px;white-space:nowrap}
.dshtr-dot{width:6px;height:6px;border-radius:50%;background:#79c0ff;flex:none}
.dshtr-done{position:relative;display:inline-flex;min-height:18px;align-items:center;flex:none;gap:3px;padding:0 6px;border-radius:4px;background:rgba(61,148,238,.18);color:#79c0ff;font-size:11px;font-weight:600;line-height:18px;white-space:nowrap}
.dshtr-done .dshtr-icon{width:12px;height:12px}
.dshtr-done[data-tone="failed"]{background:rgba(248,81,73,.18);color:#ff7b72}
.dshtr-done[data-tone="stopped"]{background:rgba(187,128,9,.2);color:#e3b341}
.dshtr-fold{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;height:32px;margin:0;padding:0 12px;border:0;border-top:1px solid #30363d;background:#161b22;color:#c9d1d9;font-family:inherit;font-size:12px;font-weight:600;line-height:18px;white-space:nowrap;cursor:pointer}
.dshtr-fold:hover{background:#21262d;color:#fff}
.dshtr-fold .dshtr-icon{width:14px;height:14px}
.dshtr-confirm{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-top:1px solid #30363d;background:#161b22;color:#d0d7de;font-size:12px;line-height:18px}
.dshtr-confirm-actions{display:inline-flex;gap:8px;flex:none}
.dshtr-textbtn{height:28px;min-width:64px;margin:0;padding:0 10px;border:1px solid #484f58;border-radius:6px;background:#21262d;color:#d0d7de;font-family:inherit;font-size:12px;font-weight:600;line-height:16px;white-space:nowrap;cursor:pointer}
.dshtr-textbtn:hover{background:#30363d}
.dshtr-textbtn[data-action="rerun"]{border-color:#2f66c7;background:#2f66c7;color:#fff}
.dshtr-textbtn[data-action="rerun"]:hover{border-color:#2554a8;background:#2554a8}
.dshtr-textbtn:focus-visible,.dshtr-fold:focus-visible,.dshtr-jump:focus-visible{outline:2px solid #79c0ff;outline-offset:2px}
.dshtr-btn:focus-visible,.dshtr-run:focus-visible,.dshtr-body:focus-visible,.dshtr-out-text:focus-visible{outline:2px solid #79c0ff;outline-offset:-2px}
.dshtr-run:focus-visible{outline-offset:2px}
.dshtr-body{margin:0;padding:12px 14px;overflow-x:auto;background:#0d1117;color:#d0d7de;font:13px/1.6 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);white-space:pre;tab-size:2;word-break:normal;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.28) transparent}
.dshtr[data-wrap="true"] .dshtr-body{white-space:pre-wrap;overflow-wrap:anywhere}
.dshtr-line{display:block;min-height:1.6em}
.dshtr-line[data-kind="command"]::before{content:"$";margin-right:1ch;color:#6cb6ff;font-weight:600;user-select:none;-webkit-user-select:none}
.dshtr-line[data-kind="continued"]{padding-left:2ch}
.dshtr-line[data-kind="output"],.dshtr-line[data-kind="comment"]{color:#9198a1}
.dshtr-out{border-top:1px solid #30363d;background:#010409}
.dshtr-out-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:36px;padding:4px 8px 4px 14px;border-bottom:1px solid rgba(48,54,61,.65);background:#0a0e14}
.dshtr-out-meta{display:flex;align-items:center;gap:8px;min-width:0}
.dshtr-out-label{color:#c9d1d9;font-size:11px;font-weight:600;line-height:16px;white-space:nowrap}
.dshtr-out-count{flex:none;padding:0 6px;border-radius:4px;background:#21262d;color:#9198a1;font:500 11px/18px var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);white-space:nowrap}
.dshtr-out-actions{display:flex;align-items:center;gap:4px;flex:none}
.dshtr-out-wrap{position:relative}
.dshtr-out-text{max-height:240px;margin:0;padding:8px 14px 12px;overflow:auto;overscroll-behavior:contain;color:#c9d1d9;font:12px/1.55 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.28) transparent}
.dshtr-out[data-compact="true"] .dshtr-out-text{max-height:none;overflow:hidden;padding:8px 14px}
.dshtr-out-line{display:block;min-height:1.55em}
.dshtr-out-wait{color:#9198a1}
.dshtr-link{color:#79c0ff;text-decoration:underline;text-underline-offset:2px}
.dshtr-link:hover{color:#a5d6ff}
.dshtr-jump{position:absolute;right:12px;bottom:10px;display:inline-flex;align-items:center;gap:4px;height:28px;margin:0;padding:0 10px;border:1px solid #484f58;border-radius:14px;background:#161b22;color:#d0d7de;font-family:inherit;font-size:11px;font-weight:600;line-height:16px;white-space:nowrap;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.45)}
.dshtr-jump:hover{background:#21262d;color:#fff}
.dshtr-jump .dshtr-icon{width:12px;height:12px}
.dshtr-status{padding:6px 12px;border-top:1px solid #30363d;background:#161b22;color:#c9d1d9;font-size:12px;line-height:18px;overflow-wrap:break-word;text-wrap:pretty}
.dshtr-status:empty{padding:0;border-top:0}
.dshtr-status[data-tone="ok"]{color:#79c0ff}
.dshtr-status[data-tone="warn"]{color:#e3b341}
.dshtr-status[data-tone="bad"]{color:#ff7b72}
@keyframes dshtr-pulse{0%,100%{opacity:1}50%{opacity:.35}}
@container (max-width:360px){.dshtr-done,.dshtr-live{padding:0 5px}.dshtr-done-text{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}
@media (pointer:coarse){.dshtr-btn,.dshtr-run{min-width:44px;height:44px}.dshtr-textbtn,.dshtr-fold,.dshtr-jump{height:44px}}
@media (prefers-reduced-motion:no-preference){.dshtr-btn,.dshtr-run,.dshtr-textbtn,.dshtr-fold,.dshtr-jump{transition:background-color .12s}.dshtr-dot{animation:dshtr-pulse 1.4s ease-in-out infinite}}
`

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        if (typeof window === 'undefined' || !window.document) return
        const document = window.document
        ctx.effect(() => {
          const tag = document.createElement('style')
          tag.dataset.plugin = NS
          tag.textContent = STYLE_TEXT
          document.head.appendChild(tag)
          return () => tag.remove()
        }, 'dsh-terminal-run: styles')

        const locale = ctx.locale
        const hasLocale = !!(locale && typeof locale.register === 'function')
        if (hasLocale) ctx.effect(() => locale.register(NS, DICTIONARIES), 'dsh-terminal-run: dictionaries')

        // 터미널 서비스는 따로 받는다. 없거나 바뀌어도 카드와 복사는 남고, 실행만 복사 안내로 물러난다.
        let terminalServices = {}
        if (typeof ctx.inject === 'function') {
          try {
            ctx.inject(['webTerminals', 'sidebarRight'], (inner) => {
              terminalServices = { webTerminals: inner.webTerminals, sidebarRight: inner.sidebarRight }
              return () => { terminalServices = {} }
            })
          } catch (error) { console.warn('[dsh-terminal-run] 터미널 서비스를 받지 못했어요', error) }
        }

        const clipboard = { writeText: (text) => window.navigator.clipboard?.writeText ? window.navigator.clipboard.writeText(text) : Promise.reject(new Error('no clipboard')) }
        const runner = createRunner({ services: () => terminalServices, clipboard })
        ctx.effect(() => () => runner.dispose(), 'dsh-terminal-run: runner cleanup')
        const Layer = createFenceLayer({ runner, clipboard })
        for (const key of LANGS) {
          ctx.slots.inject(SLOT, () => ctx.slots.register({
            name: SLOT, key, id: LAYER_ID, ...(hasLocale ? { locale: NS } : {}),
          }, Layer))
        }
      },
      // 시험과 미리 보기 틀이 쓴다. DSH는 읽지 않는다.
      internals: { parseCommands, payloadFor, createScreen, createRunner, HOOKS, createFenceLayer, formatDuration, dictionaries: DICTIONARIES, STYLE_TEXT, LANGS },
    }
  },
})
