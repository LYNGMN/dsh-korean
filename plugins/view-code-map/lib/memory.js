import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { normalizeFile, rootKey } from './engine.js'

const MAX_NOTES = 60
const MAX_TEXT = 400
const MAX_FILES = 8
const VALID_KINDS = new Set(['decision', 'caution', 'fact'])
const CONTROL_CHARS = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u2028\u2029]/u
const SECRET_PATTERNS = [
  /\bsk-(?:ant|proj|svcacct|admin|live|test)?[-_]?[A-Za-z0-9_-]{12,}\b/,
  /\b(?:sk|pk)_(?:live|test)_[A-Za-z0-9]{12,}\b/,
  /\b(?:gh[pousr]_[A-Za-z0-9_]{16,}|github_pat_[A-Za-z0-9_]{20,})\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/,
  /\bAIza[0-9A-Za-z_-]{20,}\b/,
  /\bBearer\s+[A-Za-z0-9._~+/-]{16,}=*/i,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /(?:^|[^A-Za-z])(?:password|passwd|api[_-]?key|secret|access[_-]?token|refresh[_-]?token|client[_-]?secret)\s*[:=]\s*['"]?[A-Za-z0-9_./+=-]{8,}['"]?/i,
]

function makeError(code) {
  const err = new Error(code)
  err.code = code
  return err
}

export function hasSensitiveToken(value) {
  if (typeof value !== 'string') return false
  return SECRET_PATTERNS.some(pattern => pattern.test(value))
}

function normalizeNote(raw) {
  if (!raw || typeof raw !== 'object') return null
  const kind = VALID_KINDS.has(raw.kind) ? raw.kind : 'fact'
  if (typeof raw.text !== 'string' || CONTROL_CHARS.test(raw.text)) return null
  const text = raw.text.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT)
  if (!text || hasSensitiveToken(text)) return null
  const files = Array.isArray(raw.files) ? [...new Set(raw.files.map(normalizeFile).filter(Boolean))].slice(0, MAX_FILES) : []
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 80) : randomUUID()
  const createdAt = Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now()
  const source = raw.source === 'agent' ? 'agent' : 'user'
  return { id, kind, text, files, createdAt, source }
}

