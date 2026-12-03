import { readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

/**
 * 사용자 스킬 폴더를 DSH 파일 제공자와 같은 규칙으로 읽는다.
 * 같은 이름이면 앞 폴더가 이긴다. 감싸개(`<이름>.md`)는 그 안에 적힌 실제 SKILL.md의 입력 안내를 쓴다.
 */
const HOME = homedir()
/** DSH가 사용자 스킬을 읽는 순서(같은 이름이면 앞쪽이 이긴다). */
export const DEFAULT_ROOTS = [join(HOME, '.dsh', 'skills'), join(HOME, '.agents', 'skills')]
/** 한국어 요약·입력 안내 목록(`{ skills: { 이름: { summary, hint } } }`). */
export const DEFAULT_OVERLAY = join(HOME, '.agents', 'skill-hints.json')
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u

function read(path) {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return undefined
  }
}

function unquote(value) {
  const v = value.trim()
  if (v.length >= 2 && v[0] === v.at(-1) && (v[0] === '"' || v[0] === "'")) {
    return v[0] === '"' ? v.slice(1, -1).replace(/\\"/gu, '"').replace(/\\\\/gu, '\\') : v.slice(1, -1)
  }
  return v
}

const FRONTMATTER_BLOCK = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/u
const EMPTY_FRONTMATTER = /^---\r?\n---[ \t]*(?:\r?\n|$)/u
const TRUE_VALUES = new Set(['true', 'yes', 'on', '1'])
const FALSE_VALUES = new Set(['false', 'no', 'off', '0'])

function isFlagTrue(value) {
  return typeof value === 'string' && TRUE_VALUES.has(value.trim().toLowerCase())
}

function isFlagFalse(value) {
  return typeof value === 'string' && FALSE_VALUES.has(value.trim().toLowerCase())
}

/** SKILL.md 머리말에서 한 줄짜리·접은 칸을 읽는다(YAML 라이브러리 없이). */
export function frontmatter(text) {
  if (typeof text !== 'string') return {}
  if (EMPTY_FRONTMATTER.test(text)) return {}
  const blockMatch = FRONTMATTER_BLOCK.exec(text)
  if (!blockMatch) return {}
  const lines = blockMatch[1].split(/\r?\n/u)
  const out = {}
  for (let i = 0; i < lines.length; i++) {
    const m = /^([A-Za-z][\w-]*):\s*(.*)$/u.exec(lines[i])
    if (!m) continue
    let value = m[2].trim()
    if (value === '' || /^[|>][+-]?$/u.test(value)) {
      const block = []
      while (i + 1 < lines.length && (/^\s/u.test(lines[i + 1]) || lines[i + 1] === '')) block.push(lines[++i].trim())
      value = block.filter(Boolean).join(' ')
    } else {
      value = unquote(value)
    }
    out[m[1]] = value
  }
  return out
}

/**
 * 감싸개(.md)가 가리키는 실제 SKILL.md 후보 경로 목록.
 * pack_notes의 안내 예시(`<이름>`)가 먼저 나오므로 `1. ` 지시 줄을 1순위로 두고 `<`, `>`가 없는 경로만 뽑는다.
 */
function wrappedCandidates(text) {
  const seen = new Set()
  const out = []
  const add = (p) => {
    if (p && !seen.has(p)) {
      seen.add(p)
      out.push(p)
    }
  }
  const step1 = /^\s*1\.\s+`(\/[^`<>\n]+\/SKILL\.md)`/mu.exec(text)
  if (step1) add(step1[1])
  for (const m of text.matchAll(/`(\/[^`<>\n]+\/SKILL\.md)`/gu)) add(m[1])
  return out
}

function realPath(path) {
  try {
    return realpathSync(path)
  } catch {
    return path
  }
}

function isWithinRoots(candidateReal, allowedRealRoots) {
  return allowedRealRoots.some((root) => {
    if (candidateReal === root) return true
    const prefix = root.endsWith('/') ? root : `${root}/`
    return candidateReal.startsWith(prefix)
  })
}

function entries(root) {
  try {
    return readdirSync(root).filter((entry) => !entry.startsWith('.')).sort((a, b) => a.localeCompare(b))
  } catch {
    return []
  }
}

function isDir(path) {
  try {
    return statSync(path).isDirectory()
  } catch {
    return false
  }
}

export function loadOverlay(path = DEFAULT_OVERLAY) {
  try {
    const skills = JSON.parse(read(path) ?? '{}').skills
    return skills && typeof skills === 'object' ? skills : {}
  } catch {
    return {}
  }
}

