// Split only unescaped pipes outside matching backtick spans.
export function tableCells(line) {
  const cells = []
  let cell = ''
  let separators = 0
  const body = line.trim()
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i]
    if (ch === '\\' && (body[i + 1] === '|' || body[i + 1] === '\\')) {
      cell += body[++i]
    } else if (ch === String.fromCharCode(96)) {
      const opening = /^`+/.exec(body.slice(i))[0]
      let end = i + opening.length
      for (const run of body.slice(end).matchAll(/`+/g)) {
        if (run[0].length !== opening.length) continue
        end += run.index + opening.length
        break
      }
      cell += body.slice(i, end).replaceAll('\\|', '|')
      i = end - 1
    } else if (ch === '|') {
      cells.push(cell.trim())
      separators += 1
      cell = ''
    } else {
      cell += ch
    }
  }
  if (!separators) return null
  cells.push(cell.trim())
  if (body.startsWith('|')) cells.shift()
  if (cell === '' && body.endsWith('|')) cells.pop()
  return cells
}

export function tableHeaderOf(header, divider) {
  if (divider === undefined || !divider.includes('-')) return null
  const cells = tableCells(header)
  const spec = tableCells(divider)
  if (!cells?.length || cells.length !== spec?.length || !spec.every((cell) => /^:?-{3,}:?$/.test(cell))) return null
  const align = spec.map((cell) => cell.endsWith(':') ? (cell.startsWith(':') ? 'center' : 'right') : cell.startsWith(':') ? 'left' : undefined)
  return { cells, align }
}
