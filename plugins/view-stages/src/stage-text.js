// 작업 단계 스냅샷 → 화면 글자(한국어, 해요체). 쉬운 말과 전문 Git 용어를 짝지어 함께 쓴다.

export const STAGE_TEXT = {
  branch: {
    title: '작업실',
    step: '작업실 만들기(브랜치)',
    plain: '원본(main)은 그대로 두고, 이번 작업만 따로 진행할 작업실(브랜치)을 만들어요.',
    tip: '작업실(브랜치): 원본(main)을 건드리지 않고 이번 작업만 따로 진행하는 공간이에요.',
  },
  commit: {
    title: '기록',
    step: '고치고 기록(커밋)',
    plain: '고친 내용을 "여기까지 기록"으로 남기는 커밋이에요. 아직 GitHub에는 올라가지 않아요.',
    tip: '기록(커밋): 고친 내용을 이 컴퓨터에 단계별 스냅샷으로 저장해요.',
  },
  verify: {
    title: '검증',
    step: '검증',
    plain: '테스트를 돌리거나 화면을 직접 확인해요. 직접 확인하기 전에는 완료로 보지 않아요.',
    tip: '검증: 테스트를 실행하거나 화면이 의도대로 동작하는지 직접 확인해요.',
  },
  share: {
    title: '공유',
    step: '공유(푸시·PR)',
    plain: '커밋한 내용을 GitHub에 올리고(푸시), 원본에 합쳐도 될지 검토 요청(PR)을 만들어요.',
    tip: '공유(푸시·PR): 커밋을 GitHub에 올리고(푸시) 검토 요청(PR)을 만들어요.',
  },
  merge: {
    title: '합치기',
    step: '합치기(머지)',
    plain: '검토가 끝난 수정 내용을 원본에 합쳐요(머지).',
    tip: '합치기(머지): 검토와 검사가 끝난 작업 브랜치를 원본(main)에 반영해요.',
  },
  deploy: {
    title: '배포',
    step: '배포',
    plain: '실제 서비스에 내보내요. 합치기(머지)와는 따로 승인받아요.',
    tip: '배포: 완성된 코드를 실제 서비스에 내보내거나 버전 태그를 붙여요.',
  },
}

export const STAGE_GLOSSARY = [
  { term: '원본 (main)', meaning: '지금 서비스의 기준이 되는 기본 브랜치예요. 직접 고치지 않고 안전하게 둬요.' },
  { term: '작업실 (브랜치 · Branch)', meaning: '원본을 건드리지 않고 이번 작업만 따로 진행하는 독립 공간이에요.' },
  { term: '기록 (커밋 · Commit)', meaning: '고친 내용을 "여기까지 저장" 스냅샷으로 이 컴퓨터에 남기는 일이에요. 아직 GitHub에는 올라가지 않아요.' },
  { term: '올리기 (푸시 · Push)', meaning: '이 컴퓨터에 남겨 둔 커밋을 GitHub로 올려 다른 사람이나 자동 검사가 볼 수 있게 해요.' },
  { term: '검토 요청 (PR · Pull Request)', meaning: 'GitHub에 올린 작업을 "원본에 합쳐도 될까요?" 하고 확인을 요청하는 문서예요.' },
  { term: '합치기 (머지 · Merge)', meaning: '검토와 검사가 통과한 작업 브랜치의 변경 내용을 원본(main)에 반영해요.' },
  { term: '하나로 합치기 (스쿼시 머지 · Squash Merge)', meaning: '작업 중 여러 번 나눈 커밋들을 깔끔하게 한 개로 묶어 원본에 합치는 방식이에요.' },
  { term: '버전 태그 (Tag) · 배포 (Deploy)', meaning: '배포할 완성 시점에 v1.0.0 같은 버전 이름표를 달거나(태그), 실제 서비스에 내보내는(배포) 단계예요.' },
]

export const STATUS_TEXT = { done: '끝남', current: '지금', todo: '남음', unknown: '기록 없음' }

const count = (n, unit) => `${n}${unit}`

