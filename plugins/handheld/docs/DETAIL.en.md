# Handheld

Follow DSH sessions, send messages, answer approvals and questions, and review code changes from an installable phone web app (PWA). The gateway listens only on `127.0.0.1:3090` and connects remotely through Cloudflare Tunnel and Cloudflare Access.

Not an official DeepSeek plugin.

## How to use

1. Enable **Handheld** on the DSH Plugins page.
2. Install `cloudflared` on your Mac and create a Cloudflare Tunnel and Access application (see [Cloudflare setup guide](setup-cloudflare.en.md)).
3. Run the setup helper in the kit folder to save your phone URL, Access team domain, AUD tag, allowed emails, and tunnel token:
   ```bash
   node plugins/handheld/scripts/configure.mjs
   ```
4. Restart DSH Desktop.
5. Open `https://<your-domain>/h/` in your phone browser, sign in via Access, and add the app to your Home Screen.
6. Open it from the Home Screen icon and check push notifications in Settings.

## Capabilities

| Action | Details | Route / Feature |
|---|---|---|
| Sessions & workspaces | Browse sessions and workspaces, create new sessions, or fork a session from a message sequence. | `/h/`, `/h/api/sessions`, `/h/api/workspaces` |
| Live chat & messaging | View streaming replies, reasoning, and tool calls; send prompts in queue or steer mode while busy. | `/h/live`, `/h/api/sessions/:id/prompt` |
| Queue & run control | Edit, remove, or steer queued messages, and cancel an active run. | `/h/api/sessions/:id/queue/:itemId`, `cancel` |
| Approvals & questions | Answer approval requests, questions, and plan reviews manually; never auto-approves. | `/h/api/pending/:id` |
| Web Push notifications | Sends VAPID (`ES256`) push alerts for approvals, questions, plan reviews, and turn completions (up to 20 devices). | `/h/api/push/*` |
| Diffs, docs & Git stages | Inspect per-turn and per-tool diffs, workspace Markdown files (`.md`/`.markdown`), plan checklists, and read-only Git stages. | `DiffSheet`, `document`, `stages` |
| Commands, models & subagents | List and run slash commands, switch session models, use browser speech recognition, and read subagent threads. | `commands`, `model`, `subagents` |

Write operations occur only when you explicitly send prompts, edit the queue, cancel runs, switch models, or submit approval/question answers; Git stage and subagent views are read-only.

## Safeguards

- The gateway binds strictly to `127.0.0.1:3090` and verifies Cloudflare Access JWT (`RS256`) signatures, issuer, audience, and allowed emails on every remote request. When Access is not configured, all external requests are refused.
- Write (`POST`) requests and WebSocket (`/h/live`) upgrades require the `Origin` header to match `publicOrigin`.
- Approvals are sent only on explicit human taps in the app or Android notification action buttons.
- The tunnel token is passed to `cloudflared` via `TUNNEL_TOKEN` environment variable and never written to logs or command arguments.

## Limitations

- **Quantity & size**: Prompts and slash commands up to 100,000 characters; API bodies up to 256 KiB; WebSocket frames up to 64 KiB (split into multiple frames when larger); session cache up to 512 KiB. History loads 20 messages per page (30 for work state, 100 per plan scan), Markdown documents up to 512 KiB, and Git stage reader scans up to 40 repos, 20 commits, and 30 pending files. Up to 4 live watched sessions per connection (30 idle feeds, 200 total) and 20 push subscriptions.
- **Rate limits**: No plugin-side quota, but subject to Cloudflare Tunnel/Access session limits (24h session recommended) and browser push service limits (Apple, Google, Mozilla, Microsoft). Access public keys refresh at most once per 30 seconds and expire after 1 hour.
- **Login & permissions**: Requires a Cloudflare account, connected domain, and Cloudflare Access sign-in (`teamDomain`, `audience`, `allowedEmails`). Unconfigured Access blocks all remote requests.
- **Data freshness**: Sessions, messages, queues, and approvals sync in real time over WebSocket. Git stages are read on demand with 30s PR cache, 60s base-branch cache, and 10s repository-list cache.
- **Unsupported features**: No image/file upload attachments from phone; subagent threads are read-only (no prompts, cancel, model change, commands, or forking); no viewing non-Markdown files or files outside the workspace; no direct Git push/merge/deploy; no changing DSH plugin or app settings. On iOS, push notifications require iOS 16.4+ and opening from the Safari Home Screen app.
- **Service status**: Requires DSH Desktop to remain running and connected on the host computer. DSH Host API or `cloudflared` updates may require re-verification.
- **Cost**: Plugin is free. Remote access requires a personal domain and a Cloudflare account (Tunnel and Zero Trust Access free or paid tier).
- **Privacy & storage**: Conversations and code stay on your computer; remote traffic passes only through your own Cloudflare Tunnel and Access app. Config (`config.json`, `settings.json`), VAPID keys (`vapid.json`), push subscriptions (`subscriptions.json`), and `tunnel-token` are stored owner-only (`0600`, folder `0700`) in `~/.dsh/dsh-handheld/` (or `$DSH_HOME/dsh-handheld/`). Drafts and UI preferences are saved in the phone browser.
- **Region & language**: No regional restrictions. The DSH plugin card supports 9 languages, and the phone PWA and notifications support 10 languages (English, Korean, Japanese, Simplified/Traditional Chinese, Spanish, French, German, Russian, Portuguese).
- **Network**: Requires internet access on both host and phone for remote access, Cloudflare Access authentication, and Web Push delivery. Sleep or shutdown on the host disconnects the phone.

## Settings & connection

| Item | Path / Default | Details |
|---|---|---|
| Gateway address | `127.0.0.1:3090` (mount `/h/`) | Loopback-only HTTP & WebSocket gateway |
| Data directory | `~/.dsh/dsh-handheld/` (`$DSH_HOME/dsh-handheld/`) | Stores `config.json`, `settings.json`, `vapid.json`, `subscriptions.json`, `tunnel-token` |
| `scripts/configure.mjs` | `--origin`, `--team`, `--aud`, `--emails` | Setup helper for Cloudflare Tunnel & Access |

## Disable & uninstall

- Disable remote tunnel only: set `"tunnel": false` in `~/.dsh/dsh-handheld/config.json` and restart DSH Desktop, or delete the tunnel in Cloudflare.
- Disable or uninstall plugin: turn off **Handheld** on the DSH Plugins page or run `./install.sh --remove`. Remove `~/.dsh/dsh-handheld/` manually if no longer needed.
