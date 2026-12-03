# Tool Call Repair

Fixes tool calls an AI sends with missing or misplaced arguments before they run, tells the AI how to fix ones it cannot repair automatically, and remembers recurring mistakes to prevent them later. Runs strictly on your device with no account, key, or internet required.

Not an official DeepSeek plugin.

## How to use

1. Enable **Tool Call Repair** on the DSH Plugins page. It works out of the box with default settings.
2. Fully quit (⌘Q) and reopen DSH so the two guide sentences (and learned rules) are added to the system prompt.
3. Chat normally. Recoverable mistakes (such as omitting `description` on `bash`) are fixed before execution; unfixable errors append clear repair guidance.
4. Type `/tool-repairs` in the composer to view recent records (listed as **Tool Repairs** with a wrench icon in the `/` menu).

## Rules given to the AI

| Rule | Purpose | Tools |
|---|---|---|
| Write short required fields before long text and never omit them | Appended right after `bash` guidance in the system prompt. | All tools |
| `justification` is not a description and is sent only with `sandbox_permissions` | Added in the same place. | `bash`, `run_code`, etc. |
| Mistakes made with these tools before; avoid them | Adds up to 5 lines on startup for mistakes repeated 2+ times within 14 days. | Affected tools |

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| Pre-execution repair | Fills empty `description` with `[auto] command prefix` (up to 60 chars), drops orphan `justification`, parses JSON-stringified arrays/objects, and strips unknown fields on closed schemas. Command, file content, and path values are never altered. | Automatic |
| Unfixable error hints | Appends required, sent, missing, and unexpected fields plus how to fix them, with stronger emphasis if the mistake repeats. | Automatic |
| Learn recurring mistakes | Records only tool and field names and turns repeated mistakes into startup prompt rules. | Automatic |
| View repair log | Summarizes repaired and failed calls by tool and mistake, current/next rules, and code/schema fixes vs. model habits. | `/tool-repairs` |
| Request root-cause fix | Generates a prompt for another coding session or asks the current chat agent to fix it, masking values and paths as `<value>` and `<path>`. | `/tool-repairs prompt`, `/tool-repairs fix` |
| Clear log | Clears stored history; learned rules are removed on the next restart. | `/tool-repairs reset` |

Never executes or approves tools on your behalf; only repairs arguments and writes a single stats file.

## Limitations

- **Quantity & size**: Keeps the latest 2,000 events and 100 error skeletons; injects up to 5 learned rules (`learnMaxRules`, 0–20).
- **Rate limits**: Not applicable. Calls no external services.
- **Login & permissions**: Not applicable. No account or key needed.
- **Data freshness**: Learned rules are loaded once at DSH startup; new mistakes during a session apply on the next launch. `/tool-repairs` reads current stats on demand.
- **Unsupported features**: Cannot invent missing values only the model knows (`file_path`, `old_string`) or guess broken JSON strings. Streaming argument previews in the UI show raw model output until the call settles.
- **Service status**: Hooks DSH's `llm/stream` and tool schemas; re-verify if a DSH update changes tool names, schemas, or error messages.
- **Cost**: No extra fee. Adds two short English prompt sentences (~60 tokens) plus ~10 tokens per learned rule, refreshing the KV cache once after toggling.
- **Privacy & storage**: Stores only tool names, field names, and redacted error skeletons in `~/.dsh/dsh-tool-arg-hints/stats.json` (mode `600`). Never stores or sends commands, paths, or file contents.
- **Region & language**: `/tool-repairs` output and menu copy match DSH's active display language. Rules and error hints sent to the AI are in English.
- **Network**: Not required. Everything happens locally on this device.

## Settings

Defaults live in this bundle's `cordis.patch.yml`:

| Key | Default | Meaning |
|---|---|---|
| `enabled` | `true` | Set `false` to disable the plugin completely. |
| `repairArgs` | `true` | Repair arguments before execution. |
| `promptGuide` | `true` | Inject rules and learned rules into the system prompt. |
| `errorHints` | `true` | Append repair hints to argument errors. |
| `learn` | `true` | Track tool/field names and learn repeated mistakes. |
| `learnThreshold` | `2` | Minimum occurrences before turning a mistake into a rule (1–100). |
| `learnWindowDays` | `14` | Lookback window in days (1–365). |
| `learnMaxRules` | `5` | Maximum learned rules injected into the prompt (0–20). |

## Disable & uninstall

- Temporarily disable: Turn off this card on the DSH Plugins page; rules stop injecting on next launch.
- Clear stats only: `/tool-repairs reset`.
- Uninstall: Run `./install.sh --remove` or click **Remove** on the Plugins page. Delete `~/.dsh/dsh-tool-arg-hints/` manually if no longer needed.