// 단계마다 지금 상태를 사실 문장 몇 개로.
export function factsOf(stage) {
  const i = stage.info
  switch (stage.key) {
    case 'branch':
      if (i.detached) return ['연결된 브랜치(작업실) 없이 특정 커밋 시점에 머물러 있어요.']
      if (i.isBase) return [`지금 원본(${i.branch})에 있어요.`]
      return [`현재 작업 브랜치: ${i.branch}`, ...(i.nameOk ? [] : ['이름이 "도구/종류/목적" 형식과 달라요.'])]
    case 'commit':
      if (i.changes > 0) return [`커밋 안 된 변경 ${count(i.changes, '개')}`, ...(i.ahead > 0 ? [`원본보다 앞선 커밋 ${count(i.ahead, '개')}`] : [])]
      return i.ahead > 0 ? [`커밋 ${count(i.ahead, '개')} · 커밋 안 된 변경 없음`] : ['아직 바뀐 파일이 없어요.']
    case 'verify':
      if (i.run) return [`${clockOf(i.run.at)} ${i.run.command} 통과`, i.run.editedAfter ? '그 뒤에 파일을 고쳤어요. 다시 돌려야 해요.' : '그 뒤로 고친 파일 없음']
      if (i.by === 'todo') return [`마친 할 일: ${i.item}`]
      if (i.by === 'run') return ['마지막 커밋 뒤에 테스트·빌드가 통과했어요.']
      return ['아직 검증 기록이 없어요.']
    case 'share': {
      const lines = []
      if (!i.upstream) lines.push('아직 GitHub에 올리지(푸시) 않았어요.')
      else lines.push(i.unpushed > 0 ? `GitHub에 올리지 않은 커밋 ${count(i.unpushed, '개')}` : 'GitHub에 모두 올렸어요.')
      if (i.pr) lines.push(`검토 요청(PR) #${i.pr.number}${i.pr.draft ? ' (초안)' : ''}${i.pr.state === 'CLOSED' ? ' · 닫힘' : ''}`)
      else if (i.prError === 'auth') lines.push('GitHub 로그인이 만료돼 검토 요청(PR)을 확인하지 못했어요.')
      else if (i.prError === 'no-gh') lines.push('gh 명령이 없어 검토 요청(PR)을 확인하지 못했어요.')
      else if (i.prError) lines.push('검토 요청(PR)을 확인하지 못했어요.')
      else if (i.upstream) lines.push('검토 요청(PR)은 아직 없어요.')
      return [...lines, ...prChecksOf(i.pr)]
    }
    case 'merge':
      if (i.by === 'pr') return [`검토 요청(PR) #${i.pr.number} · 원본(${i.base})에 합쳐졌어요.`]
      if (i.by === 'local') return [`이 작업 브랜치의 커밋이 원본(${i.base})에 합쳐져 있어요.`]
      return [`아직 원본(${i.base})에 합치지 않았어요.`, ...prChecksOf(i.pr)]
    case 'deploy': {
      const tag = i.tag ? `버전 태그 ${i.tag}에 포함되어 있어요.` : '아직 버전 태그가 없어요.'
      // 끝남은 태그로만 본다. wrangler·스크립트 배포는 기록이 Git에 남지 않는다.
      return i.kind === 'tag' ? [tag] : [DEPLOY_HOW[i.kind], tag, '배포 기록은 여기서 확인하지 못해요.']
    }
    default:
      return []
  }
}

const DEPLOY_HOW = { wrangler: '배포 방식: Wrangler(Cloudflare Worker)', script: '배포 방식: npm run deploy' }

// 흐름 문서 순서로 묶은 요청. 사람이 한 번 보내면 에이전트가 이어서 하고, 승인할 일은 다시 묻는다.
const PR_BODY = 'PR 본문에는 바뀌는 것·확인한 것·확인하지 못한 것을 적어 주세요.'
const DEPLOY_ASK = {
  wrangler: '배포 전에 이번 배포에 포함되는 것·포함하지 않는 것과 Worker 코드가 바뀌는지 알려 주세요.',
  script: '배포 전에 이번 배포에 포함되는 것·포함하지 않는 것과 npm run deploy가 하는 일을 알려 주세요.',
  tag: '배포 전에 이번 배포에 포함되는 것과 포함하지 않는 것을 알려 주세요.',
}

const REVIEW_TEXT = { approved: '검토 승인됨', changes: '고칠 점 요청됨', required: '검토 기다림' }

