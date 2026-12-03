// DSH 왼쪽 목록의 대화를 다른 작업 공간으로 옮기는 화면 쪽 번들.
// lib/client.js는 scripts/build.mjs가 이 파일과 src/client/*.js, src/style.css로 만든다. 직접 고치지 않는다.
window.__ModuleLoader__.load({
  id: '@dsh-korean/workspace-move',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef } = React
    const VERSION = "0.2.0"
    const STYLE_TEXT = "/* 작업 공간 옮기기. 색은 DSH 테마 토큰만 쓰고, 어두운 테마도 그대로 따라간다. */\n.dwm-backdrop {\n  position: fixed;\n  inset: 0;\n  z-index: 60;\n  display: grid;\n  place-items: center;\n  padding: 16px;\n  background: rgb(0 0 0 / 38%);\n  pointer-events: auto;\n}\n\n.dwm-dialog {\n  width: min(440px, 100%);\n  max-height: min(84vh, 680px);\n  overflow: auto;\n  padding: 20px;\n  border: 1px solid var(--dsw-alias-border-l1);\n  border-radius: 14px;\n  background: var(--dsw-alias-bg-layer-1);\n  color: var(--dsw-alias-label-primary);\n  box-shadow: 0 24px 60px rgb(0 0 0 / 32%);\n  word-break: keep-all;\n}\n\n.dwm-dialog:focus {\n  outline: none;\n}\n\n.dwm-title {\n  margin: 0 0 6px;\n  font-size: 17px;\n  font-weight: 650;\n  line-height: 1.4;\n}\n\n.dwm-desc,\n.dwm-current,\n.dwm-note,\n.dwm-hint {\n  margin: 0;\n  font-size: 13px;\n  line-height: 1.55;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.dwm-desc {\n  margin-bottom: 4px;\n  color: var(--dsw-alias-label-primary);\n}\n\n.dwm-current {\n  margin-bottom: 14px;\n}\n\n.dwm-note {\n  margin-top: 10px;\n}\n\n.dwm-hint {\n  margin-top: 4px;\n}\n\n.dwm-list {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  max-height: 44vh;\n  overflow: auto;\n  margin: 4px 0 0;\n  padding: 2px;\n}\n\n.dwm-option {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  min-height: 44px;\n  padding: 8px 10px;\n  border-radius: 8px;\n  cursor: pointer;\n}\n\n.dwm-option:hover {\n  background: var(--dsw-alias-bg-layer-2);\n}\n\n.dwm-option input {\n  flex: none;\n  width: 16px;\n  height: 16px;\n  margin: 0;\n  accent-color: var(--dsw-alias-brand-primary);\n}\n\n.dwm-option-text {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  gap: 2px;\n}\n\n.dwm-option-title {\n  font-size: 14px;\n  line-height: 1.4;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.dwm-option-path {\n  font-size: 12px;\n  color: var(--dsw-alias-label-secondary);\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.dwm-warning,\n.dwm-error {\n  margin-top: 12px;\n  padding: 10px 12px;\n  border-radius: 8px;\n  font-size: 13px;\n  line-height: 1.55;\n}\n\n.dwm-warning {\n  border: 1px solid var(--dsw-alias-state-warn-primary);\n  color: var(--dsw-alias-label-primary);\n  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent);\n}\n\n.dwm-error {\n  border: 1px solid var(--dsw-alias-state-error-primary);\n  color: var(--dsw-alias-label-primary);\n  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent);\n}\n\n.dwm-status {\n  margin: 12px 0 0;\n  font-size: 13px;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.dwm-done {\n  margin: 12px 0 0;\n  font-size: 14px;\n  line-height: 1.55;\n}\n\n.dwm-actions {\n  display: flex;\n  justify-content: flex-end;\n  gap: 8px;\n  margin-top: 18px;\n}\n\n.dwm-button {\n  min-height: 34px;\n  padding: 6px 14px;\n  border: 1px solid var(--dsw-alias-border-l2);\n  border-radius: 8px;\n  background: transparent;\n  color: var(--dsw-alias-label-primary);\n  font: inherit;\n  font-size: 13px;\n  cursor: pointer;\n}\n\n.dwm-button:hover:not([disabled]) {\n  background: var(--dsw-alias-bg-layer-2);\n}\n\n.dwm-button:focus-visible {\n  outline: 2px solid var(--dsw-alias-brand-primary);\n  outline-offset: 2px;\n}\n\n.dwm-button[disabled] {\n  opacity: 0.5;\n  cursor: default;\n}\n\n.dwm-primary {\n  border-color: var(--dsw-alias-brand-primary);\n  background: var(--dsw-alias-brand-primary);\n  color: #fff;\n}\n\n.dwm-primary:hover:not([disabled]) {\n  background: var(--dsw-alias-brand-primary);\n  filter: brightness(1.06);\n}\n\n@media (pointer: coarse) {\n  .dwm-button {\n    min-height: 44px;\n    font-size: 14px;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .dwm-primary:hover:not([disabled]) {\n    filter: none;\n  }\n}\n\n.dwm-error-text {\n  display: block;\n}\n\n.dwm-code {\n  display: inline-block;\n  margin-top: 6px;\n  padding: 1px 6px;\n  border-radius: 4px;\n  background: var(--dsw-alias-bg-layer-2);\n  color: var(--dsw-alias-label-secondary);\n  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;\n  font-size: 11px;\n}\n\n/* 다른 작업 공간 줄 위로 끌고 왔을 때의 표시. React가 className을 다시 그려도 남도록 data 속성을 쓴다. */\n[data-dwm-drop=\"1\"] {\n  outline: 2px solid var(--dsw-alias-brand-primary);\n  outline-offset: -2px;\n  border-radius: 8px;\n  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);\n}\n\n.dwm-toast {\n  position: fixed;\n  left: 50%;\n  bottom: 28px;\n  z-index: 80;\n  max-width: min(520px, calc(100vw - 32px));\n  padding: 10px 14px;\n  transform: translateX(-50%);\n  border: 1px solid var(--dsw-alias-border-l1);\n  border-radius: 10px;\n  background: var(--dsw-alias-bg-overlay);\n  color: var(--dsw-alias-label-primary);\n  box-shadow: 0 12px 32px rgb(0 0 0 / 26%);\n  font-size: 13px;\n  line-height: 1.5;\n  word-break: keep-all;\n  pointer-events: auto;\n}\n\n.dwm-toast-success {\n  border-color: var(--dsw-alias-state-success-primary);\n}\n\n.dwm-toast-error {\n  border-color: var(--dsw-alias-state-error-primary);\n}\n\n.dwm-toast-progress {\n  border-color: var(--dsw-alias-brand-primary);\n  color: var(--dsw-alias-label-secondary);\n}\n\n/* 다음 시작 때 이동할 예약 표시. 세션 줄 끝에 작게 붙는다. */\n.dwm-badge {\n  display: inline-flex;\n  align-items: center;\n  max-width: 96px;\n  margin-left: 4px;\n  padding: 0 5px;\n  border: 1px solid var(--dsw-alias-brand-primary);\n  border-radius: 4px;\n  color: var(--dsw-alias-brand-primary);\n  font-size: 10px;\n  line-height: 16px;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n/* 삭제는 되돌리기 어려운 동작이라 버튼을 경고색으로 둔다. */\n.dwm-danger {\n  border-color: var(--dsw-alias-state-error-primary);\n  color: var(--dsw-alias-state-error-primary);\n}\n\n.dwm-danger:hover:not([disabled]) {\n  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent);\n}"

    function createRequestStore() {
      let request = null
      const listeners = new Set()
      return {
        get: () => request,
        set(next) {
          request = next
          for (const listener of [...listeners]) listener()
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
      }
    }
    
    const moveRequest = createRequestStore()
    
    const TEXT = {
      menu: '작업 공간 이동',
      deleteMenu: '세션 삭제',
      deleteTitle: '세션 삭제',
      deleteDesc: title => `‘${title}’ 세션을 삭제할까요?`,
      deleteWarn: '기록이 휴지통으로 이동하고 목록에서 사라져요. 세션 보관과 달리 되돌리기 버튼은 없어요. 지금 열려 있는 세션이라면 목록에서는 바로 숨기고, 열려 있는 화면은 앱을 다시 켤 때 사라져요.',
      deleteAction: '삭제',
      deleting: '삭제하는 중…',
      deletedDone: '세션을 삭제했어요. 기록은 휴지통으로 옮겼어요.',
      title: '작업 공간 이동',
      desc: title => (title === '' ? '옮길 작업 공간을 골라 주세요.' : `‘${title}’ 대화를 옮길 작업 공간을 골라 주세요.`),
      unnamed: '이름 없는 대화',
      currentNone: '지금은 어느 작업 공간에도 속해 있지 않아요.',
      current: name => `지금 작업 공간: ${name}`,
      loading: '확인하는 중…',
      empty: '옮길 다른 작업 공간이 없어요. 먼저 작업 공간을 하나 더 만들어 주세요.',
      noteDirectory: '작업 폴더를 바꾼 기록이 있는 대화는 옮긴 뒤 작업 폴더도 대상 작업 공간으로 맞춰요.',
      move: '옮기기',
      queueNote: '이 대화는 이번 실행에서 한 번 열려서, DSH가 앱이 끝날 때까지 기록 파일을 잡고 있어요. 지금 쓰고 있지 않아도 마찬가지예요. “다시 켜고 그대로 이동”을 누르면 앱을 껐다 켤 때 같은 세션 id로 자동으로 옮겨집니다.',
      queueAction: '다시 켜고 그대로 이동',
      queuedDone: workspace => `‘${workspace}’ 작업 공간으로 이동을 예약했어요.`,
      queuedTarget: workspace => `옮길 작업 공간: ${workspace}`,
      queuedHint: 'DeepSeek Harness를 ⌘Q로 완전히 끈 뒤 다시 열면 자동으로 옮겨집니다. 세션 id와 기록은 그대로, 원본은 남지 않아요.',
      cancelQueued: '예약 취소',
      cancelledQueued: '이동 예약을 취소했어요.',
      resultDesc: '요청한 이동의 결과예요.',
      moveNote: '이 대화는 그대로 이동해요. 세션 id와 기록이 유지되고 원본 로그는 지워져요.',
      moving: '옮기는 중…',
      dndMoved: '다른 작업 공간으로 옮겼어요.',
      pendingDone: workspace => `‘${workspace}’ 작업 공간으로 이동을 마쳤어요.`,
      pendingBadge: target => `다음 시작 때 ${target} 작업 공간으로 이동 예약됨`,
      cancel: '취소',
      close: '닫기',
      confirm: '확인',
      undo: '되돌리기',
      undoing: '되돌리는 중…',
      done: workspace => `‘${workspace}’ 작업 공간에 옮겼어요.`,
      undone: workspace => `‘${workspace}’ 작업 공간에 되돌렸어요.`,
      doneHint: '대화 기록과 제목은 그대로예요.',
      openMoved: '옮긴 대화 열기',
      staleHost: '앱 화면만 새 코드이고 앱 서버는 예전 코드예요. DeepSeek Harness를 ⌘Q로 완전히 끈 뒤 다시 열어 주세요.',
      errorCode: code => `오류 코드: ${code}`,
      failedTitle: '옮기지 못했어요',
      retry: '다시 시도',
      targetLabel: '옮길 작업 공간',
    }
    
    const ERRORS = {
      'session-open': '이 대화는 열려 있어요. … 메뉴에서 “다시 켜고 그대로 이동”을 골라 주세요.',
      'session-subagent': '하위 에이전트 대화는 옮길 수 없어요.',
      'same-workspace': '이미 그 작업 공간에 있어요.',
      'workspace-not-found': '그 작업 공간을 찾지 못했어요. 앱을 다시 시작한 뒤 시도해 주세요.',
      'workspace-missing-dir': '대상 작업 공간의 폴더가 없어요. 폴더를 확인해 주세요.',
      'too-large': '대화 기록이 너무 커서 옮길 수 없어요.',
      'recovery-required': '이전 이동이 끝나지 않았어요. 앱을 다시 시작한 뒤 시도해 주세요.',
      'storage-failed': '대화 기록을 옮기지 못했어요. 원래 상태로 되돌렸어요.',
      'registry-failed': '대화는 옮겼지만 목록을 갱신하지 못했어요. 앱을 다시 시작해 주세요.',
      'bad-request': '요청을 처리하지 못했어요.',
      unauthorized: '이 창에서 옮길 권한을 확인하지 못했어요. 앱을 새로 고친 뒤 시도해 주세요.',
      network: '앱과 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.',
      fallback: '옮기지 못했어요. 잠시 뒤 다시 시도해 주세요.',
    }
    
    const TEXT_BY_LOCALE = {
      ko: TEXT,
      en: {
        menu: 'Move to workspace',
        deleteMenu: 'Delete session',
        deleteTitle: 'Delete session',
        deleteDesc: title => `Delete “${title}”?`,
        deleteWarn: 'The transcript is moved to Trash and removed from the list. Unlike archiving, there is no undo button. If currently open, it hides from the list now and disappears on restart.',
        deleteAction: 'Delete',
        deleting: 'Deleting…',
        deletedDone: 'Session deleted and transcript moved to Trash.',
        title: 'Move to workspace',
        desc: title => (title === '' ? 'Choose a destination workspace.' : `Choose a destination workspace for “${title}”.`),
        unnamed: 'Untitled chat',
        currentNone: 'Not currently inside any workspace.',
        current: name => `Current workspace: ${name}`,
        loading: 'Checking…',
        empty: 'No other workspace to move to. Create another workspace first.',
        noteDirectory: 'If this conversation changed working folders, its working directory is updated to match the destination workspace.',
        move: 'Move',
        queueNote: 'This conversation was opened in the current run, so DSH keeps its log file open until exit. Clicking “Restart & move” moves it automatically with the same session ID on restart.',
        queueAction: 'Restart & move',
        queuedDone: workspace => `Scheduled move to “${workspace}”.`,
        queuedTarget: workspace => `Destination workspace: ${workspace}`,
        queuedHint: 'Quit DeepSeek Harness completely (⌘Q) and reopen to move automatically with the same session ID and history.',
        cancelQueued: 'Cancel schedule',
        cancelledQueued: 'Cancelled scheduled move.',
        resultDesc: 'Move result.',
        moveNote: 'Moves this conversation as-is, preserving session ID and transcript while cleaning the source log.',
        moving: 'Moving…',
        dndMoved: 'Moved to another workspace.',
        pendingDone: workspace => `Finished moving to “${workspace}”.`,
        pendingBadge: target => `Scheduled to move to ${target} on next launch`,
        cancel: 'Cancel',
        close: 'Close',
        confirm: 'OK',
        undo: 'Undo',
        undoing: 'Undoing…',
        done: workspace => `Moved to “${workspace}”.`,
        undone: workspace => `Moved back to “${workspace}”.`,
        doneHint: 'Transcript and title are preserved.',
        openMoved: 'Open moved chat',
        staleHost: 'Client code updated, but Host is still on the older version. Quit (⌘Q) and reopen DeepSeek Harness.',
        errorCode: code => `Error code: ${code}`,
        failedTitle: 'Could not move',
        retry: 'Retry',
        targetLabel: 'Destination workspace',
      },
      zh: {
        menu: '移动到工作区',
        deleteMenu: '删除会话',
        deleteTitle: '删除会话',
        deleteDesc: title => `确定删除“${title}”会话吗？`,
        deleteWarn: '对话记录将移至废纸篓并从列表中移除。与归档不同，删除后没有撤销按钮。如果当前处于打开状态，将先从列表中隐藏，并在重启应用后彻底消失。',
        deleteAction: '删除',
        deleting: '正在删除…',
        deletedDone: '已删除会话，记录已移至废纸篓。',
        title: '移动到工作区',
        desc: title => (title === '' ? '请选择要移至的工作区。' : `请选择要将“${title}”移至的工作区。`),
        unnamed: '未命名对话',
        currentNone: '当前不属于任何工作区。',
        current: name => `当前工作区：${name}`,
        loading: '正在确认…',
        empty: '没有可移至的其他工作区，请先再创建一个工作区。',
        noteDirectory: '若此对话曾切换过工作目录，移动后工作目录也会同步调整为目标工作区。',
        move: '移动',
        queueNote: '此对话在本次运行期间打开过，DSH 在退出前一直占用该记录文件。点击“重启后原样移动”会在完全退出并重新打开时按原会话 ID 自动迁移。',
        queueAction: '重启后原样移动',
        queuedDone: workspace => `已预约移动到“${workspace}”工作区。`,
        queuedTarget: workspace => `目标工作区：${workspace}`,
        queuedHint: '使用 ⌘Q 完全退出 DeepSeek Harness 后重新打开即可自动完成迁移，会话 ID 与记录保持不变。',
        cancelQueued: '取消预约',
        cancelledQueued: '已取消移动预约。',
        resultDesc: '本次移动结果。',
        moveNote: '将完整移动此对话，保留会话 ID 和记录，并清理原日志。',
        moving: '正在移动…',
        dndMoved: '已移动到另一工作区。',
        pendingDone: workspace => `已完成向“${workspace}”工作区的移动。`,
        pendingBadge: target => `预约下次启动时移至 ${target}`,
        cancel: '取消',
        close: '关闭',
        confirm: '确定',
        undo: '撤销',
        undoing: '正在撤销…',
        done: workspace => `已移至“${workspace}”工作区。`,
        undone: workspace => `已移回“${workspace}”工作区。`,
        doneHint: '对话记录与标题保持不变。',
        openMoved: '打开已移动的对话',
        staleHost: '仅前端界面是新版代码，主进程仍为旧版。请使用 ⌘Q 完全退出并重新打开 DeepSeek Harness。',
        errorCode: code => `错误代码：${code}`,
        failedTitle: '未能移动',
        retry: '重试',
        targetLabel: '目标工作区',
      },
      ja: {
        menu: 'ワークスペースへ移動',
        deleteMenu: 'セッションを削除',
        deleteTitle: 'セッションを削除',
        deleteDesc: title => `「${title}」セッションを削除しますか？`,
        deleteWarn: '履歴はゴミ箱へ移動し一覧から消えます。アーカイブと異なり元に戻すボタンはありません。現在開いているセッションの場合は一覧からすぐ隠れ、再起動時に完全に消えます。',
        deleteAction: '削除',
        deleting: '削除中…',
        deletedDone: 'セッションを削除し、履歴をゴミ箱へ移動しました。',
        title: 'ワークスペースへ移動',
        desc: title => (title === '' ? '移動先のワークスペースを選んでください。' : `「${title}」を移動するワークスペースを選んでください。`),
        unnamed: '無題のチャット',
        currentNone: '現在どのワークスペースにも属していません。',
        current: name => `現在のワークスペース: ${name}`,
        loading: '確認中…',
        empty: '移動先のワークスペースがありません。先に別のワークスペースを作成してください。',
        noteDirectory: '作業フォルダを変更した履歴がある場合、移動後に作業フォルダも移動先へ合わせます。',
        move: '移動する',
        queueNote: 'この会話は今回の起動中に開かれたため、終了まで DSH がログファイルを保持しています。「再起動して移動」を押すと、再起動時に同じセッション ID のまま自動で移動します。',
        queueAction: '再起動して移動',
        queuedDone: workspace => `「${workspace}」への移動を予約しました。`,
        queuedTarget: workspace => `移動先ワークスペース: ${workspace}`,
        queuedHint: 'DeepSeek Harness を ⌘Q で完全に終了してから開き直すと、セッション ID と履歴を保ったまま自動で移動します。',
        cancelQueued: '予約を取り消す',
        cancelledQueued: '移動予約を取り消しました。',
        resultDesc: '移動の結果です。',
        moveNote: 'この会話をそのまま移動します。セッション ID と履歴は維持され、元のログは消去されます。',
        moving: '移動中…',
        dndMoved: '別のワークスペースへ移動しました。',
        pendingDone: workspace => `「${workspace}」への移動が完了しました。`,
        pendingBadge: target => `次回起動時に ${target} へ移動予定`,
        cancel: 'キャンセル',
        close: '閉じる',
        confirm: 'OK',
        undo: '元に戻す',
        undoing: '戻しています…',
        done: workspace => `「${workspace}」へ移動しました。`,
        undone: workspace => `「${workspace}」へ戻しました。`,
        doneHint: '会話履歴とタイトルはそのままです。',
        openMoved: '移動した会話を開く',
        staleHost: '画面側だけ新しく、本体側が古いコードです。DeepSeek Harness を ⌘Q で終了して再起動してください。',
        errorCode: code => `エラーコード: ${code}`,
        failedTitle: '移動できませんでした',
        retry: '再試行',
        targetLabel: '移動先のワークスペース',
      },
    }
    
    const ERRORS_BY_LOCALE = {
      ko: ERRORS,
      en: {
        'session-open': 'This conversation is open. Choose “Restart & move” from the … menu.',
        'session-subagent': 'Subagent conversations cannot be moved.',
        'same-workspace': 'Already in that workspace.',
        'workspace-not-found': 'Could not find that workspace. Restart the app and try again.',
        'workspace-missing-dir': 'Destination workspace folder does not exist. Check the directory.',
        'too-large': 'Conversation transcript is too large to move.',
        'recovery-required': 'A previous move did not finish. Restart the app and try again.',
        'storage-failed': 'Could not move transcript. Restored original state.',
        'registry-failed': 'Moved transcript, but could not refresh the list. Restart the app.',
        'bad-request': 'Could not process the request.',
        unauthorized: 'Could not verify permission to move. Reload the app and try again.',
        network: 'Could not reach the app backend. Please try again.',
        fallback: 'Could not move. Please try again shortly.',
      },
      zh: {
        'session-open': '此对话已打开。请从 … 菜单选择“重启后原样移动”。',
        'session-subagent': '不能移动子智能体会话。',
        'same-workspace': '已经在该工作区中。',
        'workspace-not-found': '找不到该工作区，请重启应用后重试。',
        'workspace-missing-dir': '目标工作区文件夹不存在，请检查路径。',
        'too-large': '对话记录过大，无法移动。',
        'recovery-required': '上一次移动尚未完成，请重启应用后重试。',
        'storage-failed': '未能移动对话记录，已恢复原状。',
        'registry-failed': '对话已移动，但未能刷新列表，请重启应用。',
        'bad-request': '无法处理请求。',
        unauthorized: '无法确认移动权限，请刷新后重试。',
        network: '无法连接到应用，请稍后重试。',
        fallback: '未能移动，请稍后再试。',
      },
      ja: {
        'session-open': 'この会話は開いています。… メニューから「再起動して移動」を選んでください。',
        'session-subagent': 'サブエージェントの会話は移動できません。',
        'same-workspace': 'すでにそのワークスペースにあります。',
        'workspace-not-found': 'そのワークスペースが見つかりません。アプリを再起動してやり直してください。',
        'workspace-missing-dir': '移動先ワークスペースのフォルダが見つかりません。',
        'too-large': '会話履歴が大きすぎて移動できません。',
        'recovery-required': '前回の移動が完了していません。アプリを再起動してやり直してください。',
        'storage-failed': '会話履歴を移動できず、元の状態に戻しました。',
        'registry-failed': '会話は移動しましたが一覧を更新できませんでした。再起動してください。',
        'bad-request': 'リクエストを処理できませんでした。',
        unauthorized: '移動権限を確認できませんでした。画面を再読み込みしてやり直してください。',
        network: 'アプリに接続できませんでした。しばらくして再試行してください。',
        fallback: '移動できませんでした。少し待ってからやり直してください。',
      },
    }
    
    TEXT_BY_LOCALE.es = {
      menu: 'Mover al espacio',
      deleteMenu: 'Eliminar sesión',
      deleteTitle: 'Eliminar sesión',
      deleteDesc: title => `¿Eliminar “${title}”?`,
      deleteWarn: 'El historial se moverá a la papelera y desaparecerá de la lista. A diferencia de archivar, no se puede deshacer. Si está abierto ahora, se ocultará de la lista y desaparecerá al reiniciar.',
      deleteAction: 'Eliminar',
      deleting: 'Eliminando…',
      deletedDone: 'Sesión eliminada y enviada a la papelera.',
      title: 'Mover al espacio',
      desc: title => (title === '' ? 'Elige un espacio de destino.' : `Elige un espacio de destino para “${title}”.`),
      unnamed: 'Chat sin título',
      currentNone: 'No pertenece a ningún espacio.',
      current: name => `Espacio actual: ${name}`,
      loading: 'Comprobando…',
      empty: 'No hay otro espacio de destino. Crea otro espacio primero.',
      noteDirectory: 'Si esta conversación cambió de carpeta de trabajo, también se actualizará al espacio de destino.',
      move: 'Mover',
      queueNote: 'Esta conversación se abrió en esta ejecución, por lo que DSH mantiene su archivo abierto hasta salir. Al pulsar “Reiniciar y mover” se moverá automáticamente con el mismo ID al reiniciar.',
      queueAction: 'Reiniciar y mover',
      queuedDone: workspace => `Movimiento programado a “${workspace}”.`,
      queuedTarget: workspace => `Espacio de destino: ${workspace}`,
      queuedHint: 'Sal completamente de DeepSeek Harness (⌘Q) y vuelve a abrirlo para moverla automáticamente con el mismo ID e historial.',
      cancelQueued: 'Cancelar programación',
      cancelledQueued: 'Movimiento programado cancelado.',
      resultDesc: 'Resultado del movimiento.',
      moveNote: 'Mueve esta conversación tal cual, conservando su ID e historial y limpiando el registro de origen.',
      moving: 'Moviendo…',
      dndMoved: 'Movida a otro espacio.',
      pendingDone: workspace => `Movimiento a “${workspace}” completado.`,
      pendingBadge: target => `Programado para moverse a ${target} al reiniciar`,
      cancel: 'Cancelar',
      close: 'Cerrar',
      confirm: 'Aceptar',
      undo: 'Deshacer',
      undoing: 'Deshaciendo…',
      done: workspace => `Movida a “${workspace}”.`,
      undone: workspace => `Devuelta a “${workspace}”.`,
      doneHint: 'El historial y el título se conservan.',
      openMoved: 'Abrir chat movido',
      staleHost: 'El cliente está actualizado, pero el host sigue en una versión anterior. Sal (⌘Q) y vuelve a abrir DeepSeek Harness.',
      errorCode: code => `Código de error: ${code}`,
      failedTitle: 'No se pudo mover',
      retry: 'Reintentar',
      targetLabel: 'Espacio de destino',
    }
    TEXT_BY_LOCALE.fr = {
      menu: 'Déplacer vers l’espace',
      deleteMenu: 'Supprimer la session',
      deleteTitle: 'Supprimer la session',
      deleteDesc: title => `Supprimer « ${title} » ?`,
      deleteWarn: 'L’historique est envoyé à la corbeille et retiré de la liste. Contrairement à l’archivage, aucun bouton Annuler n’est disponible. S’il est ouvert, il disparaît de la liste maintenant puis définitivement au redémarrage.',
      deleteAction: 'Supprimer',
      deleting: 'Suppression…',
      deletedDone: 'Session supprimée et historique mis à la corbeille.',
      title: 'Déplacer vers l’espace',
      desc: title => (title === '' ? 'Choisissez un espace de destination.' : `Choisissez un espace de destination pour « ${title} ».`),
      unnamed: 'Discussion sans titre',
      currentNone: 'N’appartient actuellement à aucun espace.',
      current: name => `Espace actuel : ${name}`,
      loading: 'Vérification…',
      empty: 'Aucun autre espace disponible. Créez d’abord un autre espace.',
      noteDirectory: 'Si cette conversation a changé de dossier de travail, son dossier sera mis à jour vers l’espace cible.',
      move: 'Déplacer',
      queueNote: 'Cette conversation a été ouverte pendant cette session ; DSH garde son journal ouvert jusqu’à la fermeture. « Redémarrer et déplacer » la déplacera automatiquement avec le même ID au prochain lancement.',
      queueAction: 'Redémarrer et déplacer',
      queuedDone: workspace => `Déplacement planifié vers « ${workspace} ».`,
      queuedTarget: workspace => `Espace cible : ${workspace}`,
      queuedHint: 'Quittez complètement DeepSeek Harness (⌘Q) puis relancez-le pour déplacer automatiquement la conversation avec son ID et son historique.',
      cancelQueued: 'Annuler la planification',
      cancelledQueued: 'Déplacement planifié annulé.',
      resultDesc: 'Résultat du déplacement.',
      moveNote: 'Déplace la conversation telle quelle en conservant son ID et son historique, et nettoie la source.',
      moving: 'Déplacement…',
      dndMoved: 'Déplacée vers un autre espace.',
      pendingDone: workspace => `Déplacement vers « ${workspace} » terminé.`,
      pendingBadge: target => `Déplacement vers ${target} prévu au prochain lancement`,
      cancel: 'Annuler',
      close: 'Fermer',
      confirm: 'OK',
      undo: 'Annuler',
      undoing: 'Rétablissement…',
      done: workspace => `Déplacée vers « ${workspace} ».`,
      undone: workspace => `Replacée dans « ${workspace} ».`,
      doneHint: 'L’historique et le titre sont conservés.',
      openMoved: 'Ouvrir la discussion déplacée',
      staleHost: 'Le client est à jour, mais l’hôte utilise une ancienne version. Quittez (⌘Q) et relancez DeepSeek Harness.',
      errorCode: code => `Code d’erreur : ${code}`,
      failedTitle: 'Échec du déplacement',
      retry: 'Réessayer',
      targetLabel: 'Espace cible',
    }
    TEXT_BY_LOCALE.de = {
      menu: 'In Bereich verschieben',
      deleteMenu: 'Sitzung löschen',
      deleteTitle: 'Sitzung löschen',
      deleteDesc: title => `„${title}“ löschen?`,
      deleteWarn: 'Der Verlauf wird in den Papierkorb verschoben und aus der Liste entfernt. Anders als beim Archivieren gibt es kein Rückgängig. Ist der Chat geöffnet, wird er jetzt ausgeblendet und beim Neustart entfernt.',
      deleteAction: 'Löschen',
      deleting: 'Lösche…',
      deletedDone: 'Sitzung gelöscht und Verlauf in den Papierkorb verschoben.',
      title: 'In Bereich verschieben',
      desc: title => (title === '' ? 'Zielbereich auswählen.' : `Zielbereich für „${title}“ auswählen.`),
      unnamed: 'Unbenannter Chat',
      currentNone: 'Derzeit keinem Bereich zugeordnet.',
      current: name => `Aktueller Bereich: ${name}`,
      loading: 'Prüfe…',
      empty: 'Kein anderer Bereich vorhanden. Erstelle zuerst einen weiteren Bereich.',
      noteDirectory: 'Falls das Arbeitsverzeichnis geändert wurde, wird es auf den Zielbereich aktualisiert.',
      move: 'Verschieben',
      queueNote: 'Dieses Gespräch wurde in dieser Sitzung geöffnet, sodass DSH die Protokolldatei bis zum Beenden offenhält. „Neu starten & verschieben“ verschiebt es beim Neustart automatisch mit derselben Sitzungs-ID.',
      queueAction: 'Neu starten & verschieben',
      queuedDone: workspace => `Verschieben nach „${workspace}“ vorgemerkt.`,
      queuedTarget: workspace => `Zielbereich: ${workspace}`,
      queuedHint: 'Beende DeepSeek Harness vollständig (⌘Q) und öffne es neu, um den Chat samt ID und Verlauf automatisch zu verschieben.',
      cancelQueued: 'Vormerkung aufheben',
      cancelledQueued: 'Vorgemerktes Verschieben abgebrochen.',
      resultDesc: 'Ergebnis des Verschiebens.',
      moveNote: 'Verschiebt dieses Gespräch unverändert samt Sitzungs-ID und Verlauf und bereinigt die Quelle.',
      moving: 'Verschiebe…',
      dndMoved: 'In anderen Bereich verschoben.',
      pendingDone: workspace => `Verschieben nach „${workspace}“ abgeschlossen.`,
      pendingBadge: target => `Beim nächsten Start nach ${target} verschieben`,
      cancel: 'Abbrechen',
      close: 'Schließen',
      confirm: 'OK',
      undo: 'Rückgängig',
      undoing: 'Mache rückgängig…',
      done: workspace => `Nach „${workspace}“ verschoben.`,
      undone: workspace => `Zurück nach „${workspace}“ verschoben.`,
      doneHint: 'Verlauf und Titel bleiben erhalten.',
      openMoved: 'Verschobenen Chat öffnen',
      staleHost: 'Client ist aktuell, aber der Host läuft noch auf einer älteren Version. Beende DeepSeek Harness (⌘Q) und starte neu.',
      errorCode: code => `Fehlercode: ${code}`,
      failedTitle: 'Verschieben fehlgeschlagen',
      retry: 'Erneut versuchen',
      targetLabel: 'Zielbereich',
    }
    TEXT_BY_LOCALE.ru = {
      menu: 'Переместить в пространство',
      deleteMenu: 'Удалить сессию',
      deleteTitle: 'Удалить сессию',
      deleteDesc: title => `Удалить «${title}»?`,
      deleteWarn: 'История переписки будет перемещена в корзину и удалена из списка. В отличие от архива, кнопки отмены нет. Если чат сейчас открыт, он скроется сразу и исчезнет после перезапуска.',
      deleteAction: 'Удалить',
      deleting: 'Удаление…',
      deletedDone: 'Сессия удалена, история перемещена в корзину.',
      title: 'Переместить в пространство',
      desc: title => (title === '' ? 'Выберите целевое пространство.' : `Выберите целевое пространство для «${title}».`),
      unnamed: 'Безымянный чат',
      currentNone: 'Сейчас не привязано ни к одному пространству.',
      current: name => `Текущее пространство: ${name}`,
      loading: 'Проверка…',
      empty: 'Нет другого пространства для переноса. Сначала создайте ещё одно пространство.',
      noteDirectory: 'Если в этом диалоге менялась рабочая папка, она обновится под целевое пространство.',
      move: 'Переместить',
      queueNote: 'Этот диалог открывался в текущем запуске, поэтому DSH держит файл журнала открытым до выхода. Нажмите «Перезапустить и переместить», чтобы перенести его автоматически при следующем запуске с тем же ID.',
      queueAction: 'Перезапустить и переместить',
      queuedDone: workspace => `Запланирован перенос в «${workspace}».`,
      queuedTarget: workspace => `Целевое пространство: ${workspace}`,
      queuedHint: 'Полностью закройте DeepSeek Harness (⌘Q) и откройте снова для автоматического переноса с сохранением ID и истории.',
      cancelQueued: 'Отменить перенос',
      cancelledQueued: 'Запланированный перенос отменён.',
      resultDesc: 'Результат переноса.',
      moveNote: 'Переносит диалог целиком, сохраняя ID сессии и историю, и очищает исходный журнал.',
      moving: 'Перемещение…',
      dndMoved: 'Перемещено в другое пространство.',
      pendingDone: workspace => `Перенос в «${workspace}» завершён.`,
      pendingBadge: target => `Перенос в ${target} запланирован на следующий запуск`,
      cancel: 'Отмена',
      close: 'Закрыть',
      confirm: 'ОК',
      undo: 'Отменить',
      undoing: 'Возврат…',
      done: workspace => `Перемещено в «${workspace}».`,
      undone: workspace => `Возвращено в «${workspace}».`,
      doneHint: 'История и название сохранены.',
      openMoved: 'Открыть перенесённый чат',
      staleHost: 'Интерфейс обновлён, но основной процесс ещё старой версии. Закройте DeepSeek Harness (⌘Q) и запустите снова.',
      errorCode: code => `Код ошибки: ${code}`,
      failedTitle: 'Не удалось переместить',
      retry: 'Повторить',
      targetLabel: 'Целевое пространство',
    }
    TEXT_BY_LOCALE.pt = {
      menu: 'Mover para espaço',
      deleteMenu: 'Excluir sessão',
      deleteTitle: 'Excluir sessão',
      deleteDesc: title => `Excluir “${title}”?`,
      deleteWarn: 'O histórico vai para a lixeira e sai da lista. Diferente de arquivar, não há botão Desfazer. Se estiver aberto agora, ele é ocultado da lista e removido ao reiniciar.',
      deleteAction: 'Excluir',
      deleting: 'Excluindo…',
      deletedDone: 'Sessão excluída e histórico enviado à lixeira.',
      title: 'Mover para espaço',
      desc: title => (title === '' ? 'Escolha um espaço de destino.' : `Escolha um espaço de destino para “${title}”.`),
      unnamed: 'Chat sem título',
      currentNone: 'Não está em nenhum espaço no momento.',
      current: name => `Espaço atual: ${name}`,
      loading: 'Verificando…',
      empty: 'Não há outro espaço de destino. Crie outro espaço primeiro.',
      noteDirectory: 'Se esta conversa mudou de pasta de trabalho, a pasta será atualizada para o espaço de destino.',
      move: 'Mover',
      queueNote: 'Esta conversa foi aberta nesta execução, então o DSH mantém o arquivo aberto até sair. Clique em “Reiniciar e mover” para movê-la automaticamente com o mesmo ID ao reiniciar.',
      queueAction: 'Reiniciar e mover',
      queuedDone: workspace => `Movimentação agendada para “${workspace}”.`,
      queuedTarget: workspace => `Espaço de destino: ${workspace}`,
      queuedHint: 'Feche totalmente o DeepSeek Harness (⌘Q) e reabra para mover automaticamente mantendo o mesmo ID e histórico.',
      cancelQueued: 'Cancelar agendamento',
      cancelledQueued: 'Agendamento cancelado.',
      resultDesc: 'Resultado da movimentação.',
      moveNote: 'Move esta conversa intacta, preservando o ID da sessão e o histórico e limpando a origem.',
      moving: 'Movendo…',
      dndMoved: 'Movida para outro espaço.',
      pendingDone: workspace => `Movimentação para “${workspace}” concluída.`,
      pendingBadge: target => `Agendada para mover para ${target} ao reiniciar`,
      cancel: 'Cancelar',
      close: 'Fechar',
      confirm: 'OK',
      undo: 'Desfazer',
      undoing: 'Desfazendo…',
      done: workspace => `Movida para “${workspace}”.`,
      undone: workspace => `Movida de volta para “${workspace}”.`,
      doneHint: 'Histórico e título preservados.',
      openMoved: 'Abrir chat movido',
      staleHost: 'O cliente foi atualizado, mas o host ainda está na versão antiga. Feche (⌘Q) e reabra o DeepSeek Harness.',
      errorCode: code => `Código do erro: ${code}`,
      failedTitle: 'Não foi possível mover',
      retry: 'Tentar novamente',
      targetLabel: 'Espaço de destino',
    }
    
    ERRORS_BY_LOCALE.es = {
      'session-open': 'Esta conversación está abierta. Elige «Reiniciar y mover» en el menú ….',
      'session-subagent': 'No se pueden mover conversaciones de subagentes.',
      'same-workspace': 'Ya está en ese espacio.',
      'workspace-not-found': 'No se encontró ese espacio. Reinicia la app e inténtalo de nuevo.',
      'workspace-missing-dir': 'La carpeta del espacio de destino no existe. Revisa la ruta.',
      'too-large': 'El historial es demasiado grande para moverlo.',
      'recovery-required': 'Un movimiento anterior no terminó. Reinicia la app e inténtalo de nuevo.',
      'storage-failed': 'No se pudo mover el historial. Se restauró el estado original.',
      'registry-failed': 'Historial movido, pero no se pudo actualizar la lista. Reinicia la app.',
      'bad-request': 'No se pudo procesar la solicitud.',
      unauthorized: 'No se pudo verificar el permiso. Recarga la app e inténtalo de nuevo.',
      network: 'No se pudo conectar con el backend. Inténtalo de nuevo.',
      fallback: 'No se pudo mover. Inténtalo de nuevo en unos momentos.',
    }
    ERRORS_BY_LOCALE.fr = {
      'session-open': 'Cette conversation est ouverte. Choisissez « Redémarrer et déplacer » dans le menu ….',
      'session-subagent': 'Les conversations de sous-agent ne peuvent pas être déplacées.',
      'same-workspace': 'Déjà dans cet espace.',
      'workspace-not-found': 'Espace introuvable. Redémarrez l’application et réessayez.',
      'workspace-missing-dir': 'Le dossier de l’espace cible n’existe pas. Vérifiez le chemin.',
      'too-large': 'L’historique de conversation est trop volumineux pour être déplacé.',
      'recovery-required': 'Un déplacement précédent ne s’est pas terminé. Redémarrez et réessayez.',
      'storage-failed': 'Impossible de déplacer l’historique. État d’origine restauré.',
      'registry-failed': 'Historique déplacé, mais la liste n’a pas pu être actualisée. Redémarrez l’app.',
      'bad-request': 'Impossible de traiter la requête.',
      unauthorized: 'Impossible de vérifier les droits. Rechargez l’app et réessayez.',
      network: 'Connexion au backend impossible. Réessayez plus tard.',
      fallback: 'Déplacement impossible. Réessayez bientôt.',
    }
    ERRORS_BY_LOCALE.de = {
      'session-open': 'Dieses Gespräch ist geöffnet. Wähle „Neu starten & verschieben“ im Menü ….',
      'session-subagent': 'Unteragenten-Gespräche können nicht verschoben werden.',
      'same-workspace': 'Bereits in diesem Bereich.',
      'workspace-not-found': 'Bereich nicht gefunden. App neu starten und erneut versuchen.',
      'workspace-missing-dir': 'Der Ordner des Zielbereichs existiert nicht. Pfad prüfen.',
      'too-large': 'Der Gesprächsverlauf ist zum Verschieben zu groß.',
      'recovery-required': 'Ein vorheriges Verschieben wurde nicht abgeschlossen. App neu starten.',
      'storage-failed': 'Verlauf konnte nicht verschoben werden. Ursprungszustand wiederhergestellt.',
      'registry-failed': 'Verlauf verschoben, aber Liste nicht aktualisiert. App neu starten.',
      'bad-request': 'Anfrage konnte nicht verarbeitet werden.',
      unauthorized: 'Berechtigung konnte nicht geprüft werden. App neu laden und erneut versuchen.',
      network: 'Keine Verbindung zum Backend. Später erneut versuchen.',
      fallback: 'Verschieben fehlgeschlagen. Später erneut versuchen.',
    }
    ERRORS_BY_LOCALE.ru = {
      'session-open': 'Этот диалог открыт. Выберите «Перезапустить и переместить» в меню ….',
      'session-subagent': 'Диалоги субагентов нельзя перемещать.',
      'same-workspace': 'Уже в этом пространстве.',
      'workspace-not-found': 'Пространство не найдено. Перезапустите приложение и повторите попытку.',
      'workspace-missing-dir': 'Папка целевого пространства не существует. Проверьте путь.',
      'too-large': 'История переписки слишком велика для переноса.',
      'recovery-required': 'Предыдущий перенос не завершился. Перезапустите приложение и повторите.',
      'storage-failed': 'Не удалось перенести историю. Исходное состояние восстановлено.',
      'registry-failed': 'История перенесена, но список не обновился. Перезапустите приложение.',
      'bad-request': 'Не удалось обработать запрос.',
      unauthorized: 'Не удалось подтвердить права на перенос. Обновите окно и повторите.',
      network: 'Нет связи с приложением. Повторите попытку.',
      fallback: 'Не удалось переместить. Повторите позже.',
    }
    ERRORS_BY_LOCALE.pt = {
      'session-open': 'Esta conversa está aberta. Escolha “Reiniciar e mover” no menu ….',
      'session-subagent': 'Conversas de subagente não podem ser movidas.',
      'same-workspace': 'Já está nesse espaço.',
      'workspace-not-found': 'Espaço não encontrado. Reinicie o app e tente novamente.',
      'workspace-missing-dir': 'A pasta do espaço de destino não existe. Verifique o caminho.',
      'too-large': 'O histórico é grande demais para mover.',
      'recovery-required': 'Uma movimentação anterior não terminou. Reinicie o app e tente novamente.',
      'storage-failed': 'Não foi possível mover o histórico. Estado original restaurado.',
      'registry-failed': 'Histórico movido, mas a lista não atualizou. Reinicie o app.',
      'bad-request': 'Não foi possível processar a solicitação.',
      unauthorized: 'Não foi possível verificar a permissão. Recarregue o app e tente novamente.',
      network: 'Não foi possível conectar ao backend. Tente novamente.',
      fallback: 'Não foi possível mover. Tente novamente em instantes.',
    }
    
    const DWM_LOCALES = ['ko', 'en', 'zh', 'ja', 'es', 'fr', 'de', 'ru', 'pt']
    function normalizeDwmLocale(locale, fallback = 'ko') {
      const raw = String(locale ?? '').trim().toLowerCase()
      if (!raw) return fallback
      const base = raw.split(/[-_]/)[0]
      return DWM_LOCALES.includes(base) ? base : 'en'
    }
    
    let dwmLocaleSource = null
    const dwmLocaleListeners = new Set()
    function currentDwmLocale(fallback = 'ko') {
      const active = dwmLocaleSource?.getLocale?.()?.active
      const htmlLang = typeof document !== 'undefined' ? document.documentElement?.lang : ''
      return (active || htmlLang) ? normalizeDwmLocale(active || htmlLang, fallback) : fallback
    }
    function attachDwmLocale(source) {
      dwmLocaleSource = source
      const emit = () => { for (const fn of dwmLocaleListeners) fn() }
      const unsub = typeof source?.subscribe === 'function' ? source.subscribe(emit) : () => {}
      emit()
      return () => { unsub(); if (dwmLocaleSource === source) dwmLocaleSource = null; emit() }
    }
    function currentDwmText(locale = currentDwmLocale()) {
      return TEXT_BY_LOCALE[normalizeDwmLocale(locale)] ?? TEXT_BY_LOCALE.en
    }
    function useDwmText() {
      const locale = React.useSyncExternalStore(
        listener => { dwmLocaleListeners.add(listener); return () => dwmLocaleListeners.delete(listener) },
        () => currentDwmLocale(),
        () => 'ko',
      )
      return currentDwmText(locale)
    }
    
    function errorText(error, locale = currentDwmLocale()) {
      const map = ERRORS_BY_LOCALE[normalizeDwmLocale(locale)] ?? ERRORS_BY_LOCALE.en
      const code = error && typeof error === 'object' ? error.code : undefined
      if (typeof code === 'string' && Object.hasOwn(map, code)) return map[code]
      return map.fallback
    }
    
    let services = { uiWorkspace: null, sessions: null }
    
    function bindServices(uiWorkspace, sessions) {
      services = { uiWorkspace, sessions }
    }
    
    function openSessionById(sessionId) {
      try {
        services.uiWorkspace?.openSession(sessionId)
        return true
      } catch {
        return false
      }
    }
    
    async function refreshSessions() {
      try {
        await services.sessions?.refresh()
      } catch {
        // 목록 새로 고침 실패는 삭제 결과를 되돌리지 않는다.
      }
    }
    
    class MoveFailure extends Error {
      constructor(code, message) {
        super(message)
        this.name = 'MoveFailure'
        this.code = code
      }
    }
    
    async function moveApi(body, signal) {
      let response
      try {
        response = await fetch('/api/workspace-move', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
          credentials: 'same-origin',
          cache: 'no-store',
          signal,
        })
      } catch (error) {
        if (error && error.name === 'AbortError') throw error
        throw new MoveFailure('network', 'network')
      }
      if (response.status === 401 || response.status === 403) throw new MoveFailure('unauthorized', 'unauthorized')
      let payload
      try {
        payload = await response.json()
      } catch {
        throw new MoveFailure('network', 'bad response')
      }
      if (payload === null || typeof payload !== 'object' || payload.ok !== true) {
        const failure = payload && typeof payload === 'object' ? payload.error : undefined
        throw new MoveFailure(failure?.code ?? 'failed', failure?.message ?? 'failed')
      }
      return payload.value
    }
    
    /** 호스트가 로그를 놓는 데 잠깐 걸릴 수 있어, session-open일 때만 몇 번 더 시도한다. */
    async function moveWithRetry(body, options = {}) {
      const attempts = options.attempts ?? 10
      const waitMs = options.waitMs ?? 300
      let last
      for (let index = 0; index < attempts; index += 1) {
        try {
          return await moveApi(body)
        } catch (failure) {
          last = failure
          if (failure?.code !== 'session-open') throw failure
          await new Promise(resolve => setTimeout(resolve, waitMs))
        }
      }
      throw last
    }
    
    function targetWorkspaces(items, sourceWorkspaceId) {
      return items.filter(item => item.workspaceId !== sourceWorkspaceId)
    }
    
    function duplicateTitles(items) {
      const counts = new Map()
      for (const item of items) counts.set(item.title, (counts.get(item.title) ?? 0) + 1)
      return new Set([...counts].filter(([, count]) => count > 1).map(([title]) => title))
    }
    
    function trailingSegments(targetPath) {
      return String(targetPath).split('/').filter(segment => segment.length > 0)
    }
    
    function pathSuffix(item, others) {
      const mine = trailingSegments(item.path)
      for (let count = 1; count <= mine.length; count += 1) {
        const tail = mine.slice(-count).join('/')
        const clash = others.some(other => {
          if (other.workspaceId === item.workspaceId) return false
          const segments = trailingSegments(other.path)
          return count <= segments.length && segments.slice(-count).join('/') === tail
        })
        if (!clash) return tail
      }
      return mine.join('/')
    }
    
    function targetRows(items, sourceWorkspaceId) {
      const targets = targetWorkspaces(items, sourceWorkspaceId)
      const duplicated = duplicateTitles(targets)
      return targets.map(item => ({
        id: item.workspaceId,
        title: item.title,
        path: item.path,
        suffix: duplicated.has(item.title) ? pathSuffix(item, targets) : '',
      }))
    }
    
    function createToastStore() {
      let toast = null
      const listeners = new Set()
      return {
        get: () => toast,
        set(next) {
          toast = next
          for (const listener of [...listeners]) listener()
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
      }
    }
    
    const toastStore = createToastStore()
    let toastSeq = 0
    
    function showToast(text, tone = 'info', ms = 5000) {
      const toast = { id: (toastSeq += 1), text, tone }
      toastStore.set(toast)
      if (ms > 0) {
        setTimeout(() => {
          if (toastStore.get()?.id === toast.id) toastStore.set(null)
        }, ms)
      }
      return toast.id
    }
    
    function MoveToast() {
      const toast = React.useSyncExternalStore(toastStore.subscribe, toastStore.get, toastStore.get)
      if (toast === null) return null
      return h('div', {
        className: `dwm-toast dwm-toast-${toast.tone}`,
        role: toast.tone === 'error' ? 'alert' : 'status',
      }, toast.text)
    }
    
    function createPendingStore() {
      let byId = {}
      const listeners = new Set()
      return {
        get: () => byId,
        set(next) {
          byId = next
          for (const listener of [...listeners]) listener()
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
      }
    }
    
    const pendingStore = createPendingStore()
    
    let deleteCapability = false
    const capabilityListeners = new Set()
    
    function applyPendingStatus(value) {
      const next = {}
      for (const entry of value.pending ?? []) next[entry.sessionId] = entry.targetTitle
      pendingStore.set(next)
      const nextCapability = value.capabilities?.delete === true
      if (nextCapability !== deleteCapability) {
        deleteCapability = nextCapability
        for (const listener of [...capabilityListeners]) listener()
      }
      return value.completed ?? []
    }
    
    function deleteAvailable() {
      return deleteCapability
    }
    
    function subscribeDeleteCapability(listener) {
      capabilityListeners.add(listener)
      return () => { capabilityListeners.delete(listener) }
    }
    
    async function refreshPending() {
      try {
        const value = await moveApi({ action: 'pending' })
        const completed = applyPendingStatus(value)
        if (completed.length > 0) {
          const t = currentDwmText()
          for (const entry of completed) {
            showToast(t.pendingDone(entry.targetTitle), 'success', 9000)
          }
          await moveApi({ action: 'ack', ids: completed.map(entry => entry.sessionId) }).catch(() => {})
        }
      } catch {
        // 예전 Host이거나 잠깐 실패한 경우. 배지 없이 나머지 기능은 그대로 동작한다.
      }
    }
    
    function usePendingTarget(sessionId) {
      return React.useSyncExternalStore(
        pendingStore.subscribe,
        () => pendingStore.get()[sessionId] ?? null,
        () => null,
      )
    }
    
    function MoveBadge({ sessionId }) {
      const t = useDwmText()
      const target = usePendingTarget(sessionId)
      if (target === null || target === undefined) return null
      const label = t.pendingBadge(target)
      return h('span', {
        className: 'dwm-badge',
        title: label,
        role: 'img',
        'aria-label': label,
      }, `→ ${target}`)
    }
    
    function createDeleteRequestStore() {
      let request = null
      const listeners = new Set()
      return {
        get: () => request,
        set(next) {
          request = next
          for (const listener of [...listeners]) listener()
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
      }
    }
    
    const deleteRequest = createDeleteRequestStore()
    
    function parseRowKey(key) {
      if (typeof key !== 'string') return { kind: 'other' }
      if (key === 'empty') return { kind: 'empty' }
      if (key.startsWith('workspace:')) return { kind: 'workspace', group: key.slice('workspace:'.length) }
      if (key.startsWith('session:')) return { kind: 'session', id: key.slice('session:'.length) }
      if (key.startsWith('overflow:')) return { kind: 'overflow', group: key.slice('overflow:'.length) }
      return { kind: 'other' }
    }
    
    /** 행 키 목록에서 각 행이 속한 작업 공간(그룹)을 문서 순서대로 계산한다. */
    function groupMapOf(keys) {
      let group = null
      const map = new Map()
      for (const key of keys) {
        const parsed = parseRowKey(key)
        if (parsed.kind === 'workspace') group = parsed.group
        map.set(key, group)
      }
      return map
    }
    
    /** 지금 가리키는 행이 옮겨도 되는 다른 작업 공간이면 그 id를, 아니면 null을 돌려준다. */
    function dropTargetFor(key, sourceGroup, groups) {
      const parsed = parseRowKey(key)
      let group = null
      if (parsed.kind === 'workspace') group = parsed.group
      else if (parsed.kind === 'session' || parsed.kind === 'overflow') group = groups?.get(key) ?? null
      if (group === null || group === undefined || group === '' || group === sourceGroup) return null
      return group
    }
    
    let currentDrag = null
    
    function installDragMove() {
      const onDragStart = event => {
        const row = event.target instanceof Element ? event.target.closest('[data-row-key^="session:"]') : null
        if (row === null) return
        const id = parseRowKey(row.getAttribute('data-row-key')).id
        if (typeof id !== 'string' || id.length === 0) return
        const scope = row.closest('[role="tree"]') ?? document
        const rows = [...scope.querySelectorAll('[data-row-key]')]
        const groups = new Map()
        const headers = new Map()
        let group = null
        for (const element of rows) {
          const key = element.getAttribute('data-row-key') ?? ''
          const parsed = parseRowKey(key)
          if (parsed.kind === 'workspace') {
            group = parsed.group
            headers.set(parsed.group, element)
          }
          groups.set(element, group)
        }
        currentDrag = {
          sessionId: id,
          sourceGroup: groups.get(row) ?? null,
          groups,
          headers,
          target: null,
          header: null,
        }
      }
    
      const onDragOver = event => {
        if (currentDrag === null) return
        const element = event.target instanceof Element ? event.target.closest('[data-row-key]') : null
        const target = element === null ? null : dropTargetFor(element.getAttribute('data-row-key'), currentDrag.sourceGroup, currentDrag.groups)
        if (target === null) {
          clearDropTarget()
          return
        }
        event.preventDefault()
        if (event.dataTransfer !== null) event.dataTransfer.dropEffect = 'move'
        if (currentDrag.target === target) return
        clearDropTarget()
        currentDrag.target = target
        const header = currentDrag.headers.get(target)
        if (header !== undefined) {
          header.dataset.dwmDrop = '1'
          currentDrag.header = header
        }
      }
    
      const onDrop = event => {
        if (currentDrag === null || currentDrag.target === null) return
        const { sessionId, target } = currentDrag
        event.preventDefault()
        event.stopPropagation()
        endDrag()
        void moveByDrop(sessionId, target)
      }
    
      const onDragEnd = () => { endDrag() }
    
      function clearDropTarget() {
        if (currentDrag?.header != null) delete currentDrag.header.dataset.dwmDrop
        if (currentDrag !== null) {
          currentDrag.target = null
          currentDrag.header = null
        }
      }
    
      function endDrag() {
        clearDropTarget()
        currentDrag = null
      }
    
      document.addEventListener('dragstart', onDragStart, true)
      document.addEventListener('dragover', onDragOver, true)
      document.addEventListener('drop', onDrop, true)
      document.addEventListener('dragend', onDragEnd, true)
      return () => {
        document.removeEventListener('dragstart', onDragStart, true)
        document.removeEventListener('dragover', onDragOver, true)
        document.removeEventListener('drop', onDrop, true)
        document.removeEventListener('dragend', onDragEnd, true)
        endDrag()
      }
    }
    
    async function moveByDrop(sessionId, targetWorkspaceId) {
      try {
        // 열린 대화는 바로 옮길 수 없다. 메뉴로 보내지 않고, 대상 작업 공간을 미리 고른 확인 창을 연다.
        const info = await moveApi({ action: 'preflight', sessionId })
        if (info.blocked !== null && info.blocked !== undefined) {
          showToast(errorText(info.blocked), 'error', 8000)
          return
        }
        if (info.open === true) {
          moveRequest.set({ sessionId, title: '', targetWorkspaceId })
          return
        }
        const t = currentDwmText()
        showToast(t.moving, 'progress', 0)
        await moveWithRetry({ action: 'move', sessionId, targetWorkspaceId })
        void refreshPending()
        showToast(t.dndMoved, 'success', 7000)
      } catch (failure) {
        showToast(errorText(failure), 'error', 8000)
      }
    }
    
    function cssEscape(value) {
      if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(String(value))
      return String(value).replace(/["\\]/g, '\\$&')
    }
    
    function focusRowBack(sessionId) {
      try {
        const row = document.querySelector(`[data-row-key="session:${cssEscape(sessionId)}"]`)
        if (row !== null && typeof row.focus === 'function') row.focus({ preventScroll: true })
      } catch {
        // 줄을 못 찾으면 포커스만 포기한다. 옮긴 결과에는 영향이 없다.
      }
    }
    
    const DELETE_ICON_KEY = 'workspace.delete'
    const MOVE_ICON_KEY = 'dsh-workspace-move.folder-move'
    
    function FolderMoveIcon() {
      const line = { stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' }
      return h('svg', {
        width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', strokeWidth: 1,
        'aria-hidden': 'true', 'data-icon': 'dsh-workspace-move-folder-move',
      },
      h('path', {
        d: 'M1.50439 3.11059C1.50439 2.55831 1.95211 2.1106 2.50439 2.1106H5.43389C5.67773 2.1106 5.91318 2.19969 6.09593 2.36113L7.71649 3.79265C7.89924 3.95409 8.1347 4.04319 8.3785 4.04319H13.4958C14.0481 4.04319 14.4958 4.4909 14.4958 5.04319V12.8894C14.4958 13.4417 14.0481 13.8894 13.4958 13.8894H2.50439C1.95211 13.8894 1.50439 13.4417 1.50439 12.8894V4.04319V3.11059Z',
        stroke: 'currentColor',
      }),
      h('path', { d: 'M4.6 8.95H11.1', ...line }),
      h('path', { d: 'M8.85 6.7L11.1 8.95L8.85 11.2', ...line }))
    }
    
    const deleteCapabilitySource = {
      subscribe: listener => subscribeDeleteCapability(listener),
      getSnapshot: () => deleteAvailable(),
    }
    
    function moveMenuAction({ sessionId, displayTitle }) {
      const t = currentDwmText()
      return {
        id: 'move', label: t.menu, icon: { key: MOVE_ICON_KEY },
        run: () => { moveRequest.set({ sessionId, title: displayTitle || t.unnamed }) },
      }
    }
    
    function deleteMenuAction({ sessionId, displayTitle }) {
      const t = currentDwmText()
      return {
        id: 'delete', label: t.deleteMenu, icon: { key: DELETE_ICON_KEY }, danger: true, afterContent: true,
        run: () => { deleteRequest.set({ sessionId, title: displayTitle || t.unnamed }) },
      }
    }
    
    function registerSessionMenus(ctx) {
      ctx.slots.inject('contextMenu.icon', () => ctx.slots.register(
        { name: 'contextMenu.icon', key: MOVE_ICON_KEY },
        FolderMoveIcon,
      ))
      ctx.effect(() => ctx.contextMenus.register({
        id: 'dsh-workspace-move.move', target: 'session', order: 550,
        resolve: target => [moveMenuAction(target)],
      }), 'dsh-workspace-move: move menu')
      ctx.effect(() => ctx.contextMenus.register({
        id: 'dsh-workspace-move.delete', target: 'session', order: 650,
        observe: () => [deleteCapabilitySource],
        resolve: target => (deleteAvailable() ? [deleteMenuAction(target)] : []),
      }), 'dsh-workspace-move: delete menu')
    }
    
    function MoveDialog({ useWorkspaces }) {
      const request = React.useSyncExternalStore(moveRequest.subscribe, moveRequest.get, moveRequest.get)
      if (request === null) return null
      return h(MoveDialogBody, { key: request.sessionId, request, useWorkspaces })
    }
    
    function MoveDialogBody({ request, useWorkspaces }) {
      const TEXT = useDwmText()
      const workspaces = useWorkspaces(state => state.items)
      const dialogRef = useRef(null)
      const [attempt, setAttempt] = useState(0)
      const [phase, setPhase] = useState('loading')
      const [info, setInfo] = useState(null)
      const [selected, setSelected] = useState('')
      const [error, setError] = useState(null)
      const [result, setResult] = useState(null)
    
      const sourceWorkspaceId = info === null ? null : info.sourceWorkspaceId
      const sourceTitle = workspaces.find(workspace => workspace.workspaceId === sourceWorkspaceId)?.title ?? null
      const rows = targetRows(workspaces, sourceWorkspaceId)
      const blocked = info === null ? null : info.blocked
      const canQueue = info !== null && info.open === true && info.queue === true && info.trueMove === true
      const staleHost = info !== null && (info.hostRevision === undefined || info.hostRevision === null)
      const listVisible = blocked === null && !staleHost
      const moving = phase === 'moving'
    
      useEffect(() => {
        let alive = true
        const controller = new AbortController()
        moveApi({ action: 'preflight', sessionId: request.sessionId }, controller.signal)
          .then(value => {
            if (!alive) return
            setInfo(value)
            setPhase('ready')
          })
          .catch(failure => {
            if (!alive || failure?.name === 'AbortError') return
            setError(failure)
            setPhase('error')
          })
        return () => { alive = false; controller.abort() }
      }, [request.sessionId, attempt])
    
      useEffect(() => {
        const node = dialogRef.current
        if (node !== null && typeof node.focus === 'function') node.focus({ preventScroll: true })
      }, [])
    
      useEffect(() => {
        if (phase !== 'ready' || selected !== '' || rows.length === 0) return
        const wanted = request.targetWorkspaceId
        setSelected(rows.some(row => row.id === wanted) ? wanted : rows[0].id)
      }, [phase, selected, rows.length, request.targetWorkspaceId])
    
      const close = () => {
        if (moving) return
        moveRequest.set(null)
        focusRowBack(request.sessionId)
      }
    
      const retryPreflight = () => {
        setInfo(null)
        setSelected('')
        setError(null)
        setPhase('loading')
        setAttempt(value => value + 1)
      }
    
      const run = async () => {
        if (selected === '' || moving || blocked !== null) return
        setPhase('moving')
        setError(null)
        try {
          const value = await moveWithRetry({ action: 'move', sessionId: request.sessionId, targetWorkspaceId: selected })
          const workspaceTitle = rows.find(row => row.id === selected)?.title ?? value.toWorkspaceId
          setResult({ kind: 'done', workspaceTitle, openId: request.sessionId, reopened: false })
          setPhase('done')
        } catch (failure) {
          setError(failure)
          setPhase('ready')
        }
      }
    
      const queueRun = async () => {
        if (selected === '' || moving || blocked !== null) return
        setPhase('moving')
        setError(null)
        try {
          await moveWithRetry({ action: 'queue', sessionId: request.sessionId, targetWorkspaceId: selected })
          void refreshPending()
          const workspaceTitle = rows.find(row => row.id === selected)?.title ?? selected
          setResult({ kind: 'queued', workspaceTitle })
          setPhase('queued')
        } catch (failure) {
          setError(failure)
          setPhase('ready')
        }
      }
    
      const cancelQueue = async () => {
        if (moving) return
        setPhase('moving')
        setError(null)
        try {
          await moveApi({ action: 'cancel', sessionId: request.sessionId })
          void refreshPending()
          setResult({ kind: 'cancelled' })
          setPhase('cancelled')
        } catch (failure) {
          setError(failure)
          setPhase('queued')
        }
      }
    
      const undo = async () => {
        if (sourceWorkspaceId === null || moving) return
        setPhase('moving')
        setError(null)
        try {
          await moveWithRetry({ action: 'move', sessionId: request.sessionId, targetWorkspaceId: sourceWorkspaceId })
          setResult({ kind: 'undone', workspaceTitle: sourceTitle ?? sourceWorkspaceId })
          setPhase('undone')
        } catch (failure) {
          setError(failure)
          setPhase('done')
        }
      }
    
      const openMoved = () => {
        const id = result?.openId ?? request.sessionId
        moveRequest.set(null)
        openSessionById(id)
      }
    
      const onKeyDown = event => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          close()
          return
        }
        if (event.key !== 'Tab') return
        const node = dialogRef.current
        if (node === null) return
        const focusable = [...node.querySelectorAll('button:not([disabled]), input:not([disabled])')]
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    
      const warning = message => h('div', { className: 'dwm-warning', role: 'alert' }, message)
      const errorBox = (message, code) => h('div', { className: 'dwm-error', role: 'alert' },
        h('span', { className: 'dwm-error-text' }, message),
        typeof code === 'string' && code !== '' ? h('span', { className: 'dwm-code' }, TEXT.errorCode(code)) : null)
    
      let body
      if (phase === 'loading') {
        body = h('p', { className: 'dwm-status', role: 'status' }, TEXT.loading)
      } else if (phase === 'error') {
        body = h(React.Fragment, null,
          errorBox(errorText(error), error?.code),
          h('div', { className: 'dwm-actions' },
            h('button', { type: 'button', className: 'dwm-button', onClick: close }, TEXT.confirm),
            h('button', { type: 'button', className: 'dwm-button dwm-primary', onClick: retryPreflight }, TEXT.retry)
          )
        )
      } else if (phase === 'queued') {
        body = h(React.Fragment, null,
          h('p', { className: 'dwm-done', role: 'status' }, TEXT.queuedDone(result.workspaceTitle)),
          h('p', { className: 'dwm-current' }, TEXT.queuedTarget(result.workspaceTitle)),
          h('p', { className: 'dwm-hint' }, TEXT.queuedHint),
          error !== null ? errorBox(errorText(error), error.code) : null,
          h('div', { className: 'dwm-actions' },
            h('button', { type: 'button', className: 'dwm-button', disabled: moving, onClick: close }, TEXT.confirm),
            info !== null && info.cancel === true && !moving
              ? h('button', { type: 'button', className: 'dwm-button', onClick: cancelQueue }, TEXT.cancelQueued)
              : null
          )
        )
      } else if (phase === 'cancelled') {
        body = h(React.Fragment, null,
          h('p', { className: 'dwm-done', role: 'status' }, TEXT.cancelledQueued),
          h('div', { className: 'dwm-actions' },
            h('button', { type: 'button', className: 'dwm-button dwm-primary', onClick: close }, TEXT.confirm)
          )
        )
      } else if (phase === 'done' || phase === 'undone') {
        body = h(React.Fragment, null,
          h('p', { className: 'dwm-done', role: 'status' }, result.kind === 'undone'
            ? TEXT.undone(result.workspaceTitle)
            : TEXT.done(result.workspaceTitle)),
          h('p', { className: 'dwm-hint' }, TEXT.doneHint),
          error !== null ? errorBox(errorText(error), error.code) : null,
          h('div', { className: 'dwm-actions' },
            h('button', { type: 'button', className: 'dwm-button', onClick: close }, TEXT.confirm),
            result.kind === 'done' && sourceWorkspaceId !== null
              ? h('button', { type: 'button', className: 'dwm-button', disabled: moving, onClick: undo },
                moving ? TEXT.undoing : TEXT.undo)
              : null,
            result.kind === 'done' && result.reopened !== true
              ? h('button', { type: 'button', className: 'dwm-button dwm-primary', onClick: openMoved }, TEXT.openMoved)
              : null
          )
        )
      } else {
        body = h(React.Fragment, null,
          staleHost ? warning(TEXT.staleHost) : blocked !== null ? errorBox(errorText(blocked), blocked.code) : null,
          !staleHost && blocked === null
            ? canQueue ? warning(TEXT.queueNote) : h('p', { className: 'dwm-note' }, TEXT.moveNote)
            : null,
          listVisible && rows.length === 0 ? warning(TEXT.empty) : null,
          listVisible && rows.length > 0
            ? h('div', { className: 'dwm-list', role: 'radiogroup', 'aria-label': TEXT.targetLabel },
              rows.map(row => h('label', { key: row.id, className: 'dwm-option' },
                h('input', {
                  type: 'radio',
                  name: `dwm-target-${request.sessionId}`,
                  value: row.id,
                  checked: selected === row.id,
                  disabled: moving,
                  onChange: () => setSelected(row.id),
                }),
                h('span', { className: 'dwm-option-text' },
                  h('span', { className: 'dwm-option-title' }, row.title),
                  row.suffix !== '' ? h('span', { className: 'dwm-option-path' }, row.suffix) : null
                )
              ))
            )
            : null,
          h('p', { className: 'dwm-note' }, TEXT.noteDirectory),
          error !== null ? errorBox(errorText(error), error.code) : null,
          moving ? h('p', { className: 'dwm-status', role: 'status' }, TEXT.moving) : null,
          h('div', { className: 'dwm-actions' },
            h('button', { type: 'button', className: 'dwm-button', disabled: moving, onClick: close }, TEXT.cancel),
            moving || staleHost ? null : canQueue
              ? h('button', {
                type: 'button',
                className: 'dwm-button dwm-primary',
                disabled: selected === '' || blocked !== null,
                onClick: queueRun,
              }, TEXT.queueAction)
              : h('button', {
                type: 'button',
                className: 'dwm-button dwm-primary',
                disabled: selected === '' || blocked !== null,
                onClick: run,
              }, TEXT.move)
          )
        )
      }
    
      return h('div', {
        className: 'dwm-backdrop',
        onMouseDown: event => { if (event.target === event.currentTarget) close() },
      }, h('div', {
        className: 'dwm-dialog',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'dwm-title',
        'aria-describedby': 'dwm-desc',
        tabIndex: -1,
        ref: dialogRef,
        onKeyDown,
      },
      h('h2', { className: 'dwm-title', id: 'dwm-title' }, TEXT.title),
      h('p', { className: 'dwm-desc', id: 'dwm-desc' }, phase === 'ready' || phase === 'loading' || phase === 'error' || phase === 'moving'
        ? TEXT.desc(request.title)
        : TEXT.resultDesc),
      h('p', { className: 'dwm-current' }, sourceTitle === null ? TEXT.currentNone : TEXT.current(sourceTitle)),
      body
      ))
    }
    
    function DeleteDialog() {
      const request = React.useSyncExternalStore(deleteRequest.subscribe, deleteRequest.get, deleteRequest.get)
      if (request === null) return null
      return h(DeleteDialogBody, { key: request.sessionId, request })
    }
    
    function DeleteDialogBody({ request }) {
      const TEXT = useDwmText()
      const dialogRef = useRef(null)
      const [phase, setPhase] = useState('ready')
      const [error, setError] = useState(null)
      const busy = phase === 'deleting'
    
      useEffect(() => {
        const node = dialogRef.current
        if (node !== null && typeof node.focus === 'function') node.focus({ preventScroll: true })
      }, [])
    
      const close = () => {
        if (busy) return
        deleteRequest.set(null)
        focusRowBack(request.sessionId)
      }
    
      const confirm = async () => {
        if (busy) return
        setPhase('deleting')
        setError(null)
        try {
          await moveApi({ action: 'delete', sessionId: request.sessionId })
          await refreshSessions()
          setPhase('done')
        } catch (failure) {
          setError(failure)
          setPhase('ready')
        }
      }
    
      const onKeyDown = event => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          close()
        }
      }
    
      const errorBox = (message, code) => h('div', { className: 'dwm-error', role: 'alert' },
        h('span', { className: 'dwm-error-text' }, message),
        typeof code === 'string' && code !== '' ? h('span', { className: 'dwm-code' }, TEXT.errorCode(code)) : null)
    
      let body
      if (phase === 'done') {
        body = h(React.Fragment, null,
          h('p', { className: 'dwm-done', role: 'status' }, TEXT.deletedDone),
          h('div', { className: 'dwm-actions' },
            h('button', { type: 'button', className: 'dwm-button dwm-primary', onClick: close }, TEXT.confirm)
          )
        )
      } else {
        body = h(React.Fragment, null,
          h('div', { className: 'dwm-warning', role: 'alert' }, TEXT.deleteWarn),
          error !== null ? errorBox(errorText(error), error.code) : null,
          busy ? h('p', { className: 'dwm-status', role: 'status' }, TEXT.deleting) : null,
          h('div', { className: 'dwm-actions' },
            h('button', { type: 'button', className: 'dwm-button', disabled: busy, onClick: close }, TEXT.cancel),
            h('button', { type: 'button', className: 'dwm-button dwm-danger', disabled: busy, onClick: confirm }, TEXT.deleteAction)
          )
        )
      }
    
      return h('div', {
        className: 'dwm-backdrop',
        onMouseDown: event => { if (event.target === event.currentTarget) close() },
      }, h('div', {
        className: 'dwm-dialog',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'dwm-delete-title',
        tabIndex: -1,
        ref: dialogRef,
        onKeyDown,
      },
      h('h2', { className: 'dwm-title', id: 'dwm-delete-title' }, TEXT.deleteTitle),
      h('p', { className: 'dwm-desc' }, TEXT.deleteDesc(request.title)),
      body
      ))
    }

    function MoveOverlay({ useWorkspaces }) {
      return h(React.Fragment, null,
        h(MoveDialog, { useWorkspaces }),
        h(DeleteDialog),
        h(MoveToast))
    }

    return {
      inject: ['slots', 'contextMenus', 'uiWorkspace', 'sessions'],
      apply(ctx) {
        bindServices(ctx.uiWorkspace, ctx.sessions)
        if (typeof ctx.inject === 'function') {
          ctx.inject(['locale'], (scope) => {
            if (!scope?.locale) return
            scope.effect(() => attachDwmLocale(scope.locale), 'dsh-workspace-move: locale')
          })
        } else if (ctx.locale) {
          ctx.effect(() => attachDwmLocale(ctx.locale), 'dsh-workspace-move: locale direct')
        }
        ctx.effect(() => {
          const tag = document.createElement('style')
          tag.dataset.plugin = 'dsh-workspace-move'
          tag.dataset.version = VERSION
          tag.textContent = STYLE_TEXT
          document.head.appendChild(tag)
          return () => tag.remove()
        }, 'dsh-workspace-move: styles')

        registerSessionMenus(ctx)
        ctx.slots.inject('shell.overlay', () => ctx.slots.register(
          { name: 'shell.overlay', id: 'dsh-workspace-move.dialog' },
          MoveOverlay,
        ))
        ctx.slots.inject('sidebar.session.row.trailing', () => ctx.slots.register(
          { name: 'sidebar.session.row.trailing', id: 'dsh-workspace-move.pending', order: 60 },
          MoveBadge,
        ))
        ctx.effect(() => installDragMove(), 'dsh-workspace-move: cross-workspace drag')
        void refreshPending()
      },
    }
  },
})
