# Workspace Sort

Sets a separate session sort order and direction for each workspace in the DSH sidebar. Uses only local DSH session list state and creation timestamps on this device, requiring no account, key, or internet access.

Not an official DeepSeek plugin.

## How to use

1. Enable **Workspace Sort** on the DSH Plugins page.
2. Open the **…** menu (or right-click) on a workspace row in the sidebar.
3. Hover over **Sort by** and choose a criterion (**Last updated**, **Date created**, **Name**, or **Custom order**).
4. Optionally pick **Descending** or **Ascending** at the bottom of the submenu (time-based sorts start descending, name starts ascending; direction is disabled under Custom order).
5. Checkmarks show the active criterion and direction, applied immediately only to that workspace.

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| Sort by last updated | Orders sessions by recent activity (`updatedAt`). | Workspace menu → **Sort by** → **Last updated** |
| Sort by date created | Orders sessions by creation timestamp (`createdAt`). | Workspace menu → **Sort by** → **Date created** |
| Sort by name | Orders titles alphabetically/naturally (Hangul then Latin, numbers by value). | Workspace menu → **Sort by** → **Name** |
| Return to custom order | Disables auto-sorting and keeps manual drag-and-drop order. | Workspace menu → **Sort by** → **Custom order** |
| Switch direction | Toggles between **Descending** and **Ascending**. | **Sort by** → **Descending** / **Ascending** |
| Auto-maintain & revert | Re-sorts configured folders on updates; dragging a session switches that folder back to Custom order. | Automatic in sidebar |

Changes only the display order (`setSessionOrder`) of the selected workspace and per-workspace preferences in browser storage, without modifying session logs or other workspaces.

## Limitations

- **Quantity & size**: No session count limit. Keeps pinned sessions at the top and archived sessions at the bottom, sorting within each group; sessions missing a title or timestamp go to the end of their group.
- **Rate limits**: Not applicable. Calls no external services; queries local DSH-authenticated `GET /api/workspace-sort/created` only when **Date created** sorting is used.
- **Login & permissions**: Not applicable. Requires no account or API key; uses only DSH's authenticated local route.
- **Data freshness**: Re-sorts live whenever session lists change. **Date created** reads `createdAt` from local session headers; if unavailable, the **Date created** menu item is disabled.
- **Unsupported features**: Does not sort workspaces themselves or change DSH's global filter sort setting. Pinned sessions always stay above unpinned ones, and archived sessions always stay at the bottom.
- **Service status**: Uses DSH's internal `sidebar.workspaces` slot store rather than a public sorting API. If a DSH update changes internal store shapes, the menu hides itself and changes nothing; re-verify after DSH updates.
- **Cost**: Free. Uses no paid services or keys.
- **Privacy & storage**: Sends nothing externally. The local Host route returns only `{ sessionId: createdAtMs }` without titles, paths, or message contents. Settings persist in browser `localStorage` (`lyngmn.dsh-workspace-sort.v2`) and deleted workspaces are pruned automatically.
- **Region & language**: No regional limits. Menu labels follow DSH's active display language (9 languages), while **Name** sorting uses Korean collation (`Intl.Collator('ko', { numeric: true })`).
- **Network**: Not required. Works offline.

## Disable & uninstall

- Temporarily disable: Turn off this card on the DSH Plugins page; existing session order remains intact while automatic re-sorting stops.
- Uninstall: Run `./install.sh --remove` or click **Remove** on the Plugins page. Browser storage key `lyngmn.dsh-workspace-sort.v2` can be cleared manually if desired.
