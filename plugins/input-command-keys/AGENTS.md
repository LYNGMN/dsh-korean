# 명령 단축키(input-command-keys) 작업 지침

DeepSeek Harness(DSH) Desktop에 `/plan`·`/goal`·`/compact`·`/permission`·`/model`과 검색 켜기·끄기 단축키를 더하고, 입력창 아래 줄 오른쪽 검색 칩 앞에 목표 표시와 계획 칩을 두는 플러그인입니다(DeepSeek 공식 플러그인이 아님). 서버 쪽 일은 없고 화면 쪽 번들(`lib/client.js`) 하나뿐입니다.

구조는 [docs/architecture.md](docs/architecture.md)를 따릅니다.

## 지킬 것

- `/Applications/DeepSeek Harness.app` 안의 파일은 읽기만 합니다. DSH 코드·CSS를 복사하지 않습니다.
- DSH가 열어 둔 공식 길만 씁니다: 서비스 `shortcuts.register`·`shortcuts.catalog`, `sessions.binding(id).session.command(줄)`, `sessions.list`, 자리 `conversation.input.plan`(`priority: -10` 지킴이: 아무것도 그리지 않아 DSH 계획 칩을 막고 잠김 `locked`만 받음)·`conversation.input.right`(목표 order 2, 계획 order 4, 검색 칩 order 10 앞), 검색 칩의 켜기·끄기 단추 `[data-action="search-toggle"]`(dsh-search가 약속함), 세션 자리 표준 속성 `useProjection('plan'|'goal')`·`useInput`·`inputActions.setDraft`, 자리 감싸개 `[data-slot="conversation.input.permission|model"]`, 입력창 `[data-composer-card]`·`[data-composer-input]`.
- 기본 키는 명령 영어 이름 첫 글자입니다(계획 ⌘⇧P, 목표 ⌘⇧G, 압축 ⌘⇧C, 모델 ⌘⇧M, 검색 ⌘⇧S). 권한은 P가 겹쳐 ⌘⌥P입니다. 뜻 없는 글자를 고르지 않고, 겹치면 수식 키만 바꿉니다. 데스크톱에만 기본 키를 두고 웹은 비워 둡니다. Linux는 DSH 예약 키(Ctrl을 더한 C·V·X·Z·Y·Q·H)를 피해 압축만 Alt+Shift+C입니다. — 2026-12-02 사용자 — 지키는 방법: `test/commands.test.mjs`
- 아래 줄 오른쪽은 `목표 · 계획 · 검색 · 모델` 순서입니다(계획은 검색 바로 왼쪽, 목표는 있을 때만 계획 왼쪽). 왼쪽 줄에는 `+ · 권한`만 둡니다. — 2026-12-02 사용자 — 지키는 방법: `test/client.test.mjs` 자리 등록 시험
- 계획 칩은 늘 보이고 글자는 "계획"뿐입니다. 켜짐은 채운 배경·오른쪽 위 점, 사람이 켤 때만 튀고 점이 커지며 체크 표시가 그려지는 움직임으로, 꺼짐은 빈 배경으로 구분합니다(`aria-pressed`, 대화를 열 때는 움직이지 않음, 줄임 동작 설정이면 움직임 없음). 검색 칩도 같은 모양·움직임입니다(dsh-search). 목표 칩도 같은 모양·움직임입니다(진행 중·쓰는 중은 켜짐, 나타날 때 튐). 목표가 있으면 계획 왼쪽에 목표 글을 보이고, 멈춤·막힘은 꺼짐 모양에 글자로 붙입니다. 아이콘은 Lucide `list-checks`(계획)·`goal`(목표)이고 과녁 `target`은 쓰지 않습니다. — 2026-12-02 사용자 — 지키는 방법: `test/commands.test.mjs`, `test/client.test.mjs`
- 목표 키는 입력창 글이 있으면 그 글을 목표로 보내고(목표가 있으면 `/goal edit`), 보낸 뒤에만 입력창을 비웁니다. 비었으면 `/goal `을 넣거나 멈춤·다시 시작합니다. 목표가 없어도 입력창이 `/goal`로 시작하면 "목표" 칩을 켜짐 모양으로 보이고(입력창 글을 칩에 되풀이하거나 "쓰는 중" 같은 글자를 붙이지 않음), 이때 다시 누르면 뒤 글이 있으면 보내고 없으면 `/goal `을 지워 취소합니다(입력창 글이 `/`로 시작하면 막는 규칙보다 먼저 봄). — 2026-12-02 사용자 — 지키는 방법: `src/commands.js` `goalStepOf`·`goalChipOf`, `test/commands.test.mjs`, `test/client.test.mjs`
- 다른 명령은 입력창 글을 건드리지 않습니다. 사람이 키를 누르거나 칩을 눌렀을 때만 보냅니다. 자동으로 다시 보내지 않습니다.
- 판단 규칙은 `src/commands.js`(DOM·타이머 없음)에만 둡니다. DOM·DSH 서비스는 `src/client.template.js`에만 둡니다.
- `@deepseek-ai/dsh-client-ui-primitives` 같은 Harness Client 패키지를 `require`하지 않습니다. 공용 모듈로 받는 것은 `react`뿐입니다.
- `lib/client.js`는 빌드 결과물입니다. `src/` 파일을 고친 뒤 `node scripts/build.mjs`로 다시 만듭니다.
- npm 의존성을 들이지 않습니다.
- 화면 글자는 한국어, `word-break: keep-all`, 칩 이름은 한 줄입니다. 칩은 보이는 높이 28px(같은 줄 DSH 칩과 같음)에 누르는 자리를 44px로 넓힙니다.
- 화면을 바꾸면 `test/preview.html`(로컬 서버로 열기, `?theme=dark`)을 `ui-visual-qa`로 320·375·1280, 밝음·어두움에서 잽니다. 계획·목표 아이콘은 같은 줄 DSH 칩 아이콘과 보이는 크기 ±5%, 보이는 중심 0.5px 안으로 맞춥니다.
- 플러그인 카드 아이콘·한국어 설명과 이름 규칙은 키트 루트 `AGENTS.md`를 따릅니다.

