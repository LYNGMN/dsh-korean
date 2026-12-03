# Markdown

Enhances how Markdown renders and behaves across chat answers and right-sidebar previews with six integrated helpers. Runs completely locally on your device with no external servers, accounts, or API keys.

Not an official DeepSeek plugin.

## How to use

1. Enable **Markdown** on the DSH Plugins page.
2. Under **Features** on this plugin's detail page, toggle Footnote Preview, Diagrams, Path Links, Markdown Code Block Preview, or Document Scroll Buttons individually (applies immediately without restarting).
3. Hover footnotes, view ```` ```mermaid ```` / ```` ```mmd ```` or ```` ```markdown ```` / ```` ```md ```` blocks in chat, or use the header actions in right-sidebar file previews.

Examples of what you can try:

- Hover or click a footnote reference in chat or markdown preview to preview and jump back and forth
- Toggle a ```` ```mermaid ```` diagram between Diagram and Source, pan/zoom full screen, or export SVG/PNG/`.mmd`
- Click the Eye (Reading view), Copy entire file, or Download button in the right-sidebar file preview header

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| Footnote Preview | Shows a popover preview on hover/focus and jumps between citation and footnote in chat and previews. | `footnote` option (default on) |
| Diagrams | Renders ```` ```mermaid ```` / ```` ```mmd ```` blocks in DSH light/dark theme colors with source toggle, copy, fullscreen zoom/pan, and SVG/PNG/`.mmd` export. | `mermaid` option (default on) |
| Path Links | Turns existing absolute file/folder paths in inline code inside markdown previews into clickable links (opens file tab or reveals in Finder via `↗`). | `pathLinks` option (default on) |
| Markdown Code Block Preview | Renders ```` ```markdown ```` / ```` ```md ```` blocks in chat as formatted cards with source toggle, copy, and `.md` export. | `markdownCard` option (default on) |
| Document Scroll Buttons | Shows floating top/bottom capsule buttons on `/plan` views, plan tabs, markdown docs, and text/code file previews. | `scrollNav` option (`Off` · `On scroll` · `Always`, default `On scroll`) |
| Document & file header tools | Adds Copy all / Download bar to `/plan` previews and Reading view (eye), Copy entire file, and Download icons to right-sidebar text/markdown/code/CSV/TSV/HTML preview headers. Clicking the path in the file preview or file list header (or pressing Enter on it) copies the full path. | Always on |

This plugin is display- and export-only; it never modifies workspace files or chat history.

## Limitations

- **Quantity & size**: Mermaid diagrams are limited to 50,000 characters (`MAX_TEXT`) and 500 edges (`MAX_EDGES`), with an LRU render cache of 60 entries. Path Links match paths from 4 to 1,024 characters (`MAX_PATH`) and cache up to 500 existence checks. Saved `.md` filenames from headings cap at 60 characters. Scroll buttons activate only when scrollable overflow exceeds 160 px and hide edge buttons within 80 px of top/bottom.
- **Rate limits**: Not applicable. Performs no external API calls; renders locally in the browser.
- **Login & permissions**: No account or key needed. Full-file copy and download use DSH's `remote.workspaceFiles.readBytes` service.
- **Data freshness**: Not applicable. Reads the current open chat, preview DOM, and workspace file contents directly.
- **Unsupported features**: Binary spreadsheets such as `.xlsx` do not receive file header actions. The Eye (Reading view) button applies only to text and markdown viewers, and per-tab toggle state lives in memory only. Markdown cards only allow safe `http://`, `https://`, and `mailto:` links and do not execute raw HTML via `innerHTML`.
- **Service status**: Relies on DSH fence slots (`conversation.chat.markdown.fence`), header slots (`sidebar.right.tab.document.action`), and preview DOM structure; re-verify after DSH updates.
- **Cost**: Free. Uses a locally bundled Mermaid runtime with no paid services.
- **Privacy & storage**: Sends nothing externally. Stores only feature toggles in browser `localStorage` under `dsh-markdown:options`; per-tab reading view state stays in memory.
- **Region & language**: No regional limits. Settings UI, buttons, and status notices support all 9 DSH languages.
- **Network**: Not required. Works completely offline.

## Settings

Configured on the plugin detail page under **Features** (`localStorage` key: `dsh-markdown:options`):

| Key | Default | Meaning |
|---|---|---|
| `footnote` | `true` | Footnote hover preview and back-and-forth jumps |
| `mermaid` | `true` | Render Mermaid/mmd blocks as diagrams |
| `pathLinks` | `true` | Clickable absolute paths in markdown previews |
| `markdownCard` | `true` | Render markdown/md blocks as formatted cards |
| `scrollNav` | `'auto'` | Document scroll buttons (`'off'`, `'auto'`, `'always'`) |

## Disable & uninstall

- Temporarily disable: Toggle individual features on the detail page, or disable **Markdown** on the DSH Plugins page.
- Uninstall: Run `./install.sh --remove` or remove from the Plugins page. Only the `dsh-markdown:options` key in browser `localStorage` remains.
