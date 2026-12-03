# GPSM Commands

Helps you pick skills from the `gstack`, `pstack`, `superpowers`, and `matt` packs by development role in DeepSeek Harness (DSH). Shows the 17 role guides bundled with the plugin (`~/.agents/skills/gpsm` takes precedence if present) as the **GPSM** group in the `/` menu and, on send, expands the chosen guide into your prompt, adapted to this computer. If the four packs are missing, check and fill them in with `/gpsm-setup`.

Not an official DeepSeek plugin.

## How to use

1. Enable **GPSM Commands** on the DSH Plugins page. The first time, type `/gpsm-setup` in the composer to check whether the four packs can be called in DSH, then `/gpsm-setup install` to fill in what is missing.
2. Type `/` in the DSH composer and choose a role under **GPSM**, or filter by command name or role title (e.g., `/gpsm-re`, `/rev`).
3. Once a chip like `GPSM · Review` is inserted, type your task or context before or after it and send.
4. The AI shows matching skills, recommends 1–2 with reasons based on your context, and waits for you to choose which one to run.

Example inputs:

- `/gpsm-plan` Want to redesign our OAuth login architecture
- `/gpsm-review` Check changes before opening the billing PR
- `/gpsm-test` Write a regression test for API timeouts
- `/gpsm` Find the right role for my current task

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| `/` menu GPSM group | Adds a **GPSM** group (`order: 1.5`, between commands and skills) searchable by role title, command name, suffix, or prefix/subsequence. | `/` menu → **GPSM** |
| Role chip UI | Inserts a compact `GPSM · <role>` chip in the composer and renders sent `<gpsm-guide>` blocks cleanly as the same chip in chat history. | `inputTriggers`, `conversation.user.text.node` |
| Live guide expansion | Re-fetches `GET /api/dsh-gpsm` on send (`no-store`) and injects the full `<gpsm-guide>` body so the AI follows it without reading outside the workspace. | `GET /api/dsh-gpsm` |
| Check & install packs | `/gpsm-setup` shows, per pack, the skills that are ready, the skills that exist only under their original name (`/review`), and the missing ones; `/gpsm-setup install` downloads only the missing packs at a pinned commit and creates `~/.dsh/skills/<pack>-<name>.md` wrappers. If a guide lists missing skills, the AI offers the install through the `gpsm_setup` tool, and it installs only after you click approve in the DSH approval dialog yourself. | `/gpsm-setup`, `gpsm_setup` |
| Body adapted to this computer | On send, fills the guide's executables table with real paths, marks missing skills as not installed and skills that exist only under their original name as not yet available here under the GPSM name (with the current `/name`). The menu rows show those counts too. | `GET /api/dsh-gpsm` |
| 9-language role UI | Localizes titles, summaries, chips, guide headers, and errors for 17 built-in roles (`gpsm`, `plan`, `architect`, `code`, `test`, `debug`, `check`, `review`, `refactor`, `ui`, `perf`, `security`, `explain`, `docs`, `ship`, `parallel`, `retro`). | `ROLE_TITLE`, `ROLE_SUMMARY` |

Only reads guide files. It writes files only when you type `/gpsm-setup install` or approve `gpsm_setup` in the approval dialog, and never touches files that already exist.

## Limitations

- **Quantity & size**: Built-in localized role labels/summaries cover 17 roles (including the `gpsm` index). Any additional custom `gpsm-*` guides appear using the title and summary from their files.
- **Rate limits**: Calls no external APIs. The menu and guide body read local disk files via `GET /api/dsh-gpsm` (window-focus refreshes are throttled to at least 5 seconds). Only `/gpsm-setup install` downloads GitHub repositories with `git`, once per pack.
- **Login & permissions**: No account or API key needed. The menu needs only read access to your home folder; installing needs the `git` executable and write access to `~/.agents/sources` and `~/.dsh/skills`. `gpsm_setup`, when the AI calls it, always opens an approval dialog regardless of your permission settings.
- **Data freshness**: Re-reads `SKILL.md` and `skill-hints.json` from disk with `cache-control: no-store` on menu load, window focus (5s cooldown), and send, so edits apply immediately without restarting DSH.
- **Unsupported features**: Never runs the downloaded skill code. Steps that need gstack's `bin/` tools or browser (`browse`) require gstack's official install (`./setup`, needs bun) separately. It does not update downloaded sources to newer versions, and some `pstack` flows are Claude Code / Codex only. `codex` and `claude-code` (gstack), `using-superpowers`, and `poteto-mode` and `poteto-help` (pstack) are deliberately left out in DSH. Newly created wrappers may only appear in the `/` menu after you quit DSH with ⌘Q and reopen it. Having duplicate files in `~/.dsh/skills/gpsm*.md` shows duplicate entries in `/`. Web GUI only (not visible in headless/CLI).
- **Service status**: Relies on DSH's `inputTriggers`, `uiConversation.userText`, and `conversation.user.text.node` slots; update the guides too if the underlying skill packs change. Installing needs GitHub (`garrytan/gstack`, `obra/superpowers`, `backnotprop/pstack`, `mattpocock/skills`) to be reachable, and the pinned commits change when this plugin's version goes up.
- **Cost**: Plugin is free; expanding the full guide body into the sent message uses LLM input tokens proportional to its length.
- **Privacy & storage**: Sends nothing externally. Installing downloads sources to `~/.agents/sources/<owner>/<repo>` (or `~/.dsh/dsh-gpsm/sources` if another folder already sits there) and creates wrappers at `~/.dsh/skills/<pack>-<name>.md`. Downloading all four packs uses about 150MB. When you send a message with a chip, the expanded guide body and your text go to your active LLM provider.
- **Region & language**: No regional restrictions. Built-in 17 role titles, summaries, chips, and wrapper headers support all 9 DSH languages, while `SKILL.md` bodies and custom roles pass through in the language written on disk.
- **Network**: Menu loading and chip rendering work offline. Sending the message to get AI recommendations requires internet access to your LLM provider, and downloading sources with `/gpsm-setup install` requires access to GitHub (usually a few tens of seconds).

## Settings

Configurable in `cordis.patch.yml`: `root` (default `~/.agents/skills/gpsm`) and `overlay` (default `~/.agents/skill-hints.json`).

## Disable & uninstall

- Temporarily disable: Turn off this card on the DSH Plugins page.
- Uninstall: Run `./install.sh --remove` or click **Remove** on the Plugins page. Files created by installing remain, so delete the files in `~/.dsh/skills` that carry the `@dsh-korean/commands-gpsm` marker below the first line, and the `~/.dsh/dsh-gpsm` folder. Packs downloaded to `~/.agents/sources` may be used by other tools too, so check before deleting them.