## 자주 쓰는 명령

| 하는 일 | 명령 |
|---|---|
| 화면용 번들 만들기 | `node scripts/build.mjs` |
| 테스트 | `node --test test/*.test.mjs` |

## 작업·배포 흐름

1. 검토: 코드는 다른 세션이나 도구가 리뷰합니다. 키와 칩은 사람이 실제 DSH Desktop에서 눌러 봅니다.
2. 넓은 검사: `node scripts/build.mjs`와 `node --test test/*.test.mjs`를 커밋 전에 한 번 돌립니다. 빌드 뒤 `lib/client.js`가 바뀌었으면 같이 커밋합니다.
3. 배포 실행기: 서버 배포는 없습니다. 완성본은 키트 Git 태그(`v<버전>`)이고, `install.sh`나 DSH 플러그인 추가 화면으로 설치합니다.
4. 병합·배포하는 사람: 사용자가 승인한 뒤에만 Push·병합·태그를 합니다.
5. 사용자 승인이 필요한 일: Push, 태그, DSH 프로필 설치·제거, Desktop 재시작.
6. 운영 확인: DSH Desktop에서
   - 입력창 아래 오른쪽이 `계획 · 검색 · 모델` 순서이고(첫 메시지 전 새 세션 포함), 왼쪽 권한 옆에 DSH "계획" 칩이 따로 보이지 않는지
   - ⌘⇧P로 계획 칩에 채운 배경·점이 움직이며 생기고 꺼지면 사라지는지, 입력창 안내 문구도 바뀌는지, 쓰던 글이 그대로인지. ⌘⇧S나 검색 칩(아이콘·글자 어디든)을 눌러 계획과 같은 움직임으로 꺼지고 켜지는지, ▾만 엔진 메뉴를 여는지
   - 빈 입력창에서 ⌘⇧G를 누르면 `/goal `이 들어가는지, 글을 쓰고 ⌘⇧G를 누르면 계획 칩 왼쪽에 목표 글이 생기는지, 다시 누르면 "멈춤"이 붙는지, `/goal `만 있을 때 "목표" 칩이 켜짐 모양으로 튀며 나타나고(글자 되풀이 없음) 다시 누르면 지워지는지
   - ⌘⇧C로 대화에 압축 결과 줄이 생기는지, ⌘⌥P·⌘⇧M으로 권한·모델 고르기 창이 열리는지
   - ⌘/ 단축키 화면에 여섯 줄이 있고 키를 바꾸면 칩 설명도 바뀌는지
   - 개발자 도구 콘솔(DeepSeek Harness 메뉴 → Developer tools)에 `slot entry crashed`, `entry did not activate`, 단축키 등록 오류가 없는지
