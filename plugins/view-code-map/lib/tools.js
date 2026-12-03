const CAVEAT = 'Code Map metadata from the local static index (runtime-only links or unread files may be omitted).'

function textOutput(lines) {
  return [{ type: 'text', text: lines.filter(Boolean).join('\n') }]
}

function noteGaps(state) {
  const unmapped = state?.coverage?.unmapped
  const missing = unmapped ? unmapped.look : state?.coverage?.notIndexed
  const partial = state?.coverage?.partial ?? 0
  const unusable = state?.coverage?.unusable ?? 0
  if (!missing && !partial && !unusable) return CAVEAT
  return `Note: some code may be missing (unmapped: ${missing ?? 'unknown'}, partial: ${partial}, unreadable: ${unusable}). ${CAVEAT}`
}

function cleanText(value, max) {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, max)
}

const ERROR_REASONS = {
  'invalid-file': 'Invalid or restricted repository-relative file_path.',
  'invalid-symbol': 'Invalid or empty qualified_name.',
  'invalid-input': 'Invalid memory input (check kind, text length/characters, and safe repository-relative files).',
  'sensitive-content': 'Refused to store sensitive credentials, keys, or tokens in Code Map memory.',
  'engine-missing': 'Codebase Memory executable is not installed or unavailable.',
  'analysis-failed': 'Code Map could not complete the query for this repository.',
  'memory-unavailable': 'Local Code Map memory storage is unavailable.',
}

function makeTool({ name, description, parameters, concurrencySafe, timeoutMs = 10_000, run, render }) {
  return {
    name,
    description,
    parameters,
    output: {
      schema: {
        type: 'object',
        additionalProperties: true,
        properties: { ok: { type: 'boolean' } },
        required: ['ok'],
      },
      render: (_args, value) => textOutput(value?.ok ? render(value) : [`Code Map (${name}): ${value?.reason ?? 'unavailable.'}`]),
    },
    timeoutMs,
    isConcurrencySafe: () => concurrencySafe,
    async execute(args, exec) {
      try {
        return await run(args, exec)
      } catch (error) {
        const key = typeof error?.code === 'string' ? error.code : typeof error?.message === 'string' ? error.message : ''
        return { ok: false, reason: ERROR_REASONS[key] ?? 'Code Map tool request failed.' }
      }
    },
  }
}

/**
 * DSH 에이전트가 코드를 무작정 뒤지지 않도록 읽기 전용 지도 도구 5종 + 기억 저장 도구 1종을 만든다.
 * 삭제·재인덱싱 같은 위험 도구는 노출하지 않는다.
 */
