# Approval Rules

Reduces repeated tool approval prompts in DSH by keeping approved commands allowed and passing read-only checks without asking. Operates solely on local DSH approval hooks and a local rule file, requiring no account or API key.

Not an official DeepSeek plugin.

## How to use

1. Enable **Approval Rules** on the DSH Plugins page.
2. Built-in read-only checks (`git status`, `git diff`, `gh pr view`, `gh api` GET, etc.) pass automatically without prompting.
3. When a `bash` approval card appears, check the prefix shown above the button and click **Always allow** to allow this call and save its prefix rule.
4. Manage rules anytime with `/allow` (listed under **Approval Rules** in the `/` menu).
5. Optionally switch presets in the composer access-mode menu to **Vibe Coding** (`/permission vibe-coding`) or **Ask Risky** (`/permission ask-risky`).

Common commands:

- `/allow` — View saved rules and up to 10 recent asked/allowed calls
- `/allow last` — Save the last user-approved command across all folders
- `/allow last here` — Save the last user-approved command scoped to its folder
- `/allow add npm test` — Add a rule manually
- `/allow remove 1` — Remove rule #1
- `/allow off` / `/allow on` — Pause or resume rules and the read-only preset

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| Read-only preset | Passes read-only `git` (`fetch`, `status`, `log`, `diff`, `show`, `rev-parse`, `ls-files`, `blame`, `describe`, `shortlog`, read-only `branch`/`remote -v`), read-only `gh`, GET `gh api`, and HTTPS `curl` GET to `curlHosts` (default `api.github.com`). | `readOnlyPreset: true` |
| Persistent rules | Saves command prefixes via **Always allow** on `bash` cards or `/allow last` / `/allow add`. | **Always allow** button, `/allow` |
| Vibe Coding preset | Runs in-workspace edits, installs, safe build/cache cleanups (`dist`, `.next`, `build`, `coverage`, `node_modules/.cache`, etc.), relative `chmod +x`/`755`, single relative heredoc writes, and read-only MCPs; asks on outside edits, danger commands, secrets, or write MCPs. | **Vibe Coding** (`/permission vibe-coding`) |
| Ask Risky preset | Runs with full access and no model review, asking only on the always-ask list and guarded MCP calls. | **Ask Risky** (`/permission ask-risky`) |
| Skill folder access | Grants writable roots (`~/.gstack`, `~/.impeccable`, `~/.agents`, `~/.dsh/skills`, resolved `/skills/` symlinks) and passes read-only lookups in skill/plugin directories (`~/.dsh/plugins`, `~/.claude/skills`, `~/.codex/skills`). | `skillFolders`, `skillReadPreset` |
| MCP controls | Allows user-installed/profile MCP servers (`allowInstalledMcp`) and `trustedMcpServers`; guards unlisted MCPs per `guardMcpTools`. | `guardMcpTools`, `allowInstalledMcp` |
| Localized prompts | Translates Auto review denials and sandbox escalation prompts into all 9 DSH languages. | Automatic |

Writes only saved rules and pause state to `~/.dsh/dsh-approval-rules/rules.json`. Never auto-allows danger-list commands (unless `allowDangerRules: true`) and never auto-rejects calls.

## Always-ask list

Even with saved rules, the following always prompt when `allowDangerRules: false` (default):

| Category | Examples |
|---|---|
| Deletes & system | `rm`, `rmdir`, `sudo`, `chmod`, `chown`, `kill`, `find -delete`, `git clean`, `git reset --hard`, `git branch -d/-D` |
| Push | Force push, pushes to `main`/`master`, `git push` without an explicit target branch |
| Merge & deploy | `gh pr merge`, `wrangler deploy/publish/delete/rollback`, `clasp push/deploy/undeploy`, `npm publish` |
| Secrets | Access to `.env` (excluding `.env.example` etc.), `.credentials`, SSH keys (`.ssh/`, `.pem`, `.p12`), `.npmrc`, `.netrc`, `secret put/set`, `gh secret`, `gh auth` |
| External writes | `curl`/`wget` with `-d`/`-X`/`-F`/`-T`/`--data`/`--post-data`, mutating `gh api` |
| Indirect execution | `bash -c`, `sh`, `eval`, `exec`, `xargs`, `env`, leading `VAR=val`, inline `node -e` / `python3 -c` |

## Limitations

- **Quantity & size**: Each rule stores up to 8 prefix words (max 120 characters per word). Tracks up to 300 pending calls (`MAX_CALLS`) and displays up to 10 recent entries (`MAX_RECENT`) in `/allow`.
- **Rate limits**: Not applicable. Calls no external services; evaluates only local hooks and disk rules (skill folders cache 15s, installed MCP list caches 10s).
- **Login & permissions**: No account or API key required. Rules are stored owner-only (`0700` folder, `0600` file). Does not run in `headless` profiles.
- **Data freshness**: `/allow` changes take effect immediately; skill directories and profile MCP servers refresh from disk at 15s and 10s intervals.
- **Unsupported features**: Unsplittable shell syntax (`$(...)`, backticks, `>` file redirects, `&`, `<` heredocs, subshells) and always-ask commands cannot be saved or auto-allowed. Chained commands (`&&`, `;`, `|`) pass only if every segment matches. The **Always allow** button appears only on `bash` cards. Presets selected on the pre-session welcome screen may fall back to defaults until chosen inside an active session.
- **Service status**: Relies on DSH internal UI slots (`conversation.composer`, `conversation.approval.card`) and overriding the `presets` table in `cordis.patch.yml`; re-verify after DSH updates.
- **Cost**: Free. Uses no paid APIs; **Vibe Coding** and **Ask Risky** skip model auto-review, incurring zero review token costs.
- **Privacy & storage**: Sends nothing externally. Rules and pause state are saved in `~/.dsh/dsh-approval-rules/rules.json` (or `$DSH_HOME/dsh-approval-rules/rules.json`); the shield icon outline cache uses browser `localStorage` (`dsh-approval-rules:shield`).
- **Region & language**: No regional restrictions. `/allow`, approval cards, and preset labels/descriptions support all 9 DSH languages (`en`, `ko`, `zh`, `ja`, `es`, `fr`, `de`, `ru`, `pt`).
- **Network**: Not required. Rule matching, `/allow`, and preset guards work offline.

## Settings

Configured in `cordis.patch.yml`: `enabled` (`true`), `readOnlyPreset` (`true`), `curlHosts` (`['api.github.com']`), `alwaysButton` (`true`), `presetIcon` (`true`), `skillFolders` (`true`), `skillReadPreset` (`true`), `workspaceBoundary` (`true`), `extraWritableRoots` (`[]`), `guardMcpTools` (`true`), `allowInstalledMcp` (`true`), `trustedMcpServers` (`[]`), `allowDangerRules` (`false`).

## Disable & uninstall

- Temporarily disable: Turn off this card on the DSH Plugins page or run `/allow off`.
- Uninstall: Run `./install.sh --remove` or click **Remove** on the Plugins page. Delete `~/.dsh/dsh-approval-rules/rules.json` manually if no longer needed.
