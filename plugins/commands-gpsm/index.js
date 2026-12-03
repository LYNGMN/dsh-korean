import { BUNDLED_ROOT, DEFAULT_OVERLAY, DEFAULT_ROOT, readFirstGuides } from './guides.js'
import { fillGuide } from './fill.js'
import { registerLocalized, resolveLocale } from './host-locale.js'
import { install, installText, statusText, survey } from './setup.js'
import { COMMAND_TEXT, INSTALL_WORDS, setupText } from './setup-text.js'
import { loadPacks, places } from './skills.js'
import { askBeforeInstall, createSetupTool } from './tool.js'

/**
 * GPSM 명령 — gstack·pstack·superpowers·matt 네 묶음을 역할별로 고르는 `/` 메뉴 묶음의 호스트 쪽.
 *
 * 1. 안내 목록 경로(`/api/dsh-gpsm`): `~/.agents/skills/gpsm`(직접 고쳐 쓰는 사람)이 있으면 그것을, 없으면 플러그인에 든 안내를 읽는다.
 *    보낼 때마다 본문을 이 컴퓨터에 맞춘다(fill.js): 실행 파일 경로, 설치 안 됨 표시, 원래 이름으로만 있는 스킬의 설치 제안.
 * 2. `/gpsm-setup` 명령: 네 묶음이 DSH에서 부를 수 있는지 보여 주고, `/gpsm-setup 설치`로 빠진 것을 채운다(setup.js).
 * 3. `gpsm_setup` 도구: AI가 안내 중에 같은 점검을 하고 설치를 제안한다. 설치는 늘 사람이 승인해야 돈다(tool.js).
 */
export const name = 'gpsm'
export const inject = []
export const ROUTE_PATH = '/api/dsh-gpsm'
export const COMMAND = 'gpsm-setup'

/**
 * @param {object} ctx DSH Host 플러그인 문맥
 * @param {{ root?: string, overlay?: string, home?: string }} [config]
 */
export function apply(ctx, config = {}) {
  const roots = typeof config?.root === 'string' && config.root !== '' ? [config.root] : [DEFAULT_ROOT, BUNDLED_ROOT]
  const overlay = typeof config?.overlay === 'string' && config.overlay !== '' ? config.overlay : DEFAULT_OVERLAY
  const home = typeof config?.home === 'string' && config.home !== '' ? config.home : undefined
  const data = loadPacks()

  const guides = () => {
    const list = readFirstGuides(roots, overlay)
    const files = new Map(list.map((guide) => [guide.name, guide.file]))
    const context = { data, where: places(home), cache: new Map() }
    return list.map(({ file, ...guide }) => {
      const filled = fillGuide(guide, context, files)
      return { ...guide, body: filled.body, missing: filled.missing, pending: filled.pending }
    })
  }
  const route = async () => Response.json({ guides: guides() }, { headers: { 'cache-control': 'no-store' } })

  // 명령과 도구가 같은 설치를 나눠 쓰고, 한 번에 하나만 돈다.
  let running = null
  // 사람에게 보이는 글은 부를 때마다 DSH 언어를 따른다.
  const locale = () => resolveLocale(ctx)
  const status = () => statusText(survey(data, home), home, locale())
  const runInstall = async () => {
    const t = setupText(locale())
    if (running !== null) return { kind: 'error', text: t('busy') }
    running = install(data, { home })
    try {
      const result = await running
      return installText(result, survey(data, home), home, locale())
    } catch (error) {
      return { kind: 'error', text: t('failed', { reason: error?.message ?? error }) }
    } finally {
      running = null
    }
  }
  const run = async (rawInput) => {
    const word = String(rawInput ?? '').trim().split(/\s+/u)[0]?.toLowerCase() ?? ''
    return INSTALL_WORDS.includes(word) ? runInstall() : status()
  }
  const tool = createSetupTool({ status, install: runInstall })

  if (typeof ctx?.on === 'function' && typeof ctx?.effect === 'function') {
    ctx.effect(() => ctx.on('tools/pre-execute', askBeforeInstall, { prepend: true }), 'dsh-gpsm: install needs approval')
  }

  if (typeof ctx?.inject === 'function') {
    ctx.inject(['connection'], (scope) => {
      scope.effect(() => scope.connection.fetch.register({ path: ROUTE_PATH, methods: ['GET'], requestBody: 'buffered', fetch: route }), 'dsh-gpsm: route')
    })
    ctx.inject(['commands'], (scope) => {
      const host = {
        get: (key) => ctx.get(key),
        on: (event, listener) => (typeof scope.on === 'function' ? scope.on(event, listener) : ctx.on(event, listener)),
      }
      registerLocalized(host, (locale) => scope.commands.register({
        name: COMMAND,
        description: (COMMAND_TEXT[locale] ?? COMMAND_TEXT.en).description,
        input: { hint: (COMMAND_TEXT[locale] ?? COMMAND_TEXT.en).hint },
        recordInput: false,
        handler: (invocation) => run(invocation?.rawInput),
      }))
    }, 'dsh-gpsm: commands')
    ctx.inject(['tools'], (scope) => {
      scope.effect(() => scope.tools.register(tool), `dsh-gpsm: tool:${tool.name}`)
    }, 'dsh-gpsm: tools')
  }
  return { route, run, tool }
}