// 열린 PR의 검사·검토 상태 한 줄과, 실패한 검사 이름 한 줄.
function prChecksOf(pr) {
  if (!pr || pr.state !== 'OPEN') return []
  const c = pr.checks
  const parts = c ? [
    ...(c.passing ? [`검사 ${c.passing}개 통과`] : []),
    ...(c.failing ? [`${c.failing}개 실패`] : []),
    ...(c.pending ? [`${c.pending}개 진행 중`] : []),
  ] : []
  if (pr.review) parts.push(REVIEW_TEXT[pr.review])
  const lines = parts.length ? [parts.join(' · ')] : []
  if (c?.failed?.length) lines.push(`실패한 검사: ${c.failed.join(', ')}`)
  return lines
}

// 에이전트가 일하는 동안 사람이 할 일이 없는 단계: 기다리면 된다고 먼저 말한다.
const WHILE_RUNNING = {
  branch: '에이전트가 일하는 중이에요. 끝날 때까지 기다렸다가 새 작업 브랜치(작업실)가 만들어졌는지 확인해요.',
  commit: '에이전트가 고치는 중이에요. 끝날 때까지 기다렸다가 기록(커밋)을 요청해요.',
  verify: '에이전트가 일하는 중이에요. 끝날 때까지 기다렸다가 테스트·빌드를 요청해요.',
}

// 지금 단계에서 다음에 할 일. 승인이 필요한 일은 "승인"을 앞에 밝힌다.
export function nextOf(stage, { running = false } = {}) {
  if (stage.status !== 'current') return null
  const i = stage.info
  if (stage.blocked === 'gh-auth') return '먼저 GitHub 로그인을 다시 해야 해요. 터미널에서 gh auth login을 실행해요.'
  if (stage.blocked === 'checks') return '실패한 검사를 고쳐야 합칠(머지) 수 있어요. 원인을 찾아 고쳐 달라고 요청해요.'
  if (running && WHILE_RUNNING[stage.key]) return WHILE_RUNNING[stage.key]
  switch (stage.key) {
    case 'branch': return '새 작업 브랜치(작업실)를 만들어 달라고 요청해요.'
    case 'commit': return i.changes > 0 ? '바뀐 내용을 목적별로 나눠 기록(커밋)해요.' : '원하는 작업을 요청하고, 수정이 끝나면 기록(커밋)해요.'
    case 'verify': return i.run?.editedAfter ? '검증 뒤에 파일을 고쳤어요. 테스트·빌드를 다시 돌려 달라고 요청해요.' : '테스트를 돌리거나 화면을 확인해 달라고 요청해요.'
    case 'share': return i.upstream && i.unpushed === 0 ? '승인하면 검토 요청(PR)을 만들어요.' : '승인하면 GitHub에 올리고(푸시) 검토 요청(PR)을 만들어요.'
    case 'merge': return '검토가 끝났으면 승인하고 원본에 합쳐요(머지).'
    case 'deploy': return i.kind === 'wrangler' ? '배포는 합치기(머지)와 따로 승인해요. 승인하면 Wrangler로 Worker를 배포해요.'
      : i.kind === 'script' ? '배포는 합치기(머지)와 따로 승인해요. 승인하면 npm run deploy로 배포해요.'
        : '배포는 합치기(머지)와 따로 승인해요. 승인하면 버전 태그를 달아요.'
    default: return null
  }
}

export function summaryOf(snapshot) {
  if (snapshot.kind === 'loading') return '작업 단계를 읽는 중이에요.'
  if (snapshot.kind === 'no-repo') return 'Git 저장소가 아니에요.'
  if (snapshot.current === null) return `모든 단계 끝 · ${snapshot.done}/${snapshot.total}`
  const stage = snapshot.stages[snapshot.current]
  return `${STAGE_TEXT[stage.key].title} 단계 · ${snapshot.done}/${snapshot.total}${stage.approval ? ' · 승인 필요' : ''}`
}

export const KIND_TEXT = { new: '새 파일', modified: '고침', deleted: '지움', renamed: '이름 바꿈', conflict: '충돌' }

/**
 * 공유·합치기를 승인하기 전에 볼 "이번에 올라가는 것"과 "올라가지 않는 것". 끝난 단계나 올라갈 저장이 없으면 null.
 * @returns {{ title: string, summary: string, commits: string[], more: string|null, files: string|null, left: string|null, pending: string[] } | null}
 */
