# Workspace Move

Moves conversations in the DSH sidebar to another workspace or removes unwanted conversations to the Trash. Handles only local DSH session logs on this device, requiring no account, key, or internet access.

Not an official DeepSeek plugin.

## How to use

1. Enable **Workspace Move** on the DSH Plugins page.
2. Open the **…** menu on the conversation you want to move.
3. Choose **Move to workspace**.
4. Pick the destination workspace and click **Move**.
5. Click **Close** on the result dialog, or **Undo** if you picked the wrong workspace.
6. For the currently open conversation, choose **Restart and move** and completely quit and reopen DSH; it moves with the same session ID.

You can also **drag and drop** a conversation row onto another workspace row in the sidebar. Dragging within the same workspace only reorders it.

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| Move immediately | Moves a closed conversation to the target workspace keeping session ID, title, and history. | `…` menu → **Move to workspace** → **Move** |
| Restart and move | Schedules moving an open conversation and finishes on next startup with the same session ID. Shows a target workspace badge on the sidebar row. | Confirm dialog → **Restart and move** |
| Cancel scheduled | Cancels a scheduled move without changing the conversation. | Confirm dialog → **Cancel scheduled** |
| Drag and drop | Drag a conversation row onto another workspace row to move it. | Sidebar drag & drop |
| Undo | Moves the just-moved conversation back to its original workspace. | Result dialog → **Undo** |
| Delete session | Moves the conversation log to the Trash and removes it from the list. | `…` menu → **Delete session** |

Rewrites session logs and workspace lists, sending deleted logs to the Trash and backing up originals before moving.

## Move modes

| Mode | When | Session ID | Original | Restart |
|---|---|---|---|---|
| Move immediately | Closed conversation, ≤ 16 MiB | Preserved | Deleted | None |
| Restart and move | Open conversation, ≤ 16 MiB | Preserved | Deleted | Once (automatic after scheduling) |

- Rewriting logs typically takes under 1 second for 1–3 MB.

## Safeguards

- Backs up the original session folder to `~/.dsh/dsh-workspace-move/backups/` (latest 5) before moving.
- Records steps in `journal.json`, writes and verifies the new log before updating workspace lists or deleting the original.
- Automatically rolls back on failure or resumes/rolls back from the journal on next launch if interrupted.

## Limitations

- **Quantity & size**: Moves or deletes one session at a time. Default log limit is 16 MiB compressed (`maxArtifactBytes` 16777216 bytes).
- **Rate limits**: Not applicable. Calls no external services; uses local DSH session and workspace storage only.
- **Login & permissions**: Not applicable. Uses a single DSH-authenticated `/api/workspace-move` route with no keys.
- **Data freshness**: Not applicable. Operates directly on local session logs; scheduled moves apply on next startup.
- **Unsupported features**: Open conversations require **Restart and move**. Subagent sessions tied to a parent cannot be moved. Workspaces with missing folders or sessions open in another DSH window cannot be moved. No multi-select bulk move.
- **Service status**: Bridges a missing native move feature by updating session headers and workspace ownership; re-verify after DSH updates.
- **Cost**: Free. Uses no paid services or keys.
- **Privacy & storage**: Sends nothing externally. Keeps up to 5 backups in `~/.dsh/dsh-workspace-move/backups/` and moves deleted logs to `~/.Trash` (or `~/.dsh/dsh-workspace-move/removed/`).
- **Region & language**: No regional limits. Menus, dialogs, and notifications follow DSH's active display language regardless of conversation content language.
- **Network**: Not required. Works offline.

## Settings

| Key | Default | Meaning |
|---|---|---|
| `maxArtifactBytes` | `16777216` | Maximum compressed session log size per move (bytes) |
| `keepBackups` | `5` | Number of pre-move backups to keep |

Data folder: `~/.dsh/dsh-workspace-move/` (or `$DSH_HOME/dsh-workspace-move/`).

## Disable & uninstall

- Temporarily disable: Turn off this card on the DSH Plugins page; already-moved conversations remain intact.
- Uninstall: Run `./install.sh --remove` or click **Remove** on the Plugins page. Delete `~/.dsh/dsh-workspace-move/` manually if you don't need backups.