/** DSH 본체에 내장된 기본 스킬 6종의 다국어 짧은 요약. 사용자 skill-hints.json에 같은 이름이 있으면 그쪽이 우선한다. */
export const BUILTIN_SKILLS = {
  'dsh-doc': {
    hint: '[기능·플러그인·API 질문]',
    summary: 'DeepSeek Harness 공식 문서·구현 조회',
    translations: {
      en: { summary: 'DSH built-in docs & internals', hint: '[feature, plugin, or API question]' },
      zh: { summary: '查询 DSH 内置文档与实现细节', hint: '[功能、插件或 API 问题]' },
      ja: { summary: 'DSH 公式ドキュメント・仕様参照', hint: '[機能・プラグイン・API の質問]' },
      es: { summary: 'Consultar docs internos de DSH', hint: '[función, plugin o consulta API]' },
      fr: { summary: 'Consulter la doc interne de DSH', hint: '[fonctionnalité, plugin ou API]' },
      de: { summary: 'DSH-Dokumentation & API nachschlagen', hint: '[Frage zu Funktion, Plugin oder API]' },
      ru: { summary: 'Справка по устройству и API DSH', hint: '[вопрос о функции, плагине или API]' },
      pt: { summary: 'Consultar docs internos do DSH', hint: '[recurso, plugin ou dúvida de API]' },
    },
  },
  office: {
    hint: '[문서 작업 내용이나 파일]',
    summary: 'Office 파일 생성·편집·PDF 검사',
    translations: {
      en: { summary: 'Create, edit & inspect Office/PDF', hint: '[task or Office/PDF file]' },
      zh: { summary: '创建、编辑 Office 文件并检查 PDF', hint: '[任务或 Office/PDF 文件]' },
      ja: { summary: 'Office ファイル作成・編集・PDF 検査', hint: '[作業内容またはファイル]' },
      es: { summary: 'Crear, editar Office e inspeccionar PDF', hint: '[tarea o archivo Office/PDF]' },
      fr: { summary: 'Créer, éditer Office et vérifier PDF', hint: '[tâche ou fichier Office/PDF]' },
      de: { summary: 'Office-Dateien bearbeiten & PDF prüfen', hint: '[Aufgabe oder Office/PDF-Datei]' },
      ru: { summary: 'Создание и проверка Office и PDF', hint: '[задача или файл Office/PDF]' },
      pt: { summary: 'Criar, editar Office e verificar PDF', hint: '[tarefa ou arquivo Office/PDF]' },
    },
  },
  'office-docx': {
    hint: '[Word (.docx) 파일이나 작업]',
    summary: 'Word (.docx) 생성·읽기·편집·검증',
    translations: {
      en: { summary: 'Create, read & validate Word (.docx)', hint: '[Word file or task]' },
      zh: { summary: '创建、读取、编辑与校验 Word (.docx)', hint: '[Word 文件或任务]' },
      ja: { summary: 'Word (.docx) の作成・編集・検証', hint: '[Word ファイルまたは作業]' },
      es: { summary: 'Crear, editar y validar Word (.docx)', hint: '[archivo Word o tarea]' },
      fr: { summary: 'Créer, éditer et valider Word (.docx)', hint: '[fichier Word ou tâche]' },
      de: { summary: 'Word (.docx) erstellen, bearbeiten, prüfen', hint: '[Word-Datei oder Aufgabe]' },
      ru: { summary: 'Создание и проверка Word (.docx)', hint: '[файл Word или задача]' },
      pt: { summary: 'Criar, editar e validar Word (.docx)', hint: '[arquivo Word ou tarefa]' },
    },
  },
  'office-pptx': {
    hint: '[PowerPoint (.pptx) 파일이나 작업]',
    summary: 'PowerPoint (.pptx) 생성·읽기·편집',
    translations: {
      en: { summary: 'Create, read & validate PowerPoint (.pptx)', hint: '[PowerPoint file or task]' },
      zh: { summary: '创建、读取与编辑 PowerPoint (.pptx)', hint: '[PPT 文件或任务]' },
      ja: { summary: 'PowerPoint (.pptx) 作成・編集・検証', hint: '[PPTX ファイルまたは作業]' },
      es: { summary: 'Crear, editar y validar PowerPoint (.pptx)', hint: '[archivo PowerPoint o tarea]' },
      fr: { summary: 'Créer, éditer et valider PowerPoint (.pptx)', hint: '[fichier PowerPoint ou tâche]' },
      de: { summary: 'PowerPoint (.pptx) erstellen & prüfen', hint: '[PowerPoint-Datei oder Aufgabe]' },
      ru: { summary: 'Создание и проверка PowerPoint (.pptx)', hint: '[файл PowerPoint или задача]' },
      pt: { summary: 'Criar, editar e validar PowerPoint (.pptx)', hint: '[arquivo PowerPoint ou tarefa]' },
    },
  },
  'office-xlsx': {
    hint: '[Excel (.xlsx) 파일이나 수식 작업]',
    summary: 'Excel (.xlsx) 생성·편집·수식 검증',
    translations: {
      en: { summary: 'Read, edit & validate Excel (.xlsx)', hint: '[Excel file or formula task]' },
      zh: { summary: '读取、编辑与校验 Excel (.xlsx) 公式', hint: '[Excel 文件或公式任务]' },
      ja: { summary: 'Excel (.xlsx) 作成・編集・数式検証', hint: '[Excel ファイルまたは数式作業]' },
      es: { summary: 'Leer, editar y validar Excel (.xlsx)', hint: '[archivo Excel o fórmula]' },
      fr: { summary: 'Lire, éditer et valider Excel (.xlsx)', hint: '[fichier Excel ou formule]' },
      de: { summary: 'Excel (.xlsx) & Formeln bearbeiten, prüfen', hint: '[Excel-Datei oder Aufgabe]' },
      ru: { summary: 'Работа с Excel (.xlsx) и формулами', hint: '[файл Excel или задача]' },
      pt: { summary: 'Ler, editar e validar Excel (.xlsx)', hint: '[arquivo Excel ou fórmula]' },
    },
  },
  'diagnose-windows-sandbox-acl': {
    hint: '[접근 거부된 경로나 오류]',
    summary: 'Windows 샌드박스 ACL 접근 오류 진단',
    translations: {
      en: { summary: 'Diagnose Windows sandbox ACL denials', hint: '[denied path or error]' },
      zh: { summary: '诊断并修复 Windows 沙盒 ACL 权限拒绝', hint: '[被拒绝的路径或报错]' },
      ja: { summary: 'Windows サンドボックス ACL 拒否を診断', hint: '[拒否されたパスまたはエラー]' },
      es: { summary: 'Diagnosticar bloqueos ACL en Windows', hint: '[ruta denegada o error]' },
      fr: { summary: 'Diagnostiquer les refus ACL Windows', hint: '[chemin refusé ou erreur]' },
      de: { summary: 'Windows-Sandbox-ACL-Fehler prüfen', hint: '[verweigerter Pfad oder Fehler]' },
      ru: { summary: 'Диагностика отказов ACL песочницы Windows', hint: '[отказанный путь или ошибка]' },
      pt: { summary: 'Diagnosticar bloqueios ACL no Windows', hint: '[caminho negado ou erro]' },
    },
  },
}

