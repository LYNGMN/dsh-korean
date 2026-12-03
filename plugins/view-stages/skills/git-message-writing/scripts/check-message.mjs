#!/usr/bin/env node
// 커밋·PR·CHANGELOG 글을 references/git-message-rules.md 원칙과 한국어 용어집으로 검사한다. 문제는 종료 코드 1, 경고는 0.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = ['feat', 'fix', 'perf', 'refactor', 'docs', 'test', 'chore'];
const TITLE_RE = new RegExp(`^(${TYPES.join('|')})(\\([a-z0-9][a-z0-9._-]*\\))?: (.+)$`);
const RELEASE_RE = /^chore\(release\): \d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/;
const MERGE_RE = /^Merge (pull request #\d+ from \S+|branch '[^']+'( of \S+)? into \S+|remote-tracking branch '[^']+' into \S+)$/;
const PR_NUMBER_RE = / \(#\d+\)$/;
const HANGUL_RE = /[가-힣]/;
const DASH_RE = /[—–]/;
const EN_BAD_VERB_RE = /^(add|fix|move|remove|update|keep|use|make|show|change|rename|drop|support|allow|handle|set|bump|improve|replace|create|delete|clean|split|merge)(s|ed|ing)\b/;
const PR_HEADINGS = {
  ko: ['## 무엇을 바꾸나', '## 확인한 것', '## 남은 것'],
  en: ['## What changes', '## Checked', '## Left to do'],
};
const TOPIC_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const TOPICS_LINE_RE = /^Topics: (.+)$/;
const SECRET_RES = [
  /\b(sk-[A-Za-z0-9_-]{16,}|gh[opsur]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|AKIA[0-9A-Z]{16}|xox[abpr]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{30,})/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\b(password|passwd|secret|api[_-]?key|access[_-]?token|token)\s*[:=]\s*["']?[^\s"'`]{6,}/i,
];
const EMAIL_RE = /[\w.+-]+@[\w-]+(\.[\w-]+)+/g;
const HOME_PATH_RE = /\/(Users|home)\/[^/\s`'"]+\//;
const REFERENCE_RE = /참고(해|했|한|하여|하고)|따라 만들|inspired by|based on|borrowed from|adapted from/i;
const LOCAL_ADDRESS_RE = /\b(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]):\d{2,5}\b/i;
const DEFAULT_MARK_RE = /기본|default|<포트>|<port>/i;
const KO_PARTICLE_RE = /[가-힣](을|를|에서|에게|으로) /u;
const CHANGELOG_HEADING_RE = /^## (다음 버전|다음 판|Unreleased|\d+\.\d+\.\d+(-[0-9A-Za-z.]+)? \(\d{4}-\d{2}-\d{2}\))$/;
const KO_TELLS = [
  [/[을를] 통해/u, '번역투 `~를 통해`'],
  [/에 있어(서)?/u, '번역투 `~에 있어`'],
  [/되어지|되어졌/u, '이중 피동 `~되어지다`'],
  [/[인한] 것입니다/u, '결론 포장 `~인 것입니다`'],
  [/라고 할 수 있습니다/u, '결론 포장 `~라고 할 수 있습니다`'],
  [/조용히|우아하게|투명하게/u, '사람 태도를 프로그램에 붙인 말'],
  [/(고|며|아서|어서),/u, '연결어미 뒤 쉼표'],
];
const EN_TELLS = [
  [/\b(additionally|crucial|delve|enhance[sd]?|foster|landscape|pivotal|showcase[sd]?|testament|underscore[sd]?|vibrant|leverage[sd]?|utilize[sd]?)\b/i, 'AI 낱말 (unslop 7, 31)'],
  [/\b(serves as|stands as|boasts)\b/i, '`serves as` 류 (unslop 8)'],
  [/\bnot just\b.*\bbut\b/i, '`not just X, but Y` (unslop 9)'],
  [/\bin order to\b|\bit is important to note\b/i, '빈말 (unslop 23)'],
  [/\bI hope this helps\b|\bGreat (catch|question)\b/i, '챗봇 말투 (unslop 20, 22)'],
];

export const GLOSSARY_FILES = [
  process.env.GIT_MESSAGE_GLOSSARY,
  fileURLToPath(new URL('../references/korean-glossary.md', import.meta.url)),
];
const KO_AFTER = '(?=$|[^가-힣]|(?:을|를|이|가|은|는|의|에|에서|에게|으로|로|과|와|도|만|마다|까지|부터|이나|이라|이며|입니다|이다|이고)(?![가-힣]))';

/** 용어집 마크다운의 표 줄 `| 쓰는 말 | 쓰지 않는 말 | 뜻 |` → [{ use, avoid: [...] }] */
export function parseGlossary(text) {
  const entries = [];
  for (const line of text.split('\n')) {
    const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    if (!line.trim().startsWith('|') || cells.length < 3 || cells[0] === '쓰는 말' || /^-+$/.test(cells[0])) continue;
    const avoid = cells[1].split(/,\s*/).map((w) => w.trim()).filter(Boolean);
    if (avoid.length) entries.push({ use: cells[0], avoid });
  }
  return entries;
}

export function loadGlossary(files = GLOSSARY_FILES) {
  const file = files.find((f) => f && existsSync(f));
  return file ? { file, entries: parseGlossary(readFileSync(file, 'utf8')) } : { file: null, entries: [] };
}

/** 코드 글꼴 밖에서 용어집의 쓰지 않는 말을 찾는다. 한 낱말 앞뒤가 다른 한글에 붙어 있으면(공개판, 판단) 보지 않는다. */
export function glossaryProblems(text, entries = []) {
  const lines = stripCode(text).split('\n');
  const problems = [];
  for (const { use, avoid } of entries) {
    for (const word of avoid) {
      const re = new RegExp(`(?<![가-힣A-Za-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${KO_AFTER}`, 'u');
      const i = lines.findIndex((l) => re.test(l));
      if (i >= 0) problems.push(`${i + 1}째 줄: 용어집에서 쓰지 않는 말 "${word}" (쓸 말: "${use}"): "${lines[i].trim().slice(0, 60)}" (4절 용어집)`);
    }
  }
  return problems;
}

export function stripCode(text) {
  return text.replace(/```[\s\S]*?```/g, (block) => block.replace(/[^\n]/g, '')).replace(/`[^`\n]+`/g, '');
}

function detectLang(text) {
  return HANGUL_RE.test(text) ? 'ko' : 'en';
}

export function checkTitle(title, { lang, kind = 'commit' } = {}) {
  const problems = [];
  const warnings = [];
  if (kind === 'commit' && MERGE_RE.test(title)) return { problems, warnings };
  if (/^Merge /.test(title)) {
    problems.push('병합 커밋은 Git·GitHub 기본 제목 그대로 둡니다. 손으로 줄이거나 바꾼 Merge 제목입니다 (6절)');
    return { problems, warnings };
  }
  // 스쿼시로 main에 남는 커밋 제목은 끝에 ` (#번호)`가 붙는다(6절). PR 제목에는 붙지 않는다.
  const bare = kind === 'pr' ? title : title.replace(PR_NUMBER_RE, '');
  if (bare.includes('~')) problems.push('제목에 물결표 `~`를 쓰지 않습니다. 범위는 본문에 씁니다 (3절)');
  if (DASH_RE.test(bare)) problems.push('제목에 줄표 `—`·`–`를 쓰지 않습니다. 덧말은 본문으로 (3절)');
  if ([...bare].length > 80) problems.push(`제목이 80자를 넘습니다 (${[...bare].length}자)`);
  if (RELEASE_RE.test(bare)) return { problems, warnings };
  const m = bare.match(TITLE_RE);
  if (!m) {
    problems.push(`제목 꼴은 \`<종류>(<범위>): <요약>\`이고 종류는 ${TYPES.join('·')} 가운데 하나입니다 (3절)`);
    return { problems, warnings };
  }
  const summary = m[3];
  if (/[.。]$/.test(summary)) problems.push('요약 끝에 마침표를 찍지 않습니다 (3절)');
  const useLang = lang ?? detectLang(summary);
  if (useLang === 'ko') {
    if (!HANGUL_RE.test(summary)) problems.push('기록 언어가 한국어인데 요약에 한국어가 없습니다 (2절)');
    else if (!/기$/.test(summary)) problems.push('한국어 요약은 `-기`로 끝냅니다: 더하기·고치기·옮기기 (4절)');
    if (KO_PARTICLE_RE.test(summary)) warnings.push('요약의 조사를 줄이면 검색이 잘 됩니다: `입력창에 검색 칩을 더하기` → `입력창 검색 칩 더하기` (4절)');
  } else {
    if (HANGUL_RE.test(summary)) problems.push('기록 언어가 영어인데 요약에 한국어가 있습니다 (2절)');
    if (/^[A-Z]/.test(summary) && !/^[A-Z]{2,}/.test(summary)) problems.push('콜론 뒤 첫 글자는 소문자입니다 (5절)');
    if (EN_BAD_VERB_RE.test(summary.toLowerCase())) problems.push('영어 요약은 명령형 현재(`add`, `fix`)로 씁니다 (5절)');
  }
  return { problems, warnings };
}

function styleWarnings(text, lang) {
  const prose = stripCode(text);
  const warnings = [];
  const tells = lang === 'ko' ? KO_TELLS : EN_TELLS;
  for (const [re, label] of tells) {
    const line = prose.split('\n').find((l) => re.test(l));
    if (line) warnings.push(`${label}: "${line.trim().slice(0, 60)}"`);
  }
  return warnings;
}

export function checkPrivate(text) {
  const problems = [];
  if (SECRET_RES.some((re) => re.test(text))) problems.push('비밀번호·API 키·토큰·개인 키로 보이는 값이 있습니다. 어떤 경우에도 넣지 않습니다 (3절 넣지 않는 것)');
  const emails = (text.match(EMAIL_RE) ?? []).filter((e) => !/noreply/i.test(e));
  if (emails.length) problems.push('이메일 주소가 있습니다. 도구 꼬리말의 noreply 주소만 됩니다 (3절 넣지 않는 것)');
  if (HOME_PATH_RE.test(text)) problems.push('사용자 이름이 든 폴더 경로(`/Users/<이름>/…`)가 있습니다. 저장소 안 상대 경로로 씁니다 (3절 넣지 않는 것)');
  return problems;
}

export function environmentWarnings(text) {
  const line = text.split('\n').find((l) => LOCAL_ADDRESS_RE.test(l) && !DEFAULT_MARK_RE.test(l));
  return line ? [`로컬 주소·포트는 사람마다 그대로 동작하지 않을 수 있습니다. "기본값"이라고 밝히고 바꾸는 곳을 쓰거나 \`<포트>\`로 씁니다: "${line.trim().slice(0, 60)}" (3절 넣지 않는 것)`] : [];
}

function referenceWarnings(text) {
  const line = stripCode(text).split('\n').find((l) => REFERENCE_RE.test(l));
  return line ? [`만든 과정·참고 자료로 보입니다. 빼고, 꼭 필요하면 사용자에게 묻습니다: "${line.trim().slice(0, 60)}" (3절 넣지 않는 것)`] : [];
}

export function readRepoTopics(dir = process.cwd()) {
  let root;
  try {
    root = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return undefined;
  }
  const file = join(root, 'AGENTS.md');
  if (!existsSync(file)) return undefined;
  const line = readFileSync(file, 'utf8').split('\n').find((l) => /^\s*-?\s*주제 낱말:/.test(l));
  if (!line) return undefined;
  return line.replace(/^\s*-?\s*주제 낱말:/, '').replace(/`/g, '').split(',').map((t) => t.trim()).filter(Boolean);
}

export function checkTopicsLine(line, { allowed, release = false } = {}) {
  const problems = [];
  const m = line?.match(TOPICS_LINE_RE);
  if (!m) return ['`Topics: <낱말>, <낱말>` 줄이 없습니다 (3절 주제 낱말)'];
  const words = m[1].split(',').map((w) => w.trim());
  if (words.length > 4) problems.push(`주제 낱말은 많아야 넷입니다 (${words.length}개)`);
  const bad = words.filter((w) => !TOPIC_RE.test(w));
  if (bad.length) problems.push(`주제 낱말은 소문자 영어 명사 원형, 두 낱말이면 하이픈입니다: ${bad.join(', ')} (3절)`);
  if (allowed?.length) {
    const unknown = words.filter((w) => TOPIC_RE.test(w) && !allowed.includes(w));
    if (unknown.length) problems.push(`저장소 \`주제 낱말:\` 목록에 없는 낱말: ${unknown.join(', ')}. 목록에 먼저 더합니다 (3절)`);
  }
  if (release && !words.includes('release')) problems.push('버전 올리기 커밋은 `Topics: release`입니다 (3절)');
  return problems;
}

export function checkChangelog(text, { glossary = [] } = {}) {
  const problems = [];
  text.split('\n').forEach((line, i) => {
    if (/^## /.test(line) && !CHANGELOG_HEADING_RE.test(line.trim())) {
      problems.push(`${i + 1}째 줄: 버전 절 제목은 \`## <버전> (<YYYY-MM-DD>)\` 또는 \`## 다음 버전\`입니다: "${line.trim()}" (7절)`);
    }
  });
  problems.push(...checkMarkdownTilde(text), ...glossaryProblems(text, glossary));
  return problems;
}

export function checkMarkdownTilde(text) {
  const problems = [];
  const original = text.split('\n');
  const prose = stripCode(text).replace(/\\~/g, '');
  prose.split('\n').forEach((line, i) => {
    if (line.includes('~')) problems.push(`${i + 1}째 줄: 마크다운 글의 물결표는 \`\\~\`로 적고, 경로는 코드 표시로 감쌉니다: "${original[i].trim().slice(0, 60)}"`);
  });
  return problems;
}

export function checkCommit(message, { lang, topics, glossary = [] } = {}) {
  const text = message.replace(/\r\n/g, '\n').replace(/\n+$/, '');
  const lines = text.split('\n');
  const title = lines[0] ?? '';
  const result = checkTitle(title, { lang, kind: 'commit' });
  if (MERGE_RE.test(title)) return result;
  if (lines.length > 1 && lines[1].trim() !== '') result.problems.push('제목과 본문 사이에 빈 줄이 하나 있어야 합니다 (3절)');
  const paragraphs = lines.slice(2).join('\n').split(/\n\s*\n/);
  const trailer = lines.length > 2 ? paragraphs[paragraphs.length - 1].split('\n') : [];
  result.problems.push(...checkTopicsLine(trailer[0], { allowed: topics, release: RELEASE_RE.test(title) }));
  const body = lines.slice(2).filter((l) => !/^[A-Za-z-]+: /.test(l)).join('\n');
  const useLang = lang ?? detectLang(title);
  if (DASH_RE.test(stripCode(body))) result.problems.push('본문에 줄표 `—`·`–`를 쓰지 않습니다 (4·5절 점검표)');
  result.problems.push(...checkPrivate(text));
  if (useLang === 'ko') result.problems.push(...glossaryProblems(lines.filter((l) => !/^[A-Za-z-]+: /.test(l)).join('\n'), glossary));
  result.warnings.push(...referenceWarnings(body), ...environmentWarnings(body), ...styleWarnings(body, useLang));
  return result;
}

export function checkPr(title, body, { lang, topics, glossary = [] } = {}) {
  const useLang = lang ?? detectLang(title);
  const result = checkTitle(title, { lang: useLang, kind: 'pr' });
  const headings = body.split('\n').filter((l) => /^## /.test(l)).map((l) => l.trim());
  const want = PR_HEADINGS[useLang];
  if (headings.join('|') !== want.join('|')) {
    result.problems.push(`PR 본문의 절은 차례대로 ${want.map((h) => `\`${h}\``).join(', ')}만 둡니다. 지금: ${headings.length ? headings.join(', ') : '없음'} (6절)`);
  }
  const lines = body.split('\n');
  const lastHeading = lines.map((l) => /^## /.test(l)).lastIndexOf(true);
  const topicsLine = lines.slice(lastHeading + 1).find((l) => TOPICS_LINE_RE.test(l));
  result.problems.push(...checkTopicsLine(topicsLine, { allowed: topics }).map((p) => p.replace('줄이 없습니다', '줄이 마지막 절 다음에 없습니다')));
  if (DASH_RE.test(stripCode(body))) result.problems.push('PR 본문에 줄표 `—`·`–`를 쓰지 않습니다 (4·5절 점검표)');
  result.problems.push(...checkMarkdownTilde(body), ...checkPrivate(`${title}\n${body}`));
  if (useLang === 'ko') result.problems.push(...glossaryProblems(`${title}\n${body}`, glossary));
  result.warnings.push(...referenceWarnings(body), ...environmentWarnings(body));
  if (/^(이 PR은|This PR)/m.test(stripCode(body))) result.warnings.push('본문이 자기를 소개합니다. 바뀐 것부터 씁니다 (점검표)');
  result.warnings.push(...styleWarnings(body, useLang));
  return result;
}

function parseArgs(argv) {
  const args = { files: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      if (key === 'markdown') {
        while (argv[i + 1] && !argv[i + 1].startsWith('--')) args.files.push(argv[++i]);
      } else args[key] = argv[++i];
    }
  }
  return args;
}

function report(label, { problems, warnings }) {
  for (const p of problems) console.log(`✗ ${label}: ${p}`);
  for (const w of warnings) console.log(`△ ${label}: ${w}`);
  return problems.length;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const lang = args.lang;
  const topics = args.topics ? args.topics.split(',').map((t) => t.trim()).filter(Boolean) : readRepoTopics();
  const { file: glossaryFile, entries: glossary } = loadGlossary(args.glossary ? [args.glossary] : GLOSSARY_FILES);
  let failed = 0;
  let ran = false;
  if (args.title) { ran = true; failed += report('제목', checkTitle(args.title, { lang, kind: args.kind ?? 'commit' })); }
  if (args.commit) { ran = true; failed += report('커밋', checkCommit(readFileSync(args.commit, 'utf8'), { lang, topics, glossary })); }
  if (args['pr-title'] || args['pr-body']) {
    ran = true;
    failed += report('PR', checkPr(args['pr-title'] ?? '', args['pr-body'] ? readFileSync(args['pr-body'], 'utf8') : '', { lang, topics, glossary }));
  }
  if (args.changelog) { ran = true; failed += report(args.changelog, { problems: checkChangelog(readFileSync(args.changelog, 'utf8'), { glossary }), warnings: [] }); }
  for (const f of args.files) {
    ran = true;
    const text = readFileSync(f, 'utf8');
    const words = glossaryFile && basename(f) === basename(glossaryFile) ? [] : glossary;
    failed += report(f, { problems: [...checkMarkdownTilde(text), ...glossaryProblems(text, words)], warnings: environmentWarnings(text) });
  }
  if (!ran) {
    console.log('쓰는 법: --title "<제목>" | --commit <파일> | --pr-title "<제목>" --pr-body <파일> | --changelog <파일> | --markdown <파일...> [--lang ko|en] [--topics a,b] [--glossary <용어집>]');
    process.exit(2);
  }
  console.log(failed ? `문제 ${failed}개` : '통과');
  process.exit(failed ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
