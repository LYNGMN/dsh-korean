# Korean Language Pack

Adds Korean (`ko`) to DeepSeek Harness (DSH) under Settings → General → Language and adds text, code, and terminal font pickers. Uses only DSH's official locale and theme plugin APIs without modifying app files, requiring no account, key, or network connection.

Not an official DeepSeek plugin.

## How to use

1. Enable **Korean Language Pack** on the DSH Plugins page.
2. Open **Settings → General → Language** and choose Korean; the window reloads automatically to apply it everywhere.
3. Under **Settings → General**, below the font-size row, pick installed fonts for **Choose text font**, **Choose code font**, and **Choose terminal font**.

## Capabilities

| Action | Details | API / Location |
|---|---|---|
| Register Korean UI pack | Registers the `ko` language and UI dictionaries based on DSH `0.2.2-rc.5` (macOS). | `ctx.locale.addLanguage`, `ctx.locale.register` |
| Built-in plugin cards | Wraps `locale.resolveText` so built-in cards without a `ko` entry display Korean translations in Korean mode. | `packages/ko.json` |
| Auto-reload on locale switch | Reloads the window (`250 ms` after user action) when changing language in Settings so every view updates. | `reloadOnLocaleChange` |
| Text, code & terminal font picker | Detects installed candidate fonts (11 text, 29 code/terminal) via canvas measurement and lists only available ones. | **Settings → General** (`order: 12`) |
| One-time recommended fonts | On first enable, applies `Pretendard` (text), `D2Coding` (code), and `IBM Plex Mono` (terminal) once if installed and on default. | `applyRecommended` |
| Korean monospace fallback | Appends `D2Coding, NanumGothicCoding` after English coding fonts (24 fonts) so Hangul in code stays monospace. | `CODE_FONTS` |
| Detail page sections & breaks | Renders **DSH Korean** and **Maker** sections on `@dsh-korean/*` detail views and preserves line breaks in detail descriptions. | `plugins.detail.section`, `DETAIL_BREAKS` |

Dictionary registration runs in memory, while selected fonts are saved directly into DSH's own theme settings (`ctx.theme.setFontFamily`).

## What stays untranslated

- macOS menu bar, tray menu, update window, and first-run welcome window (main-process dictionaries cannot be extended by plugins)
- Raw Host error strings and tool descriptions
- Internal module IDs (`ui-chat`, `agent-loop`), third-party plugin cards/docs, marketplace index entries, and `dsh` CLI output (see [untranslated.md](untranslated.md))

## Limitations

- **Quantity & size**: Font picker checks 11 text candidates and 29 code/terminal candidates (5 Korean-monospace + 24 English coding fonts), showing only fonts installed on this device. Dictionaries cover DSH `0.2.2-rc.5` (macOS) UI namespaces and built-in plugin cards.
- **Rate limits**: Not applicable. Calls no external services; uses only DSH client services (`locale`, `theme`, `slots`).
- **Login & permissions**: Not applicable. No account, key, or server permission required; font detection uses local canvas width comparison (`72 px`).
- **Data freshness**: UI and built-in card translations target DSH `0.2.2-rc.5` (macOS). Strings added or altered in newer DSH builds stay in English until the pack is updated. Font availability refreshes whenever Settings opens.
- **Unsupported features**: Cannot translate macOS main-process UI, raw Host errors or tool descriptions, third-party plugins without their own `ko` locale, marketplace index text, or `dsh` CLI output. No font files are bundled; install desired fonts separately.
- **Service status**: Uses DSH's plugin API without altering app files. If a DSH update changes `locale.resolveText` or theme/slot APIs, card translation or the font picker may degrade while core UI dictionaries keep working.
- **Cost**: Free. Uses no paid services or keys.
- **Privacy & storage**: Sends nothing externally. Chosen fonts persist in DSH theme settings; one-time recommended font state is saved in `localStorage` (`dsh-korean:font-picker:recommended`) and reload cooldown (`3,000 ms`) in `sessionStorage` (`dsh-korean:locale-reload-at`).
- **Region & language**: No regional limits. Adds Korean (`ko`) to DSH; font picker labels support all 9 DSH languages and the Maker section supports 10 languages including Traditional Chinese.
- **Network**: Not required. Works offline.

## Disable & uninstall

- Disable: turn off **Korean Language Pack** on the DSH Plugins page; DSH falls back to your browser/OS language while keeping selected fonts in DSH settings.
- Uninstall: run `./install.sh --remove` or remove from the Plugins page.