7. 기록: 바뀐 내용은 `CHANGELOG.md`에 적습니다.
8. 되돌리기: DSH 플러그인 화면에서 끄거나 제거합니다. 끄면 DSH 계획 칩이 돌아옵니다.

## 새 DSH 버전이 나오면

1. `node --test test/*.test.mjs`를 돌립니다.
2. 앱 안에서 다음이 그대로인지 봅니다.
   - `dsh-client-shortcuts/src/client/types.ts`: `ShortcutCommand`(`id`·`label`·`aliases`·`defaults`·`regions`·`modals`·`resolve`)와 `catalog` 항목의 `keys`·`aria`
   - 앱 안 `shortcuts.register`의 데스크톱 기본 키가 우리 키(⌘⇧P·G·C·M·S, ⌘⌥P)와 겹치지 않는지(겹치면 DSH가 등록을 거부함). `test/commands.test.mjs`의 목록도 같이 고칩니다.
   - `dsh-client-shortcuts`의 `bindingIssue` 예약 키 목록이 그대로인지. 바뀌었으면 `test/commands.test.mjs` Linux 예약 키 시험을 맞춥니다.
   - `dsh-client-ui-conversation/src/client/skeleton/InputBar.tsx`: 권한 자리 다음에 `conversation.input.plan`(`locked`를 넘김)이, 모델 자리 바로 앞에 `conversation.input.right`가 오는지, `data-composer-card`·`data-composer-input`
   - `dsh-client-ui-renderer/src/client/scoped-slots.tsx`: 자리마다 `[data-slot]` 감싸개, 한 칸 자리는 `priority`가 가장 작은 항목을 그리고, 같은 값이 둘이면 나중 등록이 오류로 실패함
   - `dsh-plan-mode/src/types.ts` `PlanProjection`(`active`·`pending`), `dsh-goal/src/types.ts` `GoalPhase`, `dsh-command-goal`의 `/goal` 문법(`edit`·`pause`·`resume`·`clear`)
   - `dsh-client-ui-permission-presets`의 `submit`이 쓰는 `session.command(줄)` 결과 모양(`ok`·`value.matched`·`error`)
3. 실제 Desktop에서 운영 확인 6번을 다시 합니다.

## 작업하며 배운 것

이 플러그인에만 맞는 교훈입니다.