export function createCodeMapTools({ service }) {
  async function readyRoot(exec, { requireProject = true } = {}) {
    const res = await service.forTool(exec?.agent?.session ?? exec?.session, exec?.cwd, { signal: exec?.signal, requireProject })
    return res
  }

  return [
    makeTool({
      name: 'code_find',
      description: 'Search the local Code Map for functions, methods, classes, or file paths by symbol name, file path, or keywords. Prefer this before running broad grep/find over the repository.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Function name, file path, or keywords to locate.' },
          limit: { type: 'number', description: 'Maximum results (1-12, default 8).' },
        },
        required: ['query'],
      },
      concurrencySafe: true,
      async run(args, exec) {
        const query = cleanText(args?.query, 240)
        if (!query) return { ok: false, reason: 'query must be a non-empty string' }
        const ctx = await readyRoot(exec)
        if (!ctx.ok) return ctx
        const limit = Math.min(12, Math.max(1, Number(args?.limit) || 8))
        const rows = await ctx.search(query, limit, exec?.signal)
        service.recordToolAssist(ctx.sessionId, ctx.root, 'code_find', query, rows.map(r => r.file))
        return { ok: true, query, rows, note: noteGaps(ctx.state) }
      },
      render: ({ query, rows, note }) => [
        `Code Map matches for "${query}":`,
        ...(rows.length
          ? rows.map(r => `- ${r.file}${r.line ? ':' + r.line : ''} ${r.name} (${(r.kind || 'symbol').toLowerCase()}, id: ${r.id}${Number.isSafeInteger(r.callers) ? `, ${r.callers} callers` : ''})`)
          : ['- No matching symbols or files found in the map.']),
        note,
      ],
    }),

    makeTool({
      name: 'code_outline',
      description: 'List the symbol declarations (functions, methods, classes, and line ranges) of one repository-relative file without reading its full source body. Use this to inspect large files cheaply.',
      parameters: {
        type: 'object',
        properties: {
          file_path: { type: 'string', description: 'Repository-relative path of the file.' },
        },
        required: ['file_path'],
      },
      concurrencySafe: true,
      async run(args, exec) {
        const file = cleanText(args?.file_path, 300)
        if (!file) return { ok: false, reason: 'file_path must be a non-empty repository-relative path' }
        const ctx = await readyRoot(exec)
        if (!ctx.ok) return ctx
        const result = await ctx.outline(file, exec?.signal)
        service.recordToolAssist(ctx.sessionId, ctx.root, 'code_outline', result.file, [result.file])
        return { ok: true, ...result, note: noteGaps(ctx.state) }
      },
      render: ({ file, symbols, note }) => [
        `Outline for ${file} (${symbols.length} symbols):`,
        ...(symbols.length
          ? symbols.map(s => `- L${s.line ?? '?'}${s.endLine && s.endLine !== s.line ? '-' + s.endLine : ''} ${s.name} (${(s.kind || 'symbol').toLowerCase()}, id: ${s.id})`)
          : ['- No declarations indexed for this file.']),
        note,
      ],
    }),

    makeTool({
      name: 'code_snippet',
      description: 'Read only the bounded source code of a specific symbol (by qualified_name id from code_find or code_outline) instead of reading the whole file.',
      parameters: {
        type: 'object',
        properties: {
          qualified_name: { type: 'string', description: 'Exact symbol id (qualified_name) returned by code_find or code_outline.' },
          start_line: { type: 'number', description: 'Optional 1-based start line for paging.' },
          max_lines: { type: 'number', description: 'Maximum lines to return (10-160, default 120).' },
        },
        required: ['qualified_name'],
      },
      concurrencySafe: true,
      async run(args, exec) {
        const qn = cleanText(args?.qualified_name, 380)
        if (!qn) return { ok: false, reason: 'qualified_name is required' }
        const ctx = await readyRoot(exec)
        if (!ctx.ok) return ctx
        const snippet = await ctx.snippet(qn, {
          startLine: Number.isInteger(args?.start_line) ? args.start_line : undefined,
          maxLines: args?.max_lines,
          signal: exec?.signal,
        })
        service.recordToolAssist(ctx.sessionId, ctx.root, 'code_snippet', snippet.name || qn, [snippet.file])
        return { ok: true, ...snippet }
      },
      render: ({ id, file, startLine, endLine, source }) => [
        `Symbol ${id} (${file}${startLine ? `:${startLine}-${endLine ?? startLine}` : ''}):`,
        '```',
        source.trimEnd(),
        '```',
      ],
    }),

    makeTool({
      name: 'code_trace',
      description: 'Trace callers (inbound), callees (outbound), or both for a function/method before editing or assessing blast radius.',
      parameters: {
        type: 'object',
        properties: {
          function_name: { type: 'string', description: 'Symbol id (qualified_name) or exact function name.' },
          direction: { type: 'string', enum: ['inbound', 'outbound', 'both'], description: 'Trace direction (default inbound).' },
          depth: { type: 'number', description: 'Hop depth (1-3, default 2).' },
        },
        required: ['function_name'],
      },
      concurrencySafe: true,
      async run(args, exec) {
        const fn = cleanText(args?.function_name, 380)
        if (!fn) return { ok: false, reason: 'function_name is required' }
        const ctx = await readyRoot(exec)
        if (!ctx.ok) return ctx
        const result = await ctx.trace(fn, { direction: args?.direction, depth: args?.depth, signal: exec?.signal })
        const files = [...(result.callers ?? []), ...(result.callees ?? []), ...(result.candidates ?? [])].map(r => r.file)
        service.recordToolAssist(ctx.sessionId, ctx.root, 'code_trace', fn, files)
        return { ok: true, fn, ...result, note: noteGaps(ctx.state) }
      },
      render: ({ fn, direction, callers, callees, candidates, callersTotal, calleesTotal, total, note }) => {
        const formatRow = r => `- [hop ${r.hop ?? 1}] ${r.file}${r.line ? ':' + r.line : ''} ${r.name} (id: ${r.id})`
        if (direction === 'both') {
          const inList = callers ?? []
          const outList = callees ?? []
          return [
            `Trace for ${fn}:`,
            `Callers (${callersTotal ?? inList.length}):`,
            ...(inList.length ? inList.map(formatRow) : ['- None found in map.']),
            `Callees (${calleesTotal ?? outList.length}):`,
            ...(outList.length ? outList.map(formatRow) : ['- None found in map.']),
            note,
          ]
        }
        const list = direction === 'outbound' ? (callees ?? candidates ?? []) : (callers ?? candidates ?? [])
        const count = direction === 'outbound' ? (calleesTotal ?? total ?? list.length) : (callersTotal ?? total ?? list.length)
        return [
          `${direction === 'outbound' ? 'Callees' : 'Callers'} of ${fn} (${count}):`,
          ...(list.length ? list.map(formatRow) : ['- None found in map.']),
          note,
        ]
      },
    }),

    makeTool({
      name: 'code_recall',
      description: 'Recall the repository mental model (areas, hub files, summary) and saved local memories (decisions, cautions, key facts).',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Optional keywords to filter relevant memories.' },
          files: { type: 'array', items: { type: 'string' }, description: 'Optional repository-relative files to match.' },
        },
      },
      concurrencySafe: true,
      async run(args, exec) {
        const ctx = await readyRoot(exec, { requireProject: false })
        if (!ctx.ok) return ctx
        const query = cleanText(args?.query, 240)
        const files = Array.isArray(args?.files) ? args.files.filter(f => typeof f === 'string').slice(0, 8) : []
        const { overview, memories } = await ctx.recall(query, files)
        service.recordToolAssist(ctx.sessionId, ctx.root, 'code_recall', query || 'overview', memories.flatMap(m => m.files))
        return { ok: true, overview, memories }
      },
      render: ({ overview, memories }) => [
        overview?.summary ? `Repository summary: ${overview.summary}` : 'Repository overview:',
        ...(overview?.areas?.length ? ['Areas:', ...overview.areas.map(a => `- ${a.path} (${a.files} files · ${a.role})`)] : []),
        ...(overview?.hubs?.length ? ['Hub files:', ...overview.hubs.map(h => `- ${h.file}${h.line ? ':' + h.line : ''} (${h.name}, ${h.refs} refs)`)] : []),
        'Saved memories:',
        ...(memories.length
          ? memories.map(m => `- [${m.kind}] ${m.text}${m.files.length ? ' (' + m.files.join(', ') + ')' : ''}`)
          : ['- No saved memories yet.']),
      ],
    }),

    makeTool({
      name: 'code_remember',
      description: 'Save a repository decision, caution, or key fact to local Code Map memory. Call this ONLY when the user explicitly asks to remember/save a rule, or confirms saving a discovery.',
      parameters: {
        type: 'object',
        properties: {
          kind: { type: 'string', enum: ['decision', 'caution', 'fact'], description: 'Category of the memory.' },
          text: { type: 'string', description: 'Concise description (max 400 chars), in the user language.' },
          files: { type: 'array', items: { type: 'string' }, description: 'Optional related repository-relative paths.' },
        },
        required: ['kind', 'text'],
      },
      concurrencySafe: false,
      async run(args, exec) {
        const text = typeof args?.text === 'string' ? args.text.trim() : ''
        if (!text) return { ok: false, reason: 'text is required' }
        const ctx = await readyRoot(exec, { requireProject: false })
        if (!ctx.ok) return ctx
        if (args?.files !== undefined && !Array.isArray(args.files)) {
          return { ok: false, reason: ERROR_REASONS['invalid-input'] }
        }
        const files = Array.isArray(args?.files) ? args.files : undefined
        const saved = await ctx.remember({ kind: args?.kind, text, files, source: 'agent' })
        service.recordToolAssist(ctx.sessionId, ctx.root, 'code_remember', text.slice(0, 60), saved.note.files)
        return { ok: true, note: saved.note, added: saved.added }
      },
      render: ({ note, added }) => [
        added ? `Saved memory [${note.kind}]: ${note.text}` : `Already remembered [${note.kind}]: ${note.text}`,
      ],
    }),
  ]
}
