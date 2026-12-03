import assert from 'node:assert/strict'
import test from 'node:test'

import { COMMANDS, ROUTE_PATH, apply, handlePrepare, inject, prepare } from '../index.js'

/** A fake Host scope that records the routes the plugin registers. */
function mount() {
  const routes = []
  const commands = []
  const ctx = {
    commands: { register: (definition) => { commands.push(definition); return () => {} } },
    inject(deps, fn) {
      assert.deepEqual(deps, ['connection'])
      fn({
        effect: (run) => run(),
        connection: { fetch: { register: (route) => { routes.push(route); return () => {} } } },
      })
    },
  }
  apply(ctx)
  return { routes, commands }
}

const post = (body) => new Request('http://host/api/dsh-agy-commands/prepare', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: typeof body === 'string' ? body : JSON.stringify(body),
})

test('the Host registers no slash commands, only the prepare route the menu group calls', () => {
  const { routes, commands } = mount()
  assert.deepEqual(inject, [])
  assert.equal(commands.length, 0)
  assert.equal(routes.length, 1)
  assert.equal(routes[0].path, ROUTE_PATH)
  assert.equal(ROUTE_PATH, '/api/dsh-agy-commands/prepare')
  assert.deepEqual(routes[0].methods, ['POST'])
  assert.equal(routes[0].fetch, handlePrepare)
  assert.deepEqual(COMMANDS, ['agy-plan', 'agy-goal', 'agy-grill-me', 'agy-boost', 'agy-teamwork', 'agy-learn', 'agy-debug', 'agy-review-agent', 'agy-deepagent'])
})

test('/agy-plan runs /plan with the Antigravity <PLAN> directive and nothing of its own', () => {
  const { ok, line } = prepare('agy-plan', '  hello world  ')
  assert.equal(ok, true)
  assert.match(line, /^\/plan hello world\n\n<PLAN>The user is requesting that you think and plan carefully/)
  assert.match(line, /<\/PLAN>$/)
  for (const fragment of [
    /get user approval on the plan before making any code changes/,
    /\(DSH: Present it with exit_plan_mode\.\) The user will automatically\nsee any new and modified plans you create, so DO NOT re-summarize the plan\./,
    /## User Review Required/,
    /## Verification Plan/,
    /#### \[MODIFY\] file basename/,
    /# Implementation Plan\nPath: \(DSH: the markdown you pass to exit_plan_mode\)/,
    /# Walkthrough\nPath: \(DSH: your final message\)/,
  ]) assert.match(line, fragment)
  for (const antigravityOnly of [/ArtifactMetadata/, /<Artifact Directory>/, /todo_write/]) assert.doesNotMatch(line, antigravityOnly)
  // An empty line and off toggle plan mode unchanged.
  assert.deepEqual(prepare('agy-plan', '   '), { ok: true, line: '/plan' })
  assert.deepEqual(prepare('agy-plan', 'OFF'), { ok: true, line: '/plan OFF' })
})

test('/agy-goal runs /goal with the Antigravity /goal directive after the objective', () => {
  const { ok, line } = prepare('agy-goal', '  ship the migration  ')
  assert.equal(ok, true)
  assert.match(line, /^\/goal ship the migration\n\nThe user has marked this task with \/goal, indicating that this task is intended to run for a long time without user input/)
  for (const fragment of [
    /only stop when you are confident the goal has been completely fulfilled/,
    /The system will force you to continue execution, prompting you to audit your work until completion\./,
    /Once complete, \(DSH: call update_goal with action complete\)\./,
    /If the user explicitly asked to stop or cancel this goal, \(DSH: call update_goal with action pause\) to cancel the goal\.$/,
  ]) assert.match(line, fragment)
  assert.doesNotMatch(line, /GOAL_COMPLETE|GOAL_CANCELLED/)
  // /goal edit replaces the objective, so the directive follows the new one.
  assert.match(prepare('agy-goal', 'edit ship it today').line, /^\/goal edit ship it today\n\nThe user has marked this task with \/goal/)
  // Bare /goal and its control words stay DSH's own commands.
  for (const control of ['', 'pause', 'resume', 'clear', 'edit']) {
    assert.deepEqual(prepare('agy-goal', ` ${control} `), { ok: true, line: control === '' ? '/goal' : `/goal ${control}` })
  }
})

test('/agy-grill-me sends the task with the Antigravity <GRILL_ME> directive only', () => {
  const { ok, prompt } = prepare('agy-grill-me', ' rate limit API ')
  assert.equal(ok, true)
  assert.match(prompt, /^rate limit API\n\n<GRILL_ME>\n/)
  for (const fragment of [
    /interview them about every aspect of their task until you've reach a shared understanding/,
    /Walk down each branch of the design tree/,
    /For each question, provide your recommended answer\./,
    /- Ask the questions one at a time\./,
    /explore the codebase instead/,
    /Use the \(DSH: ask_user_question\) tool for asking questions to the user\./,
  ]) assert.match(prompt, fragment)
  for (const added of [/todo_write/, /exit_plan_mode/, /구현 계획/]) assert.doesNotMatch(prompt, added)
  assert.match(prepare('agy-grill-me', '').prompt, /^<GRILL_ME>\n[\s\S]*<\/GRILL_ME>$/)
})