function normalizeOverlayLocale(locale) {
  if (typeof locale !== 'string' || locale.trim() === '') return 'ko'
  const primary = locale.trim().split(/[-_]/u)[0].toLowerCase()
  return primary || 'ko'
}

/** 오버레이 한 항목에서 현재 언어의 요약·힌트를 꺼낸다. 한국어는 최상위, 그 밖에는 translations[언어]. */
export function localizedOverlay(extra, locale = 'ko') {
  if (!extra || typeof extra !== 'object') return { summary: '', hint: '', hasOverlay: false }
  const lang = normalizeOverlayLocale(locale)
  if (lang === 'ko') {
    const summary = String(extra.summary ?? '').trim()
    const hasHint = 'hint' in extra
    const hint = typeof extra.hint === 'string' ? extra.hint.trim() : ''
    return { summary, hint, hasOverlay: summary !== '' || hasHint }
  }
  const tr = extra.translations?.[lang] ?? extra.locales?.[lang]
  if (!tr || typeof tr !== 'object') return { summary: '', hint: '', hasOverlay: false }
  const summary = String(tr.summary ?? '').trim()
  const hint = typeof tr.hint === 'string' ? tr.hint.trim() : ''
  return { summary, hint, hasOverlay: true }
}

/**
 * 사람이 `/`로 부를 수 있는 스킬(`user-invocable: false`가 아닌 것)을 찾는다.
 * 사용자 전용 스킬이라도 같은 원본 `SKILL.md`를 AI가 다른 이름으로 부를 수 있으면(dsh-sync-skills의
 * `user-invocable: false` 모델 호출용 감싸개 등) `aiAlso: true`를 붙인다.
 * @returns {{ name: string, userOnly: boolean, description: string, hint?: string, summary?: string, aiAlso?: boolean }[]}
 */
