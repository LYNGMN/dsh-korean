# Work Stages

Adds a **Stages** tab to DSH Desktop conversation views and a 6-dot stage chip to the chat header, showing where the session's Git workflow stands from branch creation to deployment and what needs your approval next. Also bundles the `git-message-writing` skill for writing and checking commit and PR messages.

Not an official Git or DeepSeek plugin.

## How to use

1. Enable **Work Stages** on the DSH Plugins page.
2. Open a conversation in a Git repository (or a parent folder containing multiple repositories) and select the **Stages** tab (or from the **…** view menu).
3. Check the top **Current** card for the active stage, outgoing commits/files, and next step—or click the header chip for a quick summary.
4. At approval stages (Share, Merge, Deploy), an **Approval needed** badge appears. Click **Insert in composer** to insert a suggested request at your cursor, then review and send it yourself.
5. Invoke `/git-message-writing` (or let the agent use it automatically before committing/opening PRs) to format and validate commit and PR text.

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| 6-stage tracking | Computes status across **1. Branch → 2. Commit → 3. Verify → 4. Share (Push · PR) → 5. Merge → 6. Deploy**. | **Stages** tab / header chip |
| Verification evidence | Checks actual passing test/build/lint commands run by the session (and whether files were edited afterward), falling back to completed verification todos. | Stage 3 **Verify** |
| Outgoing preview | Lists up to 20 outgoing commit subjects, changed file/line counts, and up to 30 uncommitted files excluded from push/merge. | **Outgoing** collapsible section |
| GitHub PR & checks | Reads PR state, draft/closed status, CI checks, and review decision via `gh pr view`, flagging `Login needed` or `Checks failed`. | Stages 4–5 badges & status |
| Multi-repo tracking | In parent folders with multiple repos, automatically tracks the repo where the session ran commands or lets you pin one manually. | **Repository** picker |
| Prompt helper & glossary | Inserts stage-appropriate requests into the composer (never auto-sends) and shows plain explanations beside Git terms. | **Insert in composer** / **Glossary** |
| Commit/PR skill | Registers `git-message-writing` in DSH's skill list with message rules and `check-message.mjs`. | `/git-message-writing` |

Strictly read-only on Git and GitHub: never runs `git fetch`, `git push`, `git merge`, or write commands.

## Limitations

- **Quantity & size**: Shows up to 20 outgoing commits (subjects capped at 200 chars), 30 uncommitted files, and 3 failed check names. Multi-repo discovery scans up to depth 3 and 600 directories, listing up to 40 repositories; command/verification detection inspects the latest 600 session events and 60 commands.
- **Rate limits**: Not applicable (no paid API rate limits). Polls local `/api/dsh-git-stage` every 10 seconds while visible; server caches PR lookups for 30s, base branch for 60s, and repo lists for 10s (5s timeout per CLI command).
- **Login & permissions**: Stages 1–3 work without any login. Checking PR, CI checks, and review status in Stages 4–5 requires the `gh` CLI installed and authenticated via `gh auth login`.
- **Data freshness**: Footer displays the last read time and refreshes automatically every 10s, after tool activity (250ms), and when todos or run state change (plus **Refresh now**). Because it never runs `git fetch`, remote merges by others won't appear until fetched locally.
- **Unsupported features**: Read-only—cannot create branches, commit, push, merge, or tag directly (**Insert in composer** never auto-sends). Cannot read live deployment logs (infers deploy mode from `wrangler.*`, `package.json` `scripts.deploy`, or `v*` tags). Non-GitHub PR hosts (e.g., GitLab) are not supported.
- **Service status**: Uses official DSH slots (`conversation.view`, `conversation.session.header.utilities`, `skills`) and local `git` / `gh` CLI output formats; re-verify after DSH or `gh` updates.
- **Cost**: Free. Uses no paid services or API keys.
- **Privacy & storage**: Sends no conversation or code externally (only runs `gh pr view` for the current branch). Host resolves the session folder from `sessionId` without writing disk files; only per-session pinned repo choices are saved in browser `localStorage` (`dsh-git-stage:repo:<sessionId>`).
- **Region & language**: No regional limits. UI labels, stage explanations, glossary, and suggested prompts follow DSH's active display language (9 languages); the bundled `git-message-writing` skill instructions are written in Korean.
- **Network**: Stages 1–3 and the bundled skill work offline. Stages 4–5 require internet access only when `gh` queries GitHub PR status.

## Disable & uninstall

- Temporarily disable: Turn off this card on the DSH Plugins page; repository files and Git history are unaffected.
- Uninstall: Run `./install.sh --remove` or click **Remove** on the Plugins page. Leaves no data folder behind (only optional `dsh-git-stage:repo:*` keys in browser `localStorage`).
