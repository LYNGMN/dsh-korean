# Subagent Tree

Displays subagents nested under their parent session in the DSH Desktop sidebar. Reads only local DSH session list state on this device, requiring no account, key, or internet access.

Not an official DeepSeek plugin.

## How to use

1. Enable **Subagent Tree** on the DSH Plugins page.
2. Run or open a parent session that has subagents.
3. Check the subagent count badge at the end of the parent row and the nested child rows beneath it.
4. Click a child row—or hover the parent row and click an entry in the card—to open that subagent session.
5. Hover the parent row and click the chevron button to collapse or expand its child rows.

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| Trailing count badge | Shows the subagent count at the end of a parent row; turns blue when any child is running. | Parent row trailing badge |
| Hover card | Hovering a parent row lists child subagents and states (Running, Done, Stopped, Idle); click to open. | Hover parent row |
| Nested child rows | Renders indented child rows with connector lines, status icons, and titles under the parent row; click to open. | Below parent row in sidebar |
| Collapse / expand | Toggles visibility of nested child rows beneath a parent session. | Hover parent row → chevron button |

Read-only navigation only: reads DSH session list state and opens subagent sessions without creating, stopping, or deleting any session.

## Limitations

- **Quantity & size**: Caches subagent rows in memory for up to 200 parent sessions. There is no hard cap on children per parent, though many subagents will lengthen the sidebar.
- **Rate limits**: Not applicable. Calls no external services; throttles internal DSH session projection refreshes to once every 5 seconds per session (immediate on hover).
- **Login & permissions**: Not applicable. Requires no account, API key, or extra permissions.
- **Data freshness**: Subscribes live to DSH's session list store. Sessions that have never been opened may fetch their subagent catalog in the background on first display.
- **Unsupported features**: Subagents with `external` mode are excluded. Expand/collapse state is held in memory only and resets to expanded on restart. Creating, stopping, renaming, or deleting subagents from the tree is not supported.
- **Service status**: The trailing badge, hover card, and toggle button use official DSH slots (`sidebar.session.row.trailing`, `sidebar.session.row.hover`, `sidebar.workspaces.session.row.action`). Nested child rows attach directly after the session DOM element; if a DSH update changes row DOM structure, nested rows may disappear while the badge and hover card keep working.
- **Cost**: Free. Uses no paid services or keys.
- **Privacy & storage**: Sends nothing externally and writes no files to disk. Only in-memory cache and expand state are kept while running.
- **Region & language**: No regional limits. Status labels, counts, and toggle tooltips follow DSH's active display language (9 languages).
- **Network**: Not required. Works offline.

## Settings

| Key | Default | Meaning |
|---|---|---|
| `nestedRows` | `true` | Set to `false` to disable nested child rows and the toggle button, keeping only the trailing badge and hover card. |

## Disable & uninstall

- Temporarily disable: Turn off this card on the DSH Plugins page.
- Uninstall: Run `./install.sh --remove` or click **Remove** on the Plugins page. Leaves no data folder behind.