// The screen shows locations as "src/auth.js:12"; pasted back as a related file, only the path is kept.
const withoutLine = value => value.replace(/(?::L?\d+(?:-L?\d+)?|#L\d+(?:-L?\d+)?)$/i, '')

function validateInput(raw) {
  if (!raw || typeof raw !== 'object') throw makeError('invalid-input')
  if (!VALID_KINDS.has(raw.kind)) throw makeError('invalid-input')
  if (typeof raw.text !== 'string' || CONTROL_CHARS.test(raw.text)) throw makeError('invalid-input')
  const cleanText = raw.text.replace(/\s+/g, ' ').trim()
  if (!cleanText || cleanText.length > MAX_TEXT) throw makeError('invalid-input')
  if (hasSensitiveToken(cleanText)) throw makeError('sensitive-content')
  let files = []
  if (raw.files !== undefined) {
    if (!Array.isArray(raw.files)) throw makeError('invalid-input')
    const seen = new Set()
    for (const item of raw.files) {
      if (typeof item !== 'string' || CONTROL_CHARS.test(item)) throw makeError('invalid-input')
      const trimmed = item.trim()
      if (!trimmed) continue
      if (hasSensitiveToken(trimmed)) throw makeError('sensitive-content')
      const safe = normalizeFile(withoutLine(trimmed))
      if (!safe) throw makeError('invalid-input')
      if (seen.size < MAX_FILES) seen.add(safe)
    }
    files = [...seen]
  }
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 80) : randomUUID()
  const createdAt = Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now()
  const source = raw.source === 'agent' ? 'agent' : 'user'
  return { id, kind: raw.kind, text: cleanText, files, createdAt, source }
}

function termsOf(text) {
  if (typeof text !== 'string') return []
  return [...new Set(
    text
      .toLowerCase()
      .split(/[\s,.;:!?()[\]{}"'`/\\|<>]+/u)
      .map(token => token.replace(/(?:을|를|이|가|은|는|에서|으로|로|과|와|의|에|도|만)$/u, ''))
      .filter(token => token.length >= 2),
  )]
}

// Words nearly every request carries. They say nothing about which note is relevant, so a note that
// shares only these with the request is not recalled on its own.
const GENERIC_WORDS = new Set([
  '코드', '함수', '메서드', '파일', '폴더', '설정', '기능', '화면', '페이지', '데이터', '오류', '버그', '에러', '문제', '부분', '내용', '관련',
  '이거', '그거', '저거', '이것', '그것', '여기', '거기', '지금', '다시', '그리고', '그런데', '그래서', '너무', '자꾸', '계속', '그냥', '혹시', '일단', '먼저',
  '어떻게', '무슨', '이렇게', '그렇게', '하는지', '있으면', '없어', '없어요', '있어', '있어요', '안돼', '안돼요', '돼요', '나와', '나와요', '이상해', '이상해요',
  'the', 'an', 'this', 'that', 'these', 'those', 'it', 'is', 'are', 'was', 'be', 'to', 'of', 'in', 'on', 'for', 'with', 'and', 'or', 'not', 'no',
  'do', 'does', 'how', 'why', 'what', 'where', 'when', 'please', 'can', 'you', 'me', 'my',
  'file', 'files', 'code', 'function', 'functions', 'method', 'fix', 'change', 'update', 'add', 'check', 'bug', 'error', 'issue', 'test', 'tests',
  'make', 'show', 'explain', 'find',
  'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'py', 'go', 'rs', 'json', 'css', 'html', 'md', 'yml', 'yaml', 'src', 'lib',
])
// Request verbs in any ending ("수정해", "확인하고", "고쳐줘"). Words that can also be the topic
// ("삭제", "추가") count as generic only in their verb form ("삭제해").
const GENERIC_VERB = /^(?:수정|변경|개선|고도화|보완|보강|확인|분석|점검|조사|설명|구현|진행|부탁|고쳐|고치|고칠|만들|찾아|찾기|알려|보여|바꿔|바꾸|해줘|해주|해봐|주세요|줄래)|^(?:삭제|추가|정리|저장|검색|강화|향상|최적화|반영|적용|해결|마무리|완성)(?:해|하|할|한|했|합)/u
const isGeneric = term => GENERIC_WORDS.has(term.replace(/들$/u, '')) || GENERIC_VERB.test(term)

const MAX_QUERY_TERMS = 12
// A path matches a word by a whole folder or file name ("auth", "verify"), never by a fragment like "js".
const pathNames = file => file.toLowerCase().split('/').map(part => part.replace(/\.[a-z0-9]+$/, ''))

/**
 * 저장소별 로컬 기억 저장소 (~/.dsh/dsh-code-map/memories/<rootKey>.json).
 * 외부 DB나 추가 API 키 없이 결정·주의점·핵심 사실을 저장하고 회상(Recall)한다.
 */
export function createMemoryStore(dir) {
  const fileOf = root => join(dir, rootKey(root) + '.json')
  const cache = new Map()
  const queues = new Map()

  async function readNotes(root) {
    if (cache.has(root)) return cache.get(root)
    try {
      const parsed = JSON.parse(await readFile(fileOf(root), 'utf8'))
      const notes = Array.isArray(parsed?.notes) ? parsed.notes.map(normalizeNote).filter(Boolean).slice(0, MAX_NOTES) : []
      cache.set(root, notes)
      return notes
    } catch (error) {
      if (error.code === 'ENOENT') {
        cache.set(root, [])
        return []
      }
      return []
    }
  }

  async function writeNotes(root, notes) {
    const file = fileOf(root)
    await mkdir(dirname(file), { recursive: true, mode: 0o700 })
    const temp = file + '.' + randomUUID()
    await writeFile(temp, JSON.stringify({ version: 1, notes }, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
    try {
      await rename(temp, file)
    } finally {
      try { await unlink(temp) } catch (error) { if (error.code !== 'ENOENT') throw error }
    }
    cache.set(root, notes)
  }

  function enqueue(root, fn) {
    const prev = queues.get(root) ?? Promise.resolve()
    const next = prev.catch(() => {}).then(fn)
    queues.set(root, next)
    next.finally(() => { if (queues.get(root) === next) queues.delete(root) })
    return next
  }

  return {
    async list(root) {
      if (!root) return []
      return [...(await readNotes(root))]
    },
    async add(root, input) {
      if (!root) throw makeError('invalid-input')
      const note = validateInput(input)
      return enqueue(root, async () => {
        const current = await readNotes(root)
        const duplicate = current.find(item => item.kind === note.kind && item.text === note.text)
        if (duplicate) return { note: duplicate, notes: [...current], added: false }
        const next = [note, ...current].slice(0, MAX_NOTES)
        await writeNotes(root, next)
        return { note, notes: [...next], added: true }
      })
    },
    async remove(root, id) {
      if (!root || typeof id !== 'string' || !id.trim()) return { removed: false, notes: [] }
      return enqueue(root, async () => {
        const current = await readNotes(root)
        const next = current.filter(item => item.id !== id)
        if (next.length === current.length) return { removed: false, notes: [...current] }
        await writeNotes(root, next)
        return { removed: true, notes: [...next] }
      })
    },
    // auto: the query is a whole user request rather than keywords chosen for the lookup, so a request
    // made only of generic words recalls nothing. A direct lookup falls back to the words it was given.
    async recall(root, { query = '', files = [], limit = 4, auto = false } = {}) {
      if (!root) return []
      const notes = await readNotes(root)
      if (!notes.length) return []
      const rawQuery = typeof query === 'string' ? query.trim() : ''
      const allTerms = termsOf(rawQuery)
      const specific = allTerms.filter(term => !isGeneric(term))
      const queryTerms = (specific.length || auto ? specific : allTerms).slice(0, MAX_QUERY_TERMS)
      const fileSet = new Set((Array.isArray(files) ? files : []).map(normalizeFile).filter(Boolean))
      const scored = notes.map(note => {
        let score = 0
        for (const f of note.files) {
          if (fileSet.has(f)) score += 5
          else if (queryTerms.some(term => pathNames(f).includes(term))) score += 2
        }
        const hay = note.text.toLowerCase()
        for (const term of queryTerms) {
          if (hay.includes(term)) score += 2
        }
        if (note.kind === 'caution') score += 0.5
        else if (note.kind === 'decision') score += 0.3
        return { note, score }
      })
      const matched = scored.filter(item => item.score >= 1).sort((a, b) => b.score - a.score || b.note.createdAt - a.note.createdAt)
      if (matched.length) return matched.slice(0, limit).map(item => item.note)
      if (!rawQuery && !fileSet.size) return notes.slice(0, limit)
      return []
    },
  }
}

const AREA_ROLES = [
  [/^(src|lib|app|core)$/i, '핵심 동작 코드'],
  [/^(web|ui|client|frontend|pages|screens|components)$/i, '화면·UI'],
  [/^(server|api|backend|routes|gateway)$/i, '서버·API'],
  [/^(plugins|packages|modules)$/i, '플러그인·기능 묶음'],
  [/^(test|tests|__tests__|spec|specs|e2e)$/i, '테스트'],
  [/^(docs?|notes?)$/i, '문서'],
  [/^(scripts?|tools?|bin)$/i, '도구·스크립트'],
  [/^(public|assets|static|locales?)$/i, '정적 파일·다국어'],
]

function roleOf(area) {
  if (area === '.') return '저장소 맨 위 파일'
  const head = area.split('/')[0]
  for (const [pattern, label] of AREA_ROLES) {
    if (pattern.test(head)) return label
  }
  return '작업 영역'
}

/** README.md에서 제목·배지를 건너뛴 첫 문장 1~2줄(최대 220자)을 뽑는다. */
export function summarizeReadme(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return ''
  const lines = raw.split(/\r?\n/)
  const kept = []
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) {
      if (kept.length) break
      continue
    }
    if (trimmed.startsWith('#') || trimmed.startsWith('![') || trimmed.startsWith('[![') || trimmed.startsWith('---') || trimmed.startsWith('>')) {
      continue
    }
    if (/^<[^>]+>$/.test(trimmed)) continue
    kept.push(trimmed.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_`]/g, ''))
    if (kept.join(' ').length >= 160) break
  }
  const summary = kept.join(' ').trim()
  return summary.length > 220 ? summary.slice(0, 219) + '…' : summary
}

/**
 * 정적 구조(trackedFiles, arch, hubs) + README 요약 + 저장된 기억(Reflect)을 합쳐
 * API 키 없이 로컬에서 "이 프로젝트 한눈에 보기(Mental Model)"를 만든다.
 */
export function buildMentalModel({ readmeText = '', trackedFiles = [], arch = null, hubs = [], notes = [] } = {}) {
  const summary = summarizeReadme(readmeText)
  const counts = new Map()
  const samples = new Map()
  for (const file of trackedFiles) {
    if (typeof file !== 'string' || !file) continue
    const slash = file.indexOf('/')
    const area = slash === -1 ? '.' : file.slice(0, slash)
    counts.set(area, (counts.get(area) ?? 0) + 1)
    const list = samples.get(area) ?? []
    if (list.length < 2) {
      list.push(slash === -1 ? file : file.slice(slash + 1))
      samples.set(area, list)
    }
  }
  const areas = [...counts.entries()]
    .sort((a, b) => (a[0] === '.' ? 1 : b[0] === '.' ? -1 : b[1] - a[1] || a[0].localeCompare(b[0])))
    .slice(0, 6)
    .map(([path, files]) => ({
      path,
      files,
      role: arch?.roles?.[path] || roleOf(path),
      samples: samples.get(path) ?? [],
    }))

  const cleanHubs = Array.isArray(hubs) ? hubs.slice(0, 6) : []
  const highlights = (Array.isArray(notes) ? notes : [])
    .filter(note => note.kind === 'caution' || note.kind === 'decision')
    .slice(0, 4)

  return {
    summary,
    totalFiles: trackedFiles.length,
    areas,
    hubs: cleanHubs,
    highlights,
    generatedAt: Date.now(),
  }
}
