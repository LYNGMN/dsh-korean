# Plan View

Adds a **Plan** tab to DSH Desktop conversation views and a progress chip to the chat header so you can keep the agent's todo list and `/plan` documents on one screen. Reads only local DSH session events on this device, requiring no account or key.

Not an official DeepSeek plugin.

## How to use

1. Enable **Plan View** on the DSH Plugins page.
2. Open a conversation and select the **Plan** tab in the header (or pin it from the **…** view menu).
3. When todos exist, a `2/4` progress chip appears at the top right of the chat; click it for a quick summary popover.
4. If the agent stops with remaining todos, click **Continue** to resume (if you have a draft in the composer, it appends instead of overwriting or sending).
5. On a submitted `/plan` card, use **View in chat**, **Copy all**, or **Download** in the top-right toolbar.

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| Live todo tracking | Shows a progress bar, live elapsed timers, start/completion timestamps, and **View in execution flow**. Keeps the last list across turns and archives earlier turns under **Past Todos**. | **Plan** tab → **Todos** / **Past Todos** |
| Progress chip | Displays `done/total` and a paused dot in the chat header; click to open the quick-status popover. | Chat header progress chip |
| Continue | Resumes remaining todos (listing up to 5 by name) when paused or stopped on an error. | **Continue** button |
| Submitted plans | Renders `/plan` (`exit_plan_mode`) documents newest first and auto-checks steps matching execution-turn todos. | **Plan** tab → **Submitted Plans** |
| Jump, copy, download | Jumps to the plan in Chat, copies raw Markdown, or downloads a UTF-8 `.md` file. | **View in chat** / **Copy all** / **Download** |
| Scroll navigation | Shows floating top/bottom buttons when scrollable height exceeds 160px, following Markdown View's `scrollNav` option (`off`, `auto`, `always`). | Floating scroll buttons |

Read-only on repository files and session history; writes to the composer, clipboard, or browser downloads only when you click **Continue**, **Copy all**, or **Download**.

## Limitations

- **Quantity & size**: **Continue** names up to 5 remaining todos and summarizes the rest as `+N more`. Downloaded `.md` filenames truncate the title stem to 60 characters (fallback `plan.md`).
- **Rate limits**: Not applicable. Calls no external services; subscribes only to DSH session events.
- **Login & permissions**: Not applicable. Requires no account, API key, or extra permissions.
- **Data freshness**: Updates live from `todo/write` and `exit_plan_mode` events; active item elapsed timers tick every 1 second.
- **Unsupported features**: **Continue** is hidden in subagent sessions and while running or submitting. Automatic step checkmarks in plan documents only match nearly identical wording, and completion cannot be tracked if no `todo_write` events occurred after the plan. Direct editing of plan Markdown or todo items inside the tab is not supported.
- **Service status**: Uses official DSH slots (`conversation.view`, `conversation.session.header.utilities`) and reads `todo/write`, `exit_plan_mode`, and `dsh-markdown:options`. Re-verify after DSH updates.
- **Cost**: Free. Uses no paid services or keys.
- **Privacy & storage**: Sends nothing externally and creates no data folder. Reads `localStorage` key `dsh-markdown:options` for scroll buttons and saves `.md` files only when you click **Download**.
- **Region & language**: No regional limits. Labels, timestamps, and resume prompts follow DSH's active display language (9 languages).
- **Network**: Viewing, copying, and downloading work offline; sending a **Continue** message requires normal DSH chat connectivity.

## Disable & uninstall

- Temporarily disable: Turn off this card on the DSH Plugins page; conversation logs and plan events remain untouched.
- Uninstall: Run `./install.sh --remove` or click **Remove** on the Plugins page. Leaves no data folder behind.
