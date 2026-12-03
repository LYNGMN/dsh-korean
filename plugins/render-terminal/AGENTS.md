# dsh-render-terminal 작업 지침

DeepSeek Harness(DSH) Desktop 채팅 답의 셸 코드 블록을 어두운 터미널 창 모양 카드로 그리고, 버튼으로 오른쪽 터미널을 열어 그 명령을 넣는 플러그인입니다(DeepSeek 공식 플러그인이 아님). 서버 쪽 일은 없고, 빌드 없이 손으로 쓴 화면 번들 `client.js` 하나가 전부입니다.

## 구조

`client.js` 안의 부품입니다. 시험과 미리 보기 틀은 `internals`로 꺼내 씁니다.

| 부품 | 하는 일 |
|---|---|
| `parseCommands(code)` | 코드 블록 글을 화면에 그릴 줄(명령·이어진 줄·출력·주석·스크립트)과 터미널에 넣을 명령으로 나눔. 제어 문자 제거, 프롬프트(`$`·`%`·`❯`) 떼기, 뒤 주석 떼기, `\` 이어 붙이기 |
| `payloadFor(parsed, shell)` | 터미널에 써 넣을 글자(채울 자리가 없으면 `\r`까지, 있으면 `\r` 없이 `mode: 'insert'`). 한 줄은 그대로, 여러 줄은 ` && `로 이음, 이을 수 없는 블록은 붙여넣기 묶음(zsh·fish만), 그 밖은 `null` |
| `createScreen(maxLines, getCols)` | 터미널 출력(제어 표시 섞인 글자)을 실행 화면에 보여 줄 글과 색 조각으로 바꿈. 줄 덮어쓰기·커서 이동·줄 지우기·색을 따르고, 터미널 열 수(`info.cols`)에서 줄을 꺾었다가 보여 줄 때 다시 이음. 한글 등은 두 칸 |
| `createRunner(...)` | 탭 다시 쓰기 또는 새로 열기 → 쓸 수 있을 때까지 기다리기 → 쓰기. 안 되면 복사로 물러남. 새 탭에는 끝남 표시 장치(`HOOKS`)를 심고, 쓴 뒤에는 터미널 출력을 따라가며 실행 화면(`watch`)과 실행 상태(`snapshot`·`onChange`)를 카드에 알림. `stop`은 Ctrl+C |
| `createFenceLayer(...)` | 스트리밍 중에는 `children`, 끝나면 터미널 카드. 오류 경계가 원래 코드 블록으로 되돌림 |
| `STYLE_TEXT` | 카드 스타일(늘 어두운 고정 색) |
| `test/preview.html` | 실제 DSH 없이 카드를 올려 보는 틀(가짜 터미널이 받은 글자를 적음) |

## 지킬 것

- `/Applications/DeepSeek Harness.app` 안의 파일은 읽기만 합니다. DSH 코드·CSS를 복사하지 않습니다.
- DSH가 열어 둔 것만 씁니다: 코드 블록 자리 `conversation.chat.markdown.fence`(층 속성 `lang`·`code`·`streaming`·`children`·`sessionId`·`t`), 서비스 `sidebarRight`(`tabsIn`·`openTabIn`·`focus`·`isExpanded`·`toggleExpanded`)와 `webTerminals`(`view` → `state`·`write`). 터미널 화면(xterm) DOM을 직접 건드리지 않습니다.
- 공용 모듈은 `react`만 `require`합니다. `@deepseek-ai/…` 패키지를 `require`하지 않습니다. — 지키는 방법: `test/bundle.test.mjs`
- 사용자 결정(2026-11-25)을 바꾸지 않습니다. 바꾸려면 다시 묻습니다.
  - 밝은 테마에서도 늘 어두운 터미널 창으로 그립니다.
  - 머리줄에 "터미널"과 원래 언어 이름(`bash`·`zsh` 등) 꼬리표를 함께 둡니다. 비개발자도 터미널 명령임을 알아보고, 아는 사람은 셸 종류를 알아봅니다.
  - 직접 채울 자리(`<이름>`·`YOUR_KEY`·`=키`·따옴표 밖 한글 낱말 인자)가 있으면 실행하지 않고 Enter 없이 넣기만 합니다(2026-12-02, 키 파일이 "키"로 덮인 뒤 사용자가 고름). 아래 "바로 실행"의 예외입니다. — 지키는 방법: `test/pure.test.mjs`, `test/runner.test.mjs`
  - 버튼을 누르면 한 줄이든 여러 줄이든 바로 실행합니다. 처음에는 여러 줄을 넣기만 하기로 했으나, 실제 앱에서 써 본 뒤 "순차적으로 넣어야 하는 명령어인데 제대로 안 된다, 실제 터미널 실행까지 잘 동작하게"로 바뀌었습니다. 다시 "넣기만"으로 되돌리지 않습니다.
  - 실행 버튼은 글자 없이 재생(▶) 아이콘만 둡니다(클로드 앱의 코드 블록 실행 버튼과 같게, 사용자가 캡처로 지정). 이름은 `aria-label`과 풍선 도움말로 남깁니다.
  - 실행하면 채팅 안 카드 아래에 실행 화면을 띄우고 새 출력을 따라 내려갑니다("실행되고 있는 화면을 보여주는 게 중요해", 클로드 앱처럼).
  - 실행 중에는 재생 버튼이 중단(■) 버튼으로 바뀌고, 누르면 Ctrl+C로 멈춥니다. 끝나면 재생 버튼으로 돌아옵니다(일시정지 후 이어 하기가 아니라 중단을 고름).
  - 실행 중에는 어느 카드에서도 실행을 막고, 이미 실행한 블록은 다시 누르면 한 번 확인합니다.
  - 플러그인이 연 실행용 탭이 남아 있으면 다시 씁니다. 사용자가 따로 연 터미널 탭에는 쓰지 않습니다.
- 버튼을 사람이 누를 때만 터미널에 씁니다. 답이 나왔다고 스스로 실행하는 코드를 넣지 않습니다.
- 터미널에 쓰기 전에 제어 문자를 지웁니다(ESC가 남으면 AI가 쓴 글이 터미널을 조종할 수 있음). 여러 줄은 줄마다 따로 써 넣지 않고 ` && `로 이어 한 번에 씁니다(따로 쓰면 앞 명령이 뒤 줄을 자기 입력으로 삼키고, 실패해도 뒤 명령이 돕니다). 이을 수 없는 블록을 붙여넣기 묶음을 모르는 셸에 그대로 쓰지 않습니다. — 지키는 방법: `test/pure.test.mjs`
- 터미널 출력은 `view.state`의 `render`를 읽기만 합니다. `acknowledge`를 부르지 않습니다(탭 본문이 부르며, 플러그인이 부르면 터미널 화면이 조각을 건너뜁니다). — 지키는 방법: `test/runner.test.mjs`
- 끝남 표시 장치는 플러그인이 연 탭에만 심습니다. 사용자의 셸 설정 파일은 건드리지 않고, 장치는 그 탭이 닫히면 사라집니다. 장치가 답하지 않으면(첫 표시가 안 오면) 실행 중으로 묶어 두지 않습니다. — 지키는 방법: `test/runner.test.mjs`
- 실행 중 상태는 끝남 표시가 왔을 때만 풉니다. 중단을 눌렀다고 바로 풀지 않습니다(실제로 멈췄는지 모름). 터미널이 닫히면 풉니다.
- 쓸 수 없으면 조용히 실패하지 않고, 명령을 복사한 뒤 알립니다. — 지키는 방법: `test/runner.test.mjs`
- 스트리밍 중에는 `children`을 그대로 돌려주고, 가장 바깥 요소에 바깥 여백을 두지 않습니다(자리 규칙).
- 새 npm 의존성을 들이지 않습니다.
- 화면 글자는 한국어 기본, `word-break: keep-all`입니다. 손가락 화면(`pointer: coarse`)에서는 누를 자리가 44px이고, 마우스 화면에서는 28px입니다(DSH 자체 코드 블록 버튼은 24px).
- 화면을 바꾸면 `test/preview.html`을 `ui-visual-qa`로 320·375·1280, 밝음·어두움에서 잽니다. 테마는 `--theme-eval`로 `body[data-ds-dark-theme]`를 켜고 끕니다. `?run=1`(첫 실행 버튼 누름), `?fail=1`(터미널 서비스 없음), `?fast=1`(가짜 출력을 한꺼번에 흘림, 측정용), `?hold=1`(실행 중으로 남김), `?exit=1`(오류로 끝남), `?again=1`(다시 실행 확인을 띄움), `?shell=bash`(이을 수 없는 블록이 복사로 물러남)를 씁니다. 머리줄 아이콘은 `measure-icon-optics.mjs --selector ".dshtr-actions button, .dshtr-title"`로 보이는 크기 ±5%, 중심 0.5px 안인지 잽니다.
- 플러그인 카드 아이콘·한국어 설명과 이름 규칙은 키트 루트 `AGENTS.md`를 따릅니다.

## 자주 쓰는 명령

| 하는 일 | 명령 |
|---|---|
| 테스트 | `node --test test/*.test.mjs` |

## 작업·배포 흐름

1. 검토: 코드는 다른 세션이나 도구가 리뷰합니다. 카드 모습과 터미널 실행은 사람이 실제 DSH Desktop에서 봅니다.
2. 넓은 검사: `node --test test/*.test.mjs`와 루트 `npm test`를 커밋 전에 한 번 돌립니다.
3. 배포 실행기: 서버 배포는 없습니다. 키트 `./install.sh` 또는 DSH 플러그인 추가 화면에 이 폴더 절대 경로를 넣어 설치합니다.
4. 병합·배포하는 사람: 사용자가 승인한 뒤에만 Push·병합·태그를 합니다.
5. 사용자 승인이 필요한 일: Push, 태그, DSH 프로필(`~/.dsh/profiles/desktop`) 설치·제거, Desktop 재시작.
6. 운영 확인: 새 세션에서 "로컬 서버 켜는 명령 알려 줘"처럼 셸 코드 블록이 나오는 답을 받아 봅니다.
   - 답을 쓰는 동안에는 원래 코드 블록이 보이고, 다 쓰면 터미널 카드로 바뀌는지
   - 한 줄 블록의 재생(▶) 버튼: 오른쪽 터미널이 열리고 명령이 실행되는지
   - 다시 누르면 같은 탭에 이어 실행되는지, 그 탭을 닫은 뒤에는 새 탭이 열리는지
   - 여러 줄 블록: 한 번 눌러 위에서부터 차례로 실행되는지, 중간 명령이 실패하면 멈추는지
   - 실행하면 카드 아래 실행 화면에 출력이 흐르고 따라 내려가는지, 다른 세션에 갔다 와도 이어 보이는지
   - 실행 중에 재생 버튼이 중단(■)으로 바뀌고 끝나면 돌아오는지, 중단을 누르면 멈추는지
   - 실행 중에 다른 블록의 재생이 눌리지 않는지, 실행한 블록을 다시 누르면 확인을 묻는지
   - 다른 언어 코드 블록과 Mermaid 카드는 그대로인지, 밝음·어두움 모두에서 구분되는지
   - 개발자 도구 콘솔에 `slot entry crashed`나 `[dsh-terminal-run]` 경고가 없는지
7. 기록: 바뀐 내용은 `CHANGELOG.md`에 적습니다.
8. 되돌리기: DSH 플러그인 화면에서 끄거나 제거합니다. 끄면 원래 코드 블록으로 돌아갑니다.

## 새 DSH 버전이 나오면

앱이 아직 `rc` 판이라 공식 API도 바뀔 수 있습니다. 앱 안 원본(`app.asar`의 `dsh/node_modules/@deepseek-ai/…/src`)에서 아래가 그대로인지 봅니다.

1. `dsh-client-ui-chat`의 `contract/slots.ts`: 자리 이름 `conversation.chat.markdown.fence`, `entryKey`(소문자 언어), 속성 `lang`·`code`·`streaming`·`children`, 세션 범위 기본 속성 `sessionId`.
2. `dsh-client-ui-sidebar-right`의 `service.ts`: `tabsIn(sessionId)`가 `id`·`kind`·`contentId`를 가진 탭 기록을 주는지, `openTabIn(sessionId, 'terminal')`, `focus(tabId)`, `isExpanded()`·`toggleExpanded()`.
3. `dsh-api-terminal-controller`의 `client/index.ts`·`client/model.ts`: `view(sessionId, key, contentId)`, `state.getSnapshot()`의 `writable`·`info.state`·`info.shell.name`·`info.cols`, `write(data, typed)`, `state.getSnapshot().render`의 `revision`·`frame.type`(`snapshot`의 `screen`, `output`의 `data`).
4. 실제 Desktop에서 운영 확인 6번을 다시 합니다.

## 작업하며 배운 것

- DSH 터미널은 새로 만들 때 첫 명령을 받지 않습니다(`TerminalCreateRequest`에 칸이 없음). 그래서 탭 열기 → 쓸 수 있을 때까지 기다리기 → 쓰기 순서로 합니다. `write`는 쓸 수 없는 상태면 알림 없이 버립니다. — 처음 2026-11-25 (앱 0.2.2-rc.5 원본) — 지키는 방법: `createRunner`의 `waitWritable`, `test/runner.test.mjs`
- `openTabIn`은 새 탭 id를 돌려주지 않습니다. 열기 전후의 `tabsIn`을 견주어 찾습니다(DSH 터미널 플러그인도 같은 방법). — 처음 2026-11-25 — 지키는 방법: `test/runner.test.mjs`
- `webTerminals.view`는 key마다 처음 부른 쪽 인자로 굳습니다. 탭 본문과 같은 `tab.id`·`tab.contentId`로, 셸 경로 없이 부릅니다. — 처음 2026-11-25 — 지키는 방법: `test/runner.test.mjs`
- zsh는 대화형에서 `#` 주석을 명령 인자로 넘깁니다. 실행할 글자에서 뒤 주석을 떼지 않으면 `npm install # 설명`이 엉뚱한 인자를 받습니다. — 처음 2026-11-25 — 지키는 방법: `test/pure.test.mjs`
- 아이콘을 `transform`으로 키우면 선도 굵어집니다. 키운 만큼 `strokeWidth`를 줄여(2 ÷ 배율) 한 묶음의 선 굵기를 맞춥니다. — 처음 2026-11-25 — 지키는 방법: `ui-visual-qa`의 `icon` 검사
- 채팅 목록은 보이는 카드만 그려서 카드가 자주 내려갔다 올라옵니다. 실행 화면 글을 카드 상태에만 두면 사라지므로 `createRunner`가 들고 있다가 `watch`로 다시 줍니다. — 처음 2026-11-25 — 지키는 방법: `test/runner.test.mjs`
- 터미널 출력 조각은 제어 표시 중간에서 끊겨 옵니다. 끊긴 꼬리는 다음 조각과 이어 붙인 뒤 읽습니다. — 처음 2026-11-25 — 지키는 방법: `test/screen.test.mjs`
- DSH는 명령이 끝났는지를 화면 쪽에 알려 주지 않습니다(활동 상태 조회·신호 보내기는 AI 도구용 서버 쪽에만 있음). 그래서 셸의 프롬프트 직전 훅(zsh `precmd`, bash `PROMPT_COMMAND`, fish `fish_prompt`)으로 보이지 않는 표시(`ESC ] 697;dshtr;<종료 코드> BEL`)를 내게 하고 출력에서 읽습니다. 실제 zsh·bash에서 확인했고 fish는 이 Mac에 없어 확인하지 못했습니다. — 처음 2026-11-25 — 지키는 방법: `test/runner.test.mjs`
- 머리줄에 표시를 더하면 320px에서 두 줄로 넘어갑니다. 줄바꿈을 허용하지 말고 좁을 때(컨테이너 360px 이하) 표시를 아이콘만으로 줄입니다. — 처음 2026-11-25 — 지키는 방법: `ui-visual-qa`의 `center` 검사
- zsh·bash 모두 프롬프트에 넣어 둔 줄을 Ctrl+C로 지우면 프롬프트 직전 훅이 돌아 끝남 표시가 옵니다(zsh 130, bash 1). 그래서 넣기만 한 줄도 "실행 중"으로 묶고 중단 버튼으로 풀 수 있습니다. — 처음 2026-12-02 (가짜 터미널로 실제 셸 확인) — 지키는 방법: `test/runner.test.mjs`
- 셸(zsh 등)은 긴 줄을 다시 그릴 때 "커서 n줄 위로"를 보내는데, n은 터미널 폭에서 꺾인 줄까지 센 수입니다. 실행 화면이 폭을 모르고 한 줄로 쌓으면 엉뚱한 줄로 올라가 명령이 겹쳐 보입니다. 그래서 `info.cols`에서 줄을 꺾고 한글을 두 칸으로 셉니다. DSH 화면 묶음(`snapshot`)도 xterm 직렬화라 같은 꺾기를 전제합니다. — 처음 2026-12-02 — 지키는 방법: `test/screen.test.mjs`(실제 zsh 출력 `test/fixtures/zsh-paste-40cols.json`), `test/runner.test.mjs`
