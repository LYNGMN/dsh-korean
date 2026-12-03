# Antigravity Commands

Brings nine slash commands from Google Antigravity CLI 1.5.21 into the DeepSeek Harness (DSH) Web GUI `/` menu under the `/agy-*` prefix. Uses built-in directives (`prompts.js`) and a local Host route (`POST /api/dsh-agy-commands/prepare`) with no Antigravity account or external CLI execution required.

Not an official Antigravity or DeepSeek plugin.

## How to use

1. Enable **Antigravity Commands** on the DSH Plugins page.
2. Type `/` in the DSH composer and choose a row from the **Antigravity** group, or type `/agy` + Space (which expands to `/agy-` while keeping all 9 rows open) and filter by subcommand or keyword.
3. You can also type `/agy <subcommand> <task>` or `/agy-boost <task>` and press Enter directly.
4. `/agy-plan` and `/agy-goal` run through DSH's built-in `/plan` and `/goal` commands with the Antigravity directive appended; the other seven queue a user message with the directive via `session.prompt(..., 'queue')`.

Example inputs:

- `/agy-grill-me Design OAuth login flow`
- `/agy-plan Refactor the billing module`
- `/agy-boost Fix the race condition in the worker queue`
- `/agy-review-agent`

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| Plan | Enters built-in `/plan` mode with Antigravity's research, alignment, plan approval, verification, and walkthrough guidelines (`off` or empty runs plain `/plan`). | `/agy-plan [off\|message]` |
| Goal | Enters built-in `/goal` with the overnight persistence directive (`pause`, `resume`, `clear`, or empty run plain `/goal`). | `/agy-goal [<objective>\|clear\|edit <objective>\|pause\|resume]` |
| Grill me | Interviews down each design branch one question at a time with recommended answers (`ask_user_question`). | `/agy-grill-me [task]` |
| Boost | Chooses Solo vs. Delegation, dispatching Layer 0 and improvement workers via `subagent` and repeating verification rounds. | `/agy-boost <task>` |
| Teamwork | Runs a requirements interview then orchestrates the General path (`SPEC.md`, milestones, test/review gates; supports `[skip-interview]`). | `/agy-teamwork [task]` |
| Learn | Extracts corrections and patterns from the session and proposes updates to rules (`AGENTS.md`) or skills (`~/.dsh/skills`) for approval. | `/agy-learn [what to keep]` |
| Debug | Appends Google's debugging-help marker line to your message. | `/agy-debug [problem]` |
| Review agent | Spawns a read-only review `subagent` that reports verified `P1`–`P3` findings and a verdict (experimental). | `/agy-review-agent [target]` |
| Deep agent | Delegates the task to a `subagent` instructed to verify every claim with direct evidence (experimental). | `/agy-deepagent <task>` |

The plugin itself writes no files and makes no external requests; it only transforms your command into a `/plan`/`/goal` line or queued prompt message.

## Limitations

- **Quantity & size**: Argument text (`args`) is capped at 40,000 characters (`MAX_ARGS = 40000`), returning `400 bad-request` if exceeded. `/agy-teamwork` appends roughly 54,000 characters (~14,000 tokens). DSH runs only one command per line, so multiple slash commands cannot be stacked on one line.
- **Rate limits**: No plugin-level rate limit, but `/agy-boost`, `/agy-teamwork`, `/agy-review-agent`, and `/agy-deepagent` spawn subagents and multi-turn runs subject to your LLM provider's rate and context limits.
- **Login & permissions**: Requires no Antigravity account or CLI login; uses your active DSH model session. `/agy-plan` and `/agy-goal` require built-in `/plan` and `/goal` in the session's agent preset (present in `standard`).
- **Data freshness**: Directives are bundled statically from Google Antigravity CLI 1.5.21 in `prompts.js` and are not fetched remotely at runtime.
- **Unsupported features**: Available only in the **Web GUI** `/` menu (not headless/CLI). Commands without steering text (`/schedule`, `/browser`, coordinate browser, macOS app control, `/compact`, `/swarm`) and Antigravity onboarding skills are excluded. Because DSH subagents have depth 1, the main session acts as coordinator for Boost and Teamwork. `/agy-teamwork` includes only the General path (`teamwork_orchestrator`) and does not support Document Review, Lean 4, Math/Proof, or Codebase Optimization paths. Commands other than `/agy-plan` and `/agy-goal` do not accept attachments.
- **Service status**: `/agy-review-agent` and `/agy-deepagent` are experimental in Antigravity itself. Relies on DSH's `inputTriggers` and built-in `/plan`/`/goal`; re-verify after DSH or Antigravity updates.
- **Cost**: Plugin is free; `/agy-boost`, `/agy-teamwork`, and `/agy-deepagent` spawn subagents and multiple turns that can consume substantial LLM tokens.
- **Privacy & storage**: `index.js` performs no disk or network I/O and stores no persistent data. `/agy-teamwork` references `~/.dsh/scratch/teamwork/<run_id>/.agents/teamwork/` for scratch state during runs, and assembled prompts are sent to your configured LLM provider.
- **Region & language**: No regional restrictions. Menu titles, descriptions, and errors localize to all 9 DSH languages (recognizing English, Korean, Chinese, and Japanese command keywords), while the appended Antigravity directives remain in the original English wording.
- **Network**: Menu display and `POST /api/dsh-agy-commands/prepare` run locally, while sending commands to receive AI responses requires internet access to your DSH model provider.

## Disable & uninstall

- Temporarily disable: Turn off this card on the DSH Plugins page.
- Uninstall: Run `./install.sh --remove` or click **Remove** on the Plugins page. Leaves no data folder behind.
