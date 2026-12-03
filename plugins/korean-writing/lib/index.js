// 서버(Host) 쪽: 한국어 글쓰기 스킬을 DSH 스킬 목록에 올린다. 화면 쪽 번들은 없다.
import { loadSkill, userSkillPath } from './skill.js'

export const name = 'dsh-korean-writing'

export function apply(ctx) {
  const logger = ctx.logger?.('dsh-korean-writing')
  ctx.inject(['skills'], (scope) => {
    let skill
    try { skill = loadSkill() } catch (error) {
      logger?.warn?.(`[dsh-korean-writing] 한국어 글쓰기 스킬을 읽지 못했어요: ${error.message}`)
      return
    }
    const own = userSkillPath(skill.name)
    if (own) {
      logger?.info?.(`[dsh-korean-writing] 직접 둔 ${skill.name} 스킬(${own})을 쓰도록 플러그인 사본은 올리지 않아요.`)
      return
    }
    scope.skills.register(skill)
  })
}
