# Enter Keys

Choose whether pressing Enter sends or inserts a new line in the DSH Desktop composer, handle Korean IME composition Enter in a single keystroke, and preserve text after the caret when picking from the `/` or `@` menu. Runs purely on browser input events and `localStorage` with no account, key, or network required.

Not an official DeepSeek plugin.

## How to use

1. Enable **Enter Keys** on the DSH Plugins page.
2. Open **Settings → General → Pressing Enter** and choose **Send** (default) or **New line**.
3. While composing Korean text with an IME, press Enter once to send (or insert one new line in New line mode).
4. When typing `/command` or `@mention` ahead of existing text and selecting with Tab or Enter, the trailing text stays intact.

## Capabilities

| Action | Details | Setting / Mechanism |
|---|---|---|
| Send / New line toggle | Adds **Pressing Enter** under General settings to switch Enter behavior. | **Settings → General → Pressing Enter** |
| Queue-first while busy | Normal send while busy always queues regardless of DSH's busy-send setting; steering requires the explicit shortcut. | `Cmd+Enter` (Send) / `Shift+Cmd+Enter` (New line), `Ctrl` on Windows |
| Guard empty-box steering | Blocks `Cmd/Ctrl+Enter` when the composer is empty while busy (`stop`) so queued items aren't steered all at once. | `busyMode === 'stop'` guard |
| Single-stroke Korean IME Enter | Arms Enter during Hangul composition, replays one resolved Enter 30 ms after `compositionend`, and swallows duplicate follow-up events (100 ms). | Korean IME handler |
| Tail guard on autocomplete | Saves plain text after the caret before Tab/Enter selection, checks at 0 ms, 80 ms, and 300 ms, and restores lost text via synthetic `paste`. | `TAIL_CHECKS_MS` guard |

Stores only the `dsh-enter-keys:enterKey` preference in browser `localStorage`; never alters conversation logs or server configuration.

## Key map

| Key | Send (default) | New line |
|---|---|---|
| Enter | Send (while busy: **always queue**) | New line |
| Shift+Enter | New line | New line |
| Cmd+Enter (Ctrl+Enter on Windows) | **Steer (send now)** (blocked when empty) | Send (while busy: **always queue**, blocked when empty) |
| Shift+Cmd+Enter (Shift+Ctrl+Enter on Windows) | - | **Steer (send now)** |

When the `/` or `@` autocomplete menu is open, Enter confirms the menu item in both modes.

## Limitations

- **Quantity & size**: Stores a single preference (`send` or `newline`) with no text length cap. Tail guard restores plain text after the caret only.
- **Rate limits**: Not applicable. Makes no external requests; handles browser keyboard and composition events only.
- **Login & permissions**: Not applicable. No account, key, or server permission required.
- **Data freshness**: Not applicable. Uses no external data; setting changes sync across DSH windows immediately via `storage` events.
- **Unsupported features**: Non-Korean IMEs (Japanese, Chinese, etc.) use DSH's default behavior. Tail guard does not run when selecting with a mouse click or when non-editable chips/quotes (`contenteditable="false"`) appear after the caret. Composition arming expires after 1,000 ms if `compositionend` does not arrive.
- **Service status**: Hooks into `conversation.input.overlay` via event capture and synthetic `paste` because DSH has no native Enter-key plugin API. DSH updates to the composer DOM or keymap may require updating or disabling this plugin.
- **Cost**: Free. No paid services or keys.
- **Privacy & storage**: Sends no typed text or keystrokes externally. Only the chosen mode is saved in browser `localStorage` (`dsh-enter-keys:enterKey`).
- **Region & language**: No regional limits. Settings UI supports all 9 DSH languages; single-stroke IME handling targets Korean IME input.
- **Network**: Not required. Works offline.

## Settings & storage

- Storage key: `dsh-enter-keys:enterKey` in `localStorage` (default `send`, values `send` | `newline`)
- Location: **Settings → General → Pressing Enter**

## Disable & uninstall

- Disable: turn off **Enter Keys** on the DSH Plugins page to restore default DSH key handling immediately.
- Uninstall: run `./install.sh --remove` or remove it from the Plugins page.
