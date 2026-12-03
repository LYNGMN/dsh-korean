# Skill Hints

Displays grey composer input hints and Tab / Right-Arrow option completion after `/skill`, aligns skill menu descriptions with the active DSH language, replaces repeated "user-only" prefixes with an "AI-callable" badge (and Korean summary in Korean mode), supports searching skills by Korean keywords, initial consonants, or English description terms, and adds `/skill-hints` plus one-click copy on command outputs. Works only with local skill folders (`~/.dsh/skills`, `~/.agents/skills`) and a local sync script.

Not an official DeepSeek plugin.

## How to use

1. Enable **Skill Hints** on the DSH Plugins page.
2. Type `/skill-name` in the composer to view its grey `argument-hint` (in Korean DSH UI). Type the start of an option and press **Tab** or **→** to fill the remaining option and a trailing space.
3. In the `/` menu, type Korean keywords, 2+ Korean initial consonants, or 2+ ASCII alphanumeric characters to search short descriptions as well as skill names.
4. Run `/skill-hints` to inspect status, or `/skill-hints sync` to re-sync wrapper descriptions immediately.

## Capabilities

| Action | Details | Tool / Path |
|---|---|---|
| Ghost hint & option completion | Shows localized `argument-hint` after `/skill-name` across all 9 DSH languages and completes `--` options or subcommands on **Tab** / **→**. | `--dsh-composer-hint`, synthetic `paste` |
| Language sync & restart banner | Runs `~/.agents/bin/dsh-sync-skills --apply` on startup and locale change; displays a restart notice when entries change. | `sync.js`, `/api/dsh-skill-hints` |
| AI-callable badge & localized summaries | Strips localized "user-only · " prefixes across 9 languages and replaces both user-only and AI-callable skill descriptions with localized `translations` summaries and 6 built-in DSH skill summaries without editing `SKILL.md`. | `SKILL_ROW`, `skill-hints.json` |
| Description & chosung search | Searches `/` skill descriptions by Korean words/Jamo/initials, non-ASCII text (zh/ja/ru/accented), or 2+ ASCII alphanumeric characters. | `installSkillSearch` |
| Status & sync command | Reports active language, callable skill count, missing Korean summaries (up to 20 names), and sync state, or runs sync on demand. | `/skill-hints`, `/skill-hints sync` |
| Command output copy button | Adds a sticky **Copy** button to expanded slash-command output boxes (excluding file previews and markdown bars). | `installCommandCopy` |

Files on disk are modified only when `~/.agents/bin/dsh-sync-skills --apply` rewrites `~/.dsh/skills/*.md` wrapper descriptions; original `SKILL.md` files and AI-facing descriptions remain untouched.

## Limitations

- **Quantity & size**: Host caches discovered skills for `2,000 ms`; client search preprocess cache holds up to `2,000` entries. `/skill-hints` lists up to `20` missing Korean summary names at a time. Sync script execution times out after `30 s` (`30,000 ms`), and window-focus refreshes throttle to `5 s` (`5,000 ms`).
- **Rate limits**: Not applicable. Calls no external services; reads local files and `/api/dsh-skill-hints` only.
- **Login & permissions**: No account or API key required. Automatic description syncing requires `~/.agents/bin/dsh-sync-skills` to exist and be executable (`X_OK`).
- **Data freshness**: Skill hints reflect local files within 2 seconds; after `dsh-sync-skills --apply` rewrites wrapper files, DSH must be quit completely (`⌘Q`) and reopened for the `/` menu to reload new descriptions.
- **Unsupported features**: Skills without a `translations[locale]` entry in `skill-hints.json` fall back to the original `SKILL.md` description. Option completion only fills lowercase English options/subcommands inside `[…]` (never placeholders) and passes **Tab** / **→** through when menus are open, IME is composing, or the caret is not at the end. Never overwrites native DSH command hints. Skips auto-sync when `dsh-sync-skills` is absent.
- **Service status**: Relies on `~/.dsh/skills/*.md` wrapper files when syncing on disk, while live `/` menu summaries and ghost hints switch immediately via `/api/dsh-skill-hints`. DSH updates to `/` menu DOM selectors (`dsh-slash-option-skill-*`) or `--dsh-composer-hint` may affect UI enhancements.
- **Cost**: Free. Uses no paid services or keys.
- **Privacy & storage**: Sends nothing externally. Reads `~/.dsh/skills`, `~/.agents/skills`, and `~/.agents/skill-hints.json` locally; restart banner dismissal is stored only in `sessionStorage` (`dsh-skill-hints:restart-dismissed`).
- **Region & language**: No regional limits. `/skill-hints`, restart banner, copy button, "AI-callable" labels, 6 built-in DSH skills, and localized `skill-hints.json` summaries and hints support all 9 DSH languages (`ko`, `en`, `zh`, `ja`, `es`, `fr`, `de`, `ru`, `pt`).
- **Network**: Not required. Works offline.

## Settings & paths

- Host route: `GET /api/dsh-skill-hints` (returns `locale`, `hints`, `labels`, `aiAlso`, `restart`)
- Paths read: `~/.dsh/skills`, `~/.agents/skills` (earlier wins), `~/.agents/skill-hints.json`, `~/.agents/bin/dsh-sync-skills`

## Disable & uninstall

- Disable: turn off **Skill Hints** on the DSH Plugins page to remove hints, notices, copy buttons, and restore native "user-only" labels. Already-synced wrapper files remain unchanged.
- Uninstall: run `./install.sh --remove` or remove from the Plugins page.
