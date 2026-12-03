import { DEFAULT_OVERLAY, DEFAULT_ROOT, readGuides } from './guides.js'

/**
 * GPSM 명령 — gstack·pstack·superpowers·matt 네 묶음을 역할별로 고르는 `/` 메뉴 묶음의 호스트 쪽.
 *
 * `~/.agents/skills/gpsm/*\/SKILL.md`(역할별 안내 스킬)를 읽어 화면 번들(client.js)에 내준다.
 * 화면은 이 목록으로 `/` 메뉴에 GPSM 묶음을 그리고, 고른 안내를 보낼 때 본문을 메시지에 넣는다.
 * 본문을 메시지에 직접 넣으므로 AI가 작업 폴더 밖 파일을 읽지 않아도 안내를 따른다.
 * 요청 때마다 파일을 다시 읽어, 안내를 고치면 DSH를 다시 켜지 않아도 바로 반영된다.
 */
export const name = 'gpsm'
export const inject = []
export const ROUTE_PATH = '/api/dsh-gpsm'

/**
 * @param {object} ctx DSH Host 플러그인 문맥
 * @param {{ root?: string, overlay?: string }} [config]
 */
export function apply(ctx, config = {}) {
  const root = typeof config?.root === 'string' && config.root !== '' ? config.root : DEFAULT_ROOT
  const overlay = typeof config?.overlay === 'string' && config.overlay !== '' ? config.overlay : DEFAULT_OVERLAY
  const route = async () => Response.json({ guides: readGuides(root, overlay) }, { headers: { 'cache-control': 'no-store' } })
  if (typeof ctx?.inject === 'function') {
    ctx.inject(['connection'], (scope) => {
      scope.effect(() => scope.connection.fetch.register({ path: ROUTE_PATH, methods: ['GET'], requestBody: 'buffered', fetch: route }), 'dsh-gpsm: route')
    })
  }
  return { route }
}
