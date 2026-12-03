# dsh-korean

A Korean language pack for DeepSeek Harness (DSH). It is not an official DeepSeek language pack.

[한국어](README.md)

- It does not modify the app. Korean is added through the language-pack API that DSH exposes to plugins.
- It survives app updates. Strings introduced by a newer version stay in English until the pack is updated.
- Disabling or removing the plugin restores the original UI.


## Supported versions

| DSH version | Status |
|---|---|
| 0.2.2-rc.5 (macOS) | Translated against this version's UI dictionaries |

## Install

The pack ships in the Korean DSH kit: clone the kit and run `./install.sh` at its root to install it with the other plugins.

To install only this pack:

1. In DSH, open **Plugins → Add plugin**.
2. Enter the **absolute path** of `plugins/korean` inside the kit folder, then install. Paths starting with `~/` are read as package names and fail.
3. Choose **한국어** under **Settings → General → Language**.

## What stays in English

The pack can only change DSH's UI dictionaries and package display text passed through `locale.resolveText`. The macOS menu bar, tray menu, update and welcome windows, raw Host error messages, built-in module names without `locale/*.json`, other plugins' UI, and `dsh` CLI output remain in English. See [docs/untranslated.md](docs/untranslated.md).

## Reporting translations

If a translation reads oddly or is wrong, open an [issue](https://github.com/dsh-korean/dsh-korean/issues) with the screen and the text.

## Font picker

The pack also adds rows under Settings → General for choosing the text, code and terminal fonts from a list. Only candidate fonts installed on the device are listed; no font files are shipped. The recommended fonts are Pretendard (text), D2Coding (code) and IBM Plex Mono (terminal): on first run, a role still on the DSH default switches to its recommended font once if that font is installed. The choice is stored in DSH's own font settings.

## License

MIT. English strings under `source/` come from DeepSeek Harness (MIT, © 2026 DeepSeek); see [NOTICE](NOTICE).
