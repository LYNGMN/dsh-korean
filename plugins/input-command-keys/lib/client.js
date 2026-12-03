// DSH 명령 단축키와 입력창 계획 칩의 화면 쪽 번들.
// 이 파일(lib/client.js)은 scripts/build.mjs가 src/client.template.js·src/*.js·src/style.css로 만든다. 직접 고치지 않는다.
window.__ModuleLoader__.load({
  id: '@dsh-korean/input-command-keys',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useSyncExternalStore, useLayoutEffect, useRef } = React
    const VERSION = "1.2.0"
    const STYLE_TEXT = "/* 입력창 아래 줄 오른쪽의 목표 표시와 계획 칩. 크기·색·켜짐 움직임은 옆 검색 칩(dsh-search)과 맞춘다. */\n.dsh-command-keys-entry {\n  position: relative;\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n}\n\n.dsh-command-keys-chip {\n  position: relative;\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n  gap: 4px;\n  height: 28px;\n  margin: 0;\n  padding: 0 7px;\n  border: none;\n  border-radius: var(--dsw-radius-sm, 6px);\n  outline: none;\n  background: transparent;\n  color: var(--dsw-alias-label-secondary, #374151);\n  font: inherit;\n  font-size: 13px;\n  font-weight: 500;\n  line-height: 20px;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background-color .18s ease, color .18s ease;\n}\n\n/* 누르는 자리를 위아래로 넓혀 44px를 맞춘다(보이는 높이는 28px 그대로). */\n.dsh-command-keys-chip::before {\n  content: '';\n  position: absolute;\n  inset: -8px 0;\n}\n\n.dsh-command-keys-chip[data-state='on'] {\n  background: var(--dsw-alias-state-business-tertiary, rgba(61, 123, 224, .12));\n  color: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3d7be0) 75%, var(--dsw-alias-label-primary, #1f1f1f));\n}\n\n/* 계획·목표 켜짐: 색만으로 알리지 않도록 오른쪽 위에 채운 점을 단다. 사람이 켤 때(data-motion) 칩이 살짝 튀고 점이 커지며 계획은 체크 획이 그려진다.\n   꺼질 때는 배경·색만 부드럽게 빠진다. 검색 칩도 같은 움직임이다. */\n.dsh-command-keys-chip[data-motion][data-state='on'] {\n  animation: dsh-command-keys-pop .26s ease-out;\n}\n\n.dsh-command-keys-chip[data-state='on']::after {\n  content: '';\n  position: absolute;\n  top: 2px;\n  right: 2px;\n  width: 5px;\n  height: 5px;\n  border-radius: 50%;\n  background: currentColor;\n}\n\n.dsh-command-keys-chip[data-motion][data-state='on']::after {\n  animation: dsh-command-keys-dot .22s ease-out .12s both;\n}\n\n.dsh-command-keys-plan[data-motion][data-state='on'] .dsh-command-keys-tick {\n  stroke-dasharray: 9;\n  animation: dsh-command-keys-draw .3s ease-out .06s both;\n}\n\n.dsh-command-keys-plan[data-motion][data-state='on'] .dsh-command-keys-tick + .dsh-command-keys-tick {\n  animation-delay: .16s;\n}\n\n/* 목표 표시: 모양·움직임은 계획 칩과 같다(진행 중·쓰는 중은 켜짐, 멈춤·막힘은 꺼짐에 글자). 목표 글은 한 줄로 줄이고 전체는 설명·화면 읽기 이름에 둔다. */\n.dsh-command-keys-goal {\n  flex: 0 1 auto;\n  max-width: 320px;\n}\n\n/* 줄이 좁아도 목표 글이 말줄임표 조각만 남지 않게 세 글자 폭은 남긴다(\"목표\" 두 글자뿐인 쓰는 중은 빼고). */\n.dsh-command-keys-goal:not([data-phase='draft']) .dsh-command-keys-label {\n  min-width: 3em;\n}\n\n.dsh-command-keys-goal .dsh-command-keys-label {\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n/* 멈춤·막힘은 목표 글 뒤 작은 글자로 붙인다. */\n.dsh-command-keys-badge {\n  flex: none;\n  color: var(--dsw-alias-label-secondary, #374151);\n  font-size: 12px;\n}\n\n/* 막힘은 DSH 경고 색(두 테마 모두 밝은 호박색)을 글자 색 쪽으로 섞어 두 테마 모두 4.5:1을 넘긴다. */\n.dsh-command-keys-goal[data-phase='blocked'] .dsh-command-keys-badge {\n  color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #f59e0b) 45%, var(--dsw-alias-label-primary, #1f1f1f));\n}\n\n@keyframes dsh-command-keys-pop {\n  0% { transform: scale(.94); }\n  55% { transform: scale(1.05); }\n  100% { transform: scale(1); }\n}\n\n@keyframes dsh-command-keys-dot {\n  from { transform: scale(0); }\n  to { transform: scale(1); }\n}\n\n@keyframes dsh-command-keys-draw {\n  from { stroke-dashoffset: 9; }\n  to { stroke-dashoffset: 0; }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .dsh-command-keys-chip,\n  .dsh-command-keys-chip::after,\n  .dsh-command-keys-chip * {\n    animation: none !important;\n    transition: none !important;\n  }\n}\n\n@media (hover: hover) {\n  .dsh-command-keys-chip:hover:not(:disabled) {\n    background: var(--dsw-alias-interactive-bg-hover, rgba(0, 0, 0, .05));\n  }\n\n  .dsh-command-keys-chip[data-state='on']:hover:not(:disabled) {\n    background: color-mix(in srgb, var(--dsw-alias-state-business-tertiary, rgba(61, 123, 224, .12)), var(--dsw-alias-state-business-primary, #3d7be0) 6%);\n  }\n}\n\n.dsh-command-keys-chip:focus-visible {\n  z-index: 1;\n  box-shadow: 0 0 0 2px var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary, #3d7be0));\n}\n\n.dsh-command-keys-chip:disabled {\n  opacity: .5;\n  cursor: default;\n}\n\n.dsh-command-keys-icon {\n  display: inline-flex;\n  flex: 0 0 auto;\n  width: 14px;\n  height: 14px;\n}\n\n.dsh-command-keys-glyph {\n  display: block;\n}\n\n.dsh-command-keys-label {\n  white-space: nowrap;\n}\n\n/* 실패 한 줄은 줄 배치를 밀지 않도록 계획 칩 위에 칩 오른쪽 끝을 맞춰 띄운다. 비어 있으면 보이지 않는다(알림 자리는 남김). */\n.dsh-command-keys-status {\n  position: absolute;\n  bottom: calc(100% + 8px);\n  right: 0;\n  z-index: 2;\n  width: max-content;\n  max-width: min(260px, calc(100vw - 16px));\n  padding: 6px 10px;\n  border: .5px solid var(--dsw-alias-border-l1, rgba(0, 0, 0, .12));\n  border-radius: var(--dsw-radius-sm, 6px);\n  background: var(--dsw-specific-menu, var(--dsw-alias-card-fill, #fff));\n  box-shadow: 0 4px 16px rgba(0, 0, 0, .12);\n  color: var(--dsw-alias-state-error-primary, #b91c1c);\n  font-size: 12px;\n  line-height: 18px;\n  word-break: keep-all;\n  overflow-wrap: break-word;\n}\n\n.dsh-command-keys-status:empty {\n  padding: 0;\n  border: 0;\n  box-shadow: none;\n}\n\n/* 조금 좁은 입력창: 목표 글은 숨기고 아이콘(멈춤·막힘 표시는 남김)만 둔다. 전체 목표는 설명·화면 읽기 이름에 있다. */\n@container (max-width: 640px) {\n  .dsh-command-keys-goal .dsh-command-keys-label {\n    position: absolute;\n    width: 1px;\n    min-width: 0;\n    height: 1px;\n    overflow: hidden;\n    clip: rect(0 0 0 0);\n    clip-path: inset(50%);\n    white-space: nowrap;\n  }\n}\n\n/* 좁은 입력창: 검색 칩처럼 글자를 숨기고 아이콘만 둔다(화면 읽기용 이름은 남김). */\n@container (max-width: 460px) {\n  .dsh-command-keys-chip {\n    justify-content: center;\n    width: 28px;\n    padding: 0;\n  }\n\n  .dsh-command-keys-chip::before {\n    inset: -8px;\n  }\n\n  .dsh-command-keys-label {\n    position: absolute;\n    width: 1px;\n    min-width: 0;\n    height: 1px;\n    overflow: hidden;\n    clip: rect(0 0 0 0);\n    clip-path: inset(50%);\n    white-space: nowrap;\n  }\n\n  /* 목표는 멈춤·막힘 표시를 남겨 글자로도 알린다. */\n  .dsh-command-keys-goal[data-phase='paused'],\n  .dsh-command-keys-goal[data-phase='blocked'] {\n    width: auto;\n    padding: 0 6px;\n  }\n}"

    const SUPPORTED_LOCALES = ['ko', 'en', 'zh', 'ja', 'es', 'fr', 'de', 'ru', 'pt']
    
    function normalizeLocale(locale) {
      const raw = String(locale ?? '').trim().toLowerCase()
      if (!raw) return 'ko'
      const base = raw.split(/[-_]/)[0]
      return SUPPORTED_LOCALES.includes(base) ? base : 'en'
    }
    
    const MESSAGES = {
      ko: {
        shortcutPlan: '계획 모드 켜기·끄기',
        shortcutGoal: '목표 정하기·멈추기',
        shortcutCompact: '대화 기록 압축',
        shortcutPermission: '권한 고르기',
        shortcutModel: '모델 고르기',
        shortcutSearch: '웹 검색 켜기·끄기',
        shortcutTheme: '밝게·어둡게 바꾸기',
        planLabel: '계획',
        planOffAction: '계획 모드 켜기',
        planOnAction: '계획 모드 끄기',
        goalLabel: '목표',
        goalTitle: '목표: {objective}',
        badgePaused: '멈춤',
        badgeBlocked: '막힘',
        goalSetAction: '이 글로 목표 정하기',
        goalCancelAction: '목표 쓰기 취소',
        goalEditAction: '입력창 글로 목표 바꾸기',
        goalPauseAction: '목표 멈추기',
        goalResumeAction: '목표 다시 시작',
        goalDraftBlockedCmd: '입력창에 명령이 있어요. 목표로 쓸 글만 남겨 주세요.',
        goalDraftBlockedWord: '\'{word}\'은 목표 명령어라 목표로 쓸 수 없어요.',
        unknownError: '알 수 없는 오류',
        cmdSendFailed: '{line}을 보내지 못했어요.',
        cmdFailed: '{line} 실패: {reason}',
        cmdMissing: '이 DSH에는 {cmd} 명령이 없어요.',
        seatPermission: '권한',
        seatModel: '모델',
        seatMissing: '이 입력창에는 {name} 버튼이 없어요.',
        seatDisabled: '지금은 {name}을 바꿀 수 없어요.',
        searchMissing: '이 입력창에는 검색 버튼이 없어요.',
        searchDisabled: '지금은 검색을 바꿀 수 없어요.',
        sessionNotReady: '대화가 아직 준비되지 않았어요.',
        cannotSetDraft: '입력창에 글을 넣을 수 없어요.',
        composerLocked: '지금은 이 입력창에서 바꿀 수 없어요.',
        modalOpen: '창이 열려 있어요.',
      },
      en: {
        shortcutPlan: 'Toggle plan mode',
        shortcutGoal: 'Set or pause goal',
        shortcutCompact: 'Compact conversation history',
        shortcutPermission: 'Choose permission',
        shortcutModel: 'Choose model',
        shortcutSearch: 'Toggle web search',
        shortcutTheme: 'Switch light/dark theme',
        planLabel: 'Plan',
        planOffAction: 'Turn on plan mode',
        planOnAction: 'Turn off plan mode',
        goalLabel: 'Goal',
        goalTitle: 'Goal: {objective}',
        badgePaused: 'Paused',
        badgeBlocked: 'Blocked',
        goalSetAction: 'Set goal from text',
        goalCancelAction: 'Cancel goal input',
        goalEditAction: 'Update goal from input',
        goalPauseAction: 'Pause goal',
        goalResumeAction: 'Resume goal',
        goalDraftBlockedCmd: 'There is a command in the input. Keep only the goal text.',
        goalDraftBlockedWord: '\'{word}\' is a goal subcommand and cannot be used as the goal.',
        unknownError: 'Unknown error',
        cmdSendFailed: 'Could not send {line}.',
        cmdFailed: '{line} failed: {reason}',
        cmdMissing: 'This DSH does not have the {cmd} command.',
        seatPermission: 'permission',
        seatModel: 'model',
        seatMissing: 'This composer has no {name} button.',
        seatDisabled: 'Cannot change {name} right now.',
        searchMissing: 'This composer has no Search button.',
        searchDisabled: 'Cannot toggle Search right now.',
        sessionNotReady: 'The conversation is not ready yet.',
        cannotSetDraft: 'Cannot insert text into the composer.',
        composerLocked: 'Cannot change that from this composer right now.',
        modalOpen: 'A dialog is open.',
      },
      zh: {
        shortcutPlan: '切换计划模式',
        shortcutGoal: '设定或暂停目标',
        shortcutCompact: '压缩对话记录',
        shortcutPermission: '选择权限',
        shortcutModel: '选择模型',
        shortcutSearch: '切换网页搜索',
        shortcutTheme: '切换浅色/深色主题',
        planLabel: '计划',
        planOffAction: '开启计划模式',
        planOnAction: '关闭计划模式',
        goalLabel: '目标',
        goalTitle: '目标：{objective}',
        badgePaused: '已暂停',
        badgeBlocked: '已阻塞',
        goalSetAction: '以此文本设定目标',
        goalCancelAction: '取消目标输入',
        goalEditAction: '用输入框文本更新目标',
        goalPauseAction: '暂停目标',
        goalResumeAction: '继续目标',
        goalDraftBlockedCmd: '输入框中有命令，请只保留目标内容。',
        goalDraftBlockedWord: '“{word}”是目标命令词，不能直接作为目标。',
        unknownError: '未知错误',
        cmdSendFailed: '未能发送 {line}。',
        cmdFailed: '{line} 失败：{reason}',
        cmdMissing: '当前 DSH 没有 {cmd} 命令。',
        seatPermission: '权限',
        seatModel: '模型',
        seatMissing: '此输入框没有{name}按钮。',
        seatDisabled: '当前无法更改{name}。',
        searchMissing: '此输入框没有搜索按钮。',
        searchDisabled: '当前无法切换搜索。',
        sessionNotReady: '对话尚未准备就绪。',
        cannotSetDraft: '无法向输入框填入文本。',
        composerLocked: '当前无法在此输入框中更改。',
        modalOpen: '有弹窗处于打开状态。',
      },
      ja: {
        shortcutPlan: 'プランモードの切り替え',
        shortcutGoal: '目標の設定・一時停止',
        shortcutCompact: '会話履歴の圧縮',
        shortcutPermission: '権限を選択',
        shortcutModel: 'モデルを選択',
        shortcutSearch: 'Web 検索の切り替え',
        shortcutTheme: 'ライト/ダークテーマの切り替え',
        planLabel: 'プラン',
        planOffAction: 'プランモードをオンにする',
        planOnAction: 'プランモードをオフにする',
        goalLabel: '目標',
        goalTitle: '目標: {objective}',
        badgePaused: '停止中',
        badgeBlocked: 'ブロック中',
        goalSetAction: 'このテキストを目標に設定',
        goalCancelAction: '目標入力をキャンセル',
        goalEditAction: '入力テキストで目標を更新',
        goalPauseAction: '目標を一時停止',
        goalResumeAction: '目標を再開',
        goalDraftBlockedCmd: '入力欄にコマンドがあります。目標のテキストだけを残してください。',
        goalDraftBlockedWord: '「{word}」は目標コマンドのため目標には使えません。',
        unknownError: '不明なエラー',
        cmdSendFailed: '{line} を送信できませんでした。',
        cmdFailed: '{line} に失敗しました: {reason}',
        cmdMissing: 'この DSH には {cmd} コマンドがありません。',
        seatPermission: '権限',
        seatModel: 'モデル',
        seatMissing: 'この入力欄には{name}ボタンがありません。',
        seatDisabled: '今は{name}を変更できません。',
        searchMissing: 'この入力欄には検索ボタンがありません。',
        searchDisabled: '今は検索を切り替えられません。',
        sessionNotReady: '会話の準備がまだできていません。',
        cannotSetDraft: '入力欄にテキストを入れられません。',
        composerLocked: '今はコンポーザーから変更できません。',
        modalOpen: 'ダイアログが開いています。',
      },
      es: {
        shortcutPlan: 'Activar o desactivar modo plan',
        shortcutGoal: 'Definir o pausar objetivo',
        shortcutCompact: 'Compactar historial',
        shortcutPermission: 'Elegir permiso',
        shortcutModel: 'Elegir modelo',
        shortcutSearch: 'Activar o desactivar búsqueda web',
        shortcutTheme: 'Cambiar tema claro/oscuro',
        planLabel: 'Plan',
        planOffAction: 'Activar modo plan',
        planOnAction: 'Desactivar modo plan',
        goalLabel: 'Objetivo',
        goalTitle: 'Objetivo: {objective}',
        badgePaused: 'En pausa',
        badgeBlocked: 'Bloqueado',
        goalSetAction: 'Establecer objetivo con este texto',
        goalCancelAction: 'Cancelar entrada de objetivo',
        goalEditAction: 'Actualizar objetivo con el texto',
        goalPauseAction: 'Pausar objetivo',
        goalResumeAction: 'Reanudar objetivo',
        goalDraftBlockedCmd: 'Hay un comando en el campo. Deja solo el texto del objetivo.',
        goalDraftBlockedWord: '«{word}» es un subcomando de objetivo y no puede usarse como objetivo.',
        unknownError: 'Error desconocido',
        cmdSendFailed: 'No se pudo enviar {line}.',
        cmdFailed: 'Error en {line}: {reason}',
        cmdMissing: 'Este DSH no tiene el comando {cmd}.',
        seatPermission: 'permiso',
        seatModel: 'modelo',
        seatMissing: 'Este cuadro no tiene botón de {name}.',
        seatDisabled: 'No se puede cambiar {name} ahora.',
        searchMissing: 'Este cuadro no tiene botón de búsqueda.',
        searchDisabled: 'No se puede cambiar la búsqueda ahora.',
        sessionNotReady: 'La conversación aún no está lista.',
        cannotSetDraft: 'No se puede escribir texto en el cuadro.',
        composerLocked: 'No se puede cambiar desde este cuadro ahora.',
        modalOpen: 'Hay un diálogo abierto.',
      },
      fr: {
        shortcutPlan: 'Activer/désactiver le mode plan',
        shortcutGoal: 'Définir ou suspendre l’objectif',
        shortcutCompact: 'Compacter l’historique',
        shortcutPermission: 'Choisir l’autorisation',
        shortcutModel: 'Choisir le modèle',
        shortcutSearch: 'Activer/désactiver la recherche web',
        shortcutTheme: 'Basculer thème clair/sombre',
        planLabel: 'Plan',
        planOffAction: 'Activer le mode plan',
        planOnAction: 'Désactiver le mode plan',
        goalLabel: 'Objectif',
        goalTitle: 'Objectif : {objective}',
        badgePaused: 'En pause',
        badgeBlocked: 'Bloqué',
        goalSetAction: 'Définir l’objectif depuis ce texte',
        goalCancelAction: 'Annuler la saisie de l’objectif',
        goalEditAction: 'Mettre à jour l’objectif',
        goalPauseAction: 'Mettre l’objectif en pause',
        goalResumeAction: 'Reprendre l’objectif',
        goalDraftBlockedCmd: 'Il y a une commande dans la zone de saisie. Ne gardez que le texte de l’objectif.',
        goalDraftBlockedWord: '« {word} » est une sous-commande d’objectif et ne peut pas servir d’objectif.',
        unknownError: 'Erreur inconnue',
        cmdSendFailed: 'Impossible d’envoyer {line}.',
        cmdFailed: 'Échec de {line} : {reason}',
        cmdMissing: 'Ce DSH ne dispose pas de la commande {cmd}.',
        seatPermission: 'autorisation',
        seatModel: 'modèle',
        seatMissing: 'Cette zone de saisie n’a pas de bouton {name}.',
        seatDisabled: 'Impossible de modifier {name} pour le moment.',
        searchMissing: 'Cette zone de saisie n’a pas de bouton de recherche.',
        searchDisabled: 'Impossible de basculer la recherche pour le moment.',
        sessionNotReady: 'La conversation n’est pas encore prête.',
        cannotSetDraft: 'Impossible d’insérer du texte dans la zone de saisie.',
        composerLocked: 'Impossible de modifier cela depuis cette zone pour le moment.',
        modalOpen: 'Une fenêtre est ouverte.',
      },
      de: {
        shortcutPlan: 'Planmodus umschalten',
        shortcutGoal: 'Ziel festlegen oder pausieren',
        shortcutCompact: 'Gesprächsverlauf komprimieren',
        shortcutPermission: 'Berechtigung wählen',
        shortcutModel: 'Modell wählen',
        shortcutSearch: 'Websuche umschalten',
        shortcutTheme: 'Hell/Dunkel umschalten',
        planLabel: 'Plan',
        planOffAction: 'Planmodus einschalten',
        planOnAction: 'Planmodus ausschalten',
        goalLabel: 'Ziel',
        goalTitle: 'Ziel: {objective}',
        badgePaused: 'Pausiert',
        badgeBlocked: 'Blockiert',
        goalSetAction: 'Ziel aus Text festlegen',
        goalCancelAction: 'Zieleingabe abbrechen',
        goalEditAction: 'Ziel aus Eingabe aktualisieren',
        goalPauseAction: 'Ziel pausieren',
        goalResumeAction: 'Ziel fortsetzen',
        goalDraftBlockedCmd: 'Im Eingabefeld steht ein Befehl. Bitte nur den Zieltext belassen.',
        goalDraftBlockedWord: '„{word}“ ist ein Zielbefehl und kann nicht als Ziel verwendet werden.',
        unknownError: 'Unbekannter Fehler',
        cmdSendFailed: '{line} konnte nicht gesendet werden.',
        cmdFailed: '{line} fehlgeschlagen: {reason}',
        cmdMissing: 'Dieses DSH kennt den Befehl {cmd} nicht.',
        seatPermission: 'Berechtigung',
        seatModel: 'Modell',
        seatMissing: 'Dieses Eingabefeld hat keine Schaltfläche für {name}.',
        seatDisabled: '{name} kann derzeit nicht geändert werden.',
        searchMissing: 'Dieses Eingabefeld hat keine Such-Schaltfläche.',
        searchDisabled: 'Suche kann derzeit nicht umgeschaltet werden.',
        sessionNotReady: 'Das Gespräch ist noch nicht bereit.',
        cannotSetDraft: 'Text konnte nicht in das Eingabefeld eingefügt werden.',
        composerLocked: 'Kann in diesem Eingabefeld derzeit nicht geändert werden.',
        modalOpen: 'Ein Dialog ist geöffnet.',
      },
      ru: {
        shortcutPlan: 'Переключить режим плана',
        shortcutGoal: 'Задать или приостановить цель',
        shortcutCompact: 'Сжать историю диалога',
        shortcutPermission: 'Выбрать права доступа',
        shortcutModel: 'Выбрать модель',
        shortcutSearch: 'Переключить веб-поиск',
        shortcutTheme: 'Переключить светлую/тёмную тему',
        planLabel: 'План',
        planOffAction: 'Включить режим плана',
        planOnAction: 'Выключить режим плана',
        goalLabel: 'Цель',
        goalTitle: 'Цель: {objective}',
        badgePaused: 'Пауза',
        badgeBlocked: 'Заблокировано',
        goalSetAction: 'Задать цель из этого текста',
        goalCancelAction: 'Отменить ввод цели',
        goalEditAction: 'Обновить цель из поля ввода',
        goalPauseAction: 'Приостановить цель',
        goalResumeAction: 'Возобновить цель',
        goalDraftBlockedCmd: 'В поле ввода есть команда. Оставьте только текст цели.',
        goalDraftBlockedWord: '«{word}» — служебное слово цели, его нельзя использовать как цель.',
        unknownError: 'Неизвестная ошибка',
        cmdSendFailed: 'Не удалось отправить {line}.',
        cmdFailed: 'Ошибка {line}: {reason}',
        cmdMissing: 'В этом DSH нет команды {cmd}.',
        seatPermission: 'права доступа',
        seatModel: 'модель',
        seatMissing: 'В этом поле ввода нет кнопки «{name}».',
        seatDisabled: 'Сейчас нельзя изменить «{name}».',
        searchMissing: 'В этом поле ввода нет кнопки поиска.',
        searchDisabled: 'Сейчас нельзя переключить поиск.',
        sessionNotReady: 'Диалог ещё не готов.',
        cannotSetDraft: 'Не удалось вставить текст в поле ввода.',
        composerLocked: 'Сейчас нельзя изменить это из поля ввода.',
        modalOpen: 'Открыто диалоговое окно.',
      },
      pt: {
        shortcutPlan: 'Alternar modo plano',
        shortcutGoal: 'Definir ou pausar meta',
        shortcutCompact: 'Compactar histórico',
        shortcutPermission: 'Escolher permissão',
        shortcutModel: 'Escolher modelo',
        shortcutSearch: 'Alternar pesquisa na web',
        shortcutTheme: 'Alternar tema claro/escuro',
        planLabel: 'Plano',
        planOffAction: 'Ativar modo plano',
        planOnAction: 'Desativar modo plano',
        goalLabel: 'Meta',
        goalTitle: 'Meta: {objective}',
        badgePaused: 'Pausada',
        badgeBlocked: 'Bloqueada',
        goalSetAction: 'Definir meta com este texto',
        goalCancelAction: 'Cancelar entrada da meta',
        goalEditAction: 'Atualizar meta com a entrada',
        goalPauseAction: 'Pausar meta',
        goalResumeAction: 'Retomar meta',
        goalDraftBlockedCmd: 'Há um comando na caixa de entrada. Deixe apenas o texto da meta.',
        goalDraftBlockedWord: '“{word}” é um subcomando de meta e não pode ser usado como meta.',
        unknownError: 'Erro desconhecido',
        cmdSendFailed: 'Não foi possível enviar {line}.',
        cmdFailed: 'Falha em {line}: {reason}',
        cmdMissing: 'Este DSH não possui o comando {cmd}.',
        seatPermission: 'permissão',
        seatModel: 'modelo',
        seatMissing: 'Esta caixa de entrada não tem botão de {name}.',
        seatDisabled: 'Não é possível alterar {name} agora.',
        searchMissing: 'Esta caixa de entrada não tem botão de pesquisa.',
        searchDisabled: 'Não é possível alternar a pesquisa agora.',
        sessionNotReady: 'A conversa ainda não está pronta.',
        cannotSetDraft: 'Não foi possível inserir texto na caixa de entrada.',
        composerLocked: 'Não é possível alterar isso nesta caixa agora.',
        modalOpen: 'Há uma janela aberta.',
      },
    }
    
    function msg(locale, key, params) {
      const dict = MESSAGES[normalizeLocale(locale)] ?? MESSAGES.en
      let text = dict[key] ?? MESSAGES.en[key] ?? key
      if (params) {
        for (const [name, value] of Object.entries(params)) {
          text = text.replaceAll(`{${name}}`, String(value ?? ''))
        }
      }
      return text
    }
    
    const SHORTCUTS = [
      { action: 'plan', key: 'shortcutPlan', label: MESSAGES.ko.shortcutPlan, aliases: ['plan', 'plan mode', '계획', '计划', 'プラン'], binding: { code: 'KeyP', modifiers: ['primary', 'shift'] } },
      { action: 'goal', key: 'shortcutGoal', label: MESSAGES.ko.shortcutGoal, aliases: ['goal', '목표', '目标', '目標'], binding: { code: 'KeyG', modifiers: ['primary', 'shift'] } },
      { action: 'compact', key: 'shortcutCompact', label: MESSAGES.ko.shortcutCompact, aliases: ['compact', 'context', '압축', '컨텍스트 압축', '压缩', '圧縮'], binding: { code: 'KeyC', modifiers: ['primary', 'shift'] }, linux: { code: 'KeyC', modifiers: ['alt', 'shift'] } },
      { action: 'permission', key: 'shortcutPermission', label: MESSAGES.ko.shortcutPermission, aliases: ['permission', 'access', '권한', '权限', '権限'], binding: { code: 'KeyP', modifiers: ['primary', 'alt'] } },
      { action: 'model', key: 'shortcutModel', label: MESSAGES.ko.shortcutModel, aliases: ['model', 'llm', '모델', '模型', 'モデル'], binding: { code: 'KeyM', modifiers: ['primary', 'shift'] } },
      { action: 'search', key: 'shortcutSearch', label: MESSAGES.ko.shortcutSearch, aliases: ['search', 'web search', '검색', '웹 검색', '搜索', '検索'], binding: { code: 'KeyS', modifiers: ['primary', 'shift'] } },
      // 테마는 입력창과 상관없이 앱 전체를 바꾼다. 키는 Dark의 D.
      { action: 'theme', key: 'shortcutTheme', label: MESSAGES.ko.shortcutTheme, aliases: ['theme', 'dark mode', 'light mode', 'appearance', '테마', '다크 모드', '라이트 모드', '밝게', '어둡게', '主题', 'テーマ'], binding: { code: 'KeyD', modifiers: ['primary', 'shift'] }, global: true },
    ]
    
    const SHORTCUT_PREFIX = 'dsh-command-keys.'
    
    function shortcutIdOf(action) {
      return `${SHORTCUT_PREFIX}${action}`
    }
    
    function shortcutDefaultsOf({ binding, linux = binding }) {
      return { 'desktop:macos': binding, 'desktop:windows': binding, 'desktop:linux': linux }
    }
    
    function nextThemeOf(snapshot) {
      return snapshot?.active?.colorScheme === 'dark' ? 'light' : 'dark'
    }
    
    function planOn(plan) {
      if (plan == null || typeof plan !== 'object') return false
      return plan.pending ? !plan.active : plan.active === true
    }
    
    function planLineOf(plan) {
      return planOn(plan) ? '/plan off' : '/plan'
    }
    
    function goalStateOf(goal) {
      const phase = goal?.goal?.phase
      if (phase === 'active' || phase === 'paused' || phase === 'blocked') return phase
      return 'none'
    }
    
    const GOAL_WORDS = new Set(['clear', 'pause', 'resume', 'edit'])
    
    function goalDraftOf(draft) {
      const match = /^\/goal(?:\s+([\s\S]*))?$/i.exec(String(draft ?? '').trim())
      return match ? (match[1] ?? '').trim() : null
    }
    
    function goalStepOf({ goal, draft, locale = 'ko' }) {
      const text = String(draft ?? '').trim()
      const state = goalStateOf(goal)
      const writing = goalDraftOf(text)
      if (writing === '') return { kind: 'cancel' }
      if (writing !== null) {
        const word = writing.split(/\s+/)[0].toLowerCase()
        if (GOAL_WORDS.has(word)) return { kind: 'run', line: `/goal ${writing}`, clearDraft: true }
        return { kind: 'run', line: state === 'none' ? `/goal ${writing}` : `/goal edit ${writing}`, clearDraft: true }
      }
      if (text !== '') {
        if (text.startsWith('/')) return { kind: 'blocked', reason: msg(locale, 'goalDraftBlockedCmd') }
        if (GOAL_WORDS.has(text.toLowerCase())) return { kind: 'blocked', reason: msg(locale, 'goalDraftBlockedWord', { word: text }) }
        const line = state === 'none' ? `/goal ${text}` : `/goal edit ${text}`
        return { kind: 'run', line, clearDraft: true }
      }
      if (state === 'active') return { kind: 'run', line: '/goal pause' }
      if (state === 'paused' || state === 'blocked') return { kind: 'run', line: '/goal resume' }
      return { kind: 'insert', text: '/goal ' }
    }
    
    function planChipOf(plan, locale = 'ko') {
      const label = msg(locale, 'planLabel')
      return planOn(plan)
        ? { state: 'on', label, action: msg(locale, 'planOnAction') }
        : { state: 'off', label, action: msg(locale, 'planOffAction') }
    }
    
    const GOAL_BADGE_KEYS = { active: '', paused: 'badgePaused', blocked: 'badgeBlocked' }
    
    function goalChipOf(goal, draft = '', locale = 'ko') {
      const state = goalStateOf(goal)
      const writing = goalDraftOf(draft)
      const goalLabel = msg(locale, 'goalLabel')
      if (state === 'none') {
        if (writing === null) return null
        return { state: 'draft', look: 'on', objective: goalLabel, badge: '', action: writing ? msg(locale, 'goalSetAction') : msg(locale, 'goalCancelAction') }
      }
      const objective = String(goal.goal.objective ?? '').trim() || goalLabel
      const hasDraft = String(draft ?? '').trim() !== '' && writing !== ''
      const action = writing === ''
        ? msg(locale, 'goalCancelAction')
        : hasDraft
          ? msg(locale, 'goalEditAction')
          : state === 'active'
            ? msg(locale, 'goalPauseAction')
            : msg(locale, 'goalResumeAction')
      const badgeKey = GOAL_BADGE_KEYS[state]
      return { state, look: state === 'active' ? 'on' : 'off', objective, badge: badgeKey ? msg(locale, badgeKey) : '', action }
    }
    
    function keysTextOf(keys) {
      if (!Array.isArray(keys) || keys.length === 0) return ''
      return keys.every(k => String(k).length === 1) ? keys.join('') : keys.join('+')
    }
    
    function hintOf(action, keys) {
      const text = keysTextOf(keys)
      return text === '' ? action : `${action} (${text})`
    }
    
    function commandFailureOf(result, line, locale = 'ko') {
      if (result == null) return msg(locale, 'cmdSendFailed', { line })
      if (result.ok === false) return msg(locale, 'cmdFailed', { line, reason: result.error?.message ?? result.error?.code ?? msg(locale, 'unknownError') })
      if (result.value?.matched === false) return msg(locale, 'cmdMissing', { cmd: line.split(' ')[0] })
      return null
    }
    
    function pickTarget(targets, { focusedId, mainId }) {
      const live = targets.filter(target => target.connected)
      return live.find(target => target.sessionId === focusedId)
        ?? live.find(target => target.sessionId === mainId)
        ?? (live.length === 1 ? live[0] : null)
    }
    
    const BLOCKING_MODALS = ['settings', 'shortcuts', 'shortcut-edit']
    
    function modalBlocks(modal) {
      return BLOCKING_MODALS.includes(modal)
    }

    const PLUGIN = 'dsh-command-keys'
    const STATUS_MS = 5000
    const EMPTY = []

    // ── 작은 저장소 ───────────────────────────────────────────

    function createStore(initial) {
      let value = initial
      const listeners = new Set()
      return {
        get: () => value,
        set(next) { value = next; for (const listener of [...listeners]) listener() },
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
      }
    }

    // DSH 단축키 목록(⌘/ 화면과 같은 것). 사람이 키를 바꾸면 칩 설명도 따라 바뀐다.
    // 단축키 서비스가 늦게 붙거나 없을 수 있어, 붙을 때 한 번 더 알린다.
    function createCatalog() {
      const bump = createStore(0)
      let source = null
      let release = () => {}
      // React 구독은 같은 값이면 같은 객체를 받아야 한다. 알림이 올 때만 다시 읽는다.
      let cached = { version: -1, value: EMPTY }
      return {
        attach(next) {
          release()
          source = next
          release = typeof next?.subscribe === 'function' ? next.subscribe(() => bump.set(bump.get() + 1)) : () => {}
          bump.set(bump.get() + 1)
          return () => { release(); release = () => {}; source = null; bump.set(bump.get() + 1) }
        },
        subscribe: listener => bump.subscribe(listener),
        get() {
          if (cached.version !== bump.get()) cached = { version: bump.get(), value: source?.getSnapshot?.() ?? EMPTY }
          return cached.value
        },
      }
    }

    function createLocale(fallback = 'ko') {
      const store = createStore(normalizeLocale(typeof document !== 'undefined' ? document.documentElement?.lang : '') || fallback)
      let source = null
      const read = () => {
        const active = source?.getLocale?.()?.active
        const htmlLang = typeof document !== 'undefined' ? document.documentElement?.lang : ''
        const next = (active || htmlLang) ? normalizeLocale(active || htmlLang) : fallback
        if (store.get() !== next) store.set(next)
        return next
      }
      return {
        attach(next) {
          source = next
          const unsub = typeof next?.subscribe === 'function' ? next.subscribe(read) : () => {}
          read()
          return () => { unsub(); source = null; read() }
        },
        get: () => store.get(),
        subscribe: listener => store.subscribe(listener),
        t: (key, params) => msg(read(), key, params),
      }
    }

    // ── 입력창(세션)마다 하나 ─────────────────────────────────
    // 계획 칩(아래 줄 오른쪽)이 그 세션의 계획·목표 상태와 입력창 글을, 계획 자리 지킴이가 잠김을 채운다. 단축키는 이 대상으로 일한다.

    // claim(node, target): 요소를 새로 잡은 대상이 알린다. 같은 요소를 쥔 다른 세션 대상은 그 요소를 놓는다.
    function createTarget(sessionId, claim = () => {}) {
      const anchors = new Set()
      const status = createStore({ message: '', busy: false })
      // 입력창 잠김은 DSH가 계획 자리에만 넘긴다. 지킴이가 받아 오른쪽 계획 칩에 알린다.
      const lock = createStore(false)
      let timer
      const card = () => {
        for (const anchor of anchors) if (anchor.isConnected) return anchor.closest?.('[data-composer-card]') ?? null
        return null
      }
      const target = {
        sessionId,
        state: { plan: undefined, goal: undefined, draft: '', locked: false, inputActions: null },
        status,
        lock,
        setLocked(value) { target.state.locked = value; if (lock.get() !== value) lock.set(value) },
        // React ref 콜백. 떨어진 요소는 다음 호출 때 버린다(React 18은 떼어 낼 때 null만 준다).
        // DSH는 세션이 바뀌어도 칩 요소를 그대로 쓰므로, 잡을 때 다른 세션 대상에게서 빼앗는다.
        anchor(node) {
          for (const old of anchors) if (!old.isConnected) anchors.delete(old)
          if (!node) return
          claim(node, target)
          anchors.add(node)
        },
        release(node) { anchors.delete(node) },
        card,
        connected: () => card() !== null,
        say(message) {
          clearTimeout(timer)
          status.set({ ...status.get(), message })
          if (message) timer = setTimeout(() => status.set({ ...status.get(), message: '' }), STATUS_MS)
        },
        busy(value) { status.set({ ...status.get(), busy: value }) },
      }
      return target
    }

    // ── 하는 일 ───────────────────────────────────────────────

    function focusComposer(card) {
      const input = card?.querySelector('[data-composer-input]')
      if (!input) return
      input.focus()
      const selection = window.getSelection?.()
      if (!selection) return
      selection.selectAllChildren(input)
      selection.collapseToEnd()
    }

    // 권한·모델은 DSH 입력창에 이미 있는 고르기 버튼을 연다. 자리마다 DSH가 붙이는 [data-slot] 감싸개로 찾는다.
    function openSeat(target, slot, key, locale) {
      const name = locale.t(key)
      const button = target.card()?.querySelector(`[data-slot="conversation.input.${slot}"] button`)
      if (!button) return target.say(locale.t('seatMissing', { name }))
      if (button.disabled) return target.say(locale.t('seatDisabled', { name }))
      button.focus()
      button.click()
    }

    // 검색 켜기·끄기는 검색 플러그인(dsh-search) 칩이 약속한 버튼([data-action="search-toggle"])을 누른다.
    function flipSearch(target, locale) {
      const button = target.card()?.querySelector('[data-action="search-toggle"]')
      if (!button) return target.say(locale.t('searchMissing'))
      if (button.disabled) return target.say(locale.t('searchDisabled'))
      button.click()
    }

    function createActions(ctx, locale = createLocale()) {
      async function execute(target, line) {
        const session = ctx.sessions.binding?.(target.sessionId)?.session
        if (typeof session?.command !== 'function') {
          target.say(locale.t('sessionNotReady'))
          return false
        }
        target.busy(true)
        try {
          const failure = commandFailureOf(await session.command(line), line, locale.get())
          target.say(failure ?? '')
          return failure === null
        } catch (error) {
          target.say(locale.t('cmdFailed', { line, reason: error?.message ?? String(error) }))
          return false
        } finally {
          target.busy(false)
        }
      }

      async function goal(target) {
        const { goal: projection, draft, inputActions } = target.state
        const step = goalStepOf({ goal: projection, draft, locale: locale.get() })
        if (step.kind === 'blocked') return target.say(step.reason)
        if (step.kind === 'cancel') {
          inputActions?.setDraft?.('')
          return undefined
        }
        if (step.kind === 'insert') {
          if (typeof inputActions?.setDraft !== 'function') return target.say(locale.t('cannotSetDraft'))
          inputActions.setDraft(step.text)
          const card = target.card()
          setTimeout(() => focusComposer(card), 0)
          return undefined
        }
        const ok = await execute(target, step.line)
        if (ok && step.clearDraft) inputActions?.setDraft?.('')
        return undefined
      }

      return async function perform(action, target) {
        if (target.status.get().busy) return
        const { locked, plan } = target.state
        if (locked && action !== 'model' && action !== 'search') return target.say(locale.t('composerLocked'))
        switch (action) {
          case 'plan':
            return void await execute(target, planLineOf(plan))
          case 'goal': return goal(target)
          case 'compact': return void await execute(target, '/compact')
          case 'permission': return openSeat(target, 'permission', 'seatPermission', locale)
          case 'model': return openSeat(target, 'model', 'seatModel', locale)
          case 'search': return flipSearch(target, locale)
          default: return undefined
        }
      }
    }

    // 말풍선이 화면 왼쪽·오른쪽 밖으로 나가면 끝에서 8px 안으로 당긴다.
    function keepInView(el) {
      el.style.transform = ''
      if (!el.textContent) return
      const rect = el.getBoundingClientRect()
      // 스크롤바를 뺀 문서 폭. 확대·흉내 화면에서는 innerWidth가 더 클 수 있다.
      const width = Math.min(window.innerWidth, document.documentElement?.clientWidth || window.innerWidth)
      let shift = 0
      if (rect.left < 8) shift = 8 - rect.left
      else if (rect.right > width - 8) shift = Math.max(width - 8 - rect.right, 8 - rect.left)
      if (shift !== 0) el.style.transform = `translateX(${shift}px)`
    }

    // ── 칩 ────────────────────────────────────────────────────

    function svg(...children) {
      return h('svg', {
        viewBox: '0 0 24 24', width: 14, height: 14, 'aria-hidden': true, focusable: 'false', fill: 'none',
        stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', className: `${PLUGIN}-glyph`,
      }, ...children)
    }

    // Lucide "list-checks"(ISC). 다른 칩 아이콘과 보이는 크기를 맞추려 1.1배 키우고(선 굵기는 2 그대로),
    // 눈에 보이는 중심이 오른쪽으로 쏠려 왼쪽으로 0.46칸 옮겼다.
    function PlanGlyph() {
      return svg(h('g', { transform: 'translate(11.54 12) scale(1.1) translate(-12 -12)', strokeWidth: 2 / 1.1 },
        h('path', { d: 'M13 5h8' }), h('path', { d: 'M13 12h8' }), h('path', { d: 'M13 19h8' }),
        h('path', { d: 'm3 17 2 2 4-4', className: `${PLUGIN}-tick` }), h('path', { d: 'm3 7 2 2 4-4', className: `${PLUGIN}-tick` })))
    }

    // Lucide "goal"(ISC). 과녁에 깃발이 꽂힌 모양.
    function GoalGlyph() {
      return svg(h('path', { d: 'M12 13V2l8 4-8 4' }), h('path', { d: 'M20.561 10.222a9 9 0 1 1-12.55-5.29' }),
        h('path', { d: 'M8.002 9.997a5 5 0 1 0 8.9 2.02' }))
    }

    // 상태가 처음 그린 뒤 바뀐 적이 있으면 참. 켜짐 움직임은 사람이 바꿀 때만 돌고, 대화를 열 때마다 튀지 않는다.
    function useMoved(state) {
      const first = useRef(state)
      const moved = useRef(false)
      if (state !== first.current) moved.current = true
      return moved.current
    }

    // look은 보이는 모양(on·off). 없으면 state를 그대로 쓴다. moved를 주면 그 값으로 움직임을 정한다(목표처럼 나타나는 것 자체가 바뀜인 칩).
    function Chip({ chip, glyph, hint, aria, pressed, disabled, onClick, anchor, kind = 'plan', label = chip.label, badge, name, moved }) {
      const look = chip.look ?? chip.state
      const own = useMoved(look)
      const motion = moved ?? own
      return h('button', {
        type: 'button', ref: anchor, className: `${PLUGIN}-chip ${PLUGIN}-${kind}`, 'data-state': look, 'data-phase': chip.look ? chip.state : undefined, 'data-motion': motion ? '' : undefined,
        'aria-pressed': pressed, 'aria-label': name, 'aria-keyshortcuts': aria || undefined, title: hint, disabled, onClick,
      },
      h('span', { className: `${PLUGIN}-icon` }, h(glyph)),
      h('span', { className: `${PLUGIN}-label` }, label),
      badge ? h('span', { className: `${PLUGIN}-badge` }, badge) : null)
    }

    function createComponents({ targetOf, catalog, perform, locale = createLocale() }) {
      const useCatalog = () => useSyncExternalStore(catalog.subscribe, catalog.get)
      const useLocale = () => useSyncExternalStore(locale.subscribe, locale.get)
      const useKeys = (action) => {
        const entry = useCatalog().find?.(item => item.id === shortcutIdOf(action))
        return { keys: entry?.keys ?? EMPTY, aria: entry?.aria }
      }
      const useStatus = target => useSyncExternalStore(target.status.subscribe, target.status.get)
      const draftOf = useInput => (typeof useInput === 'function' ? useInput(s => String(s?.draft ?? '')) : '')

      // 계획 자리(권한 버튼 바로 오른쪽)를 비워 두는 지킴이. DSH 계획 칩이 따로 그려지지 않게 하고, 그 자리에만 오는 잠김을 받는다.
      function PlanHold({ sessionId, locked }) {
        const target = targetOf(sessionId)
        useLayoutEffect(() => { target.setLocked(locked === true) }, [target, locked])
        return null
      }

      // 아래 줄 오른쪽, 검색 칩 바로 왼쪽. 늘 "계획" 칩을 보이고(켜짐은 채운 배경·점·움직임), 단축키 실패 한 줄을 칩 위에 띄운다.
      // 목표 단축키가 쓸 목표 상태도 여기서 채운다(목표 표시가 없을 때도 키가 동작하도록).
      function PlanSeat({ sessionId, useProjection, useInput, inputActions }) {
        const activeLocale = useLocale()
        const target = targetOf(sessionId)
        const plan = useProjection('plan')
        const goal = useProjection('goal')
        const draft = draftOf(useInput)
        const status = useStatus(target)
        const locked = useSyncExternalStore(target.lock.subscribe, target.lock.get)
        const { keys, aria } = useKeys('plan')
        Object.assign(target.state, { plan, goal, draft, inputActions: inputActions ?? target.state.inputActions })
        const chip = planChipOf(plan, activeLocale)
        const bubble = useRef(null)
        useLayoutEffect(() => {
          const el = bubble.current
          if (!el) return undefined
          keepInView(el)
          if (!status.message) return undefined
          const onResize = () => keepInView(el)
          window.addEventListener('resize', onResize)
          return () => window.removeEventListener('resize', onResize)
        }, [status.message])
        return h('span', { className: `${PLUGIN}-entry`, ref: target.anchor },
          h(Chip, {
            chip, glyph: PlanGlyph, hint: hintOf(chip.action, keys), aria, pressed: chip.state === 'on',
            disabled: locked === true || status.busy, onClick: () => { void perform('plan', target) },
          }),
          h('span', { className: `${PLUGIN}-status`, ref: bubble, role: 'status' }, status.message))
      }

      // 계획 칩 바로 왼쪽. 목표가 있거나 `/goal`을 쓰는 중일 때 보인다. 누르면 목표 키와 같은 일을 한다.
      function GoalSeat({ sessionId, useProjection, useInput, inputActions }) {
        const activeLocale = useLocale()
        const target = targetOf(sessionId)
        const goal = useProjection('goal')
        const draft = draftOf(useInput)
        const status = useStatus(target)
        const { keys, aria } = useKeys('goal')
        Object.assign(target.state, { goal, draft, inputActions: inputActions ?? target.state.inputActions })
        const chip = goalChipOf(goal, draft, activeLocale)
        // 대화를 연 뒤 나타나거나 모양이 바뀌면 계획 칩처럼 튄다. 대화를 열 때 이미 있던 목표는 가만히 있다.
        const moved = useMoved(chip?.look ?? 'none')
        if (chip === null) return null
        const state = chip.badge ? `, ${chip.badge}` : ''
        const title = chip.state === 'draft' ? msg(activeLocale, 'goalLabel') : msg(activeLocale, 'goalTitle', { objective: chip.objective })
        return h(Chip, {
          chip, kind: 'goal', glyph: GoalGlyph, label: chip.objective, badge: chip.badge, moved,
          name: `${title}${state}`, hint: hintOf(`${title}${state} — ${chip.action}`, keys), aria,
          disabled: status.busy, onClick: () => { void perform('goal', target) },
        })
      }

      return { PlanHold, PlanSeat, GoalSeat }
    }

    // ── 등록 ──────────────────────────────────────────────────

    return {
      // 시험·미리 보기 틀이 같은 부품을 가짜 속성으로 그릴 때 쓴다. DSH는 읽지 않는다.
      internals: { createTarget, createCatalog, createComponents, createActions },
      inject: ['slots', 'sessions'],
      apply(ctx) {
        ctx.effect(() => {
          const tag = document.createElement('style')
          tag.dataset.plugin = PLUGIN
          tag.dataset.version = VERSION
          tag.textContent = STYLE_TEXT
          document.head.appendChild(tag)
          return () => tag.remove()
        }, `${PLUGIN}: styles`)

        const targets = new Map()
        const claim = (node, owner) => { for (const other of targets.values()) if (other !== owner) other.release(node) }
        const targetOf = (sessionId) => {
          let target = targets.get(sessionId)
          if (!target) { target = createTarget(sessionId, claim); targets.set(sessionId, target) }
          return target
        }
        const catalog = createCatalog()
        const locale = createLocale()
        const perform = createActions(ctx, locale)
        const { PlanHold, PlanSeat, GoalSeat } = createComponents({ targetOf, catalog, perform, locale })

        // 계획 자리는 한 칸이고 priority가 가장 작은 등록이 그려진다. 시작 때 실리는 플러그인은 값을 자동으로 받지 않아
        // 주지 않으면 0이 되고, 같은 0을 쓰는 DSH 계획 플러그인(ui-plan)이 통째로 켜지지 못한다. 그래서 음수를 준다.
        // 큰 값(100)을 주면 DSH 계획 칩에 밀려 안 보인다. 이 플러그인을 끄면 DSH 계획 칩이 돌아온다.
        ctx.slots.inject('conversation.input.plan', () => ctx.slots.register({
          name: 'conversation.input.plan', id: PLUGIN, priority: -10, inject: sessionId => ({ sessionId }),
        }, PlanHold))
        // 아래 줄 오른쪽에 목표 · 계획 · 검색(order 10, dsh-search) · 모델 순서. 목표는 계획 왼쪽이라 생기고 없어져도 계획·검색이 움직이지 않는다.
        ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
          name: 'conversation.input.right', id: `${PLUGIN}-plan`, order: 4, label: () => locale.t('planLabel'), inject: sessionId => ({ sessionId }),
        }, PlanSeat))
        ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
          name: 'conversation.input.right', id: `${PLUGIN}-goal`, order: 2, label: () => locale.t('goalLabel'), inject: sessionId => ({ sessionId }),
        }, GoalSeat))

        const mainSessionId = () => Object.values(ctx.sessions.list?.getSnapshot?.()?.byId ?? {})
          .find(row => (row?.retainedBy?.mainView ?? 0) > 0)?.id ?? null
        const currentTarget = () => {
          const all = [...targets.values()]
          const active = document.activeElement
          const focusedId = all.find(target => target.card()?.contains(active))?.sessionId ?? null
          const picked = pickTarget(all.map(target => ({ sessionId: target.sessionId, connected: target.connected() })),
            { focusedId, mainId: mainSessionId() })
          return picked === null ? null : targets.get(picked.sessionId)
        }

        // 테마 키가 쓰는 DSH 테마 기능(설정 → 화면 모드와 같은 것). 없으면 테마 키는 DSH에 넘긴다.
        let theme = null
        const resolveTheme = (context) => {
          if (typeof theme?.setTheme !== 'function') return { status: 'pass' }
          if (modalBlocks(context?.modal)) return { status: 'blocked', reason: locale.t('modalOpen') }
          return { status: 'handled', run: () => { theme.setTheme(nextThemeOf(theme.getTheme?.())) } }
        }

        // 단축키 서비스가 없는 DSH(웹 헤드리스 등)에서도 칩은 그대로 쓴다.
        const withShortcuts = (scope) => {
          scope.effect(() => catalog.attach(scope.shortcuts.catalog), `${PLUGIN}: shortcut catalog`)
          // 하나가 등록에 실패해도(DSH가 기본 키를 거부 등) 나머지는 살린다.
          const register = (command) => {
            try { return scope.shortcuts.register(command) } catch (error) {
              console.warn(`${PLUGIN}: 단축키 ${command.id} 등록 실패`, error)
              return () => {}
            }
          }
          for (const shortcut of SHORTCUTS) {
            scope.effect(() => register({
              id: shortcutIdOf(shortcut.action),
              label: () => locale.t(shortcut.key),
              aliases: shortcut.aliases,
              defaults: shortcutDefaultsOf(shortcut),
              regions: ['page', 'editable'],
              modals: [],
              resolve: shortcut.global ? resolveTheme : (context) => {
                const target = currentTarget()
                if (target === null) return { status: 'pass' }
                if (modalBlocks(context?.modal)) return { status: 'blocked', reason: locale.t('modalOpen') }
                return { status: 'handled', run: () => { void perform(shortcut.action, target) } }
              },
            }), `${PLUGIN}: ${shortcut.action}`)
          }
        }
        if (typeof ctx.inject === 'function') {
          ctx.inject(['locale'], (scope) => {
            if (!scope?.locale) return
            scope.effect(() => locale.attach(scope.locale), `${PLUGIN}: locale`)
          })
          ctx.inject(['theme'], (scope) => {
            if (!scope?.theme) return
            scope.effect(() => {
              theme = scope.theme
              return () => { if (theme === scope.theme) theme = null }
            }, `${PLUGIN}: theme`)
          })
          ctx.inject(['shortcuts'], withShortcuts)
        }
      },
    }
  },
})
