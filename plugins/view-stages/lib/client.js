// DSH 대화 보기 "작업 단계" 탭과 채팅 머리 단계 칩의 화면 쪽 번들.
// 이 파일(lib/client.js)은 scripts/build.mjs가 src/client.template.js·src/*.js·src/style.css로 만든다. 직접 고치지 않는다.
window.__ModuleLoader__.load({
  id: '@dsh-korean/view-stages',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement
    const { useState, useEffect, useRef, useId } = React
    const VERSION = "1.3.0"
    const STYLE_TEXT = ".dgs-root, .dgs-chip, .dgs-panel {\n  --gs-surface: var(--dsw-alias-card-fill, #ffffff);\n  --gs-soft: #edf1f7;\n  --gs-border: #d0d7e2;\n  --gs-border-inner: #dce2ec;\n  --gs-ctrl-border: #8b97a8;\n  --gs-ctrl-hover: #5b6779;\n  --gs-shadow: 0 1px 2px rgba(15, 23, 42, .04);\n}\n@media (prefers-color-scheme: dark) {\n  .dgs-root, .dgs-chip, .dgs-panel {\n    --gs-surface: var(--dsw-alias-card-fill, #22252c);\n    --gs-soft: #2b303c;\n    --gs-border: #3e4554;\n    --gs-border-inner: #333946;\n    --gs-ctrl-border: #768196;\n    --gs-ctrl-hover: #9aa6bc;\n    --gs-shadow: 0 1px 2px rgba(0, 0, 0, .24);\n  }\n}\n:is([data-theme=\"dark\"], .dark) :is(.dgs-root, .dgs-chip, .dgs-panel) {\n  --gs-surface: var(--dsw-alias-card-fill, #22252c);\n  --gs-soft: #2b303c;\n  --gs-border: #3e4554;\n  --gs-border-inner: #333946;\n  --gs-ctrl-border: #768196;\n  --gs-ctrl-hover: #9aa6bc;\n  --gs-shadow: 0 1px 2px rgba(0, 0, 0, .24);\n}\n:is([data-theme=\"light\"], .light) :is(.dgs-root, .dgs-chip, .dgs-panel) {\n  --gs-surface: var(--dsw-alias-card-fill, #ffffff);\n  --gs-soft: #edf1f7;\n  --gs-border: #d0d7e2;\n  --gs-border-inner: #dce2ec;\n  --gs-ctrl-border: #8b97a8;\n  --gs-ctrl-hover: #5b6779;\n  --gs-shadow: 0 1px 2px rgba(15, 23, 42, .04);\n}\n.dgs-root {\n  box-sizing: border-box;\n  width: 100%;\n  max-width: calc(var(--dsh-chat-content-width, 760px) + 32px);\n  margin: 0 auto;\n  padding: 20px 16px 32px;\n  color: var(--dsw-alias-label-primary, #181c23);\n  word-break: keep-all;\n  overflow-wrap: break-word;\n  container-type: inline-size;\n  position: relative;\n}\n.dgs-root :is(button, a, select, summary) { scroll-margin-block: 88px; }\n.dgs-section { display: flex; flex-direction: column; gap: 14px; min-width: 0; }\n.dgs-head { display: flex; align-items: center; gap: 10px; min-width: 0; }\n.dgs-title { margin: 0; font-size: 15px; line-height: 24px; font-weight: 600; white-space: nowrap; }\n.dgs-meta { min-width: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary, #4b5563); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }\n.dgs-context { display: flex; flex-direction: column; gap: 2px; min-width: 0; }\n.dgs-panel .dgs-context { margin-top: -4px; }\n.dgs-context-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; min-width: 0; }\n.dgs-where { flex: 1 1 160px; min-width: 0; margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary, #4b5563); font-family: var(--dsh-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace); overflow-wrap: anywhere; word-break: normal; text-wrap: balance; }\n.dgs-repo { flex: none; display: flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%; }\n.dgs-repo-label { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #4b5563); white-space: nowrap; }\n.dgs-repo-select {\n  box-sizing: border-box; width: auto; min-width: 0; max-width: 240px; min-height: 32px; margin: 0; padding: 4px 8px;\n  border: 1px solid var(--gs-ctrl-border); border-radius: 8px;\n  background: var(--gs-surface); color: inherit; font: inherit; font-size: 13px; line-height: 20px; cursor: pointer;\n}\n.dgs-repo-select:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, #1d4ed8); outline-offset: 2px; }\n.dgs-why { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #4b5563); text-wrap: pretty; }\n/* 화면에는 숨기고 화면 읽기 프로그램에만 읽힌다. */\n.dgs-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }\n.dgs-empty, .dgs-note { margin: 0; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-secondary, #4b5563); text-wrap: pretty; }\n.dgs-note { font-size: 13px; line-height: 20px; }\n.dgs-card, .dgs-detail {\n  border: 1px solid var(--gs-border);\n  border-radius: var(--dsw-radius-lg, 12px);\n  background: var(--gs-surface);\n  box-shadow: var(--gs-shadow);\n}\n.dgs-message { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 12px 14px; font-size: 14px; line-height: 22px; }\n.dgs-message p { margin: 0; }\n\n/* 지금 카드: 지금 단계의 상태·다음·요청을 한 곳에. 승인 차례면 경고색 테두리(배지 글자가 먼저, 색은 보조). */\n.dgs-now {\n  display: flex; flex-direction: column; gap: 12px; padding: 16px 18px; min-width: 0;\n  border: 1px solid var(--dsw-alias-state-business-primary, #2563eb); border-radius: var(--dsw-radius-lg, 12px);\n  background: var(--gs-surface); box-shadow: var(--gs-shadow);\n}\n.dgs-now[data-tone='approval'] { border-color: var(--dsw-alias-state-warning-primary, #7c470b); }\n.dgs-now[data-tone='done'] { border-color: var(--gs-border); }\n.dgs-now-done { margin: 0; font-size: 14px; line-height: 22px; }\n.dgs-now .dgs-plain { margin-top: -6px; font-size: 13px; line-height: 20px; }\n.dgs-now-head { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; min-width: 0; }\n.dgs-now-kicker { flex: none; font-size: 12px; line-height: 18px; font-weight: 600; color: var(--dsw-alias-state-business-primary, #2563eb); white-space: nowrap; }\n.dgs-now[data-tone='approval'] .dgs-now-kicker { color: var(--dsw-alias-state-warning-primary, #7c470b); }\n.dgs-now-title { margin: 0; font-size: 15px; line-height: 24px; font-weight: 600; min-width: 0; }\n.dgs-now-badges { display: inline-flex; flex-wrap: wrap; gap: 4px 6px; }\n.dgs-rows { margin: 0; display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 6px 16px; align-items: baseline; min-width: 0; }\n.dgs-row { display: contents; }\n@container (max-width: 420px) { .dgs-rows { grid-template-columns: minmax(0, 1fr); row-gap: 0; } .dgs-row + .dgs-row .dgs-row-label { margin-top: 6px; } }\n.dgs-panel .dgs-rows { grid-template-columns: minmax(0, 1fr); row-gap: 0; }\n.dgs-panel .dgs-row + .dgs-row .dgs-row-label { margin-top: 6px; }\n.dgs-row-label { margin: 0; font-size: 12px; line-height: 20px; color: var(--dsw-alias-label-secondary, #4b5563); white-space: nowrap; }\n.dgs-row-text { margin: 0; min-width: 0; font-size: 14px; line-height: 22px; text-wrap: pretty; }\n.dgs-row-line { display: block; }\n.dgs-now-out > summary { cursor: pointer; padding-block: 11px; line-height: 22px; }\n.dgs-now-out > summary:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, #1d4ed8); outline-offset: 2px; border-radius: 4px; }\n.dgs-now-out[open] > summary { margin-bottom: 6px; }\n\n/* 바닥 줄: 읽은 시각·다시 읽기 */\n.dgs-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 0 12px; min-width: 0; }\n.dgs-foot-text { flex: 1 1 240px; margin: 0; min-width: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #4b5563); text-wrap: pretty; font-variant-numeric: tabular-nums; }\n/* 버튼 안쪽 여백만큼 양쪽을 당겨, 글자 끝이 위 카드·단계 줄 끝과 맞게 한다. */\n.dgs-foot .dgs-link { margin: 0 -8px; font-size: 13px; }\n\n/* 단계 줄: 넓으면 6칸, 좁으면 3칸 두 줄. 칸 폭은 모두 같다. */\n.dgs-steps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; }\n@container (max-width: 520px) { .dgs-steps { grid-template-columns: repeat(3, minmax(0, 1fr)); } }\n.dgs-step { min-width: 0; }\n.dgs-step-btn {\n  box-sizing: border-box; width: 100%; min-height: 52px; margin: 0; padding: 6px 4px;\n  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;\n  border: 1px solid var(--gs-ctrl-border); border-radius: 10px; background: var(--gs-surface);\n  font: inherit; color: inherit; cursor: pointer; text-align: center;\n  transition: background-color 160ms ease-out, border-color 160ms ease-out;\n}\n@media (hover: hover) { .dgs-step-btn:hover { background: var(--gs-soft); border-color: var(--gs-ctrl-hover); } }\n.dgs-step-btn[aria-pressed='true'] { border: 1.5px solid var(--dsw-alias-state-business-primary, #2563eb); background: var(--dsw-alias-state-business-tertiary, rgba(37, 99, 235, 0.08)); }\n.dgs-step-btn:focus-visible, .dgs-link:focus-visible, .dgs-chip:focus-visible {\n  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, #1d4ed8); outline-offset: 2px;\n}\n.dgs-step-text { display: flex; align-items: center; gap: 4px; max-width: 100%; }\n.dgs-step-text .dgs-icon { margin-right: 2px; }\n.dgs-step-num { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #4b5563); font-variant-numeric: tabular-nums; }\n.dgs-step-title { font-size: 14px; line-height: 20px; font-weight: 500; white-space: nowrap; }\n.dgs-step-status { font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-secondary, #4b5563); white-space: nowrap; }\n.dgs-step[data-status='current'] .dgs-step-status { color: var(--dsw-alias-label-primary, #181c23); font-weight: 600; }\n.dgs-step[data-status='todo'] .dgs-step-title { color: var(--dsw-alias-label-secondary, #4b5563); }\n\n/* 상태 아이콘 */\n.dgs-icon { flex: none; width: 16px; height: 16px; overflow: visible; }\n.dgs-icon-ring { stroke: var(--dsw-alias-label-secondary, #4b5563); }\n.dgs-icon-ring-now { stroke: var(--dsw-alias-state-business-primary, #2563eb); }\n.dgs-icon-dot { fill: var(--dsw-alias-state-business-primary, #2563eb); }\n.dgs-icon-fill { fill: var(--dsw-alias-state-business-primary, #2563eb); }\n.dgs-icon-check { stroke: #fff; }\n\n/* 설명 칸 */\n.dgs-detail { display: flex; flex-direction: column; gap: 10px; padding: 16px 18px; min-width: 0; }\n.dgs-detail-head { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; }\n.dgs-detail-title { margin: 0; font-size: 15px; line-height: 24px; font-weight: 600; }\n.dgs-plain { margin: 0; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-secondary, #4b5563); text-wrap: pretty; }\n.dgs-facts { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 2px; font-size: 14px; line-height: 22px; }\n.dgs-facts li { text-wrap: balance; }\n.dgs-facts li::marker { color: var(--dsw-alias-label-tertiary, #76808f); }\n.dgs-status, .dgs-badge {\n  flex: none; font-size: 12px; line-height: 18px; padding: 1px 7px; border-radius: var(--dsw-radius-sm, 6px); white-space: nowrap;\n  color: var(--dsw-alias-label-secondary, #4b5563); border: 1px solid var(--gs-border-inner);\n}\n.dgs-status[data-status='current'] { color: var(--dsw-alias-state-business-primary, #2563eb); border-color: currentColor; }\n.dgs-badge[data-tone='approval'] { color: var(--dsw-alias-state-warning-primary, #7c470b); border-color: currentColor; }\n.dgs-badge[data-tone='running'] { color: var(--dsw-alias-state-business-primary, #2563eb); border-color: currentColor; }\n.dgs-badge[data-tone='blocked'] { color: var(--dsw-alias-state-danger-primary, #b91c1c); border-color: currentColor; }\n.dgs-link { min-height: 44px; padding: 0 8px; margin-left: -8px; border: 0; border-radius: 6px; background: transparent; font: inherit; font-size: 14px; color: var(--dsw-alias-state-business-primary, #2563eb); cursor: pointer; white-space: nowrap; }\n\n/* 승인 전에 보는 목록 */\n.dgs-out { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border-radius: 10px; background: var(--gs-soft); min-width: 0; }\n.dgs-out-title { margin: 0; font-size: 13px; line-height: 20px; font-weight: 600; }\n.dgs-out-list { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 2px; font-size: 13px; line-height: 20px; overflow-wrap: anywhere; }\n.dgs-out-more { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary, #4b5563); }\n.dgs-out-left > summary { cursor: pointer; padding-block: 12px; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary, #4b5563); }\n.dgs-out-left > summary:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, #1d4ed8); outline-offset: 2px; border-radius: 4px; }\n.dgs-out-files { margin: 4px 0 0; padding-left: 18px; font-size: 12px; line-height: 18px; font-family: var(--dsh-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace); overflow-wrap: anywhere; word-break: normal; text-wrap: balance; }\n\n/* 다음에 할 요청: 입력창에 넣기만 한다 */\n.dgs-ask { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border-radius: 10px; background: var(--gs-soft); min-width: 0; }\n.dgs-ask-label { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #4b5563); white-space: nowrap; }\n.dgs-ask-text { margin: 0; font-size: 14px; line-height: 22px; text-wrap: pretty; }\n.dgs-ask-row { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; }\n.dgs-ask-btn {\n  display: inline-flex; align-items: center; justify-content: center; min-height: 44px; min-width: 44px; padding: 0 14px; margin: 0;\n  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-business-primary, #2563eb) 55%, transparent); border-radius: 8px; font: inherit; font-size: 13px; line-height: 20px; font-weight: 600; white-space: nowrap; cursor: pointer;\n  color: var(--dsw-alias-label-primary, #181c23); background: var(--dsw-alias-state-business-tertiary, rgba(37, 99, 235, 0.12));\n}\n@media (hover: hover) { .dgs-ask-btn:hover { background: var(--dsw-alias-state-business-secondary, rgba(37, 99, 235, 0.2)); border-color: var(--dsw-alias-state-business-primary, #2563eb); } }\n.dgs-ask-btn:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, #1d4ed8); outline-offset: 2px; }\n.dgs-ask-note { margin: 0; min-width: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary, #4b5563); text-wrap: pretty; }\n\n/* 채팅 머리 칩 */\n.dgs-chip {\n  display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 9px; margin: 0;\n  border: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12)); border-radius: 14px; background: transparent;\n  font: inherit; font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-secondary, #4b5563); cursor: pointer; white-space: nowrap;\n}\n@media (hover: hover) { .dgs-chip:hover { background: var(--gs-soft); } }\n.dgs-chip[aria-expanded='true'] { background: var(--gs-soft); }\n.dgs-chip-text { color: var(--dsw-alias-label-primary, #181c23); }\n/* 승인 차례는 색만이 아니라 글자 배지로도 보인다. */\n.dgs-chip-badge {\n  font-size: 11px; line-height: 16px; padding: 0 5px; border-radius: 8px; font-weight: 600;\n  color: var(--dsw-alias-state-warning-primary, #7c470b); border: 1px solid currentColor;\n}\n/* 점: 끝남 = 채움, 지금 = 채운 원+은은한 고리, 남음·기록 없음 = 빈 점. */\n.dgs-dots { display: inline-flex; align-items: center; gap: 4px; }\n.dgs-dot { width: 7px; height: 7px; border-radius: 50%; box-sizing: border-box; border: 1.5px solid var(--dsw-alias-label-tertiary, #76808f); }\n.dgs-dot[data-status='done'] { border-color: var(--dsw-alias-state-business-primary, #2563eb); background: var(--dsw-alias-state-business-primary, #2563eb); }\n.dgs-dot[data-status='current'] { width: 8px; height: 8px; border-color: var(--dsw-alias-state-business-primary, #2563eb); background: var(--dsw-alias-state-business-primary, #2563eb); box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary, #2563eb) 22%, transparent); }\n\n/* 칩을 누르면 뜨는 창 */\n.dgs-panel {\n  position: fixed; z-index: 1000; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px;\n  padding: 12px; overflow-y: auto; overscroll-behavior: contain;\n  border: 1px solid var(--gs-border); border-radius: var(--dsw-radius-lg, 12px);\n  background: var(--dsw-specific-menu, var(--gs-surface)); box-shadow: var(--dsw-elevation-panel, 0 8px 24px rgba(0, 0, 0, 0.16));\n  backdrop-filter: var(--dsw-menu-backdrop-filter, none);\n  color: var(--dsw-alias-label-primary, #181c23); word-break: keep-all; overflow-wrap: break-word;\n  scrollbar-width: thin; scrollbar-color: var(--dsh-scrollbar-thumb, var(--dsw-alias-scrollbar-bg-l2, rgba(0, 0, 0, 0.2))) transparent;\n}\n.dgs-panel:focus { outline: none; }\n.dgs-panel:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, #1d4ed8); }\n.dgs-compact { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }\n.dgs-compact-row { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; min-height: 30px; font-size: 14px; line-height: 20px; }\n.dgs-compact-title { flex: 1 1 auto; min-width: 0; }\n\n/* 용어 안내: 쉬운 말과 전문 용어를 함께 보여 주는 접이식 안내 */\n.dgs-glossary {\n  border: 1px solid var(--gs-border);\n  border-radius: var(--dsw-radius-lg, 12px);\n  background: var(--gs-surface);\n  min-width: 0;\n}\n.dgs-glossary-summary {\n  display: flex; align-items: center; min-height: 44px; padding: 0 18px;\n  font-size: 13px; line-height: 20px; font-weight: 500;\n  color: var(--dsw-alias-label-secondary, #4b5563); cursor: pointer;\n}\n.dgs-glossary-summary:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, #1d4ed8); outline-offset: -2px; border-radius: var(--dsw-radius-lg, 12px); }\n.dgs-glossary-list {\n  margin: 0; padding: 0 18px 14px;\n  display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 8px 16px; align-items: baseline;\n}\n.dgs-glossary-item { display: contents; }\n.dgs-glossary-term { margin: 0; font-size: 13px; line-height: 20px; font-weight: 600; color: var(--dsw-alias-label-primary, #181c23); }\n.dgs-glossary-meaning { margin: 0; min-width: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary, #4b5563); text-wrap: pretty; }\n@container (max-width: 520px) {\n  .dgs-glossary-list { grid-template-columns: minmax(0, 1fr); gap: 2px; }\n  .dgs-glossary-item + .dgs-glossary-item .dgs-glossary-term { margin-top: 8px; }\n}\n.dgs-compact-row[data-status='current'] .dgs-compact-title { font-weight: 600; }\n.dgs-compact-row[data-status='todo'] .dgs-compact-title { color: var(--dsw-alias-label-secondary, #4b5563); }"
    const VIEW_ID = 'dsh-git-stage'
    const ACTIVITY_TARGET = 'dsh-git-stage-activity'

    const STAGE_KEYS = ['branch', 'commit', 'verify', 'share', 'merge', 'deploy']
    
    const APPROVAL = new Set(['share', 'merge', 'deploy'])
    const BRANCH_NAME = /^[a-z0-9]+\/(feat|fix|docs|chore)\/[\w.-]+$/
    const VERIFY_WORDS = /검증|테스트|시험|검수|test|verif|\bqa\b/i
    
    function asTodos(todos) {
      return Array.isArray(todos) ? todos.filter(t => t && typeof t.content === 'string') : []
    }
    
    function doingOf(todos) {
      return asTodos(todos).find(t => t.status === 'in_progress')?.content ?? null
    }
    
    function verifyOf(todos, verifiedAt, headTime, run = null) {
      if (run && typeof run.at === 'number') return { by: run.editedAfter ? null : 'run', item: null, run }
      const item = asTodos(todos).find(t => t.status === 'completed' && VERIFY_WORDS.test(t.content))
      if (item) return { by: 'todo', item: item.content, run: null }
      if (typeof verifiedAt === 'number' && (typeof headTime !== 'number' || verifiedAt >= headTime)) return { by: 'run', item: null, run: null }
      return { by: null, item: null, run: null }
    }
    
    /**
     * @param {object|null} facts git-read가 만든 사실. null이면 아직 모름.
     * @param {{ todos?: Array<{content: string, status: string}>|null, verifiedAt?: number|null }} [extra]
     */
    function stagesOf(facts, extra = {}) {
      const doing = doingOf(extra.todos)
      if (facts === null || facts === undefined) return { kind: 'loading', stages: [], current: null, done: 0, total: STAGE_KEYS.length, doing }
      if (facts.repo !== true) return { kind: 'no-repo', stages: [], current: null, done: 0, total: STAGE_KEYS.length, doing }
    
      const pr = facts.pr ?? null
      const prMerged = pr?.state === 'MERGED'
      const merged = prMerged || (facts.ahead === 0 && facts.hadCommits === true && !facts.isBase)
      const pushed = typeof facts.upstream === 'string' && facts.unpushed === 0
      const verify = verifyOf(extra.todos, extra.verifiedAt, facts.headTime, facts.verify ?? null)
      // 승인 전에 보여 줄 "이번에 올라가는 것"(원본에 없는 저장 기록·바뀐 파일)과 "올라가지 않는 것"(저장 안 된 변경).
      const outgoing = {
        commits: Array.isArray(facts.commits) ? facts.commits : [],
        total: facts.ahead ?? 0,
        files: facts.files ?? null,
        pending: Array.isArray(facts.pending) ? facts.pending : [],
        changes: facts.changes ?? 0,
      }
    
      const info = {
        branch: { branch: facts.branch, base: facts.base, isBase: facts.isBase, detached: facts.branch === null, nameOk: typeof facts.branch === 'string' && BRANCH_NAME.test(facts.branch) },
        commit: { changes: facts.changes, ahead: facts.ahead },
        verify,
        share: { pushed, upstream: facts.upstream, unpushed: facts.unpushed, pr, prError: facts.prError ?? null, outgoing },
        merge: { merged, by: prMerged ? 'pr' : merged ? 'local' : null, pr, base: facts.base, outgoing },
        deploy: { tag: facts.tag ?? null, kind: facts.deploy ?? 'tag' },
      }
      const reached = {
        branch: facts.branch !== null && !facts.isBase,
        commit: (facts.changes === 0 && facts.ahead > 0) || merged,
        verify: verify.by !== null,
        share: pushed || merged || (pr !== null && pr.state !== 'CLOSED'),
        merge: merged,
        deploy: typeof facts.tag === 'string',
      }
      // 저장 단계는 미커밋이 남아 있으면 앞 단계가 다 끝나도 다시 "지금"이 된다.
      if (facts.changes > 0 && !facts.isBase) reached.commit = false
      // 원본 브랜치에 있으면 이번 일의 작업실이 아직 없다. 원본이 GitHub와 같거나 지난 할 일이 끝났어도 뒤 단계는 시작 전이다.
      if (facts.isBase) for (const key of STAGE_KEYS) reached[key] = false
    
      const lastReached = STAGE_KEYS.reduce((last, key, i) => (reached[key] ? i : last), -1)
      let current = null
      const stages = STAGE_KEYS.map((key, i) => {
        let status
        if (reached[key]) status = 'done'
        else if (key === 'verify' && i < lastReached && facts.changes === 0) status = 'unknown'
        else if (current === null) { status = 'current'; current = i }
        else status = 'todo'
        const approval = status === 'current' && APPROVAL.has(key)
        // 막힘: GitHub 로그인 만료(공유·합치기), PR 검사 실패(합치기).
        const blocked = status !== 'current' ? null
          : (key === 'share' || key === 'merge') && facts.prError === 'auth' ? 'gh-auth'
            : key === 'merge' && pr?.state === 'OPEN' && pr.checks?.failing > 0 ? 'checks' : null
        return { key, status, approval, blocked, info: info[key] }
      })
      const done = stages.filter(s => s.status === 'done').length
      return { kind: 'ok', stages, current, done, total: STAGE_KEYS.length, doing }
    }
    
    const DGS_LOCALES = ['ko', 'en', 'zh', 'ja', 'es', 'fr', 'de', 'ru', 'pt']
    
    function normalizeDgsLocale(locale, fallback = 'ko') {
      const raw = String(locale ?? '').trim().toLowerCase()
      if (!raw) return fallback
      const base = raw.split(/[-_]/)[0]
      return DGS_LOCALES.includes(base) ? base : 'en'
    }
    
    const STAGE_TEXT = {
      branch: {
        title: '작업실',
        step: '작업실 만들기(브랜치)',
        plain: '원본(main)은 그대로 두고, 이번 작업만 따로 진행할 작업실(브랜치)을 만들어요.',
        tip: '작업실(브랜치): 원본(main)을 건드리지 않고 이번 작업만 따로 진행하는 공간이에요.',
      },
      commit: {
        title: '기록',
        step: '고치고 기록(커밋)',
        plain: '고친 내용을 "여기까지 기록"으로 남기는 커밋이에요. 아직 GitHub에는 올라가지 않아요.',
        tip: '기록(커밋): 고친 내용을 이 컴퓨터에 단계별 스냅샷으로 저장해요.',
      },
      verify: {
        title: '검증',
        step: '검증',
        plain: '테스트를 돌리거나 화면을 직접 확인해요. 직접 확인하기 전에는 완료로 보지 않아요.',
        tip: '검증: 테스트를 실행하거나 화면이 의도대로 동작하는지 직접 확인해요.',
      },
      share: {
        title: '공유',
        step: '공유(푸시·PR)',
        plain: '커밋한 내용을 GitHub에 올리고(푸시), 원본에 합쳐도 될지 검토 요청(PR)을 만들어요.',
        tip: '공유(푸시·PR): 커밋을 GitHub에 올리고(푸시) 검토 요청(PR)을 만들어요.',
      },
      merge: {
        title: '합치기',
        step: '합치기(병합)',
        plain: '검토가 끝난 수정 내용을 원본에 합쳐요(병합).',
        tip: '합치기(병합): 검토와 검사가 끝난 작업 브랜치를 원본(main)에 반영해요.',
      },
      deploy: {
        title: '배포',
        step: '배포',
        plain: '실제 서비스에 내보내요. 합치기(병합)와는 따로 승인받아요.',
        tip: '배포: 완성된 코드를 실제 서비스에 내보내거나 버전 태그를 붙여요.',
      },
    }
    
    const STAGE_TEXT_BY_LOCALE = {
      ko: STAGE_TEXT,
      en: {
        branch: { title: 'Branch', step: 'Create branch', plain: 'Create a separate branch for this task while keeping main untouched.', tip: 'Branch: an isolated workspace so main stays safe.' },
        commit: { title: 'Commit', step: 'Edit and commit', plain: 'Save local snapshots of your changes. Nothing is pushed to GitHub yet.', tip: 'Commit: save step-by-step snapshots on this machine.' },
        verify: { title: 'Verify', step: 'Verify', plain: 'Run tests or check the UI yourself. Not complete until verified.', tip: 'Verify: run tests or inspect the behavior directly.' },
        share: { title: 'Share', step: 'Share (Push · PR)', plain: 'Push your commits to GitHub and open a pull request for review.', tip: 'Share: push commits to GitHub and open a PR.' },
        merge: { title: 'Merge', step: 'Merge', plain: 'Merge reviewed changes back into the base branch.', tip: 'Merge: land approved changes into the base branch.' },
        deploy: { title: 'Deploy', step: 'Deploy', plain: 'Release to production or tag a release. Approved separately from merging.', tip: 'Deploy: ship to production or attach a version tag.' },
      },
      zh: {
        branch: { title: '分支', step: '创建分支', plain: '保持 main 原样不变，为本次任务单独创建一个工作分支。', tip: '分支：在不影响 main 的情况下独立推进当前任务的空间。' },
        commit: { title: '提交', step: '修改并提交', plain: '将修改保存为“到此为止”的本地提交快照，尚未上传到 GitHub。', tip: '提交：将改动分步保存为本机快照。' },
        verify: { title: '验证', step: '验证', plain: '运行测试或亲自检查界面。未确认前不算完成。', tip: '验证：运行测试或亲自确认功能按预期运行。' },
        share: { title: '共享', step: '共享（推送·PR）', plain: '将提交推送到 GitHub，并创建拉取请求（PR）请求评审。', tip: '共享：推送提交到 GitHub 并发起 PR 评审。' },
        merge: { title: '合并', step: '合并', plain: '将通过评审的修改合并到主分支。', tip: '合并：把已通过检查与评审的分支合入 main。' },
        deploy: { title: '部署', step: '部署', plain: '发布到线上服务。部署审批与合并审批分开进行。', tip: '部署：将成品发布到实际环境或打上版本标签。' },
      },
      ja: {
        branch: { title: 'ブランチ', step: 'ブランチ作成', plain: 'main を触らずに今回の作業専用のブランチを作ります。', tip: 'ブランチ：main を保護し今回の作業を分ける作業空間です。' },
        commit: { title: '記録', step: '編集とコミット', plain: '変更をローカルにスナップショット記録します。まだ GitHub には上がりません。', tip: 'コミット：変更をこの PC に段階的なスナップショットとして保存します。' },
        verify: { title: '検証', step: '検証', plain: 'テストを実行したり画面を直接確認したりします。確認前には完了としません。', tip: '検証：テスト実行や動作確認を直接行います。' },
        share: { title: '共有', step: '共有（Push・PR）', plain: 'コミットを GitHub にプッシュし、レビュー用の PR を作成します。', tip: '共有：GitHub にプッシュして PR でレビューを依頼します。' },
        merge: { title: 'マージ', step: 'マージ', plain: 'レビューが終わった変更を本体（main）へ取り込みます。', tip: 'マージ：チェックとレビューを通過したブランチを main に反映します。' },
        deploy: { title: 'デプロイ', step: 'デプロイ', plain: '本番環境へ公開します。マージとは別に承認が必要です。', tip: 'デプロイ：完成したコードを本番公開またはタグ付けします。' },
      },
      es: {
        branch: { title: 'Rama', step: 'Crear rama', plain: 'Crea una rama aparte para esta tarea sin tocar main.', tip: 'Rama: espacio aislado para trabajar sin tocar main.' },
        commit: { title: 'Commit', step: 'Editar y hacer commit', plain: 'Guarda instantáneas locales. Aún no se sube a GitHub.', tip: 'Commit: guarda cambios en este equipo.' },
        verify: { title: 'Verificar', step: 'Verificar', plain: 'Ejecuta pruebas o revisa la pantalla. No termina hasta verificarse.', tip: 'Verificar: ejecuta pruebas o comprueba el resultado.' },
        share: { title: 'Compartir', step: 'Compartir (Push · PR)', plain: 'Sube commits a GitHub y abre una PR para revisión.', tip: 'Compartir: hacer push a GitHub y abrir PR.' },
        merge: { title: 'Fusionar', step: 'Fusionar (Merge)', plain: 'Integra los cambios revisados en la rama base.', tip: 'Merge: combina la rama aprobada en main.' },
        deploy: { title: 'Desplegar', step: 'Desplegar', plain: 'Publica en producción. Se aprueba aparte del merge.', tip: 'Desplegar: publicar cambios o crear etiqueta de versión.' },
      },
      fr: {
        branch: { title: 'Branche', step: 'Créer une branche', plain: 'Créez une branche dédiée tout en gardant main intacte.', tip: 'Branche : espace isolé pour travailler sans toucher main.' },
        commit: { title: 'Commit', step: 'Modifier et commiter', plain: 'Enregistre des instantanés locaux sans envoyer sur GitHub.', tip: 'Commit : sauvegarde locale par étapes.' },
        verify: { title: 'Vérifier', step: 'Vérifier', plain: 'Lancez les tests ou contrôlez l’interface directement.', tip: 'Vérifier : exécuter les tests ou vérifier le rendu.' },
        share: { title: 'Partager', step: 'Partager (Push · PR)', plain: 'Poussez sur GitHub et ouvrez une PR pour revue.', tip: 'Partager : pousser sur GitHub et ouvrir une PR.' },
        merge: { title: 'Fusionner', step: 'Fusionner', plain: 'Fusionnez les modifications approuvées dans main.', tip: 'Fusionner : intégrer la branche validée.' },
        deploy: { title: 'Déployer', step: 'Déployer', plain: 'Mettez en production. Approuvé séparément de la fusion.', tip: 'Déployer : publier ou créer un tag de version.' },
      },
      de: {
        branch: { title: 'Branch', step: 'Branch erstellen', plain: 'Erstellt einen eigenen Arbeits-Branch, ohne main zu ändern.', tip: 'Branch: isolierter Bereich getrennt von main.' },
        commit: { title: 'Commit', step: 'Ändern & committen', plain: 'Speichert lokale Snapshots; noch nicht auf GitHub hochgeladen.', tip: 'Commit: lokaler Zwischenstand.' },
        verify: { title: 'Prüfen', step: 'Prüfen', plain: 'Tests ausführen oder UI direkt prüfen. Erst danach fertig.', tip: 'Prüfen: Tests starten oder direkt kontrollieren.' },
        share: { title: 'Teilen', step: 'Teilen (Push · PR)', plain: 'Commits zu GitHub pushen und Pull Request öffnen.', tip: 'Teilen: Push auf GitHub und PR öffnen.' },
        merge: { title: 'Mergen', step: 'Mergen', plain: 'Geprüfte Änderungen in main übernehmen.', tip: 'Merge: geprüften Branch in main integrieren.' },
        deploy: { title: 'Deploy', step: 'Deployen', plain: 'In Produktion veröffentlichen. Getrennt vom Merge freigegeben.', tip: 'Deploy: Code ausliefern oder Versionstag setzen.' },
      },
      ru: {
        branch: { title: 'Ветка', step: 'Создать ветку', plain: 'Отдельная ветка для этой задачи, чтобы не трогать main.', tip: 'Ветка: изолированное пространство без изменения main.' },
        commit: { title: 'Коммит', step: 'Изменить и закоммитить', plain: 'Локальный снимок изменений; на GitHub ещё не отправлено.', tip: 'Коммит: локальное сохранение шага.' },
        verify: { title: 'Проверка', step: 'Проверить', plain: 'Запустить тесты или проверить интерфейс вручную.', tip: 'Проверка: запуск тестов или ручная проверка.' },
        share: { title: 'Пуш · PR', step: 'Отправить (Push · PR)', plain: 'Отправить коммиты на GitHub и открыть PR на проверку.', tip: 'Пуш · PR: отправить на GitHub и создать PR.' },
        merge: { title: 'Слияние', step: 'Слить (Merge)', plain: 'Влить проверенные изменения в основную ветку.', tip: 'Merge: влить одобренную ветку в main.' },
        deploy: { title: 'Деплой', step: 'Деплой', plain: 'Выпустить в продакшн. Одобряется отдельно от слияния.', tip: 'Деплой: публикация или создание тега версии.' },
      },
      pt: {
        branch: { title: 'Branch', step: 'Criar branch', plain: 'Cria um branch separado para esta tarefa mantendo a main intacta.', tip: 'Branch: espaço isolado sem mexer na main.' },
        commit: { title: 'Commit', step: 'Alterar e commitar', plain: 'Salva instantâneos locais; ainda não enviado ao GitHub.', tip: 'Commit: salva progresso localmente.' },
        verify: { title: 'Verificar', step: 'Verificar', plain: 'Roda testes ou confere a tela diretamente.', tip: 'Verificar: executar testes ou conferir na prática.' },
        share: { title: 'Compartilhar', step: 'Compartilhar (Push · PR)', plain: 'Envia commits ao GitHub e abre um PR para revisão.', tip: 'Compartilhar: push no GitHub e abrir PR.' },
        merge: { title: 'Mesclar', step: 'Mesclar (Merge)', plain: 'Integra as alterações aprovadas na branch principal.', tip: 'Merge: aplicar alterações aprovadas na main.' },
        deploy: { title: 'Deploy', step: 'Publicar (Deploy)', plain: 'Publica em produção. Aprovado separadamente do merge.', tip: 'Deploy: publicar código ou criar tag de versão.' },
      },
    }
    
    function stageTextFor(locale = 'ko') {
      return STAGE_TEXT_BY_LOCALE[normalizeDgsLocale(locale)] ?? STAGE_TEXT_BY_LOCALE.en
    }
    
    const STAGE_GLOSSARY = [
      { term: '원본 (main)', meaning: '지금 서비스의 기준이 되는 기본 브랜치예요. 직접 고치지 않고 안전하게 둬요.' },
      { term: '작업실 (브랜치 · Branch)', meaning: '원본을 건드리지 않고 이번 작업만 따로 진행하는 독립 공간이에요.' },
      { term: '기록 (커밋 · Commit)', meaning: '고친 내용을 "여기까지 저장" 스냅샷으로 이 컴퓨터에 남기는 일이에요. 아직 GitHub에는 올라가지 않아요.' },
      { term: '올리기 (푸시 · Push)', meaning: '이 컴퓨터에 남겨 둔 커밋을 GitHub로 올려 다른 사람이나 자동 검사가 볼 수 있게 해요.' },
      { term: '검토 요청 (PR · Pull Request)', meaning: 'GitHub에 올린 작업을 "원본에 합쳐도 될까요?" 하고 확인을 요청하는 문서예요.' },
      { term: '합치기 (병합 · Merge)', meaning: '검토와 검사가 통과한 작업 브랜치의 변경 내용을 원본(main)에 반영해요.' },
      { term: '하나로 합치기 (스쿼시 병합 · Squash Merge)', meaning: '작업 중 여러 번 나눈 커밋들을 깔끔하게 한 개로 묶어 원본에 합치는 방식이에요.' },
      { term: '버전 태그 (Tag) · 배포 (Deploy)', meaning: '배포할 완성 시점에 v1.0.0 같은 버전 이름표를 달거나(태그), 실제 서비스에 내보내는(배포) 단계예요.' },
    ]
    
    const GLOSSARY_BY_LOCALE = {
      ko: STAGE_GLOSSARY,
      en: [
        { term: 'Base branch (main)', meaning: 'The primary branch representing production/mainline code. Kept clean.' },
        { term: 'Branch', meaning: 'An isolated workspace for the current task without altering main.' },
        { term: 'Commit', meaning: 'A local save snapshot on this computer. Not pushed to GitHub yet.' },
        { term: 'Push', meaning: 'Uploads local commits to GitHub so collaborators and CI checks can see them.' },
        { term: 'Pull Request (PR)', meaning: 'A request on GitHub asking to review and merge your branch into main.' },
        { term: 'Merge', meaning: 'Combines approved changes from a working branch into main.' },
        { term: 'Squash Merge', meaning: 'Combines multiple work commits into one clean commit when merging.' },
        { term: 'Tag & Deploy', meaning: 'Marks a release version (tag like v1.0.0) or ships the code live (deploy).' },
      ],
      zh: [
        { term: '主分支 (main)', meaning: '作为基准的默认分支，避免直接修改以保持稳定。' },
        { term: '分支 (Branch)', meaning: '在不改动主分支的前提下推进当前任务的独立空间。' },
        { term: '提交 (Commit)', meaning: '将当前改动保存为本地快照，尚未推送到 GitHub。' },
        { term: '推送 (Push)', meaning: '将本地提交上传到 GitHub，以便他人或自动检查查看。' },
        { term: '拉取请求 (PR · Pull Request)', meaning: '在 GitHub 上发起合并评审的请求文档。' },
        { term: '合并 (Merge)', meaning: '将通过评审与检查的工作分支改动合入主分支。' },
        { term: '压缩合并 (Squash Merge)', meaning: '将工作中的多次零散提交合并为一个整洁提交后再合入。' },
        { term: '版本标签 (Tag) · 部署 (Deploy)', meaning: '在发布时打上如 v1.0.0 的标签，或将代码上线发布。' },
      ],
      ja: [
        { term: 'ベースブランチ (main)', meaning: '基準となる既定のブランチです。直接変更せず安全に保ちます。' },
        { term: 'ブランチ (Branch)', meaning: 'main に触れず今回の作業だけを進める独立した空間です。' },
        { term: 'コミット (Commit)', meaning: '変更をこの PC にスナップショット保存することです。まだ GitHub には上がりません。' },
        { term: 'プッシュ (Push)', meaning: '手元のコミットを GitHub に上げて他者や自動チェックから見られるようにします。' },
        { term: 'プルリクエスト (PR)', meaning: 'GitHub 上で「本体にマージしてよいか」レビューを依頼する画面です。' },
        { term: 'マージ (Merge)', meaning: 'レビューとテストを通過したブランチの変更を本体へ取り込みます。' },
        { term: 'スカッシュマージ (Squash Merge)', meaning: '作業中の細かい複数コミットを 1 つにまとめて本体へ取り込む方法です。' },
        { term: 'タグ (Tag) · デプロイ (Deploy)', meaning: '出荷時に v1.0.0 のような版ラベルを付けたり、本番へ公開したりする段階です。' },
      ],
      es: [
        { term: 'Rama base (main)', meaning: 'La rama principal de referencia. Se mantiene limpia.' },
        { term: 'Rama (Branch)', meaning: 'Espacio aislado para trabajar sin tocar main.' },
        { term: 'Commit', meaning: 'Instantánea guardada localmente en este equipo.' },
        { term: 'Push', meaning: 'Sube commits locales a GitHub.' },
        { term: 'Pull Request (PR)', meaning: 'Solicitud en GitHub para revisar y fusionar tus cambios.' },
        { term: 'Merge', meaning: 'Integra una rama revisada en main.' },
        { term: 'Squash Merge', meaning: 'Agrupa varios commits en uno único y limpio al fusionar.' },
        { term: 'Tag y Deploy', meaning: 'Etiqueta de versión (v1.0.0) o despliegue en producción.' },
      ],
      fr: [
        { term: 'Branche principale (main)', meaning: 'La branche de référence conservée propre.' },
        { term: 'Branche (Branch)', meaning: 'Espace isolé pour travailler sans modifier main.' },
        { term: 'Commit', meaning: 'Instantané enregistré localement sur cette machine.' },
        { term: 'Push', meaning: 'Envoie les commits locaux vers GitHub.' },
        { term: 'Pull Request (PR)', meaning: 'Demande sur GitHub pour relire et fusionner vos changements.' },
        { term: 'Merge', meaning: 'Intègre une branche validée dans main.' },
        { term: 'Squash Merge', meaning: 'Regroupe plusieurs commits en un seul lors de la fusion.' },
        { term: 'Tag & Déploiement', meaning: 'Étiquette de version (v1.0.0) ou mise en ligne.' },
      ],
      de: [
        { term: 'Basis-Branch (main)', meaning: 'Der führende Referenz-Branch.' },
        { term: 'Branch', meaning: 'Isolierter Arbeitsbereich, ohne main anzutasten.' },
        { term: 'Commit', meaning: 'Lokaler Schnappschuss auf diesem Rechner.' },
        { term: 'Push', meaning: 'Lädt lokale Commits auf GitHub hoch.' },
        { term: 'Pull Request (PR)', meaning: 'Anfrage auf GitHub zur Prüfung und Übernahme.' },
        { term: 'Merge', meaning: 'Übernimmt einen geprüften Branch in main.' },
        { term: 'Squash Merge', meaning: 'Fasst mehrere Commits beim Mergen zu einem zusammen.' },
        { term: 'Tag & Deploy', meaning: 'Versions-Tag (z. B. v1.0.0) setzen oder live ausliefern.' },
      ],
      ru: [
        { term: 'Основная ветка (main)', meaning: 'Эталонная ветка проекта.' },
        { term: 'Ветка (Branch)', meaning: 'Изолированное пространство для работы без правки main.' },
        { term: 'Коммит (Commit)', meaning: 'Локальный снимок изменений на этом компьютере.' },
        { term: 'Пуш (Push)', meaning: 'Отправка локальных коммитов на GitHub.' },
        { term: 'Pull Request (PR)', meaning: 'Запрос на проверку и слияние изменений на GitHub.' },
        { term: 'Merge', meaning: 'Слияние проверенной ветки в main.' },
        { term: 'Squash Merge', meaning: 'Объединение нескольких коммитов в один при слиянии.' },
        { term: 'Тег и Деплой', meaning: 'Метка версии (v1.0.0) и публикация в продакшн.' },
      ],
      pt: [
        { term: 'Branch base (main)', meaning: 'A branch principal de referência, mantida limpa.' },
        { term: 'Branch', meaning: 'Espaço isolado para trabalhar sem alterar a main.' },
        { term: 'Commit', meaning: 'Registro local neste computador, ainda não enviado.' },
        { term: 'Push', meaning: 'Envia commits locais para o GitHub.' },
        { term: 'Pull Request (PR)', meaning: 'Pedido no GitHub para revisar e mesclar alterações.' },
        { term: 'Merge', meaning: 'Integra uma branch revisada na main.' },
        { term: 'Squash Merge', meaning: 'Une vários commits em um só ao mesclar.' },
        { term: 'Tag e Deploy', meaning: 'Etiqueta de versão (v1.0.0) ou publicação em produção.' },
      ],
    }
    
    function glossaryFor(locale = 'ko') {
      return GLOSSARY_BY_LOCALE[normalizeDgsLocale(locale)] ?? GLOSSARY_BY_LOCALE.en
    }
    
    const STATUS_TEXT = { done: '끝남', current: '지금', todo: '남음', unknown: '기록 없음' }
    
    const STATUS_TEXT_BY_LOCALE = {
      ko: STATUS_TEXT,
      en: { done: 'Done', current: 'Current', todo: 'Pending', unknown: 'No record' },
      zh: { done: '已完成', current: '当前', todo: '待处理', unknown: '无记录' },
      ja: { done: '完了', current: '現在', todo: '未着手', unknown: '記録なし' },
      es: { done: 'Hecho', current: 'Actual', todo: 'Pendiente', unknown: 'Sin registro' },
      fr: { done: 'Fait', current: 'Actuel', todo: 'À faire', unknown: 'Aucun relevé' },
      de: { done: 'Fertig', current: 'Aktuell', todo: 'Offen', unknown: 'Kein Eintrag' },
      ru: { done: 'Готово', current: 'Текущий', todo: 'Ожидает', unknown: 'Нет данных' },
      pt: { done: 'Feito', current: 'Atual', todo: 'Pendente', unknown: 'Sem registro' },
    }
    
    function statusTextFor(locale = 'ko') {
      return STATUS_TEXT_BY_LOCALE[normalizeDgsLocale(locale)] ?? STATUS_TEXT_BY_LOCALE.en
    }
    
    const UI_MESSAGES = {
      ko: {
        tabTitle: '작업 단계',
        noBranch: '브랜치 없음',
        repoLabel: '저장소',
        repoPickerDesc: '{folder} 안 저장소 가운데 하나',
        repoAuto: '자동으로 따라가기',
        badgeRunning: '에이전트 작업 중',
        badgeApproval: '승인 필요',
        badgeChecksFailed: '검사 실패',
        badgeAuthNeeded: '로그인 필요',
        askInserted: '입력창에 넣었어요. 읽어 보고 직접 보내 주세요.',
        askFailed: '지금은 입력창에 넣지 못했어요. 답이 끝난 뒤 다시 눌러 주세요.',
        askLabel: '이렇게 요청해 보세요',
        askBtn: '입력창에 넣기',
        nowAria: '지금',
        nowDone: '모든 단계를 마쳤어요.',
        rowDoing: '하는 일',
        rowState: '상태',
        rowOutgoing: '올라가는 것',
        rowNext: '다음',
        detailAria: '{n}단계 {step} 자세히',
        stepsAria: '작업 단계',
        glossaryTitle: '용어 안내 · 쉬운 말과 Git 용어',
        readError: '작업 단계를 읽지 못했어요({error}).',
        retry: '다시 읽기',
        footLastFail: ' · 마지막 읽기 실패({error})',
        footMeta: '{readAt}{failed} · 10초마다 새로 읽음 · 보기 전용',
        refreshNow: '지금 다시 읽기',
        chipLabelPrefix: '작업 단계 {summary}',
        chipDone: '끝',
        chipApproval: '승인',
        chipDoneRatio: '{done}/{total} 끝남',
        chipNote: '단계 설명은 … 메뉴의 ‘작업 단계’ 탭에서 볼 수 있어요.',
        detached: '연결된 브랜치(작업실) 없이 특정 커밋 시점에 머물러 있어요.',
        onBase: '지금 원본({branch})에 있어요.',
        curBranch: '현재 작업 브랜치: {branch}',
        badBranchName: '이름이 "도구/종류/목적" 형식과 달라요.',
        uncommitted: '커밋 안 된 변경 {n}개',
        aheadCommits: '원본보다 앞선 커밋 {n}개',
        committedNoPending: '커밋 {n}개 · 커밋 안 된 변경 없음',
        noChangedFiles: '아직 바뀐 파일이 없어요.',
        verifyPassedRun: '{time} {command} 통과',
        editedAfterVerify: '그 뒤에 파일을 고쳤어요. 다시 돌려야 해요.',
        noEditAfterVerify: '그 뒤로 고친 파일 없음',
        verifyTodo: '마친 할 일: {item}',
        verifyAfterCommit: '마지막 커밋 뒤에 테스트·빌드가 통과했어요.',
        noVerifyRecord: '아직 검증 기록이 없어요.',
        notPushedYet: '아직 GitHub에 올리지(푸시) 않았어요.',
        unpushedCommits: 'GitHub에 올리지 않은 커밋 {n}개',
        allPushed: 'GitHub에 모두 올렸어요.',
        prDraftSuffix: ' (초안)',
        prClosedSuffix: ' · 닫힘',
        prLine: '검토 요청(PR) #{number}{draft}{closed}',
        prAuthErr: 'GitHub 로그인이 만료돼 검토 요청(PR)을 확인하지 못했어요.',
        prNoGh: 'gh 명령이 없어 검토 요청(PR)을 확인하지 못했어요.',
        prErr: '검토 요청(PR)을 확인하지 못했어요.',
        prNoneYet: '검토 요청(PR)은 아직 없어요.',
        mergedByPr: '검토 요청(PR) #{number} · 원본({base})에 합쳐졌어요.',
        mergedLocal: '이 작업 브랜치의 커밋이 원본({base})에 합쳐져 있어요.',
        notMergedYet: '아직 원본({base})에 합치지 않았어요.',
        inTag: '버전 태그 {tag}에 포함되어 있어요.',
        noTagYet: '아직 버전 태그가 없어요.',
        deployNoLog: '배포 기록은 여기서 확인하지 못해요.',
        deployWrangler: '배포 방식: Wrangler(Cloudflare Worker)',
        deployScript: '배포 방식: npm run deploy',
        reviewApproved: '검토 승인됨',
        reviewChanges: '고칠 점 요청됨',
        reviewRequired: '검토 기다림',
        checksPassing: '검사 {n}개 통과',
        checksFailing: '{n}개 실패',
        checksPending: '{n}개 진행 중',
        failedChecksList: '실패한 검사: {list}',
        waitBranch: '에이전트가 일하는 중이에요. 끝날 때까지 기다렸다가 새 작업 브랜치(작업실)가 만들어졌는지 확인해요.',
        waitCommit: '에이전트가 고치는 중이에요. 끝날 때까지 기다렸다가 기록(커밋)을 요청해요.',
        waitVerify: '에이전트가 일하는 중이에요. 끝날 때까지 기다렸다가 테스트·빌드를 요청해요.',
        blockedAuth: '먼저 GitHub 로그인을 다시 해야 해요. 터미널에서 gh auth login을 실행해요.',
        blockedChecks: '실패한 검사를 고쳐야 합칠(병합) 수 있어요. 원인을 찾아 고쳐 달라고 요청해요.',
        nextBranch: '새 작업 브랜치(작업실)를 만들어 달라고 요청해요.',
        nextCommitChanged: '바뀐 내용을 목적별로 나눠 기록(커밋)해요.',
        nextCommitClean: '원하는 작업을 요청하고, 수정이 끝나면 기록(커밋)해요.',
        nextVerifyStale: '검증 뒤에 파일을 고쳤어요. 테스트·빌드를 다시 돌려 달라고 요청해요.',
        nextVerifyClean: '테스트를 돌리거나 화면을 확인해 달라고 요청해요.',
        nextSharePrOnly: '승인하면 검토 요청(PR)을 만들어요.',
        nextSharePushPr: '승인하면 GitHub에 올리고(푸시) 검토 요청(PR)을 만들어요.',
        nextMerge: '검토가 끝났으면 승인하고 원본에 합쳐요(병합).',
        nextDeployWrangler: '배포는 합치기(병합)와 따로 승인해요. 승인하면 Wrangler로 Worker를 배포해요.',
        nextDeployScript: '배포는 합치기(병합)와 따로 승인해요. 승인하면 npm run deploy로 배포해요.',
        nextDeployTag: '배포는 합치기(병합)와 따로 승인해요. 승인하면 버전 태그를 달아요.',
        sumLoading: '작업 단계를 읽는 중이에요.',
        sumNoRepo: 'Git 저장소가 아니에요.',
        sumAllDone: '모든 단계 끝 · {done}/{total}',
        sumStage: '{title} 단계 · {done}/{total}{approval}',
        sumApprovalSuffix: ' · 승인 필요',
        kinds: { new: '새 파일', modified: '고침', deleted: '지움', renamed: '이름 바꿈', conflict: '충돌' },
        kindFallback: '바뀜',
        outShareTitle: '이번에 GitHub에 올라가는 것',
        outMergeTitle: '원본({base})에 합쳐지는 것',
        outCommits: '커밋 {n}개',
        outFilesChanged: '파일 {n}개',
        outAdded: '{n}줄 더함',
        outRemoved: '{n}줄 뺌',
        outMoreCommits: '외 커밋 {n}개',
        outFilesSummary: '파일 {changed}개 · {added}줄 더함 · {removed}줄 뺌',
        outUncommittedLeft: '커밋 안 된 변경 {n}개는 올라가지 않아요.',
        whySession: '이 세션이 명령을 돌린 저장소예요.',
        whyRecent: '이 세션의 명령에서 저장소를 찾지 못해, 가장 최근에 Git 활동이 있던 저장소를 보여 줘요.',
        askRepoPrefix: '{repo} 저장소에서 {ask}',
        askBlockedChecks: 'PR 검사 가운데 실패한 것의 원인을 찾아 고쳐 주세요. 고친 뒤 테스트와 빌드를 다시 돌려 주세요.',
        askBranch: '이번 일을 위한 새 작업 브랜치를 만들어 주세요.',
        askCommit: '바뀐 내용을 목적별로 나눠 커밋해 주세요. 커밋 전에 무엇을 기록하는지 알려 주세요.',
        askVerify: '테스트와 빌드를 돌리고, 실패하면 원인과 고칠 방법을 알려 주세요.',
        askShare: '테스트와 빌드를 돌리고, 통과하면 푸시해서 검토 요청(PR)을 초안으로 만들어 주세요. PR 본문에는 바뀌는 것·확인한 것·확인하지 못한 것을 적어 주세요.',
        askMergeOpen: 'PR 검사가 모두 통과했는지 확인하고, 통과했으면 하나로 합쳐(스쿼시 병합) 주세요.',
        askMergeDraft: '검토 요청(PR)을 초안으로 만들어 주세요. PR 본문에는 바뀌는 것·확인한 것·확인하지 못한 것을 적어 주세요.',
        askDeployWrangler: '배포 전에 이번 배포에 포함되는 것·포함하지 않는 것과 Worker 코드가 바뀌는지 알려 주세요.',
        askDeployScript: '배포 전에 이번 배포에 포함되는 것·포함하지 않는 것과 npm run deploy가 하는 일을 알려 주세요.',
        askDeployTag: '배포 전에 이번 배포에 포함되는 것과 포함하지 않는 것을 알려 주세요.',
        readAt: '{time}에 읽음',
        notReadYet: '아직 읽지 않았어요',
      },
      en: {
        tabTitle: 'Stages', noBranch: 'No branch', repoLabel: 'Repository', repoPickerDesc: 'One of the repositories inside {folder}',
        repoAuto: 'Follow automatically', badgeRunning: 'Agent working', badgeApproval: 'Approval needed', badgeChecksFailed: 'Checks failed', badgeAuthNeeded: 'Login needed',
        askInserted: 'Inserted into composer. Review and send it yourself.', askFailed: 'Could not insert right now. Try again after the reply finishes.',
        askLabel: 'Suggested request', askBtn: 'Insert in composer', nowAria: 'Current', nowDone: 'All stages finished.',
        rowDoing: 'Activity', rowState: 'Status', rowOutgoing: 'Outgoing', rowNext: 'Next', detailAria: 'Stage {n}: {step} details',
        stepsAria: 'Workflow stages', glossaryTitle: 'Glossary · Plain terms & Git terms',
        readError: 'Could not read workflow stages ({error}).', retry: 'Retry',
        footLastFail: ' · Last read failed ({error})', footMeta: '{readAt}{failed} · Refreshes every 10s · Read-only', refreshNow: 'Refresh now',
        chipLabelPrefix: 'Stages: {summary}', chipDone: 'Done', chipApproval: 'Approve', chipDoneRatio: '{done}/{total} done',
        chipNote: 'Stage details are available in the ‘Stages’ tab under the … menu.',
        detached: 'HEAD is detached at a specific commit with no branch.', onBase: 'Currently on base branch ({branch}).',
        curBranch: 'Current working branch: {branch}', badBranchName: 'Branch name does not match "tool/kind/purpose".',
        uncommitted: '{n} uncommitted changes', aheadCommits: '{n} commits ahead of base', committedNoPending: '{n} commits · no uncommitted changes', noChangedFiles: 'No changed files yet.',
        verifyPassedRun: '{time} {command} passed', editedAfterVerify: 'Files were modified afterward. Re-run verification.', noEditAfterVerify: 'No files edited since',
        verifyTodo: 'Completed task: {item}', verifyAfterCommit: 'Tests/build passed after the last commit.', noVerifyRecord: 'No verification record yet.',
        notPushedYet: 'Not pushed to GitHub yet.', unpushedCommits: '{n} commits not pushed to GitHub', allPushed: 'All pushed to GitHub.',
        prDraftSuffix: ' (Draft)', prClosedSuffix: ' · Closed', prLine: 'Pull Request #{number}{draft}{closed}',
        prAuthErr: 'GitHub login expired; could not check PR.', prNoGh: 'gh CLI unavailable; could not check PR.', prErr: 'Could not check PR.', prNoneYet: 'No PR yet.',
        mergedByPr: 'Pull Request #{number} · merged into {base}.', mergedLocal: 'Commits from this branch are merged into {base}.', notMergedYet: 'Not merged into {base} yet.',
        inTag: 'Included in version tag {tag}.', noTagYet: 'No version tag yet.', deployNoLog: 'Deployment history cannot be checked here.',
        deployWrangler: 'Deploy method: Wrangler (Cloudflare Worker)', deployScript: 'Deploy method: npm run deploy',
        reviewApproved: 'Approved', reviewChanges: 'Changes requested', reviewRequired: 'Review pending',
        checksPassing: '{n} checks passed', checksFailing: '{n} failed', checksPending: '{n} pending', failedChecksList: 'Failed checks: {list}',
        waitBranch: 'Agent is working. Wait for completion and confirm a new branch was created.',
        waitCommit: 'Agent is editing. Wait until finished, then request a commit.',
        waitVerify: 'Agent is working. Wait until finished, then ask to run tests and build.',
        blockedAuth: 'Re-authenticate GitHub first: run gh auth login in the terminal.',
        blockedChecks: 'Fix failing checks before merging. Ask to investigate and fix them.',
        nextBranch: 'Ask to create a new working branch.', nextCommitChanged: 'Commit changes grouped by purpose.', nextCommitClean: 'Request the changes you want, then commit once ready.',
        nextVerifyStale: 'Files changed after verification. Ask to re-run tests and build.', nextVerifyClean: 'Ask to run tests or inspect the UI.',
        nextSharePrOnly: 'Approve to create a pull request (PR).', nextSharePushPr: 'Approve to push to GitHub and create a PR.',
        nextMerge: 'Once reviewed, approve to merge into the base branch.',
        nextDeployWrangler: 'Deployment requires separate approval from merge. Approve to deploy Worker via Wrangler.',
        nextDeployScript: 'Deployment requires separate approval from merge. Approve to deploy via npm run deploy.',
        nextDeployTag: 'Deployment requires separate approval from merge. Approve to tag a release.',
        sumLoading: 'Reading stages…', sumNoRepo: 'Not a Git repository.', sumAllDone: 'All stages done · {done}/{total}',
        sumStage: '{title} · {done}/{total}{approval}', sumApprovalSuffix: ' · Approval needed',
        kinds: { new: 'Added', modified: 'Modified', deleted: 'Deleted', renamed: 'Renamed', conflict: 'Conflict' }, kindFallback: 'Changed',
        outShareTitle: 'Going up to GitHub', outMergeTitle: 'Merging into {base}', outCommits: '{n} commits',
        outFilesChanged: '{n} files', outAdded: '+{n}', outRemoved: '-{n}', outMoreCommits: '+{n} more commits',
        outFilesSummary: '{changed} files · +{added} · -{removed}', outUncommittedLeft: '{n} uncommitted changes will not be included.',
        whySession: 'This is the repository where this session ran commands.', whyRecent: 'Could not infer repository from session commands; showing the most recently active Git repo.',
        askRepoPrefix: 'In repository {repo}: {ask}',
        askBlockedChecks: 'Find why the PR checks failed and fix them, then re-run tests and build.',
        askBranch: 'Create a new working branch for this task.',
        askCommit: 'Commit the changes grouped by purpose, and summarize what will be recorded first.',
        askVerify: 'Run tests and build; if anything fails, report the cause and fix.',
        askShare: 'Run tests and build, then push and open a draft PR describing what changed, what was checked, and what was not.',
        askMergeOpen: 'Confirm all PR checks pass, then squash-merge into the base branch.',
        askMergeDraft: 'Open a draft PR describing what changed, what was checked, and what was not.',
        askDeployWrangler: 'Before deploying, state what is included/excluded and whether Worker code changed.',
        askDeployScript: 'Before deploying, state what is included/excluded and what npm run deploy will do.',
        askDeployTag: 'Before deploying, state what is included and excluded in this release.',
        readAt: 'Read at {time}', notReadYet: 'Not read yet',
      },
      zh: {
        tabTitle: '工作阶段', noBranch: '无分支', repoLabel: '仓库', repoPickerDesc: '{folder} 中的仓库之一',
        repoAuto: '自动跟随', badgeRunning: '智能体运行中', badgeApproval: '需要批准', badgeChecksFailed: '检查失败', badgeAuthNeeded: '需要登录',
        askInserted: '已填入输入框，请阅读后自行发送。', askFailed: '当前无法填入输入框，请在回复结束后重试。',
        askLabel: '可这样发起请求', askBtn: '填入输入框', nowAria: '当前', nowDone: '已完成全部阶段。',
        rowDoing: '正在处理', rowState: '状态', rowOutgoing: '即将提交内容', rowNext: '下一步', detailAria: '第 {n} 阶段 {step} 详情',
        stepsAria: '工作阶段', glossaryTitle: '术语说明 · 通俗表达与 Git 术语',
        readError: '未能读取工作阶段 ({error})。', retry: '重试',
        footLastFail: ' · 上次读取失败 ({error})', footMeta: '{readAt}{failed} · 每 10 秒刷新 · 只读', refreshNow: '立即刷新',
        chipLabelPrefix: '工作阶段 {summary}', chipDone: '完成', chipApproval: '批准', chipDoneRatio: '{done}/{total} 完成',
        chipNote: '可在 … 菜单的“工作阶段”标签页查看各阶段说明。',
        detached: '处于游离提交状态，未关联工作分支。', onBase: '当前位于主分支 ({branch})。',
        curBranch: '当前工作分支：{branch}', badBranchName: '分支名不符合“工具/类型/目的”格式。',
        uncommitted: '{n} 项未提交修改', aheadCommits: '领先主分支 {n} 个提交', committedNoPending: '{n} 个提交 · 无未提交修改', noChangedFiles: '暂无修改的文件。',
        verifyPassedRun: '{time} {command} 通过', editedAfterVerify: '之后又修改了文件，需要重新运行检查。', noEditAfterVerify: '之后未修改文件',
        verifyTodo: '已完成的待办：{item}', verifyAfterCommit: '上次提交后的测试和构建已通过。', noVerifyRecord: '暂无验证记录。',
        notPushedYet: '尚未推送到 GitHub。', unpushedCommits: '有 {n} 个提交尚未推送到 GitHub', allPushed: '已全部推送到 GitHub。',
        prDraftSuffix: '（草稿）', prClosedSuffix: ' · 已关闭', prLine: '拉取请求 (PR) #{number}{draft}{closed}',
        prAuthErr: 'GitHub 登录已过期，无法确认 PR。', prNoGh: '未安装 gh 命令，无法确认 PR。', prErr: '无法确认 PR。', prNoneYet: '尚无 PR。',
        mergedByPr: 'PR #{number} · 已合并到 {base}。', mergedLocal: '当前分支的提交已合并到 {base}。', notMergedYet: '尚未合并到 {base}。',
        inTag: '已包含在版本标签 {tag} 中。', noTagYet: '尚无版本标签。', deployNoLog: '此处无法确认部署记录。',
        deployWrangler: '部署方式：Wrangler (Cloudflare Worker)', deployScript: '部署方式：npm run deploy',
        reviewApproved: '已批准', reviewChanges: '要求修改', reviewRequired: '等待评审',
        checksPassing: '{n} 项检查通过', checksFailing: '{n} 项失败', checksPending: '{n} 项进行中', failedChecksList: '失败的检查：{list}',
        waitBranch: '智能体正在工作，请等待完成并确认新工作分支已创建。',
        waitCommit: '智能体正在修改，请等待完成后请求提交。',
        waitVerify: '智能体正在工作，请等待完成后请求运行测试与构建。',
        blockedAuth: '请先重新登录 GitHub：在终端运行 gh auth login。',
        blockedChecks: '修复失败的检查后才能合并，请请求排查并修复问题。',
        nextBranch: '请请求创建一个新的工作分支。', nextCommitChanged: '按用途分类提交修改内容。', nextCommitClean: '提出要完成的任务，修改完后进行提交。',
        nextVerifyStale: '验证后又修改了文件，请请求重新运行测试与构建。', nextVerifyClean: '请请求运行测试或检查界面。',
        nextSharePrOnly: '批准后将创建 PR。', nextSharePushPr: '批准后将推送到 GitHub 并创建 PR。',
        nextMerge: '评审完成后可批准合并到主分支。',
        nextDeployWrangler: '部署与合并分开审批；批准后将用 Wrangler 部署 Worker。',
        nextDeployScript: '部署与合并分开审批；批准后将通过 npm run deploy 部署。',
        nextDeployTag: '部署与合并分开审批；批准后将打上版本标签。',
        sumLoading: '正在读取工作阶段。', sumNoRepo: '不是 Git 仓库。', sumAllDone: '全部完成 · {done}/{total}',
        sumStage: '{title}阶段 · {done}/{total}{approval}', sumApprovalSuffix: ' · 需要批准',
        kinds: { new: '新增', modified: '修改', deleted: '删除', renamed: '重命名', conflict: '冲突' }, kindFallback: '变更',
        outShareTitle: '本次将推送到 GitHub 的内容', outMergeTitle: '将合并到 {base} 的内容', outCommits: '{n} 个提交',
        outFilesChanged: '{n} 个文件', outAdded: '新增 {n} 行', outRemoved: '删除 {n} 行', outMoreCommits: '另有 {n} 个提交',
        outFilesSummary: '{changed} 个文件 · 新增 {added} 行 · 删除 {removed} 行', outUncommittedLeft: '有 {n} 项未提交修改不会包含在内。',
        whySession: '这是当前会话执行命令的仓库。', whyRecent: '未能从当前会话命令识别仓库，改为显示最近有 Git 活动的仓库。',
        askRepoPrefix: '在 {repo} 仓库中：{ask}',
        askBlockedChecks: '请找出失败的 PR 检查原因并修复，然后重新运行测试与构建。',
        askBranch: '请为这次任务创建一个新的工作分支。',
        askCommit: '请按改动目的分开提交，并在提交前说明要记录的内容。',
        askVerify: '请运行测试与构建；如有失败请说明原因与修复方案。',
        askShare: '请运行测试与构建，通过后推送并创建草稿 PR，说明变更、已检查项和未检查项。',
        askMergeOpen: '请确认所有 PR 检查均已通过，通过后压缩合并 (squash merge) 到主分支。',
        askMergeDraft: '请创建草稿 PR，说明变更内容、已检查项和未检查项。',
        askDeployWrangler: '部署前请说明本次部署包含与不包含的内容，以及 Worker 代码是否有改动。',
        askDeployScript: '部署前请说明本次部署包含与不包含的内容，以及 npm run deploy 将执行的操作。',
        askDeployTag: '部署前请说明本次发布包含与不包含的内容。',
        readAt: '{time} 读取', notReadYet: '尚未读取',
      },
      ja: {
        tabTitle: '作業段階', noBranch: 'ブランチなし', repoLabel: 'リポジトリ', repoPickerDesc: '{folder} 内のリポジトリのひとつ',
        repoAuto: '自動で追従', badgeRunning: 'エージェント作業中', badgeApproval: '承認が必要', badgeChecksFailed: 'チェック失敗', badgeAuthNeeded: 'ログインが必要',
        askInserted: '入力欄に入れました。確認して送信してください。', askFailed: '今は入力欄に入れられませんでした。応答完了後にお試しください。',
        askLabel: 'このように依頼できます', askBtn: '入力欄に入れる', nowAria: '現在', nowDone: 'すべての段階が完了しました。',
        rowDoing: '作業内容', rowState: '状態', rowOutgoing: '送信される内容', rowNext: '次へ', detailAria: '段階 {n} {step} の詳細',
        stepsAria: '作業段階', glossaryTitle: '用語ガイド · やさしい言葉と Git 用語',
        readError: '作業段階を読み込めませんでした ({error})。', retry: '再読込',
        footLastFail: ' · 最終読込失敗 ({error})', footMeta: '{readAt}{failed} · 10秒ごとに更新 · 閲覧専用', refreshNow: '今すぐ更新',
        chipLabelPrefix: '作業段階 {summary}', chipDone: '完了', chipApproval: '承認', chipDoneRatio: '{done}/{total} 完了',
        chipNote: '各段階の説明は … メニューの「作業段階」タブで確認できます。',
        detached: 'ブランチに属さない特定コミット状態（detached HEAD）です。', onBase: '現在ベースブランチ ({branch}) にいます。',
        curBranch: '現在の作業ブランチ: {branch}', badBranchName: '「ツール/種類/目的」形式と異なります。',
        uncommitted: '未コミット変更 {n}件', aheadCommits: 'ベースより先のコミット {n}件', committedNoPending: 'コミット {n}件 · 未コミット変更なし', noChangedFiles: '変更されたファイルはまだありません。',
        verifyPassedRun: '{time} {command} 通過', editedAfterVerify: 'その後にファイルが変更されました。再実行が必要です。', noEditAfterVerify: 'その後のファイル変更なし',
        verifyTodo: '完了したタスク: {item}', verifyAfterCommit: '最終コミット後にテスト・ビルドが通過しました。', noVerifyRecord: 'まだ検証記録がありません。',
        notPushedYet: 'まだ GitHub にプッシュしていません。', unpushedCommits: 'GitHub 未プッシュのコミット {n}件', allPushed: 'すべて GitHub にプッシュ済みです。',
        prDraftSuffix: '（ドラフト）', prClosedSuffix: ' · クローズ', prLine: 'プルリクエスト #{number}{draft}{closed}',
        prAuthErr: 'GitHub ログイン期限切れのため PR を確認できませんでした。', prNoGh: 'gh コマンドがないため PR を確認できませんでした。', prErr: 'PR を確認できませんでした。', prNoneYet: 'まだ PR はありません。',
        mergedByPr: 'PR #{number} · {base} にマージされました。', mergedLocal: 'このブランチのコミットは {base} にマージ済みです。', notMergedYet: 'まだ {base} にマージされていません。',
        inTag: 'バージョンタグ {tag} に含まれています。', noTagYet: 'まだバージョンタグがありません。', deployNoLog: 'デプロイ履歴はここでは確認できません。',
        deployWrangler: 'デプロイ方式: Wrangler (Cloudflare Worker)', deployScript: 'デプロイ方式: npm run deploy',
        reviewApproved: '承認済み', reviewChanges: '修正依頼あり', reviewRequired: 'レビュー待ち',
        checksPassing: 'チェック {n}件通過', checksFailing: '{n}件失敗', checksPending: '{n}件進行中', failedChecksList: '失敗したチェック: {list}',
        waitBranch: 'エージェント作業中です。完了後に新しいブランチが作られたか確認してください。',
        waitCommit: 'エージェント編集中です。完了後にコミットを依頼してください。',
        waitVerify: 'エージェント作業中です。完了後にテストとビルドを依頼してください。',
        blockedAuth: '先に GitHub へ再ログインしてください（ターミナルで gh auth login）。',
        blockedChecks: 'マージ前に失敗したチェックを直す必要があります。原因と修正を依頼してください。',
        nextBranch: '新しい作業ブランチの作成を依頼してください。', nextCommitChanged: '変更内容を目的別に分けてコミットしてください。', nextCommitClean: '希望する作業を依頼し、完了後にコミットしてください。',
        nextVerifyStale: '検証後にファイルを変更しました。テスト・ビルドの再実行を依頼してください。', nextVerifyClean: 'テスト実行や画面確認を依頼してください。',
        nextSharePrOnly: '承認すると PR を作成します。', nextSharePushPr: '承認すると GitHub にプッシュして PR を作成します。',
        nextMerge: 'レビューが完了したら承認して本体にマージします。',
        nextDeployWrangler: 'デプロイはマージとは別に承認します。承認すると Wrangler で Worker をデプロイします。',
        nextDeployScript: 'デプロイはマージとは別に承認します。承認すると npm run deploy でデプロイします。',
        nextDeployTag: 'デプロイはマージとは別に承認します。承認するとバージョンタグを付けます。',
        sumLoading: '作業段階を読み込んでいます。', sumNoRepo: 'Git リポジトリではありません。', sumAllDone: '全段階完了 · {done}/{total}',
        sumStage: '{title}段階 · {done}/{total}{approval}', sumApprovalSuffix: ' · 要承認',
        kinds: { new: '新規', modified: '変更', deleted: '削除', renamed: '名前変更', conflict: '競合' }, kindFallback: '変更',
        outShareTitle: '今回 GitHub に上がるもの', outMergeTitle: '{base} にマージされるもの', outCommits: 'コミット {n}件',
        outFilesChanged: 'ファイル {n}件', outAdded: '+{n}行', outRemoved: '-{n}行', outMoreCommits: 'ほか {n}件のコミット',
        outFilesSummary: 'ファイル {changed}件 · +{added}行 · -{removed}行', outUncommittedLeft: '未コミットの変更 {n}件は含まれません。',
        whySession: 'このセッションがコマンドを実行したリポジトリです。', whyRecent: 'セッションのコマンドからリポジトリを特定できず、直近で Git 活動があったものを表示しています。',
        askRepoPrefix: '{repo} リポジトリで：{ask}',
        askBlockedChecks: '失敗している PR チェックの原因を調べて直し、テストとビルドを再実行してください。',
        askBranch: '今回の作業用に新しいブランチを作成してください。',
        askCommit: '変更を目的別に分けてコミットしてください。コミット前に記録内容をお知らせください。',
        askVerify: 'テストとビルドを実行し、失敗したら原因と修正方法を教えてください。',
        askShare: 'テストとビルドを実行し、通ったらプッシュしてドラフト PR を作成してください。変更点・確認済み・未確認点を本文に記載してください。',
        askMergeOpen: 'すべての PR チェック通過を確認し、問題なければスカッシュマージしてください。',
        askMergeDraft: 'ドラフト PR を作成してください。変更点・確認済み・未確認点を本文に記載してください。',
        askDeployWrangler: 'デプロイ前に含まれるもの・含まれないものと Worker コード変更の有無をお知らせください。',
        askDeployScript: 'デプロイ前に含まれるもの・含まれないものと npm run deploy の内容をお知らせください。',
        askDeployTag: 'デプロイ前に今回のリリースに含まれるもの・含まれないものをお知らせください。',
        readAt: '{time} 読込', notReadYet: '未読込',
      },
    }
    
    const EN_UI = UI_MESSAGES.en
    UI_MESSAGES.es = { ...EN_UI, tabTitle: 'Etapas', noBranch: 'Sin rama', repoLabel: 'Repositorio', repoAuto: 'Automático', badgeRunning: 'Trabajando', badgeApproval: 'Requiere aprobación', badgeChecksFailed: 'Pruebas fallidas', badgeAuthNeeded: 'Requiere login', askLabel: 'Solicitud sugerida', askBtn: 'Insertar', nowAria: 'Actual', nowDone: 'Todas las etapas completadas.', rowDoing: 'Actividad', rowState: 'Estado', rowOutgoing: 'Saliente', rowNext: 'Siguiente', stepsAria: 'Etapas', glossaryTitle: 'Glosario · Términos claros y Git', retry: 'Reintentar', refreshNow: 'Actualizar', chipDone: 'Fin', chipApproval: 'Aprobar' }
    UI_MESSAGES.fr = { ...EN_UI, tabTitle: 'Étapes', noBranch: 'Sans branche', repoLabel: 'Dépôt', repoAuto: 'Automatique', badgeRunning: 'En cours', badgeApproval: 'Approbation requise', badgeChecksFailed: 'Échec checks', badgeAuthNeeded: 'Connexion requise', askLabel: 'Suggestion', askBtn: 'Insérer', nowAria: 'Actuel', nowDone: 'Toutes les étapes sont terminées.', rowDoing: 'Activité', rowState: 'État', rowOutgoing: 'Sortant', rowNext: 'Suite', stepsAria: 'Étapes', glossaryTitle: 'Glossaire · Termes clairs et Git', retry: 'Réessayer', refreshNow: 'Actualiser', chipDone: 'Fin', chipApproval: 'Valider' }
    UI_MESSAGES.de = { ...EN_UI, tabTitle: 'Phasen', noBranch: 'Kein Branch', repoLabel: 'Repository', repoAuto: 'Automatisch', badgeRunning: 'Agent arbeitet', badgeApproval: 'Freigabe nötig', badgeChecksFailed: 'Checks fehlgeschlagen', badgeAuthNeeded: 'Login nötig', askLabel: 'Vorschlag', askBtn: 'Einfügen', nowAria: 'Aktuell', nowDone: 'Alle Phasen abgeschlossen.', rowDoing: 'Aktivität', rowState: 'Status', rowOutgoing: 'Ausgehend', rowNext: 'Weiter', stepsAria: 'Arbeitsphasen', glossaryTitle: 'Glossar · Klartext & Git', retry: 'Erneut laden', refreshNow: 'Aktualisieren', chipDone: 'Fertig', chipApproval: 'Freigabe' }
    UI_MESSAGES.ru = { ...EN_UI, tabTitle: 'Этапы', noBranch: 'Нет ветки', repoLabel: 'Репозиторий', repoAuto: 'Автоматически', badgeRunning: 'В работе', badgeApproval: 'Нужно одобрение', badgeChecksFailed: 'Сбой проверок', badgeAuthNeeded: 'Нужен вход', askLabel: 'Подсказка запроса', askBtn: 'Вставить', nowAria: 'Текущий', nowDone: 'Все этапы завершены.', rowDoing: 'Действие', rowState: 'Статус', rowOutgoing: 'К отправке', rowNext: 'Далее', stepsAria: 'Этапы работы', glossaryTitle: 'Словарь · Простые слова и Git', retry: 'Повторить', refreshNow: 'Обновить', chipDone: 'Готово', chipApproval: 'Одобрить' }
    UI_MESSAGES.pt = { ...EN_UI, tabTitle: 'Etapas', noBranch: 'Sem branch', repoLabel: 'Repositório', repoAuto: 'Automático', badgeRunning: 'Em execução', badgeApproval: 'Requer aprovação', badgeChecksFailed: 'Falha nos checks', badgeAuthNeeded: 'Login necessário', askLabel: 'Sugestão', askBtn: 'Inserir', nowAria: 'Atual', nowDone: 'Todas as etapas concluídas.', rowDoing: 'Atividade', rowState: 'Status', rowOutgoing: 'A enviar', rowNext: 'Próximo', stepsAria: 'Etapas', glossaryTitle: 'Glossário · Termos simples e Git', retry: 'Tentar novamente', refreshNow: 'Atualizar', chipDone: 'Fim', chipApproval: 'Aprovar' }
    
    function dgsMsg(locale, key, params) {
      const dict = UI_MESSAGES[normalizeDgsLocale(locale)] ?? EN_UI
      let text = dict[key] ?? EN_UI[key] ?? key
      if (params && typeof text === 'string') {
        for (const [k, v] of Object.entries(params)) text = text.replaceAll(`{${k}}`, String(v ?? ''))
      }
      return text
    }
    
    function factsOf(stage, locale = 'ko') {
      const i = stage.info
      const t = (key, params) => dgsMsg(locale, key, params)
      switch (stage.key) {
        case 'branch':
          if (i.detached) return [t('detached')]
          if (i.isBase) return [t('onBase', { branch: i.branch })]
          return [t('curBranch', { branch: i.branch }), ...(i.nameOk ? [] : [t('badBranchName')])]
        case 'commit':
          if (i.changes > 0) return [t('uncommitted', { n: i.changes }), ...(i.ahead > 0 ? [t('aheadCommits', { n: i.ahead })] : [])]
          return i.ahead > 0 ? [t('committedNoPending', { n: i.ahead })] : [t('noChangedFiles')]
        case 'verify':
          if (i.run) return [t('verifyPassedRun', { time: clockOf(i.run.at), command: i.run.command }), i.run.editedAfter ? t('editedAfterVerify') : t('noEditAfterVerify')]
          if (i.by === 'todo') return [t('verifyTodo', { item: i.item })]
          if (i.by === 'run') return [t('verifyAfterCommit')]
          return [t('noVerifyRecord')]
        case 'share': {
          const lines = []
          if (!i.upstream) lines.push(t('notPushedYet'))
          else lines.push(i.unpushed > 0 ? t('unpushedCommits', { n: i.unpushed }) : t('allPushed'))
          if (i.pr) lines.push(t('prLine', { number: i.pr.number, draft: i.pr.draft ? t('prDraftSuffix') : '', closed: i.pr.state === 'CLOSED' ? t('prClosedSuffix') : '' }))
          else if (i.prError === 'auth') lines.push(t('prAuthErr'))
          else if (i.prError === 'no-gh') lines.push(t('prNoGh'))
          else if (i.prError) lines.push(t('prErr'))
          else if (i.upstream) lines.push(t('prNoneYet'))
          return [...lines, ...prChecksOf(i.pr, locale)]
        }
        case 'merge':
          if (i.by === 'pr') return [t('mergedByPr', { number: i.pr.number, base: i.base })]
          if (i.by === 'local') return [t('mergedLocal', { base: i.base })]
          return [t('notMergedYet', { base: i.base }), ...prChecksOf(i.pr, locale)]
        case 'deploy': {
          const tag = i.tag ? t('inTag', { tag: i.tag }) : t('noTagYet')
          const how = i.kind === 'wrangler' ? t('deployWrangler') : t('deployScript')
          // 끝남은 태그로만 본다. wrangler·스크립트 배포는 기록이 Git에 남지 않는다.
          return i.kind === 'tag' ? [tag] : [how, tag, t('deployNoLog')]
        }
        default:
          return []
      }
    }
    
    const REVIEW_KEYS = { approved: 'reviewApproved', changes: 'reviewChanges', required: 'reviewRequired' }
    
    function prChecksOf(pr, locale = 'ko') {
      if (!pr || pr.state !== 'OPEN') return []
      const c = pr.checks
      const parts = c ? [
        ...(c.passing ? [dgsMsg(locale, 'checksPassing', { n: c.passing })] : []),
        ...(c.failing ? [dgsMsg(locale, 'checksFailing', { n: c.failing })] : []),
        ...(c.pending ? [dgsMsg(locale, 'checksPending', { n: c.pending })] : []),
      ] : []
      if (pr.review && REVIEW_KEYS[pr.review]) parts.push(dgsMsg(locale, REVIEW_KEYS[pr.review]))
      const lines = parts.length ? [parts.join(' · ')] : []
      if (c?.failed?.length) lines.push(dgsMsg(locale, 'failedChecksList', { list: c.failed.join(', ') }))
      return lines
    }
    
    const WHILE_RUNNING_KEYS = {
      branch: 'waitBranch',
      commit: 'waitCommit',
      verify: 'waitVerify',
    }
    
    function nextOf(stage, { running = false, locale = 'ko' } = {}) {
      if (stage.status !== 'current') return null
      const i = stage.info
      if (stage.blocked === 'gh-auth') return dgsMsg(locale, 'blockedAuth')
      if (stage.blocked === 'checks') return dgsMsg(locale, 'blockedChecks')
      if (running && WHILE_RUNNING_KEYS[stage.key]) return dgsMsg(locale, WHILE_RUNNING_KEYS[stage.key])
      switch (stage.key) {
        case 'branch': return dgsMsg(locale, 'nextBranch')
        case 'commit': return dgsMsg(locale, i.changes > 0 ? 'nextCommitChanged' : 'nextCommitClean')
        case 'verify': return dgsMsg(locale, i.run?.editedAfter ? 'nextVerifyStale' : 'nextVerifyClean')
        case 'share': return dgsMsg(locale, i.upstream && i.unpushed === 0 ? 'nextSharePrOnly' : 'nextSharePushPr')
        case 'merge': return dgsMsg(locale, 'nextMerge')
        case 'deploy': return dgsMsg(locale, i.kind === 'wrangler' ? 'nextDeployWrangler' : i.kind === 'script' ? 'nextDeployScript' : 'nextDeployTag')
        default: return null
      }
    }
    
    function summaryOf(snapshot, locale = 'ko') {
      if (snapshot.kind === 'loading') return dgsMsg(locale, 'sumLoading')
      if (snapshot.kind === 'no-repo') return dgsMsg(locale, 'sumNoRepo')
      if (snapshot.current === null) return dgsMsg(locale, 'sumAllDone', { done: snapshot.done, total: snapshot.total })
      const stage = snapshot.stages[snapshot.current]
      const titles = stageTextFor(locale)
      return dgsMsg(locale, 'sumStage', {
        title: titles[stage.key].title,
        done: snapshot.done,
        total: snapshot.total,
        approval: stage.approval ? dgsMsg(locale, 'sumApprovalSuffix') : '',
      })
    }
    
    const KIND_TEXT = { new: '새 파일', modified: '고침', deleted: '지움', renamed: '이름 바꿈', conflict: '충돌' }
    
    /**
     * 공유·합치기를 승인하기 전에 볼 "이번에 올라가는 것"과 "올라가지 않는 것". 끝난 단계나 올라갈 저장이 없으면 null.
     * @returns {{ title: string, summary: string, commits: string[], more: string|null, files: string|null, left: string|null, pending: string[] } | null}
     */
    function outgoingOf(stage, locale = 'ko') {
      if ((stage.key !== 'share' && stage.key !== 'merge') || stage.status === 'done') return null
      const out = stage.info.outgoing
      if (!out || out.total === 0) return null
      const hidden = out.total - out.commits.length
      const dict = UI_MESSAGES[normalizeDgsLocale(locale)] ?? EN_UI
      const kinds = dict.kinds ?? KIND_TEXT
      const fallbackKind = dict.kindFallback ?? 'Changed'
      return {
        title: stage.key === 'share' ? dgsMsg(locale, 'outShareTitle') : dgsMsg(locale, 'outMergeTitle', { base: stage.info.base }),
        summary: [
          dgsMsg(locale, 'outCommits', { n: out.total }),
          ...(out.files ? [
            dgsMsg(locale, 'outFilesChanged', { n: out.files.changed }),
            dgsMsg(locale, 'outAdded', { n: out.files.added }),
            dgsMsg(locale, 'outRemoved', { n: out.files.removed }),
          ] : []),
        ].join(' · '),
        commits: out.commits.map(c => c.subject),
        more: hidden > 0 ? dgsMsg(locale, 'outMoreCommits', { n: hidden }) : null,
        files: out.files ? dgsMsg(locale, 'outFilesSummary', { changed: out.files.changed, added: out.files.added, removed: out.files.removed }) : null,
        left: out.changes > 0 ? dgsMsg(locale, 'outUncommittedLeft', { n: out.changes }) : null,
        pending: out.pending.map(p => `${kinds[p.kind] ?? fallbackKind} · ${p.path}`),
      }
    }
    
    /** 묶음 폴더에서 왜 이 저장소를 보여 주는지 한 줄. 사람이 고른 경우는 설명하지 않는다. */
    function whyOf(within, locale = 'ko') {
      if (!within || within.reason === 'picked') return null
      if (within.reason === 'session') return dgsMsg(locale, 'whySession')
      return dgsMsg(locale, 'whyRecent')
    }
    
    /**
     * 지금 단계에서 에이전트에게 보낼 만한 요청 한 문장. 버튼이 입력창에 넣기만 하고, 보내기는 사람이 누른다.
     * 끝난 단계, 로그인부터 해야 하는 경우, 아직 저장할 것이 없는 경우는 null.
     * @param {string|null} [repo] 묶음 폴더 안 저장소 이름. 주면 어느 저장소의 일인지 문장 앞에 밝힌다.
     */
    function askOf(stage, repo = null, locale = 'ko') {
      const ask = askTextOf(stage, locale)
      return ask !== null && repo ? dgsMsg(locale, 'askRepoPrefix', { repo, ask }) : ask
    }
    
    function askTextOf(stage, locale = 'ko') {
      if (stage.status !== 'current') return null
      if (stage.blocked === 'checks') return dgsMsg(locale, 'askBlockedChecks')
      if (stage.blocked) return null
      const i = stage.info
      switch (stage.key) {
        case 'branch': return dgsMsg(locale, 'askBranch')
        case 'commit': return i.changes > 0 ? dgsMsg(locale, 'askCommit') : null
        case 'verify': return dgsMsg(locale, 'askVerify')
        case 'share': return dgsMsg(locale, 'askShare')
        // 올렸지만 검토 요청이 없거나 닫혔으면 먼저 연다.
        case 'merge': return dgsMsg(locale, i.pr && i.pr.state === 'OPEN' ? 'askMergeOpen' : 'askMergeDraft')
        case 'deploy': return dgsMsg(locale, i.kind === 'wrangler' ? 'askDeployWrangler' : i.kind === 'script' ? 'askDeployScript' : 'askDeployTag')
        default: return null
      }
    }
    
    /** 시각(ms) → 이 기기 시간대의 "시:분". */
    function clockOf(at) {
      const time = new Date(at)
      const pad = n => String(n).padStart(2, '0')
      return `${pad(time.getHours())}:${pad(time.getMinutes())}`
    }
    
    /** 바닥 줄의 읽은 시각. 아직 못 읽었으면 그렇게 말한다. */
    function readAtOf(at, locale = 'ko') {
      return at ? dgsMsg(locale, 'readAt', { time: clockOf(at) }) : dgsMsg(locale, 'notReadYet')
    }
    
    const POLL_MS = 10_000
    
    const EMPTY_SOURCE = { facts: null, error: null, at: 0 }
    
    /**
     * @param {{ load: () => Promise<object>, now?: () => number, every?: (fn: () => void, ms: number) => () => void, visible?: () => boolean }} options
     */
    function createStageSource({ load, now = Date.now, every, visible = () => true }) {
      let snapshot = EMPTY_SOURCE
      let stopTimer = null
      let inflight = null
      const listeners = new Set()
      const notify = () => { for (const listener of listeners) listener() }
    
      function refresh() {
        if (inflight) return inflight
        inflight = load()
          .then(facts => { snapshot = { facts: facts ?? null, error: null, at: now() } })
          .catch(error => { snapshot = { ...snapshot, error: String(error?.code ?? 'network'), at: now() } })
          .finally(() => { inflight = null; notify() })
        return inflight
      }
    
      return {
        getSnapshot: () => snapshot,
        refresh,
        // 읽는 조건(고른 저장소)이 바뀌었을 때: 이미 떠난 요청이 끝난 뒤 새로 한 번 더 읽는다.
        reload: () => (inflight ? inflight.then(refresh) : refresh()),
        subscribe(listener) {
          listeners.add(listener)
          if (listeners.size === 1) {
            void refresh()
            stopTimer = every?.(() => { if (visible()) void refresh() }, POLL_MS) ?? null
          }
          return () => {
            listeners.delete(listener)
            if (listeners.size === 0) { stopTimer?.(); stopTimer = null }
          }
        },
      }
    }
    
    function routeOf(sessionId, pick = null) {
      const repo = pick ? `&repo=${encodeURIComponent(pick)}` : ''
      return `api/dsh-git-stage?sessionId=${encodeURIComponent(sessionId)}${repo}`
    }
    
    const ACTIVITY_ID = 'dsh-git-stage-activity'
    const ACTIVITY_KIND = 'dsh-git-stage.activity'
    const EMPTY_ACTIVITY = Object.freeze({ rev: 0 })
    
    const EDIT_TOOLS = new Set(['edit', 'write'])
    
    function matchActivity(event) {
      if (event?.type !== 'tool/call') return null
      const data = event.data ?? {}
      if (!EDIT_TOOLS.has(data.name)) return null
      const id = data.callId
      if (typeof id !== 'string' || id === '') return null
      return { id, role: 'start' }
    }
    
    function activityNodeOf(context) {
      const data = context.state
      if (data === null || typeof data !== 'object') return null
      return { key: context.key, kind: ACTIVITY_KIND, id: context.id, target: ACTIVITY_ID, data }
    }
    
    function createActivityBuilder() {
      let rev = 0
      let snapshot = EMPTY_ACTIVITY
      const take = node => {
        if (node.kind !== ACTIVITY_KIND) return false
        const seq = Number(node.data?.seq ?? 0)
        if (!Number.isFinite(seq) || seq <= rev) return false
        rev = seq
        snapshot = { rev }
        return true
      }
      return {
        empty: EMPTY_ACTIVITY,
        replace({ nodes }) {
          rev = 0
          snapshot = EMPTY_ACTIVITY
          for (const node of nodes) take(node)
          return snapshot
        },
        apply({ upserts }) {
          for (const node of upserts) take(node)
          return snapshot
        },
      }
    }

    function createLocaleStore(fallback = 'ko') {
      let source = null
      const read = () => {
        const active = source?.getLocale?.()?.active
        const htmlLang = typeof document !== 'undefined' ? document.documentElement?.lang : ''
        return (active || htmlLang) ? normalizeDgsLocale(active || htmlLang, fallback) : fallback
      }
      let value = read()
      const listeners = new Set()
      const publish = () => {
        const next = read()
        if (next === value) return
        value = next
        listeners.forEach(fn => fn())
      }
      return {
        get: () => read(),
        attach(next) {
          source = next
          const unsub = typeof next?.subscribe === 'function' ? next.subscribe(publish) : () => {}
          publish()
          return () => { unsub(); source = null; publish() }
        },
        subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
      }
    }

    const localeStore = createLocaleStore()
    function useActiveLocale() {
      const [locale, setLocale] = useState(localeStore.get)
      useEffect(() => {
        setLocale(localeStore.get())
        return localeStore.subscribe(() => setLocale(localeStore.get()))
      }, [])
      return locale
    }
    const tOf = locale => (key, params) => dgsMsg(locale, key, params)

    // ── 세션별 Git 사실 ───────────────────────────────────────

    // 작업 폴더가 저장소 묶음(예: ~/code)일 때 사람이 고른 저장소. 세션마다 이 기기에 기억한다.
    const PICK_KEY = 'dsh-git-stage:repo:'
    function readPick(sessionId) {
      try { return window.localStorage.getItem(PICK_KEY + sessionId) || null } catch { return null }
    }
    function writePick(sessionId, name) {
      try {
        if (name) window.localStorage.setItem(PICK_KEY + sessionId, name)
        else window.localStorage.removeItem(PICK_KEY + sessionId)
      } catch { /* 저장이 막혀도 이번 화면에서는 고른 대로 읽는다 */ }
    }
    const memoryPicks = new Map()
    const pickOf = sessionId => (memoryPicks.has(sessionId) ? memoryPicks.get(sessionId) : readPick(sessionId))

    const sources = new Map()
    function sourceOf(sessionId) {
      let source = sources.get(sessionId)
      if (!source) {
        source = createStageSource({
          load: async () => {
            const response = await fetch(routeOf(sessionId, pickOf(sessionId)), { cache: 'no-store' })
            if (!response.ok) throw Object.assign(new Error('stage route'), { code: response.status })
            return (await response.json()).facts
          },
          every: (fn, ms) => { const timer = setInterval(fn, ms); return () => clearInterval(timer) },
          visible: () => document.visibilityState !== 'hidden',
        })
        sources.set(sessionId, source)
      }
      return source
    }

    // 사실 + 할 일 → 단계 스냅샷. 세션이 작동 중에서 멈춤으로 바뀌면 바로 다시 읽는다.
    function useStages({ sessionId, useProjection, useSession }) {
      const source = sourceOf(sessionId)
      const [state, setState] = useState(source.getSnapshot)
      useEffect(() => {
        setState(source.getSnapshot())
        return source.subscribe(() => setState(source.getSnapshot()))
      }, [source])
      const running = useSession(s => s?.running === true)
      const wasRunning = useRef(running)
      useEffect(() => {
        if (wasRunning.current && !running) void source.refresh()
        wasRunning.current = running
      }, [running])
      const todos = useProjection('todos')
      // 할 일이 바뀌면 단계 판단이 달라질 수 있으니 바로 다시 읽는다(10초를 기다리지 않는다).
      const todoKey = Array.isArray(todos) ? todos.map(item => `${item?.status ?? ''}\u0000${item?.content ?? ''}`).join('\u0001') : ''
      useEffect(() => { void source.refresh() }, [source, todoKey])
      const choose = name => {
        memoryPicks.set(sessionId, name || null)
        writePick(sessionId, name || null)
        void source.reload()
      }
      return { snapshot: stagesOf(state.facts, { todos }), source: state, refresh: source.refresh, running, choose }
    }

    // 저장소 줄: 작업 폴더 이름 · 브랜치, 묶음 폴더면 옆에 저장소 고르기(자동으로 따라가기 / 하나 고정). 이유는 아래 작은 글씨.
    function Context({ facts, choose, locale, t }) {
      const id = useId()
      if (!facts?.repo) return null
      const within = facts.within
      const why = whyOf(within, locale)
      return h('div', { className: 'dgs-context' },
        h('div', { className: 'dgs-context-row' },
          h('p', { className: 'dgs-where' }, `${facts.folder} · ${facts.branch ?? t('noBranch')}`),
          within && choose
            ? h('div', { className: 'dgs-repo' },
              h('label', { className: 'dgs-repo-label', htmlFor: id }, t('repoLabel')),
              h('select', {
                id, className: 'dgs-repo-select', value: within.auto ? '' : within.picked,
                'aria-description': t('repoPickerDesc', { folder: within.folder }),
                onChange: event => choose(event.target.value),
              },
              h('option', { value: '' }, t('repoAuto')),
              within.repos.map(name => h('option', { key: name, value: name }, name))))
            : null),
        why ? h('p', { className: 'dgs-why' }, why) : null)
    }

    // ── 작은 부품 ─────────────────────────────────────────────

    function svg(props, ...children) {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, focusable: false, ...props }, ...children)
    }

    // 끝남 = 채운 원 안의 체크, 지금 = 고리 안 점, 남음 = 빈 고리, 기록 없음 = 점선 고리.
    function StageIcon({ status }) {
      if (status === 'done') {
        return svg({ className: 'dgs-icon', 'data-status': status },
          h('circle', { cx: 8, cy: 8, r: 7, className: 'dgs-icon-fill' }),
          h('path', { d: 'M4.75 8.25l2.25 2.25 4.25-4.5', className: 'dgs-icon-check', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' }))
      }
      if (status === 'current') {
        return svg({ className: 'dgs-icon', 'data-status': status },
          h('circle', { cx: 8, cy: 8, r: 7, className: 'dgs-icon-fill' }))
      }
      return svg({ className: 'dgs-icon', 'data-status': status },
        h('circle', { cx: 8, cy: 8, r: 6.25, className: 'dgs-icon-ring', strokeWidth: 1.5, strokeDasharray: status === 'unknown' ? '2.5 2.4' : undefined }))
    }

    function Badges({ stage, running = false, t }) {
      return h(React.Fragment, null,
        running ? h('span', { className: 'dgs-badge', 'data-tone': 'running' }, t('badgeRunning')) : null,
        stage.approval ? h('span', { className: 'dgs-badge', 'data-tone': 'approval' }, t('badgeApproval')) : null,
        stage.blocked ? h('span', { className: 'dgs-badge', 'data-tone': 'blocked' }, stage.blocked === 'checks' ? t('badgeChecksFailed') : t('badgeAuthNeeded')) : null)
    }

    // 승인 전에 보는 목록: 올라갈 저장 기록 제목, 바뀐 파일 수, 올라가지 않는 저장 안 된 변경(펼쳐 봄).
    function Outgoing({ stage, locale }) {
      const out = outgoingOf(stage, locale)
      if (out === null) return null
      return h('div', { className: 'dgs-out' },
        h('h4', { className: 'dgs-out-title' }, out.title),
        h('ol', { className: 'dgs-out-list' }, out.commits.map((subject, i) => h('li', { key: i }, subject))),
        out.more ? h('p', { className: 'dgs-out-more' }, out.more) : null,
        out.files ? h('p', { className: 'dgs-out-more' }, out.files) : null,
        out.left
          ? h('details', { className: 'dgs-out-left' },
            h('summary', null, out.left),
            h('ul', { className: 'dgs-out-files' }, out.pending.map(line => h('li', { key: line }, line))))
          : null)
    }

    // 지금 단계에서 할 만한 요청을 입력창에 넣는다. 보내기는 부르지 않는다. 사람이 읽고 고친 뒤 직접 보낸다.
    function Ask({ stage, facts, inputActions, locale, t }) {
      const text = askOf(stage, facts?.within ? facts.folder : null, locale)
      const [note, setNote] = useState('')
      useEffect(() => { setNote('') }, [text])
      if (text === null || !inputActions) return null
      const put = () => {
        const ok = inputActions.insertText(text, inputActions.captureInsertion())
        setNote(ok ? t('askInserted') : t('askFailed'))
      }
      return h('div', { className: 'dgs-ask' },
        h('p', { className: 'dgs-ask-label' }, t('askLabel')),
        h('p', { className: 'dgs-ask-text' }, text),
        h('div', { className: 'dgs-ask-row' },
          h('button', { type: 'button', className: 'dgs-ask-btn', onClick: put }, t('askBtn')),
          h('p', { className: 'dgs-ask-note', role: 'status' }, note)))
    }

    // 줄 묶음은 dl 하나의 두 칸 격자다. 이름 칸은 가장 긴 이름만큼만 넓다.
    function Row({ label, value }) {
      return h('div', { className: 'dgs-row' },
        h('dt', { className: 'dgs-row-label' }, label),
        h('dd', { className: 'dgs-row-text' }, value))
    }

    // 지금 카드: 지금 단계에서 사람이 알아야 할 것과 할 일을 맨 위에 한 번만 모은다.
    function NowCard({ snapshot, facts, running, inputActions, id, locale, t }) {
      const titleId = useId()
      const index = snapshot.current
      if (index === null) {
        return h('section', { className: 'dgs-now', id, 'data-tone': 'done', 'aria-label': t('nowAria') },
          h('p', { className: 'dgs-now-done' }, t('nowDone')))
      }
      const stage = snapshot.stages[index]
      const stageTexts = stageTextFor(locale)
      const out = outgoingOf(stage, locale)
      const next = nextOf(stage, { running, locale })
      return h('section', { className: 'dgs-now', id, 'data-tone': stage.approval || stage.blocked ? 'approval' : 'info', 'aria-labelledby': titleId },
        h('div', { className: 'dgs-now-head' },
          h('span', { className: 'dgs-now-kicker' }, t('nowAria')),
          h('h3', { className: 'dgs-now-title', id: titleId, title: stageTexts[stage.key].tip }, `${index + 1}. ${stageTexts[stage.key].step}`),
          h('span', { className: 'dgs-now-badges' }, h(Badges, { stage, running, t }))),
        h('p', { className: 'dgs-plain' }, stageTexts[stage.key].plain),
        h('dl', { className: 'dgs-rows' },
          snapshot.doing ? h(Row, { label: t('rowDoing'), value: snapshot.doing }) : null,
          h(Row, { label: t('rowState'), value: factsOf(stage, locale).map(line => h('span', { key: line, className: 'dgs-row-line' }, line)) }),
          out ? h(Row, {
            label: t('rowOutgoing'),
            value: h('details', { className: 'dgs-now-out' }, h('summary', null, out.summary), h(Outgoing, { stage, locale })),
          }) : null,
          next ? h(Row, { label: t('rowNext'), value: next }) : null),
        h(Ask, { stage, facts, inputActions, locale, t }))
    }

    function StageDetail({ stage, index, id, locale, t }) {
      const text = stageTextFor(locale)[stage.key]
      const statusTexts = statusTextFor(locale)
      return h('div', { className: 'dgs-detail', id, role: 'region', 'aria-label': t('detailAria', { n: index + 1, step: text.step }) },
        h('div', { className: 'dgs-detail-head' },
          h('h3', { className: 'dgs-detail-title', title: text.tip }, `${index + 1}. ${text.step}`),
          h('span', { className: 'dgs-status', 'data-status': stage.status }, statusTexts[stage.status]),
          h(Badges, { stage, t })),
        h('p', { className: 'dgs-plain' }, text.plain),
        h('ul', { className: 'dgs-facts' }, factsOf(stage, locale).map(line => h('li', { key: line }, line))),
        h(Outgoing, { stage, locale }))
    }

    // 6칸 단계 줄. 화살표 키로 칸을 옮기고, 누르면 아래 설명이 그 단계로 바뀐다.
    function Stepper({ snapshot, selected, onSelect, detailId, locale, t }) {
      const stageTexts = stageTextFor(locale)
      const statusTexts = statusTextFor(locale)
      const buttons = useRef([])
      const onKey = (event, i) => {
        const last = snapshot.stages.length - 1
        const to = event.key === 'ArrowRight' ? Math.min(last, i + 1) : event.key === 'ArrowLeft' ? Math.max(0, i - 1)
          : event.key === 'Home' ? 0 : event.key === 'End' ? last : null
        if (to === null) return
        event.preventDefault()
        onSelect(to)
        buttons.current[to]?.focus()
      }
      return h('ol', { className: 'dgs-steps', 'aria-label': t('stepsAria') }, snapshot.stages.map((stage, i) =>
        h('li', { key: stage.key, className: 'dgs-step', 'data-status': stage.status },
          h('button', {
            type: 'button', ref: el => { buttons.current[i] = el }, className: 'dgs-step-btn', 'data-qa-multiline': '',
            title: stageTexts[stage.key].tip,
            'aria-current': stage.status === 'current' ? 'step' : undefined,
            'aria-pressed': selected === i, 'aria-controls': detailId,
            tabIndex: selected === i ? 0 : -1,
            onClick: () => onSelect(i), onKeyDown: event => onKey(event, i),
          },
          h('span', { className: 'dgs-step-text' },
            h(StageIcon, { status: stage.status }),
            h('span', { className: 'dgs-step-num' }, `${i + 1}`),
            h('span', { className: 'dgs-step-title' }, stageTexts[stage.key].title)),
          h('span', { className: 'dgs-step-status' }, stage.approval ? t('badgeApproval') : statusTexts[stage.status])))))
    }

    // 접을 수 있는 Git 용어 안내. 쉬운 말과 전문 용어를 함께 보여 준다.
    function Glossary({ locale, t }) {
      return h('details', { className: 'dgs-glossary' },
        h('summary', { className: 'dgs-glossary-summary' }, t('glossaryTitle')),
        h('dl', { className: 'dgs-glossary-list' }, glossaryFor(locale).map(item =>
          h('div', { key: item.term, className: 'dgs-glossary-item' },
            h('dt', { className: 'dgs-glossary-term' }, item.term),
            h('dd', { className: 'dgs-glossary-meaning' }, item.meaning)))))
    }

    function Message({ snapshot, source, onRetry, locale, t }) {
      if (source.error && source.facts === null) {
        return h('div', { className: 'dgs-card dgs-message' },
          h('p', { role: 'status' }, t('readError', { error: source.error })),
          h('button', { type: 'button', className: 'dgs-link', onClick: onRetry }, t('retry')))
      }
      return h('p', { className: 'dgs-empty' }, summaryOf(snapshot, locale))
    }

    // 바닥 줄: 언제 읽은 정보인지, 얼마마다 다시 읽는지, 보기 전용이라는 것. 바로 다시 읽을 수도 있다.
    function Foot({ source, refresh, locale, t }) {
      const failed = source.error ? t('footLastFail', { error: source.error }) : ''
      return h('div', { className: 'dgs-foot' },
        h('p', { className: 'dgs-foot-text', role: 'status' },
          t('footMeta', { readAt: readAtOf(source.at, locale), failed })),
        h('button', { type: 'button', className: 'dgs-link', onClick: () => void refresh() }, t('refreshNow')))
    }

    function StageView(props) {
      const locale = useActiveLocale()
      const t = tOf(locale)
      const { snapshot, source, refresh, running, choose } = useStages(props)
      const detailId = useId()
      const [picked, setPicked] = useState(null)
      const fallback = snapshot.current ?? Math.max(0, snapshot.stages.length - 1)
      const selected = picked ?? fallback
      const facts = source.facts
      // 도구 호출(activity)이 오면 250ms 뒤 다시 읽는다. 단계·할 일 변경은 useStages가 바로 읽는다.
      const useActivityHook = typeof props.useActivity === 'function' ? props.useActivity : () => 0
      const activityRev = useActivityHook(state => state?.rev ?? 0)
      useEffect(() => {
        if (!activityRev) return undefined
        const timer = setTimeout(() => { void refresh() }, 250)
        return () => clearTimeout(timer)
      }, [activityRev, refresh])
      return h('div', { className: 'dgs-root', 'data-plugin': VIEW_ID },
        h('section', { className: 'dgs-section', 'aria-labelledby': 'dgs-title' },
          // 탭 이름이 이미 "작업 단계"이고 요약은 지금 카드가 보여 준다. 제목과 요약은 화면 읽기 프로그램에만 남긴다.
          h('div', { className: 'dgs-head dgs-sr' },
            h('h2', { className: 'dgs-title', id: 'dgs-title' }, t('tabTitle')),
            snapshot.kind === 'ok' ? h('span', { className: 'dgs-meta', role: 'status' }, summaryOf(snapshot, locale)) : null),
          h(Context, { facts, choose, locale, t }),
          snapshot.kind !== 'ok'
            ? h(Message, { snapshot, source, onRetry: () => void refresh(), locale, t })
            : h(React.Fragment, null,
              // 지금 단계를 고르면 지금 카드가 그 설명이다. 다른 단계를 고를 때만 아래 설명이 붙는다.
              h(NowCard, { snapshot, facts, running, inputActions: props.inputActions, id: selected === snapshot.current ? detailId : undefined, locale, t }),
              h(Stepper, { snapshot, selected, onSelect: setPicked, detailId, locale, t }),
              selected === snapshot.current ? null : h(StageDetail, { stage: snapshot.stages[selected], index: selected, id: detailId, locale, t }),
              h(Glossary, { locale, t })),
          snapshot.kind === 'ok' ? h(Foot, { source, refresh, locale, t }) : null))
    }

    // ── 채팅 머리 칩과 창 ─────────────────────────────────────

    const EDGE = 8
    function placePanel(button) {
      const rect = button.getBoundingClientRect()
      const width = Math.min(340, window.innerWidth - EDGE * 2)
      const left = Math.min(Math.max(EDGE, rect.right - width), window.innerWidth - EDGE - width)
      const top = rect.bottom + 6
      return { top, left, width, maxHeight: Math.max(120, window.innerHeight - top - EDGE) }
    }

    function StageDots({ snapshot }) {
      return h('span', { className: 'dgs-dots', 'aria-hidden': true }, snapshot.stages.map(stage =>
        h('span', { key: stage.key, className: 'dgs-dot', 'data-status': stage.status })))
    }

    function StageChip(props) {
      const locale = useActiveLocale()
      const t = tOf(locale)
      const stageTexts = stageTextFor(locale)
      const statusTexts = statusTextFor(locale)
      const { snapshot, source, running } = useStages(props)
      const [open, setOpen] = useState(false)
      const [place, setPlace] = useState(null)
      const button = useRef(null)
      const panel = useRef(null)
      const panelId = useId()

      const close = (refocus) => {
        setOpen(false)
        if (refocus) button.current?.focus()
      }

      useEffect(() => {
        if (!open) return undefined
        const update = () => { if (button.current) setPlace(placePanel(button.current)) }
        update()
        const onPointer = (event) => {
          if (button.current?.contains(event.target) || panel.current?.contains(event.target)) return
          close(false)
        }
        const onKey = (event) => { if (event.key === 'Escape') close(true) }
        window.addEventListener('resize', update)
        window.addEventListener('scroll', update, true)
        document.addEventListener('pointerdown', onPointer, true)
        document.addEventListener('keydown', onKey)
        return () => {
          window.removeEventListener('resize', update)
          window.removeEventListener('scroll', update, true)
          document.removeEventListener('pointerdown', onPointer, true)
          document.removeEventListener('keydown', onKey)
        }
      }, [open])

      // 창은 자리를 잰 뒤에 그려지므로, 그려진 다음에 초점을 옮긴다.
      const placed = open && place !== null
      useEffect(() => { if (placed) panel.current?.focus() }, [placed])

      if (snapshot.kind !== 'ok') return null
      const current = snapshot.current === null ? null : snapshot.stages[snapshot.current]
      const label = t('chipLabelPrefix', { summary: summaryOf(snapshot, locale) })
      return h(React.Fragment, null,
        h('button', {
          type: 'button', ref: button, className: 'dgs-chip', 'aria-expanded': open, 'aria-controls': panelId,
          'aria-label': label, title: label, onClick: () => setOpen(value => !value),
          'data-approval': current?.approval ? '' : undefined,
        },
        h(StageDots, { snapshot }),
        h('span', { className: 'dgs-chip-text' }, current ? stageTexts[current.key].title : t('chipDone')),
        current?.approval ? h('span', { className: 'dgs-chip-badge' }, t('chipApproval')) : null),
        open && place !== null
          ? ReactDOM.createPortal(h('div', {
            ref: panel, id: panelId, className: 'dgs-panel', role: 'dialog', 'aria-modal': false,
            'aria-labelledby': `${panelId}-title`, tabIndex: -1,
            style: { top: `${place.top}px`, left: `${place.left}px`, width: `${place.width}px`, maxHeight: `${place.maxHeight}px` },
            // 창 안 버튼 사이는 Tab으로 옮기고, 처음·끝을 넘어가면 창을 닫고 칩으로 돌아간다.
            onKeyDown: (event) => {
              if (event.key !== 'Tab') return
              const items = [...panel.current.querySelectorAll('button, select, summary')]
              const at = document.activeElement
              const out = items.length === 0 || (event.shiftKey ? at === items[0] || at === panel.current : at === items[items.length - 1])
              if (out) { event.preventDefault(); close(true) }
            },
          },
          h('div', { className: 'dgs-head' },
            h('h2', { className: 'dgs-title', id: `${panelId}-title` }, t('tabTitle')),
            h('span', { className: 'dgs-meta' }, t('chipDoneRatio', { done: snapshot.done, total: snapshot.total }))),
          h(Context, { facts: source.facts, locale, t }),
          h(NowCard, { snapshot, facts: source.facts, running, inputActions: props.inputActions, locale, t }),
          h('ol', { className: 'dgs-compact' }, snapshot.stages.map((stage, i) =>
            h('li', { key: stage.key, className: 'dgs-compact-row', 'data-status': stage.status, 'aria-current': stage.status === 'current' ? 'step' : undefined, title: stageTexts[stage.key].tip },
              h(StageIcon, { status: stage.status }),
              h('span', { className: 'dgs-compact-title' }, `${i + 1}. ${stageTexts[stage.key].step}`),
              h('span', { className: 'dgs-step-status' }, statusTexts[stage.status]),
              h(Badges, { stage, t })))),
          h('p', { className: 'dgs-note' }, t('chipNote'))), document.body)
          : null)
    }

    // ── 등록 ──────────────────────────────────────────────────

    return {
      // 미리 보기 틀(test/preview.html)이 쓰는 부품. DSH는 읽지 않는다.
      internals: { StageView, StageChip, stagesOf, sources, createStageSource },
      inject: ['slots', 'uiConversation'],
      apply(ctx) {
        if (typeof ctx.inject === 'function') {
          ctx.inject(['locale'], (scope) => {
            if (!scope?.locale) return
            scope.effect(() => localeStore.attach(scope.locale), 'dsh-git-stage: locale')
          })
        } else if (ctx.locale) {
          ctx.effect(() => localeStore.attach(ctx.locale), 'dsh-git-stage: locale direct')
        }
        ctx.effect(() => {
          const tag = document.createElement('style')
          tag.dataset.plugin = VIEW_ID
          tag.dataset.version = VERSION
          tag.textContent = STYLE_TEXT
          document.head.appendChild(tag)
          return () => tag.remove()
        }, 'dsh-git-stage: styles')

        if (ctx.uiConversation) {
          ctx.effect(() => ctx.uiConversation.events.register({
            kind: ACTIVITY_KIND,
            target: ACTIVITY_TARGET,
            match: matchActivity,
            start: (_context, match) => ({
              seq: typeof match.event?.seq === 'number' ? match.event.seq : 0,
              at: typeof match.event?.time === 'number' ? match.event.time : Date.now(),
              name: typeof match.event?.data?.name === 'string' ? match.event.data.name : 'edit',
            }),
            update: context => context.state,
            buildViewNode: activityNodeOf,
          }), 'dsh-git-stage: activity events')
          ctx.effect(() => ctx.uiConversation.views.register({
            target: ACTIVITY_TARGET, create: createActivityBuilder,
          }), 'dsh-git-stage: activity view')
        }

        const activityState = sessionId => {
          const target = ctx.uiConversation.binding(sessionId).target(ACTIVITY_TARGET)
          return {
            getSnapshot: () => target.getSnapshot() ?? EMPTY_ACTIVITY,
            subscribe: listener => target.subscribe(listener),
          }
        }
        const inject = sessionId => (ctx.uiConversation ? { hooks: { activity: activityState(sessionId) } } : {})

        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view', id: VIEW_ID, order: 30, label: () => dgsMsg(localeStore.get(), 'tabTitle'), inject,
        }, StageView))
        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities', id: VIEW_ID, order: -20,
        }, StageChip))
      },
    }
  },
})
