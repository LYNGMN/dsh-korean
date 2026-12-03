#!/usr/bin/env node
// 저장소의 지난 커밋 범위와 폴더 이름에서 `주제 낱말:` 후보를 뽑는다. 고르는 것은 사람이 한다.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCOPE_RE = /^[a-z]+\(([a-z0-9][a-z0-9._-]*)\)!?: /;
const TOPIC_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MODULE_DIRS = ['plugins', 'packages', 'skills', 'apps', 'src'];

export function countScopes(subjects) {
  const counts = new Map();
  for (const s of subjects) {
    const m = s.match(SCOPE_RE);
    if (m) counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
  }
  return counts;
}

export function suggestTopics({ subjects, folders }) {
  const counts = countScopes(subjects);
  for (const f of folders) if (!counts.has(f)) counts.set(f, 0);
  return [...counts.entries()]
    .filter(([name]) => TOPIC_RE.test(name))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function listFolders(root) {
  const names = [];
  for (const dir of MODULE_DIRS) {
    const path = join(root, dir);
    if (!existsSync(path)) continue;
    for (const name of readdirSync(path)) {
      if (!name.startsWith('.') && statSync(join(path, name)).isDirectory()) names.push(name.toLowerCase());
    }
  }
  return names;
}

function main() {
  const root = resolve(process.argv[2] ?? '.');
  const log = execFileSync('git', ['-C', root, 'log', '--no-merges', '--format=%s', '-n', '500'], { encoding: 'utf8' });
  const ranked = suggestTopics({ subjects: log.split('\n').filter(Boolean), folders: listFolders(root) });
  if (!ranked.length) {
    console.log('후보가 없습니다. README 절 제목에서 기능 영역 낱말을 골라 주세요.');
    return;
  }
  for (const [name, n] of ranked) console.log(`${name}\t${n ? `범위로 ${n}번` : '폴더'}`);
  console.log(`\n주제 낱말: ${ranked.slice(0, 15).map(([name]) => name).join(', ')}`);
  console.log('기능 영역(search, install, icon, i18n, a11y, release 등)을 더하고 겹치는 것을 빼서 AGENTS.md에 넣으세요.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