- DSH 단축키는 `ctx.shortcuts.register`로 플러그인도 등록할 수 있고, 등록하면 ⌘/ 단축키 화면에 나와 사람이 키를 바꿀 수 있습니다. 같은 기본 키를 두 번 등록하면 오류를 던집니다. — 처음 2026-12-02 — 지키는 방법: `test/commands.test.mjs`
- 단축키 `register`는 기본 키를 데스크톱·웹 여섯 환경 모두 DSH 예약 규칙(`bindingIssue`)으로 검사하고, 한 환경이라도 걸리면 오류를 던져 등록 자체가 안 됩니다. macOS만 쓰더라도 Linux 기본 키(예: Ctrl+Shift+C) 하나로 단축키가 모두 안 먹었습니다. 등록은 하나씩 `try`로 감싸고, 새 기본 키는 앱 안 `dsh-client-shortcuts/lib/protocol.js`의 `parseShortcutDefinitions`로 한 번 돌려 봅니다. — 처음 2026-12-02 — 지키는 방법: `test/commands.test.mjs` Linux 예약 키 시험, `test/client.test.mjs` 등록 실패 격리 시험
- DSH 한 칸 자리(`conversation.input.plan` 등)는 `priority`가 작을수록 이기고, 같은 값이 둘이면 나중 등록이 오류를 던져 그 플러그인 전체가 켜지지 않습니다. 내장 칩은 0입니다. 큰 값(100)을 주면 DSH 칩에 밀려 칩이 안 보이고 단축키도 대상이 없어 모두 DSH에 넘어갑니다. 값을 빼면(`slot-catalog.ts`의 "Do NOT pass `priority`"는 실행 중에 추가하는 플러그인 이야기) 시작 때 실리는 이 플러그인은 0이 되어 DSH 계획 플러그인(`dsh-client-ui-plan`)이 통째로 꺼졌습니다. 음수(-10)를 줍니다. 바꾼 뒤에는 실제 Desktop 개발자 도구 콘솔에 `entry did not activate` 경고가 없는지 봅니다. — 처음 2026-12-02 — 지키는 방법: `test/client.test.mjs` 자리 등록 시험
- 새 세션(첫 메시지 전)에는 `plan` 투영이 아직 없습니다(`undefined`). DSH 계획 칩도 이를 꺼짐으로 봅니다. — 처음 2026-12-02 — 지키는 방법: `test/client.test.mjs` 새 세션 계획 칩 시험
- macOS·Windows 데스크톱에서 DSH는 단축키를 창이 열려 있어도 `resolve`까지 넘기고(설계), 평소 입력창 화면에서도 `context.modal`이 이름 없는 `other`로 옵니다. 창이 하나라도 있으면 막던 코드 때문에 키가 늘 조용히 죽었습니다. 이름이 분명한 DSH 앞 창(`settings`·`shortcuts`·`shortcut-edit`)만 막습니다. — 처음 2026-12-02 — 지키는 방법: `src/commands.js` `modalBlocks`, 두 시험
- DSH는 세션이 바뀌어도(새 세션이 첫 명령으로 실제 세션이 되거나 가운데 대화를 옮길 때) 칩 요소를 그대로 두고 `sessionId`만 바꿉니다. React가 옛 ref에 `null`을 줄 때 요소는 아직 붙어 있으므로, 요소를 새로 잡는 대상이 다른 대상에게서 빼앗아야 단축키가 옛 세션으로 가지 않습니다. — 처음 2026-12-02 — 지키는 방법: `test/client.test.mjs` 세션 바뀜 시험
- 한글 입력 상태의 시험 도구는 영문 글자 키를 다른 물리 키로 보냅니다(`p`→A 자리라 ⌘⇧A 보관이 눌림). DSH는 물리 키(`code`)로 맞추므로, 실제 앱 시험은 두벌식 글자(P 자리는 `ㅔ`, G `ㅎ`, M `ㅡ`, C `ㅊ`)로 보냅니다. 사람이 누르는 키는 입력 상태와 상관없이 맞습니다. — 처음 2026-12-02
- `manifest`의 `dsh.client.inject`는 참고용 표시일 뿐 적용 순서를 정하지 않습니다. 자리는 `slots.inject`로 기다리고, 늦게 붙는 서비스(`shortcuts`)는 `ctx.inject([...])`로 받습니다. — 처음 2026-12-02 — 지키는 방법: `src/client.template.js` `apply`
- React `useSyncExternalStore`에 넘기는 읽기 함수가 부를 때마다 새 배열을 주면 화면이 끝없이 다시 그려집니다(React 오류 #185). 바깥 목록은 알림이 올 때만 다시 읽어 둡니다. — 처음 2026-12-02 — 지키는 방법: `test/client.test.mjs` 목록 안정성 시험
