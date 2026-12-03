// DSH 대화 보기 "계획" 탭과 채팅 머리 진행 칩의 화면 쪽 번들.
// 이 파일(lib/client.js)은 scripts/build.mjs가 src/client.template.js·src/*.js·src/style.css로 만든다. 직접 고치지 않는다.
window.__ModuleLoader__.load({
  id: '@dsh-korean/view-plan',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement
    const { useState, useEffect, useRef, useId } = React
    const memo = typeof React.memo === 'function' ? React.memo : (fn) => fn
    const useMemo = typeof React.useMemo === 'function' ? React.useMemo : (fn) => fn()
    const VERSION = "1.4.0"
    const STYLE_TEXT = ".dpv-root {\n  box-sizing: border-box;\n  width: 100%;\n  max-width: calc(var(--dsh-chat-content-width, 760px) + 32px);\n  margin: 0 auto;\n  padding: 20px 16px 32px;\n  display: flex;\n  flex-direction: column;\n  gap: 28px;\n  color: var(--dsw-alias-label-primary, #1f2329);\n  word-break: keep-all;\n  overflow-wrap: break-word;\n}\n.dpv-section { display: flex; flex-direction: column; gap: 10px; min-width: 0; }\n.dpv-head { display: flex; align-items: center; gap: 10px; min-width: 0; }\n.dpv-title { margin: 0; font-size: 15px; line-height: 24px; font-weight: 600; white-space: nowrap; }\n.dpv-meta { font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary, #646a73); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }\n.dpv-empty, .dpv-note { margin: 0; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-secondary, #646a73); text-wrap: pretty; }\n.dpv-note { font-size: 13px; line-height: 20px; }\n.dpv-badge { flex: none; font-size: 12px; line-height: 18px; padding: 0 6px; border-radius: var(--dsw-radius-sm, 6px); color: var(--dsw-alias-label-secondary, #646a73); border: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12)); white-space: nowrap; }\n.dpv-badge[data-done] { color: var(--dsw-alias-state-business-primary, #3d7be0); }\n.dpv-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }\n.dpv-card {\n  border: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12));\n  border-radius: var(--dsw-radius-lg, 12px);\n  background: var(--dsw-alias-card-fill, transparent);\n}\n.dpv-card-head { padding: 12px 12px 4px; }\n\n/* 진행 막대 */\n.dpv-progress { position: relative; height: 4px; border-radius: 2px; overflow: hidden; background: var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12)); }\n.dpv-progress-fill { position: absolute; inset: 0 auto 0 0; border-radius: inherit; background: var(--dsw-alias-state-business-primary, #3d7be0); transition: width 0.4s ease; }\n\n/* 할 일 줄 */\n.dpv-todos { list-style: none; margin: 0; padding: 4px 4px; display: flex; flex-direction: column; }\n.dpv-todo { border-radius: 8px; }\n.dpv-todo-btn, .dpv-todo-compact {\n  box-sizing: border-box; width: 100%; display: flex; align-items: flex-start; gap: 10px;\n  padding: 7px 8px; font: inherit; font-size: 14px; line-height: 22px; color: inherit; text-align: left;\n}\n.dpv-todo-btn { min-height: 36px; margin: 0; border: 0; border-radius: 8px; background: transparent; cursor: pointer; }\n@media (hover: hover) { .dpv-todo-btn:hover { background: var(--dsw-alias-card-fill-hover, rgba(0, 0, 0, 0.04)); } }\n.dpv-todo-btn:focus-visible, .dpv-link:focus-visible, .dpv-fold > summary:focus-visible, .dpv-chip:focus-visible {\n  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, #3d7be0); outline-offset: -2px;\n}\n.dpv-todo-text { flex: 1 1 auto; min-width: 0; text-wrap: pretty; }\n.dpv-todo[data-status='completed'] .dpv-todo-text { color: var(--dsw-alias-label-secondary, #646a73); text-decoration: line-through; text-decoration-thickness: 1px; }\n.dpv-todo[data-status='in_progress'] .dpv-todo-text { font-weight: 500; }\n.dpv-todo-meta { flex: none; font-size: 12px; line-height: 22px; color: var(--dsw-alias-label-secondary, #646a73); white-space: nowrap; font-variant-numeric: tabular-nums; }\n.dpv-todo[data-status='in_progress'] .dpv-todo-meta { color: var(--dsw-alias-state-business-primary, #3d7be0); }\n\n/* 상태 아이콘 */\n.dpv-icon { flex: none; width: 16px; height: 16px; margin-top: 3px; overflow: visible; }\n.dpv-icon-ring { stroke: var(--dsw-alias-label-tertiary, #8f959e); }\n.dpv-icon-track { stroke: var(--dsw-alias-label-tertiary, #8f959e); }\n.dpv-icon-arc { stroke: var(--dsw-alias-state-business-primary, #3d7be0); transform-origin: 8px 8px; }\n.dpv-icon-fill { fill: var(--dsw-alias-state-business-primary, #3d7be0); }\n.dpv-icon-check { stroke: #fff; stroke-dasharray: 12; stroke-dashoffset: 0; }\n.dpv-spin { animation: dpv-spin 0.9s linear infinite; }\n@keyframes dpv-spin { to { transform: rotate(360deg); } }\n\n/* 실시간 변화: 방금 완료된 줄은 체크를 그리고 잠깐 밝힌다, 새 줄은 서서히 나타난다 */\n.dpv-todo[data-just] { animation: dpv-flash 2.5s ease-out; }\n.dpv-todo[data-just] .dpv-icon-fill { animation: dpv-pop 0.35s ease-out; transform-origin: 8px 8px; }\n.dpv-todo[data-just] .dpv-icon-check { animation: dpv-draw 0.45s 0.15s ease-out both; }\n.dpv-todo[data-added] { animation: dpv-enter 0.4s ease-out; }\n@keyframes dpv-flash { 0%, 30% { background: var(--dsw-alias-state-business-tertiary, rgba(61, 123, 224, 0.12)); } 100% { background: transparent; } }\n@keyframes dpv-pop { 0% { transform: scale(0.4); } 70% { transform: scale(1.12); } 100% { transform: scale(1); } }\n@keyframes dpv-draw { from { stroke-dashoffset: 12; } to { stroke-dashoffset: 0; } }\n@keyframes dpv-enter { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }\n\n/* 펼친 자세히 */\n.dpv-detail { margin: 0 8px 8px 34px; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary, #646a73); }\n.dpv-detail-list { margin: 0; display: flex; flex-wrap: wrap; gap: 4px 16px; }\n.dpv-detail-row { display: flex; gap: 6px; white-space: nowrap; }\n.dpv-detail-row dt { color: var(--dsw-alias-label-secondary, #646a73); }\n.dpv-detail-row dd { margin: 0; color: var(--dsw-alias-label-primary, #1f2329); font-variant-numeric: tabular-nums; }\n.dpv-detail-empty { margin: 0; }\n.dpv-link { min-height: 28px; padding: 0 8px; margin-left: -8px; border: 0; border-radius: 6px; background: transparent; font: inherit; font-size: 13px; color: var(--dsw-alias-state-business-primary, #3d7be0); cursor: pointer; white-space: nowrap; }\n@media (hover: hover) { .dpv-link:hover { background: var(--dsw-alias-card-fill-hover, rgba(0, 0, 0, 0.04)); } }\n\n/* 접는 카드(지난 턴·계획) */\n.dpv-plans { display: flex; flex-direction: column; gap: 10px; }\n.dpv-fold > summary { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 12px; cursor: pointer; list-style: none; border-radius: var(--dsw-radius-lg, 12px); }\n.dpv-fold > summary::-webkit-details-marker { display: none; }\n@media (hover: hover) { .dpv-fold > summary:hover { background: var(--dsw-alias-card-fill-hover, rgba(0, 0, 0, 0.04)); } }\n.dpv-chevron { flex: none; width: 14px; height: 14px; color: var(--dsw-alias-label-tertiary, #8f959e); transition: transform 0.12s; }\n.dpv-fold[open] > summary .dpv-chevron { transform: rotate(90deg); }\n.dpv-fold-title { flex: 1 1 auto; min-width: 0; font-size: 14px; line-height: 22px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.dpv-fold > summary .dpv-meta { flex: none; }\n.dpv-fold-body { border-top: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12)); padding: 4px 4px 8px; }\n.dpv-doc { display: flex; flex-direction: column; gap: 8px; padding: 12px 16px 16px; border-top: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12)); min-width: 0; }\n.dpv-doc-bar { display: flex; align-items: flex-start; justify-content: space-between; flex-wrap: wrap; gap: 8px 12px; min-width: 0; }\n.dpv-doc-bar > .dpv-note { flex: 1 1 14em; min-width: 0; padding-top: 4px; }\n.dpv-doc-actions { flex: none; margin-left: auto; max-width: 100%; display: inline-flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 8px; }\n.dpv-doc-btn {\n  flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 5px;\n  box-sizing: border-box; min-height: 30px; padding: 0 10px; margin: 0;\n  border: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12)); border-radius: 8px;\n  background: transparent; color: var(--dsw-alias-label-secondary, #646a73);\n  font: inherit; font-size: 12.5px; line-height: 1; font-weight: 500; white-space: nowrap; cursor: pointer;\n}\n@media (hover: hover) {\n  .dpv-doc-btn:hover {\n    background: var(--dsw-alias-card-fill-hover, rgba(0, 0, 0, 0.04));\n    color: var(--dsw-alias-label-primary, #1f2329);\n  }\n}\n.dpv-doc-btn[data-state='done'] { color: var(--dsw-alias-state-business-primary, #3d7be0); }\n.dpv-doc-btn:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, #3d7be0); outline-offset: 2px; }\n.dpv-doc-icon { display: block; flex: none; width: 16px; height: 16px; }\n@media (pointer: coarse) {\n  .dpv-doc-btn { min-height: 44px; padding: 0 12px; }\n}\n\n/* 계획 문서 마크다운 */\n.dpv-md { min-width: 0; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary, #1f2329); }\n.dpv-doc > .dpv-md { margin-top: 4px; }\n.dpv-md > :first-child { margin-top: 0; }\n.dpv-md > :last-child { margin-bottom: 0; }\n.dpv-md-h { margin: 20px 0 8px; font-weight: 600; color: var(--dsw-alias-label-primary, #1f2329); text-wrap: balance; }\n.dpv-md-h1 { font-size: 17px; line-height: 26px; }\n.dpv-md-h2 { font-size: 15px; line-height: 24px; padding-bottom: 6px; border-bottom: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12)); }\n.dpv-md-h3 { font-size: 14px; line-height: 22px; }\n.dpv-md-h4 { font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary, #646a73); }\n.dpv-md-p { margin: 8px 0; text-wrap: pretty; }\n.dpv-md-list { margin: 8px 0; padding-left: 22px; }\n.dpv-md-list .dpv-md-list { margin: 4px 0; }\n.dpv-md-li { margin: 4px 0; padding-left: 2px; }\n.dpv-md-li::marker { color: var(--dsw-alias-label-secondary, #646a73); font-variant-numeric: tabular-nums; }\n.dpv-md-li > .dpv-md-p, .dpv-md-task-body > .dpv-md-p { margin: 0; }\n.dpv-md-li > :first-child, .dpv-md-task-body > :first-child { margin-top: 0; }\n.dpv-md-li > :last-child, .dpv-md-task-body > :last-child { margin-bottom: 0; }\n.dpv-md-tasks { padding-left: 0; list-style: none; }\n.dpv-md-tasks > .dpv-md-li:not(.dpv-md-task) { padding-left: 26px; }\n.dpv-md-task { display: flex; align-items: flex-start; gap: 10px; padding-left: 0; }\n.dpv-md-task::marker { content: none; }\n.dpv-md-task-body { flex: 1 1 auto; min-width: 0; }\n.dpv-md-task[data-status='completed'] > .dpv-md-task-body > .dpv-md-p { color: var(--dsw-alias-label-secondary, #646a73); text-decoration: line-through; text-decoration-thickness: 1px; }\n.dpv-md-code {\n  padding: 1px 5px; border-radius: 4px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.88em;\n  background: var(--dsw-alias-card-fill-hover, rgba(0, 0, 0, 0.05)); overflow-wrap: anywhere; word-break: normal;\n}\n.dpv-md-pre {\n  margin: 10px 0; padding: 10px 12px; overflow-x: auto; border-radius: 8px; white-space: pre; word-break: normal;\n  font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; line-height: 20px;\n  background: var(--dsw-alias-card-fill-hover, rgba(0, 0, 0, 0.05)); border: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12));\n  scrollbar-width: thin; scrollbar-color: var(--dsh-scrollbar-thumb, var(--dsw-alias-scrollbar-bg-l2, rgba(0, 0, 0, 0.2))) transparent;\n}\n.dpv-md-pre > code { font: inherit; }\n.dpv-md-quote { margin: 10px 0; padding: 2px 0 2px 12px; border-left: 3px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12)); color: var(--dsw-alias-label-secondary, #646a73); }\n.dpv-md-rule { margin: 16px 0; border: 0; border-top: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12)); }\n.dpv-md-link { color: var(--dsw-alias-state-business-primary, #3d7be0); text-decoration: underline; text-underline-offset: 2px; text-decoration-thickness: 1px; }\n.dpv-md-table-wrap {\n  margin: 10px 0; overflow-x: auto; border-radius: 8px; border: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12));\n  scrollbar-width: thin; scrollbar-color: var(--dsh-scrollbar-thumb, var(--dsw-alias-scrollbar-bg-l2, rgba(0, 0, 0, 0.2))) transparent;\n}\n.dpv-md-table { width: 100%; border-collapse: collapse; font-size: 13px; line-height: 20px; }\n.dpv-md-table th, .dpv-md-table td { padding: 6px 10px; text-align: left; vertical-align: top; border-bottom: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12)); min-width: 64px; }\n.dpv-md-table th { font-weight: 600; background: var(--dsw-alias-card-fill-hover, rgba(0, 0, 0, 0.04)); white-space: nowrap; }\n.dpv-md-table tr:last-child td { border-bottom: 0; }\n.dpv-md-pre:focus-visible, .dpv-md-table-wrap:focus-visible, .dpv-md-link:focus-visible {\n  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, #3d7be0); outline-offset: 2px;\n}\n\n/* 채팅 머리 진행 칩 */\n.dpv-chip {\n  display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 8px; margin: 0;\n  border: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12)); border-radius: 14px; background: transparent;\n  font: inherit; font-size: 12px; line-height: 16px; color: var(--dsw-alias-label-secondary, #646a73); cursor: pointer; white-space: nowrap;\n  font-variant-numeric: tabular-nums;\n}\n@media (hover: hover) { .dpv-chip:hover { background: var(--dsw-alias-card-fill-hover, rgba(0, 0, 0, 0.04)); } }\n.dpv-chip[aria-expanded='true'] { background: var(--dsw-alias-card-fill-hover, rgba(0, 0, 0, 0.04)); }\n.dpv-ring { flex: none; width: 16px; height: 16px; }\n.dpv-ring-track { stroke: var(--dsw-alias-label-tertiary, #8f959e); }\n.dpv-ring-fill { stroke: var(--dsw-alias-state-business-primary, #3d7be0); transition: stroke-dashoffset 0.4s ease; }\n.dpv-ring[data-live] .dpv-ring-fill { animation: dpv-pulse 1.6s ease-in-out infinite; }\n@keyframes dpv-pulse { 50% { opacity: 0.45; } }\n\n/* 칩을 누르면 뜨는 창 */\n.dpv-panel {\n  position: fixed; z-index: 1000; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px;\n  padding: 12px; overflow-y: auto; overscroll-behavior: contain;\n  border: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12)); border-radius: var(--dsw-radius-lg, 12px);\n  background: var(--dsw-specific-menu, var(--dsw-alias-card-fill, #fff)); box-shadow: var(--dsw-elevation-panel, 0 8px 24px rgba(0, 0, 0, 0.16));\n  backdrop-filter: var(--dsw-menu-backdrop-filter, none);\n  color: var(--dsw-alias-label-primary, #1f2329); word-break: keep-all; overflow-wrap: break-word;\n  scrollbar-width: thin; scrollbar-color: var(--dsh-scrollbar-thumb, var(--dsw-alias-scrollbar-bg-l2, rgba(0, 0, 0, 0.2))) transparent;\n}\n.dpv-panel:focus { outline: none; }\n.dpv-panel:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, #3d7be0); }\n.dpv-panel-list { padding: 0; }\n.dpv-panel .dpv-todo-compact { padding: 5px 2px; }\n\n/* 멈춘 할 일 이어서 진행. 버튼은 테마 색 글자 + 카드 바탕이라 밝음·어두움 모두 대비가 남는다. */\n.dpv-resume { display: flex; flex-direction: column; gap: 4px; padding: 8px 8px 8px 12px; border-radius: var(--dsw-radius-lg, 12px); background: var(--dsw-alias-state-business-tertiary, rgba(61, 123, 224, 0.1)); }\n.dpv-resume-row { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 12px; }\n.dpv-resume-text { flex: 1 1 12em; min-width: 0; margin: 0; font-size: 14px; line-height: 22px; text-wrap: pretty; }\n.dpv-resume[data-compact] .dpv-resume-text { font-size: 13px; line-height: 20px; }\n.dpv-resume-btn {\n  flex: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px;\n  box-sizing: border-box; min-height: 44px; padding: 0 14px; margin: 0;\n  border: 0.5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12)); border-radius: 10px;\n  background: var(--dsw-alias-card-fill, #fff); color: var(--dsw-alias-state-business-primary, #3d7be0);\n  font: inherit; font-size: 14px; line-height: 20px; font-weight: 600; white-space: nowrap; cursor: pointer;\n}\n@media (hover: hover) { .dpv-resume-btn:not(:disabled):hover { background: var(--dsw-alias-card-fill-hover, rgba(0, 0, 0, 0.04)); } }\n.dpv-resume-btn:disabled { opacity: 0.55; cursor: default; }\n.dpv-resume-btn:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, #3d7be0); outline-offset: 2px; }\n.dpv-play { flex: none; width: 16px; height: 16px; }\n.dpv-resume-note { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary, #646a73); text-wrap: pretty; }\n.dpv-resume-note:empty { display: none; }\n.dpv-chip-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-business-primary, #3d7be0); }\n\n/* 계획 탭 플로팅 스크롤 버튼 */\n.dpv-scroll-fab {\n  --dpv-fab-bg: rgba(255, 255, 255, 0.86);\n  --dpv-fab-border: var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.12));\n  --dpv-fab-fg: var(--dsw-alias-label-secondary, #646a73);\n  --dpv-fab-accent: var(--dsw-alias-state-business-primary, #3d7be0);\n  --dpv-fab-accent-soft: var(--dsw-alias-state-business-tertiary, rgba(61, 123, 224, 0.12));\n  --dpv-fab-shadow: 0 8px 24px rgba(15, 23, 42, 0.11), 0 2px 6px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.72);\n  position: fixed;\n  z-index: 950;\n  box-sizing: border-box;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  padding: 4px;\n  border: 1px solid var(--dpv-fab-border);\n  border-radius: 9999px;\n  background: var(--dpv-fab-bg);\n  box-shadow: var(--dpv-fab-shadow);\n  backdrop-filter: blur(14px) saturate(160%);\n  -webkit-backdrop-filter: blur(14px) saturate(160%);\n  opacity: 0;\n  visibility: hidden;\n  transform: translateY(10px) scale(0.94);\n  pointer-events: none;\n  user-select: none;\n  -webkit-user-select: none;\n}\nbody[data-ds-dark-theme] .dpv-scroll-fab,\n:root[data-theme='dark'] .dpv-scroll-fab {\n  --dpv-fab-bg: rgba(28, 30, 36, 0.86);\n  --dpv-fab-border: var(--dsw-alias-border-l1, rgba(255, 255, 255, 0.14));\n  --dpv-fab-fg: var(--dsw-alias-label-secondary, #b4b8c0);\n  --dpv-fab-accent: var(--dsw-alias-state-business-primary, #7aaaff);\n  --dpv-fab-accent-soft: var(--dsw-alias-state-business-tertiary, rgba(122, 170, 255, 0.18));\n  --dpv-fab-shadow: 0 10px 28px rgba(0, 0, 0, 0.55), 0 2px 8px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.08);\n}\n.dpv-scroll-fab[data-layout='horizontal'] { flex-direction: row; padding: 3px; }\n.dpv-scroll-fab.is-visible { opacity: 1; visibility: visible; transform: translateY(0) scale(1); pointer-events: auto; }\n.dpv-scroll-btn {\n  position: relative; display: inline-flex; align-items: center; justify-content: center;\n  box-sizing: border-box; width: 44px; height: 44px; margin: 0; padding: 0;\n  border: 0; border-radius: 9999px; background: transparent; color: var(--dpv-fab-fg);\n  cursor: pointer; -webkit-tap-highlight-color: transparent;\n}\n.dpv-scroll-btn[hidden], .dpv-scroll-divider[hidden] { display: none; }\n.dpv-scroll-btn.is-active-dir { background: var(--dpv-fab-accent-soft); color: var(--dpv-fab-accent); }\n.dpv-scroll-icon { display: block; flex: none; width: 18px; height: 18px; pointer-events: none; }\n@media (hover: hover) {\n  .dpv-scroll-btn:hover { background: var(--dpv-fab-accent-soft); color: var(--dpv-fab-accent); }\n  .dpv-scroll-btn--up:hover .dpv-scroll-icon { transform: translateY(-2px); }\n  .dpv-scroll-btn--down:hover .dpv-scroll-icon { transform: translateY(2px); }\n}\n.dpv-scroll-btn:active { transform: scale(0.92); background: var(--dpv-fab-accent-soft); color: var(--dpv-fab-accent); }\n.dpv-scroll-btn:focus { outline: none; }\n.dpv-scroll-btn:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dpv-fab-accent)); outline-offset: -2px; }\n.dpv-scroll-divider { flex: none; width: 22px; height: 1px; margin: 2px 0; background: var(--dpv-fab-border); opacity: 0.75; }\n.dpv-scroll-fab[data-layout='horizontal'] .dpv-scroll-divider { width: 1px; height: 20px; margin: 0 2px; }\n@media (prefers-reduced-motion: no-preference) {\n  .dpv-scroll-fab { transition: opacity 0.24s ease, transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), visibility 0.24s ease; }\n  .dpv-scroll-btn { transition: background-color 0.16s ease, color 0.16s ease, transform 0.14s ease; }\n  .dpv-scroll-icon { transition: transform 0.16s cubic-bezier(0.16, 1, 0.3, 1); }\n}\n\n[data-dpv-plan-arrived] {\n  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #3d7be0)) !important;\n  outline-offset: 3px;\n  border-radius: var(--dsw-radius-lg, 12px);\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .dpv-spin, .dpv-ring[data-live] .dpv-ring-fill, .dpv-todo[data-just], .dpv-todo[data-added],\n  .dpv-todo[data-just] .dpv-icon-fill, .dpv-todo[data-just] .dpv-icon-check { animation: none; }\n  .dpv-progress-fill, .dpv-ring-fill, .dpv-chevron, .dpv-scroll-fab, .dpv-scroll-btn, .dpv-scroll-icon { transition: none; }\n}"

    const FENCE_OPEN = /^ {0,3}(`{3,}|~{3,})\s*([^`\s]*)/
    const HEADING = /^ {0,3}(#{1,6})(?:\s+(.*?))?\s*#*\s*$/
    const RULE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/
    const QUOTE = /^ {0,3}>\s?/
    const LIST_ITEM = /^( *)([-*+]|\d{1,9}[.)])( +|$)(.*)$/
    const TASK = /^\[([ xX])\](?:\s+|$)/
    const TABLE_DIVIDER = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/
    const SAFE_LINK = /^(https?:\/\/|mailto:)/i
    const AUTO_LINK = /^<(https?:\/\/[^\s<>]+)>/i
    const FENCE_CLOSE_CACHE = new Map()
    
    function fenceClose(char, length) {
      const key = `${char}:${length}`
      let re = FENCE_CLOSE_CACHE.get(key)
      if (re === undefined) {
        re = new RegExp(`^ {0,3}${char === '`' ? '`' : '~'}{${length},}\\s*$`)
        FENCE_CLOSE_CACHE.set(key, re)
      }
      return re
    }
    
    const isBlank = line => line.trim() === ''
    
    function splitCells(line) {
      let body = line.trim()
      if (body.startsWith('|')) body = body.slice(1)
      if (body.endsWith('|') && !body.endsWith('\\|')) body = body.slice(0, -1)
      const cells = []
      let cell = ''
      let inCode = false
      for (let i = 0; i < body.length; i++) {
        const ch = body[i]
        if (ch === '\\' && body[i + 1] === '|') { cell += '|'; i++; continue }
        if (ch === '`') inCode = !inCode
        if (ch === '|' && !inCode) { cells.push(cell.trim()); cell = ''; continue }
        cell += ch
      }
      cells.push(cell.trim())
      return cells
    }
    
    function tableAlign(cell) {
      const left = cell.startsWith(':')
      const right = cell.endsWith(':')
      return left && right ? 'center' : right ? 'right' : left ? 'left' : null
    }
    
    function isTableStart(lines, i) {
      return lines[i].includes('|') && i + 1 < lines.length && lines[i + 1].includes('-') && TABLE_DIVIDER.test(lines[i + 1])
    }
    
    function startsBlock(lines, i) {
      const line = lines[i]
      return FENCE_OPEN.test(line) || HEADING.test(line) || RULE.test(line) || QUOTE.test(line)
        || LIST_ITEM.test(line) || isTableStart(lines, i)
    }
    
    function stripIndent(line, width) {
      let n = 0
      while (n < width && line[n] === ' ') n++
      return line.slice(n)
    }
    
    function parseList(lines, start) {
      const first = LIST_ITEM.exec(lines[start])
      const ordered = /\d/.test(first[2])
      const indent = first[1].length
      const items = []
      let i = start
      while (i < lines.length) {
        const found = LIST_ITEM.exec(lines[i])
        if (found === null || found[1].length !== indent || /\d/.test(found[2]) !== ordered) break
        const offset = indent + found[2].length + Math.min(Math.max(found[3].length, 1), 4)
        const body = [found[4]]
        i++
        while (i < lines.length) {
          const line = lines[i]
          if (isBlank(line)) {
            let next = i + 1
            while (next < lines.length && isBlank(lines[next])) next++
            const resumes = next < lines.length && lines[next].length - lines[next].trimStart().length > indent
            if (!resumes) break
            for (; i < next; i++) body.push('')
            continue
          }
          const lead = line.length - line.trimStart().length
          if (lead > indent) { body.push(stripIndent(line, offset)); i++; continue }
          if (!isBlank(body[body.length - 1]) && !startsBlock(lines, i)) { body.push(line.trimStart()); i++; continue }
          break
        }
        let checked = null
        const task = TASK.exec(body[0])
        if (task !== null) {
          checked = task[1] !== ' '
          body[0] = body[0].slice(task[0].length)
        }
        items.push({ checked, children: parseBlocks(body) })
        while (i < lines.length && isBlank(lines[i])) {
          const next = LIST_ITEM.exec(lines[i + 1] ?? '')
          if (next === null || next[1].length !== indent) break
          i++
        }
      }
      const node = { type: 'list', ordered, items }
      if (ordered) node.start = Number.parseInt(first[2], 10)
      return { node, next: i }
    }
    
    function parseBlocks(input) {
      const lines = Array.isArray(input) ? input : String(input ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n')
      const blocks = []
      let i = 0
      while (i < lines.length) {
        const line = lines[i]
        if (isBlank(line)) { i++; continue }
    
        const fence = FENCE_OPEN.exec(line)
        if (fence !== null) {
          const mark = fence[1]
          const closeRe = fenceClose(mark[0], mark.length)
          const body = []
          i++
          while (i < lines.length && !closeRe.test(lines[i])) body.push(lines[i++])
          i++
          blocks.push({ type: 'code', lang: fence[2] || '', text: body.join('\n') })
          continue
        }
    
        const heading = HEADING.exec(line)
        if (heading !== null) {
          blocks.push({ type: 'heading', level: heading[1].length, children: parseInline(heading[2] ?? '') })
          i++
          continue
        }
    
        if (RULE.test(line)) { blocks.push({ type: 'rule' }); i++; continue }
    
        if (QUOTE.test(line)) {
          const body = []
          while (i < lines.length && QUOTE.test(lines[i])) body.push(lines[i++].replace(QUOTE, ''))
          blocks.push({ type: 'quote', children: parseBlocks(body) })
          continue
        }
    
        if (LIST_ITEM.test(line)) {
          const { node, next } = parseList(lines, i)
          blocks.push(node)
          i = next
          continue
        }
    
        if (isTableStart(lines, i)) {
          const head = splitCells(line)
          const align = splitCells(lines[i + 1]).map(tableAlign)
          const rows = []
          i += 2
          while (i < lines.length && !isBlank(lines[i]) && lines[i].includes('|')) {
            const cells = splitCells(lines[i++])
            rows.push(head.map((_, c) => parseInline(cells[c] ?? '')))
          }
          blocks.push({ type: 'table', align: head.map((_, c) => align[c] ?? null), head: head.map(cell => parseInline(cell)), rows })
          continue
        }
    
        const body = [line.trimStart()]
        i++
        while (i < lines.length && !isBlank(lines[i]) && !startsBlock(lines, i)) body.push(lines[i++].trimStart())
        blocks.push({ type: 'paragraph', children: parseInline(body.join('\n').trimEnd()) })
      }
      return blocks
    }
    
    
    const PUNCTUATION = /[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/
    const WORD = /[\p{L}\p{N}]/u
    
    function pushText(out, value) {
      if (value === '') return
      const last = out[out.length - 1]
      if (last?.type === 'text') last.value += value
      else out.push({ type: 'text', value })
    }
    
    function findClose(text, mark, from) {
      for (let at = text.indexOf(mark, from); at !== -1; at = text.indexOf(mark, at + 1)) {
        if (at > from && !/\s/.test(text[at - 1]) && text[at - 1] !== '\\') {
          if (mark === '*' && text[at + 1] === '*') { at++; continue }
          if (mark === '_' && WORD.test(text[at + 1] ?? '')) continue
          return at
        }
      }
      return -1
    }
    
    function readLink(text, at) {
      let depth = 0
      let close = -1
      for (let j = at; j < text.length; j++) {
        if (text[j] === '\\') { j++; continue }
        if (text[j] === '[') depth++
        if (text[j] === ']' && --depth === 0) { close = j; break }
      }
      if (close === -1 || text[close + 1] !== '(') return null
      let parens = 0
      for (let j = close + 2; j < text.length; j++) {
        if (text[j] === '(') parens++
        if (text[j] === ')' && parens-- === 0) {
          const target = text.slice(close + 2, j).trim().replace(/^<|>$/g, '').split(/\s+/)[0]
          return { label: text.slice(at + 1, close), href: target, end: j + 1 }
        }
      }
      return null
    }
    
    const EMPHASIS = [['**', 'strong'], ['__', 'strong'], ['~~', 'del'], ['*', 'em'], ['_', 'em']]
    
    function parseInline(text) {
      const out = []
      let i = 0
      let plain = ''
      const flush = () => { pushText(out, plain); plain = '' }
      while (i < text.length) {
        const ch = text[i]
    
        if (ch === '\\' && text[i + 1] === '\n') { flush(); out.push({ type: 'break' }); i += 2; continue }
        if (ch === '\\' && PUNCTUATION.test(text[i + 1] ?? '')) { plain += text[i + 1]; i += 2; continue }
        if (ch === ' ' && text.startsWith('  \n', i)) {
          let end = i
          while (text[end] === ' ') end++
          if (text[end] === '\n') { flush(); out.push({ type: 'break' }); i = end + 1; continue }
        }
    
        if (ch === '`') {
          let run = 1
          while (text[i + run] === '`') run++
          const ticks = '`'.repeat(run)
          let close = text.indexOf(ticks, i + run)
          while (close !== -1 && text[close + run] === '`') close = text.indexOf(ticks, close + run + 1)
          if (close !== -1) {
            flush()
            let value = text.slice(i + run, close).replace(/\n/g, ' ')
            if (/^ .*[^ ].* $/.test(value)) value = value.slice(1, -1)
            out.push({ type: 'code', value })
            i = close + run
            continue
          }
          plain += ticks
          i += run
          continue
        }
    
        if (ch === '!' && text[i + 1] === '[') {
          const link = readLink(text, i + 1)
          if (link !== null) { plain += link.label; i = link.end; continue }
        }
    
        if (ch === '[') {
          const link = readLink(text, i)
          if (link !== null) {
            flush()
            const children = parseInline(link.label)
            if (SAFE_LINK.test(link.href)) out.push({ type: 'link', href: link.href, children })
            else out.push(...children)
            i = link.end
            continue
          }
        }
    
        if (ch === '<') {
          const auto = AUTO_LINK.exec(text.slice(i))
          if (auto !== null) {
            flush()
            out.push({ type: 'link', href: auto[1], children: [{ type: 'text', value: auto[1] }] })
            i += auto[0].length
            continue
          }
        }
    
        const emphasis = EMPHASIS.find(([mark]) => text.startsWith(mark, i))
        if (emphasis !== undefined) {
          const [mark, type] = emphasis
          const opensWord = !(mark[0] === '_' && WORD.test(text[i - 1] ?? ''))
          const nextChar = text[i + mark.length] ?? ''
          if (opensWord && nextChar !== '' && !/\s/.test(nextChar)) {
            const close = findClose(text, mark, i + mark.length)
            if (close !== -1) {
              flush()
              out.push({ type, children: parseInline(text.slice(i + mark.length, close)) })
              i = close + mark.length
              continue
            }
          }
          plain += mark
          i += mark.length
          continue
        }
    
        plain += ch
        i++
      }
      flush()
      return out
    }
    
    function plainText(nodes) {
      return (nodes ?? []).map(node => (node.type === 'text' || node.type === 'code' ? node.value
        : node.type === 'break' ? ' ' : plainText(node.children))).join('')
    }
    
    function parseMarkdown(markdown) {
      return parseBlocks(markdown)
    }
    
    const VIEW_ID = 'dsh-plan-view'
    const PLAN_KIND = 'dsh-plan-view.plan'
    const DPV_LOCALES = ['ko', 'en', 'zh', 'ja', 'es', 'fr', 'de', 'ru', 'pt']
    const DPV_INTL = { ko: 'ko-KR', en: 'en-US', zh: 'zh-CN', ja: 'ja-JP', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', ru: 'ru-RU', pt: 'pt-PT' }
    
    function normalizeDpvLocale(locale, fallback = 'ko') {
      const raw = String(locale ?? '').trim().toLowerCase()
      if (!raw) return fallback
      const base = raw.split(/[-_]/)[0]
      return DPV_LOCALES.includes(base) ? base : 'en'
    }
    
    const DPV_MESSAGES = {
      ko: {
        tabTitle: '계획',
        untitledPlan: '제목 없는 계획',
        statusCompleted: '완료',
        statusInProgress: '진행 중',
        statusPending: '대기',
        summaryJoin: ' · ',
        summaryCount: '{label} {n}',
        durSec: '{n}초',
        durMin: '{m}분',
        durMinSec: '{m}분 {s}초',
        durHour: '{h}시간',
        durHourMin: '{h}시간 {m}분',
        resumeInProgressTag: ' (진행 중에 멈춤)',
        resumeMore: '- 외 {n}개',
        resumeHeader: '멈춘 곳부터 남은 할 일을 이어서 진행해 주세요.',
        resumeSent: '이어서 진행해 달라고 보냈어요.',
        resumeInserted: '입력창에 쓰던 글이 있어 요청을 덧붙이기만 했어요. 확인하고 직접 보내 주세요.',
        resumeFailed: '지금은 보내지 못했어요. 잠시 뒤 다시 눌러 주세요.',
        transDone: '\'{name}\' 완료',
        transStarted: '\'{name}\' 시작',
        progressLabel: '할 일 진행',
        progressValue: '{total}개 중 {done}개 완료',
        mdTaskDone: '완료: ',
        mdTaskPending: '대기: ',
        mdCodeLang: '{lang} 코드',
        mdCode: '코드',
        mdTable: '표',
        itemPaused: '멈춤',
        itemElapsed: '{dur}째',
        detailStart: '시작',
        detailDone: '완료',
        detailTook: '걸린 시간',
        detailNotStarted: '아직 시작하지 않았어요.',
        detailInspect: '실행 흐름에서 보기',
        resumeErrMsg: '오류로 멈췄어요. 남은 할 일 {count}개를 이어서 할 수 있어요.',
        resumeStopMsg: '남은 할 일 {count}개가 있는데 멈췄어요.',
        resumeBtnTitle: '남은 할 일을 이어서 진행해 달라고 보내요. 입력창에 쓰던 글이 있으면 덧붙이기만 해요.',
        resumeBtn: '이어서 진행',
        todoTitle: '할 일',
        doneRatio: '{done}/{total} 완료',
        carriedBadge: '직전 턴 목록',
        todoEmpty: '아직 할 일 목록이 없어요. 에이전트가 할 일을 정하면 여기에 보여요.',
        pastTitle: '지난 할 일',
        pastTurns: '{count}턴',
        prevList: '이전 목록',
        turnLabel: '턴 {turn}',
        planNoTodos: '이 계획 뒤에 남긴 할 일 기록이 없어 실행 여부를 알 수 없어요.',
        planAllDone: '계획 뒤 할 일 {total}개를 모두 끝냈어요. 단계 체크는 문구가 거의 같은 줄에만 붙어요.',
        planPartialDone: '계획 뒤 할 일 {done}/{total} 완료 · 단계 체크는 문구가 거의 같은 줄에만 붙어요.',
        jumpNotFound: '대화 속 위치를 찾지 못했어요.',
        planCopied: '계획 문서 전체를 복사했어요.',
        planCopyFailed: '계획 문서를 복사하지 못했어요.',
        planSaved: '{filename} 파일을 저장했어요.',
        planSaveFailed: '계획 문서를 저장하지 못했어요.',
        planTodoMeta: '할 일 {done}/{total}',
        planAllDoneBadge: '모두 완료',
        latestBadge: '최신',
        jumpAria: '대화에서 처음 제공한 곳으로 이동',
        jumpTitle: '채팅 탭에서 이 계획이 처음 나온 위치로 이동해요.',
        jumpBtn: '대화에서 보기',
        copyAria: '계획 문서 전체 복사',
        copyTitle: '계획 문서 전체를 마크다운 원문으로 복사해요.',
        copiedBtn: '복사됨',
        copyFailBtn: '복사 실패',
        copyBtn: '전체 복사',
        downloadAria: '계획 문서 다운로드',
        downloadTitle: '{filename} 파일로 저장해요.',
        savedBtn: '저장됨',
        saveFailBtn: '저장 실패',
        downloadBtn: '다운로드',
        plansTitle: '제출된 계획',
        plansCount: '{count}개',
        plansEmpty: '/plan으로 계획을 만들면 여기에 보여요.',
        chipLabelBase: '계획 진행 {done}/{total}',
        chipLive: ', 진행 중',
        chipStopped: ', 멈춤 · 이어서 진행할 수 있어요',
        chipTitle: '계획 진행',
        chipNote: '시각·지난 턴·계획 문서는 … 메뉴의 ‘계획’ 탭에서 볼 수 있어요.',
        scrollNavLabel: '문서 이동',
        scrollTopLabel: '맨 위로 이동',
        scrollBottomLabel: '맨 아래로 이동',
      },
      en: {
        tabTitle: 'Plan',
        untitledPlan: 'Untitled plan',
        statusCompleted: 'Done',
        statusInProgress: 'In progress',
        statusPending: 'Pending',
        summaryJoin: ' · ',
        summaryCount: '{label} {n}',
        durSec: '{n}s',
        durMin: '{m}m',
        durMinSec: '{m}m {s}s',
        durHour: '{h}h',
        durHourMin: '{h}h {m}m',
        resumeInProgressTag: ' (stopped while in progress)',
        resumeMore: '- +{n} more',
        resumeHeader: 'Please continue the remaining tasks from where it stopped.',
        resumeSent: 'Sent request to continue.',
        resumeInserted: 'Added the request after your draft in the composer. Review and send it yourself.',
        resumeFailed: 'Could not send right now. Please try again in a moment.',
        transDone: 'Completed \'{name}\'',
        transStarted: 'Started \'{name}\'',
        progressLabel: 'Todo progress',
        progressValue: '{done} of {total} completed',
        mdTaskDone: 'Done: ',
        mdTaskPending: 'Pending: ',
        mdCodeLang: '{lang} code',
        mdCode: 'Code',
        mdTable: 'Table',
        itemPaused: 'Paused',
        itemElapsed: '{dur}',
        detailStart: 'Started',
        detailDone: 'Completed',
        detailTook: 'Duration',
        detailNotStarted: 'Not started yet.',
        detailInspect: 'View in execution flow',
        resumeErrMsg: 'Stopped with an error. {count} remaining tasks can be resumed.',
        resumeStopMsg: 'Stopped with {count} remaining tasks.',
        resumeBtnTitle: 'Send a request to continue the remaining tasks. If you have a draft, it appends instead of sending.',
        resumeBtn: 'Continue',
        todoTitle: 'Todos',
        doneRatio: '{done}/{total} done',
        carriedBadge: 'From previous turn',
        todoEmpty: 'No todo list yet. Tasks created by the agent will appear here.',
        pastTitle: 'Past Todos',
        pastTurns: '{count} turns',
        prevList: 'Previous list',
        turnLabel: 'Turn {turn}',
        planNoTodos: 'No todos recorded after this plan to track completion.',
        planAllDone: 'All {total} todos after this plan are done. Step checks only match nearly identical lines.',
        planPartialDone: '{done}/{total} todos after this plan done · Step checks only match nearly identical lines.',
        jumpNotFound: 'Could not locate this message in the conversation.',
        planCopied: 'Copied full plan markdown.',
        planCopyFailed: 'Could not copy the plan document.',
        planSaved: 'Saved {filename}.',
        planSaveFailed: 'Could not save the plan document.',
        planTodoMeta: 'Todos {done}/{total}',
        planAllDoneBadge: 'All done',
        latestBadge: 'Latest',
        jumpAria: 'Jump to first plan message in chat',
        jumpTitle: 'Jump to where this plan first appeared in the Chat tab.',
        jumpBtn: 'View in chat',
        copyAria: 'Copy full plan document',
        copyTitle: 'Copy the full plan document as raw Markdown.',
        copiedBtn: 'Copied',
        copyFailBtn: 'Copy failed',
        copyBtn: 'Copy all',
        downloadAria: 'Download plan document',
        downloadTitle: 'Save as {filename}.',
        savedBtn: 'Saved',
        saveFailBtn: 'Save failed',
        downloadBtn: 'Download',
        plansTitle: 'Submitted Plans',
        plansCount: '{count}',
        plansEmpty: 'Plans created with /plan will appear here.',
        chipLabelBase: 'Plan progress {done}/{total}',
        chipLive: ', in progress',
        chipStopped: ', paused · ready to continue',
        chipTitle: 'Plan Progress',
        chipNote: 'Timestamps, past turns, and plan documents are in the ‘Plan’ tab under the … menu.',
        scrollNavLabel: 'Document navigation',
        scrollTopLabel: 'Scroll to top',
        scrollBottomLabel: 'Scroll to bottom',
      },
      zh: {
        tabTitle: '计划',
        untitledPlan: '未命名计划',
        statusCompleted: '已完成',
        statusInProgress: '进行中',
        statusPending: '待办',
        summaryJoin: ' · ',
        summaryCount: '{label} {n}',
        durSec: '{n}秒',
        durMin: '{m}分',
        durMinSec: '{m}分 {s}秒',
        durHour: '{h}小时',
        durHourMin: '{h}小时 {m}分',
        resumeInProgressTag: '（进行中停止）',
        resumeMore: '- 另有 {n} 项',
        resumeHeader: '请从上次停止处继续完成剩余待办事项。',
        resumeSent: '已发送继续执行的请求。',
        resumeInserted: '输入框中有草稿，已将请求附在后面，请确认后发送。',
        resumeFailed: '暂时无法发送，请稍后再试。',
        transDone: '“{name}”已完成',
        transStarted: '“{name}”已开始',
        progressLabel: '待办进度',
        progressValue: '共 {total} 项，已完成 {done} 项',
        mdTaskDone: '已完成：',
        mdTaskPending: '待办：',
        mdCodeLang: '{lang} 代码',
        mdCode: '代码',
        mdTable: '表格',
        itemPaused: '已暂停',
        itemElapsed: '已用 {dur}',
        detailStart: '开始',
        detailDone: '完成',
        detailTook: '耗时',
        detailNotStarted: '尚未开始。',
        detailInspect: '在执行流中查看',
        resumeErrMsg: '因错误停止，还可继续其余 {count} 项待办。',
        resumeStopMsg: '还有 {count} 项待办未完成即已停止。',
        resumeBtnTitle: '请求继续执行剩余待办。若输入框有草稿则仅追加不直接发送。',
        resumeBtn: '继续执行',
        todoTitle: '待办',
        doneRatio: '{done}/{total} 完成',
        carriedBadge: '上一轮列表',
        todoEmpty: '暂无待办列表。智能体制定任务后会在此显示。',
        pastTitle: '历史待办',
        pastTurns: '{count} 轮',
        prevList: '上一列表',
        turnLabel: '第 {turn} 轮',
        planNoTodos: '此计划之后没有待办记录，无法确认执行状态。',
        planAllDone: '此计划后的 {total} 项待办已全部完成。步骤勾选仅匹配文字几乎一致的行。',
        planPartialDone: '此计划后完成 {done}/{total} 项 · 步骤勾选仅匹配文字几乎一致的行。',
        jumpNotFound: '未能找到对话中的位置。',
        planCopied: '已复制整篇计划文档。',
        planCopyFailed: '未能复制计划文档。',
        planSaved: '已保存 {filename}。',
        planSaveFailed: '未能保存计划文档。',
        planTodoMeta: '待办 {done}/{total}',
        planAllDoneBadge: '全部完成',
        latestBadge: '最新',
        jumpAria: '跳转到对话中首次提出该计划的位置',
        jumpTitle: '跳转到对话标签页中首次出现此计划的位置。',
        jumpBtn: '在对话中查看',
        copyAria: '复制完整计划文档',
        copyTitle: '以 Markdown 原文复制完整计划文档。',
        copiedBtn: '已复制',
        copyFailBtn: '复制失败',
        copyBtn: '全部复制',
        downloadAria: '下载计划文档',
        downloadTitle: '保存为 {filename}。',
        savedBtn: '已保存',
        saveFailBtn: '保存失败',
        downloadBtn: '下载',
        plansTitle: '已提交的计划',
        plansCount: '{count} 份',
        plansEmpty: '通过 /plan 创建计划后会在此显示。',
        chipLabelBase: '计划进度 {done}/{total}',
        chipLive: '，进行中',
        chipStopped: '，已暂停 · 可继续执行',
        chipTitle: '计划进度',
        chipNote: '时间戳、历史轮次和计划文档可在 … 菜单的“计划”标签页查看。',
        scrollNavLabel: '文档导航',
        scrollTopLabel: '回到顶部',
        scrollBottomLabel: '跳到底部',
      },
      ja: {
        tabTitle: 'プラン',
        untitledPlan: '無題のプラン',
        statusCompleted: '完了',
        statusInProgress: '進行中',
        statusPending: '待機中',
        summaryJoin: ' · ',
        summaryCount: '{label} {n}',
        durSec: '{n}秒',
        durMin: '{m}分',
        durMinSec: '{m}分{s}秒',
        durHour: '{h}時間',
        durHourMin: '{h}時間{m}分',
        resumeInProgressTag: '（進行中に停止）',
        resumeMore: '- ほか {n} 件',
        resumeHeader: '停止したところから残りのタスクを続けて進めてください。',
        resumeSent: '続行リクエストを送信しました。',
        resumeInserted: '入力欄に下書きがあるためリクエストを追記しました。内容を確認して送信してください。',
        resumeFailed: '今は送信できませんでした。少し待ってから再度お試しください。',
        transDone: '「{name}」完了',
        transStarted: '「{name}」開始',
        progressLabel: 'タスク進捗',
        progressValue: '{total}件中 {done}件完了',
        mdTaskDone: '完了: ',
        mdTaskPending: '待機: ',
        mdCodeLang: '{lang} コード',
        mdCode: 'コード',
        mdTable: '表',
        itemPaused: '停止中',
        itemElapsed: '{dur}経過',
        detailStart: '開始',
        detailDone: '完了',
        detailTook: '所要時間',
        detailNotStarted: 'まだ開始していません。',
        detailInspect: '実行フローで見る',
        resumeErrMsg: 'エラーで停止しました。残り {count} 件のタスクを続行できます。',
        resumeStopMsg: '残り {count} 件のタスクがありますが停止しています。',
        resumeBtnTitle: '残りのタスクの続行を依頼します。下書きがある場合は追記のみ行います。',
        resumeBtn: '続行する',
        todoTitle: 'タスク',
        doneRatio: '{done}/{total} 完了',
        carriedBadge: '直前ターンの一覧',
        todoEmpty: 'まだタスク一覧がありません。エージェントがタスクを決めると表示されます。',
        pastTitle: '過去のタスク',
        pastTurns: '{count}ターン',
        prevList: '以前の一覧',
        turnLabel: 'ターン {turn}',
        planNoTodos: 'このプランの後に残されたタスク記録がなく実行状況を確認できません。',
        planAllDone: 'プラン後のタスク {total} 件をすべて完了しました。チェックは文言がほぼ同じ行に付きます。',
        planPartialDone: 'プラン後のタスク {done}/{total} 完了 · チェックは文言がほぼ同じ行に付きます。',
        jumpNotFound: '会話内の位置が見つかりませんでした。',
        planCopied: 'プラン文書全体をコピーしました。',
        planCopyFailed: 'プラン文書をコピーできませんでした。',
        planSaved: '{filename} を保存しました。',
        planSaveFailed: 'プラン文書を保存できませんでした。',
        planTodoMeta: 'タスク {done}/{total}',
        planAllDoneBadge: 'すべて完了',
        latestBadge: '最新',
        jumpAria: '会話で最初に提示された場所へ移動',
        jumpTitle: 'チャットタブでこのプランが最初に出た位置へ移動します。',
        jumpBtn: '会話で見る',
        copyAria: 'プラン文書全体をコピー',
        copyTitle: 'プラン文書全体を Markdown 原文としてコピーします。',
        copiedBtn: 'コピー済み',
        copyFailBtn: 'コピー失敗',
        copyBtn: 'すべてコピー',
        downloadAria: 'プラン文書をダウンロード',
        downloadTitle: '{filename} として保存します。',
        savedBtn: '保存済み',
        saveFailBtn: '保存失敗',
        downloadBtn: 'ダウンロード',
        plansTitle: '提出されたプラン',
        plansCount: '{count}件',
        plansEmpty: '/plan でプランを作成するとここに表示されます。',
        chipLabelBase: 'プラン進捗 {done}/{total}',
        chipLive: '、進行中',
        chipStopped: '、停止中 · 続行できます',
        chipTitle: 'プラン進捗',
        chipNote: '時刻・過去ターン・プラン文書は … メニューの「プラン」タブで見られます。',
        scrollNavLabel: 'ドキュメント移動',
        scrollTopLabel: '一番上へ移動',
        scrollBottomLabel: '一番下へ移動',
      },
      es: {
        tabTitle: 'Plan', untitledPlan: 'Plan sin título',
        statusCompleted: 'Completado', statusInProgress: 'En curso', statusPending: 'Pendiente',
        summaryJoin: ' · ', summaryCount: '{label}: {n}',
        durSec: '{n}s', durMin: '{m}m', durMinSec: '{m}m {s}s', durHour: '{h}h', durHourMin: '{h}h {m}m',
        resumeInProgressTag: ' (detenido en curso)', resumeMore: '- +{n} más',
        resumeHeader: 'Por favor, continúa las tareas pendientes desde donde se detuvo.',
        resumeSent: 'Solicitud de continuación enviada.',
        resumeInserted: 'Se añadió la solicitud tras tu borrador. Revísala y envíala manualmente.',
        resumeFailed: 'No se pudo enviar ahora. Inténtalo de nuevo en un momento.',
        transDone: '\'{name}\' completado', transStarted: '\'{name}\' iniciado',
        progressLabel: 'Progreso de tareas', progressValue: '{done} de {total} completadas',
        mdTaskDone: 'Hecho: ', mdTaskPending: 'Pendiente: ', mdCodeLang: 'Código {lang}', mdCode: 'Código', mdTable: 'Tabla',
        itemPaused: 'Pausado', itemElapsed: '{dur}',
        detailStart: 'Inicio', detailDone: 'Fin', detailTook: 'Duración', detailNotStarted: 'Aún no iniciado.', detailInspect: 'Ver en flujo de ejecución',
        resumeErrMsg: 'Detenido por un error. Puedes reanudar {count} tareas pendientes.',
        resumeStopMsg: 'Detenido con {count} tareas pendientes.',
        resumeBtnTitle: 'Envía una petición para continuar las tareas pendientes. Si hay borrador, solo la añade.',
        resumeBtn: 'Continuar',
        todoTitle: 'Tareas', doneRatio: '{done}/{total} hechas', carriedBadge: 'Turno anterior',
        todoEmpty: 'Aún no hay lista de tareas. Aparecerá cuando el agente defina tareas.',
        pastTitle: 'Tareas anteriores', pastTurns: '{count} turnos', prevList: 'Lista anterior', turnLabel: 'Turno {turn}',
        planNoTodos: 'No hay registro de tareas después de este plan.',
        planAllDone: 'Se completaron las {total} tareas del plan. Las marcas coinciden solo con líneas casi idénticas.',
        planPartialDone: '{done}/{total} tareas completadas · Las marcas coinciden solo con líneas casi idénticas.',
        jumpNotFound: 'No se encontró la ubicación en la conversación.',
        planCopied: 'Documento del plan copiado.', planCopyFailed: 'No se pudo copiar el plan.',
        planSaved: 'Se guardó {filename}.', planSaveFailed: 'No se pudo guardar el plan.',
        planTodoMeta: 'Tareas {done}/{total}', planAllDoneBadge: 'Todo listo', latestBadge: 'Reciente',
        jumpAria: 'Ir al origen en la conversación', jumpTitle: 'Ir a donde apareció este plan en el chat.', jumpBtn: 'Ver en chat',
        copyAria: 'Copiar plan completo', copyTitle: 'Copiar todo el plan en Markdown.', copiedBtn: 'Copiado', copyFailBtn: 'Error', copyBtn: 'Copiar todo',
        downloadAria: 'Descargar plan', downloadTitle: 'Guardar como {filename}.', savedBtn: 'Guardado', saveFailBtn: 'Error', downloadBtn: 'Descargar',
        plansTitle: 'Planes enviados', plansCount: '{count}', plansEmpty: 'Los planes creados con /plan aparecerán aquí.',
        chipLabelBase: 'Progreso {done}/{total}', chipLive: ', en curso', chipStopped: ', pausado · listo para continuar',
        chipTitle: 'Progreso del plan', chipNote: 'Horas, turnos previos y planes están en la pestaña «Plan» del menú ….',
        scrollNavLabel: 'Navegación del documento', scrollTopLabel: 'Ir arriba', scrollBottomLabel: 'Ir abajo',
      },
      fr: {
        tabTitle: 'Plan', untitledPlan: 'Plan sans titre',
        statusCompleted: 'Terminé', statusInProgress: 'En cours', statusPending: 'En attente',
        summaryJoin: ' · ', summaryCount: '{label} {n}',
        durSec: '{n} s', durMin: '{m} min', durMinSec: '{m} min {s} s', durHour: '{h} h', durHourMin: '{h} h {m} min',
        resumeInProgressTag: ' (arrêté en cours)', resumeMore: '- +{n} autres',
        resumeHeader: 'Veuillez poursuivre les tâches restantes là où cela s’est arrêté.',
        resumeSent: 'Demande de reprise envoyée.',
        resumeInserted: 'Demande ajoutée à votre brouillon. Vérifiez et envoyez manuellement.',
        resumeFailed: 'Impossible d’envoyer maintenant. Réessayez bientôt.',
        transDone: '« {name} » terminé', transStarted: '« {name} » démarré',
        progressLabel: 'Progression des tâches', progressValue: '{done} sur {total} terminées',
        mdTaskDone: 'Terminé : ', mdTaskPending: 'En attente : ', mdCodeLang: 'Code {lang}', mdCode: 'Code', mdTable: 'Tableau',
        itemPaused: 'En pause', itemElapsed: '{dur}',
        detailStart: 'Début', detailDone: 'Fin', detailTook: 'Durée', detailNotStarted: 'Pas encore démarré.', detailInspect: 'Voir dans le flux d’exécution',
        resumeErrMsg: 'Arrêté sur une erreur. {count} tâches restantes peuvent reprendre.',
        resumeStopMsg: 'Arrêté avec {count} tâches restantes.',
        resumeBtnTitle: 'Demande de continuer les tâches restantes. S’ajoute au brouillon s’il y en a un.',
        resumeBtn: 'Continuer',
        todoTitle: 'Tâches', doneRatio: '{done}/{total} terminées', carriedBadge: 'Tour précédent',
        todoEmpty: 'Aucune liste pour le moment. Les tâches définies par l’agent apparaîtront ici.',
        pastTitle: 'Tâches passées', pastTurns: '{count} tours', prevList: 'Liste précédente', turnLabel: 'Tour {turn}',
        planNoTodos: 'Aucune tâche enregistrée après ce plan.',
        planAllDone: 'Toutes les {total} tâches sont terminées. Les cases ne cochent que les lignes quasi identiques.',
        planPartialDone: '{done}/{total} terminées · Les cases ne cochent que les lignes quasi identiques.',
        jumpNotFound: 'Emplacement introuvable dans la conversation.',
        planCopied: 'Plan Markdown copié.', planCopyFailed: 'Impossible de copier le plan.',
        planSaved: '{filename} enregistré.', planSaveFailed: 'Impossible d’enregistrer le plan.',
        planTodoMeta: 'Tâches {done}/{total}', planAllDoneBadge: 'Tout terminé', latestBadge: 'Dernier',
        jumpAria: 'Aller au premier message du plan', jumpTitle: 'Aller où ce plan est apparu dans le chat.', jumpBtn: 'Voir dans le chat',
        copyAria: 'Copier le plan complet', copyTitle: 'Copier tout le plan en Markdown brut.', copiedBtn: 'Copié', copyFailBtn: 'Échec', copyBtn: 'Tout copier',
        downloadAria: 'Télécharger le plan', downloadTitle: 'Enregistrer sous {filename}.', savedBtn: 'Enregistré', saveFailBtn: 'Échec', downloadBtn: 'Télécharger',
        plansTitle: 'Plans soumis', plansCount: '{count}', plansEmpty: 'Les plans créés avec /plan apparaîtront ici.',
        chipLabelBase: 'Plan {done}/{total}', chipLive: ', en cours', chipStopped: ', en pause · prêt à reprendre',
        chipTitle: 'Progression du plan', chipNote: 'Heures, tours passés et plans sont dans l’onglet « Plan » du menu ….',
        scrollNavLabel: 'Navigation dans le document', scrollTopLabel: 'Aller en haut', scrollBottomLabel: 'Aller en bas',
      },
      de: {
        tabTitle: 'Plan', untitledPlan: 'Plan ohne Titel',
        statusCompleted: 'Erledigt', statusInProgress: 'In Arbeit', statusPending: 'Ausstehend',
        summaryJoin: ' · ', summaryCount: '{label} {n}',
        durSec: '{n} s', durMin: '{m} Min.', durMinSec: '{m} Min. {s} s', durHour: '{h} Std.', durHourMin: '{h} Std. {m} Min.',
        resumeInProgressTag: ' (während Ausführung gestoppt)', resumeMore: '- +{n} weitere',
        resumeHeader: 'Bitte die verbleibenden Aufgaben ab dem Stopppunkt fortsetzen.',
        resumeSent: 'Fortsetzungsanfrage gesendet.',
        resumeInserted: 'Anfrage an deinen Entwurf angehängt. Bitte prüfen und selbst senden.',
        resumeFailed: 'Konnte gerade nicht gesendet werden. Später erneut versuchen.',
        transDone: '‚{name}‘ erledigt', transStarted: '‚{name}‘ gestartet',
        progressLabel: 'Aufgabenfortschritt', progressValue: '{done} von {total} erledigt',
        mdTaskDone: 'Erledigt: ', mdTaskPending: 'Offen: ', mdCodeLang: '{lang}-Code', mdCode: 'Code', mdTable: 'Tabelle',
        itemPaused: 'Pausiert', itemElapsed: '{dur}',
        detailStart: 'Start', detailDone: 'Ende', detailTook: 'Dauer', detailNotStarted: 'Noch nicht gestartet.', detailInspect: 'Im Ablauf ansehen',
        resumeErrMsg: 'Mit Fehler gestoppt. {count} Aufgaben können fortgesetzt werden.',
        resumeStopMsg: 'Mit {count} offenen Aufgaben gestoppt.',
        resumeBtnTitle: 'Sendet eine Anfrage zum Fortsetzen. Bei Entwurf wird nur angehängt.',
        resumeBtn: 'Fortsetzen',
        todoTitle: 'Aufgaben', doneRatio: '{done}/{total} erledigt', carriedBadge: 'Vorherige Runde',
        todoEmpty: 'Noch keine Aufgabenliste. Vom Agenten erstellte Aufgaben erscheinen hier.',
        pastTitle: 'Vergangene Aufgaben', pastTurns: '{count} Runden', prevList: 'Vorherige Liste', turnLabel: 'Runde {turn}',
        planNoTodos: 'Keine Aufgaben nach diesem Plan protokolliert.',
        planAllDone: 'Alle {total} Aufgaben nach diesem Plan erledigt. Häkchen passen nur zu fast gleichen Zeilen.',
        planPartialDone: '{done}/{total} erledigt · Häkchen passen nur zu fast gleichen Zeilen.',
        jumpNotFound: 'Stelle im Gespräch nicht gefunden.',
        planCopied: 'Gesamtes Plandokument kopiert.', planCopyFailed: 'Konnte nicht kopiert werden.',
        planSaved: '{filename} gespeichert.', planSaveFailed: 'Konnte nicht gespeichert werden.',
        planTodoMeta: 'Aufgaben {done}/{total}', planAllDoneBadge: 'Alle erledigt', latestBadge: 'Aktuell',
        jumpAria: 'Zur ersten Planstelle im Chat springen', jumpTitle: 'Springt im Chat dorthin, wo dieser Plan erschien.', jumpBtn: 'Im Chat ansehen',
        copyAria: 'Gesamten Plan kopieren', copyTitle: 'Gesamten Plan als Markdown kopieren.', copiedBtn: 'Kopiert', copyFailBtn: 'Fehler', copyBtn: 'Alles kopieren',
        downloadAria: 'Plan herunterladen', downloadTitle: 'Als {filename} speichern.', savedBtn: 'Gespeichert', saveFailBtn: 'Fehler', downloadBtn: 'Herunterladen',
        plansTitle: 'Eingereichte Pläne', plansCount: '{count}', plansEmpty: 'Mit /plan erstellte Pläne erscheinen hier.',
        chipLabelBase: 'Plan {done}/{total}', chipLive: ', läuft', chipStopped: ', pausiert · fortsetzbar',
        chipTitle: 'Planfortschritt', chipNote: 'Zeiten, frühere Runden und Pläne sind im Tab „Plan“ im Menü ….',
        scrollNavLabel: 'Dokumentnavigation', scrollTopLabel: 'Nach oben', scrollBottomLabel: 'Nach unten',
      },
      ru: {
        tabTitle: 'План', untitledPlan: 'План без названия',
        statusCompleted: 'Готово', statusInProgress: 'В работе', statusPending: 'Ожидает',
        summaryJoin: ' · ', summaryCount: '{label}: {n}',
        durSec: '{n} с', durMin: '{m} м', durMinSec: '{m} м {s} с', durHour: '{h} ч', durHourMin: '{h} ч {m} м',
        resumeInProgressTag: ' (остановлено в процессе)', resumeMore: '- и ещё {n}',
        resumeHeader: 'Пожалуйста, продолжите оставшиеся задачи с места остановки.',
        resumeSent: 'Запрос на продолжение отправлен.',
        resumeInserted: 'Текст добавлен к вашему черновику. Проверьте и отправьте вручную.',
        resumeFailed: 'Не удалось отправить сейчас. Попробуйте позже.',
        transDone: '«{name}» выполнено', transStarted: '«{name}» начато',
        progressLabel: 'Ход задач', progressValue: 'Выполнено {done} из {total}',
        mdTaskDone: 'Готово: ', mdTaskPending: 'Ожидает: ', mdCodeLang: 'Код {lang}', mdCode: 'Код', mdTable: 'Таблица',
        itemPaused: 'Пауза', itemElapsed: '{dur}',
        detailStart: 'Начало', detailDone: 'Конец', detailTook: 'Длительность', detailNotStarted: 'Ещё не начато.', detailInspect: 'Показать в ходе выполнения',
        resumeErrMsg: 'Остановлено из-за ошибки. Можно продолжить задач: {count}.',
        resumeStopMsg: 'Остановлено, осталось задач: {count}.',
        resumeBtnTitle: 'Отправить запрос на продолжение оставшихся задач. При наличии черновика добавит в поле ввода.',
        resumeBtn: 'Продолжить',
        todoTitle: 'Задачи', doneRatio: '{done}/{total} готово', carriedBadge: 'Из прошлого хода',
        todoEmpty: 'Списка задач пока нет. Задачи агента появятся здесь.',
        pastTitle: 'Прошлые задачи', pastTurns: 'Ходов: {count}', prevList: 'Предыдущий список', turnLabel: 'Ход {turn}',
        planNoTodos: 'После этого плана нет записей задач для отслеживания.',
        planAllDone: 'Все {total} задач по плану выполнены. Галочки ставятся по почти точному совпадению строк.',
        planPartialDone: 'Выполнено {done}/{total} · Галочки ставятся по почти точному совпадению строк.',
        jumpNotFound: 'Не удалось найти место в диалоге.',
        planCopied: 'Весь документ плана скопирован.', planCopyFailed: 'Не удалось скопировать план.',
        planSaved: 'Файл {filename} сохранён.', planSaveFailed: 'Не удалось сохранить план.',
        planTodoMeta: 'Задач {done}/{total}', planAllDoneBadge: 'Всё готово', latestBadge: 'Последний',
        jumpAria: 'Перейти к началу плана в чате', jumpTitle: 'Перейти туда, где план появился в чате.', jumpBtn: 'Показать в чате',
        copyAria: 'Копировать весь план', copyTitle: 'Копировать весь план как Markdown.', copiedBtn: 'Скопировано', copyFailBtn: 'Ошибка', copyBtn: 'Копировать всё',
        downloadAria: 'Скачать план', downloadTitle: 'Сохранить как {filename}.', savedBtn: 'Сохранено', saveFailBtn: 'Ошибка', downloadBtn: 'Скачать',
        plansTitle: 'Отправленные планы', plansCount: '{count}', plansEmpty: 'Планы, созданные через /plan, появятся здесь.',
        chipLabelBase: 'План {done}/{total}', chipLive: ', выполняется', chipStopped: ', пауза · можно продолжить',
        chipTitle: 'Ход плана', chipNote: 'Время, прошлые ходы и планы находятся во вкладке «План» в меню ….',
        scrollNavLabel: 'Навигация по документу', scrollTopLabel: 'Вверх', scrollBottomLabel: 'Вниз',
      },
      pt: {
        tabTitle: 'Plano', untitledPlan: 'Plano sem título',
        statusCompleted: 'Concluído', statusInProgress: 'Em andamento', statusPending: 'Pendente',
        summaryJoin: ' · ', summaryCount: '{label}: {n}',
        durSec: '{n}s', durMin: '{m}m', durMinSec: '{m}m {s}s', durHour: '{h}h', durHourMin: '{h}h {m}m',
        resumeInProgressTag: ' (parado em andamento)', resumeMore: '- +{n} mais',
        resumeHeader: 'Continue as tarefas restantes de onde parou.',
        resumeSent: 'Pedido de continuação enviado.',
        resumeInserted: 'Pedido adicionado ao seu rascunho. Revise e envie manualmente.',
        resumeFailed: 'Não foi possível enviar agora. Tente novamente em instantes.',
        transDone: '\'{name}\' concluído', transStarted: '\'{name}\' iniciado',
        progressLabel: 'Progresso das tarefas', progressValue: '{done} de {total} concluídas',
        mdTaskDone: 'Concluído: ', mdTaskPending: 'Pendente: ', mdCodeLang: 'Código {lang}', mdCode: 'Código', mdTable: 'Tabela',
        itemPaused: 'Pausado', itemElapsed: '{dur}',
        detailStart: 'Início', detailDone: 'Fim', detailTook: 'Duração', detailNotStarted: 'Ainda não iniciado.', detailInspect: 'Ver no fluxo de execução',
        resumeErrMsg: 'Parou com erro. {count} tarefas restantes podem ser retomadas.',
        resumeStopMsg: 'Parou com {count} tarefas restantes.',
        resumeBtnTitle: 'Envia pedido para continuar. Se houver rascunho, apenas anexa ao texto.',
        resumeBtn: 'Continuar',
        todoTitle: 'Tarefas', doneRatio: '{done}/{total} concluídas', carriedBadge: 'Turno anterior',
        todoEmpty: 'Sem lista de tarefas ainda. Tarefas definidas pelo agente aparecerão aqui.',
        pastTitle: 'Tarefas anteriores', pastTurns: '{count} turnos', prevList: 'Lista anterior', turnLabel: 'Turno {turn}',
        planNoTodos: 'Não há registro de tarefas após este plano.',
        planAllDone: 'Todas as {total} tarefas após este plano foram concluídas. Marcações exigem linhas quase idênticas.',
        planPartialDone: '{done}/{total} concluídas · Marcações exigem linhas quase idênticas.',
        jumpNotFound: 'Não foi possível localizar na conversa.',
        planCopied: 'Documento completo copiado.', planCopyFailed: 'Não foi possível copiar o documento.',
        planSaved: '{filename} salvo.', planSaveFailed: 'Não foi possível salvar o documento.',
        planTodoMeta: 'Tarefas {done}/{total}', planAllDoneBadge: 'Tudo concluído', latestBadge: 'Mais recente',
        jumpAria: 'Ir para a primeira aparição no chat', jumpTitle: 'Ir para onde este plano apareceu primeiro no chat.', jumpBtn: 'Ver no chat',
        copyAria: 'Copiar documento do plano', copyTitle: 'Copiar todo o documento do plano em Markdown.', copiedBtn: 'Copiado', copyFailBtn: 'Falhou', copyBtn: 'Copiar tudo',
        downloadAria: 'Baixar documento do plano', downloadTitle: 'Salvar como {filename}.', savedBtn: 'Salvo', saveFailBtn: 'Falhou', downloadBtn: 'Baixar',
        plansTitle: 'Planos enviados', plansCount: '{count}', plansEmpty: 'Planos criados com /plan aparecerão aqui.',
        chipLabelBase: 'Plano {done}/{total}', chipLive: ', em andamento', chipStopped: ', pausado · pronto para continuar',
        chipTitle: 'Progresso do plano', chipNote: 'Horários, turnos anteriores e planos estão na aba ‘Plano’ no menu ….',
        scrollNavLabel: 'Navegação do documento', scrollTopLabel: 'Ir para o topo', scrollBottomLabel: 'Ir para o fim',
      },
    }
    
    function dpvMsg(locale, key, params) {
      const lang = normalizeDpvLocale(locale)
      const dict = DPV_MESSAGES[lang] ?? DPV_MESSAGES.en
      let text = dict[key] ?? DPV_MESSAGES.en[key] ?? key
      if (params) {
        for (const [k, v] of Object.entries(params)) text = text.replaceAll(`{${k}}`, String(v ?? ''))
      }
      return text
    }
    
    const UNTITLED_PLAN = DPV_MESSAGES.ko.untitledPlan
    
    const PLAN_EVENT_TYPES = new Set(['tool/call', 'tool/ptc-dispatch-start', 'tool/ptc-dispatch'])
    
    function isRecord(value) {
      return typeof value === 'object' && value !== null && !Array.isArray(value)
    }
    
    function submittedPlanOf(event) {
      if (!isRecord(event) || !PLAN_EVENT_TYPES.has(event.type)) return undefined
      const data = event.data
      if (!isRecord(data) || data.name !== 'exit_plan_mode') return undefined
      const callId = event.type === 'tool/call' ? data.callId : data.subCallId
      if (typeof callId !== 'string' || callId === '') return undefined
      let args = data.arguments
      if (typeof args === 'string') {
        try { args = JSON.parse(args) } catch { return undefined }
      }
      if (!isRecord(args) || typeof args.plan !== 'string' || args.plan.trim() === '') return undefined
      const markdown = args.plan
      const heading = /^#{1,6}\s+(\S[^\r\n]*)/m.exec(markdown.trim())?.[1]?.trim()
      return { callId, title: heading || UNTITLED_PLAN, markdown, seq: typeof event.seq === 'number' ? event.seq : 0 }
    }
    
    function matchPlanEvent(event) {
      const plan = submittedPlanOf(event)
      if (plan === undefined) return null
      return { id: plan.callId, role: event.type === 'tool/ptc-dispatch' ? 'update' : 'start' }
    }
    
    function planNodeOf(context) {
      const data = context.state
      if (data === undefined || data === null) return null
      return { key: context.key, kind: PLAN_KIND, id: context.id, target: VIEW_ID, data }
    }
    
    const TODO_STATUS = {
      completed: { label: '완료' },
      in_progress: { label: '진행 중' },
      pending: { label: '대기' },
    }
    
    const TODO_STATUS_KEYS = {
      completed: 'statusCompleted',
      in_progress: 'statusInProgress',
      pending: 'statusPending',
    }
    
    function todoStatusLabel(status, locale = 'ko') {
      const key = TODO_STATUS_KEYS[status] ?? 'statusPending'
      return dpvMsg(locale, key)
    }
    
    function todoItems(value) {
      if (!Array.isArray(value)) return []
      return value
        .filter(item => isRecord(item) && typeof item.content === 'string' && item.content.trim() !== '')
        .map(item => ({ content: item.content, status: item.status in TODO_STATUS ? item.status : 'pending' }))
    }
    
    function todoSummary(items, locale = 'ko') {
      const count = status => items.filter(item => item.status === status).length
      return ['completed', 'in_progress', 'pending']
        .map(status => [todoStatusLabel(status, locale), count(status)])
        .filter(([, n]) => n > 0)
        .map(([label, n]) => dpvMsg(locale, 'summaryCount', { label, n }))
        .join(dpvMsg(locale, 'summaryJoin'))
    }
    
    const HISTORY_KIND = 'dsh-plan-view.todos'
    const HISTORY_ID = 'history'
    const EMPTY_FOLD = Object.freeze({ pendingCallId: undefined, writes: Object.freeze([]) })
    const EMPTY_HISTORY = Object.freeze({ current: null, past: Object.freeze([]) })
    
    function todoCallIdOf(event) {
      if (event === null || typeof event !== 'object') return undefined
      const data = event.data
      if (data === null || typeof data !== 'object' || data.name !== 'todo_write') return undefined
      const id = event.type === 'tool/call' ? data.callId
        : event.type === 'tool/ptc-dispatch-start' ? data.subCallId : undefined
      return typeof id === 'string' && id !== '' ? id : undefined
    }
    
    function matchTodoEvent(event) {
      if (event?.type === 'todo/write' && Array.isArray(event.data?.todos)) return { id: HISTORY_ID, role: 'start' }
      if (todoCallIdOf(event) !== undefined) return { id: HISTORY_ID, role: 'start' }
      return null
    }
    
    function turnOf(location) {
      const turn = location?.turn?.turn
      return typeof turn === 'number' ? turn : null
    }
    
    function foldTodoEvent(state, match) {
      const prev = state ?? EMPTY_FOLD
      const event = match.event
      const callId = todoCallIdOf(event)
      if (callId !== undefined) return prev.pendingCallId === callId ? prev : { ...prev, pendingCallId: callId }
      if (event?.type !== 'todo/write') return prev
      const seq = typeof event.seq === 'number' ? event.seq : 0
      const last = prev.writes[prev.writes.length - 1]
      if (last !== undefined && seq <= last.seq) return prev
      const write = {
        seq,
        time: typeof event.time === 'number' ? event.time : 0,
        turn: turnOf(match.location),
        callId: prev.pendingCallId,
        todos: todoItems(event.data.todos),
      }
      return { pendingCallId: undefined, writes: [...prev.writes, write] }
    }
    
    function summarize(group) {
      const items = group.items
      const done = items.filter(item => item.status === 'completed').length
      return { ...group, done, total: items.length }
    }
    
    function deriveHistory(writes) {
      if (!Array.isArray(writes) || writes.length === 0) return EMPTY_HISTORY
      const timing = new Map()
      const groups = []
      let group
      for (const write of writes) {
        if (group === undefined || group.turn !== write.turn) {
          group = { turn: write.turn, startedAt: write.time, endedAt: write.time, lastSeq: write.seq, items: [] }
          groups.push(group)
        }
        group.endedAt = write.time
        group.lastSeq = write.seq
        group.items = write.todos.map(todo => {
          const prev = timing.get(todo.content) ?? { content: todo.content, firstSeenAt: write.time }
          const next = { ...prev, status: todo.status }
          if (todo.status === 'in_progress' && next.startedAt === undefined) {
            next.startedAt = write.time
            next.startCallId = write.callId
          }
          if (todo.status === 'completed' && next.completedAt === undefined) {
            next.completedAt = write.time
            next.doneCallId = write.callId
          }
          if (todo.status !== 'completed' && next.completedAt !== undefined) {
            next.completedAt = undefined
            next.doneCallId = undefined
          }
          timing.set(todo.content, next)
          return next
        })
      }
      const summarized = groups.map(summarize)
      return { current: summarized[summarized.length - 1], past: summarized.slice(0, -1).reverse() }
    }
    
    function currentTodos(history, projection) {
      if (history?.current) return { ...history.current, carried: projection === null }
      const items = todoItems(projection)
      if (items.length === 0) return null
      const done = items.filter(item => item.status === 'completed').length
      return { turn: null, items, done, total: items.length, carried: false }
    }
    
    function todosAfter(writes, seq, until) {
      const end = until ?? Infinity
      const latest = new Map()
      for (const write of writes ?? []) {
        if (write.seq <= seq || write.seq >= end) continue
        for (const todo of write.todos) latest.set(todo.content, todo.status)
      }
      return [...latest].map(([content, status]) => ({ content, status }))
    }
    
    function itemElapsed(item, now) {
      if (item.startedAt === undefined) return undefined
      const end = item.completedAt ?? now
      return end >= item.startedAt ? end - item.startedAt : undefined
    }
    
    function formatDuration(ms, locale = 'ko') {
      if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) return ''
      const total = Math.floor(ms / 1000)
      if (total < 60) return dpvMsg(locale, 'durSec', { n: total })
      const minutes = Math.floor(total / 60)
      if (minutes < 60) {
        const seconds = total % 60
        return seconds === 0 ? dpvMsg(locale, 'durMin', { m: minutes }) : dpvMsg(locale, 'durMinSec', { m: minutes, s: seconds })
      }
      const hours = Math.floor(minutes / 60)
      const rest = minutes % 60
      return rest === 0 ? dpvMsg(locale, 'durHour', { h: hours }) : dpvMsg(locale, 'durHourMin', { h: hours, m: rest })
    }
    
    function formatClock(time, locale = 'ko') {
      if (typeof time !== 'number' || time <= 0) return ''
      const tag = DPV_INTL[normalizeDpvLocale(locale)] ?? 'en-US'
      return new Date(time).toLocaleTimeString(tag, { hour: 'numeric', minute: '2-digit' })
    }
    
    const MATCH_THRESHOLD = 0.5
    const LIST_LINE = /^(\s*)([-*+]|\d+[.)])\s+(?:\[([ xX])\]\s+)?(\S.*)$/
    const FENCE = /^\s*(```|~~~)/
    
    function normalizeStep(text) {
      return String(text)
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/[`*_~]/g, '')
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim()
        .toLowerCase()
    }
    
    function bigrams(text) {
      const compact = text.replace(/\s+/g, '')
      const counts = new Map()
      for (let i = 0; i < compact.length - 1; i++) {
        const pair = compact.slice(i, i + 2)
        counts.set(pair, (counts.get(pair) ?? 0) + 1)
      }
      return { counts, size: Math.max(compact.length - 1, 0), compact }
    }
    
    function similarity(a, b) {
      const x = bigrams(normalizeStep(a))
      const y = bigrams(normalizeStep(b))
      if (x.compact === '' || y.compact === '') return 0
      if (x.compact === y.compact) return 1
      let shared = 0
      for (const [pair, n] of x.counts) shared += Math.min(n, y.counts.get(pair) ?? 0)
      const dice = x.size + y.size === 0 ? 0 : (2 * shared) / (x.size + y.size)
      const [short, long] = x.compact.length <= y.compact.length ? [x.compact, y.compact] : [y.compact, x.compact]
      return short.length >= 4 && long.includes(short) ? Math.max(dice, 0.75) : dice
    }
    
    function planSteps(markdown) {
      const steps = []
      let fenced = false
      String(markdown).split('\n').forEach((line, index) => {
        if (FENCE.test(line)) { fenced = !fenced; return }
        if (fenced) return
        const found = LIST_LINE.exec(line)
        if (found === null) return
        steps.push({ index, indent: found[1], marker: found[2], checked: found[3], text: found[4] })
      })
      return steps
    }
    
    function checkPlanMarkdown(markdown, todos) {
      const steps = planSteps(markdown)
      const pairs = []
      steps.forEach((step, s) => (todos ?? []).forEach((todo, t) => {
        const score = similarity(step.text, todo.content)
        if (score >= MATCH_THRESHOLD) pairs.push({ s, t, score })
      }))
      pairs.sort((a, b) => b.score - a.score || a.s - b.s)
      const stepUsed = new Map()
      const todoUsed = new Set()
      for (const pair of pairs) {
        if (stepUsed.has(pair.s) || todoUsed.has(pair.t)) continue
        stepUsed.set(pair.s, todos[pair.t])
        todoUsed.add(pair.t)
      }
      if (stepUsed.size === 0) return { markdown, matched: 0, done: 0 }
      const lines = String(markdown).split('\n')
      let done = 0
      for (const [s, todo] of stepUsed) {
        const step = steps[s]
        const isDone = todo.status === 'completed'
        if (isDone) done++
        lines[step.index] = `${step.indent}${step.marker} [${isDone ? 'x' : ' '}] ${step.text}`
      }
      return { markdown: lines.join('\n'), matched: stepUsed.size, done }
    }
    
    const EMPTY_SNAPSHOT = Object.freeze({
      plans: Object.freeze([]), writes: EMPTY_FOLD.writes, history: EMPTY_HISTORY,
    })
    
    function historyNodeOf(context) {
      const writes = context.state?.writes
      if (!Array.isArray(writes) || writes.length === 0) return null
      return { key: context.key, kind: HISTORY_KIND, id: context.id, target: VIEW_ID, data: writes }
    }
    
    function createViewBuilder() {
      let plans = new Map()
      let writes = EMPTY_FOLD.writes
      let snapshot = EMPTY_SNAPSHOT
      const publish = () => {
        const list = [...plans.values()].sort((a, b) => b.seq - a.seq)
        snapshot = list.length === 0 && writes.length === 0
          ? EMPTY_SNAPSHOT
          : { plans: list, writes, history: deriveHistory(writes) }
        return snapshot
      }
      const take = (node) => {
        if (node.kind === PLAN_KIND) {
          if (plans.get(node.key) === node.data) return false
          plans.set(node.key, node.data)
          return true
        }
        if (node.kind === HISTORY_KIND) {
          if (writes === node.data) return false
          writes = node.data
          return true
        }
        return false
      }
      return {
        empty: EMPTY_SNAPSHOT,
        replace({ nodes }) {
          plans = new Map()
          writes = EMPTY_FOLD.writes
          for (const node of nodes) take(node)
          return publish()
        },
        apply({ upserts }) {
          let changed = false
          for (const node of upserts) changed = take(node) || changed
          return changed ? publish() : snapshot
        },
      }
    }
    
    const RESUME_LIST_MAX = 5
    
    function remainingTodos(list) {
      return (list?.items ?? []).filter(item => item.status !== 'completed')
    }
    
    function resumeStateOf({ list, running, phase, pending, subagent, lastError, canSend }) {
      if (!canSend || running || subagent) return null
      if (phase !== undefined && phase !== 'plain') return null
      if (pending > 0) return null
      const remaining = remainingTodos(list)
      if (remaining.length === 0) return null
      return { remaining, reason: typeof lastError === 'string' && lastError.trim() !== '' ? 'error' : 'stopped' }
    }
    
    function resumePromptOf(remaining, locale = 'ko') {
      const ordered = [
        ...remaining.filter(item => item.status === 'in_progress'),
        ...remaining.filter(item => item.status !== 'in_progress'),
      ]
      const shown = ordered.slice(0, RESUME_LIST_MAX)
      const inProgTag = dpvMsg(locale, 'resumeInProgressTag')
      const lines = shown.map(item => `- ${item.content}${item.status === 'in_progress' ? inProgTag : ''}`)
      if (ordered.length > shown.length) lines.push(dpvMsg(locale, 'resumeMore', { n: ordered.length - shown.length }))
      return [dpvMsg(locale, 'resumeHeader'), ...lines].join('\n')
    }
    
    function sendResume(actions, hasDraft, text) {
      if (!actions) return 'failed'
      try {
        if (!hasDraft) {
          actions.setDraft(text)
          actions.submit()
          return 'sent'
        }
        return actions.insertText(`\n${text}`, actions.captureInsertion()) ? 'inserted' : 'failed'
      } catch (_error) {
        return 'failed'
      }
    }
    
    const RESUME_RESULT_TEXT = {
      sent: '이어서 진행해 달라고 보냈어요.',
      inserted: '입력창에 쓰던 글이 있어 요청을 덧붙이기만 했어요. 확인하고 직접 보내 주세요.',
      failed: '지금은 보내지 못했어요. 잠시 뒤 다시 눌러 주세요.',
    }
    
    function resumeResultText(result, locale = 'ko') {
      const keys = { sent: 'resumeSent', inserted: 'resumeInserted', failed: 'resumeFailed' }
      return dpvMsg(locale, keys[result] ?? 'resumeFailed')
    }
    
    const DEFAULT_STEM = 'plan'
    
    function planFilenameOf(title, fallback = DEFAULT_STEM) {
      const raw = String(title ?? '').trim()
      if (raw === '' || raw === UNTITLED_PLAN) return `${fallback}.md`
      const cleaned = raw
        .replace(/[`*_~[\]()]/g, '')
        .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^[-.]+|[-.]+$/g, '')
        .slice(0, 60)
        .replace(/^[-.]+|[-.]+$/g, '')
      return `${cleaned || fallback}.md`
    }
    
    async function copyPlanMarkdown(markdown, deps = {}) {
      const text = String(markdown ?? '')
      const nav = deps.navigator ?? (typeof navigator !== 'undefined' ? navigator : undefined)
      if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
        try {
          await nav.clipboard.writeText(text)
          return true
        } catch {
          // 클립보드 권한이 막힌 환경(file:// 등)이면 아래 폴백을 시도한다.
        }
      }
      const doc = deps.document ?? (typeof document !== 'undefined' ? document : undefined)
      if (!doc || typeof doc.createElement !== 'function' || typeof doc.execCommand !== 'function' || !doc.body) {
        return false
      }
      const area = doc.createElement('textarea')
      area.value = text
      area.setAttribute?.('readonly', '')
      if (area.style) {
        area.style.position = 'fixed'
        area.style.top = '-9999px'
        area.style.opacity = '0'
      }
      doc.body.appendChild(area)
      try {
        area.focus?.()
        area.select?.()
        return doc.execCommand('copy') === true
      } catch {
        return false
      } finally {
        area.remove?.()
      }
    }
    
    function downloadPlanMarkdown(markdown, title, deps = {}) {
      const filename = planFilenameOf(title)
      const doc = deps.document ?? (typeof document !== 'undefined' ? document : undefined)
      const urlApi = deps.URL ?? (typeof URL !== 'undefined' ? URL : undefined)
      const BlobCtor = deps.Blob ?? (typeof Blob !== 'undefined' ? Blob : undefined)
      const schedule = deps.setTimeout ?? (typeof setTimeout !== 'undefined' ? setTimeout : undefined)
      if (!doc || typeof doc.createElement !== 'function' || !doc.body || !urlApi || typeof urlApi.createObjectURL !== 'function' || typeof BlobCtor !== 'function') {
        return { ok: false, filename }
      }
      try {
        const blob = new BlobCtor([String(markdown ?? '')], { type: 'text/markdown;charset=utf-8' })
        const href = urlApi.createObjectURL(blob)
        const link = doc.createElement('a')
        link.href = href
        link.download = filename
        doc.body.appendChild(link)
        try {
          link.click()
        } finally {
          link.remove?.()
          if (typeof urlApi.revokeObjectURL === 'function') {
            if (typeof schedule === 'function') schedule(() => urlApi.revokeObjectURL(href), 1000)
            else urlApi.revokeObjectURL(href)
          }
        }
        return { ok: true, filename }
      } catch {
        return { ok: false, filename }
      }
    }
    
    const DPV_JUMP_ARRIVED_ATTR = 'data-dpv-plan-arrived'
    const DPV_JUMP_MARK_MS = 1800
    const DPV_JUMP_POLL_MS = 40
    const DPV_JUMP_MAX_WAIT_MS = 640
    
    function dpvEscapeAttrValue(value) {
      return String(value ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    }
    
    function dpvFindPlanTargetInChat(doc, { callId, turn } = {}) {
      if (!doc || typeof doc.querySelector !== 'function') return null
      if (callId !== undefined && callId !== null && String(callId) !== '') {
        const exact = doc.querySelector(`[data-plan-card="${dpvEscapeAttrValue(callId)}"]`)
        if (exact) return exact
      }
      if (turn !== undefined && turn !== null && String(turn) !== '') {
        const tail = doc.querySelector(`[data-turn-tail="${dpvEscapeAttrValue(turn)}"]`)
        if (tail) return tail
      }
      return null
    }
    
    function dpvHighlightLandedTarget(target, win) {
      if (!target || typeof target.setAttribute !== 'function') return
      target.setAttribute(DPV_JUMP_ARRIVED_ATTR, '')
      const clear = win?.setTimeout ?? (typeof setTimeout !== 'undefined' ? setTimeout : null)
      if (typeof clear === 'function') {
        clear(() => {
          try { target.removeAttribute?.(DPV_JUMP_ARRIVED_ATTR) } catch {}
        }, DPV_JUMP_MARK_MS)
      }
    }
    
    function dpvScrollBehaviorOf(win) {
      return win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'auto' : 'smooth'
    }
    
    function dpvFocusAndScroll(target, win) {
      if (!target) return
      const behavior = dpvScrollBehaviorOf(win)
      if (typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ block: 'center', inline: 'nearest', behavior })
      }
      if (typeof target.focus === 'function') {
        try { target.focus({ preventScroll: true }) } catch {}
      }
    }
    
    function dpvJumpToPlanOrigin({ callId, turn, openView, inspectCall }, win = typeof window !== 'undefined' ? window : undefined) {
      if (typeof openView !== 'function') {
        if (typeof inspectCall === 'function' && callId !== undefined && callId !== null && String(callId) !== '') {
          inspectCall(callId)
          return { ok: true, mode: 'inspect' }
        }
        return { ok: false, mode: 'none' }
      }
    
      openView('chat', '')
    
      const doc = win?.document
      if (!doc) return { ok: true, mode: 'chat' }
    
      const schedule = win?.setTimeout ?? (typeof setTimeout !== 'undefined' ? setTimeout : null)
      if (typeof schedule !== 'function') {
        const immediate = dpvFindPlanTargetInChat(doc, { callId, turn })
        if (immediate) {
          dpvFocusAndScroll(immediate, win)
          dpvHighlightLandedTarget(immediate, win)
        }
        return { ok: true, mode: 'chat' }
      }
    
      let elapsed = 0
      let settled = false
    
      const attempt = () => {
        if (settled) return
        const target = dpvFindPlanTargetInChat(doc, { callId, turn })
        if (target) {
          settled = true
          dpvFocusAndScroll(target, win)
          dpvHighlightLandedTarget(target, win)
          // ChatView가 탭 복귀 직후 스크롤 복원(restore)을 한 박자 늦게 실행하는 경우를 대비해 한 번 더 보정한다.
          schedule(() => {
            if (target.isConnected !== false) dpvFocusAndScroll(target, win)
          }, 120)
          return
        }
        elapsed += DPV_JUMP_POLL_MS
        if (elapsed <= DPV_JUMP_MAX_WAIT_MS) {
          schedule(attempt, DPV_JUMP_POLL_MS)
        }
      }
    
      // 탭 전환 커밋과 ChatView의 초기 스크롤 복원 이후에 탐색을 시작한다.
      schedule(attempt, DPV_JUMP_POLL_MS)
      return { ok: true, mode: 'chat' }
    }
    
    const DPV_SCROLL_STORAGE_KEY = 'dsh-markdown:options'
    const DPV_SCROLL_OPTIONS_EVENT = 'dsh-markdown:options-changed'
    const DPV_SCROLL_ATTR = 'data-dpv-scroll-nav'
    const DPV_SCROLL_EDGE = 80
    const DPV_SCROLL_MIN_RANGE = 160
    const DPV_SCROLL_DESKTOP_HIDE_MS = 2200
    const DPV_SCROLL_MOBILE_HIDE_MS = 1400
    const DPV_SCROLL_MOBILE_DISTANCE = 24
    const DPV_SCROLL_DELTA = 6
    
    const DPV_SCROLL_OVERFLOW = new Set(['auto', 'scroll', 'overlay'])
    const DPV_SCROLL_ICON_UP = '<svg class="dpv-scroll-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>'
    const DPV_SCROLL_ICON_DOWN = '<svg class="dpv-scroll-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>'
    
    function dpvNormalizeScrollMode(value) {
      if (value === 'off' || value === 'auto' || value === 'always') return value
      if (value === false) return 'off'
      return 'auto'
    }
    
    function dpvReadScrollMode(win) {
      try {
        const raw = win?.localStorage?.getItem?.(DPV_SCROLL_STORAGE_KEY)
        if (!raw) return 'auto'
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return dpvNormalizeScrollMode(parsed.scrollNav)
        }
        return 'auto'
      } catch {
        return 'auto'
      }
    }
    
    function dpvFindScrollHost(rootEl, doc, win) {
      if (!rootEl || !doc) return null
      for (let cur = rootEl.parentElement; cur && cur.nodeType === 1; cur = cur.parentElement) {
        if (cur === doc.body || cur === doc.documentElement) {
          const scroller = doc.scrollingElement || doc.documentElement || doc.body
          return scroller ? { scroller, isRoot: true } : null
        }
        const overflowY = win?.getComputedStyle?.(cur)?.overflowY || cur.style?.overflowY || ''
        if (DPV_SCROLL_OVERFLOW.has(overflowY)) return { scroller: cur, isRoot: false }
      }
      const fallback = doc.scrollingElement || doc.documentElement || doc.body
      return fallback ? { scroller: fallback, isRoot: true } : null
    }
    
    function dpvComputeScrollState({
      scrollTop = 0,
      scrollHeight = 0,
      clientHeight = 0,
      lastScrollTop = 0,
      scrollDirection = null,
      mobileAccumulatedDelta = 0,
    }) {
      const maxScroll = Math.max(0, scrollHeight - clientHeight)
      const isScrollable = maxScroll > DPV_SCROLL_MIN_RANGE
      const delta = scrollTop - lastScrollTop
      let nextDirection = scrollDirection
      let nextLastScrollTop = lastScrollTop
      let nextMobileAccumulatedDelta = mobileAccumulatedDelta
    
      if (Math.abs(delta) >= DPV_SCROLL_DELTA) {
        const dir = delta > 0 ? 'down' : 'up'
        if (nextDirection && nextDirection !== dir) nextMobileAccumulatedDelta = 0
        nextDirection = dir
        nextMobileAccumulatedDelta += Math.abs(delta)
        nextLastScrollTop = scrollTop
      }
    
      return {
        isScrollable,
        maxScroll,
        showUp: isScrollable && scrollTop > DPV_SCROLL_EDGE,
        showDown: isScrollable && scrollTop < maxScroll - DPV_SCROLL_EDGE,
        nextDirection,
        nextLastScrollTop,
        nextMobileAccumulatedDelta,
      }
    }
    
    function dpvComputeFabPlacement({
      isRoot = false,
      rect = null,
      viewportWidth = 0,
      viewportHeight = 0,
      fabWidth = 52,
      mobile = false,
    }) {
      if (isRoot) {
        if (mobile) {
          const left = Math.round(Math.max(8, (viewportWidth - fabWidth) / 2))
          return { visible: true, horizontal: true, left, right: null, bottom: 12 }
        }
        return { visible: true, horizontal: false, left: null, right: 24, bottom: 24 }
      }
      if (!rect) return { visible: false, horizontal: false, left: null, right: 16, bottom: 16 }
      const visLeft = Math.max(0, rect.left)
      const visRight = Math.min(viewportWidth, rect.right)
      const visTop = Math.max(0, rect.top)
      const visBottom = Math.min(viewportHeight, rect.bottom)
      const visW = visRight - visLeft
      const visH = visBottom - visTop
      if (visW < 120 || visH < 160) {
        return { visible: false, horizontal: false, left: null, right: 16, bottom: 16 }
      }
      if (mobile) {
        const rawLeft = visLeft + (visW - fabWidth) / 2
        const left = Math.round(Math.min(Math.max(8, rawLeft), Math.max(8, viewportWidth - fabWidth - 8)))
        const bottom = Math.round(Math.max(8, viewportHeight - visBottom + 12))
        return { visible: true, horizontal: true, left, right: null, bottom }
      }
      const inset = visW < 260 ? 10 : 16
      const right = Math.round(Math.max(8, viewportWidth - visRight + inset))
      const bottom = Math.round(Math.max(8, viewportHeight - visBottom + inset))
      return { visible: true, horizontal: false, left: null, right, bottom }
    }
    
    function dpvScrollMetricsOf(scroller, isRoot, doc, win) {
      if (isRoot) {
        const el = doc.scrollingElement || doc.documentElement || doc.body
        return {
          scrollTop: win.scrollY ?? el?.scrollTop ?? 0,
          clientHeight: win.innerHeight || doc.documentElement?.clientHeight || el?.clientHeight || 0,
          scrollHeight: Math.max(el?.scrollHeight || 0, doc.body?.scrollHeight || 0),
        }
      }
      return {
        scrollTop: scroller.scrollTop || 0,
        clientHeight: scroller.clientHeight || 0,
        scrollHeight: scroller.scrollHeight || 0,
      }
    }
    
    function dpvScrollTargetTo(scroller, top, behavior, isRoot, win) {
      if (isRoot) {
        if (typeof win.scrollTo === 'function') win.scrollTo({ top, behavior })
        else scroller.scrollTop = top
        return
      }
      if (typeof scroller.scrollTo === 'function') scroller.scrollTo({ top, behavior })
      else scroller.scrollTop = top
    }
    
    function dpvMountScrollNav(rootEl, win = typeof window !== 'undefined' ? window : undefined, getLocale) {
      const doc = win?.document
      if (!rootEl || !doc?.body) return () => {}
      const host = dpvFindScrollHost(rootEl, doc, win)
      if (!host) return () => {}
      const { scroller, isRoot } = host
      const activeLocale = () => {
        const picked = typeof getLocale === 'function' ? getLocale() : getLocale
        return picked || doc.documentElement?.lang || 'ko'
      }
    
      let mode = dpvReadScrollMode(win)
      let activeCleanup = null
    
      const startFab = () => {
        let rafId = 0
        let hideTimer = 0
        let isInteracting = false
        let scrollDirection = null
        let mobileAccumulatedDelta = 0
        let lastScrollTop = dpvScrollMetricsOf(scroller, isRoot, doc, win).scrollTop
        const lang = activeLocale()
    
        const fab = doc.createElement('div')
        fab.className = 'dpv-scroll-fab'
        fab.setAttribute(DPV_SCROLL_ATTR, '')
        fab.setAttribute('role', 'group')
        fab.setAttribute('aria-label', dpvMsg(lang, 'scrollNavLabel'))
    
        const topBtn = doc.createElement('button')
        topBtn.type = 'button'
        topBtn.className = 'dpv-scroll-btn dpv-scroll-btn--up'
        topBtn.setAttribute('data-dir', 'up')
        topBtn.setAttribute('aria-label', dpvMsg(lang, 'scrollTopLabel'))
        topBtn.title = dpvMsg(lang, 'scrollTopLabel')
        topBtn.innerHTML = DPV_SCROLL_ICON_UP
    
        const divider = doc.createElement('span')
        divider.className = 'dpv-scroll-divider'
        divider.setAttribute('aria-hidden', 'true')
    
        const bottomBtn = doc.createElement('button')
        bottomBtn.type = 'button'
        bottomBtn.className = 'dpv-scroll-btn dpv-scroll-btn--down'
        bottomBtn.setAttribute('data-dir', 'down')
        bottomBtn.setAttribute('aria-label', dpvMsg(lang, 'scrollBottomLabel'))
        bottomBtn.title = dpvMsg(lang, 'scrollBottomLabel')
        bottomBtn.innerHTML = DPV_SCROLL_ICON_DOWN
    
        fab.appendChild(topBtn)
        fab.appendChild(divider)
        fab.appendChild(bottomBtn)
        doc.body.appendChild(fab)
    
        const isMobile = () => (
          win.matchMedia?.('(max-width: 768px)')?.matches === true
          || win.matchMedia?.('(pointer: coarse)')?.matches === true
        )
    
        const isInputFocused = () => {
          const el = doc.activeElement
          return !!(el && typeof el.matches === 'function' && el.matches('input, textarea, select, [contenteditable="true"]'))
        }
    
        const scrollBehavior = () => (
          win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'auto' : 'smooth'
        )
    
        const hideFab = () => {
          win.clearTimeout(hideTimer)
          hideTimer = 0
          mobileAccumulatedDelta = 0
          fab.classList.remove('is-visible')
        }
    
        const scheduleAutoHide = () => {
          win.clearTimeout(hideTimer)
          if (mode === 'always' || isInteracting) return
          const delay = isMobile() ? DPV_SCROLL_MOBILE_HIDE_MS : DPV_SCROLL_DESKTOP_HIDE_MS
          hideTimer = win.setTimeout(() => {
            if (mode !== 'always' && !isInteracting) fab.classList.remove('is-visible')
          }, delay)
        }
    
        const sync = ({ reveal = false } = {}) => {
          rafId = 0
          if (!rootEl.isConnected || !scroller.isConnected) {
            hideFab()
            return
          }
          const mobile = isMobile()
          const metrics = dpvScrollMetricsOf(scroller, isRoot, doc, win)
          const state = dpvComputeScrollState({
            ...metrics,
            lastScrollTop,
            scrollDirection,
            mobileAccumulatedDelta,
          })
          scrollDirection = state.nextDirection
          lastScrollTop = state.nextLastScrollTop
          mobileAccumulatedDelta = state.nextMobileAccumulatedDelta
    
          if (!state.isScrollable || (mobile && isInputFocused()) || (!state.showUp && !state.showDown)) {
            hideFab()
            return
          }
    
          const viewportWidth = win.innerWidth || doc.documentElement?.clientWidth || 0
          const viewportHeight = win.innerHeight || doc.documentElement?.clientHeight || 0
          const rect = isRoot ? null : scroller.getBoundingClientRect?.()
          const placement = dpvComputeFabPlacement({
            isRoot,
            rect,
            viewportWidth,
            viewportHeight,
            fabWidth: fab.offsetWidth || (mobile ? 86 : 52),
            mobile,
          })
    
          if (!placement.visible) {
            hideFab()
            return
          }
    
          fab.setAttribute('data-layout', placement.horizontal ? 'horizontal' : 'vertical')
          fab.style.bottom = `${placement.bottom}px`
          if (placement.left !== null) {
            fab.style.left = `${placement.left}px`
            fab.style.right = 'auto'
          } else {
            fab.style.left = 'auto'
            fab.style.right = `${placement.right}px`
          }
    
          topBtn.hidden = !state.showUp
          bottomBtn.hidden = !state.showDown
          divider.hidden = !(state.showUp && state.showDown)
    
          topBtn.classList.toggle('is-active-dir', state.showUp && state.showDown && scrollDirection === 'up')
          bottomBtn.classList.toggle('is-active-dir', state.showUp && state.showDown && scrollDirection === 'down')
    
          if (mode === 'always') {
            win.clearTimeout(hideTimer)
            fab.classList.add('is-visible')
            return
          }
    
          if (reveal) {
            if (mobile && !fab.classList.contains('is-visible') && mobileAccumulatedDelta < DPV_SCROLL_MOBILE_DISTANCE) {
              return
            }
            fab.classList.add('is-visible')
            scheduleAutoHide()
          }
        }
    
        const scheduleSync = ({ reveal = false } = {}) => {
          if (rafId) return
          rafId = win.requestAnimationFrame(() => sync({ reveal }))
        }
    
        const scrollTarget = isRoot ? win : scroller
        const onScroll = () => scheduleSync({ reveal: true })
        const onResize = () => scheduleSync({ reveal: mode === 'always' })
    
        scrollTarget.addEventListener('scroll', onScroll, { passive: true })
        win.addEventListener('resize', onResize, { passive: true })
    
        let ro = null
        if (typeof win.ResizeObserver === 'function') {
          ro = new win.ResizeObserver(onResize)
          ro.observe(rootEl)
          if (scroller !== rootEl) ro.observe(scroller)
          if (doc.body && doc.body !== scroller && doc.body !== rootEl) ro.observe(doc.body)
        }
    
        const onTopClick = (e) => {
          e.preventDefault()
          e.stopPropagation()
          dpvScrollTargetTo(scroller, 0, scrollBehavior(), isRoot, win)
          if (mode === 'auto') {
            if (isMobile()) hideFab()
            else scheduleAutoHide()
          }
        }
        const onBottomClick = (e) => {
          e.preventDefault()
          e.stopPropagation()
          const { scrollHeight } = dpvScrollMetricsOf(scroller, isRoot, doc, win)
          dpvScrollTargetTo(scroller, scrollHeight, scrollBehavior(), isRoot, win)
          if (mode === 'auto') {
            if (isMobile()) hideFab()
            else scheduleAutoHide()
          }
        }
        const onPointerEnter = () => {
          if (isMobile()) return
          isInteracting = true
          win.clearTimeout(hideTimer)
        }
        const onPointerLeave = () => {
          if (isMobile()) return
          isInteracting = false
          if (mode === 'auto' && fab.classList.contains('is-visible')) scheduleAutoHide()
        }
        const onFocusIn = () => {
          isInteracting = true
          win.clearTimeout(hideTimer)
        }
        const onFocusOut = (e) => {
          if (fab.contains(e.relatedTarget)) return
          isInteracting = false
          if (mode === 'auto' && fab.classList.contains('is-visible')) scheduleAutoHide()
        }
        const onDocFocusIn = () => {
          if (isMobile() && isInputFocused()) hideFab()
        }
        const onDocPointerDown = (e) => {
          if (mode === 'auto' && isMobile() && fab.classList.contains('is-visible') && !fab.contains(e.target)) {
            hideFab()
          }
        }
    
        topBtn.addEventListener('click', onTopClick)
        bottomBtn.addEventListener('click', onBottomClick)
        fab.addEventListener('pointerenter', onPointerEnter)
        fab.addEventListener('pointerleave', onPointerLeave)
        fab.addEventListener('focusin', onFocusIn)
        fab.addEventListener('focusout', onFocusOut)
        doc.addEventListener('focusin', onDocFocusIn)
        doc.addEventListener('pointerdown', onDocPointerDown, { passive: true })
    
        sync({ reveal: mode === 'always' })
    
        return {
          refreshMode(nextMode) {
            if (nextMode === 'always') {
              win.clearTimeout(hideTimer)
              sync({ reveal: true })
            } else {
              hideFab()
            }
          },
          dispose() {
            if (rafId) win.cancelAnimationFrame(rafId)
            win.clearTimeout(hideTimer)
            ro?.disconnect()
            scrollTarget.removeEventListener('scroll', onScroll)
            win.removeEventListener('resize', onResize)
            topBtn.removeEventListener('click', onTopClick)
            bottomBtn.removeEventListener('click', onBottomClick)
            fab.removeEventListener('pointerenter', onPointerEnter)
            fab.removeEventListener('pointerleave', onPointerLeave)
            fab.removeEventListener('focusin', onFocusIn)
            fab.removeEventListener('focusout', onFocusOut)
            doc.removeEventListener('focusin', onDocFocusIn)
            doc.removeEventListener('pointerdown', onDocPointerDown)
            fab.remove()
          },
        }
      }
    
      const syncMode = (nextMode) => {
        mode = nextMode
        if (mode === 'off') {
          activeCleanup?.dispose()
          activeCleanup = null
          return
        }
        if (!activeCleanup) activeCleanup = startFab()
        else activeCleanup.refreshMode(mode)
      }
    
      syncMode(mode)
    
      const onStorage = (event) => {
        if (!event || event.key === null || event.key === DPV_SCROLL_STORAGE_KEY) {
          syncMode(dpvReadScrollMode(win))
        }
      }
      const onOptionsEvent = (event) => {
        const next = event?.detail?.scrollNav !== undefined
          ? dpvNormalizeScrollMode(event.detail.scrollNav)
          : dpvReadScrollMode(win)
        syncMode(next)
      }
    
      win.addEventListener('storage', onStorage)
      win.addEventListener(DPV_SCROLL_OPTIONS_EVENT, onOptionsEvent)
    
      return () => {
        win.removeEventListener('storage', onStorage)
        win.removeEventListener(DPV_SCROLL_OPTIONS_EVENT, onOptionsEvent)
        activeCleanup?.dispose()
        activeCleanup = null
      }
    }

    const NO_KEYS = new Set()
    const HIGHLIGHT_MS = 2500

    function createLocaleStore(fallback = 'ko') {
      let source = null
      const read = () => {
        const active = source?.getLocale?.()?.active
        const htmlLang = typeof document !== 'undefined' ? document.documentElement?.lang : ''
        return (active || htmlLang) ? normalizeDpvLocale(active || htmlLang, fallback) : fallback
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
    const tOf = locale => (key, params) => dpvMsg(locale, key, params)

    // ── 실시간 훅 ─────────────────────────────────────────────

    // 1초마다 지금 시각. active일 때만 돈다.
    function useNow(active) {
      const [now, setNow] = useState(() => Date.now())
      useEffect(() => {
        if (!active) return undefined
        setNow(Date.now())
        const timer = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(timer)
      }, [active])
      return now
    }

    // 실시간 갱신에서 완료로 바뀐 항목·새 항목을 잠깐 표시하고, 화면 읽기용 알림 문장을 만든다.
    // 처음 그릴 때는 아무것도 표시하지 않는다.
    function useTransitions(items, locale) {
      const seen = useRef(null)
      const timer = useRef(undefined)
      const [state, setState] = useState({ done: NO_KEYS, added: NO_KEYS, message: '' })
      const signature = items.map(item => `${item.status}\u0000${item.content}`).join('\u0001')
      useEffect(() => {
        const prev = seen.current
        const next = new Map(items.map(item => [item.content, item.status]))
        seen.current = next
        if (prev === null) return
        const done = []
        const added = []
        const started = []
        for (const [content, status] of next) {
          const before = prev.get(content)
          if (before === undefined) added.push(content)
          if (status === 'completed' && before !== undefined && before !== 'completed') done.push(content)
          if (status === 'in_progress' && before !== 'in_progress') started.push(content)
        }
        if (done.length + added.length + started.length === 0) return
        const message = [
          ...done.map(c => dpvMsg(locale, 'transDone', { name: c })),
          ...started.map(c => dpvMsg(locale, 'transStarted', { name: c })),
        ].join(', ')
        setState({ done: new Set(done), added: new Set(added), message })
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setState(s => ({ ...s, done: NO_KEYS, added: NO_KEYS })), HIGHLIGHT_MS)
      }, [signature])
      useEffect(() => () => clearTimeout(timer.current), [])
      return state
    }

    // ── 작은 부품 ─────────────────────────────────────────────

    function svg(props, ...children) {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, focusable: false, ...props }, ...children)
    }

    // 대기 = 빈 원, 진행 중 = 도는 호, 완료 = 채운 원 안의 체크.
    function TodoIcon({ status, live }) {
      if (status === 'completed') {
        return svg({ className: 'dpv-icon', 'data-status': status },
          h('circle', { cx: 8, cy: 8, r: 7, className: 'dpv-icon-fill' }),
          h('path', { d: 'M4.75 8.25l2.25 2.25 4.25-4.5', className: 'dpv-icon-check', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' }))
      }
      if (status === 'in_progress') {
        return svg({ className: 'dpv-icon', 'data-status': status },
          h('circle', { cx: 8, cy: 8, r: 6.25, className: 'dpv-icon-track', strokeWidth: 1.5 }),
          h('path', { d: 'M8 1.75a6.25 6.25 0 0 1 6.25 6.25', className: live ? 'dpv-icon-arc dpv-spin' : 'dpv-icon-arc', strokeWidth: 1.5, strokeLinecap: 'round' }))
      }
      return svg({ className: 'dpv-icon', 'data-status': 'pending' },
        h('circle', { cx: 8, cy: 8, r: 6.25, className: 'dpv-icon-ring', strokeWidth: 1.5 }))
    }

    function Chevron() {
      return svg({ className: 'dpv-chevron', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M6 4l4 4-4 4' }))
    }

    function PlayIcon() {
      return svg({ className: 'dpv-play', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round' },
        h('path', { d: 'M5 3.25v9.5L12.75 8z' }))
    }

    function CopyIcon() {
      return svg({ className: 'dpv-doc-icon', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('rect', { x: 6, y: 6, width: 8, height: 8, rx: 1.5 }),
        h('path', { d: 'M4 10H3.5A1.5 1.5 0 0 1 2 8.5v-5A1.5 1.5 0 0 1 3.5 2h5A1.5 1.5 0 0 1 10 3.5V4' }))
    }

    function DownloadIcon() {
      return svg({ className: 'dpv-doc-icon', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M8 2.25v7.5' }),
        h('path', { d: 'M5 7l3 3 3-3' }),
        h('path', { d: 'M2.5 11v1.5A1.5 1.5 0 0 0 4 14h8a1.5 1.5 0 0 0 1.5-1.5V11' }))
    }

    function CheckIcon() {
      return svg({ className: 'dpv-doc-icon', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M3.25 8.25l3 3 6.5-6.5' }))
    }

    function ChatJumpIcon() {
      return svg({ className: 'dpv-doc-icon', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M14 10a1.5 1.5 0 0 1-1.5 1.5H5.5L2.5 14V4A1.5 1.5 0 0 1 4 2.5h8.5A1.5 1.5 0 0 1 14 4z' }))
    }

    function ProgressBar({ done, total, t }) {
      const ratio = total === 0 ? 0 : done / total
      return h('div', {
        className: 'dpv-progress', role: 'progressbar', 'aria-label': t('progressLabel'),
        'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': done, 'aria-valuetext': t('progressValue', { total, done }),
      }, h('span', { className: 'dpv-progress-fill', style: { width: `${Math.round(ratio * 1000) / 10}%` } }))
    }

    // ── 계획 문서 마크다운 ─────────────────────────────────────
    // 문서에서 가장 얕은 제목을 h3로 맞춘다(탭 제목 h2 아래). 체크 항목은 할 일과 같은 아이콘으로 그린다.

    function renderInline(nodes, key = 'i') {
      return nodes.map((node, n) => {
        const k = `${key}.${n}`
        if (node.type === 'text') return node.value
        if (node.type === 'break') return h('br', { key: k })
        if (node.type === 'code') return h('code', { key: k, className: 'dpv-md-code' }, node.value)
        if (node.type === 'link') {
          return h('a', { key: k, className: 'dpv-md-link', href: node.href, target: '_blank', rel: 'noopener noreferrer' }, renderInline(node.children, k))
        }
        const tag = node.type === 'strong' ? 'strong' : node.type === 'em' ? 'em' : 'del'
        return h(tag, { key: k }, renderInline(node.children, k))
      })
    }

    function renderListItem(item, k, shift, t) {
      const body = renderBlocks(item.children, k, shift, t)
      if (item.checked === null) return h('li', { key: k, className: 'dpv-md-li' }, body)
      const status = item.checked ? 'completed' : 'pending'
      return h('li', { key: k, className: 'dpv-md-li dpv-md-task', 'data-status': status },
        h(TodoIcon, { status }),
        h('span', { className: 'dpv-sr' }, item.checked ? t('mdTaskDone') : t('mdTaskPending')),
        h('div', { className: 'dpv-md-task-body' }, body))
    }

    function renderBlock(block, k, shift, t) {
      switch (block.type) {
        case 'heading': {
          const level = Math.min(Math.max(block.level + shift, 3), 6)
          return h(`h${level}`, { key: k, className: `dpv-md-h dpv-md-h${Math.min(block.level, 4)}` }, renderInline(block.children, k))
        }
        case 'paragraph': return h('p', { key: k, className: 'dpv-md-p' }, renderInline(block.children, k))
        case 'rule': return h('hr', { key: k, className: 'dpv-md-rule' })
        case 'quote': return h('blockquote', { key: k, className: 'dpv-md-quote' }, renderBlocks(block.children, k, shift, t))
        case 'code':
          return h('pre', { key: k, className: 'dpv-md-pre', tabIndex: 0, 'aria-label': block.lang ? t('mdCodeLang', { lang: block.lang }) : t('mdCode') },
            h('code', null, block.text))
        case 'list': {
          const task = block.items.some(item => item.checked !== null)
          const props = { key: k, className: task ? 'dpv-md-list dpv-md-tasks' : 'dpv-md-list' }
          if (block.ordered && block.start !== 1) props.start = block.start
          return h(block.ordered ? 'ol' : 'ul', props, block.items.map((item, n) => renderListItem(item, `${k}.${n}`, shift, t)))
        }
        case 'table':
          return h('div', { key: k, className: 'dpv-md-table-wrap', tabIndex: 0, role: 'region', 'aria-label': t('mdTable') },
            h('table', { className: 'dpv-md-table' },
              h('thead', null, h('tr', null, block.head.map((cell, c) =>
                h('th', { key: c, scope: 'col', style: block.align[c] ? { textAlign: block.align[c] } : undefined }, renderInline(cell, `${k}h${c}`))))),
              h('tbody', null, block.rows.map((row, r) => h('tr', { key: r }, row.map((cell, c) =>
                h('td', { key: c, style: block.align[c] ? { textAlign: block.align[c] } : undefined }, renderInline(cell, `${k}r${r}c${c}`))))))))
        default: return null
      }
    }

    function renderBlocks(blocks, key, shift, t) {
      return blocks.map((block, n) => renderBlock(block, `${key}.${n}`, shift, t))
    }

    // 요약 줄에 이미 보이는 문서 첫 제목은 빼고 그린다.
    function Markdown({ text, title, t }) {
      const blocks = parseMarkdown(text)
      const first = blocks[0]
      const body = first?.type === 'heading' && plainText(first.children).trim() === String(title ?? '').trim() ? blocks.slice(1) : blocks
      const levels = body.filter(block => block.type === 'heading').map(block => block.level)
      const shift = levels.length === 0 ? 0 : 3 - Math.min(...levels)
      return h('div', { className: 'dpv-md' }, renderBlocks(body, 'b', shift, t))
    }

    // 항목 오른쪽 짧은 정보: 완료면 걸린 시간, 진행 중이면 경과 시간(세션이 멈췄으면 "멈춤").
    function itemMeta(item, now, running, locale, t) {
      const elapsed = itemElapsed(item, now)
      if (item.status === 'completed') return elapsed === undefined ? '' : formatDuration(elapsed, locale)
      if (item.status === 'in_progress') {
        if (!running) return t('itemPaused')
        return elapsed === undefined ? '' : t('itemElapsed', { dur: formatDuration(elapsed, locale) })
      }
      return ''
    }

    function TodoDetail({ id, item, now, inspectCall, locale, t }) {
      const elapsed = itemElapsed(item, now)
      const callId = item.doneCallId ?? item.startCallId
      const rows = [
        [t('detailStart'), formatClock(item.startedAt, locale)],
        [t('detailDone'), formatClock(item.completedAt, locale)],
        [t('detailTook'), elapsed === undefined ? '' : formatDuration(elapsed, locale)],
      ].filter(([, value]) => value !== '')
      return h('div', { className: 'dpv-detail', id },
        rows.length === 0
          ? h('p', { className: 'dpv-detail-empty' }, t('detailNotStarted'))
          : h('dl', { className: 'dpv-detail-list' }, rows.map(([term, value]) =>
            h('div', { key: term, className: 'dpv-detail-row' }, h('dt', null, term), h('dd', null, value)))),
        typeof inspectCall === 'function' && callId !== undefined
          ? h('button', { type: 'button', className: 'dpv-link', onClick: () => inspectCall(callId) }, t('detailInspect'))
          : null)
    }

    function TodoRow({ item, now, running, inspectCall, just, added, open, onToggle, locale, t }) {
      const detailId = useId()
      const meta = itemMeta(item, now, running, locale, t)
      const live = running && item.status === 'in_progress'
      return h('li', {
        className: 'dpv-todo', 'data-status': item.status,
        'data-just': just ? '' : undefined, 'data-added': added ? '' : undefined,
      },
      h('button', { type: 'button', className: 'dpv-todo-btn', 'aria-expanded': open, 'aria-controls': detailId, onClick: onToggle },
        h(TodoIcon, { status: item.status, live }),
        h('span', { className: 'dpv-todo-text' }, item.content, h('span', { className: 'dpv-sr' }, `, ${todoStatusLabel(item.status, locale)}`)),
        meta ? h('span', { className: 'dpv-todo-meta' }, meta) : null),
      open ? h(TodoDetail, { id: detailId, item, now, inspectCall, locale, t }) : null)
    }

    // 펼침 없는 줄(창·지난 턴용).
    function CompactRow({ item, now, running, locale }) {
      const t = tOf(locale)
      const meta = itemMeta(item, now, running, locale, t)
      return h('li', { className: 'dpv-todo dpv-todo-compact', 'data-status': item.status },
        h(TodoIcon, { status: item.status, live: running && item.status === 'in_progress' }),
        h('span', { className: 'dpv-todo-text' }, item.content, h('span', { className: 'dpv-sr' }, `, ${todoStatusLabel(item.status, locale)}`)),
        meta ? h('span', { className: 'dpv-todo-meta' }, meta) : null)
    }

    // ── 이어서 진행 ───────────────────────────────────────────
    // 남은 할 일이 있는데 세션이 멈췄으면 버튼을 보인다. 사람이 누를 때만 보내고,
    // 입력창에 쓰던 글이 있으면 지우지 않고 덧붙이기만 한다(src/resume.js).

    function useResume({ list, running, useSession, useInput, inputActions, locale }) {
      const pending = useSession(s => s?.pendingSubmissions?.length ?? 0)
      const subagent = useSession(s => s?.subagent != null)
      const lastError = useSession(s => s?.lastAgentError ?? null)
      // useInput은 DSH 세션 자리의 표준 속성이다. 없는 틀(미리 보기·시험)에서는 빈 입력창으로 본다.
      const phase = typeof useInput === 'function' ? useInput(s => s?.phase) : undefined
      const hasDraft = typeof useInput === 'function'
        ? useInput(s => String(s?.draft ?? '').trim() !== '' || (s?.attachmentIds?.length ?? 0) > 0)
        : false
      const [note, setNote] = useState('')
      const [busy, setBusy] = useState(false)
      const state = resumeStateOf({ list, running, phase, pending, subagent, lastError, canSend: inputActions != null })
      const signature = state === null ? '' : state.remaining.map(item => `${item.status}\u0000${item.content}`).join('\u0001')
      useEffect(() => {
        setBusy(false)
        if (running) setNote('')
      }, [running, signature])
      const send = () => {
        if (state === null || busy) return
        const result = sendResume(inputActions, hasDraft, resumePromptOf(state.remaining, locale))
        setNote(resumeResultText(result, locale))
        if (result === 'sent') setBusy(true)
      }
      return { state, note, busy, send }
    }

    function ResumeBar({ resume, compact, t }) {
      const { state, note, busy, send } = resume
      if (state === null) return null
      const count = state.remaining.length
      const message = state.reason === 'error'
        ? t('resumeErrMsg', { count })
        : t('resumeStopMsg', { count })
      return h('div', { className: 'dpv-resume', 'data-compact': compact ? '' : undefined, 'data-reason': state.reason },
        h('div', { className: 'dpv-resume-row' },
          h('p', { className: 'dpv-resume-text' }, message),
          h('button', {
            type: 'button', className: 'dpv-resume-btn', onClick: send, disabled: busy,
            title: t('resumeBtnTitle'),
          }, h(PlayIcon), h('span', null, t('resumeBtn')))),
        h('p', { className: 'dpv-resume-note', role: 'status' }, note))
    }

    // ── 계획 탭 ───────────────────────────────────────────────

    function TodoSection({ list, running, inspectCall, resume, locale, t }) {
      const items = list?.items ?? []
      const hasActive = items.some(item => item.status === 'in_progress')
      const now = useNow(running && hasActive)
      const transitions = useTransitions(items, locale)
      const [openKey, setOpenKey] = useState(null)
      return h('section', { className: 'dpv-section', 'aria-labelledby': 'dpv-todo-title' },
        h('div', { className: 'dpv-head' },
          h('h2', { className: 'dpv-title', id: 'dpv-todo-title' }, t('todoTitle')),
          list ? h('span', { className: 'dpv-meta' }, t('doneRatio', { done: list.done, total: list.total })) : null,
          list?.carried ? h('span', { className: 'dpv-badge' }, t('carriedBadge')) : null),
        h('div', { className: 'dpv-sr', 'aria-live': 'polite' }, transitions.message),
        items.length === 0
          ? h('p', { className: 'dpv-empty' }, t('todoEmpty'))
          : h('div', { className: 'dpv-card' },
            h('div', { className: 'dpv-card-head' }, h(ProgressBar, { done: list.done, total: list.total, t })),
            h('ul', { className: 'dpv-todos' }, items.map(item => h(TodoRow, {
              key: item.content, item, now, running, inspectCall, locale, t,
              just: transitions.done.has(item.content), added: transitions.added.has(item.content),
              open: openKey === item.content,
              onToggle: () => setOpenKey(key => (key === item.content ? null : item.content)),
            })))),
        items.length === 0 ? null : h(ResumeBar, { resume, t }))
    }

    function PastSection({ past, locale, t }) {
      if (past.length === 0) return null
      return h('section', { className: 'dpv-section', 'aria-labelledby': 'dpv-past-title' },
        h('div', { className: 'dpv-head' },
          h('h2', { className: 'dpv-title', id: 'dpv-past-title' }, t('pastTitle')),
          h('span', { className: 'dpv-meta' }, t('pastTurns', { count: past.length }))),
        h('div', { className: 'dpv-plans' }, past.map(group => {
          const took = group.endedAt > group.startedAt ? ` · ${formatDuration(group.endedAt - group.startedAt, locale)}` : ''
          return h('details', { key: group.lastSeq, className: 'dpv-card dpv-fold' },
            h('summary', null,
              h(Chevron),
              h('span', { className: 'dpv-fold-title' }, group.turn === null ? t('prevList') : t('turnLabel', { turn: group.turn })),
              h('span', { className: 'dpv-meta' }, `${t('doneRatio', { done: group.done, total: group.total })}${took}`)),
            h('ul', { className: 'dpv-todos dpv-fold-body' }, group.items.map(item =>
              h(CompactRow, { key: item.content, item, now: 0, running: false, locale }))))
        })))
    }

    // 계획 뒤 할 일 기록으로 실행 상태를 한 줄로 알린다. 문서 줄과 할 일 문구는 길이·모양이 달라
    // 짝이 드물기 때문에, 단계 체크가 적은 이유도 함께 밝힌다.
    function planNote(todos, done, t) {
      if (todos.length === 0) return t('planNoTodos')
      if (done === todos.length) return t('planAllDone', { total: todos.length })
      return t('planPartialDone', { done, total: todos.length })
    }

    // 계획을 실행한 턴(제출한 턴, 또는 승인 뒤 이어지는 다음 턴)의 할 일만 센다.
    // 그 뒤 턴은 새 요청이라 이 계획의 실행 기록이 아니다. 턴을 모르는 옛 기록은 거르지 않는다.
    function planWritesOf(plan, writes) {
      const list = writes ?? []
      if (plan.turn === undefined || plan.turn === null) return list
      return list.filter(write => write.turn === plan.turn || write.turn === plan.turn + 1)
    }

    const FEEDBACK_MS = 1800

    const PlanItem = memo(function PlanItem({ plan, writes, latest, until, openView, inspectCall, t }) {
      const { todos, checked, done, allDone } = useMemo(() => {
        const list = todosAfter(planWritesOf(plan, writes), plan.seq, until)
        const nextChecked = checkPlanMarkdown(plan.markdown, list)
        const completed = list.filter(todo => todo.status === 'completed').length
        return { todos: list, checked: nextChecked, done: completed, allDone: list.length > 0 && completed === list.length }
      }, [plan, writes, until])
      const [copyState, setCopyState] = useState('idle')
      const [saveState, setSaveState] = useState('idle')
      const [statusText, setStatusText] = useState('')
      const copyTimer = useRef(undefined)
      const saveTimer = useRef(undefined)
      useEffect(() => () => { clearTimeout(copyTimer.current); clearTimeout(saveTimer.current) }, [])
      const displayTitle = plan.title === UNTITLED_PLAN ? t('untitledPlan') : plan.title
      const filename = useMemo(() => planFilenameOf(displayTitle), [displayTitle])
      const canJump = (typeof openView === 'function' || typeof inspectCall === 'function') && Boolean(plan.callId)
      const onJump = () => {
        const res = dpvJumpToPlanOrigin({ callId: plan.callId, turn: plan.turn, openView, inspectCall })
        if (!res.ok) setStatusText(t('jumpNotFound'))
      }
      const onCopy = async () => {
        const ok = await copyPlanMarkdown(plan.markdown)
        setCopyState(ok ? 'done' : 'error')
        setStatusText(ok ? t('planCopied') : t('planCopyFailed'))
        clearTimeout(copyTimer.current)
        copyTimer.current = setTimeout(() => setCopyState('idle'), FEEDBACK_MS)
      }
      const onDownload = () => {
        const result = downloadPlanMarkdown(plan.markdown, displayTitle)
        setSaveState(result.ok ? 'done' : 'error')
        setStatusText(result.ok ? t('planSaved', { filename: result.filename }) : t('planSaveFailed'))
        clearTimeout(saveTimer.current)
        saveTimer.current = setTimeout(() => setSaveState('idle'), FEEDBACK_MS)
      }
      return h('details', { className: 'dpv-card dpv-fold dpv-plan', open: latest },
        h('summary', null,
          h(Chevron),
          h('span', { className: 'dpv-fold-title', title: displayTitle }, displayTitle),
          !allDone && todos.length > 0
            ? h('span', { className: 'dpv-meta' }, t('planTodoMeta', { done, total: todos.length }))
            : null,
          allDone ? h('span', { className: 'dpv-badge', 'data-done': '' }, t('planAllDoneBadge')) : null,
          latest ? h('span', { className: 'dpv-badge' }, t('latestBadge')) : null),
        h('div', { className: 'dpv-doc' },
          h('div', { className: 'dpv-doc-bar' },
            h('p', { className: 'dpv-note' }, planNote(todos, done, t)),
            h('div', { className: 'dpv-doc-actions' },
              canJump ? h('button', {
                type: 'button', className: 'dpv-doc-btn', 'data-action': 'jump-chat',
                'aria-label': t('jumpAria'),
                title: t('jumpTitle'),
                onClick: onJump,
              }, h(ChatJumpIcon), h('span', null, t('jumpBtn'))) : null,
              h('button', {
                type: 'button', className: 'dpv-doc-btn', 'data-action': 'copy',
                'data-state': copyState !== 'idle' ? copyState : undefined,
                'aria-label': t('copyAria'),
                title: t('copyTitle'),
                onClick: onCopy,
              }, h(copyState === 'done' ? CheckIcon : CopyIcon), h('span', null, copyState === 'done' ? t('copiedBtn') : copyState === 'error' ? t('copyFailBtn') : t('copyBtn'))),
              h('button', {
                type: 'button', className: 'dpv-doc-btn', 'data-action': 'download',
                'data-state': saveState !== 'idle' ? saveState : undefined,
                'aria-label': t('downloadAria'),
                title: t('downloadTitle', { filename }),
                onClick: onDownload,
              }, h(saveState === 'done' ? CheckIcon : DownloadIcon), h('span', null, saveState === 'done' ? t('savedBtn') : saveState === 'error' ? t('saveFailBtn') : t('downloadBtn'))))),
          h('span', { className: 'dpv-sr', role: 'status', 'aria-live': 'polite' }, statusText),
          h(Markdown, { text: checked.markdown, title: plan.title, t })))
    })

    function PlanSection({ plans, writes, openView, inspectCall, t }) {
      return h('section', { className: 'dpv-section', 'aria-labelledby': 'dpv-plan-title' },
        h('div', { className: 'dpv-head' },
          h('h2', { className: 'dpv-title', id: 'dpv-plan-title' }, t('plansTitle')),
          plans.length > 0 ? h('span', { className: 'dpv-meta' }, t('plansCount', { count: plans.length })) : null),
        plans.length === 0
          ? h('p', { className: 'dpv-empty' }, t('plansEmpty'))
          : h('div', { className: 'dpv-plans' }, plans.map((plan, i) =>
            h(PlanItem, {
              key: plan.callId, plan, writes, latest: i === 0,
              openView, inspectCall, t,
              // 최신순이라 바로 앞 항목이 이 계획 다음에 제출된 계획이다. 그 앞까지만 실행 기록으로 본다.
              until: i === 0 ? undefined : plans[i - 1].seq,
            }))))
    }

    function PlanView({ useProjection, usePlanState, useSession, useInput, inputActions, inspectCall, openView }) {
      const locale = useActiveLocale()
      const t = tOf(locale)
      const state = usePlanState(s => s)
      const projection = useProjection('todos')
      const running = useSession(s => s?.running === true)
      const list = currentTodos(state.history, projection)
      const resume = useResume({ list, running, useSession, useInput, inputActions, locale })
      const rootRef = useRef(null)
      useEffect(() => {
        if (!rootRef.current || typeof window === 'undefined') return undefined
        return dpvMountScrollNav(rootRef.current, window, () => localeStore.get())
      }, [locale])
      return h('div', { ref: rootRef, className: 'dpv-root', 'data-plugin': 'dsh-plan-view' },
        h(TodoSection, { list, running, inspectCall, resume, locale, t }),
        h(PastSection, { past: state.history.past, locale, t }),
        h(PlanSection, { plans: state.plans, writes: state.writes, openView, inspectCall, t }))
    }

    // ── 채팅 머리 진행 칩과 창 ─────────────────────────────────

    const RING = 2 * Math.PI * 6

    function ProgressRing({ done, total, live }) {
      const ratio = total === 0 ? 0 : done / total
      return svg({ className: 'dpv-ring', 'data-live': live ? '' : undefined },
        h('circle', { cx: 8, cy: 8, r: 6, className: 'dpv-ring-track', strokeWidth: 1.5 }),
        h('circle', {
          cx: 8, cy: 8, r: 6, className: 'dpv-ring-fill', strokeWidth: 1.5, strokeLinecap: 'round',
          strokeDasharray: RING, strokeDashoffset: RING * (1 - ratio), transform: 'rotate(-90 8 8)',
        }))
    }

    const EDGE = 8

    function placePanel(button) {
      const rect = button.getBoundingClientRect()
      const width = Math.min(360, window.innerWidth - EDGE * 2)
      const left = Math.min(Math.max(EDGE, rect.right - width), window.innerWidth - EDGE - width)
      const top = rect.bottom + 6
      return { top, left, width, maxHeight: Math.max(120, window.innerHeight - top - EDGE) }
    }

    function ProgressChip({ useProjection, usePlanState, useSession, useInput, inputActions }) {
      const locale = useActiveLocale()
      const t = tOf(locale)
      const state = usePlanState(s => s)
      const projection = useProjection('todos')
      const running = useSession(s => s?.running === true)
      const list = currentTodos(state.history, projection)
      const resume = useResume({ list, running, useSession, useInput, inputActions, locale })
      const [open, setOpen] = useState(false)
      const [place, setPlace] = useState(null)
      const button = useRef(null)
      const panel = useRef(null)
      const panelId = useId()
      const items = list?.items ?? []
      const hasActive = items.some(item => item.status === 'in_progress')
      const now = useNow(open && running && hasActive)

      const close = (refocus) => {
        setOpen(false)
        if (refocus) button.current?.focus()
      }

      useEffect(() => {
        if (!open) return undefined
        const update = () => { if (button.current) setPlace(placePanel(button.current)) }
        update()
        panel.current?.focus()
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

      useEffect(() => {
        if (open && place !== null) panel.current?.focus()
      }, [open && place !== null])

      if (list === null || list.total === 0) return null
      const live = running && hasActive
      const stopped = resume.state !== null
      const label = `${t('chipLabelBase', { done: list.done, total: list.total })}${live ? t('chipLive') : stopped ? t('chipStopped') : ''}`
      return h(React.Fragment, null,
        h('button', {
          type: 'button', ref: button, className: 'dpv-chip', 'aria-expanded': open, 'aria-controls': panelId,
          'aria-label': label, title: label, onClick: () => setOpen(value => !value),
          'data-stopped': stopped ? '' : undefined,
        },
        h(ProgressRing, { done: list.done, total: list.total, live }),
        h('span', { className: 'dpv-chip-text' }, `${list.done}/${list.total}`),
        stopped ? h('span', { className: 'dpv-chip-dot', 'aria-hidden': true }) : null),
        open && place !== null
          ? ReactDOM.createPortal(h('div', {
            ref: panel, id: panelId, className: 'dpv-panel', role: 'dialog', 'aria-modal': false,
            'aria-labelledby': `${panelId}-title`, tabIndex: -1,
            style: { top: `${place.top}px`, left: `${place.left}px`, width: `${place.width}px`, maxHeight: `${place.maxHeight}px` },
            // 창 안 버튼 사이는 Tab으로 옮기고, 처음·끝을 넘어가면 창을 닫고 칩으로 돌아간다.
            onKeyDown: (event) => {
              if (event.key !== 'Tab') return
              const items = [...panel.current.querySelectorAll('button:not([disabled])')]
              const at = document.activeElement
              const out = items.length === 0 || (event.shiftKey ? at === items[0] || at === panel.current : at === items[items.length - 1])
              if (out) { event.preventDefault(); close(true) }
            },
          },
          h('div', { className: 'dpv-head' },
            h('h2', { className: 'dpv-title', id: `${panelId}-title` }, t('chipTitle')),
            h('span', { className: 'dpv-meta' }, t('doneRatio', { done: list.done, total: list.total })),
            list.carried ? h('span', { className: 'dpv-badge' }, t('carriedBadge')) : null),
          h(ProgressBar, { done: list.done, total: list.total, t }),
          h('ul', { className: 'dpv-todos dpv-panel-list' }, items.map(item =>
            h(CompactRow, { key: item.content, item, now, running, locale }))),
          h(ResumeBar, { resume, compact: true, t }),
          h('p', { className: 'dpv-note' }, t('chipNote'))), document.body)
          : null)
    }

    // ── 등록 ──────────────────────────────────────────────────

    return {
      // 미리 보기 틀(test/preview.html)이 같은 함수로 가짜 스냅샷을 만들 때 쓴다. DSH는 읽지 않는다.
      internals: { foldTodoEvent, createViewBuilder, historyNodeOf, planNodeOf },
      inject: ['slots', 'uiConversation'],
      apply(ctx) {
        if (typeof ctx.inject === 'function') {
          ctx.inject(['locale'], (scope) => {
            if (!scope?.locale) return
            scope.effect(() => localeStore.attach(scope.locale), 'dsh-plan-view: locale')
          })
        } else if (ctx.locale) {
          ctx.effect(() => localeStore.attach(ctx.locale), 'dsh-plan-view: locale direct')
        }
        ctx.effect(() => {
          const tag = document.createElement('style')
          tag.dataset.plugin = 'dsh-plan-view'
          tag.dataset.version = VERSION
          tag.textContent = STYLE_TEXT
          document.head.appendChild(tag)
          return () => tag.remove()
        }, 'dsh-plan-view: styles')

        // 이 보기 전용 대상(dsh-plan-view)으로 계획 제출과 할 일 쓰기를 모은다. 채팅 쪽 카드는 그대로 둔다.
        ctx.effect(() => ctx.uiConversation.events.register({
          kind: PLAN_KIND,
          target: VIEW_ID,
          match: matchPlanEvent,
          // 실행 기록을 계획이 속한 턴과 견주려고, 제출된 턴도 함께 남긴다.
          start: (_context, match) => {
            const plan = submittedPlanOf(match.event)
            return plan === undefined ? undefined : { ...plan, turn: turnOf(match.location) }
          },
          update: context => context.state,
          buildViewNode: planNodeOf,
        }), 'dsh-plan-view: plan events')
        ctx.effect(() => ctx.uiConversation.events.register({
          kind: HISTORY_KIND,
          target: VIEW_ID,
          match: matchTodoEvent,
          start: (_context, match) => foldTodoEvent(undefined, match),
          update: (context, match) => foldTodoEvent(context.state, match),
          buildViewNode: historyNodeOf,
        }), 'dsh-plan-view: todo history')
        ctx.effect(() => ctx.uiConversation.views.register({ target: VIEW_ID, create: createViewBuilder }),
          'dsh-plan-view: view target')

        const planState = (sessionId) => {
          const target = ctx.uiConversation.binding(sessionId).target(VIEW_ID)
          return {
            getSnapshot: () => target.getSnapshot() ?? EMPTY_SNAPSHOT,
            subscribe: listener => target.subscribe(listener),
          }
        }
        const inject = sessionId => ({ hooks: { planState: planState(sessionId) } })

        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view', id: VIEW_ID, order: 20, label: () => dpvMsg(localeStore.get(), 'tabTitle'), inject,
        }, PlanView))
        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities', id: VIEW_ID, order: -10, inject,
        }, ProgressChip))
      },
    }
  },
})