export function outgoingOf(stage) {
  if ((stage.key !== 'share' && stage.key !== 'merge') || stage.status === 'done') return null
  const out = stage.info.outgoing
  if (!out || out.total === 0) return null
  const hidden = out.total - out.commits.length
  return {
    title: stage.key === 'share' ? '이번에 GitHub에 올라가는 것' : `원본(${stage.info.base})에 합쳐지는 것`,
    summary: [`커밋 ${out.total}개`, ...(out.files ? [`파일 ${out.files.changed}개`, `${out.files.added}줄 더함`, `${out.files.removed}줄 뺌`] : [])].join(' · '),
    commits: out.commits.map(c => c.subject),
    more: hidden > 0 ? `외 커밋 ${hidden}개` : null,
    files: out.files ? `파일 ${out.files.changed}개 · ${out.files.added}줄 더함 · ${out.files.removed}줄 뺌` : null,
    left: out.changes > 0 ? `커밋 안 된 변경 ${out.changes}개는 올라가지 않아요.` : null,
    pending: out.pending.map(p => `${KIND_TEXT[p.kind] ?? '바뀜'} · ${p.path}`),
  }
}

/** 묶음 폴더에서 왜 이 저장소를 보여 주는지 한 줄. 사람이 고른 경우는 설명하지 않는다. */
export function whyOf(within) {
  if (!within || within.reason === 'picked') return null
  if (within.reason === 'session') return '이 세션이 명령을 돌린 저장소예요.'
  return '이 세션의 명령에서 저장소를 찾지 못해, 가장 최근에 Git 활동이 있던 저장소를 보여 줘요.'
}

/**
 * 지금 단계에서 에이전트에게 보낼 만한 요청 한 문장. 단추가 입력창에 넣기만 하고, 보내기는 사람이 누른다.
 * 끝난 단계, 로그인부터 해야 하는 경우, 아직 저장할 것이 없는 경우는 null.
 * @param {string|null} [repo] 묶음 폴더 안 저장소 이름. 주면 어느 저장소의 일인지 문장 앞에 밝힌다.
 */
export function askOf(stage, repo = null) {
  const ask = askTextOf(stage)
  return ask !== null && repo ? `${repo} 저장소에서 ${ask}` : ask
}

function askTextOf(stage) {
  if (stage.status !== 'current') return null
  if (stage.blocked === 'checks') return 'PR 검사 가운데 실패한 것의 원인을 찾아 고쳐 주세요. 고친 뒤 테스트와 빌드를 다시 돌려 주세요.'
  if (stage.blocked) return null
  const i = stage.info
  switch (stage.key) {
    case 'branch': return '이번 일을 위한 새 작업 브랜치를 만들어 주세요.'
    case 'commit': return i.changes > 0 ? '바뀐 내용을 목적별로 나눠 커밋해 주세요. 커밋 전에 무엇을 기록하는지 알려 주세요.' : null
    case 'verify': return '테스트와 빌드를 돌리고, 실패하면 원인과 고칠 방법을 알려 주세요.'
    case 'share': return `테스트와 빌드를 돌리고, 통과하면 푸시해서 검토 요청(PR)을 초안으로 만들어 주세요. ${PR_BODY}`
    // 올렸지만 검토 요청이 없거나 닫혔으면 먼저 연다.
    case 'merge': return i.pr && i.pr.state === 'OPEN' ? 'PR 검사가 모두 통과했는지 확인하고, 통과했으면 하나로 합쳐(스쿼시 머지) 주세요.' : `검토 요청(PR)을 초안으로 만들어 주세요. ${PR_BODY}`
    case 'deploy': return DEPLOY_ASK[i.kind] ?? DEPLOY_ASK.tag
    default: return null
  }
}

/** 시각(ms) → 이 기기 시간대의 "시:분". */
export function clockOf(at) {
  const time = new Date(at)
  const pad = n => String(n).padStart(2, '0')
  return `${pad(time.getHours())}:${pad(time.getMinutes())}`
}

/** 바닥 줄의 읽은 시각. 아직 못 읽었으면 그렇게 말한다. */
export function readAtOf(at) {
  return at ? `${clockOf(at)}에 읽음` : '아직 읽지 않았어요'
}
