// DSH Host 쪽 진입점. 화면 번들(lib/client.js)이 '생성 날짜'로 정렬할 때 쓸 세션 생성 시각 목록을
// 인증된 /api 정확 경로 하나(GET /api/workspace-sort/created)로 내준다. 나머지 일은 모두 화면 쪽에서 한다.
// 앱 안의 @deepseek-ai 모듈은 import하지 않는다: 프로필 플러그인은 그 모듈을 안정적으로 해석할 수 없다.
import { createdTimesResponse } from './src/host/created.js'

export const name = 'dsh-workspace-sort'

export const inject = ['connection', 'sessionPersistence']

export function apply(ctx) {
  const logger = ctx.logger('dsh-workspace-sort')
  ctx.effect(() => ctx.connection.fetch.register({
    path: '/api/workspace-sort/created',
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: () => createdTimesResponse(ctx.sessionPersistence, logger),
  }), 'dsh-workspace-sort: created route')
}
