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
    const SUPPORTED_LOCALES = ['ko', 'en', 'zh', 'ja', 'es', 'fr', 'de', 'ru', 'pt']
    const INTL_LOCALES = { ko: 'ko-KR', en: 'en-US', zh: 'zh-CN', ja: 'ja-JP', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', ru: 'ru-RU', pt: 'pt-PT' }
    const ROLE_KEYS = {
      '핵심 동작 코드': 'roleCore',
      '화면·UI': 'roleUi',
      '서버·API': 'roleServer',
      '플러그인·기능 묶음': 'rolePlugins',
      '테스트': 'roleTests',
      '문서': 'roleDocs',
      '도구·스크립트': 'roleTools',
      '정적 파일·다국어': 'roleAssets',
      '저장소 맨 위 파일': 'roleRoot',
      '작업 영역': 'roleArea',
    }
    const TRANSLATIONS = {
      ko: {
        tabTitle: '코드 지도',
        focusNoId: '최근 코딩 요청에 함수나 파일 이름이 없어서 위치를 자동으로 붙이지 않았어요. 여기서 직접 찾아 보세요.',
        focusNoMatch: '최근 코딩 요청의 이름과 맞는 위치를 지도에서 찾지 못했어요. 여기서 다른 이름으로 찾아 보세요.',
        openSidebarAria: '오른쪽 사이드바에서 열기 · {value}',
        amountUnknown: '확인 안 됨',
        amountNone: '없음',
        amountCount: '{n}개',
        extCount: '{ext} {n}개',
        mainly: '주로 {list}',
        unknownFormatsMore: '{list} 외 {n}종',
        gapLook: '지도에 없는 코드·알 수 없는 파일',
        gapTests: '테스트 파일',
        gapTestsShort: '테스트',
        gapTestsHint: '지도가 건너뛴 폴더라서 테스트가 부르는 곳은 안 나와요.',
        gapQuiet: '문서·설정·이미지 등',
        gapQuietShort: '문서·설정·이미지',
        gapQuietHint: '코드가 아니라서 지도 대상이 아니에요.',
        gapNotIndexed: '지도에 넣지 못한 파일',
        gapUnknownFormats: '형식을 몰라 건너뛴 파일',
        gapPartial: '일부만 읽은 파일',
        gapPartialHint: '파일 안 일부 줄을 못 읽었어요. 그 줄의 함수와 호출은 빠질 수 있어요.',
        gapUnusable: '읽지 못한 파일',
        gapUnusableHint: '파일 대부분을 못 읽었어요. 직접 열어서 확인해 주세요.',
        viewFilesCount: '파일 {n}개 보기',
        partialSuffix: ' (일부)',
        filesTruncated: '목록이 길어서 {n}개까지만 보여요.',
        covTitle: '지도가 못 읽은 범위',
        covAllIn: '코드는 모두 지도에 들어 있어요.',
        covMissingPrefix: '“확인이 필요한 범위”의 파일은 위 결과에서 빠질 수 있어요. ',
        covClickToCheck: '파일 이름을 눌러 직접 확인해 주세요.',
        covDirectCheck: '직접 확인해 주세요.',
        covCheckScope: '확인이 필요한 범위',
        covAriaUnread: '지도에서 읽지 못한 코드 범위',
        covNonCodeTitle: '지도 대상이 아닌 파일',
        covFootnote: '지도에 없는 파일이나 실행할 때만 이어지는 호출은 쓰는 곳에 나오지 않아요. 안 나온다고 쓰는 곳이 없다는 뜻은 아니에요.',
        pillLoading: '불러오는 중',
        pillOff: '꺼짐',
        pillNoRepo: '저장소 없음',
        pillIndexing: '읽는 중',
        pillEngineMissing: '분석 도구 필요',
        pillFailed: '다시 확인 필요',
        pillUnavailable: '연결 확인 필요',
        pillAllRead: '코드를 모두 읽었어요',
        pillSomeUnread: '코드 일부를 못 읽었어요',
        pillUnknownScope: '읽은 범위를 확인 못 했어요',
        assistLine: '이번 대화에서 AI에게 코드 위치·메모를 {total}번 알려 줬어요.',
        sumReadingTitle: '지도를 읽는 중이에요',
        sumReadingLine: '끝나면 프로젝트 구조와 이번 요청에서 바뀐 곳을 알려 드려요.',
        sumNoChangeTitle: '아직 이번 요청에서 바뀐 게 없어요',
        sumNoChangeLine: '아래에서 프로젝트 구조를 살펴보거나, 코딩을 요청해 보세요.',
        sumPendingTitle: '이번 요청에서 바뀐 곳을 확인하고 있어요',
        sumUnavailTitle: '이번 요청에서 바뀐 곳을 확인하지 못했어요',
        sumEditedTitle: '이번 요청에서 파일 {n}개를 고쳤어요',
        sumCheckingImpact: '영향 줄 수 있는 곳을 확인하고 있어요.',
        sumImpactCount: '영향 줄 수 있는 곳이 {n}곳 있어요.',
        sumNoImpactFound: '지도에서 영향 줄 수 있는 곳을 찾지 못했어요.',
        sumPartialLink: '일부 파일의 연결은 확인하지 못했어요.',
        sumPartialNoFiles: '확인할 수 있는 범위에서는 바뀐 파일을 찾지 못했어요',
        sumNoEditedFiles: '이번 요청에서 바뀐 파일이 없어요',
        sumReindexing: '지도를 다시 읽고 있어요. 끝나면 이어진 곳을 다시 확인해요.',
        sumMapReadAll: '지도가 코드를 모두 읽었어요.',
        sumWarnSome: '지도가 읽지 못한 코드가 있어서 빠진 곳이 있을 수 있어요. 아래를 확인해 주세요.',
        sumWarnUnknown: '지도가 읽지 못한 범위를 확인하지 못했어요. 빠진 곳이 있을 수 있어요.',
        sumAria: '이번 요청 결과',
        callersTitle: '{name} 쓰는 곳',
        callersZero: '지도에서 쓰는 곳을 찾지 못했어요. 확인 안 됨과는 달라서, 읽지 못한 범위를 함께 봐 주세요.',
        callersHiddenCount: '쓰는 곳이 {total}곳 있지만 위치를 표시하지 못했어요.',
        callersUnavailable: '지도에서 확인된 쓰는 곳을 표시할 수 없어요.',
        callersShowingSubset: '쓰는 곳 {total}곳 중 {shown}곳만 보여요.',
        kinds: { Function: '함수', Method: '메서드', Class: '클래스', Interface: '인터페이스', Type: '타입', Enum: '열거형', Variable: '변수', Constant: '상수', Field: '필드', Property: '속성', Module: '모듈', File: '파일' },
        kindFallback: '정의',
        linesRange: '{start}{end}번째 줄',
        outlineTitle: '함수 목차',
        close: '닫기',
        openLineAria: '{name} 줄 열기',
        open: '열기',
        outlineEmpty: '이 파일에서 추출된 함수 목차가 없어요.',
        overviewTitle: '프로젝트 한눈에 보기',
        overviewFallbackDesc: '이 저장소의 주요 영역과 많이 쓰이는 중심 파일을 정리해 보여 줘요.',
        overviewWaitDesc: '지도를 다 읽으면 주요 영역과 중심 파일이 여기에 정리돼요.',
        areasTitle: '주요 영역',
        areasFileCount: ' · 파일 {n}개',
        repoTop: '저장소 맨 위',
        hubsTitle: '자주 쓰이는 중심 파일',
        hubRefs: ' · 참조 {n}곳',
        viewOutlineAria: '{file} 목차 보기',
        viewOutline: '목차 보기',
        roleCore: '핵심 동작 코드',
        roleUi: '화면·UI',
        roleServer: '서버·API',
        rolePlugins: '플러그인·기능 묶음',
        roleTests: '테스트',
        roleDocs: '문서',
        roleTools: '도구·스크립트',
        roleAssets: '정적 파일·다국어',
        roleRoot: '저장소 맨 위 파일',
        roleArea: '작업 영역',
        memCaution: '주의점',
        memDecision: '결정',
        memFact: '사실',
        memTitle: '프로젝트 기억과 주의점',
        memDesc: '여기에 남긴 결정과 주의점은 다음 작업에서도 AI가 참고해요. 이 컴퓨터에만 저장돼요.',
        memRelatedFiles: '관련 파일: {files}',
        memDeleteAria: '기억 지우기 · {snippet}',
        memDelete: '지우기',
        memEmpty: '아직 저장된 기억이 없어요. AI에게 기억해 달라고 하거나 아래에서 직접 추가할 수 있어요.',
        memAddSummary: '기억 직접 추가하기',
        memKindLabel: '종류',
        memFilesLabel: '관련 파일 (선택)',
        memFilesPlaceholder: '예시 · src/auth.js',
        memTextLabel: '기억할 내용',
        memTextPlaceholder: '예시 · 로그인 검증 규칙은 임의로 바꾸지 마세요',
        memSubmit: '기억하기',
        hopDirect: '직접 사용',
        hopIndirect: '한 곳을 거쳐 연결',
        findCallersAria: '{name} 쓰는 곳 찾기',
        callersBtn: '쓰는 곳',
        outlineBtn: '목차',
        askCheckAria: '확인 요청 넣기 · {name}',
        askCheckBtn: '확인 요청 넣기',
        changedFilesTitle: '고친 파일',
        showMoreFiles: '외 {n}개 더 보기',
        repoImpactSummary: '마지막 커밋 이후 바뀐 전체',
        repoImpactDesc: '마지막으로 커밋(저장)한 뒤에 바뀐 파일 전체예요.',
        repoImpactCount: '바뀐 파일 {changed}개 · 확인할 곳 {total}곳{more}',
        repoImpactMore: ' 이상',
        repoImpactNone: '분석에서 확인된 바뀐 파일이 없어요.',
        repoImpactError: '저장소 전체에서 바뀐 곳을 읽지 못했어요.',
        repoImpactWait: '지도 준비가 끝나면 결과를 볼 수 있어요.',
        reqImpactNone: '지도에서 확인된 곳이 없어요. 읽지 못한 범위가 있으면 이어진 곳이 없다는 뜻은 아니에요.',
        reqImpactEmpty: '확인할 곳이 아직 없어요.',
        impactTitle: '함께 확인할 곳',
        impactFilledDesc: '이번 요청에서 고친 파일과 이어진 곳이에요.',
        impactOpenHint: ' 파일 이름을 누르면 오른쪽에서 열려요.',
        impactEmptyDesc: '코딩 요청이 끝나면 고친 파일과 이어진 곳이 여기에 나와요.',
        welcomeNoRepoTitle: '코드 저장소를 열어 주세요',
        welcomeNoRepoBody: 'Git으로 관리하는 저장소 폴더에서 대화를 열면 함수와 파일의 연결을 볼 수 있어요.',
        welcomeUnavailTitle: '코드 지도에 연결할 수 없어요',
        welcomeUnavailBody: 'DSH 플러그인 화면에서 코드 지도가 켜져 있는지 확인해 주세요.',
        welcomeEngineTitle: '분석 도구를 연결해 주세요',
        welcomeEngineBody: 'Codebase Memory 실행 파일을 설치하면 이 저장소의 코드 관계를 내 컴퓨터에서 찾을 수 있어요.',
        welcomeEngineLink: 'Codebase Memory 내려받기',
        welcomeFailedTitle: '코드 지도를 준비하지 못했어요',
        welcomeFailedBody: 'Codebase Memory가 실행되는지 확인하고 다시 준비해 보세요.',
        welcomeOffTitleLarge: '큰 저장소에서 코드 지도 사용하기',
        welcomeOffTitle: '이 저장소에서 코드 지도 사용하기',
        welcomeOffBodyLarge: '추적 파일이 {n}개여서 자동으로 켜지 않았어요. 원할 때 아래 단추로 직접 켤 수 있어요.',
        welcomeOffBody: '코딩을 요청하면 관련 위치를 DSH가 참고하고, 작업이 끝나면 함께 확인할 곳을 여기에서 볼 수 있어요.',
        welcomeLocalNote: '지도와 기억은 로컬에만 저장돼요. 참고에 쓰인 위치와 기억은 DSH 모델 요청에 포함돼요.',
        welcomeEnableBtn: '이 저장소에서 켜기',
        noticeWaitReady: '코드 지도가 준비된 뒤 다시 시도해 주세요.',
        noticeSensitive: 'API 키나 토큰 같은 민감 정보는 기억에 저장할 수 없어요.',
        noticeInvalidInput: '입력한 기억이나 파일 경로를 확인해 주세요.',
        noticeReqFailed: '요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.',
        noticeMemSaved: '기억에 저장했어요.',
        noticeMemDeleted: '기억을 지웠어요.',
        verifyPrompt: '코드 지도에서 찾은 {name} (저장소 루트 기준 {location})의 사용처와 관련 테스트를 확인해 줘. 변경 영향과 추가로 검증할 점을 파일 위치와 함께 알려 줘.',
        noticeDrafted: '확인 요청을 입력창에 넣었어요.',
        noticeDraftFailed: '입력창에 넣지 못했어요. 잠시 뒤 다시 눌러 주세요.',
        noticeOpenFailed: '파일을 사이드바에서 열지 못했어요. 파일 탭에서 직접 열어 주세요.',
        btnRetry: '다시 준비',
        btnRefresh: '지도 갱신',
        searchSummary: '직접 찾아보기 · AI 참고 내역',
        searchFocusNote: '최근 코딩 요청에서 DSH가 참고한 위치예요.',
        searchLabel: '함수·파일 이름 또는 키워드',
        searchPlaceholder: '예시 · sendResume 또는 로그인',
        searchBtn: '찾기',
        searchNotFound: '이름이 맞는 위치를 찾지 못했어요. 파일명이나 함수 이름으로 다시 찾아 보세요.',
        assistsHeading: '이번 대화에서 AI에게 알려 준 내역',
        footerUpdated: '마지막 갱신 {date}',
        footerElapsed: ' · {sec}초 걸림',
        btnDisable: '이 저장소에서 지도 끄기',
      },
      en: {
        tabTitle: 'Code Map',
        focusNoId: 'No function or file name appeared in the recent coding request, so locations were not attached automatically. Search here directly.',
        focusNoMatch: 'No matching location was found in the map for names in the recent coding request. Try searching with a different name.',
        openSidebarAria: 'Open in right sidebar · {value}',
        amountUnknown: 'Unknown',
        amountNone: 'None',
        amountCount: '{n}',
        extCount: '{ext}: {n}',
        mainly: 'Mostly {list}',
        unknownFormatsMore: '{list} +{n} more',
        gapLook: 'Unmapped code or unknown files',
        gapTests: 'Test files',
        gapTestsShort: 'Tests',
        gapTestsHint: 'Skipped folder, so callers inside tests are omitted.',
        gapQuiet: 'Docs, config, images, etc.',
        gapQuietShort: 'Docs/config/media',
        gapQuietHint: 'Non-code files are not mapped.',
        gapNotIndexed: 'Files not indexed in map',
        gapUnknownFormats: 'Files skipped due to unknown format',
        gapPartial: 'Partially read files',
        gapPartialHint: 'Some lines could not be parsed. Functions and calls on those lines may be missing.',
        gapUnusable: 'Unreadable files',
        gapUnusableHint: 'Most of the file could not be read. Please open and check directly.',
        viewFilesCount: 'View {n} files',
        partialSuffix: ' (partial)',
        filesTruncated: 'Showing the first {n} files.',
        covTitle: 'Unread Coverage',
        covAllIn: 'All code files are included in the map.',
        covMissingPrefix: 'Files listed under “Needs attention” may be missing from results above. ',
        covClickToCheck: 'Click a filename to inspect it directly.',
        covDirectCheck: 'Please check them directly.',
        covCheckScope: 'Needs attention',
        covAriaUnread: 'Code scope not read by the map',
        covNonCodeTitle: 'Files excluded from map',
        covFootnote: 'Unmapped files and dynamic runtime calls will not appear under Callers. An empty list does not guarantee there are no callers.',
        pillLoading: 'Loading',
        pillOff: 'Off',
        pillNoRepo: 'No repository',
        pillIndexing: 'Indexing',
        pillEngineMissing: 'Tool needed',
        pillFailed: 'Needs retry',
        pillUnavailable: 'Check connection',
        pillAllRead: 'All code read',
        pillSomeUnread: 'Some code unread',
        pillUnknownScope: 'Coverage unknown',
        assistLine: 'Provided code locations/notes to the AI {total} times in this conversation.',
        sumReadingTitle: 'Reading code map',
        sumReadingLine: 'Project structure and changed areas for this request will appear once finished.',
        sumNoChangeTitle: 'No changes from this request yet',
        sumNoChangeLine: 'Browse the project structure below or ask for a code change.',
        sumPendingTitle: 'Checking places changed by this request',
        sumUnavailTitle: 'Could not check places changed by this request',
        sumEditedTitle: 'Edited {n} files in this request',
        sumCheckingImpact: 'Checking potentially affected callers.',
        sumImpactCount: 'Found {n} potentially affected places.',
        sumNoImpactFound: 'No affected callers found in the map.',
        sumPartialLink: 'Could not verify links for some files.',
        sumPartialNoFiles: 'No changed files found within readable coverage',
        sumNoEditedFiles: 'No files were edited in this request',
        sumReindexing: 'Refreshing the map. Related callers will be re-checked when finished.',
        sumMapReadAll: 'The map read all code.',
        sumWarnSome: 'Some code could not be read, so results may be incomplete. See details below.',
        sumWarnUnknown: 'Unread coverage could not be verified. Some results may be missing.',
        sumAria: 'Request impact summary',
        callersTitle: 'Callers of {name}',
        callersZero: 'No callers found in the map. This differs from Unknown, so also check unread coverage.',
        callersHiddenCount: '{total} callers exist, but locations could not be displayed.',
        callersUnavailable: 'Could not display confirmed callers from the map.',
        callersShowingSubset: 'Showing {shown} of {total} callers.',
        kinds: { Function: 'Function', Method: 'Method', Class: 'Class', Interface: 'Interface', Type: 'Type', Enum: 'Enum', Variable: 'Variable', Constant: 'Constant', Field: 'Field', Property: 'Property', Module: 'Module', File: 'File' },
        kindFallback: 'Definition',
        linesRange: 'L{start}{end}',
        outlineTitle: 'Outline',
        close: 'Close',
        openLineAria: 'Open {name} line',
        open: 'Open',
        outlineEmpty: 'No symbols extracted from this file.',
        overviewTitle: 'Project Overview',
        overviewFallbackDesc: 'Key areas and central files in this repository.',
        overviewWaitDesc: 'Key areas and hubs will appear once indexing finishes.',
        areasTitle: 'Key Areas',
        areasFileCount: ' · {n} files',
        repoTop: 'Repository root',
        hubsTitle: 'Central Hub Files',
        hubRefs: ' · {n} refs',
        viewOutlineAria: 'View outline of {file}',
        viewOutline: 'Outline',
        roleCore: 'Core logic',
        roleUi: 'UI & views',
        roleServer: 'Server & API',
        rolePlugins: 'Plugins & modules',
        roleTests: 'Tests',
        roleDocs: 'Documentation',
        roleTools: 'Tools & scripts',
        roleAssets: 'Static assets & i18n',
        roleRoot: 'Root files',
        roleArea: 'Workspace area',
        memCaution: 'Caution',
        memDecision: 'Decision',
        memFact: 'Fact',
        memTitle: 'Project Memory & Cautions',
        memDesc: 'Decisions and cautions saved here guide future AI tasks. Stored only on this computer.',
        memRelatedFiles: 'Related files: {files}',
        memDeleteAria: 'Delete note · {snippet}',
        memDelete: 'Delete',
        memEmpty: 'No saved notes yet. Ask the AI to remember something or add one below.',
        memAddSummary: 'Add a note manually',
        memKindLabel: 'Kind',
        memFilesLabel: 'Related files (optional)',
        memFilesPlaceholder: 'e.g. src/auth.js',
        memTextLabel: 'Note to remember',
        memTextPlaceholder: 'e.g. Do not alter login validation rules arbitrarily',
        memSubmit: 'Save note',
        hopDirect: 'Direct caller',
        hopIndirect: 'Connected via 1 hop',
        findCallersAria: 'Find callers of {name}',
        callersBtn: 'Callers',
        outlineBtn: 'Outline',
        askCheckAria: 'Draft check request · {name}',
        askCheckBtn: 'Ask to check',
        changedFilesTitle: 'Changed Files',
        showMoreFiles: 'Show {n} more',
        repoImpactSummary: 'All changes since last commit',
        repoImpactDesc: 'All files modified since the most recent commit.',
        repoImpactCount: '{changed} changed files · {total}{more} places to check',
        repoImpactMore: '+',
        repoImpactNone: 'No changed files detected in analysis.',
        repoImpactError: 'Could not read repository-wide changes.',
        repoImpactWait: 'Results will appear once the map is ready.',
        reqImpactNone: 'No connected callers found in the map. If coverage has gaps, callers may still exist.',
        reqImpactEmpty: 'Nothing to check yet.',
        impactTitle: 'Places to Check Together',
        impactFilledDesc: 'Files edited in this request and connected places.',
        impactOpenHint: ' Click a filename to open it on the right.',
        impactEmptyDesc: 'Edited files and connected callers will appear here after a coding request.',
        welcomeNoRepoTitle: 'Open a code repository',
        welcomeNoRepoBody: 'Open a conversation in a Git repository folder to inspect function and file connections.',
        welcomeUnavailTitle: 'Cannot connect to Code Map',
        welcomeUnavailBody: 'Please check that Code Map is enabled in DSH Plugins.',
        welcomeEngineTitle: 'Connect analysis tool',
        welcomeEngineBody: 'Install the Codebase Memory binary to index code relationships locally.',
        welcomeEngineLink: 'Download Codebase Memory',
        welcomeFailedTitle: 'Could not prepare Code Map',
        welcomeFailedBody: 'Check that Codebase Memory is running and try preparing again.',
        welcomeOffTitleLarge: 'Use Code Map on large repository',
        welcomeOffTitle: 'Use Code Map in this repository',
        welcomeOffBodyLarge: 'Found {n} tracked files, so auto-indexing is paused. Enable it manually below if desired.',
        welcomeOffBody: 'DSH references relevant locations during coding requests, and places to review appear here afterward.',
        welcomeLocalNote: 'The map and notes stay local. Referenced locations and notes are included in DSH model requests.',
        welcomeEnableBtn: 'Enable in this repository',
        noticeWaitReady: 'Please try again after the code map finishes preparing.',
        noticeSensitive: 'Sensitive secrets such as API keys or tokens cannot be saved in notes.',
        noticeInvalidInput: 'Please check the note text or file paths.',
        noticeReqFailed: 'Could not process request. Please try again shortly.',
        noticeMemSaved: 'Saved to notes.',
        noticeMemDeleted: 'Deleted note.',
        verifyPrompt: 'Please check callers and related tests for {name} (found in Code Map at {location} from repo root). Summarize impact and anything else to verify with file locations.',
        noticeDrafted: 'Inserted verification request into composer.',
        noticeDraftFailed: 'Could not insert into composer. Please try again.',
        noticeOpenFailed: 'Could not open file in sidebar. Open it from the Files tab.',
        btnRetry: 'Retry setup',
        btnRefresh: 'Refresh map',
        searchSummary: 'Search directly · AI references',
        searchFocusNote: 'Locations referenced by DSH in the recent coding request.',
        searchLabel: 'Function, file name, or keyword',
        searchPlaceholder: 'e.g. sendResume or login',
        searchBtn: 'Search',
        searchNotFound: 'No matching location found. Try another file or function name.',
        assistsHeading: 'Shared with AI in this conversation',
        footerUpdated: 'Last updated {date}',
        footerElapsed: ' · took {sec}s',
        btnDisable: 'Disable map for this repo',
      },
      zh: {
        tabTitle: '代码地图',
        focusNoId: '最近的编程请求中没有函数或文件名，因此未自动附加位置。请在此直接搜索。',
        focusNoMatch: '在地图中未找到与最近请求名称匹配的位置，请换个名称搜索。',
        openSidebarAria: '在右侧边栏打开 · {value}',
        amountUnknown: '未确认',
        amountNone: '无',
        amountCount: '{n} 个',
        extCount: '{ext} {n} 个',
        mainly: '主要为 {list}',
        unknownFormatsMore: '{list} 等 {n} 种',
        gapLook: '未收入地图的代码/未知文件',
        gapTests: '测试文件',
        gapTestsShort: '测试',
        gapTestsHint: '已跳过的文件夹，测试中的调用不会显示。',
        gapQuiet: '文档·配置·图片等',
        gapQuietShort: '文档·配置·图片',
        gapQuietHint: '非代码文件不纳入地图范围。',
        gapNotIndexed: '未能加入地图的文件',
        gapUnknownFormats: '格式未知而跳过的文件',
        gapPartial: '仅部分读取的文件',
        gapPartialHint: '文件内部分行未能解析，这些行中的函数和调用可能遗漏。',
        gapUnusable: '无法读取的文件',
        gapUnusableHint: '文件大部分未能读取，请直接打开检查。',
        viewFilesCount: '查看 {n} 个文件',
        partialSuffix: '（部分）',
        filesTruncated: '列表较长，仅显示前 {n} 个。',
        covTitle: '地图未读取的范围',
        covAllIn: '所有代码均已收录在地图中。',
        covMissingPrefix: '“需要确认的范围”中的文件可能会从上方结果中遗漏。',
        covClickToCheck: '请点击文件名直接查看。',
        covDirectCheck: '请直接查看确认。',
        covCheckScope: '需要确认的范围',
        covAriaUnread: '地图未能读取的代码范围',
        covNonCodeTitle: '非地图目标文件',
        covFootnote: '未收录的文件或仅在运行时产生的调用不会出现在调用方列表中，未显示不代表没有调用方。',
        pillLoading: '加载中',
        pillOff: '已关闭',
        pillNoRepo: '无仓库',
        pillIndexing: '读取中',
        pillEngineMissing: '需要分析工具',
        pillFailed: '需要重试',
        pillUnavailable: '需要检查连接',
        pillAllRead: '已读取全部代码',
        pillSomeUnread: '部分代码未读取',
        pillUnknownScope: '未能确认读取范围',
        assistLine: '本对话中已向 AI 提供 {total} 次代码位置与备忘。',
        sumReadingTitle: '正在读取代码地图',
        sumReadingLine: '完成后将显示项目结构及本次请求修改的位置。',
        sumNoChangeTitle: '本次请求尚无变更',
        sumNoChangeLine: '请在下方浏览项目结构或发起编程请求。',
        sumPendingTitle: '正在检查本次请求修改的位置',
        sumUnavailTitle: '未能检查本次请求修改的位置',
        sumEditedTitle: '本次请求修改了 {n} 个文件',
        sumCheckingImpact: '正在检查可能受影响的位置。',
        sumImpactCount: '有 {n} 处可能受影响的位置。',
        sumNoImpactFound: '地图中未找到受影响的位置。',
        sumPartialLink: '未能确认部分文件的关联。',
        sumPartialNoFiles: '在可确认范围内未找到修改的文件',
        sumNoEditedFiles: '本次请求未修改任何文件',
        sumReindexing: '正在重新读取地图，完成后会再次确认关联位置。',
        sumMapReadAll: '地图已读取全部代码。',
        sumWarnSome: '由于部分代码未读取，可能存在遗漏，请查看下方详情。',
        sumWarnUnknown: '未能确认未读取的范围，可能存在遗漏。',
        sumAria: '本次请求结果',
        callersTitle: '{name} 的调用位置',
        callersZero: '地图中未找到调用位置。这不同于“未确认”，请同时查看未读取的范围。',
        callersHiddenCount: '共有 {total} 处调用，但无法显示具体位置。',
        callersUnavailable: '无法显示地图中确认到的调用位置。',
        callersShowingSubset: '共有 {total} 处调用，仅显示 {shown} 处。',
        kinds: { Function: '函数', Method: '方法', Class: '类', Interface: '接口', Type: '类型', Enum: '枚举', Variable: '变量', Constant: '常量', Field: '字段', Property: '属性', Module: '模块', File: '文件' },
        kindFallback: '定义',
        linesRange: '第 {start}{end} 行',
        outlineTitle: '函数目录',
        close: '关闭',
        openLineAria: '打开 {name} 所在行',
        open: '打开',
        outlineEmpty: '未能从此文件提取函数目录。',
        overviewTitle: '项目概览',
        overviewFallbackDesc: '整理显示此仓库的主要区域和常用核心文件。',
        overviewWaitDesc: '读取完地图后，主要区域与核心文件会整理于此。',
        areasTitle: '主要区域',
        areasFileCount: ' · {n} 个文件',
        repoTop: '仓库根目录',
        hubsTitle: '常用核心文件',
        hubRefs: ' · {n} 处引用',
        viewOutlineAria: '查看 {file} 目录',
        viewOutline: '查看目录',
        roleCore: '核心业务代码',
        roleUi: '界面与 UI',
        roleServer: '服务端与 API',
        rolePlugins: '插件与功能包',
        roleTests: '测试',
        roleDocs: '文档',
        roleTools: '工具与脚本',
        roleAssets: '静态资源与多语言',
        roleRoot: '根目录文件',
        roleArea: '工作区域',
        memCaution: '注意',
        memDecision: '决定',
        memFact: '事实',
        memTitle: '项目记忆与注意事项',
        memDesc: '此处记录的决定与注意事项会在后续任务中供 AI 参考，仅保存在本地计算机。',
        memRelatedFiles: '相关文件：{files}',
        memDeleteAria: '删除记忆 · {snippet}',
        memDelete: '删除',
        memEmpty: '尚无保存的记忆。可让 AI 记住或在下方手动添加。',
        memAddSummary: '手动添加记忆',
        memKindLabel: '类型',
        memFilesLabel: '相关文件（可选）',
        memFilesPlaceholder: '示例 · src/auth.js',
        memTextLabel: '记忆内容',
        memTextPlaceholder: '示例 · 请勿擅自更改登录校验规则',
        memSubmit: '保存记忆',
        hopDirect: '直接调用',
        hopIndirect: '经一处间接连接',
        findCallersAria: '查找 {name} 的调用位置',
        callersBtn: '调用位置',
        outlineBtn: '目录',
        askCheckAria: '填入检查请求 · {name}',
        askCheckBtn: '请求检查',
        changedFilesTitle: '修改的文件',
        showMoreFiles: '再看其余 {n} 个',
        repoImpactSummary: '自上次提交以来的全部改动',
        repoImpactDesc: '上次提交（保存）后更改的所有文件。',
        repoImpactCount: '更改 {changed} 个文件 · 需确认 {total} 处{more}',
        repoImpactMore: ' 以上',
        repoImpactNone: '分析未检测到更改的文件。',
        repoImpactError: '未能读取整个仓库的变更位置。',
        repoImpactWait: '地图准备完成后即可查看结果。',
        reqImpactNone: '地图中未检测到关联位置。若有未读取范围，不代表没有关联位置。',
        reqImpactEmpty: '暂无需要确认的位置。',
        impactTitle: '需要一并确认的位置',
        impactFilledDesc: '本次请求修改的文件及其关联位置。',
        impactOpenHint: ' 点击文件名即可在右侧打开。',
        impactEmptyDesc: '编程请求完成后，修改的文件及关联位置将显示在此处。',
        welcomeNoRepoTitle: '请打开代码仓库',
        welcomeNoRepoBody: '在由 Git 管理的仓库目录中打开对话，即可查看函数与文件的关联。',
        welcomeUnavailTitle: '无法连接代码地图',
        welcomeUnavailBody: '请在 DSH 插件页面确认“代码地图”已开启。',
        welcomeEngineTitle: '请连接分析工具',
        welcomeEngineBody: '安装 Codebase Memory 可执行文件即可在本地查找此仓库的代码关联。',
        welcomeEngineLink: '下载 Codebase Memory',
        welcomeFailedTitle: '未能准备代码地图',
        welcomeFailedBody: '请检查 Codebase Memory 是否正常执行并重试。',
        welcomeOffTitleLarge: '在大型仓库中启用代码地图',
        welcomeOffTitle: '在此仓库中使用代码地图',
        welcomeOffBodyLarge: '由于已跟踪文件达 {n} 个，未自动开启。需要时可点击下方按钮手动开启。',
        welcomeOffBody: '发起编程请求时 DSH 会参考相关位置，完成后可在此查看需要一并确认的位置。',
        welcomeLocalNote: '地图和记忆仅保存在本地。参考使用的位置与记忆会包含在向 DSH 模型发送的请求中。',
        welcomeEnableBtn: '在此仓库中开启',
        noticeWaitReady: '请等待代码地图准备就绪后再试。',
        noticeSensitive: '不能将 API 密钥或令牌等敏感信息保存到记忆中。',
        noticeInvalidInput: '请检查输入的记忆内容或文件路径。',
        noticeReqFailed: '无法处理请求，请稍后再试。',
        noticeMemSaved: '已保存到记忆。',
        noticeMemDeleted: '已删除记忆。',
        verifyPrompt: '请检查代码地图中找到的 {name}（仓库根目录相对路径 {location}）的调用方及相关测试，并附带文件位置说明变更影响与需补充验证的要点。',
        noticeDrafted: '已将检查请求填入输入框。',
        noticeDraftFailed: '无法填入输入框，请稍后再按。',
        noticeOpenFailed: '未能在侧边栏打开文件，请从文件标签页直接打开。',
        btnRetry: '重新准备',
        btnRefresh: '刷新地图',
        searchSummary: '直接搜索 · AI 参考记录',
        searchFocusNote: '最近编程请求中 DSH 参考过的位置。',
        searchLabel: '函数、文件名或关键词',
        searchPlaceholder: '示例 · sendResume 或 登录',
        searchBtn: '搜索',
        searchNotFound: '未找到名称匹配的位置，请尝试其他文件名或函数名。',
        assistsHeading: '本次对话中提供给 AI 的记录',
        footerUpdated: '上次更新 {date}',
        footerElapsed: ' · 耗时 {sec} 秒',
        btnDisable: '在此仓库关闭地图',
      },
      ja: {
        tabTitle: 'コードマップ',
        focusNoId: '直近のコーディング依頼に関数名やファイル名がなかったため自動添付しませんでした。ここで直接検索できます。',
        focusNoMatch: '直近の依頼の名前と一致する場所がマップで見つかりませんでした。別の名前で検索してみてください。',
        openSidebarAria: '右サイドバーで開く · {value}',
        amountUnknown: '未確認',
        amountNone: 'なし',
        amountCount: '{n}件',
        extCount: '{ext} {n}件',
        mainly: '主に {list}',
        unknownFormatsMore: '{list} ほか {n}種',
        gapLook: 'マップ未収録のコード・不明ファイル',
        gapTests: 'テストファイル',
        gapTestsShort: 'テスト',
        gapTestsHint: '除外フォルダのためテストからの呼び出しは表示されません。',
        gapQuiet: 'ドキュメント・設定・画像など',
        gapQuietShort: '文書・設定・画像',
        gapQuietHint: 'コードではないためマップ対象外です。',
        gapNotIndexed: 'マップに追加できなかったファイル',
        gapUnknownFormats: '形式不明でスキップしたファイル',
        gapPartial: '一部のみ読み込んだファイル',
        gapPartialHint: 'ファイル内の一部の行を読み込めませんでした。その行の関数や呼び出しが抜けることがあります。',
        gapUnusable: '読み込めなかったファイル',
        gapUnusableHint: '大半を読み込めませんでした。直接開いて確認してください。',
        viewFilesCount: '{n}件のファイルを表示',
        partialSuffix: '（一部）',
        filesTruncated: '件数が多いため先頭 {n} 件のみ表示しています。',
        covTitle: 'マップが読めなかった範囲',
        covAllIn: 'すべてのコードがマップに含まれています。',
        covMissingPrefix: '「確認が必要な範囲」のファイルは上の結果から抜ける場合があります。',
        covClickToCheck: 'ファイル名をクリックして直接確認してください。',
        covDirectCheck: '直接ご確認ください。',
        covCheckScope: '確認が必要な範囲',
        covAriaUnread: 'マップで読み込めなかったコード範囲',
        covNonCodeTitle: 'マップ対象外のファイル',
        covFootnote: 'マップにないファイルや実行時のみの呼び出しは一覧に出ません。表示されなくても参照がないとは限りません。',
        pillLoading: '読み込み中',
        pillOff: 'オフ',
        pillNoRepo: 'リポジトリなし',
        pillIndexing: '解析中',
        pillEngineMissing: '解析ツールが必要',
        pillFailed: '再確認が必要',
        pillUnavailable: '接続を確認',
        pillAllRead: '全コード読込済み',
        pillSomeUnread: '一部未読のコードあり',
        pillUnknownScope: '読込範囲が未確認',
        assistLine: 'この会話で AI にコード位置・メモを {total} 回伝えました。',
        sumReadingTitle: 'コードマップを読み込んでいます',
        sumReadingLine: '完了するとプロジェクト構造と今回の変更箇所を表示します。',
        sumNoChangeTitle: 'この依頼での変更はまだありません',
        sumNoChangeLine: '下でプロジェクト構造を見るか、コーディングを依頼してください。',
        sumPendingTitle: 'この依頼で変わった箇所を確認中',
        sumUnavailTitle: 'この依頼で変わった箇所を確認できませんでした',
        sumEditedTitle: 'この依頼で {n} 件のファイルを編集しました',
        sumCheckingImpact: '影響し得る箇所を確認しています。',
        sumImpactCount: '影響し得る箇所が {n} 件あります。',
        sumNoImpactFound: 'マップ内で影響し得る箇所は見つかりませんでした。',
        sumPartialLink: '一部ファイルの関連を確認できませんでした。',
        sumPartialNoFiles: '確認できた範囲で変更ファイルは見つかりませんでした',
        sumNoEditedFiles: 'この依頼で変更されたファイルはありません',
        sumReindexing: 'マップを再読込中です。完了後に関連箇所を再確認します。',
        sumMapReadAll: 'マップが全コードを読み込みました。',
        sumWarnSome: '未読のコードがあるため結果に抜けがある可能性があります。下をご確認ください。',
        sumWarnUnknown: '未読範囲を確認できませんでした。抜けがある可能性があります。',
        sumAria: 'この依頼の結果',
        callersTitle: '{name} の呼び出し元',
        callersZero: 'マップで呼び出し元が見つかりませんでした。未確認とは異なるため未読範囲もあわせて確認してください。',
        callersHiddenCount: '呼び出し元が {total} 件ありますが位置を表示できませんでした。',
        callersUnavailable: 'マップ上の呼び出し元を表示できません。',
        callersShowingSubset: '{total} 件中 {shown} 件を表示しています。',
        kinds: { Function: '関数', Method: 'メソッド', Class: 'クラス', Interface: 'インターフェース', Type: '型', Enum: '列挙型', Variable: '変数', Constant: '定数', Field: 'フィールド', Property: 'プロパティ', Module: 'モジュール', File: 'ファイル' },
        kindFallback: '定義',
        linesRange: '{start}{end}行目',
        outlineTitle: '関数アウトライン',
        close: '閉じる',
        openLineAria: '{name} の行を開く',
        open: '開く',
        outlineEmpty: 'このファイルから抽出されたシンボルがありません。',
        overviewTitle: 'プロジェクト概要',
        overviewFallbackDesc: 'このリポジトリの主要領域とよく参照される中心ファイルを整理しています。',
        overviewWaitDesc: 'マップの読み込みが終わると主要領域と中心ファイルが表示されます。',
        areasTitle: '主要領域',
        areasFileCount: ' · {n}件',
        repoTop: 'リポジトリルート',
        hubsTitle: 'よく参照される中心ファイル',
        hubRefs: ' · 参照 {n}件',
        viewOutlineAria: '{file} のアウトラインを見る',
        viewOutline: 'アウトライン',
        roleCore: 'コア実装コード',
        roleUi: '画面・UI',
        roleServer: 'サーバー・API',
        rolePlugins: 'プラグイン・モジュール',
        roleTests: 'テスト',
        roleDocs: 'ドキュメント',
        roleTools: 'ツール・スクリプト',
        roleAssets: '静的ファイル・i18n',
        roleRoot: 'ルートファイル',
        roleArea: '作業領域',
        memCaution: '注意',
        memDecision: '決定',
        memFact: '事実',
        memTitle: 'プロジェクト記憶と注意点',
        memDesc: 'ここに残した決定や注意点は次回以降の作業でも AI が参照します。この PC のみに保存されます。',
        memRelatedFiles: '関連ファイル: {files}',
        memDeleteAria: '記憶を削除 · {snippet}',
        memDelete: '削除',
        memEmpty: '保存された記憶はまだありません。AI に頼むか下から手動で追加できます。',
        memAddSummary: '記憶を手動で追加',
        memKindLabel: '種類',
        memFilesLabel: '関連ファイル（任意）',
        memFilesPlaceholder: '例 · src/auth.js',
        memTextLabel: '覚える内容',
        memTextPlaceholder: '例 · ログイン検証ルールは勝手に変えないでください',
        memSubmit: '保存する',
        hopDirect: '直接参照',
        hopIndirect: '1段階経由で接続',
        findCallersAria: '{name} の呼び出し元を探す',
        callersBtn: '呼び出し元',
        outlineBtn: '目次',
        askCheckAria: '確認依頼を入力 · {name}',
        askCheckBtn: '確認を依頼',
        changedFilesTitle: '変更したファイル',
        showMoreFiles: 'ほか {n} 件を表示',
        repoImpactSummary: '最終コミット以降の変更全体',
        repoImpactDesc: '最後にコミット（保存）した後の変更ファイル全体です。',
        repoImpactCount: '変更 {changed}件 · 確認箇所 {total}件{more}',
        repoImpactMore: '以上',
        repoImpactNone: '解析で確認された変更ファイルはありません。',
        repoImpactError: 'リポジトリ全体の変更箇所を読み込めませんでした。',
        repoImpactWait: 'マップの準備が終わると結果を見られます。',
        reqImpactNone: 'マップ上で関連箇所が見つかりませんでした。未読範囲がある場合は関連がないとは限りません。',
        reqImpactEmpty: 'まだ確認する箇所はありません。',
        impactTitle: 'あわせて確認する箇所',
        impactFilledDesc: 'この依頼で変更したファイルとつながる箇所です。',
        impactOpenHint: ' ファイル名をクリックすると右で開きます。',
        impactEmptyDesc: 'コーディング依頼が終わると変更ファイルと関連箇所がここに表示されます。',
        welcomeNoRepoTitle: 'コードリポジトリを開いてください',
        welcomeNoRepoBody: 'Git 管理されたリポジトリフォルダで会話を開くと関数とファイルのつながりが見られます。',
        welcomeUnavailTitle: 'コードマップに接続できません',
        welcomeUnavailBody: 'DSH プラグイン画面でコードマップが有効か確認してください。',
        welcomeEngineTitle: '解析ツールを接続してください',
        welcomeEngineBody: 'Codebase Memory 実行ファイルを導入するとローカルでコード関係を調べられます。',
        welcomeEngineLink: 'Codebase Memory をダウンロード',
        welcomeFailedTitle: 'コードマップを準備できませんでした',
        welcomeFailedBody: 'Codebase Memory が動作するか確認して再試行してください。',
        welcomeOffTitleLarge: '大きなリポジトリでコードマップを使う',
        welcomeOffTitle: 'このリポジトリでコードマップを使う',
        welcomeOffBodyLarge: '追跡ファイルが {n} 件あるため自動有効化を見送りました。下のボタンで手動有効化できます。',
        welcomeOffBody: '依頼時に関連箇所を DSH が参照し、作業後は確認すべき箇所をここで見られます。',
        welcomeLocalNote: 'マップと記憶はローカルにのみ保存されます。参照された位置と記憶は DSH モデルリクエストに含まれます。',
        welcomeEnableBtn: 'このリポジトリで有効にする',
        noticeWaitReady: 'コードマップの準備が終わってからやり直してください。',
        noticeSensitive: 'API キーやトークンなどの機密情報は保存できません。',
        noticeInvalidInput: '入力した記憶やファイルパスを確認してください。',
        noticeReqFailed: '処理できませんでした。少し待ってから再度お試しください。',
        noticeMemSaved: '記憶に保存しました。',
        noticeMemDeleted: '記憶を削除しました。',
        verifyPrompt: 'コードマップで見つけた {name}（リポジトリルート基準 {location}）の呼び出し元と関連テストを確認してください。変更影響と追加検証すべき点をファイル位置付きで教えてください。',
        noticeDrafted: '確認依頼を入力欄に入れました。',
        noticeDraftFailed: '入力欄に入れられませんでした。少し待ってからもう一度押してください。',
        noticeOpenFailed: 'サイドバーでファイルを開けませんでした。ファイルタブから直接開いてください。',
        btnRetry: '再準備',
        btnRefresh: 'マップ更新',
        searchSummary: '直接検索 · AI 参照履歴',
        searchFocusNote: '直近のコーディング依頼で DSH が参照した位置です。',
        searchLabel: '関数・ファイル名またはキーワード',
        searchPlaceholder: '例 · sendResume または ログイン',
        searchBtn: '検索',
        searchNotFound: '一致する場所が見つかりませんでした。別のファイル名や関数名で探してみてください。',
        assistsHeading: 'この会話で AI に伝えた履歴',
        footerUpdated: '最終更新 {date}',
        footerElapsed: ' · {sec}秒',
        btnDisable: 'このリポジトリでオフにする',
      },
    }
    for (const code of ['es', 'fr', 'de', 'ru', 'pt']) TRANSLATIONS[code] = null
    Object.assign(TRANSLATIONS, {
      es: {
        ...null,
        tabTitle: 'Mapa de código',
        focusNoId: 'No hubo nombres de función o archivo en la petición reciente, así que no se adjuntaron ubicaciones automáticamente.',
        focusNoMatch: 'No se encontró ninguna coincidencia en el mapa para la petición reciente. Busca con otro nombre.',
        openSidebarAria: 'Abrir en barra lateral derecha · {value}',
        amountUnknown: 'Desconocido', amountNone: 'Ninguno', amountCount: '{n}', extCount: '{ext}: {n}',
        mainly: 'Mayormente {list}', unknownFormatsMore: '{list} +{n} más',
        gapLook: 'Código sin mapear o archivos desconocidos', gapTests: 'Archivos de prueba', gapTestsShort: 'Pruebas',
        gapTestsHint: 'Carpeta omitida, por lo que no aparecen llamadas dentro de pruebas.',
        gapQuiet: 'Docs, configuración, imágenes, etc.', gapQuietShort: 'Docs/config/media', gapQuietHint: 'No son código fuente.',
        gapNotIndexed: 'Archivos no indexados', gapUnknownFormats: 'Archivos omitidos por formato desconocido',
        gapPartial: 'Archivos leídos parcialmente', gapPartialHint: 'No se pudieron leer algunas líneas.',
        gapUnusable: 'Archivos ilegibles', gapUnusableHint: 'No se pudo leer la mayor parte del archivo. Revísalo directamente.',
        viewFilesCount: 'Ver {n} archivos', partialSuffix: ' (parcial)', filesTruncated: 'Mostrando solo los primeros {n}.',
        covTitle: 'Cobertura no leída', covAllIn: 'Todo el código está en el mapa.',
        covMissingPrefix: 'Los archivos en «Requiere revisión» pueden faltar arriba. ',
        covClickToCheck: 'Haz clic en un archivo para revisarlo.', covDirectCheck: 'Revísalos directamente.',
        covCheckScope: 'Requiere revisión', covAriaUnread: 'Código no leído por el mapa', covNonCodeTitle: 'Archivos excluidos',
        covFootnote: 'Archivos sin mapear o llamadas dinámicas no aparecen aquí.',
        pillLoading: 'Cargando', pillOff: 'Desactivado', pillNoRepo: 'Sin repositorio', pillIndexing: 'Indexando',
        pillEngineMissing: 'Falta herramienta', pillFailed: 'Reintentar', pillUnavailable: 'Revisar conexión',
        pillAllRead: 'Todo leído', pillSomeUnread: 'Parte sin leer', pillUnknownScope: 'Cobertura desconocida',
        assistLine: 'Se compartieron ubicaciones y notas con la IA {total} veces.',
        sumReadingTitle: 'Leyendo el mapa', sumReadingLine: 'La estructura y los cambios aparecerán al terminar.',
        sumNoChangeTitle: 'Aún sin cambios en esta petición', sumNoChangeLine: 'Explora la estructura abajo o pide un cambio de código.',
        sumPendingTitle: 'Revisando cambios de esta petición', sumUnavailTitle: 'No se pudieron comprobar los cambios',
        sumEditedTitle: 'Se editaron {n} archivos', sumCheckingImpact: 'Buscando impactos posibles.',
        sumImpactCount: '{n} lugares posibles que revisar.', sumNoImpactFound: 'No se encontraron impactos en el mapa.',
        sumPartialLink: 'No se pudieron verificar enlaces de algunos archivos.',
        sumPartialNoFiles: 'Sin archivos cambiados en el alcance legible', sumNoEditedFiles: 'No se editó ningún archivo',
        sumReindexing: 'Actualizando el mapa; se volverá a comprobar al terminar.',
        sumMapReadAll: 'El mapa leyó todo el código.', sumWarnSome: 'Falta código por leer; puede haber omisiones.', sumWarnUnknown: 'Cobertura no verificada.',
        sumAria: 'Resumen de impacto', callersTitle: 'Usos de {name}',
        callersZero: 'No se encontraron usos en el mapa.', callersHiddenCount: 'Hay {total} usos sin ubicación visible.',
        callersUnavailable: 'No se pueden mostrar los usos.', callersShowingSubset: 'Mostrando {shown} de {total} usos.',
        kinds: { Function: 'Función', Method: 'Método', Class: 'Clase', Interface: 'Interfaz', Type: 'Tipo', Enum: 'Enum', Variable: 'Variable', Constant: 'Constante', Field: 'Campo', Property: 'Propiedad', Module: 'Módulo', File: 'Archivo' },
        kindFallback: 'Definición', linesRange: 'L{start}{end}', outlineTitle: 'Esquema', close: 'Cerrar',
        openLineAria: 'Abrir línea de {name}', open: 'Abrir', outlineEmpty: 'No se extrajeron símbolos.',
        overviewTitle: 'Resumen del proyecto', overviewFallbackDesc: 'Áreas principales y archivos centrales del repositorio.',
        overviewWaitDesc: 'Aparecerán al terminar de leer el mapa.', areasTitle: 'Áreas principales', areasFileCount: ' · {n} archivos',
        repoTop: 'Raíz del repositorio', hubsTitle: 'Archivos centrales', hubRefs: ' · {n} refs',
        viewOutlineAria: 'Ver esquema de {file}', viewOutline: 'Esquema',
        roleCore: 'Lógica principal', roleUi: 'Interfaz y UI', roleServer: 'Servidor y API', rolePlugins: 'Plugins y módulos',
        roleTests: 'Pruebas', roleDocs: 'Documentación', roleTools: 'Herramientas y scripts', roleAssets: 'Estáticos e i18n',
        roleRoot: 'Archivos raíz', roleArea: 'Área de trabajo',
        memCaution: 'Precaución', memDecision: 'Decisión', memFact: 'Hecho',
        memTitle: 'Memoria y precauciones', memDesc: 'Se guardan localmente para guiar futuras tareas de la IA.',
        memRelatedFiles: 'Archivos: {files}', memDeleteAria: 'Borrar nota · {snippet}', memDelete: 'Borrar',
        memEmpty: 'Sin notas guardadas aún.', memAddSummary: 'Añadir nota', memKindLabel: 'Tipo',
        memFilesLabel: 'Archivos (opcional)', memFilesPlaceholder: 'ej. src/auth.js', memTextLabel: 'Nota',
        memTextPlaceholder: 'ej. No modificar reglas de validación sin permiso', memSubmit: 'Guardar',
        hopDirect: 'Uso directo', hopIndirect: 'A 1 salto', findCallersAria: 'Buscar usos de {name}',
        callersBtn: 'Usos', outlineBtn: 'Esquema', askCheckAria: 'Pedir revisión · {name}', askCheckBtn: 'Pedir revisión',
        changedFilesTitle: 'Archivos modificados', showMoreFiles: 'Ver {n} más',
        repoImpactSummary: 'Cambios desde el último commit', repoImpactDesc: 'Todos los archivos modificados desde el último commit.',
        repoImpactCount: '{changed} archivos · {total}{more} sitios por revisar', repoImpactMore: '+',
        repoImpactNone: 'Sin archivos modificados.', repoImpactError: 'No se pudieron leer los cambios del repositorio.', repoImpactWait: 'Disponible cuando el mapa esté listo.',
        reqImpactNone: 'No hay sitios conectados en el mapa.', reqImpactEmpty: 'Nada que revisar aún.',
        impactTitle: 'Sitios para revisar juntos', impactFilledDesc: 'Archivos editados y ubicaciones conectadas.',
        impactOpenHint: ' Haz clic en un archivo para abrirlo a la derecha.', impactEmptyDesc: 'Aparecerán tras una petición de código.',
        welcomeNoRepoTitle: 'Abre un repositorio de código', welcomeNoRepoBody: 'Abre una conversación dentro de un repositorio Git para ver sus conexiones.',
        welcomeUnavailTitle: 'No se puede conectar al mapa', welcomeUnavailBody: 'Comprueba que Mapa de código esté activado en Plugins.',
        welcomeEngineTitle: 'Conecta la herramienta de análisis', welcomeEngineBody: 'Instala Codebase Memory para indexar relaciones localmente.',
        welcomeEngineLink: 'Descargar Codebase Memory', welcomeFailedTitle: 'No se pudo preparar el mapa', welcomeFailedBody: 'Verifica Codebase Memory y reintenta.',
        welcomeOffTitleLarge: 'Usar mapa en repositorio grande', welcomeOffTitle: 'Usar mapa en este repositorio',
        welcomeOffBodyLarge: 'Hay {n} archivos; activa el mapa manualmente abajo si lo deseas.',
        welcomeOffBody: 'DSH consulta ubicaciones relevantes y muestra aquí qué revisar después.',
        welcomeLocalNote: 'Mapa y notas son locales; lo referenciado se envía en la petición al modelo.',
        welcomeEnableBtn: 'Activar en este repo',
        noticeWaitReady: 'Espera a que el mapa esté listo.', noticeSensitive: 'No se pueden guardar claves ni tokens.',
        noticeInvalidInput: 'Revisa el texto o las rutas.', noticeReqFailed: 'Error al procesar. Reintenta luego.',
        noticeMemSaved: 'Guardado.', noticeMemDeleted: 'Borrado.',
        verifyPrompt: 'Revisa usos y pruebas de {name} ({location} desde la raíz del repo) y resume impacto y qué verificar.',
        noticeDrafted: 'Petición insertada en el cuadro.', noticeDraftFailed: 'No se pudo insertar.', noticeOpenFailed: 'No se pudo abrir en barra lateral.',
        btnRetry: 'Reintentar', btnRefresh: 'Actualizar', searchSummary: 'Buscar · Referencias IA',
        searchFocusNote: 'Ubicaciones consultadas por DSH recientemente.', searchLabel: 'Función, archivo o palabra clave',
        searchPlaceholder: 'ej. sendResume o login', searchBtn: 'Buscar', searchNotFound: 'Sin coincidencias.',
        assistsHeading: 'Compartido con la IA', footerUpdated: 'Actualizado {date}', footerElapsed: ' · {sec}s', btnDisable: 'Desactivar mapa',
      },
      fr: {
        tabTitle: 'Carte du code',
        focusNoId: 'Aucun nom de fonction ou de fichier dans la requête récente ; recherchez directement ici.',
        focusNoMatch: 'Aucun emplacement correspondant trouvé dans la carte. Essayez un autre nom.',
        openSidebarAria: 'Ouvrir dans le panneau droit · {value}',
        amountUnknown: 'Inconnu', amountNone: 'Aucun', amountCount: '{n}', extCount: '{ext} : {n}',
        mainly: 'Surtout {list}', unknownFormatsMore: '{list} +{n}',
        gapLook: 'Code non cartographié ou fichiers inconnus', gapTests: 'Fichiers de test', gapTestsShort: 'Tests',
        gapTestsHint: 'Dossier ignoré ; appels depuis les tests absents.',
        gapQuiet: 'Docs, config, médias, etc.', gapQuietShort: 'Docs/config/médias', gapQuietHint: 'Fichiers non-code ignorés.',
        gapNotIndexed: 'Fichiers non indexés', gapUnknownFormats: 'Formats inconnus ignorés',
        gapPartial: 'Fichiers lus partiellement', gapPartialHint: 'Certaines lignes n’ont pas été lues.',
        gapUnusable: 'Fichiers illisibles', gapUnusableHint: 'Ouvrez et vérifiez directement.',
        viewFilesCount: 'Voir {n} fichiers', partialSuffix: ' (partiel)', filesTruncated: '{n} premiers affichés.',
        covTitle: 'Zones non lues', covAllIn: 'Tout le code est dans la carte.',
        covMissingPrefix: 'Les fichiers « À vérifier » peuvent manquer ci-dessus. ', covClickToCheck: 'Cliquez pour ouvrir.', covDirectCheck: 'Vérifiez directement.',
        covCheckScope: 'À vérifier', covAriaUnread: 'Code non lu par la carte', covNonCodeTitle: 'Fichiers hors carte',
        covFootnote: 'Les fichiers non cartographiés et appels dynamiques n’apparaissent pas.',
        pillLoading: 'Chargement', pillOff: 'Désactivé', pillNoRepo: 'Aucun dépôt', pillIndexing: 'Indexation',
        pillEngineMissing: 'Outil requis', pillFailed: 'À relancer', pillUnavailable: 'Vérifier connexion',
        pillAllRead: 'Tout lu', pillSomeUnread: 'Partiel', pillUnknownScope: 'Portée inconnue',
        assistLine: '{total} emplacements/notes partagés avec l’IA.',
        sumReadingTitle: 'Lecture de la carte', sumReadingLine: 'Structure et changements affichés une fois terminé.',
        sumNoChangeTitle: 'Aucun changement pour cette requête', sumNoChangeLine: 'Explorez ci-dessous ou demandez une modification.',
        sumPendingTitle: 'Analyse des changements', sumUnavailTitle: 'Analyse impossible',
        sumEditedTitle: '{n} fichiers modifiés', sumCheckingImpact: 'Recherche d’impacts potentiels.',
        sumImpactCount: '{n} endroits à vérifier.', sumNoImpactFound: 'Aucun impact trouvé.',
        sumPartialLink: 'Liens de certains fichiers non vérifiés.',
        sumPartialNoFiles: 'Aucun changement dans la portée lisible', sumNoEditedFiles: 'Aucun fichier modifié',
        sumReindexing: 'Actualisation en cours.', sumMapReadAll: 'Tout le code a été lu.',
        sumWarnSome: 'Code partiellement lu ; résultats potentiellement incomplets.', sumWarnUnknown: 'Portée non lue inconnue.',
        sumAria: 'Résumé', callersTitle: 'Appelants de {name}',
        callersZero: 'Aucun appelant trouvé dans la carte.', callersHiddenCount: '{total} appelants non affichables.',
        callersUnavailable: 'Affichage impossible.', callersShowingSubset: '{shown} sur {total} affichés.',
        kinds: { Function: 'Fonction', Method: 'Méthode', Class: 'Classe', Interface: 'Interface', Type: 'Type', Enum: 'Énum', Variable: 'Variable', Constant: 'Constante', Field: 'Champ', Property: 'Propriété', Module: 'Module', File: 'Fichier' },
        kindFallback: 'Définition', linesRange: 'L{start}{end}', outlineTitle: 'Plan', close: 'Fermer',
        openLineAria: 'Ouvrir {name}', open: 'Ouvrir', outlineEmpty: 'Aucun symbole extrait.',
        overviewTitle: 'Aperçu du projet', overviewFallbackDesc: 'Zones principales et fichiers centraux.',
        overviewWaitDesc: 'Disponible après l’indexation.', areasTitle: 'Zones principales', areasFileCount: ' · {n} fichiers',
        repoTop: 'Racine du dépôt', hubsTitle: 'Fichiers centraux', hubRefs: ' · {n} réfs',
        viewOutlineAria: 'Plan de {file}', viewOutline: 'Plan',
        roleCore: 'Logique principale', roleUi: 'Interface UI', roleServer: 'Serveur & API', rolePlugins: 'Plugins & modules',
        roleTests: 'Tests', roleDocs: 'Documentation', roleTools: 'Outils & scripts', roleAssets: 'Ressources & i18n',
        roleRoot: 'Fichiers racine', roleArea: 'Espace de travail',
        memCaution: 'Attention', memDecision: 'Décision', memFact: 'Fait',
        memTitle: 'Mémoire et précautions', memDesc: 'Enregistré localement pour guider les tâches futures.',
        memRelatedFiles: 'Fichiers : {files}', memDeleteAria: 'Supprimer · {snippet}', memDelete: 'Supprimer',
        memEmpty: 'Aucune note enregistrée.', memAddSummary: 'Ajouter une note', memKindLabel: 'Type',
        memFilesLabel: 'Fichiers (optionnel)', memFilesPlaceholder: 'ex. src/auth.js', memTextLabel: 'Contenu',
        memTextPlaceholder: 'ex. Ne pas modifier la validation sans accord', memSubmit: 'Enregistrer',
        hopDirect: 'Direct', hopIndirect: 'Via 1 saut', findCallersAria: 'Appelants de {name}',
        callersBtn: 'Appelants', outlineBtn: 'Plan', askCheckAria: 'Demander vérification · {name}', askCheckBtn: 'À vérifier',
        changedFilesTitle: 'Fichiers modifiés', showMoreFiles: '+{n} autres',
        repoImpactSummary: 'Tout depuis le dernier commit', repoImpactDesc: 'Tous les fichiers modifiés depuis le dernier commit.',
        repoImpactCount: '{changed} modifiés · {total}{more} points à vérifier', repoImpactMore: '+',
        repoImpactNone: 'Aucun fichier modifié.', repoImpactError: 'Impossible de lire les changements.', repoImpactWait: 'Disponible après préparation.',
        reqImpactNone: 'Aucun lien trouvé.', reqImpactEmpty: 'Rien à vérifier pour l’instant.',
        impactTitle: 'À vérifier ensemble', impactFilledDesc: 'Fichiers modifiés et emplacements liés.',
        impactOpenHint: ' Cliquez pour ouvrir à droite.', impactEmptyDesc: 'Apparaît après une requête de code.',
        welcomeNoRepoTitle: 'Ouvrir un dépôt Git', welcomeNoRepoBody: 'Ouvrez une conversation dans un dossier Git.',
        welcomeUnavailTitle: 'Carte inaccessible', welcomeUnavailBody: 'Vérifiez que Carte du code est activée dans Plugins.',
        welcomeEngineTitle: 'Outil d’analyse requis', welcomeEngineBody: 'Installez Codebase Memory pour indexer localement.',
        welcomeEngineLink: 'Télécharger Codebase Memory', welcomeFailedTitle: 'Échec de préparation', welcomeFailedBody: 'Vérifiez Codebase Memory et réessayez.',
        welcomeOffTitleLarge: 'Activer sur grand dépôt', welcomeOffTitle: 'Utiliser dans ce dépôt',
        welcomeOffBodyLarge: '{n} fichiers suivis ; activation manuelle ci-dessous.',
        welcomeOffBody: 'DSH référence le contexte pertinent et affiche ici quoi vérifier.',
        welcomeLocalNote: 'Stockage local uniquement ; les extraits référencés sont envoyés au modèle DSH.',
        welcomeEnableBtn: 'Activer pour ce dépôt',
        noticeWaitReady: 'Attendez que la carte soit prête.', noticeSensitive: 'Impossible d’enregistrer clés ou jetons.',
        noticeInvalidInput: 'Vérifiez la note ou les chemins.', noticeReqFailed: 'Échec de la requête.',
        noticeMemSaved: 'Enregistré.', noticeMemDeleted: 'Supprimé.',
        verifyPrompt: 'Vérifie les appelants et tests liés à {name} ({location}) et résume l’impact avec les emplacements.',
        noticeDrafted: 'Demande insérée dans la saisie.', noticeDraftFailed: 'Insertion impossible.', noticeOpenFailed: 'Ouverture impossible.',
        btnRetry: 'Réessayer', btnRefresh: 'Actualiser', searchSummary: 'Recherche · Références IA',
        searchFocusNote: 'Emplacements utilisés récemment.', searchLabel: 'Fonction, fichier ou mot-clé',
        searchPlaceholder: 'ex. sendResume ou login', searchBtn: 'Chercher', searchNotFound: 'Aucun résultat.',
        assistsHeading: 'Partagé avec l’IA', footerUpdated: 'Mis à jour {date}', footerElapsed: ' · {sec}s', btnDisable: 'Désactiver pour ce dépôt',
      },
      de: {
        tabTitle: 'Code-Karte',
        focusNoId: 'Kein Funktions- oder Dateiname in der letzten Anfrage; suchen Sie hier direkt.',
        focusNoMatch: 'Kein passender Treffer gefunden. Versuchen Sie einen anderen Namen.',
        openSidebarAria: 'Rechts öffnen · {value}',
        amountUnknown: 'Unbekannt', amountNone: 'Keine', amountCount: '{n}', extCount: '{ext}: {n}',
        mainly: 'Meist {list}', unknownFormatsMore: '{list} +{n}',
        gapLook: 'Nicht erfasster Code / unbekannte Dateien', gapTests: 'Testdateien', gapTestsShort: 'Tests',
        gapTestsHint: 'Übersprungener Ordner; Test-Aufrufe fehlen.',
        gapQuiet: 'Doku, Konfiguration, Medien', gapQuietShort: 'Doku/Config/Medien', gapQuietHint: 'Keine Codedateien.',
        gapNotIndexed: 'Nicht indizierte Dateien', gapUnknownFormats: 'Unbekannte Formate übersprungen',
        gapPartial: 'Teilweise gelesene Dateien', gapPartialHint: 'Einige Zeilen nicht geparst.',
        gapUnusable: 'Unlesbare Dateien', gapUnusableHint: 'Bitte direkt prüfen.',
        viewFilesCount: '{n} Dateien anzeigen', partialSuffix: ' (teilweise)', filesTruncated: 'Nur erste {n} angezeigt.',
        covTitle: 'Nicht gelesener Bereich', covAllIn: 'Gesamter Code erfasst.',
        covMissingPrefix: 'Dateien unter „Zu prüfen“ können oben fehlen. ', covClickToCheck: 'Klicken zum Prüfen.', covDirectCheck: 'Bitte direkt prüfen.',
        covCheckScope: 'Zu prüfen', covAriaUnread: 'Nicht gelesener Bereich', covNonCodeTitle: 'Ausgeschlossene Dateien',
        covFootnote: 'Nicht erfasste Dateien oder dynamische Aufrufe erscheinen hier nicht.',
        pillLoading: 'Lädt', pillOff: 'Aus', pillNoRepo: 'Kein Repo', pillIndexing: 'Liest',
        pillEngineMissing: 'Tool nötig', pillFailed: 'Neu prüfen', pillUnavailable: 'Verbindung prüfen',
        pillAllRead: 'Alles gelesen', pillSomeUnread: 'Teilweise ungelesen', pillUnknownScope: 'Bereich unbekannt',
        assistLine: '{total}-mal Codeorte/Notizen an KI gemeldet.',
        sumReadingTitle: 'Karte wird gelesen', sumReadingLine: 'Struktur und Änderungen erscheinen gleich.',
        sumNoChangeTitle: 'Noch keine Änderungen', sumNoChangeLine: 'Unten erkunden oder Code-Änderung anfragen.',
        sumPendingTitle: 'Prüfe Änderungen', sumUnavailTitle: 'Änderungen nicht prüfbar',
        sumEditedTitle: '{n} Dateien bearbeitet', sumCheckingImpact: 'Prüfe mögliche Auswirkungen.',
        sumImpactCount: '{n} Stellen zu prüfen.', sumNoImpactFound: 'Keine betroffenen Stellen gefunden.',
        sumPartialLink: 'Verknüpfungen einiger Dateien unklar.',
        sumPartialNoFiles: 'Keine Änderungen im lesbaren Bereich', sumNoEditedFiles: 'Keine Dateien bearbeitet',
        sumReindexing: 'Aktualisiere Karte; prüfe danach erneut.', sumMapReadAll: 'Gesamter Code gelesen.',
        sumWarnSome: 'Einige Dateien nicht lesbar.', sumWarnUnknown: 'Abdeckung unbekannt.',
        sumAria: 'Ergebnis', callersTitle: 'Aufrufer von {name}',
        callersZero: 'Keine Aufrufer gefunden.', callersHiddenCount: '{total} Aufrufer nicht anzeigbar.',
        callersUnavailable: 'Nicht anzeigbar.', callersShowingSubset: '{shown} von {total} angezeigt.',
        kinds: { Function: 'Funktion', Method: 'Methode', Class: 'Klasse', Interface: 'Interface', Type: 'Typ', Enum: 'Enum', Variable: 'Variable', Constant: 'Konstante', Field: 'Feld', Property: 'Eigenschaft', Module: 'Modul', File: 'Datei' },
        kindFallback: 'Definition', linesRange: 'Z{start}{end}', outlineTitle: 'Gliederung', close: 'Schließen',
        openLineAria: '{name} öffnen', open: 'Öffnen', outlineEmpty: 'Keine Symbole.',
        overviewTitle: 'Projektübersicht', overviewFallbackDesc: 'Hauptbereiche und zentrale Dateien.',
        overviewWaitDesc: 'Erscheint nach dem Einlesen.', areasTitle: 'Hauptbereiche', areasFileCount: ' · {n} Dateien',
        repoTop: 'Repo-Stammverzeichnis', hubsTitle: 'Zentrale Dateien', hubRefs: ' · {n} Refs',
        viewOutlineAria: 'Gliederung von {file}', viewOutline: 'Gliederung',
        roleCore: 'Kernlogik', roleUi: 'Oberfläche & UI', roleServer: 'Server & API', rolePlugins: 'Plugins & Module',
        roleTests: 'Tests', roleDocs: 'Dokumentation', roleTools: 'Tools & Skripte', roleAssets: 'Statisch & i18n',
        roleRoot: 'Stammdateien', roleArea: 'Arbeitsbereich',
        memCaution: 'Hinweis', memDecision: 'Entscheidung', memFact: 'Fakt',
        memTitle: 'Projektgedächtnis & Hinweise', memDesc: 'Lokal gespeichert als Kontext für künftige Aufgaben.',
        memRelatedFiles: 'Dateien: {files}', memDeleteAria: 'Löschen · {snippet}', memDelete: 'Löschen',
        memEmpty: 'Noch keine Notizen.', memAddSummary: 'Notiz hinzufügen', memKindLabel: 'Art',
        memFilesLabel: 'Dateien (optional)', memFilesPlaceholder: 'z. B. src/auth.js', memTextLabel: 'Inhalt',
        memTextPlaceholder: 'z. B. Login-Prüfung nicht eigenmächtig ändern', memSubmit: 'Speichern',
        hopDirect: 'Direkt', hopIndirect: 'Über 1 Zwischenschritt', findCallersAria: 'Aufrufer von {name}',
        callersBtn: 'Aufrufer', outlineBtn: 'Gliederung', askCheckAria: 'Prüfung anfragen · {name}', askCheckBtn: 'Prüfen lassen',
        changedFilesTitle: 'Geänderte Dateien', showMoreFiles: '{n} weitere',
        repoImpactSummary: 'Alles seit letztem Commit', repoImpactDesc: 'Alle geänderten Dateien seit dem letzten Commit.',
        repoImpactCount: '{changed} Dateien · {total}{more} Stellen', repoImpactMore: '+',
        repoImpactNone: 'Keine Änderungen erkannt.', repoImpactError: 'Änderungen nicht lesbar.', repoImpactWait: 'Nach Vorbereitung verfügbar.',
        reqImpactNone: 'Keine verknüpften Stellen gefunden.', reqImpactEmpty: 'Noch nichts zu prüfen.',
        impactTitle: 'Mitprüfen', impactFilledDesc: 'Bearbeitete Dateien und verknüpfte Stellen.',
        impactOpenHint: ' Dateiname öffnet rechts.', impactEmptyDesc: 'Erscheint nach Code-Anfragen.',
        welcomeNoRepoTitle: 'Code-Repository öffnen', welcomeNoRepoBody: 'In einem Git-Ordner öffnen, um Verbindungen zu sehen.',
        welcomeUnavailTitle: 'Karte nicht erreichbar', welcomeUnavailBody: 'Prüfen Sie die Plugin-Aktivierung in DSH.',
        welcomeEngineTitle: 'Analysetool verbinden', welcomeEngineBody: 'Codebase Memory installieren, um lokal zu indizieren.',
        welcomeEngineLink: 'Codebase Memory herunterladen', welcomeFailedTitle: 'Vorbereitung fehlgeschlagen', welcomeFailedBody: 'Codebase Memory prüfen und erneut versuchen.',
        welcomeOffTitleLarge: 'Karte in großem Repo nutzen', welcomeOffTitle: 'Karte hier aktivieren',
        welcomeOffBodyLarge: '{n} Dateien; manuell unten aktivierbar.',
        welcomeOffBody: 'DSH nutzt relevante Orte beim Programmieren.',
        welcomeLocalNote: 'Karte und Notizen bleiben lokal; genutzte Orte gehen an das DSH-Modell.',
        welcomeEnableBtn: 'Hier aktivieren',
        noticeWaitReady: 'Bitte warten, bis die Karte bereit ist.', noticeSensitive: 'Keine Secrets oder Token speichern.',
        noticeInvalidInput: 'Eingabe oder Pfade prüfen.', noticeReqFailed: 'Fehlgeschlagen. Später erneut versuchen.',
        noticeMemSaved: 'Gespeichert.', noticeMemDeleted: 'Gelöscht.',
        verifyPrompt: 'Bitte Aufrufer und Tests für {name} ({location}) prüfen und Auswirkungen mit Dateipositionen nennen.',
        noticeDrafted: 'Prüfanfrage eingefügt.', noticeDraftFailed: 'Einfügen fehlgeschlagen.', noticeOpenFailed: 'Öffnen fehlgeschlagen.',
        btnRetry: 'Neu starten', btnRefresh: 'Aktualisieren', searchSummary: 'Direkt suchen · KI-Kontext',
        searchFocusNote: 'Zuletzt von DSH genutzte Orte.', searchLabel: 'Funktion, Datei oder Stichwort',
        searchPlaceholder: 'z. B. sendResume', searchBtn: 'Suchen', searchNotFound: 'Nichts gefunden.',
        assistsHeading: 'Mit KI geteilt', footerUpdated: 'Stand {date}', footerElapsed: ' · {sec}s', btnDisable: 'Hier deaktivieren',
      },
      ru: {
        tabTitle: 'Карта кода',
        focusNoId: 'В последнем запросе не было имён функций или файлов; найдите здесь вручную.',
        focusNoMatch: 'Совпадений в карте не найдено. Попробуйте другое имя.',
        openSidebarAria: 'Открыть справа · {value}',
        amountUnknown: 'Неизвестно', amountNone: 'Нет', amountCount: '{n}', extCount: '{ext}: {n}',
        mainly: 'В основном {list}', unknownFormatsMore: '{list} +{n}',
        gapLook: 'Неиндексированный код / неизвестные файлы', gapTests: 'Тесты', gapTestsShort: 'Тесты',
        gapTestsHint: 'Пропущенная папка; вызовы из тестов не видны.',
        gapQuiet: 'Документация, конфиги, медиа', gapQuietShort: 'Доки/конфиги/медиа', gapQuietHint: 'Не исходный код.',
        gapNotIndexed: 'Не добавлено в карту', gapUnknownFormats: 'Неизвестный формат',
        gapPartial: 'Прочитано частично', gapPartialHint: 'Часть строк не распознана.',
        gapUnusable: 'Нечитаемые файлы', gapUnusableHint: 'Проверьте файл вручную.',
        viewFilesCount: 'Показать {n} файлов', partialSuffix: ' (частично)', filesTruncated: 'Показаны первые {n}.',
        covTitle: 'Непрочитанная область', covAllIn: 'Весь код в карте.',
        covMissingPrefix: 'Файлы ниже могут отсутствовать в результатах выше. ', covClickToCheck: 'Нажмите для проверки.', covDirectCheck: 'Проверьте вручную.',
        covCheckScope: 'Требует проверки', covAriaUnread: 'Непрочитанный код', covNonCodeTitle: 'Исключённые файлы',
        covFootnote: 'Динамические вызовы и исключённые файлы здесь не отображаются.',
        pillLoading: 'Загрузка', pillOff: 'Выкл', pillNoRepo: 'Нет репо', pillIndexing: 'Индексация',
        pillEngineMissing: 'Нужен инструмент', pillFailed: 'Повторить', pillUnavailable: 'Нет связи',
        pillAllRead: 'Всё прочитано', pillSomeUnread: 'Частично', pillUnknownScope: 'Охват неизвестен',
        assistLine: 'Передано AI мест и заметок: {total}.',
        sumReadingTitle: 'Чтение карты кода', sumReadingLine: 'Структура и изменения появятся по завершении.',
        sumNoChangeTitle: 'Изменений пока нет', sumNoChangeLine: 'Изучите структуру ниже или попросите изменить код.',
        sumPendingTitle: 'Проверка изменений', sumUnavailTitle: 'Не удалось проверить изменения',
        sumEditedTitle: 'Изменено файлов: {n}', sumCheckingImpact: 'Поиск затронутых мест.',
        sumImpactCount: 'Возможных мест влияния: {n}.', sumNoImpactFound: 'Затронутых мест не найдено.',
        sumPartialLink: 'Связи некоторых файлов не проверены.',
        sumPartialNoFiles: 'В доступной области изменений нет', sumNoEditedFiles: 'Файлы не изменялись',
        sumReindexing: 'Обновление карты; проверка обновится после.', sumMapReadAll: 'Весь код прочитан.',
        sumWarnSome: 'Часть кода не прочитана; возможны пропуски.', sumWarnUnknown: 'Охват не подтверждён.',
        sumAria: 'Итоги', callersTitle: 'Вызовы {name}',
        callersZero: 'Вызовы не найдены.', callersHiddenCount: 'Найдено {total}, позиции скрыты.',
        callersUnavailable: 'Невозможно показать вызовы.', callersShowingSubset: 'Показано {shown} из {total}.',
        kinds: { Function: 'Функция', Method: 'Метод', Class: 'Класс', Interface: 'Интерфейс', Type: 'Тип', Enum: 'Enum', Variable: 'Переменная', Constant: 'Константа', Field: 'Поле', Property: 'Свойство', Module: 'Модуль', File: 'Файл' },
        kindFallback: 'Определение', linesRange: 'Стр. {start}{end}', outlineTitle: 'Структура файла', close: 'Закрыть',
        openLineAria: 'Открыть строку {name}', open: 'Открыть', outlineEmpty: 'Символы не найдены.',
        overviewTitle: 'Обзор проекта', overviewFallbackDesc: 'Основные области и ключевые файлы.',
        overviewWaitDesc: 'Появится после индексации.', areasTitle: 'Области', areasFileCount: ' · {n} файлов',
        repoTop: 'Корень репо', hubsTitle: 'Ключевые файлы', hubRefs: ' · ссылок: {n}',
        viewOutlineAria: 'Структура {file}', viewOutline: 'Структура',
        roleCore: 'Основной код', roleUi: 'Интерфейс и UI', roleServer: 'Сервер и API', rolePlugins: 'Плагины и модули',
        roleTests: 'Тесты', roleDocs: 'Документация', roleTools: 'Скрипты', roleAssets: 'Ресурсы и i18n',
        roleRoot: 'Корневые файлы', roleArea: 'Область',
        memCaution: 'Внимание', memDecision: 'Решение', memFact: 'Факт',
        memTitle: 'Память проекта и заметки', memDesc: 'Хранится локально и помогает AI в будущих задачах.',
        memRelatedFiles: 'Файлы: {files}', memDeleteAria: 'Удалить · {snippet}', memDelete: 'Удалить',
        memEmpty: 'Заметок пока нет.', memAddSummary: 'Добавить заметку', memKindLabel: 'Тип',
        memFilesLabel: 'Файлы (необяз.)', memFilesPlaceholder: 'напр. src/auth.js', memTextLabel: 'Текст',
        memTextPlaceholder: 'напр. Не менять правила входа без спроса', memSubmit: 'Сохранить',
        hopDirect: 'Прямой вызов', hopIndirect: 'Через 1 шаг', findCallersAria: 'Найти вызовы {name}',
        callersBtn: 'Вызовы', outlineBtn: 'Структура', askCheckAria: 'Запрос проверки · {name}', askCheckBtn: 'Проверить',
        changedFilesTitle: 'Изменённые файлы', showMoreFiles: 'Ещё {n}',
        repoImpactSummary: 'Всё с последнего коммита', repoImpactDesc: 'Все изменённые файлы после последнего коммита.',
        repoImpactCount: 'Файлов: {changed} · мест: {total}{more}', repoImpactMore: '+',
        repoImpactNone: 'Изменений не обнаружено.', repoImpactError: 'Не удалось прочитать изменения.', repoImpactWait: 'Будет доступно после подготовки.',
        reqImpactNone: 'Связанных мест не найдено.', reqImpactEmpty: 'Пока нечего проверять.',
        impactTitle: 'Проверить вместе', impactFilledDesc: 'Изменённые файлы и связанные места.',
        impactOpenHint: ' Нажмите на имя файла для открытия справа.', impactEmptyDesc: 'Появится после запроса на изменение кода.',
        welcomeNoRepoTitle: 'Откройте Git-репозиторий', welcomeNoRepoBody: 'Откройте диалог в папке Git-репозитория.',
        welcomeUnavailTitle: 'Нет доступа к карте кода', welcomeUnavailBody: 'Проверьте, включён ли плагин в DSH.',
        welcomeEngineTitle: 'Подключите анализатор', welcomeEngineBody: 'Установите Codebase Memory для локального анализа.',
        welcomeEngineLink: 'Скачать Codebase Memory', welcomeFailedTitle: 'Ошибка подготовки карты', welcomeFailedBody: 'Проверьте Codebase Memory и повторите.',
        welcomeOffTitleLarge: 'Большой репозиторий', welcomeOffTitle: 'Использовать карту кода',
        welcomeOffBodyLarge: 'Файлов: {n}. Включите вручную ниже при необходимости.',
        welcomeOffBody: 'DSH подбирает нужные места кода и показывает область влияния.',
        welcomeLocalNote: 'Карта и заметки хранятся локально; ссылки передаются модели DSH.',
        welcomeEnableBtn: 'Включить для репозитория',
        noticeWaitReady: 'Дождитесь готовности карты кода.', noticeSensitive: 'Нельзя сохранять ключи и токены.',
        noticeInvalidInput: 'Проверьте текст или пути к файлам.', noticeReqFailed: 'Ошибка запроса. Повторите позже.',
        noticeMemSaved: 'Сохранено.', noticeMemDeleted: 'Удалено.',
        verifyPrompt: 'Проверь вызовы и тесты для {name} ({location} от корня репо) и опиши влияние.',
        noticeDrafted: 'Запрос вставлен в поле ввода.', noticeDraftFailed: 'Не удалось вставить.', noticeOpenFailed: 'Не удалось открыть сбоку.',
        btnRetry: 'Повторить', btnRefresh: 'Обновить', searchSummary: 'Поиск · Контекст AI',
        searchFocusNote: 'Места, использованные DSH недавно.', searchLabel: 'Функция, файл или слово',
        searchPlaceholder: 'напр. sendResume', searchBtn: 'Найти', searchNotFound: 'Ничего не найдено.',
        assistsHeading: 'Передано AI', footerUpdated: 'Обновлено {date}', footerElapsed: ' · {sec}с', btnDisable: 'Отключить для репо',
      },
      pt: {
        tabTitle: 'Mapa de Código',
        focusNoId: 'Nenhum nome de função ou arquivo apareceu no pedido recente; pesquise diretamente aqui.',
        focusNoMatch: 'Nenhum local correspondente encontrado no mapa. Tente outro nome.',
        openSidebarAria: 'Abrir na barra lateral direita · {value}',
        amountUnknown: 'Desconhecido', amountNone: 'Nenhum', amountCount: '{n}', extCount: '{ext}: {n}',
        mainly: 'Principalmente {list}', unknownFormatsMore: '{list} +{n}',
        gapLook: 'Código não mapeado ou desconhecido', gapTests: 'Arquivos de teste', gapTestsShort: 'Testes',
        gapTestsHint: 'Pasta ignorada; chamadas em testes não aparecem.',
        gapQuiet: 'Docs, config, mídia, etc.', gapQuietShort: 'Docs/config/mídia', gapQuietHint: 'Não são arquivos de código.',
        gapNotIndexed: 'Arquivos não indexados', gapUnknownFormats: 'Formatos desconhecidos ignorados',
        gapPartial: 'Lidos parcialmente', gapPartialHint: 'Algumas linhas não puderam ser analisadas.',
        gapUnusable: 'Ilegíveis', gapUnusableHint: 'Abra e verifique diretamente.',
        viewFilesCount: 'Ver {n} arquivos', partialSuffix: ' (parcial)', filesTruncated: 'Mostrando apenas os primeiros {n}.',
        covTitle: 'Cobertura não lida', covAllIn: 'Todo o código está no mapa.',
        covMissingPrefix: 'Arquivos em “Requer atenção” podem faltar acima. ', covClickToCheck: 'Clique para abrir.', covDirectCheck: 'Verifique diretamente.',
        covCheckScope: 'Requer atenção', covAriaUnread: 'Código não lido pelo mapa', covNonCodeTitle: 'Arquivos fora do mapa',
        covFootnote: 'Arquivos fora do mapa ou chamadas dinâmicas não aparecem.',
        pillLoading: 'Carregando', pillOff: 'Desativado', pillNoRepo: 'Sem repositório', pillIndexing: 'Indexando',
        pillEngineMissing: 'Ferramenta necessária', pillFailed: 'Tentar novamente', pillUnavailable: 'Verificar conexão',
        pillAllRead: 'Tudo lido', pillSomeUnread: 'Parte não lida', pillUnknownScope: 'Cobertura desconhecida',
        assistLine: 'Locais e notas compartilhados com a IA {total} vezes.',
        sumReadingTitle: 'Lendo mapa de código', sumReadingLine: 'Estrutura e alterações aparecerão ao concluir.',
        sumNoChangeTitle: 'Nenhuma alteração neste pedido', sumNoChangeLine: 'Explore a estrutura abaixo ou peça uma alteração.',
        sumPendingTitle: 'Verificando alterações', sumUnavailTitle: 'Não foi possível verificar alterações',
        sumEditedTitle: '{n} arquivos editados', sumCheckingImpact: 'Verificando locais afetados.',
        sumImpactCount: '{n} locais possíveis para revisar.', sumNoImpactFound: 'Nenhum local afetado encontrado.',
        sumPartialLink: 'Não foi possível verificar vínculos de alguns arquivos.',
        sumPartialNoFiles: 'Nenhuma alteração na cobertura legível', sumNoEditedFiles: 'Nenhum arquivo editado',
        sumReindexing: 'Atualizando o mapa; verificará novamente ao terminar.', sumMapReadAll: 'Todo o código foi lido.',
        sumWarnSome: 'Parte do código não foi lida.', sumWarnUnknown: 'Cobertura não verificada.',
        sumAria: 'Resumo de impacto', callersTitle: 'Chamadores de {name}',
        callersZero: 'Nenhum chamador encontrado.', callersHiddenCount: '{total} chamadores sem posição exibível.',
        callersUnavailable: 'Não foi possível exibir.', callersShowingSubset: 'Mostrando {shown} de {total}.',
        kinds: { Function: 'Função', Method: 'Método', Class: 'Classe', Interface: 'Interface', Type: 'Tipo', Enum: 'Enum', Variable: 'Variável', Constant: 'Constante', Field: 'Campo', Property: 'Propriedade', Module: 'Módulo', File: 'Arquivo' },
        kindFallback: 'Definição', linesRange: 'L{start}{end}', outlineTitle: 'Estrutura', close: 'Fechar',
        openLineAria: 'Abrir linha de {name}', open: 'Abrir', outlineEmpty: 'Nenhum símbolo extraído.',
        overviewTitle: 'Visão geral do projeto', overviewFallbackDesc: 'Áreas principais e arquivos centrais.',
        overviewWaitDesc: 'Aparecerá após a leitura do mapa.', areasTitle: 'Áreas principais', areasFileCount: ' · {n} arquivos',
        repoTop: 'Raiz do repositório', hubsTitle: 'Arquivos centrais', hubRefs: ' · {n} refs',
        viewOutlineAria: 'Estrutura de {file}', viewOutline: 'Estrutura',
        roleCore: 'Código principal', roleUi: 'Interface & UI', roleServer: 'Servidor & API', rolePlugins: 'Plugins & módulos',
        roleTests: 'Testes', roleDocs: 'Documentação', roleTools: 'Ferramentas & scripts', roleAssets: 'Estáticos & i18n',
        roleRoot: 'Arquivos raiz', roleArea: 'Área de trabalho',
        memCaution: 'Atenção', memDecision: 'Decisão', memFact: 'Fato',
        memTitle: 'Memória e alertas do projeto', memDesc: 'Salvo localmente para orientar futuras tarefas da IA.',
        memRelatedFiles: 'Arquivos: {files}', memDeleteAria: 'Excluir · {snippet}', memDelete: 'Excluir',
        memEmpty: 'Nenhuma nota salva ainda.', memAddSummary: 'Adicionar nota', memKindLabel: 'Tipo',
        memFilesLabel: 'Arquivos (opcional)', memFilesPlaceholder: 'ex. src/auth.js', memTextLabel: 'Conteúdo',
        memTextPlaceholder: 'ex. Não alterar validação sem permissão', memSubmit: 'Salvar',
        hopDirect: 'Direto', hopIndirect: 'Via 1 salto', findCallersAria: 'Chamadores de {name}',
        callersBtn: 'Chamadores', outlineBtn: 'Estrutura', askCheckAria: 'Pedir revisão · {name}', askCheckBtn: 'Pedir revisão',
        changedFilesTitle: 'Arquivos alterados', showMoreFiles: 'Ver +{n}',
        repoImpactSummary: 'Tudo desde o último commit', repoImpactDesc: 'Todos os arquivos modificados desde o último commit.',
        repoImpactCount: '{changed} alterados · {total}{more} locais para revisar', repoImpactMore: '+',
        repoImpactNone: 'Nenhum arquivo modificado.', repoImpactError: 'Erro ao ler alterações do repositório.', repoImpactWait: 'Disponível após o preparo.',
        reqImpactNone: 'Nenhum local ligado encontrado.', reqImpactEmpty: 'Nada para revisar ainda.',
        impactTitle: 'Locais para revisar juntos', impactFilledDesc: 'Arquivos editados e locais ligados.',
        impactOpenHint: ' Clique para abrir à direita.', impactEmptyDesc: 'Aparecerá após um pedido de código.',
        welcomeNoRepoTitle: 'Abra um repositório de código', welcomeNoRepoBody: 'Abra uma conversa em um repositório Git.',
        welcomeUnavailTitle: 'Não foi possível conectar ao mapa', welcomeUnavailBody: 'Verifique se Mapa de Código está ativo nos Plugins.',
        welcomeEngineTitle: 'Conecte a ferramenta de análise', welcomeEngineBody: 'Instale o Codebase Memory para indexar localmente.',
        welcomeEngineLink: 'Baixar Codebase Memory', welcomeFailedTitle: 'Falha ao preparar mapa', welcomeFailedBody: 'Verifique o Codebase Memory e tente novamente.',
        welcomeOffTitleLarge: 'Usar mapa em repositório grande', welcomeOffTitle: 'Usar mapa neste repositório',
        welcomeOffBodyLarge: '{n} arquivos; ative manualmente abaixo se desejar.',
        welcomeOffBody: 'A DSH consulta locais relevantes e mostra o que revisar aqui.',
        welcomeLocalNote: 'Mapa e notas ficam locais; locais referenciados são enviados ao modelo DSH.',
        welcomeEnableBtn: 'Ativar neste repositório',
        noticeWaitReady: 'Aguarde o mapa ficar pronto.', noticeSensitive: 'Não é possível salvar chaves ou tokens.',
        noticeInvalidInput: 'Verifique o texto ou caminhos.', noticeReqFailed: 'Falha no pedido.',
        noticeMemSaved: 'Salvo.', noticeMemDeleted: 'Excluído.',
        verifyPrompt: 'Verifique chamadores e testes de {name} ({location} da raiz) e resuma impacto e pontos a conferir.',
        noticeDrafted: 'Pedido inserido na entrada.', noticeDraftFailed: 'Não foi possível inserir.', noticeOpenFailed: 'Não foi possível abrir.',
        btnRetry: 'Tentar novamente', btnRefresh: 'Atualizar', searchSummary: 'Pesquisar · Contexto IA',
        searchFocusNote: 'Locais usados pela DSH recentemente.', searchLabel: 'Função, arquivo ou palavra-chave',
        searchPlaceholder: 'ex. sendResume ou login', searchBtn: 'Pesquisar', searchNotFound: 'Nenhum resultado.',
        assistsHeading: 'Compartilhado com a IA', footerUpdated: 'Atualizado {date}', footerElapsed: ' · {sec}s', btnDisable: 'Desativar neste repo',
      },
    })

    function normalizeLocale(locale, fallback = 'ko') {
      const raw = String(locale ?? '').trim().toLowerCase()
      if (!raw) return fallback
      const base = raw.split(/[-_]/)[0]
      return SUPPORTED_LOCALES.includes(base) ? base : 'en'
    }

    let localeService = null
    function readActiveLocale(fallback = 'ko') {
      const active = localeService?.getLocale?.()?.active
      const htmlLang = typeof document !== 'undefined' ? document.documentElement?.lang : ''
      return (active || htmlLang) ? normalizeLocale(active || htmlLang, fallback) : fallback
    }

    function createT(locale = readActiveLocale()) {
      const dict = TRANSLATIONS[locale] ?? TRANSLATIONS.en
      const t = (key, params) => {
        let text = dict[key] ?? TRANSLATIONS.en[key] ?? key
        if (params && typeof text === 'string') {
          for (const [k, v] of Object.entries(params)) text = text.replaceAll(`{${k}}`, String(v ?? ''))
        }
        return text
      }
      t.locale = locale
      t.kinds = dict.kinds ?? TRANSLATIONS.en.kinds
      return t
    }

    const localeListeners = new Set()
    const notifyLocale = () => { for (const fn of localeListeners) fn() }
    function useLocale() {
      const [locale, setLocale] = useState(readActiveLocale())
      useEffect(() => {
        const refresh = () => setLocale(readActiveLocale())
        localeListeners.add(refresh)
        refresh()
        return () => localeListeners.delete(refresh)
      }, [])
      return createT(locale)
    }

    function Button({ children, primary, tint, ghost, ...props }) {
      return h('button', { type: 'button', className: 'dcm-button' + (primary ? ' dcm-primary' : tint ? ' dcm-tint' : ghost ? ' dcm-ghost' : ''), ...props }, children)
    }

    function PathText({ value, file = value, onOpen, line, t }) {
      const cut = value.lastIndexOf('/')
      const dir = value.slice(0, cut + 1)
      const folders = dir ? dir.split('/').slice(0, -1).flatMap((part, index) => [part, '/', h('wbr', { key: index })]) : []
      const body = h('span', { className: 'dcm-path' },
        h('code', { className: 'dcm-name' }, value.slice(cut + 1)),
        dir && h('code', { className: 'dcm-dir' }, folders))
      if (!onOpen) return body
      return h('button', { type: 'button', className: 'dcm-file', 'data-qa-multiline': '', onClick: () => onOpen(file, line),
        'aria-label': t('openSidebarAria', { value }) }, body)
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

    function amount(value, t) {
      if (value === null || value === undefined) return t('amountUnknown')
      return value === 0 ? t('amountNone') : t('amountCount', { n: value })
    }

    // The numbers say how much of the repository the map could not read, so
    // they are listed even at zero: a short result is not mistaken for a full one.
    // Files that might be code are told apart from prose, settings and media, so a
    // warning means something worth a look. `state` is none, some or unknown.
    function gapsOf(coverage, t) {
      if (!coverage) return { state: 'unknown', look: [], quiet: [] }
      const map = coverage.unmapped
      const look = []
      const quiet = []
      if (map) {
        const hint = map.lookTop?.length
          ? t('mainly', { list: map.lookTop.map(item => t('extCount', { ext: item.ext, n: item.files })).join(', ') })
          : ''
        look.push({ label: t('gapLook'), value: map.look, hint,
          files: Array.isArray(map.lookFiles) ? { files: map.lookFiles.map(file => ({ file })), more: map.look > map.lookFiles.length } : null })
        quiet.push({ label: t('gapTests'), short: t('gapTestsShort'), value: map.tests, hint: t('gapTestsHint') })
        quiet.push({ label: t('gapQuiet'), short: t('gapQuietShort'), value: map.quiet, hint: t('gapQuietHint') })
      } else {
        // The survey failed (null) or an older code map sent only the engine's counts.
        look.push({ label: t('gapNotIndexed'), value: map === null ? null : coverage.notIndexed })
        const formats = coverage.unknownFormats
        if (formats !== undefined) {
          const list = Array.isArray(formats) ? formats : null
          const listed = list === null ? '' : list.slice(0, 3).map(item => t('extCount', { ext: item.ext, n: item.files })).join(', ')
          const text = list === null ? '' : (list.length > 3 ? t('unknownFormatsMore', { list: listed, n: list.length - 3 }) : listed)
          look.push({ label: t('gapUnknownFormats'), value: list === null ? null : list.length, text })
        }
      }
      look.push({ label: t('gapPartial'), value: coverage.partial, hint: t('gapPartialHint'), files: coverage.partialFiles })
      look.push({ label: t('gapUnusable'), value: coverage.unusable, hint: t('gapUnusableHint'), files: coverage.unusableFiles })
      const unknown = look.some(row => row.value === null || row.value === undefined)
      const some = look.some(row => row.value > 0)
      return { state: unknown ? 'unknown' : some ? 'some' : 'none', look, quiet }
    }

    // Whether the map read all the code, for the pill and the headline together.
    function readState(data, t) {
      const gaps = gapsOf(data.coverage, t).state
      return gaps === 'some' || data.partial ? 'some' : gaps
    }

    function GapRow({ row, calm, onOpen, t }) {
      const unknown = row.value === null || row.value === undefined
      const tone = !calm && (unknown || row.value > 0) ? 'warn' : 'idle'
      const listed = row.files?.files ?? []
      return h('li', { className: 'dcm-gap', 'data-tone': tone },
        h('div', null, h('span', null, row.label), (calm || unknown || row.value > 0) && (row.hint || row.text) && h('small', null, row.hint || row.text)),
        h('strong', null, amount(row.value, t)),
        listed.length > 0 && h('details', { className: 'dcm-gapfiles' },
          h('summary', null, t('viewFilesCount', { n: listed.length }) + (row.files.more ? t('partialSuffix') : '')),
          h('ul', { className: 'dcm-files' }, listed.map(item => h('li', { key: item.file },
            h(PathText, { value: item.file + (item.line ? ':' + item.line : ''), file: item.file, line: item.line, onOpen, t })))),
          row.files.more && h('p', { className: 'dcm-muted' }, t('filesTruncated', { n: listed.length }))))
    }

    function Coverage({ coverage, onOpen, t }) {
      if (!coverage) return null
      const { look, quiet, state } = gapsOf(coverage, t)
      return h('section', { className: 'dcm-card dcm-card-quiet' },
        h('div', { className: 'dcm-card-title' },
          h('h3', null, t('covTitle')),
          h('p', { className: 'dcm-muted' }, state === 'none' ? t('covAllIn')
            : t('covMissingPrefix') + (onOpen ? t('covClickToCheck') : t('covDirectCheck')))),
        h('div', null,
          h('h4', { className: 'dcm-gap-title' }, t('covCheckScope')),
          h('div', { className: 'dcm-panel' },
            h('ul', { className: 'dcm-gaps', 'aria-label': t('covAriaUnread') }, look.map(row => h(GapRow, { key: row.label, row, onOpen, t }))))),
        !!quiet.length && h('details', { className: 'dcm-quietbox' },
          h('summary', null, h('span', null, t('covNonCodeTitle')), ' ',
            h('small', null, quiet.map(row => row.short + ' ' + amount(row.value, t)).join(' · '))),
          h('ul', { className: 'dcm-gaps', 'aria-label': t('covNonCodeTitle') }, quiet.map(row => h(GapRow, { key: row.label, row, calm: true, onOpen, t })))),
        h('p', { className: 'dcm-muted dcm-footnote' }, t('covFootnote')))
    }

    // The pill and the headline speak for the same thing: did the map read all the code.
    function pillOf(data, t) {
      switch (data.state) {
        case 'loading': return { tone: 'idle', text: t('pillLoading') }
        case 'off': return { tone: 'idle', text: t('pillOff') }
        case 'no-repo': return { tone: 'idle', text: t('pillNoRepo') }
        case 'indexing': return { tone: 'wait', text: t('pillIndexing') }
        case 'engine-missing': return { tone: 'err', text: t('pillEngineMissing') }
        case 'analysis-failed': return { tone: 'err', text: t('pillFailed') }
        case 'unavailable': return { tone: 'err', text: t('pillUnavailable') }
        default: {
          const read = readState(data, t)
          return read === 'none' ? { tone: 'ok', text: t('pillAllRead') }
            : read === 'some' ? { tone: 'warn', text: t('pillSomeUnread') }
              : { tone: 'warn', text: t('pillUnknownScope') }
        }
      }
    }

    function assistLineOf(assists, t) {
      if (!assists) return ''
      const total = (assists.promptHints ?? 0) + (assists.memoryHints ?? 0) + (assists.toolNotes ?? 0) + (assists.toolCalls ?? 0)
      if (!total) return ''
      return t('assistLine', { total })
    }

    function summaryOf(data, t) {
      const result = data.requestImpact
      // Re-reading the map after a turn must not hide what that turn just changed.
      const reading = data.state === 'indexing'
      if (data.state === 'loading' || (reading && !result)) {
        return { tone: 'wait', title: t('sumReadingTitle'), lines: [t('sumReadingLine')] }
      }
      const read = readState(data, t)
      const lines = []
      let tone = 'idle'
      let title
      let checked = false
      if (!result) {
        title = t('sumNoChangeTitle')
        lines.push(t('sumNoChangeLine'))
      } else if (result.status === 'pending') {
        tone = 'wait'
        title = t('sumPendingTitle')
      } else if (result.status === 'unavailable') {
        tone = 'warn'
        title = t('sumUnavailTitle')
      } else if (result.files.length) {
        checked = true
        title = t('sumEditedTitle', { n: result.files.length })
        lines.push(result.analyzing ? t('sumCheckingImpact')
          : result.candidates.length ? t('sumImpactCount', { n: result.candidates.length })
            : t('sumNoImpactFound'))
        if (result.partial) lines.push(t('sumPartialLink'))
      } else {
        title = result.partial ? t('sumPartialNoFiles') : t('sumNoEditedFiles')
        if (result.partial) tone = 'warn'
      }
      if (reading) {
        tone = 'wait'
        lines.push(t('sumReindexing'))
      }
      const assistLine = assistLineOf(data.assists, t)
      if (assistLine) lines.push(assistLine)
      let warning = null
      if (checked && !reading) {
        // Green only says the map read all the code; it never says the change is right.
        if (read === 'none' && !result.partial) { tone = 'ok'; lines.push(t('sumMapReadAll')) } else tone = 'warn'
        if (read === 'some') warning = t('sumWarnSome')
        else if (read === 'unknown') warning = t('sumWarnUnknown')
      }
      return { tone, title, lines, warning }
    }

    function Summary({ data, t }) {
      const { tone, title, lines, warning } = summaryOf(data, t)
      const slim = tone === 'idle' && !warning && lines.length <= 1
      return h('section', { className: 'dcm-summary', 'data-slim': slim ? '' : undefined, 'data-tone': tone, 'aria-live': 'polite', 'aria-label': t('sumAria') },
        h(Icon, { tone, size: slim ? 16 : 18, badge: slim ? 32 : 36, className: 'dcm-summary-icon' }),
        h('h3', { 'data-qa-multiline': '' }, title),
        lines.map(line => h('p', { key: line, className: 'dcm-muted' }, line)),
        warning && h('p', { 'data-tone': 'warn' }, warning))
    }

    function CallersResult({ callers, onOpen, t }) {
      const shown = callers.candidates.length
      const total = Number.isSafeInteger(callers.total) ? callers.total : null
      return h('div', { className: 'dcm-details', 'aria-live': 'polite' },
        h('h4', { className: 'dcm-symbol', title: callers.name }, t('callersTitle', { name: callers.name })),
        shown ? h(LocationList, { rows: callers.candidates, onOpen, t })
          : h('p', { className: 'dcm-muted' }, total === 0
            ? t('callersZero')
            : total ? t('callersHiddenCount', { total }) : t('callersUnavailable')),
        total > shown && shown > 0 && h('p', { className: 'dcm-muted' }, t('callersShowingSubset', { total, shown })))
    }

    const linesOf = (sym, t) => !sym.line ? '' : t('linesRange', { start: sym.line, end: sym.endLine && sym.endLine !== sym.line ? '~' + sym.endLine : '' })

    function OutlineBox({ outline, onOpen, onClose, t }) {
      if (!outline) return null
      return h('div', { className: 'dcm-outline', 'aria-live': 'polite' },
        h('div', { className: 'dcm-outline-head' },
          h('h4', { className: 'dcm-symbol' }, t('outlineTitle')),
          h(Button, { ghost: true, onClick: onClose }, t('close'))),
        // The file sits on its own row: beside the button a long path would be cut or push the button off centre.
        h(PathText, { value: outline.file, onOpen, t }),
        outline.symbols.length
          ? h('ul', { className: 'dcm-list' }, outline.symbols.map((sym, idx) => h('li', { key: sym.id + '-' + idx },
            h('div', { className: 'dcm-evidence' },
              h('strong', { className: 'dcm-symbol', title: sym.name }, sym.name),
              h('span', { className: 'dcm-muted' }, [t.kinds[sym.kind] ?? t('kindFallback'), linesOf(sym, t)].filter(Boolean).join(' · '))),
            onOpen && sym.line && h(Button, { onClick: () => onOpen(outline.file, sym.line),
              'aria-label': t('openLineAria', { name: sym.name }) }, t('open')))))
          : h('p', { className: 'dcm-muted' }, t('outlineEmpty')))
    }

    function Overview({ overview, ready, busy, outline, onOutline, onCloseOutline, onOpen, t }) {
      const hasAreas = Boolean(overview?.areas?.length)
      const hasHubs = Boolean(overview?.hubs?.length)
      const areaTotal = hasAreas ? overview.areas.reduce((sum, a) => sum + (a.files || 0), 0) : 0
      return h('section', { className: 'dcm-card' },
        h('div', { className: 'dcm-card-title' },
          h('h3', null, t('overviewTitle')),
          h('p', { className: 'dcm-muted' }, overview?.summary || t('overviewFallbackDesc'))),
        !overview
          ? h('p', { className: 'dcm-muted' }, t('overviewWaitDesc'))
          : h(React.Fragment, null,
            hasAreas && h('div', { className: 'dcm-details' },
              h('h4', { className: 'dcm-subhead' }, t('areasTitle') + (overview.totalFiles ? t('areasFileCount', { n: overview.totalFiles }) : '')),
              areaTotal > 0 && h('div', { className: 'dcm-bar', 'aria-hidden': 'true' },
                overview.areas.map((area, i) => h('span', { key: area.path, className: 'dcm-bar-seg',
                  style: { flexGrow: Math.max(1, area.files || 1), background: 'var(--cm-bar-' + Math.min(i, 5) + ')' } }))),
              h('ul', { className: 'dcm-area-list' }, overview.areas.map((area, i) => {
                const roleKey = ROLE_KEYS[area.role]
                const roleLabel = roleKey ? t(roleKey) : area.role
                return h('li', { key: area.path, className: 'dcm-area' },
                  h('div', { className: 'dcm-area-head' },
                    h('span', { className: 'dcm-area-title' },
                      h('span', { className: 'dcm-area-dot', 'aria-hidden': 'true', style: { background: 'var(--cm-bar-' + Math.min(i, 5) + ')' } }),
                      h('code', { className: 'dcm-area-path', title: area.path }, area.path === '.' ? t('repoTop') : area.path + '/')),
                    h('span', { className: 'dcm-area-count' }, t('amountCount', { n: area.files }))),
                  h('span', { className: 'dcm-muted' }, roleLabel))
              }))),
            hasHubs && h('div', { className: 'dcm-details' },
              h('h4', { className: 'dcm-subhead' }, t('hubsTitle')),
              h('div', { className: 'dcm-panel' },
                h('ul', { className: 'dcm-list' }, overview.hubs.map(hub => h('li', { key: hub.file },
                  h('div', { className: 'dcm-evidence' },
                    h('strong', { className: 'dcm-symbol', title: hub.name }, hub.name + (hub.refs ? t('hubRefs', { n: hub.refs }) : '')),
                    h(PathText, { value: hub.file + (hub.line ? ':' + hub.line : ''), file: hub.file, line: hub.line, onOpen, t })),
                  ready && onOutline && h(Button, { onClick: () => onOutline(hub.file), disabled: busy,
                    'aria-label': t('viewOutlineAria', { file: hub.file }) }, t('viewOutline'))))))),
            h(OutlineBox, { outline, onOpen, onClose: onCloseOutline, t })))
    }

    function Memories({ memories = [], busy, notice, onAdd, onRemove, t }) {
      const [kind, setKind] = useState('caution')
      const [text, setText] = useState('')
      const [fileHint, setFileHint] = useState('')
      const kindId = useId()
      const textId = useId()
      const fileId = useId()
      const memoryKind = {
        caution: { label: t('memCaution'), tone: 'warn' },
        decision: { label: t('memDecision'), tone: 'wait' },
        fact: { label: t('memFact'), tone: 'idle' },
      }
      async function submit(event) {
        event.preventDefault()
        if (!text.trim()) return
        const files = fileHint.split(',').map(s => s.trim()).filter(Boolean)
        const ok = await onAdd({ kind, text: text.trim(), files })
        if (ok) { setText(''); setFileHint('') }
      }
      return h('section', { className: 'dcm-card dcm-card-quiet' },
        h('div', { className: 'dcm-card-title' },
          h('h3', null, t('memTitle')),
          h('p', { className: 'dcm-muted' }, t('memDesc'))),
        memories.length
          ? h('ul', { className: 'dcm-mem-list' }, memories.map(item => {
            const meta = memoryKind[item.kind] ?? memoryKind.fact
            return h('li', { key: item.id, className: 'dcm-mem-row' },
              h('div', { className: 'dcm-mem-body' },
                h('span', { className: 'dcm-mem-kind', 'data-tone': meta.tone }, h(Icon, { tone: meta.tone, size: 13 }), meta.label),
                h('p', null, item.text),
                !!item.files?.length && h('span', { className: 'dcm-muted' }, t('memRelatedFiles', { files: item.files.join(', ') }))),
              h(Button, { ghost: true, onClick: () => onRemove(item.id), disabled: busy, 'aria-label': t('memDeleteAria', { snippet: item.text.slice(0, 20) }) }, t('memDelete')))
          }))
          : h('p', { className: 'dcm-muted' }, t('memEmpty')),
        h('details', { className: 'dcm-all' },
          h('summary', null, t('memAddSummary')),
          h('form', { className: 'dcm-mem-form', onSubmit: submit },
            h('div', { className: 'dcm-mem-fields' },
              h('div', null,
                h('label', { htmlFor: kindId, className: 'dcm-muted' }, t('memKindLabel')),
                h('select', { id: kindId, value: kind, onChange: event => setKind(event.target.value) },
                  h('option', { value: 'caution' }, t('memCaution')),
                  h('option', { value: 'decision' }, t('memDecision')),
                  h('option', { value: 'fact' }, t('memFact')))),
              h('div', null,
                h('label', { htmlFor: fileId, className: 'dcm-muted' }, t('memFilesLabel')),
                h('input', { id: fileId, type: 'text', value: fileHint, onChange: event => setFileHint(event.target.value),
                  placeholder: t('memFilesPlaceholder'), maxLength: 300 }))),
            h('label', { htmlFor: textId, className: 'dcm-muted' }, t('memTextLabel')),
            h('input', { id: textId, type: 'text', value: text, onChange: event => setText(event.target.value),
              placeholder: t('memTextPlaceholder'), maxLength: 400 }),
            h(Button, { primary: true, type: 'submit', disabled: busy || !text.trim() }, t('memSubmit')))),
        // Right under the form and the list, so a refused note is seen where it was typed.
        h('p', { className: 'dcm-muted dcm-status dcm-mem-status', role: 'status' }, notice))
    }

    function LocationList({ rows, onCallers, onOutline, onDraft, busy, onOpen, t }) {
      return h('ul', { className: 'dcm-list' }, rows.map(row => {
        const location = row.file + (row.line ? ':' + row.line : '')
        const traceable = onCallers && (row.kind === 'Function' || row.kind === 'Method')
        return h('li', { key: row.id ?? location },
          h('div', { className: 'dcm-evidence' },
            h('strong', { className: 'dcm-symbol', title: row.name }, row.name),
            h(PathText, { value: location, file: row.file, line: row.line, onOpen, t }),
            row.hop && h('span', { className: 'dcm-muted' }, row.hop === 1 ? t('hopDirect') : t('hopIndirect'))),
          (traceable || onOutline || onDraft) && h('div', { className: 'dcm-actions' },
            traceable && h(Button, { onClick: () => onCallers(row), disabled: busy,
              'aria-label': t('findCallersAria', { name: row.name }) }, t('callersBtn')),
            onOutline && row.file && h(Button, { onClick: () => onOutline(row.file), disabled: busy,
              'aria-label': t('viewOutlineAria', { file: row.file }) }, t('outlineBtn')),
            onDraft && h(Button, { tint: true, onClick: () => onDraft(row),
              'aria-label': t('askCheckAria', { name: row.name }) }, t('askCheckBtn'))))
      }))
    }

    function ChangedFiles({ files, onOpen, t }) {
      const list = items => h('ul', { className: 'dcm-files' }, items.map(path => h('li', { key: path }, h(PathText, { value: path, onOpen, t }))))
      // The heading sits in its own block so it is not read as a title with a button beside it.
      return files.length > 0 && h('div', { className: 'dcm-details dcm-changed-files' },
        h('div', null, h('h4', null, t('changedFilesTitle'))),
        h('div', null,
          list(files.slice(0, 5)),
          files.length > 5 && h('details', { className: 'dcm-more' },
            h('summary', null, t('showMoreFiles', { n: files.length - 5 })),
            list(files.slice(5)))))
    }

    function RepositoryImpact({ data, onOpen, t }) {
      const result = data.impact
      return h('details', { className: 'dcm-all' },
        h('summary', null, t('repoImpactSummary')),
        h('p', { className: 'dcm-muted' }, t('repoImpactDesc')),
        result
          ? h(React.Fragment, null,
            h('p', null, result.changed
              ? t('repoImpactCount', { changed: result.changed, total: result.total, more: result.more ? t('repoImpactMore') : '' })
              : t('repoImpactNone')),
            h(ChangedFiles, { files: result.files, onOpen, t }),
            !!result.candidates.length && h(LocationList, { rows: result.candidates, onOpen, t }))
          : h('p', { className: 'dcm-muted' }, data.impactUnavailable
            ? t('repoImpactError')
            : t('repoImpactWait')))
    }

    function RequestImpact({ result, onDraft, onOpen, t }) {
      if (result?.status !== 'ready') return null
      return h(React.Fragment, null,
        h(ChangedFiles, { files: result.files, onOpen, t }),
        !!result.candidates.length && h(LocationList, { rows: result.candidates, onDraft, onOpen, t }),
        !result.analyzing && !result.partial && !!result.files.length && !result.candidates.length &&
          h('p', { className: 'dcm-muted' }, t('reqImpactNone')),
        !result.files.length && h('p', { className: 'dcm-muted' }, t('reqImpactEmpty')))
    }

    function Impact({ data, onDraft, onOpen, t }) {
      const result = data.requestImpact
      const filled = result?.status === 'ready' && result.files.length > 0
      return h('section', { className: 'dcm-card' },
        h('div', { className: 'dcm-card-title' },
          h('h3', null, t('impactTitle')),
          h('p', { className: 'dcm-muted' }, filled
            ? t('impactFilledDesc') + (onOpen ? t('impactOpenHint') : '')
            : t('impactEmptyDesc'))),
        h('div', { 'aria-live': 'polite', className: 'dcm-details' },
          h(RequestImpact, { result: data.requestImpact, onDraft, onOpen, t })),
        h(RepositoryImpact, { data, onOpen, t }))
    }

    function Welcome({ data, act, busy, t }) {
      const state = data.state
      if (state === 'loading') return null
      if (state === 'no-repo') return h('section', { className: 'dcm-card dcm-welcome', 'data-tone': 'idle' },
        h('h3', null, t('welcomeNoRepoTitle')),
        h('p', null, t('welcomeNoRepoBody')))
      if (state === 'unavailable') return h('section', { className: 'dcm-card dcm-welcome', 'data-tone': 'err' },
        h('h3', null, t('welcomeUnavailTitle')),
        h('p', null, t('welcomeUnavailBody')))
      if (state === 'engine-missing') return h('section', { className: 'dcm-card dcm-welcome', 'data-tone': 'err' },
        h('h3', null, t('welcomeEngineTitle')),
        h('p', null, t('welcomeEngineBody')),
        h('a', { className: 'dcm-link', href: RELEASES, target: '_blank', rel: 'noreferrer' }, t('welcomeEngineLink')))
      if (state === 'analysis-failed') return h('section', { className: 'dcm-card dcm-welcome', 'data-tone': 'err' },
        h('h3', null, t('welcomeFailedTitle')),
        h('p', null, t('welcomeFailedBody')))
      if (state === 'off' && !data.enabled) return h('section', { className: 'dcm-card dcm-welcome', 'data-tone': 'idle' },
        h('h3', null, data.tooLarge ? t('welcomeOffTitleLarge') : t('welcomeOffTitle')),
        h('p', null, data.tooLarge
          ? t('welcomeOffBodyLarge', { n: data.totalFiles })
          : t('welcomeOffBody')),
        h('p', { className: 'dcm-muted' }, t('welcomeLocalNote')),
        h(Button, { primary: true, onClick: () => act('enable'), disabled: busy }, t('welcomeEnableBtn')))
      return null
    }

    function CodeMap({ sessionId, inputActions, useInput }) {
      const hasDraft = typeof useInput === 'function' && useInput(input => Boolean(input?.draft))
      return h(SessionMap, { key: sessionId, sessionId, inputActions, hasDraft })
    }

    function SessionMap({ sessionId, inputActions, hasDraft }) {
      const t = useLocale()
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
              setNotice(t('noticeWaitReady'))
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
              ? t('noticeSensitive')
              : error?.code === 'invalid-input'
                ? t('noticeInvalidInput')
                : t('noticeReqFailed'))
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
        if (res && live.current) { setNotice(t('noticeMemSaved')); return true }
        return false
      }

      async function removeMemory(id) {
        const res = await action('forget', { id })
        if (res && live.current) setNotice(t('noticeMemDeleted'))
      }

      function draftVerification(row) {
        const location = row.file + (row.line ? ':' + row.line : '')
        const verification = t('verifyPrompt', { name: row.name, location })
        try {
          const span = inputActions.captureInsertion()
          // A selection can contain existing text or reference chips. Write
          // at its end using the same revision, leaving the selection intact.
          const inserted = inputActions.insertText(
            (span.end > 0 ? '\n\n' : '') + verification + (hasDraft ? '\n\n' : ''),
            { ...span, start: span.end })
          if (inserted) {
            setNoticeAt('')
            setNotice(t('noticeDrafted'))
            return
          }
        } catch { /* A disposed or locked composer is reported below. */ }
        setNoticeAt('')
        setNotice(t('noticeDraftFailed'))
      }

      const onOpen = host.current?.sidebarRight && data.root ? (file, line) => {
        try {
          const cwd = host.current.sessions?.list?.getSnapshot?.()?.byId?.[sessionId]?.cwd
          host.current.sidebarRight.openResource(fileAddress(sessionId, cwd, data.root, file),
            { destination: 'sidebar', ...(line ? { params: { line } } : {}) })
        } catch { setNoticeAt(''); setNotice(t('noticeOpenFailed')) }
      } : undefined
      const ready = data.state === 'ready'
      const onDraft = typeof inputActions?.captureInsertion === 'function' &&
        typeof inputActions?.insertText === 'function' ? draftVerification : undefined
      const rows = found ?? data.focus ?? []
      const pill = pillOf(data, t)
      const mapped = data.enabled && (ready || data.state === 'indexing')
      const focusNoteText = data.focusNote === 'no-identifier'
        ? t('focusNoId')
        : data.focusNote === 'no-match'
          ? t('focusNoMatch')
          : ''
      return h('div', { className: 'dcm-view' },
        h('header', { className: 'dcm-head' },
          h('h2', null, t('tabTitle')),
          h('div', { className: 'dcm-meta' },
            data.repo && h('p', { className: 'dcm-muted dcm-repo', title: data.repo }, data.repo),
            h('span', { className: 'dcm-state', 'data-tone': pill.tone, role: 'status' }, h(Icon, { tone: pill.tone, size: 14 }), pill.text)),
          data.enabled && h('div', { className: 'dcm-actions' },
            h(Button, { ghost: true, onClick: () => action('refresh'), disabled: busy || data.state === 'indexing' },
              ['analysis-failed', 'engine-missing'].includes(data.state) ? t('btnRetry') : t('btnRefresh')))),
        h('div', { className: 'dcm-stack' },
          h(Welcome, { data, act: action, busy, t }),
          mapped && h(Summary, { data, t }),
          mapped && h(Overview, {
            overview: data.overview, ready, busy,
            outline: outline?.where === 'overview' ? outline : null,
            onOutline: file => showOutline(file, 'overview'),
            onCloseOutline: () => setOutline(null),
            onOpen,
            t,
          }),
          data.enabled && (ready || data.state === 'indexing' || data.requestImpact) && h(Impact, { data, onDraft, onOpen, t }),
          mapped && h(Memories, { memories: data.memories, busy, notice: noticeAt === 'memory' ? notice : '', onAdd: addMemory, onRemove: removeMemory, t }),
          mapped && h(Coverage, { coverage: data.coverage, onOpen, t }),
          mapped && h('details', { className: 'dcm-all dcm-search', 'aria-busy': data.state === 'indexing' || undefined },
            h('summary', null, t('searchSummary')),
            h('div', null,
              !!data.focus?.length && found === null && h('p', { className: 'dcm-muted' }, t('searchFocusNote')),
              !data.focus?.length && found === null && focusNoteText &&
                h('p', { className: 'dcm-muted' }, focusNoteText),
              h('form', { className: 'dcm-form', onSubmit: find },
                h('label', { htmlFor: field }, t('searchLabel')),
                h('input', { id: field, type: 'text', value: query, onChange: event => setQuery(event.target.value),
                  placeholder: t('searchPlaceholder'), maxLength: 160, autoComplete: 'off', spellCheck: false }),
                h(Button, { primary: true, type: 'submit', disabled: !ready || busy || !query.trim() }, t('searchBtn'))),
              h('div', { 'aria-live': 'polite' }, rows.length
                ? h(LocationList, { rows, onCallers: ready ? showCallers : null, onOutline: ready ? file => showOutline(file, 'search') : null, busy, onOpen, t })
                : found && h('p', { className: 'dcm-muted' }, t('searchNotFound'))),
              callers && h(CallersResult, { callers, onOpen, t }),
              h(OutlineBox, { outline: outline?.where === 'search' ? outline : null, onOpen, onClose: () => setOutline(null), t }),
              !!data.assists?.recent?.length && h('div', { className: 'dcm-details' },
                h('h4', { className: 'dcm-subhead' }, t('assistsHeading')),
                h('ul', { className: 'dcm-list' }, data.assists.recent.map((item, i) => h('li', { key: item.at + '-' + i },
                  h('div', { className: 'dcm-evidence' },
                    h('strong', { className: 'dcm-assist-label' }, item.label),
                    !!item.files?.length && h('span', { className: 'dcm-muted' }, item.files.join(', '))))))))),
          data.enabled && h('div', { className: 'dcm-footer-bar' },
            data.indexedAt ? h('p', { className: 'dcm-muted dcm-footer' },
              t('footerUpdated', { date: new Intl.DateTimeFormat(INTL_LOCALES[t.locale] ?? 'en-US', { dateStyle: 'short', timeStyle: 'short' }).format(data.indexedAt) }) +
              (Number.isFinite(data.indexMs) ? t('footerElapsed', { sec: Math.max(0.1, Math.round(data.indexMs / 100) / 10) }) : '')) : h('span', null),
            h('button', { type: 'button', className: 'dcm-quiet', onClick: () => action('disable'), disabled: busy },
              t('btnDisable'))),
          h('p', { className: 'dcm-muted dcm-status', role: 'status' }, noticeAt === 'memory' ? '' : notice)))
    }

    return {
      inject: ['slots', 'sidebarRight', 'sessions'],
      apply(ctx) {
        host.current = ctx
        localeService = null
        ctx.effect(() => () => { host.current = null; localeService = null }, 'dsh-code-map: host')
        if (typeof ctx.inject === 'function') {
          ctx.inject(['locale'], (scope) => {
            if (!scope?.locale) return
            localeService = scope.locale
            notifyLocale()
            scope.effect(() => {
              const unsub = typeof scope.locale.subscribe === 'function' ? scope.locale.subscribe(notifyLocale) : () => {}
              return () => { unsub?.(); if (localeService === scope.locale) localeService = null; notifyLocale() }
            }, 'dsh-code-map: locale')
          })
        } else if (ctx.locale) {
          localeService = ctx.locale
          if (typeof ctx.locale.subscribe === 'function') {
            ctx.effect(() => ctx.locale.subscribe(notifyLocale), 'dsh-code-map: locale direct')
          }
        }
        const style = document.createElement('style')
        style.textContent = CSS
        document.head.append(style)
        ctx.effect(() => () => style.remove(), 'dsh-code-map: style')
        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view', id: 'dsh-code-map', order: 31, label: () => createT()('tabTitle'),
        }, CodeMap))
      },
    }
  },
})