export function discover(roots = DEFAULT_ROOTS, overlay = loadOverlay(), locale = 'ko') {
  const seen = new Set()
  const found = []
  const origins = new Map() // 사용자 전용 스킬 → 원본 SKILL.md 위치
  const modelOrigins = new Set() // AI가 부를 수 있는 이름이 가리키는 원본 SKILL.md 위치
  const allowedRealRoots = [realPath(HOME), ...roots.map(realPath)]
  for (const root of roots) {
    for (const entry of entries(root)) {
      const path = join(root, entry)
      const file = isDir(path) ? join(path, 'SKILL.md') : entry.endsWith('.md') ? path : undefined
      if (file === undefined) continue
      const own = read(file)
      if (own === undefined) continue
      const meta = frontmatter(own)
      if (!meta.name || !meta.description || !SKILL_NAME.test(meta.name) || seen.has(meta.name)) continue
      // 감싸개가 가리키는 경로 중 HOME·roots 범위 안의 유효한 대상만 고른다.
      const candidates = wrappedCandidates(own).filter((c) => isWithinRoots(realPath(c), allowedRealRoots))
      let target
      let targetText
      for (const candidate of candidates) {
        const text = read(candidate)
        if (text !== undefined) {
          target = candidate
          targetText = text
          break
        }
      }
      if (target === undefined && candidates.length > 0) target = candidates[0]
      const origin = realPath(target ?? file)
      if (!isWithinRoots(origin, allowedRealRoots)) continue
      seen.add(meta.name)
      const modelDisabled = isFlagTrue(meta['disable-model-invocation'])
      if (!modelDisabled) modelOrigins.add(origin)
      if (isFlagFalse(meta['user-invocable'])) continue
      const source = targetText !== undefined ? frontmatter(targetText) : meta
      const extra = overlay[meta.name] ?? overlay[source.name]
      const loc = localizedOverlay(extra, locale)
      const skill = { name: meta.name, userOnly: modelDisabled, description: meta.description }
      const lang = normalizeOverlayLocale(locale)
      // 비한국어 오버레이가 명시된 경우 한국어 원본 SKILL.md의 argument-hint로 되돌아가지 않는다.
      const hint = lang === 'ko'
        ? String(source['argument-hint'] || loc.hint || '').trim()
        : (loc.hasOverlay ? loc.hint : String(source['argument-hint'] || '').trim())
      if (hint) skill.hint = hint
      if (loc.summary) skill.summary = loc.summary
      if (skill.userOnly) origins.set(skill, origin)
      found.push(skill)
    }
  }
  for (const [skill, origin] of origins) if (modelOrigins.has(origin)) skill.aiAlso = true
  return found
}

/** DSH 내장 기본 스킬을 discovered 목록 뒤에 보탠다(디스크에 같은 이름이 없을 때만). */
export function withBuiltinSkills(skills, overlay = {}, locale = 'ko') {
  const existing = new Set(skills.map((skill) => skill.name))
  const extra = []
  for (const [name, fallback] of Object.entries(BUILTIN_SKILLS)) {
    if (existing.has(name)) continue
    const loc = localizedOverlay(overlay?.[name] ?? fallback, locale)
    if (!loc.summary && !loc.hint) continue
    extra.push({
      name,
      userOnly: false,
      description: '',
      ...(loc.summary ? { summary: loc.summary } : {}),
      ...(loc.hint ? { hint: loc.hint } : {}),
    })
  }
  return extra.length === 0 ? skills : [...skills, ...extra]
}

/** 사용자 전용이지만 AI도 다른 이름으로 부를 수 있는 스킬 이름들. 메뉴에서 "AI 호출 가능"으로 보인다. */
export function aiAlsoFor(skills) {
  return skills.filter((skill) => skill.aiAlso).map((skill) => skill.name)
}

/**
 * 화면에 넘길 스킬 메뉴 설명 `{ 이름: '요약 · 안내' }`. 모든 지원 언어에서 짧은 요약이 있는 스킬마다 내려준다.
 * 원본 SKILL.md는 건드리지 않고 `/` 메뉴에 보이는 글자만 현재 언어 요약으로 바꾼다.
 */
export function labelsFor(skills) {
  const out = {}
  for (const skill of skills) {
    if (!skill.summary) continue
    out[skill.name] = skill.hint ? `${skill.summary} · ${skill.hint}` : skill.summary
  }
  return out
}

/** 화면에 넘길 입력 안내 `{ 이름: 안내 }`. 현재 언어에 맞는 안내만 돌려준다. */
export function hintsFor(skills) {
  const out = {}
  for (const skill of skills) if (skill.hint) out[skill.name] = skill.hint
  return out
}
