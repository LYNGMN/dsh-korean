// Mermaid 원문 다루기: 다이어그램 종류 알아내기, 오류 줄 찾기, 파일 이름. 순수 함수만 둔다.

/** 첫 줄 낱말 → 종류 id. 긴 이름을 먼저 둔다(stateDiagram-v2가 stateDiagram보다 먼저). */
const KINDS = [
  [/^(flowchart|graph)\b/i, 'flowchart'],
  [/^sequenceDiagram\b/, 'sequence'],
  [/^classDiagram(-v2)?\b/, 'class'],
  [/^stateDiagram(-v2)?\b/, 'state'],
  [/^erDiagram\b/, 'er'],
  [/^gantt\b/, 'gantt'],
  [/^pie\b/, 'pie'],
  [/^mindmap\b/, 'mindmap'],
  [/^timeline\b/, 'timeline'],
  [/^journey\b/, 'journey'],
  [/^gitGraph\b/, 'git'],
  [/^quadrantChart\b/, 'quadrant'],
  [/^xychart(-beta)?\b/, 'xy'],
  [/^sankey(-beta)?\b/, 'sankey'],
  [/^requirementDiagram\b/, 'requirement'],
  [/^C4(Context|Container|Component|Dynamic|Deployment)\b/, 'c4'],
  [/^block(-beta)?\b/, 'block'],
  [/^packet(-beta)?\b/, 'packet'],
  [/^architecture(-beta)?\b/, 'architecture'],
  [/^kanban\b/, 'kanban'],
  [/^radar(-beta)?\b/, 'radar'],
  [/^treemap(-beta)?\b/, 'treemap'],
  [/^venn(-beta)?\b/, 'venn'],
  [/^usecase\b/i, 'usecase'],
  [/^zenuml\b/, 'zenuml'],
]

/** 글머리(front matter `---`), 지시문(`%%{…}%%`), 주석(`%%`), 빈 줄을 건너뛴 첫 줄. */
export function headerLine(code) {
  const lines = String(code ?? '').replace(/\r\n?/g, '\n').split('\n')
  let i = 0
  while (i < lines.length && lines[i].trim() === '') i++
  if (lines[i]?.trim() === '---') {
    i++
    while (i < lines.length && lines[i].trim() !== '---') i++
    i++
  }
  for (; i < lines.length; i++) {
    const line = lines[i].trim()
    if (line === '' || line.startsWith('%%')) continue
    return line
  }
  return ''
}

/** 다이어그램 종류 id. 모르면 'diagram'. */
export function detectKind(code) {
  const head = headerLine(code)
  for (const [pattern, kind] of KINDS) if (pattern.test(head)) return kind
  return 'diagram'
}

/**
 * Mermaid 오류 → 사람이 읽을 한 줄과 원문 줄 번호.
 * 파서 오류는 "Parse error on line 3:\n...\n----^\nExpecting ..." 모양이고,
 * Langium 계열 파서는 "Parsing failed: ... at line 3, column 5" 모양이다.
 */
export function describeError(error) {
  const message = String(error?.message ?? error ?? '').trim()
  let line = null
  const m = /on line (\d+)/i.exec(message) ?? /\bline:?\s*(\d+)/i.exec(message)
  if (m) line = Number(m[1])
  // 첫 줄만 보여 주고, "Expecting ..." 줄이 있으면 붙인다(가장 쓸모 있는 힌트).
  const lines = message.split('\n').map(s => s.trim()).filter(Boolean)
  let expecting = lines.find(s => /^Expecting\b/.test(s))
  if (expecting) {
    // "Expecting 'A', 'B', … got 'X'": 기대 목록이 길면 앞 셋만 남긴다.
    const m = /^Expecting (.*?)(,? got .*)?$/.exec(expecting)
    const tokens = m ? m[1].split(/,\s*/) : []
    if (tokens.length > 3) expecting = `Expecting ${tokens.slice(0, 3).join(', ')}, …${m[2] ? m[2].replace(/^,/, '') : ''}`
  }
  let summary = lines[0] ?? ''
  if (expecting && expecting !== summary) summary = `${summary} ${expecting}`
  if (summary.length > 240) summary = `${summary.slice(0, 239)}…`
  return { summary, line: Number.isInteger(line) && line > 0 ? line : null }
}

/** 저장할 파일 이름: 첫 노드 글자나 종류에서 따오고, 파일에 못 쓰는 글자는 뺀다. */
export function fileStem(code, kind) {
  // `title 제목`(gantt 등), 글머리 `title: 제목`, `pie title 제목` 모두 받는다.
  const title = /^\s*(?:pie\s+)?title\s*:?\s*(.+)$/m.exec(String(code ?? ''))?.[1]
  const base = (title || `mermaid-${kind}`).replace(/["'`]/g, '').trim()
  const safe = base.replace(/[\\/:*?<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '')
  return safe || 'mermaid'
}