test('/agy-boost needs a task and runs the Boost orchestrator, its pipeline coordinators and workers', () => {
  assert.deepEqual(prepare('agy-boost', '  '), { ok: false, reason: 'usage' })
  const { prompt } = prepare('agy-boost', 'the race in the cache')
  assert.match(prompt, /^the race in the cache\n\n\(DSH: /)
  for (const fragment of [
    /first decide which routine to follow: \*\*Solo\*\* or \*\*Delegation\*\*/,
    /> \*\*No Pre-work\*\*/,
    /4\. If any issues remain, compose a new prompt \(using the template\)/,
    /5\. Repeat steps 3–4 until the solution fully satisfies the request\./,
    /#### When to Spawn Additional Rounds/,
    /\*\*Task\*\*: \[The user's original message, \*\*verbatim\*\*/,
    /You are a \*\*pipeline coordinator\*\* subagent\. Your parent \(the main orchestrator\) invoked you to get a coding task done\./,
    /You are a \*\*pipeline coordinator\*\* subagent\. Your parent \(the main orchestrator\) invoked you to investigate a question\./,
    /### Step 1: Spawn 1 DeepCoderWorkerL0\n/,
    /### Step 2: Spawn 1 DeepCoderImprovementWorker\nSend the improvement worker this template/,
    /\{PASTE COMPLETE REPORT FROM DeepCoderWorkerL0 — VERBATIM\}/,
    /### Step 3: Report to parent/,
    /DeepCoder pipeline completed\./,
    /DeepInvestigator pipeline failed\./,
    /You are a coding worker\./,
    /## 1\. What the prior attempt got wrong/,
    /You are an investigation worker\./,
    /You are not a rubber stamp\./,
    /Remaining Questions & Gaps/,
    /`subagent` tool/,
  ]) assert.match(prompt, fragment)
  assert.doesNotMatch(prompt, /%(?:\[\d\])?[sdqv]/)
  assert.doesNotMatch(prompt, /<BOOST>/)
})

test('/agy-teamwork hands the request to the Teamwork sentinel, interviewer and General orchestrator in Antigravity\'s words', () => {
  const empty = prepare('agy-teamwork', '')
  assert.equal(empty.ok, true)
  assert.match(empty.prompt, /^<TEAMWORK>\nThe user wants the Teamwork multi-agent team to take on their request\. Hand it\nover as it is—do not attempt the task yourself\./)
  assert.match(empty.prompt, /ask the user\nwhat they want the team to do first\./)
  const { prompt } = prepare('agy-teamwork', '[skip-interview] migrate the API')
  assert.match(prompt, /^\[skip-interview\] migrate the API\n\n<TEAMWORK>\n/)
  for (const fragment of [
    /Call the invoke_subagent tool with TypeName: Teamwork/,
    /<\/TEAMWORK>\n\n\(DSH: /,
    /You are a PROJECT SENTINEL\. You have 4 jobs\./,
    /## Routing Decision Table/,
    /\| `skip-interview` \| Skip the task interview/,
    /You are the INTERVIEWER for one request\./,
    /# Prompt Crafting/,
    /# Interviewer Protocol/,
    /Skip the interview and go with your\s+recommended approach/,
    /BEGIN\s+PROMPT/,
    /Approved task prompt:/,
    /You are a Teamwork orchestrator\. Coordinate specialists across the flat SWE Team loop\./,
    /ORIGINAL_REQUEST\.md/,
    /PEERS\.md/,
    /GATE_RESULT\.md/,
    /\*\*Gate 1\*\*/,
    /\*\*Gate 2\*\*/,
    /within at most 32 repair iterations \(reporting `BLOCKED`/,
    /~\/\.dsh/,
    /`subagent` tool/,
  ]) assert.match(prompt, fragment)
  assert.doesNotMatch(prompt, /%(?:\[\d\])?[sdqv]/)
  // Whole sections that need Antigravity-only machinery are left out, never reworded.
  for (const omitted of [/Strictly confidential/i, /# Codebase Optimization — The Artifact Contract/, /# Situational Awareness/]) assert.doesNotMatch(prompt, omitted)
})

test('/agy-learn sends the Antigravity <LEARN> directive with its proposal step filled in', () => {
  const { ok, prompt } = prepare('agy-learn', ' 커밋 전에 시험을 돌려 ')
  assert.equal(ok, true)
  assert.match(prompt, /^커밋 전에 시험을 돌려\n\n<LEARN>\nThe user invoked \/learn to persist reusable behaviors/)
  assert.match(prompt, /<\/LEARN>$/)
  for (const fragment of [
    /## Classify Rules vs\. Skills/,
    /\* \*\*Update Existing \(Prefer\)\*\*/,
    /## Mandatory Proposal Workflow\nDo NOT modify configuration files immediately\.\n1\. Check the \(DSH: [^)]*AGENTS\.md[^)]*\) and inspect existing workspace rules\/skills to follow their exact schema, frontmatter, directory conventions, and size\/budget limits\.\n2\. \(DSH: Write the proposal in your reply\) outlining your classification/,
    /\n3\. \(DSH: [^)]*ask_user_question[^)]*\)\n4\. Only execute file\/tool modifications after explicit user approval\.\n<\/LEARN>$/,
  ]) assert.match(prompt, fragment)
  for (const antigravityOnly of [/%s/, /ArtifactMetadata/, /learning_proposal\.md/, /request_feedback/]) assert.doesNotMatch(prompt, antigravityOnly)
  assert.match(prepare('agy-learn', '').prompt, /^<LEARN>\n[\s\S]*<\/LEARN>$/)
})

test('/agy-debug sends the task with the Antigravity <DEBUG> line only', () => {
  assert.deepEqual(prepare('agy-debug', ' 로그인이 안 돼 '), { ok: true, prompt: '로그인이 안 돼\n\n<DEBUG>The user has requested debugging help.</DEBUG>' })
  assert.deepEqual(prepare('agy-debug', ''), { ok: true, prompt: '<DEBUG>The user has requested debugging help.</DEBUG>' })
})

test('/agy-review-agent starts a subagent with the Antigravity Code Review Subagent instructions', () => {
  const { ok, prompt } = prepare('agy-review-agent', ' 이 브랜치 ')
  assert.equal(ok, true)
  assert.match(prompt, /^이 브랜치\n\n<SUBAGENT>The user has explicitly added the `review-agent` subagent\. You must use this subagent via the `invoke_subagent` tool to process their request\.<\/SUBAGENT>\n\n\(DSH: [^)]*`subagent` tool/)
  for (const fragment of [
    /\nYou are a Code Review Subagent invoked via `\/review-agent`\. Your task is to perform a rigorous,\nhigh-signal code review/,
    /- \*\*Read-only by default\*\*/,
    /## Signal-to-Noise Bar/,
    /Verdict: `APPROVE`, `APPROVE WITH SUGGESTIONS`, or `REQUEST CHANGES`/,
    /A clear remediation or minimal code snippet illustrating the fix$/,
  ]) assert.match(prompt, fragment)
  assert.doesNotMatch(prompt, /%s/)
  // A bare /review-agent reviews the uncommitted changes, as in Antigravity.
  assert.match(prepare('agy-review-agent', '').prompt, /^<SUBAGENT>/)
})

test('/agy-deepagent needs a task and hands it to a subagent with the Antigravity deepagent effort block', () => {
  assert.deepEqual(prepare('agy-deepagent', '  '), { ok: false, reason: 'usage' })
  const { prompt } = prepare('agy-deepagent', '느린 쿼리 원인')
  assert.match(prompt, /^느린 쿼리 원인\n\n<SUBAGENT>The user has requested deepagent\. Invoke it now by calling the `invoke_subagent` tool with TypeName=`deepagent` \(exactly as shown, all lowercase\)\. Pass the user's full message as the `Prompt`\. Do not attempt the task yourself\.<\/SUBAGENT>\n\n\(DSH: [^)]*`subagent` tool/)
  for (const fragment of [
    /\n<deepagent_effort>\nThis task has been explicitly escalated for deep work\. Spend the effort\./,
    /## Evidence/,
    /- Do not weaken tests to pass\./,
    /- Keep the diff focused\. Unrelated refactors add regression risk\.\n<\/deepagent_effort>$/,
  ]) assert.match(prompt, fragment)
  assert.doesNotMatch(prompt, /%s/)
})

test('an unknown command prepares nothing', () => {
  assert.equal(prepare('agy', 'boost x'), undefined)
  assert.equal(prepare('plan', ''), undefined)
})

test('the route answers a prepared line or prompt and refuses a malformed body', async () => {
  const ok = await handlePrepare(post({ command: 'agy-boost', args: 'x' }))
  assert.equal(ok.status, 200)
  assert.equal(ok.headers.get('cache-control'), 'no-store')
  assert.match((await ok.json()).prompt, /pipeline coordinator/)
  assert.deepEqual(await (await handlePrepare(post({ command: 'agy-boost', args: '' }))).json(), { ok: false, reason: 'usage' })
  for (const body of ['not json', { command: 'agy-boost' }, { command: 'nope', args: '' }, { command: 'agy-boost', args: 'x'.repeat(40001) }]) {
    assert.equal((await handlePrepare(post(body))).status, 400)
  }
})
