window.__ModuleLoader__.load({
  id: '@dsh-korean/view-code-map',
  factory(require) {
    const React = require('react')
    const { createElement: h, useEffect, useId, useRef, useState } = React
    // The services DSH hands this plugin; the view falls back to plain paths without them.
    const host = { current: null }
    const CSS = `
.dcm-view {
  --cm-fg: var(--dsw-alias-label-primary, #181c23);
  --cm-muted: #4b5563;
  --cm-surface: var(--dsw-alias-card-fill, var(--dsw-alias-background-main, #ffffff));
  --cm-quiet-surface: #f9fafc;
  --cm-soft: #edf1f7;
  --cm-border: #d0d7e2;
  --cm-divider: #e3e8f0;
  --cm-ctrl-border: #8b97a8;
  --cm-ctrl-hover: #5b6779;
  --cm-edge: #727e91;
  --cm-shadow-card: 0 1px 2px rgba(15, 23, 42, .04);
  --cm-focus: var(--dsw-focus-ring-color, #1d4ed8);
  --cm-link: #1e4ed8;
  --cm-action: #2563eb;
  --on-action: #ffffff;
  --cm-radius: var(--dsw-radius-lg, 12px);
  --cm-bar-0: #3b6cf6; --cm-bar-1: #6b8afd; --cm-bar-2: #8fa3c4; --cm-bar-3: #aebbd1; --cm-bar-4: #c7d0df; --cm-bar-5: #dce2ec;
  box-sizing: border-box; max-width: calc(var(--dsh-chat-content-width, 760px) + 32px); width: 100%; margin-inline: auto;
  padding: 18px 16px 32px; color: var(--cm-fg); color-scheme: inherit;
  font: inherit; font-size: 14px; line-height: 1.57; word-break: keep-all; container-type: inline-size;
  scrollbar-width: thin; scrollbar-color: var(--cm-edge) transparent; caret-color: var(--cm-link);
}
.dcm-view ::selection { background: color-mix(in srgb, var(--cm-action) 20%, transparent); color: inherit; }
@media (prefers-color-scheme: dark) {
  .dcm-view { --cm-fg: var(--dsw-alias-label-primary, #f0f2f6); --cm-muted: #b0b9c7;
    --cm-surface: var(--dsw-alias-card-fill, var(--dsw-alias-background-main, #22252c));
    --cm-quiet-surface: #1c1f26;
    --cm-soft: #2b303c;
    --cm-border: #3e4554; --cm-divider: #333946;
    --cm-ctrl-border: #768196; --cm-ctrl-hover: #9aa6bc; --cm-edge: #8692a8;
    --cm-shadow-card: 0 1px 2px rgba(0, 0, 0, .24);
    --cm-focus: var(--dsw-focus-ring-color, #93b4ff);
    --cm-link: #8db3ff; --cm-action: #7ba4ff; --on-action: #0b1530;
    --cm-bar-0: #7ba4ff; --cm-bar-1: #5a81d6; --cm-bar-2: #62728f; --cm-bar-3: #505c72; --cm-bar-4: #424b5d; --cm-bar-5: #363d4c; }
}
:is([data-theme="dark"], .dark) .dcm-view {
  --cm-fg: var(--dsw-alias-label-primary, #f0f2f6); --cm-muted: #b0b9c7;
  --cm-surface: var(--dsw-alias-card-fill, var(--dsw-alias-background-main, #22252c));
  --cm-quiet-surface: #1c1f26;
  --cm-soft: #2b303c;
  --cm-border: #3e4554; --cm-divider: #333946;
  --cm-ctrl-border: #768196; --cm-ctrl-hover: #9aa6bc; --cm-edge: #8692a8;
  --cm-shadow-card: 0 1px 2px rgba(0, 0, 0, .24);
  --cm-focus: var(--dsw-focus-ring-color, #93b4ff);
  --cm-link: #8db3ff; --cm-action: #7ba4ff; --on-action: #0b1530;
  --cm-bar-0: #7ba4ff; --cm-bar-1: #5a81d6; --cm-bar-2: #62728f; --cm-bar-3: #505c72; --cm-bar-4: #424b5d; --cm-bar-5: #363d4c;
}
:is([data-theme="light"], .light) .dcm-view {
  --cm-fg: var(--dsw-alias-label-primary, #181c23); --cm-muted: #4b5563;
  --cm-surface: var(--dsw-alias-card-fill, var(--dsw-alias-background-main, #ffffff));
  --cm-quiet-surface: #f9fafc;
  --cm-soft: #edf1f7;
  --cm-border: #d0d7e2; --cm-divider: #e3e8f0;
  --cm-ctrl-border: #8b97a8; --cm-ctrl-hover: #5b6779; --cm-edge: #727e91;
  --cm-shadow-card: 0 1px 2px rgba(15, 23, 42, .04);
  --cm-focus: var(--dsw-focus-ring-color, #1d4ed8);
  --cm-link: #1e4ed8; --cm-action: #2563eb; --on-action: #ffffff;
  --cm-bar-0: #3b6cf6; --cm-bar-1: #6b8afd; --cm-bar-2: #8fa3c4; --cm-bar-3: #aebbd1; --cm-bar-4: #c7d0df; --cm-bar-5: #dce2ec;
}
/* One hue, one meaning: wait = in progress or clickable, ok = the map read all code, warn = code may be missing,
   err = failed, idle = nothing to report. Refined warm-stone amber & soft semantic tints (>=7:1 ink contrast)
   with uniform 1px outer card framing and clean borderless tonal insets. Every fill carries an icon and words. */
.dcm-view {
  --cm-wait: #edf3ff; --on-wait: #1e40af;
  --cm-ok: #eaf6ee; --on-ok: #14532d;
  --cm-warn: #f8efe0; --on-warn: #6b3d0a;
  --cm-err: #fdeeed; --on-err: #991b1b;
  --cm-idle: #eef1f6; --on-idle: #384150;
}
@media (prefers-color-scheme: dark) {
  .dcm-view {
    --cm-wait: #1b2a4a; --on-wait: #9ec0ff;
    --cm-ok: #162f23; --on-ok: #80e2a7;
    --cm-warn: #312619; --on-warn: #ecc98e;
    --cm-err: #3c1d20; --on-err: #fda4a8;
    --cm-idle: #303540; --on-idle: #d7dde8;
  }
}
:is([data-theme="dark"], .dark) .dcm-view {
  --cm-wait: #1b2a4a; --on-wait: #9ec0ff;
  --cm-ok: #162f23; --on-ok: #80e2a7;
  --cm-warn: #312619; --on-warn: #ecc98e;
  --cm-err: #3c1d20; --on-err: #fda4a8;
  --cm-idle: #303540; --on-idle: #d7dde8;
}
:is([data-theme="light"], .light) .dcm-view {
  --cm-wait: #edf3ff; --on-wait: #1e40af;
  --cm-ok: #eaf6ee; --on-ok: #14532d;
  --cm-warn: #f8efe0; --on-warn: #6b3d0a;
  --cm-err: #fdeeed; --on-err: #991b1b;
  --cm-idle: #eef1f6; --on-idle: #384150;
}
.dcm-view [data-tone="wait"] { --tone: var(--cm-wait); --on-tone: var(--on-wait); }
.dcm-view [data-tone="ok"] { --tone: var(--cm-ok); --on-tone: var(--on-ok); }
.dcm-view [data-tone="warn"] { --tone: var(--cm-warn); --on-tone: var(--on-warn); }
.dcm-view [data-tone="err"] { --tone: var(--cm-err); --on-tone: var(--on-err); }
.dcm-view [data-tone="idle"] { --tone: var(--cm-idle); --on-tone: var(--on-idle); }
.dcm-view *, .dcm-view *::before { box-sizing: border-box; }
.dcm-view :is(button, a, input, select, summary) { scroll-margin-block: 88px; }
.dcm-view h2, .dcm-view h3, .dcm-view h4, .dcm-view p { margin: 0; }
.dcm-view h2 { font-size: 18px; line-height: 26px; font-weight: 600; letter-spacing: -.015em; }
.dcm-view h3 { font-size: 15px; line-height: 22px; font-weight: 600; letter-spacing: -.01em; }
.dcm-view p { text-wrap: pretty; max-width: 66ch; }
.dcm-view .dcm-muted { color: var(--cm-muted); font-size: 13px; line-height: 1.55; }
.dcm-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 12px; row-gap: 4px; align-items: center; margin-bottom: 14px; }
.dcm-head h2 { grid-column: 1; grid-row: 1; white-space: nowrap; }
.dcm-meta { display: flex; flex-wrap: wrap; gap: 6px 10px; grid-column: 1 / -1; grid-row: 2; align-items: center; min-width: 0; }
.dcm-repo { font-family: var(--dsh-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace); font-size: 12px; line-height: 18px;
  color: var(--cm-muted); font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dcm-actions { grid-column: 2; grid-row: 1; display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; align-items: center; gap: 6px; }
.dcm-actions > * { min-width: 0; }
.dcm-state { display: inline-flex; align-items: center; padding: 3px 10px 3px 8px; width: max-content; gap: 5px;
  border-radius: 999px; font-size: 12px; font-weight: 600; line-height: 18px; white-space: nowrap; font-variant-numeric: tabular-nums;
  color: var(--on-tone); background: var(--tone); }
.dcm-icon { display: inline-flex; flex: none; align-items: center; justify-content: center; width: var(--s, 24px); height: var(--s, 24px); color: inherit; }
.dcm-icon svg { display: block; width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
/* Bare semantic icon — no box-inside-box square container around the summary icon. */
.dcm-badge { width: 22px; height: 24px; color: var(--on-tone); }
.dcm-badge svg { width: 20px; height: 20px; }
.dcm-stack { display: grid; gap: 14px; align-items: start; }
.dcm-footer-bar, .dcm-status, .dcm-welcome { grid-column: 1 / -1; }
/* Layer 1: Hero answer surface — uniform 1px outer border matching all top-level cards. */
.dcm-summary { display: grid; grid-template-columns: 22px minmax(0, 1fr); column-gap: 12px; row-gap: 3px; align-items: start;
  padding: 15px 18px; background: var(--cm-surface); border: 1px solid var(--cm-border); border-radius: var(--cm-radius);
  box-shadow: var(--cm-shadow-card); }
.dcm-summary[data-slim] { padding: 13px 18px; grid-template-columns: 20px minmax(0, 1fr); column-gap: 10px; align-items: start; }
.dcm-summary[data-slim] .dcm-badge { width: 20px; height: 22px; }
.dcm-summary[data-slim] .dcm-badge svg { width: 18px; height: 18px; }
.dcm-summary[data-slim] h3 { font-size: 15px; line-height: 22px; }
.dcm-summary[data-tone="ok"] { border-color: color-mix(in srgb, var(--on-ok) 32%, var(--cm-border)); }
.dcm-summary[data-tone="warn"] { border-color: color-mix(in srgb, var(--on-warn) 32%, var(--cm-border)); }
.dcm-summary[data-tone="wait"] { border-color: color-mix(in srgb, var(--on-wait) 34%, var(--cm-border)); }
.dcm-summary[data-tone="err"] { border-color: color-mix(in srgb, var(--on-err) 38%, var(--cm-border)); }
.dcm-summary-icon { grid-row: 1 / span 4; }
.dcm-view .dcm-summary h3 { font-size: 16px; line-height: 24px; grid-column: 2; text-wrap: balance; }
.dcm-view .dcm-summary p { grid-column: 2; }
.dcm-view .dcm-summary p[data-tone] { color: var(--on-tone); background: var(--tone); font-size: 13px; font-weight: 600;
  margin-top: 8px; padding: 9px 12px; border-radius: 8px; max-width: none; }
/* Layer 2 (primary solid cards) vs Layer 3 (recessed solid utility cards) — crisp 1px outer cards, zero nested boxes inside. */
.dcm-card { display: grid; align-content: start; gap: 12px; min-width: 0; padding: 16px 18px;
  background: var(--cm-surface); border: 1px solid var(--cm-border); border-radius: var(--cm-radius);
  box-shadow: var(--cm-shadow-card); }
.dcm-card-quiet { background: var(--cm-quiet-surface); box-shadow: none; }
.dcm-welcome { padding: 18px 20px; }
.dcm-welcome[data-tone="err"] { border-color: color-mix(in srgb, var(--on-err) 38%, var(--cm-border)); }
.dcm-card-title { display: grid; gap: 2px; min-width: 0; padding-bottom: 10px; border-bottom: 1px solid var(--cm-divider); }
.dcm-card-title:last-child { padding-bottom: 0; border-bottom: 0; }
.dcm-card-title h3 { white-space: nowrap; }
.dcm-panel { padding: 4px 14px; border-radius: 10px; background: var(--cm-soft); }
.dcm-view .dcm-button, .dcm-view .dcm-link {
  display: inline-flex; font: inherit; font-size: 13px; font-weight: 600; line-height: 20px; white-space: nowrap;
  align-items: center; justify-content: center; min-width: 44px; min-height: 44px; padding: 0 14px;
  background: var(--cm-surface); color: var(--cm-fg); border: 1px solid var(--cm-ctrl-border);
  border-radius: 8px; cursor: pointer; text-decoration: none;
  transition: background-color 160ms ease-out, border-color 160ms ease-out, color 160ms ease-out;
}
.dcm-view .dcm-button:hover, .dcm-view .dcm-link:hover { background: var(--cm-soft); border-color: var(--cm-ctrl-hover); }
.dcm-view .dcm-button:disabled { opacity: .55; cursor: default; }
.dcm-view .dcm-tint { background: var(--cm-wait); color: var(--on-wait); border-color: color-mix(in srgb, var(--on-wait) 42%, transparent); }
.dcm-view .dcm-tint:hover { background: color-mix(in srgb, var(--on-wait) 10%, var(--cm-wait)); border-color: var(--on-wait); }
.dcm-view .dcm-ghost { background: var(--cm-surface); color: var(--cm-fg); border-color: var(--cm-ctrl-border); }
.dcm-view .dcm-ghost:hover { background: var(--cm-soft); border-color: var(--cm-ctrl-hover); }
.dcm-view .dcm-primary { color: var(--on-action); background: var(--cm-action); border-color: var(--cm-action); }
.dcm-view .dcm-primary:hover { background: var(--cm-action); border-color: var(--cm-action); filter: brightness(1.06); }
.dcm-view :is(button, input, select, a, summary):focus-visible {
  outline: 2px solid var(--cm-focus); outline-offset: 2px; box-shadow: 0 0 0 2px var(--cm-surface);
}
.dcm-form { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items: center; }
.dcm-form label { grid-column: 1 / -1; font-size: 13px; font-weight: 600; }
.dcm-view input, .dcm-view select { font: inherit; font-size: 16px; color: var(--cm-fg); min-width: 0; width: 100%;
  min-height: 44px; padding: 8px 12px; border: 1px solid var(--cm-edge); border-radius: 8px; background: var(--cm-surface); }
.dcm-view input::placeholder { color: var(--cm-muted); opacity: 1; }
/* Clean borderless proportional bar + clear tonal 3-col architecture tiles (no inner borders). */
.dcm-bar { display: flex; gap: 3px; height: 6px; border-radius: 999px; overflow: hidden; margin-bottom: 4px; }
.dcm-bar-seg { min-width: 4px; border-radius: 2px; }
.dcm-area-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
@container (max-width: 540px) { .dcm-area-list { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container (max-width: 360px) { .dcm-area-list { grid-template-columns: minmax(0, 1fr); } }
.dcm-area { display: grid; gap: 2px; padding: 10px 12px; background: var(--cm-soft); border-radius: 10px; min-width: 0; }
.dcm-area-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-width: 0; }
.dcm-area-title { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
.dcm-area-dot { width: 7px; height: 7px; border-radius: 50%; flex: none; }
.dcm-area-path { font-size: 13px; font-weight: 600; color: var(--cm-fg); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dcm-area-count { font-size: 12px; color: var(--cm-muted); white-space: nowrap; font-variant-numeric: tabular-nums; }
.dcm-subhead { font-size: 12px; line-height: 18px; font-weight: 600; color: var(--cm-muted); margin-top: 2px; }
.dcm-outline { margin-top: 4px; padding: 12px 14px; background: var(--cm-soft); border-radius: 10px; display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; gap: 8px; }
.dcm-outline-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-width: 0; }
.dcm-mem-list { list-style: none; margin: 0; padding: 0; display: grid; }
.dcm-mem-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 8px 12px; padding: 10px 0; border-top: 1px solid var(--cm-divider); }
.dcm-mem-row:first-child { border-top: 0; padding-top: 4px; }
.dcm-mem-body { display: grid; gap: 4px; min-width: 0; }
.dcm-mem-kind { display: inline-flex; align-items: center; gap: 5px; width: max-content; padding: 2px 9px 2px 7px; border-radius: 999px;
  font-size: 12px; font-weight: 600; line-height: 18px; color: var(--on-tone); background: var(--tone);
  border: 1px solid color-mix(in srgb, var(--on-tone) 18%, transparent); }
.dcm-mem-form { display: grid; gap: 10px; padding: 8px 0 4px; }
.dcm-mem-fields { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 8px; }
@container (max-width: 480px) { .dcm-mem-fields { grid-template-columns: minmax(0, 1fr); } }
.dcm-list { list-style: none; display: grid; margin: 0; padding: 0; gap: 0; }
.dcm-list li { min-width: 0; padding: 10px 0; display: grid; grid-template-columns: minmax(0, 1fr) auto;
  align-items: center; gap: 6px 12px; border-top: 1px solid var(--cm-divider); }
.dcm-list li:first-child { border-top: 0; padding-top: 6px; }
@container (max-width: 340px) {
  .dcm-list li { grid-template-columns: minmax(0, 1fr); }
  .dcm-list li > .dcm-actions { grid-column: 1; grid-row: auto; justify-self: start; }
  .dcm-list li > .dcm-button { justify-self: start; }
}
.dcm-evidence { display: grid; min-width: 0; gap: 2px; }
.dcm-symbol { font-size: 14px; font-weight: 600; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.dcm-assist-label { font-size: 13px; font-weight: 600; color: var(--cm-fg); line-height: 1.45; }
/* A file shows its name first and its folder second: the name is what the eye looks for. */
.dcm-path { display: grid; gap: 1px; min-width: 0; text-align: start; }
.dcm-view code { display: block; min-width: 0; font-family: var(--dsh-font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, monospace); line-height: 1.45; overflow-wrap: anywhere; word-break: normal; }
.dcm-name { font-size: 13px; font-weight: 600; color: var(--cm-fg); }
.dcm-dir { font-size: 12px; color: var(--cm-muted); }
.dcm-details { display: flex; flex-direction: column; gap: 6px; margin-top: 0; }
.dcm-details:empty { display: none; }
.dcm-details h4 { font-size: 12px; line-height: 18px; font-weight: 600; color: var(--cm-muted); margin-bottom: 2px; }
.dcm-all { border-top: 1px solid var(--cm-divider); }
.dcm-card-title + .dcm-all, .dcm-card-title + .dcm-details:empty + .dcm-all { border-top: 0; }
.dcm-view summary { display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 8px 0; cursor: pointer; list-style: none;
  color: var(--cm-fg); font-size: 14px; font-weight: 600; }
.dcm-view summary::-webkit-details-marker { display: none; }
.dcm-view summary::before { content: ''; flex: none; width: 7px; height: 7px; margin-inline: 3px 4px; border-right: 2px solid var(--cm-fg); border-bottom: 2px solid var(--cm-fg);
  transform: rotate(-45deg); transition: transform 160ms ease-out; }
.dcm-view details[open] > summary::before { transform: rotate(45deg); }
.dcm-view summary small { margin-inline-start: auto; font-size: 12px; font-weight: 400; color: var(--cm-muted); text-align: end; text-wrap: balance; }
@container (max-width: 520px) {
  .dcm-view summary { flex-wrap: wrap; row-gap: 0; }
  .dcm-view summary small { flex: 1 0 calc(100% - 24px); margin-inline-start: 24px; margin-top: -6px; padding-bottom: 6px; text-align: start; }
}
.dcm-all[open] summary { margin-bottom: 4px; }
.dcm-view summary:focus-visible { border-radius: 6px; }
.dcm-status:empty { position: absolute; width: 1px; height: 1px; overflow: hidden; }
.dcm-welcome .dcm-button, .dcm-welcome .dcm-link { justify-self: start; }
.dcm-gaps { display: grid; margin: 0; padding: 0; list-style: none; }
.dcm-gap { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 16px; align-items: center; padding: 9px 0;
  border-top: 1px solid var(--cm-divider); font-size: 14px; line-height: 1.5; }
.dcm-gap:first-child { border-top: 0; padding-top: 6px; }
.dcm-gap strong { font-weight: 600; text-align: end; font-size: 13px; }
/* Calm rows stay muted text; warn rows wear the warm-stone amber pill with high-contrast ink. */
.dcm-gap[data-tone="warn"] strong { min-width: 2.6em; padding: 2px 10px; border-radius: 999px; text-align: center; color: var(--on-tone); background: var(--tone);
  border: 1px solid color-mix(in srgb, var(--on-tone) 18%, transparent); }
.dcm-gap[data-tone="idle"] strong { color: var(--cm-muted); }
@container (max-width: 520px) {
  .dcm-gap { grid-template-columns: minmax(0, 1fr); gap: 6px; }
  .dcm-gap strong { text-align: start; justify-self: start; }
}
.dcm-gap > div { display: grid; gap: 2px; min-width: 0; }
.dcm-gap > div > span { font-weight: 500; color: var(--cm-fg); }
.dcm-gapfiles { grid-column: 1 / -1; }
.dcm-gapfiles summary { min-height: 44px; padding: 4px 0; font-size: 13px; font-weight: 500; line-height: 20px; color: var(--cm-link); }
.dcm-gapfiles summary::before { border-color: var(--cm-link); }
.dcm-gapfiles[open] { padding-bottom: 6px; }
.dcm-gap small { display: block; font-size: 12px; line-height: 1.5; color: var(--cm-muted); font-weight: 400; text-wrap: balance; }
.dcm-gap-title { font-size: 12px; line-height: 18px; font-weight: 600; color: var(--cm-muted); margin-bottom: 4px; }
.dcm-view .dcm-footnote { padding: 10px 12px; border-radius: 8px; background: var(--cm-soft); font-size: 12px; line-height: 1.55; max-width: none; width: 100%; }
.dcm-files { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.dcm-changed-files .dcm-files, .dcm-gapfiles .dcm-files { grid-template-columns: repeat(2, minmax(0, 1fr)); }
@container (max-width: 480px) { .dcm-changed-files .dcm-files, .dcm-gapfiles .dcm-files { grid-template-columns: minmax(0, 1fr); } }
.dcm-view .dcm-file { display: flex; align-items: center; width: 100%; max-width: 100%; text-align: start; font: inherit; padding: 4px 0; margin: 0; min-height: 44px;
  background: none; border: 0; cursor: pointer; color: var(--cm-link); transition: background-color 160ms ease-out; }
.dcm-view .dcm-changed-files .dcm-file { padding: 8px 12px; border-radius: 8px; background: var(--cm-soft); }
.dcm-view .dcm-changed-files .dcm-file:hover { background: color-mix(in srgb, var(--cm-fg) 6%, var(--cm-soft)); }
.dcm-view .dcm-gapfiles .dcm-file { padding: 8px 12px; border-radius: 8px; background: var(--cm-surface); }
.dcm-view .dcm-gapfiles .dcm-file:hover { background: color-mix(in srgb, var(--cm-fg) 5%, var(--cm-surface)); }
.dcm-view .dcm-file .dcm-name { color: var(--cm-link); text-decoration: underline; text-decoration-color: transparent; text-underline-offset: 3px;
  transition: text-decoration-color 160ms ease-out; }
.dcm-view .dcm-file:hover .dcm-name { text-decoration-color: currentColor; }
.dcm-more { margin-top: 6px; }
.dcm-quietbox { border-top: 1px solid var(--cm-divider); margin-top: 2px; }
.dcm-search { background: var(--cm-quiet-surface); border: 1px solid var(--cm-border); border-radius: var(--cm-radius); padding: 2px 18px; }
.dcm-search > div { display: grid; gap: 14px; padding: 4px 0 14px; }
.dcm-footer-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; padding-inline: 2px; }
.dcm-footer { font-size: 12px; font-variant-numeric: tabular-nums; }
.dcm-quiet { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; min-width: 44px;
  padding: 0 8px; margin-inline-end: -8px; font: inherit; font-size: 13px; line-height: 20px; color: var(--cm-muted);
  background: none; border: 0; border-radius: 6px; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
.dcm-quiet:hover { color: var(--cm-fg); }
.dcm-quiet:disabled { opacity: .62; cursor: default; }
@media (prefers-reduced-motion: reduce) { .dcm-view * { transition: none !important; } }
@media (max-width: 470px) {
  .dcm-head { column-gap: 8px; }
  .dcm-view .dcm-actions .dcm-button { padding-inline: 10px; }
  .dcm-card, .dcm-summary { padding: 14px 14px; }
  .dcm-panel { padding: 4px 12px; }
  .dcm-search { padding: 2px 14px; }
}
`
    const ROUTE = '/api/dsh-code-map'
    const RELEASES = 'https://github.com/DeusData/codebase-memory-mcp/releases/tag/v0.12.1'
    const FOCUS_NOTE = {
      'no-identifier': '최근 코딩 요청에 함수나 파일 이름이 없어서 위치를 자동으로 붙이지 않았어요. 여기서 직접 찾아 보세요.',
      'no-match': '최근 코딩 요청의 이름과 맞는 위치를 지도에서 찾지 못했어요. 여기서 다른 이름으로 찾아 보세요.',
    }

    function Button({ children, primary, tint, ghost, ...props }) {
      return h('button', { type: 'button', className: 'dcm-button' + (primary ? ' dcm-primary' : tint ? ' dcm-tint' : ghost ? ' dcm-ghost' : ''), ...props }, children)
    }

    function PathText({ value, file = value, onOpen, line }) {
      const cut = value.lastIndexOf('/')
      const dir = value.slice(0, cut + 1)
      const folders = dir ? dir.split('/').slice(0, -1).flatMap((part, index) => [part, '/', h('wbr', { key: index })]) : []
      const body = h('span', { className: 'dcm-path' },
        h('code', { className: 'dcm-name' }, value.slice(cut + 1)),
        dir && h('code', { className: 'dcm-dir' }, folders))
      if (!onOpen) return body
      return h('button', { type: 'button', className: 'dcm-file', 'data-qa-multiline': '', onClick: () => onOpen(file, line),
        'aria-label': '오른쪽 사이드바에서 열기 · ' + value }, body)
    }

    // A repository-relative path becomes the address DSH's own file menu opens
    // in the right sidebar: relative to the session folder, or absolute when
    // the file lies outside it.
    const encodeSegment = segment => encodeURIComponent(segment).replace(/%3A/gi, ':')
    function fileAddress(sessionId, cwd, root, file) {
      const absolute = root ? root.replace(/\/+$/, '') + '/' + file.replace(/^(?:\.?\/)+/, '') : file
      const base = cwd ? cwd.replace(/\/+$/, '') : ''
      const path = base && absolute.startsWith(base + '/') ? absolute.slice(base.length + 1) : absolute
      return 'dsh-resource://file/session/' + encodeSegment(sessionId) + '/' + path.split('/').map(encodeSegment).join('/')
    }

    // One icon per tone, so a state is never told apart by color alone.
    const ICONS = {
      wait: [['circle', { cx: 12, cy: 12, r: 10 }], ['path', { d: 'M12 6v6l4 2' }]],
      ok: [['circle', { cx: 12, cy: 12, r: 10 }], ['path', { d: 'M8 12.5l2.7 2.7L16 9.5' }]],
      warn: [['path', { d: 'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z' }],
        ['path', { d: 'M12 9v4' }], ['path', { d: 'M12 17h.01' }]],
      err: [['circle', { cx: 12, cy: 12, r: 10 }], ['path', { d: 'M9 9l6 6M15 9l-6 6' }]],
      idle: [['circle', { cx: 12, cy: 12, r: 10 }], ['path', { d: 'M12 16v-4' }], ['path', { d: 'M12 8h.01' }]],
    }

    function Icon({ tone, size, badge, className = '' }) {
      return h('span', { className: 'dcm-icon ' + (badge ? 'dcm-badge ' : '') + className, 'data-tone': tone, 'aria-hidden': 'true',
        style: { '--s': size + 'px', ...(badge && { '--b': badge + 'px' }) } },
        h('svg', { viewBox: '0 0 24 24', focusable: 'false' }, ICONS[tone].map(([tag, props], index) => h(tag, { key: index, ...props }))))
    }

    function amount(value) {
      if (value === null || value === undefined) return '확인 안 됨'
      return value === 0 ? '없음' : value + '개'
    }

    // The numbers say how much of the repository the map could not read, so
    // they are listed even at zero: a short result is not mistaken for a full one.
    // Files that might be code are told apart from prose, settings and media, so a
    // warning means something worth a look. `state` is none, some or unknown.
    function gapsOf(coverage) {
      if (!coverage) return { state: 'unknown', look: [], quiet: [] }
      const map = coverage.unmapped
      const look = []
      const quiet = []
      if (map) {
        const hint = map.lookTop?.length ? '주로 ' + map.lookTop.map(item => item.ext + ' ' + item.files + '개').join(', ') : ''
        look.push({ label: '지도에 없는 코드·알 수 없는 파일', value: map.look, hint,
          files: Array.isArray(map.lookFiles) ? { files: map.lookFiles.map(file => ({ file })), more: map.look > map.lookFiles.length } : null })
        quiet.push({ label: '테스트 파일', short: '테스트', value: map.tests,
          hint: '지도가 건너뛴 폴더라서 테스트가 부르는 곳은 안 나와요.' })
        quiet.push({ label: '문서·설정·이미지 등', short: '문서·설정·이미지', value: map.quiet, hint: '코드가 아니라서 지도 대상이 아니에요.' })
      } else {
        // The survey failed (null) or an older code map sent only the engine's counts.
        look.push({ label: '지도에 넣지 못한 파일', value: map === null ? null : coverage.notIndexed })
        const formats = coverage.unknownFormats
        if (formats !== undefined) {
          const list = Array.isArray(formats) ? formats : null
          const text = list === null ? '' : list.slice(0, 3).map(item => item.ext + ' ' + item.files + '개').join(', ') +
            (list.length > 3 ? ' 외 ' + (list.length - 3) + '종' : '')
          look.push({ label: '형식을 몰라 건너뛴 파일', value: list === null ? null : list.length, text })
        }
      }
      look.push({ label: '일부만 읽은 파일', value: coverage.partial, hint: '파일 안 일부 줄을 못 읽었어요. 그 줄의 함수와 호출은 빠질 수 있어요.', files: coverage.partialFiles })
      look.push({ label: '읽지 못한 파일', value: coverage.unusable, hint: '파일 대부분을 못 읽었어요. 직접 열어서 확인해 주세요.', files: coverage.unusableFiles })
      const unknown = look.some(row => row.value === null || row.value === undefined)
      const some = look.some(row => row.value > 0)
      return { state: unknown ? 'unknown' : some ? 'some' : 'none', look, quiet }
    }

    // Whether the map read all the code, for the pill and the headline together.
    function readState(data) {
      const gaps = gapsOf(data.coverage).state
      return gaps === 'some' || data.partial ? 'some' : gaps
    }

    function GapRow({ row, calm, onOpen }) {
      const unknown = row.value === null || row.value === undefined
      const tone = !calm && (unknown || row.value > 0) ? 'warn' : 'idle'
      const listed = row.files?.files ?? []
      return h('li', { className: 'dcm-gap', 'data-tone': tone },
        h('div', null, h('span', null, row.label), (calm || unknown || row.value > 0) && (row.hint || row.text) && h('small', null, row.hint || row.text)),
        h('strong', null, amount(row.value)),
        listed.length > 0 && h('details', { className: 'dcm-gapfiles' },
          h('summary', null, '파일 ' + listed.length + '개 보기' + (row.files.more ? ' (일부)' : '')),
          h('ul', { className: 'dcm-files' }, listed.map(item => h('li', { key: item.file },
            h(PathText, { value: item.file + (item.line ? ':' + item.line : ''), file: item.file, line: item.line, onOpen })))),
          row.files.more && h('p', { className: 'dcm-muted' }, '목록이 길어서 ' + listed.length + '개까지만 보여요.')))
    }

    function Coverage({ coverage, onOpen }) {
      if (!coverage) return null
      const { look, quiet, state } = gapsOf(coverage)
      return h('section', { className: 'dcm-card dcm-card-quiet' },
        h('div', { className: 'dcm-card-title' },
          h('h3', null, '지도가 못 읽은 범위'),
          h('p', { className: 'dcm-muted' }, state === 'none' ? '코드는 모두 지도에 들어 있어요.'
            : '“확인이 필요한 범위”의 파일은 위 결과에서 빠질 수 있어요. ' + (onOpen ? '파일 이름을 눌러 직접 확인해 주세요.' : '직접 확인해 주세요.'))),
        h('div', null,
          h('h4', { className: 'dcm-gap-title' }, '확인이 필요한 범위'),
          h('div', { className: 'dcm-panel' },
            h('ul', { className: 'dcm-gaps', 'aria-label': '지도에서 읽지 못한 코드 범위' }, look.map(row => h(GapRow, { key: row.label, row, onOpen }))))),
        !!quiet.length && h('details', { className: 'dcm-quietbox' },
          h('summary', null, h('span', null, '지도 대상이 아닌 파일'), ' ',
            h('small', null, quiet.map(row => row.short + ' ' + amount(row.value)).join(' · '))),
          h('ul', { className: 'dcm-gaps', 'aria-label': '지도 대상이 아닌 파일' }, quiet.map(row => h(GapRow, { key: row.label, row, calm: true, onOpen })))),
        h('p', { className: 'dcm-muted dcm-footnote' },
          '지도에 없는 파일이나 실행할 때만 이어지는 호출은 쓰는 곳에 나오지 않아요. 안 나온다고 쓰는 곳이 없다는 뜻은 아니에요.'))
    }

    // The pill and the headline speak for the same thing: did the map read all the code.
    function pillOf(data) {
      switch (data.state) {
        case 'loading': return { tone: 'idle', text: '불러오는 중' }
        case 'off': return { tone: 'idle', text: '꺼짐' }
        case 'no-repo': return { tone: 'idle', text: '저장소 없음' }
        case 'indexing': return { tone: 'wait', text: '읽는 중' }
        case 'engine-missing': return { tone: 'err', text: '분석 도구 필요' }
        case 'analysis-failed': return { tone: 'err', text: '다시 확인 필요' }
        case 'unavailable': return { tone: 'err', text: '연결 확인 필요' }
        default: {
          const read = readState(data)
          return read === 'none' ? { tone: 'ok', text: '코드를 모두 읽었어요' }
            : read === 'some' ? { tone: 'warn', text: '코드 일부를 못 읽었어요' }
              : { tone: 'warn', text: '읽은 범위를 확인 못 했어요' }
        }
      }
    }

    function assistLineOf(assists) {
      if (!assists) return ''
      const total = (assists.promptHints ?? 0) + (assists.memoryHints ?? 0) + (assists.toolNotes ?? 0) + (assists.toolCalls ?? 0)
      if (!total) return ''
      return '이번 대화에서 AI에게 코드 위치·메모를 ' + total + '번 알려 줬어요.'
    }

    function summaryOf(data) {
      const result = data.requestImpact
      // Re-reading the map after a turn must not hide what that turn just changed.
      const reading = data.state === 'indexing'
      if (data.state === 'loading' || (reading && !result)) {
        return { tone: 'wait', title: '지도를 읽는 중이에요', lines: ['끝나면 프로젝트 구조와 이번 요청에서 바뀐 곳을 알려 드려요.'] }
      }
      const read = readState(data)
      const lines = []
      let tone = 'idle'
      let title
      let checked = false
      if (!result) {
        title = '아직 이번 요청에서 바뀐 게 없어요'
        lines.push('아래에서 프로젝트 구조를 살펴보거나, 코딩을 요청해 보세요.')
      } else if (result.status === 'pending') {
        tone = 'wait'
        title = '이번 요청에서 바뀐 곳을 확인하고 있어요'
      } else if (result.status === 'unavailable') {
        tone = 'warn'
        title = '이번 요청에서 바뀐 곳을 확인하지 못했어요'
      } else if (result.files.length) {
        checked = true
        title = '이번 요청에서 파일 ' + result.files.length + '개를 고쳤어요'
        lines.push(result.analyzing ? '영향 줄 수 있는 곳을 확인하고 있어요.'
          : result.candidates.length ? '영향 줄 수 있는 곳이 ' + result.candidates.length + '곳 있어요.'
            : '지도에서 영향 줄 수 있는 곳을 찾지 못했어요.')
        if (result.partial) lines.push('일부 파일의 연결은 확인하지 못했어요.')
      } else {
        title = result.partial ? '확인할 수 있는 범위에서는 바뀐 파일을 찾지 못했어요' : '이번 요청에서 바뀐 파일이 없어요'
        if (result.partial) tone = 'warn'
      }
      if (reading) {
        tone = 'wait'
        lines.push('지도를 다시 읽고 있어요. 끝나면 이어진 곳을 다시 확인해요.')
      }
      const assistLine = assistLineOf(data.assists)
      if (assistLine) lines.push(assistLine)
      let warning = null
      if (checked && !reading) {
        // Green only says the map read all the code; it never says the change is right.
        if (read === 'none' && !result.partial) { tone = 'ok'; lines.push('지도가 코드를 모두 읽었어요.') } else tone = 'warn'
        if (read === 'some') warning = '지도가 읽지 못한 코드가 있어서 빠진 곳이 있을 수 있어요. 아래를 확인해 주세요.'
        else if (read === 'unknown') warning = '지도가 읽지 못한 범위를 확인하지 못했어요. 빠진 곳이 있을 수 있어요.'
      }
      return { tone, title, lines, warning }
    }

    function Summary({ data }) {
      const { tone, title, lines, warning } = summaryOf(data)
      const slim = tone === 'idle' && !warning && lines.length <= 1
      return h('section', { className: 'dcm-summary', 'data-slim': slim ? '' : undefined, 'data-tone': tone, 'aria-live': 'polite', 'aria-label': '이번 요청 결과' },
        h(Icon, { tone, size: slim ? 16 : 18, badge: slim ? 32 : 36, className: 'dcm-summary-icon' }),
        h('h3', { 'data-qa-multiline': '' }, title),
        lines.map(line => h('p', { key: line, className: 'dcm-muted' }, line)),
        warning && h('p', { 'data-tone': 'warn' }, warning))
    }

    function CallersResult({ callers, onOpen }) {
      const shown = callers.candidates.length
      const total = Number.isSafeInteger(callers.total) ? callers.total : null
      return h('div', { className: 'dcm-details', 'aria-live': 'polite' },
        h('h4', { className: 'dcm-symbol', title: callers.name }, callers.name + ' 쓰는 곳'),
        shown ? h(LocationList, { rows: callers.candidates, onOpen })
          : h('p', { className: 'dcm-muted' }, total === 0
            ? '지도에서 쓰는 곳을 찾지 못했어요. 확인 안 됨과는 달라서, 읽지 못한 범위를 함께 봐 주세요.'
            : total ? '쓰는 곳이 ' + total + '곳 있지만 위치를 표시하지 못했어요.' : '지도에서 확인된 쓰는 곳을 표시할 수 없어요.'),
        total > shown && shown > 0 && h('p', { className: 'dcm-muted' }, '쓰는 곳 ' + total + '곳 중 ' + shown + '곳만 보여요.'))
    }

    const KIND_LABEL = { Function: '함수', Method: '메서드', Class: '클래스', Interface: '인터페이스', Type: '타입', Enum: '열거형',
      Variable: '변수', Constant: '상수', Field: '필드', Property: '속성', Module: '모듈', File: '파일' }
    const linesOf = sym => !sym.line ? '' : sym.line + (sym.endLine && sym.endLine !== sym.line ? '~' + sym.endLine : '') + '번째 줄'

    function OutlineBox({ outline, onOpen, onClose }) {
      if (!outline) return null
      return h('div', { className: 'dcm-outline', 'aria-live': 'polite' },
        h('div', { className: 'dcm-outline-head' },
          h('h4', { className: 'dcm-symbol' }, '함수 목차'),
          h(Button, { ghost: true, onClick: onClose }, '닫기')),
        // The file sits on its own row: beside the button a long path would be cut or push the button off centre.
        h(PathText, { value: outline.file, onOpen }),
        outline.symbols.length
          ? h('ul', { className: 'dcm-list' }, outline.symbols.map((sym, idx) => h('li', { key: sym.id + '-' + idx },
            h('div', { className: 'dcm-evidence' },
              h('strong', { className: 'dcm-symbol', title: sym.name }, sym.name),
              h('span', { className: 'dcm-muted' }, [KIND_LABEL[sym.kind] ?? '정의', linesOf(sym)].filter(Boolean).join(' · '))),
            onOpen && sym.line && h(Button, { onClick: () => onOpen(outline.file, sym.line),
              'aria-label': sym.name + ' 줄 열기' }, '열기'))))
          : h('p', { className: 'dcm-muted' }, '이 파일에서 추출된 함수 목차가 없어요.'))
    }

    function Overview({ overview, ready, busy, outline, onOutline, onCloseOutline, onOpen }) {
      const hasAreas = Boolean(overview?.areas?.length)
      const hasHubs = Boolean(overview?.hubs?.length)
      const areaTotal = hasAreas ? overview.areas.reduce((sum, a) => sum + (a.files || 0), 0) : 0
      return h('section', { className: 'dcm-card' },
        h('div', { className: 'dcm-card-title' },
          h('h3', null, '프로젝트 한눈에 보기'),
          h('p', { className: 'dcm-muted' }, overview?.summary || '이 저장소의 주요 영역과 많이 쓰이는 중심 파일을 정리해 보여 줘요.')),
        !overview
          ? h('p', { className: 'dcm-muted' }, '지도를 다 읽으면 주요 영역과 중심 파일이 여기에 정리돼요.')
          : h(React.Fragment, null,
            hasAreas && h('div', { className: 'dcm-details' },
              h('h4', { className: 'dcm-subhead' }, '주요 영역' + (overview.totalFiles ? ' · 파일 ' + overview.totalFiles + '개' : '')),
              areaTotal > 0 && h('div', { className: 'dcm-bar', 'aria-hidden': 'true' },
                overview.areas.map((area, i) => h('span', { key: area.path, className: 'dcm-bar-seg',
                  style: { flexGrow: Math.max(1, area.files || 1), background: 'var(--cm-bar-' + Math.min(i, 5) + ')' } }))),
              h('ul', { className: 'dcm-area-list' }, overview.areas.map((area, i) => h('li', { key: area.path, className: 'dcm-area' },
                h('div', { className: 'dcm-area-head' },
                  h('span', { className: 'dcm-area-title' },
                    h('span', { className: 'dcm-area-dot', 'aria-hidden': 'true', style: { background: 'var(--cm-bar-' + Math.min(i, 5) + ')' } }),
                    h('code', { className: 'dcm-area-path', title: area.path }, area.path === '.' ? '저장소 맨 위' : area.path + '/')),
                  h('span', { className: 'dcm-area-count' }, area.files + '개')),
                h('span', { className: 'dcm-muted' }, area.role))))),
            hasHubs && h('div', { className: 'dcm-details' },
              h('h4', { className: 'dcm-subhead' }, '자주 쓰이는 중심 파일'),
              h('div', { className: 'dcm-panel' },
                h('ul', { className: 'dcm-list' }, overview.hubs.map(hub => h('li', { key: hub.file },
                  h('div', { className: 'dcm-evidence' },
                    h('strong', { className: 'dcm-symbol', title: hub.name }, hub.name + (hub.refs ? ' · 참조 ' + hub.refs + '곳' : '')),
                    h(PathText, { value: hub.file + (hub.line ? ':' + hub.line : ''), file: hub.file, line: hub.line, onOpen })),
                  ready && onOutline && h(Button, { onClick: () => onOutline(hub.file), disabled: busy,
                    'aria-label': hub.file + ' 목차 보기' }, '목차 보기')))))),
            h(OutlineBox, { outline, onOpen, onClose: onCloseOutline })))
    }

    const MEMORY_KIND = {
      caution: { label: '주의점', tone: 'warn' },
      decision: { label: '결정', tone: 'wait' },
      fact: { label: '사실', tone: 'idle' },
    }

    function Memories({ memories = [], busy, notice, onAdd, onRemove }) {
      const [kind, setKind] = useState('caution')
      const [text, setText] = useState('')
      const [fileHint, setFileHint] = useState('')
      const kindId = useId()
      const textId = useId()
      const fileId = useId()
      async function submit(event) {
        event.preventDefault()
        if (!text.trim()) return
        const files = fileHint.split(',').map(s => s.trim()).filter(Boolean)
        const ok = await onAdd({ kind, text: text.trim(), files })
        if (ok) { setText(''); setFileHint('') }
      }
      return h('section', { className: 'dcm-card dcm-card-quiet' },
        h('div', { className: 'dcm-card-title' },
          h('h3', null, '프로젝트 기억과 주의점'),
          h('p', { className: 'dcm-muted' }, '여기에 남긴 결정과 주의점은 다음 작업에서도 AI가 참고해요. 이 컴퓨터에만 저장돼요.')),
        memories.length
          ? h('ul', { className: 'dcm-mem-list' }, memories.map(item => {
            const meta = MEMORY_KIND[item.kind] ?? MEMORY_KIND.fact
            return h('li', { key: item.id, className: 'dcm-mem-row' },
              h('div', { className: 'dcm-mem-body' },
                h('span', { className: 'dcm-mem-kind', 'data-tone': meta.tone }, h(Icon, { tone: meta.tone, size: 13 }), meta.label),
                h('p', null, item.text),
                !!item.files?.length && h('span', { className: 'dcm-muted' }, '관련 파일: ' + item.files.join(', '))),
              h(Button, { ghost: true, onClick: () => onRemove(item.id), disabled: busy, 'aria-label': '기억 지우기 · ' + item.text.slice(0, 20) }, '지우기'))
          }))
          : h('p', { className: 'dcm-muted' }, '아직 저장된 기억이 없어요. AI에게 기억해 달라고 하거나 아래에서 직접 추가할 수 있어요.'),
        h('details', { className: 'dcm-all' },
          h('summary', null, '기억 직접 추가하기'),
          h('form', { className: 'dcm-mem-form', onSubmit: submit },
            h('div', { className: 'dcm-mem-fields' },
              h('div', null,
                h('label', { htmlFor: kindId, className: 'dcm-muted' }, '종류'),
                h('select', { id: kindId, value: kind, onChange: event => setKind(event.target.value) },
                  h('option', { value: 'caution' }, '주의점'),
                  h('option', { value: 'decision' }, '결정'),
                  h('option', { value: 'fact' }, '사실'))),
              h('div', null,
                h('label', { htmlFor: fileId, className: 'dcm-muted' }, '관련 파일 (선택)'),
                h('input', { id: fileId, type: 'text', value: fileHint, onChange: event => setFileHint(event.target.value),
                  placeholder: '예시 · src/auth.js', maxLength: 300 }))),
            h('label', { htmlFor: textId, className: 'dcm-muted' }, '기억할 내용'),
            h('input', { id: textId, type: 'text', value: text, onChange: event => setText(event.target.value),
              placeholder: '예시 · 로그인 검증 규칙은 임의로 바꾸지 마세요', maxLength: 400 }),
            h(Button, { primary: true, type: 'submit', disabled: busy || !text.trim() }, '기억하기'))),
        // Right under the form and the list, so a refused note is seen where it was typed.
        h('p', { className: 'dcm-muted dcm-status dcm-mem-status', role: 'status' }, notice))
    }

    function LocationList({ rows, onCallers, onOutline, onDraft, busy, onOpen }) {
      return h('ul', { className: 'dcm-list' }, rows.map(row => {
        const location = row.file + (row.line ? ':' + row.line : '')
        const traceable = onCallers && (row.kind === 'Function' || row.kind === 'Method')
        return h('li', { key: row.id ?? location },
          h('div', { className: 'dcm-evidence' },
            h('strong', { className: 'dcm-symbol', title: row.name }, row.name),
            h(PathText, { value: location, file: row.file, line: row.line, onOpen }),
            row.hop && h('span', { className: 'dcm-muted' }, row.hop === 1 ? '직접 사용' : '한 곳을 거쳐 연결')),
          (traceable || onOutline || onDraft) && h('div', { className: 'dcm-actions' },
            traceable && h(Button, { onClick: () => onCallers(row), disabled: busy,
              'aria-label': row.name + ' 쓰는 곳 찾기' }, '쓰는 곳'),
            onOutline && row.file && h(Button, { onClick: () => onOutline(row.file), disabled: busy,
              'aria-label': row.file + ' 목차 보기' }, '목차'),
            onDraft && h(Button, { tint: true, onClick: () => onDraft(row),
              'aria-label': '확인 요청 넣기 · ' + row.name }, '확인 요청 넣기')))
      }))
    }

    function ChangedFiles({ files, onOpen }) {
      const list = items => h('ul', { className: 'dcm-files' }, items.map(path => h('li', { key: path }, h(PathText, { value: path, onOpen }))))
      // The heading sits in its own block so it is not read as a title with a button beside it.
      return files.length > 0 && h('div', { className: 'dcm-details dcm-changed-files' },
        h('div', null, h('h4', null, '고친 파일')),
        h('div', null,
          list(files.slice(0, 5)),
          files.length > 5 && h('details', { className: 'dcm-more' },
            h('summary', null, '외 ' + (files.length - 5) + '개 더 보기'),
            list(files.slice(5)))))
    }

    function RepositoryImpact({ data, onOpen }) {
      const result = data.impact
      return h('details', { className: 'dcm-all' },
        h('summary', null, '마지막 커밋 이후 바뀐 전체'),
        h('p', { className: 'dcm-muted' }, '마지막으로 커밋(저장)한 뒤에 바뀐 파일 전체예요.'),
        result
          ? h(React.Fragment, null,
            h('p', null, result.changed
              ? '바뀐 파일 ' + result.changed + '개 · 확인할 곳 ' + result.total + '곳' + (result.more ? ' 이상' : '')
              : '분석에서 확인된 바뀐 파일이 없어요.'),
            h(ChangedFiles, { files: result.files, onOpen }),
            !!result.candidates.length && h(LocationList, { rows: result.candidates, onOpen }))
          : h('p', { className: 'dcm-muted' }, data.impactUnavailable
            ? '저장소 전체에서 바뀐 곳을 읽지 못했어요.'
            : '지도 준비가 끝나면 결과를 볼 수 있어요.'))
    }

    function RequestImpact({ result, onDraft, onOpen }) {
      if (result?.status !== 'ready') return null
      return h(React.Fragment, null,
        h(ChangedFiles, { files: result.files, onOpen }),
        !!result.candidates.length && h(LocationList, { rows: result.candidates, onDraft, onOpen }),
        !result.analyzing && !result.partial && !!result.files.length && !result.candidates.length &&
          h('p', { className: 'dcm-muted' }, '지도에서 확인된 곳이 없어요. 읽지 못한 범위가 있으면 이어진 곳이 없다는 뜻은 아니에요.'),
        !result.files.length && h('p', { className: 'dcm-muted' }, '확인할 곳이 아직 없어요.'))
    }

    function Impact({ data, onDraft, onOpen }) {
      const result = data.requestImpact
      const filled = result?.status === 'ready' && result.files.length > 0
      return h('section', { className: 'dcm-card' },
        h('div', { className: 'dcm-card-title' },
          h('h3', null, '함께 확인할 곳'),
          h('p', { className: 'dcm-muted' }, filled
            ? '이번 요청에서 고친 파일과 이어진 곳이에요.' + (onOpen ? ' 파일 이름을 누르면 오른쪽에서 열려요.' : '')
            : '코딩 요청이 끝나면 고친 파일과 이어진 곳이 여기에 나와요.')),
        h('div', { 'aria-live': 'polite', className: 'dcm-details' },
          h(RequestImpact, { result: data.requestImpact, onDraft, onOpen })),
        h(RepositoryImpact, { data, onOpen }))
    }

    function Welcome({ data, act, busy }) {
      const state = data.state
      if (state === 'loading') return null
      if (state === 'no-repo') return h('section', { className: 'dcm-card dcm-welcome', 'data-tone': 'idle' },
        h('h3', null, '코드 저장소를 열어 주세요'),
        h('p', null, 'Git으로 관리하는 저장소 폴더에서 대화를 열면 함수와 파일의 연결을 볼 수 있어요.'))
      if (state === 'unavailable') return h('section', { className: 'dcm-card dcm-welcome', 'data-tone': 'err' },
        h('h3', null, '코드 지도에 연결할 수 없어요'),
        h('p', null, 'DSH 플러그인 화면에서 코드 지도가 켜져 있는지 확인해 주세요.'))
      if (state === 'engine-missing') return h('section', { className: 'dcm-card dcm-welcome', 'data-tone': 'err' },
        h('h3', null, '분석 도구를 연결해 주세요'),
        h('p', null, 'Codebase Memory 실행 파일을 설치하면 이 저장소의 코드 관계를 내 컴퓨터에서 찾을 수 있어요.'),
        h('a', { className: 'dcm-link', href: RELEASES, target: '_blank', rel: 'noreferrer' }, 'Codebase Memory 내려받기'))
      if (state === 'analysis-failed') return h('section', { className: 'dcm-card dcm-welcome', 'data-tone': 'err' },
        h('h3', null, '코드 지도를 준비하지 못했어요'),
        h('p', null, 'Codebase Memory가 실행되는지 확인하고 다시 준비해 보세요.'))
      if (state === 'off' && !data.enabled) return h('section', { className: 'dcm-card dcm-welcome', 'data-tone': 'idle' },
        h('h3', null, data.tooLarge ? '큰 저장소에서 코드 지도 사용하기' : '이 저장소에서 코드 지도 사용하기'),
        h('p', null, data.tooLarge
          ? '추적 파일이 ' + data.totalFiles + '개여서 자동으로 켜지 않았어요. 원할 때 아래 단추로 직접 켤 수 있어요.'
          : '코딩을 요청하면 관련 위치를 DSH가 참고하고, 작업이 끝나면 함께 확인할 곳을 여기에서 볼 수 있어요.'),
        h('p', { className: 'dcm-muted' }, '지도와 기억은 로컬에만 저장돼요. 참고에 쓰인 위치와 기억은 DSH 모델 요청에 포함돼요.'),
        h(Button, { primary: true, onClick: () => act('enable'), disabled: busy }, '이 저장소에서 켜기'))
      return null
    }

    function CodeMap({ sessionId, inputActions, useInput }) {
      const hasDraft = typeof useInput === 'function' && useInput(input => Boolean(input?.draft))
      return h(SessionMap, { key: sessionId, sessionId, inputActions, hasDraft })
    }

    function SessionMap({ sessionId, inputActions, hasDraft }) {
      const [data, setData] = useState({ state: 'loading', focus: [] })
      const [query, setQuery] = useState('')
      const [found, setFound] = useState(null)
      const [callers, setCallers] = useState(null)
      const [outline, setOutline] = useState(null)
      const [notice, setNotice] = useState('')
      // Which part of the screen the notice belongs to: '' is the bottom line, 'memory' the memory section.
      const [noticeAt, setNoticeAt] = useState('')
      const [busy, setBusy] = useState(false)
      const revision = useRef(0)
      const live = useRef(false)
      const pending = useRef(false)
      const loadSequence = useRef(0)
      const stateRef = useRef('loading')
      const abortRef = useRef(null)
      stateRef.current = data.state
      const field = useId()
      const endpoint = ROUTE + '?sessionId=' + encodeURIComponent(sessionId)

      useEffect(() => {
        live.current = true
        const controller = new AbortController()
        abortRef.current = controller
        let timer = null
        let disposed = false
        const schedule = () => {
          if (disposed) return
          const ms = stateRef.current === 'ready' || stateRef.current === 'off' ? 8000 : 2200
          timer = setTimeout(() => {
            if (disposed) return
            if (document.visibilityState !== 'hidden') void sync().finally(schedule)
            else schedule()
          }, ms)
        }
        const sync = async () => {
          if (pending.current || controller.signal.aborted) return
          const sequence = ++loadSequence.current
          const started = revision.current
          try {
            const response = await fetch(endpoint, { cache: 'no-store', signal: controller.signal })
            if (!response.ok) throw new Error('route')
            const current = await response.json()
            if (live.current && !controller.signal.aborted && started === revision.current && sequence === loadSequence.current) {
              stateRef.current = current.state
              setData(current)
            }
          } catch {
            if (live.current && !controller.signal.aborted && started === revision.current && sequence === loadSequence.current) {
              setData(prev => prev.state === 'loading' ? { state: 'unavailable', focus: [] } : prev)
            }
          }
        }
        void sync().finally(schedule)
        return () => { disposed = true; live.current = false; controller.abort(); clearTimeout(timer) }
      }, [endpoint])

      useEffect(() => {
        setFound(null)
        setCallers(null)
        setOutline(null)
      }, [data.worktree])

      async function action(type, value) {
        if (pending.current) return
        pending.current = true
        revision.current++
        setBusy(true)
        setNoticeAt(type === 'remember' || type === 'forget' ? 'memory' : '')
        setNotice('')
        try {
          const payloadBody = value && typeof value === 'object' ? { action: type, ...value }
            : { action: type, ...(value && { query: value }) }
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-dsh-code-map': '1' },
            body: JSON.stringify(payloadBody),
            signal: abortRef.current?.signal,
          })
          if (!response.ok) {
            const err = await response.json().catch(() => null)
            throw Object.assign(new Error('route'), { code: err?.error })
          }
          const payload = await response.json()
          if (!live.current) return
          if (type === 'search' || type === 'callers' || type === 'outline') {
            if (!payload.available) {
              setNotice('코드 지도가 준비된 뒤 다시 시도해 주세요.')
              return
            }
            return payload.result
          }
          if (type === 'disable' || type === 'refresh') { setFound(null); setCallers(null); setOutline(null) }
          setData(payload)
          return payload
        } catch (error) {
          if (live.current) {
            setNotice(error?.code === 'sensitive-content'
              ? 'API 키나 토큰 같은 민감 정보는 기억에 저장할 수 없어요.'
              : error?.code === 'invalid-input'
                ? '입력한 기억이나 파일 경로를 확인해 주세요.'
                : '요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.')
          }
        } finally {
          pending.current = false
          if (live.current) setBusy(false)
        }
      }

      async function find(event) {
        event.preventDefault()
        const term = query.trim()
        if (!term) return
        setFound(null)
        setCallers(null)
        const rows = await action('search', term)
        if (rows && live.current) setFound(rows)
      }

      async function showCallers(row) {
        setCallers(null)
        const result = await action('callers', row.id)
        if (result && live.current) setCallers({ ...result, name: row.name })
      }

      async function showOutline(file, where = 'overview') {
        if (outline?.file === file && outline?.where === where) { setOutline(null); return }
        const result = await action('outline', file)
        if (result && live.current) setOutline({ ...result, where })
      }

      async function addMemory(note) {
        const res = await action('remember', note)
        if (res && live.current) { setNotice('기억에 저장했어요.'); return true }
        return false
      }

      async function removeMemory(id) {
        const res = await action('forget', { id })
        if (res && live.current) setNotice('기억을 지웠어요.')
      }

      function draftVerification(row) {
        const location = row.file + (row.line ? ':' + row.line : '')
        const verification = '코드 지도에서 찾은 ' + row.name + ' (저장소 루트 기준 ' + location +
          ')의 사용처와 관련 테스트를 확인해 줘. 변경 영향과 추가로 검증할 점을 파일 위치와 함께 알려 줘.'
        try {
          const span = inputActions.captureInsertion()
          // A selection can contain existing text or reference chips. Write
          // at its end using the same revision, leaving the selection intact.
          const inserted = inputActions.insertText(
            (span.end > 0 ? '\n\n' : '') + verification + (hasDraft ? '\n\n' : ''),
            { ...span, start: span.end })
          if (inserted) {
            setNoticeAt('')
            setNotice('확인 요청을 입력창에 넣었어요.')
            return
          }
        } catch { /* A disposed or locked composer is reported below. */ }
        setNoticeAt('')
        setNotice('입력창에 넣지 못했어요. 잠시 뒤 다시 눌러 주세요.')
      }

      const onOpen = host.current?.sidebarRight && data.root ? (file, line) => {
        try {
          const cwd = host.current.sessions?.list?.getSnapshot?.()?.byId?.[sessionId]?.cwd
          host.current.sidebarRight.openResource(fileAddress(sessionId, cwd, data.root, file),
            { destination: 'sidebar', ...(line ? { params: { line } } : {}) })
        } catch { setNoticeAt(''); setNotice('파일을 사이드바에서 열지 못했어요. 파일 탭에서 직접 열어 주세요.') }
      } : undefined
      const ready = data.state === 'ready'
      const onDraft = typeof inputActions?.captureInsertion === 'function' &&
        typeof inputActions?.insertText === 'function' ? draftVerification : undefined
      const rows = found ?? data.focus ?? []
      const pill = pillOf(data)
      const mapped = data.enabled && (ready || data.state === 'indexing')
      return h('div', { className: 'dcm-view' },
        h('header', { className: 'dcm-head' },
          h('h2', null, '코드 지도'),
          h('div', { className: 'dcm-meta' },
            data.repo && h('p', { className: 'dcm-muted dcm-repo', title: data.repo }, data.repo),
            h('span', { className: 'dcm-state', 'data-tone': pill.tone, role: 'status' }, h(Icon, { tone: pill.tone, size: 14 }), pill.text)),
          data.enabled && h('div', { className: 'dcm-actions' },
            h(Button, { ghost: true, onClick: () => action('refresh'), disabled: busy || data.state === 'indexing' },
              ['analysis-failed', 'engine-missing'].includes(data.state) ? '다시 준비' : '지도 갱신'))),
        h('div', { className: 'dcm-stack' },
          h(Welcome, { data, act: action, busy }),
          mapped && h(Summary, { data }),
          mapped && h(Overview, {
            overview: data.overview, ready, busy,
            outline: outline?.where === 'overview' ? outline : null,
            onOutline: file => showOutline(file, 'overview'),
            onCloseOutline: () => setOutline(null),
            onOpen,
          }),
          data.enabled && (ready || data.state === 'indexing' || data.requestImpact) && h(Impact, { data, onDraft, onOpen }),
          mapped && h(Memories, { memories: data.memories, busy, notice: noticeAt === 'memory' ? notice : '', onAdd: addMemory, onRemove: removeMemory }),
          mapped && h(Coverage, { coverage: data.coverage, onOpen }),
          mapped && h('details', { className: 'dcm-all dcm-search', 'aria-busy': data.state === 'indexing' || undefined },
            h('summary', null, '직접 찾아보기 · AI 참고 내역'),
            h('div', null,
              !!data.focus?.length && found === null && h('p', { className: 'dcm-muted' }, '최근 코딩 요청에서 DSH가 참고한 위치예요.'),
              !data.focus?.length && found === null && FOCUS_NOTE[data.focusNote] &&
                h('p', { className: 'dcm-muted' }, FOCUS_NOTE[data.focusNote]),
              h('form', { className: 'dcm-form', onSubmit: find },
                h('label', { htmlFor: field }, '함수·파일 이름 또는 키워드'),
                h('input', { id: field, type: 'text', value: query, onChange: event => setQuery(event.target.value),
                  placeholder: '예시 · sendResume 또는 로그인', maxLength: 160, autoComplete: 'off', spellCheck: false }),
                h(Button, { primary: true, type: 'submit', disabled: !ready || busy || !query.trim() }, '찾기')),
              h('div', { 'aria-live': 'polite' }, rows.length
                ? h(LocationList, { rows, onCallers: ready ? showCallers : null, onOutline: ready ? file => showOutline(file, 'search') : null, busy, onOpen })
                : found && h('p', { className: 'dcm-muted' }, '이름이 맞는 위치를 찾지 못했어요. 파일명이나 함수 이름으로 다시 찾아 보세요.')),
              callers && h(CallersResult, { callers, onOpen }),
              h(OutlineBox, { outline: outline?.where === 'search' ? outline : null, onOpen, onClose: () => setOutline(null) }),
              !!data.assists?.recent?.length && h('div', { className: 'dcm-details' },
                h('h4', { className: 'dcm-subhead' }, '이번 대화에서 AI에게 알려 준 내역'),
                h('ul', { className: 'dcm-list' }, data.assists.recent.map((item, i) => h('li', { key: item.at + '-' + i },
                  h('div', { className: 'dcm-evidence' },
                    h('strong', { className: 'dcm-assist-label' }, item.label),
                    !!item.files?.length && h('span', { className: 'dcm-muted' }, item.files.join(', '))))))))),
          data.enabled && h('div', { className: 'dcm-footer-bar' },
            data.indexedAt ? h('p', { className: 'dcm-muted dcm-footer' },
              '마지막 갱신 ' + new Intl.DateTimeFormat('ko-KR', { dateStyle: 'short', timeStyle: 'short' }).format(data.indexedAt) +
              (Number.isFinite(data.indexMs) ? ' · ' + Math.max(0.1, Math.round(data.indexMs / 100) / 10) + '초 걸림' : '')) : h('span', null),
            h('button', { type: 'button', className: 'dcm-quiet', onClick: () => action('disable'), disabled: busy },
              '이 저장소에서 지도 끄기')),
          h('p', { className: 'dcm-muted dcm-status', role: 'status' }, noticeAt === 'memory' ? '' : notice)))
    }

    return {
      inject: ['slots', 'sidebarRight', 'sessions'],
      apply(ctx) {
        host.current = ctx
        ctx.effect(() => () => { host.current = null }, 'dsh-code-map: host')
        const style = document.createElement('style')
        style.textContent = CSS
        document.head.append(style)
        ctx.effect(() => () => style.remove(), 'dsh-code-map: style')
        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view', id: 'dsh-code-map', order: 31, label: () => '코드 지도',
        }, CodeMap))
      },
    }
  },
})
