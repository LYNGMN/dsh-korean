import { boost, debug, deepagent, goalInput, grillMe, learn, planInput, reviewAgent, teamwork } from './prompts.js'

/**
 * Antigravity-style commands for DeepSeek Harness, Host half.
 *
 * The commands themselves are the `/` menu's Antigravity group in client.js:
 * only a menu source can give its rows an icon and a translated title, and a
 * Host command would list the same names a second time. This half keeps the
 * steering texts (prompts.js) and answers one route:
 *
 *   POST /api/dsh-agy-commands/prepare  { command, args }
 *     agy-plan, agy-goal              → { ok, line }    the built-in /plan or /goal line to run
 *     agy-grill-me, agy-boost, agy-teamwork,
 *     agy-learn, agy-debug, agy-review-agent, agy-deepagent → { ok, prompt } the message to queue
 *     agy-boost or agy-deepagent without a task → { ok: false, reason: 'usage' }
 *
 * /plan and /goal run as themselves, so DSH's plan mode and goal rounds keep
 * their exact shipped behavior; Antigravity's own English directive (prompts.js)
 * rides along in the plan request and the goal objective, and the other prompts
 * are Antigravity's directives too, so nothing changes with the GUI language.
 */
export const name = 'agy-commands'
export const inject = []

export const ROUTE_PATH = '/api/dsh-agy-commands/prepare'
export const COMMANDS = Object.freeze(['agy-plan', 'agy-goal', 'agy-grill-me', 'agy-boost', 'agy-teamwork', 'agy-learn', 'agy-debug', 'agy-review-agent', 'agy-deepagent'])
/** A plan can be long; this only stops a runaway body. */
const MAX_ARGS = 40000

const builtinLine = (command, input) => (input === '' ? `/${command}` : `/${command} ${input}`)

/**
 * What sending one Antigravity command does.
 * @param {string} command - one of COMMANDS.
 * @param {string} args - the text typed after the command.
 * @returns {{ ok: true, line: string } | { ok: true, prompt: string } | { ok: false, reason: 'usage' } | undefined}
 */
export function prepare(command, args) {
  const task = String(args ?? '').trim()
  switch (command) {
    case 'agy-plan':
      return { ok: true, line: builtinLine('plan', planInput(task)) }
    case 'agy-goal':
      return { ok: true, line: builtinLine('goal', goalInput(task)) }
    case 'agy-grill-me':
      return { ok: true, prompt: grillMe(task) }
    case 'agy-boost':
      return task === '' ? { ok: false, reason: 'usage' } : { ok: true, prompt: boost(task) }
    case 'agy-teamwork':
      return { ok: true, prompt: teamwork(task) }
    case 'agy-learn':
      return { ok: true, prompt: learn(task) }
    case 'agy-debug':
      return { ok: true, prompt: debug(task) }
    case 'agy-review-agent':
      return { ok: true, prompt: reviewAgent(task) }
    case 'agy-deepagent':
      return task === '' ? { ok: false, reason: 'usage' } : { ok: true, prompt: deepagent(task) }
    default:
      return undefined
  }
}

const json = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

/** The prepare route. */
export async function handlePrepare(request) {
  let body
  try {
    body = await request.json()
  } catch {
    return json({ error: 'bad-request' }, 400)
  }
  const { command, args } = body ?? {}
  if (typeof command !== 'string' || typeof args !== 'string' || args.length > MAX_ARGS) return json({ error: 'bad-request' }, 400)
  const prepared = prepare(command, args)
  return prepared === undefined ? json({ error: 'unknown-command' }, 400) : json(prepared)
}

export function apply(ctx) {
  if (typeof ctx?.inject !== 'function') return
  ctx.inject(['connection'], (scope) => {
    scope.effect(() => scope.connection.fetch.register({ path: ROUTE_PATH, methods: ['POST'], requestBody: 'buffered', fetch: handlePrepare }), 'dsh-agy-commands: prepare route')
  })
}
