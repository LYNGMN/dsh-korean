// 세션 생성 시각 목록. 화면의 세션 목록에는 생성 시각이 없어서 Host의 세션 저장소 머리글(header)에서 읽는다.
// sessionPersistence.list()는 이벤트 기록 전체를 읽지 않고 머리글만 돌려준다.
// 돌려주는 것은 { 세션 id: 생성 시각(ms) } 뿐이다(제목·경로·내용은 보내지 않는다).
export async function createdTimes(persistence) {
  const snapshots = await persistence.list()
  const times = {}
  for (const snapshot of snapshots ?? []) {
    const header = snapshot?.header
    if (header === null || typeof header !== 'object') continue
    if (typeof header.id !== 'string' || header.id === '') continue
    if (!Number.isSafeInteger(header.createdAt) || header.createdAt < 0) continue
    times[header.id] = header.createdAt
  }
  return times
}

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })
}

export async function createdTimesResponse(persistence, logger) {
  try {
    return json(200, { ok: true, value: await createdTimes(persistence) })
  } catch (error) {
    logger?.warn?.(`세션 생성 시각을 읽지 못했어요: ${error instanceof Error ? error.message : 'unknown'}`)
    return json(500, { ok: false, error: { code: 'list-failed' } })
  }
}
