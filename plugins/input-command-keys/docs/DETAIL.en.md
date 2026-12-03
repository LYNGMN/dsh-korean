# Command Keys

Trigger plan, goal, compact, permission, model, web search, and light/dark theme directly from the keyboard, and display plan mode and the current goal as chips below the composer. Runs entirely inside DSH without accounts, keys, or internet access.

Not an official DeepSeek plugin.

## How to use

1. Enable **Command Keys** on the DSH Plugins page.
2. Fully quit (⌘Q) and reopen DSH. The `Goal · Plan · Search · Model` chips appear on the bottom-right row of the composer.
3. Press the shortcuts below in a conversation. On Windows and Linux, use Ctrl instead of ⌘.

| Action | macOS | Windows & Linux |
|---|---|---|
| Toggle plan mode (`/plan`, `/plan off`) | ⌘⇧P | Ctrl+Shift+P |
| Set or pause goal (`/goal`) | ⌘⇧G | Ctrl+Shift+G |
| Compact conversation history (`/compact`) | ⌘⇧C | Ctrl+Shift+C (Alt+Shift+C on Linux) |
| Choose permission (`/permission`) | ⌘⌥P | Ctrl+Alt+P |
| Choose model (`/model`) | ⌘⇧M | Ctrl+Shift+M |
| Toggle web search (Search chip) | ⌘⇧S | Ctrl+Shift+S |
| Switch light/dark theme | ⌘⇧D | Ctrl+Shift+D |

4. Type your goal in the composer and press ⌘⇧G to set it and clear the input. Press it with an empty input while a goal is running to pause it, or when paused to resume it.

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| Plan mode | Toggle with the shortcut or **Plan** chip; turns blue when active. | `/plan`, `/plan off` |
| Goal | Set or update from composer text, pause while running, or resume when paused. Shows the active goal in the **Goal** chip. | `/goal`, `/goal edit`, `/goal pause`, `/goal resume` |
| Compact | Compacts the current conversation history. | `/compact` |
| Permission & Model | Opens the built-in DSH permission or model picker button in the composer. | `/permission`, `/model` |
| Search | Toggles the Search chip from the Search plugin. | Search chip |
| Theme | Switches to dark if the window is light, and to light if it is dark. Even when the setting is "System", it locks to the opposite of what you see. Works without an open conversation. | DSH Settings → Appearance |
| Customize shortcuts | All shortcuts appear in DSH Shortcuts (⌘/ or Settings → General → Edit shortcuts) where you can rebind or clear them. | DSH Shortcuts |

This plugin only sends a single DSH command or opens a DSH button in the current conversation; it never modifies files. The only setting it changes is DSH's Appearance (light/dark), through the theme key.

## Limitations

- **Quantity & size**: Seven shortcuts and two composer chips (Plan and Goal). On narrow inputs, the Goal chip shows only an icon (plus paused/blocked state).
- **Rate limits**: Not applicable. Calls no external services.
- **Login & permissions**: Not applicable. No account or key needed. The permission shortcut only opens DSH's picker without changing permissions directly.
- **Data freshness**: Chips reflect the current conversation's live plan mode and goal state from DSH without storing separate data.
- **Unsupported features**: Clearing a goal is not bound to a shortcut; use the DSH goal banner or `/goal clear`. In web DSH, ⌘⇧ combinations are reserved by the browser, so assign shortcuts manually. The Search shortcut explains why it cannot toggle if the Search plugin is disabled.
- **Service status**: Relies on DSH's plugin shortcut service and composer right-side slots. Re-verify if a DSH update changes those APIs or command names.
- **Cost**: Free. Any model calls triggered by commands such as `/compact` or `/plan` follow standard DSH usage.
- **Privacy & storage**: Stores and sends nothing. Customized shortcuts and the theme chosen with the theme key are saved by DSH itself.
- **Region & language**: Chip labels and shortcut names follow DSH's active display language. Shortcut letters use English command initials (S for Search, D for Dark, ⌘⌥P for Permission because Plan uses P).
- **Network**: Not required. Chips and shortcuts work offline; only commands that invoke a model require DSH connectivity.

## Disable & uninstall

- Temporarily disable: Turn off this card on the DSH Plugins page to restore DSH's built-in Plan chip.
- Uninstall: Run `./install.sh --remove` or click **Remove** on the Plugins page. No leftover data remains.
