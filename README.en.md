<div align="center">

<img src="docs/logo.svg" width="128" height="128" alt="">

# Korean DeepSeek Harness Kit

**DeepSeek Harness in Korean, and on your phone.**<br>22 plugins, including a Korean language pack, installed with one command.

<p>
  <a href="https://github.com/dsh-korean/dsh-korean/actions/workflows/check.yml"><img alt="check" src="https://img.shields.io/github/actions/workflow/status/dsh-korean/dsh-korean/check.yml?branch=main&style=flat-square&logo=githubactions&logoColor=white&label=check"></a>
  <a href="https://github.com/dsh-korean/dsh-korean/releases/latest"><img alt="release" src="https://img.shields.io/github/v/release/dsh-korean/dsh-korean?style=flat-square&logo=github&color=3F77D8"></a>
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/github/license/dsh-korean/dsh-korean?style=flat-square&color=3D94EE"></a>
  <img alt="macOS" src="https://img.shields.io/badge/platform-macOS-000000?style=flat-square&logo=apple&logoColor=white">
  <a href="https://nodejs.org"><img alt="Node.js" src="https://img.shields.io/badge/node-%E2%89%A522.15-339933?style=flat-square&logo=nodedotjs&logoColor=white"></a>
  <a href="CHANGELOG.md"><img alt="DeepSeek Harness" src="https://img.shields.io/badge/DeepSeek%20Harness-0.2.2--rc.5-3F77D8?style=flat-square"></a>
</p>
<p>
  <a href="https://github.com/dsh-korean/dsh-korean/stargazers"><img alt="stars" src="https://img.shields.io/github/stars/dsh-korean/dsh-korean?style=flat-square&logo=github&color=f5c518"></a>
  <a href="https://github.com/dsh-korean/dsh-korean/forks"><img alt="forks" src="https://img.shields.io/github/forks/dsh-korean/dsh-korean?style=flat-square&logo=github"></a>
  <a href="https://github.com/dsh-korean/dsh-korean/issues"><img alt="issues" src="https://img.shields.io/github/issues/dsh-korean/dsh-korean?style=flat-square&logo=github"></a>
  <a href="https://github.com/dsh-korean/dsh-korean/pulls"><img alt="pull requests" src="https://img.shields.io/github/issues-pr/dsh-korean/dsh-korean?style=flat-square&logo=github"></a>
  <a href="https://github.com/dsh-korean/dsh-korean/commits/main"><img alt="last commit" src="https://img.shields.io/github/last-commit/dsh-korean/dsh-korean?style=flat-square&logo=git&logoColor=white"></a>
  <a href="https://github.com/dsh-korean/dsh-korean/graphs/contributors"><img alt="contributors" src="https://img.shields.io/github/contributors/dsh-korean/dsh-korean?style=flat-square"></a>
  <a href="https://github.com/dsh-korean/dsh-korean/pulls"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-3D94EE?style=flat-square"></a>
</p>

[한국어](README.md) · **English**

