# Code Map

Adds a **Code Map** tab to DSH Desktop conversation views with repository overview, pre/post-request change impact, local project memories, and 6 native AI code-navigation tools. Runs locally via `codebase-memory-mcp` with no extra API keys required.

Not an official DeepSeek plugin.

## How to use

1. Download the [Codebase Memory v0.12.1](https://github.com/DeusData/codebase-memory-mcp/releases/tag/v0.12.1) binary for your OS and place it in a location DSH can access (`/opt/homebrew/bin`, `/usr/local/bin`, `~/.local/bin`, etc.) or set `executable` in plugin config to its absolute path.
2. Enable **Code Map** on the DSH Plugins page.
3. Open a conversation in a Git repository and select the **Code Map** tab (or from the **…** menu). Repositories with up to 5,000 tracked files enable automatically; larger repositories show a manual **Enable in this repository** button.
4. When you ask for code changes, Code Map attaches relevant locations and notes for the AI, and afterward shows **Places to Check Together** where **Ask to check** inserts a verification request into the composer without sending.
5. Expand **Search directly · AI references** to look up functions/files, inspect **Callers** or **Outline**, or save notes under **Project Memory & Cautions**.

## Words the AI understands

6 native tools registered for the DSH agent:

| Intent | Action | Tool |
|---|---|---|
| Locate symbols or files | Search the map by function name, file path, or keywords (1–12 results, default 8). | `code_find` |
| File symbol outline | List declarations and line ranges in one file (up to 60 symbols) without reading full source. | `code_outline` |
| Bounded symbol snippet | Read only a symbol's source block by `qualified_name` (10–160 lines, default 120). | `code_snippet` |
| Call path trace | Trace callers (`inbound`), callees (`outbound`), or `both` across 1–3 hops. | `code_trace` |
| Recall overview & notes | Retrieve project areas, hub files, and saved local memories. | `code_recall` |
| Save local note | Save a `decision`, `caution`, or `fact` only when explicitly requested or confirmed by the user. | `code_remember` |

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| Project overview | Summarizes `README.md` (up to 220 chars), key directories, top hub files (up to 6), and inline **Outline**. | **Project Overview** |
| Change impact & verify prompt | Compares working tree before/after a coding request, lists callers, and drafts a check prompt preserving your composer draft and attachments. | **Places to Check Together** / **All changes since last commit** |
| Open in sidebar | Click any file path to open it (at the line if known) in DSH's right sidebar. | Click filename |
| Project memory | Saves, recalls, and deletes per-repository `Caution`, `Decision`, and `Fact` notes locally. | **Project Memory & Cautions** / `code_remember` |
| Unread coverage | Separates unmapped code, partially parsed files (jumping to first error line), unreadable files (up to 12 each), unknown formats (top 5), and non-code counts. | **Unread Coverage** |
| Automatic AI assistance | Injects up to 3 locations and 3 memories on code prompts and appends definitions/warnings/callers to `bash`/`grep`, `read`, and `edit`/`write` results. | `agent/pre-step`, `tools/post-execute` |

Never modifies repository source files; writes only to `~/.dsh/dsh-code-map/` and inserts drafts into the composer when requested.

## Limitations

- **Quantity & size**: Auto-enables only up to 5,000 Git-tracked files (`MAX_SURVEY_FILES`); larger repos require manual opt-in. Request change snapshots track up to 256 paths and 16 MiB total; impact lists up to 8 files and 8 callers (12 changed files and 8 impacted places vs HEAD). Prompt hints attach up to 3 locations and 3 notes; tool notes cap at 5 definitions / 1,400 chars; project memory stores up to 60 notes per repo (400 chars, 8 files each); unread file lists show up to 12 files; `code_snippet` caps at 10–160 lines (6,000 chars).
- **Rate limits**: Not applicable (no paid external API limits). Indexing times out at 120s and queries at 6s; AI prompt hints time out at 950ms, search/read tool notes at 300ms, and edit impact notes at 600ms so slowdowns never block the agent.
- **Login & permissions**: Requires no account or extra API keys. Requires the `codebase-memory-mcp` binary in PATH (`/opt/homebrew/bin`, `/usr/local/bin`, `~/.local/bin`) or `executable` config, plus local file read permissions.
- **Data freshness**: Re-indexes automatically after coding turns that modify files (skips idle turns within 10 minutes). UI polls every 8s when ready/off and every 2.2s while indexing, plus manual **Refresh map**.
- **Unsupported features**: Does not work outside Git repositories. Overlapping DSH requests in one worktree or directory changes mid-turn make request impact unavailable. Unmapped files and dynamic runtime-only calls are absent from **Callers**. **Ask to check** never auto-sends. Secret/key patterns (`SECRET_PATTERNS`) are rejected from memory storage.
- **Service status**: Relies on external `codebase-memory-mcp` (v0.12.1) and DSH hooks (`agent/pre-step`, `tools/post-execute`), `conversation.view`, and `sidebarRight`; re-verify after engine or DSH updates.
- **Cost**: Free. Indexing and memories run locally without paid API keys (referenced locations and notes enter DSH's model requests).
- **Privacy & storage**: Stores index cache (`engine/`), per-repo settings (`workspaces/`), memories (`memories/`), `.gs` config (`engine/xdg-config/`), and tool-assist counts (`metrics.ndjson`, stops at 1 MiB, no code/prompts) under `~/.dsh/dsh-code-map/` (or `$DSH_HOME/dsh-code-map/`). Suggested locations and recalled notes enter the DSH model request during AI turns.
- **Region & language**: No regional limits. Tab UI follows DSH's display language (9 languages), with a Korean-to-English glossary (up to 10 terms) for Korean queries; engine text search is English-oriented and AI tool outputs are in English.
- **Network**: Indexing, search, and local memory work offline. Internet is only needed to download `codebase-memory-mcp` initially and for DSH AI chat itself.

## Settings & connection

| Key | Default | Meaning |
|---|---|---|
| `executable` | `codebase-memory-mcp` | Absolute path to `codebase-memory-mcp` (overrides PATH lookup) |

Data folder: `~/.dsh/dsh-code-map/` (or `$DSH_HOME/dsh-code-map/`); local route: `/api/dsh-code-map`.

## Disable & uninstall

- Temporarily disable: Click **Disable map for this repo** at the bottom of the tab, or turn off the card on the Plugins page; local index and notes remain intact.
- Uninstall: Run `./install.sh --remove` or click **Remove** on the Plugins page. Delete `~/.dsh/dsh-code-map/` manually if no longer needed.
