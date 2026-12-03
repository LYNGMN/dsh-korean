# Terminal Blocks

Renders shell code blocks (`bash`, `sh`, `zsh`, `shell`, `fish`, `console`, `terminal`) in DSH chat answers as dark terminal windows, opens the right-hand terminal to run them in one click, and displays live output in an inline run screen below the card.

Not an official DeepSeek plugin.

## How to use

1. Enable **Terminal Blocks** on the DSH Plugins page.
2. When a shell code block appears in chat, review the command and click the blue Play (`▶`) button in the top-right corner.
3. The right-hand terminal tab opens and executes the command while a live **Run screen** below the card tracks output and elapsed time (`Running · Ns`).
4. Click the red Stop (`■`) button to send `Ctrl+C`. Blocks with placeholders (`<name>`, `YOUR_API_KEY`, etc.) are inserted without pressing Enter (`Waiting for Enter`) so you can edit them in the terminal first.

Examples of what you can do:

- Run single or multi-line `bash` / `zsh` commands sequentially in the right terminal with one click
- Expand long blocks over 14 lines (`Show all`), toggle line wrapping, or copy clean commands
- Copy output, collapse to a 2-line summary, or jump to the terminal tab from the **Run screen**

## Capabilities

| Action | Details | Tools & Controls |
|---|---|---|
| Terminal card | Displays `bash`, `sh`, `zsh`, `shell`, `fish`, `console`, `terminal` code blocks as dark terminal cards with `$` prefixes (folds blocks over 14 lines). | `conversation.chat.markdown.fence` slot |
| One-click & chained run | Strips `#` comments and blank lines, chains multiple lines with `&&`, and stops on first failure. | Play (`▶`) button (`webTerminals`, `sidebarRight`) |
| Live run screen | Streams ANSI-colored output with clickable URLs below the card, with line count, copy output, 2-line summary collapse/expand, and `Jump to bottom`. | **Run screen** panel |
| Placeholder guard | Detects `<name>`, `YOUR_*`, `MY_*`, `REPLACE_ME`, `CHANGE_ME`, `your-*`, `=...` and inserts without running (`Waiting for Enter`). | **Put in terminal** / Stop (`■`) to clear |
| Execution control | Locks other cards while running (in `zsh`, `bash`, `fish`), marks completed blocks as **Ran**, and asks before re-running. | Stop (`■`) button / Confirm prompt |
| Compound block paste | Sends `if`/`for` and here-doc (`<<EOF`) blocks via bracketed paste in `zsh` and `fish`, or copies to clipboard in other shells. | Bracketed paste / Clipboard copy |

Commands are only sent to your local DSH terminal when you explicitly click the button.

## Limitations

- **Quantity & size**: Code blocks longer than 14 lines fold automatically (`FOLD_THRESHOLD: 14`). The inline run screen retains up to 400 lines and up to 4,096 columns (`MAX_COLS`), trimming older lines beyond that.
- **Rate limits**: Not applicable. Calls no external APIs; uses local DSH terminal services only.
- **Login & permissions**: No account or key required, though running a block executes the command locally under your DSH terminal user permissions.
- **Data freshness**: Not applicable. Streams live terminal output directly; the **Ran** state and re-run confirmation live in memory only and reset when DSH restarts.
- **Unsupported features**: Non-shell languages (Python, JSON, etc.) and `#!` script files have no Play button. Completion hooks only work in `zsh`, `bash`, and `fish` (other shells lack the Stop button and concurrent lock). Multi-line block paste for `if`/`for`/here-docs works automatically in `zsh` and `fish` only; other shells fall back to clipboard copy. Full-screen TUI editors should be viewed in the right terminal pane. If another window or mobile remote holds terminal input, the command is copied instead.
- **Service status**: Relies on DSH's `conversation.chat.markdown.fence` slot, `sidebarRight` / `webTerminals`, and a lightweight completion marker injected once into plugin-opened tabs (`zsh`, `bash`, `fish`); re-verify after DSH updates.
- **Cost**: Free. Uses no paid services or keys.
- **Privacy & storage**: Sends nothing externally and stores nothing on disk. Strips control characters other than `\n` and `\t` to prevent escape-sequence injection from AI text.
- **Region & language**: No regional limits. Card labels, status notices, and dialogs support all 9 DSH languages.
- **Network**: Not required by the plugin itself (unless a command you run accesses the network).

## Disable & uninstall

- Temporarily disable: Toggle off **Terminal Blocks** on the DSH Plugins page to revert to standard code blocks.
- Uninstall: Run `./install.sh --remove` or remove from the Plugins page. No persistent config files are left on disk.