[Install](#quick-install) · [Phone](#using-it-from-your-phone) · [Details](#full-install) · [Troubleshooting](#troubleshooting) · [Changelog](CHANGELOG.md)

</div>

A collection of plugins for using DeepSeek Harness (DSH) in Korean. It bundles 22 plugins by Youngmin Lee (이영민), including a Korean language pack, and installs them all with one command. This is not an official DeepSeek project.

Every plugin is named `@dsh-korean/<name>` and gets its own card on the DSH plugins screen, where you can turn it on or off.

## Plugins

<table>
<thead><tr><th width="72">Icon</th><th align="left" width="220">Name</th><th align="left">What it does</th></tr></thead>
<tbody>
<tr>
<td align="center"><img src="plugins/korean/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Korean Language Pack</strong></td>
<td>Translates DSH into Korean and adds font pickers for body text, code and the terminal.</td>
</tr>
<tr>
<td align="center"><img src="plugins/korean-writing/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Korean Writing</strong></td>
<td>Adds a skill that writes and polishes Korean prose such as blog posts, work documents and email, keeping the meaning and tone while trimming translationese and filler.</td>
</tr>
<tr>
<td align="center"><img src="plugins/handheld/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Handheld</strong></td>
<td>Follow sessions and send messages from an app on your phone. Approval requests arrive as notifications, and you allow or deny each one yourself.</td>
</tr>
<tr>
<td align="center"><img src="plugins/workspace-move/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Workspace Move</strong></td>
<td>Moves a conversation to another workspace or deletes an unneeded one from the sidebar. Moves keep the title, history and session id; deletes send the record to the Trash.</td>
</tr>
<tr>
<td align="center"><img src="plugins/subagent-tree/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Subagent Tree</strong></td>
<td>Nests subagents under their parent session in the sidebar.</td>
</tr>
<tr>
<td align="center"><img src="plugins/view-plan/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Plan View</strong></td>
<td>Adds a Plan tab to the conversation views that keeps the agent's todo list and submitted plans on one screen. A stopped plan resumes with one button.</td>
</tr>
<tr>
<td align="center"><img src="plugins/view-stages/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Work Stages</strong></td>
<td>Adds a Work Stages tab to the conversation views that shows where the session's Git work stands, from branch to deploy, and what needs your approval next. Also bundles a skill that writes and checks commit and PR messages.</td>
</tr>
<tr>
<td align="center"><img src="plugins/view-code-map/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Code Map</strong></td>
<td>Shows relevant code locations and change-impact candidates in a conversation tab next to Work Stages, and says which parts the map could not read. Requires the Codebase Memory executable. <a href="plugins/view-code-map/README.md">Setup</a></td>
</tr>
<tr>
<td align="center"><img src="plugins/search/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Search</strong></td>
<td>Adds web search engines (Exa, Brave, Naver, Kakao and more), an automatic engine (<code>auto</code>) that tries them in the order you set, a Search group in the <code>/</code> menu (<code>/search</code>, <code>/exa</code>, <code>/brave</code>), and a Search button beside access mode to pick an engine per chat or turn web search off. <code>/search off</code> takes the search tools away from one chat and <code>/search on</code> brings them back. Keys, order and result counts per engine are set on the plugin page.<br>To change a single search, write <code>/search naver 30 서울 날씨</code> or <code>/search exa max 서울 날씨</code>.<br>No key needed: You.com, Parallel, Keenable, Tavily, Firecrawl, Bing<br>Key required: Exa, Brave, Naver, Kakao, TinyFish, Jina<br>Group: Korea (Naver + Kakao) <code>/search ko</code>, <code>ko-group</code>, <code>ko-seq</code><br>It replaces the old Brave Search, Exa Search and search fallback plugins. <code>/brave</code>, <code>/exa</code>, <code>brave_search</code> and <code>exa_search</code> keep working.</td>
</tr>
<tr>
<td align="center"><img src="plugins/commands-agy/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Antigravity Commands</strong></td>
<td>Adds <code>/agy</code> commands for plans, goals, interviews, boosts, teamwork, learning, debugging, code reviews and deep agents.</td>
</tr>
<tr>
<td align="center"><img src="plugins/input-enter-keys/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Enter Keys</strong></td>
<td>Choose whether Enter sends or starts a new line in the composer, and send Korean text with a single Enter while composing.</td>
</tr>
<tr>
<td align="center"><img src="plugins/input-command-keys/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Command Keys</strong></td>
<td>Run plan ⌘⇧P, goal ⌘⇧G, compact ⌘⇧C, permission ⌘⌥P, model ⌘⇧M, search ⌘⇧S and light/dark theme ⌘⇧D from the keyboard (Ctrl on Windows), and see plan mode and the current goal in the composer.</td>
</tr>
<tr>
<td align="center"><img src="plugins/input-skill-hints/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Skill Hints</strong></td>
<td>Shows a grey input hint after <code>/skill</code> in the composer and fills its options with Tab, matches skill menu descriptions to your DSH language, and marks AI-callable skills with Korean summaries when DSH is in Korean.</td>
</tr>
<tr>
<td align="center"><img src="plugins/render-markdown/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Markdown</strong></td>
<td>Combines footnote hover previews with back-to-text pill jumps, Mermaid diagrams in DSH theme colors, and clickable file paths in markdown preview in one place. Adds reading view (raw or formatted), copy-all, download, and scroll buttons to text, markdown, code, and CSV file previews such as .txt and .md.</td>
</tr>
<tr>
<td align="center"><img src="plugins/render-terminal/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Terminal Blocks</strong></td>
<td>Shows shell code blocks in chat answers as a terminal window, and opens the terminal on the right to run the command with one button.</td>
</tr>
<tr>
<td align="center"><img src="plugins/commands-gpsm/icon.svg" width="40" height="40" alt=""></td>
<td><strong>GPSM Commands</strong></td>
<td>Adds a GPSM group to the <code>/</code> menu: pick a role to insert its guide and get gstack, pstack, superpowers or matt skill recommendations that fit the task. Run <code>/gpsm-setup</code> first to install the four packs into DSH.</td>
</tr>
<tr>
<td align="center"><img src="plugins/workspace-sort/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Workspace Sort</strong></td>
<td>Adds a Sort by menu to each workspace: last updated, date created, name or custom order, descending or ascending, chosen per folder.</td>
</tr>
<tr>
<td align="center"><img src="plugins/approval-rules/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Approval Rules</strong></td>
<td>Keeps allowing commands you approved and passes read-only checks without asking, while deletes, merges, deploys and secrets always ask.</td>
</tr>
<tr>
<td align="center"><img src="plugins/analytics-off/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Analytics Off</strong></td>
<td>Turns off DSH Desktop's product analytics, which sends usage events such as clicks and page views plus device details to DeepSeek's collector. The app has no switch for it, so this turns off the two DSH configuration rows.</td>
</tr>
<tr>
<td align="center"><img src="plugins/model-spare-keys/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Model Spare Keys</strong></td>
<td>Switches to a spare API key when the current one stops working.</td>
</tr>
<tr>
<td align="center"><img src="plugins/auto-review-recovery/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Auto Review Recovery</strong></td>
<td>Retries an Auto review that hit a rate limit, then asks for your approval if it still fails.</td>
</tr>
<tr>
<td align="center"><img src="plugins/tool-call-repair/icon.svg" width="40" height="40" alt=""></td>
<td><strong>Tool Call Repair</strong></td>
<td>Fixes tool calls an AI sends with a missing or misplaced argument before they run, and learns from mistakes that repeat.</td>
</tr>
</tbody>
</table>

Card titles appear in Korean when DSH is set to Korean, and in English otherwise.

## Quick install

### Let an AI do it

Paste the prompt below into an AI tool such as DSH, Claude Code or Codex. Before each step, the AI tells you what it is about to do and asks for your permission where needed.

```text
Read https://raw.githubusercontent.com/dsh-korean/dsh-korean/main/docs/install-with-ai.md and follow it to install the Korean DSH kit. Before each step, tell me what you're about to do, and ask for my permission wherever it's needed. Reply in English.
```

To set up phone access as well, add this line at the end:

```text
Also set it up so I can use it from my phone.
```

The AI follows the [AI install guide](docs/install-with-ai.md). The guide is written in Korean, but the AI can follow it and reply in your language.

### Three commands

Run these in a terminal, one at a time:

```bash
git clone https://github.com/dsh-korean/dsh-korean.git ~/dsh-korean
```

```bash
cd ~/dsh-korean
```

```bash
./install.sh
```

When it finishes, quit DSH completely (⌘Q) and reopen it.

## Using it from your phone

With Handheld turned on, you can follow DSH sessions, send messages and receive approval requests as notifications on your phone, even when you're away from your Mac. Connections go through a Cloudflare Tunnel, and only people who sign in through Cloudflare Access can get in.

- **The easy way**: add "Also set it up so I can use it from my phone." to the AI prompt above. The AI creates the tunnel, saves the token and settings, and tests the connection.
- **What you need to do yourself**
  1. Sign in to Cloudflare in your browser and choose a domain
  2. Create an Access application in the Cloudflare dashboard (the AI tells you where to click)
  3. Restart DSH
  4. On your phone: open the address → add it to your Home Screen → turn on notifications in Settings
- **Requirements**: a Cloudflare account and a domain on Cloudflare. The tunnel and Access are covered by Cloudflare Zero Trust's free plan; you pay only for the domain.
- **Manual setup**: [Cloudflare guide](plugins/handheld/docs/setup-cloudflare.en.md)

The phone app is available in Korean only.

## Full install

### Requirements

- macOS and the DeepSeek Harness app (`/Applications/DeepSeek Harness.app`)
- Git
- An internet connection. Plugins come from GitHub, and DSH downloads the npm packages they need.
- Node.js 22.15 or later with npm, only if you attach this folder directly with `--local`.
- For phone access: a Cloudflare account, a domain on Cloudflare, and `cloudflared` (`brew install cloudflared`)

### 1. Download

```bash
git clone https://github.com/dsh-korean/dsh-korean.git ~/dsh-korean
```

You can clone it anywhere. The plugins come from this release's tag on GitHub, not from this folder. You use the folder to install, update and uninstall.

### 2. Preview

```bash
cd ~/dsh-korean && ./install.sh --dry-run
```

Shows what the installer would do without changing anything: which plugins it would add and from where, and which it would remove first.

### 3. Install

```bash
./install.sh
```

- Plugins come from this release's tag (`v<version>`) of `dsh-korean/dsh-korean` on GitHub. A plugin's **Code source** shows `github:dsh-korean/dsh-korean#v<version>&path:plugins/<folder>`.
- If one of these plugins is already installed under a different name, the installer asks before removing it so the two don't conflict. Your settings and keys are kept.
- `--profile <name>` installs into a DSH profile other than Desktop.
- If you are changing the kit, `./install.sh --local` attaches this folder directly. It downloads the npm packages the plugins need into this folder first.

### 4. Check

Quit DSH completely (⌘Q) and reopen it. If the plugins screen shows 22 cards with icons, the install worked. To switch DSH to Korean, choose Korean under **Settings → General → Language**.

### Installing a single plugin

Add one plugin by its GitHub address. `<folder>` is the folder name under `plugins/`.

```bash
"/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh" plugin --profile desktop add "github:dsh-korean/dsh-korean#v2.5.0&path:plugins/korean"
```

### Recommended fonts

The Korean language pack recommends Pretendard for text, D2Coding for code and IBM Plex Mono for the terminal. Fonts are not bundled; install them separately:

```bash
brew install --cask font-pretendard font-d2coding font-ibm-plex-mono
```

Pick fonts in **Settings → General**. Only installed fonts appear in the list.

## Updating

```bash
cd ~/dsh-korean && git pull && ./install.sh
```

This fetches the plugins again from the new release's tag. Then restart DSH.

Before upgrading DSH itself, quit DSH (⌘Q) and copy the whole data folder. New DSH versions sometimes change the chat history format, and changed history can't be opened by the older version again.

```bash
cd ~/dsh-korean && ./install.sh --backup-home ~/Desktop
```

It skips `cache` and `node_modules`. The copy includes your API key file, so it is readable only by you; don't upload it anywhere.

## Uninstalling

```bash
cd ~/dsh-korean && ./install.sh --remove
```

To turn off just one plugin, switch off its card on the DSH plugins screen.

## Rolling back

Before every install or removal, the installer saves the profile settings files (`package.json`, the lockfile, `cordis.patch.yml` and so on) as a snapshot in `~/.dsh/backups/dsh-korean-kit/desktop/`. It keeps the five newest and never touches your chat history. If DSH misbehaves after an install, quit DSH (⌘Q) and roll back.

```bash
cd ~/dsh-korean && ./install.sh --restore
```

| What | Command |
| --- | --- |
| List snapshots | `./install.sh --restore list` |
| Roll back to a chosen snapshot | `./install.sh --restore <name>` |
| Remove and re-add only the kit plugins | `./install.sh --repair` |
| Check without changing anything | `./install.sh --doctor` |

The state before a rollback is saved as a snapshot too, so you can undo the rollback.

## Troubleshooting

| Symptom | What to do |
| --- | --- |
| The cards don't appear | Click refresh on the plugins screen, or quit DSH completely and reopen it. If they're still missing, run `./install.sh --doctor` to see which plugins are missing. |
| DSH won't start or the screen breaks after installing | Quit DSH and run `./install.sh --restore` to go back to the settings from before the install. |
| `이 키트는 DSH …에서 확인했어요` (checked on another DSH version) | The kit was checked on a different DSH version. You can continue; if the screen breaks, roll back with `--restore`. |
| `npm을 찾지 못했어요` (npm not found) | Only with `--local`. Install Node.js, then run it again. |
| The phone address won't open | See "Check that it works" in the [Cloudflare guide](plugins/handheld/docs/setup-cloudflare.en.md). |
| No notification option on iPhone | Open the app from its Home Screen icon, not from a Safari tab. |

If that doesn't help, open an [issue](https://github.com/dsh-korean/dsh-korean/issues) describing the problem and your DSH version. Don't include personal details such as tokens, email addresses or your phone address.

## DSH Korean

| Service | Account |
|---|---|
| GitHub | [@dsh-korean](https://github.com/dsh-korean) |
| Discord | |

## Maker

**Youngmin Lee** (이영민)

| Service | Account |
|---|---|
| GitHub | [@LYNGMN](https://github.com/LYNGMN) |
| X | [@LYNGMN](https://x.com/LYNGMN) |
| Bluesky | [@dev.youngmin.kr](https://bsky.app/profile/dev.youngmin.kr) |

## Contributors

<a href="https://github.com/dsh-korean/dsh-korean/graphs/contributors"><img src="https://contrib.rocks/image?repo=dsh-korean/dsh-korean" alt="Contributor list"></a>

## Star history

<a href="https://star-history.com/#dsh-korean/dsh-korean&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=dsh-korean/dsh-korean&type=Date&theme=dark">
    <img alt="Star history chart" src="https://api.star-history.com/svg?repos=dsh-korean/dsh-korean&type=Date" width="600">
  </picture>
</a>

## License

MIT. If a plugin includes its own `LICENSE` or `NOTICE`, those terms apply to that plugin.

Fonts, icons and libraries taken from others (Pretendard, Lucide, the Git logo, Mermaid and more) stay under their original authors' copyright and licenses. Their sources are noted in each plugin's `NOTICE`, the icon SVG comments and the build file headers.
