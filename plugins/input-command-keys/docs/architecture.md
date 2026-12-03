# 명령 단축키(input-command-keys) 구조

## 1. 연결 구조

```mermaid
flowchart LR
  Pkg["package.json<br/>dsh.client · ./client"] --> Host["DSH Host<br/>dsh-client-modules"]
  Host -- "/plugins 번들" --> Page["DSH Desktop 화면"]
  Page --> Bundle["lib/client.js"]
  Bundle -- "shortcuts.register ×6" --> Keys["DSH 단축키 서비스<br/>(⌘/ 단축키 화면)"]
  Bundle -- "slots.register priority -10" --> PlanHold["conversation.input.plan<br/>지킴이(그리지 않음) · 잠김"]
  Bundle -- "slots.register order 4" --> PlanSeat["conversation.input.right<br/>계획 칩 · 실패 말풍선"]
  Bundle -- "slots.register order 2" --> GoalSeat["conversation.input.right<br/>목표 칩(목표가 있거나 /goal 쓰는 중)"]
  PlanHold --> Target["세션별 대상"]
  PlanSeat --> Target
  GoalSeat --> Target
  Keys -- "resolve → 지금 입력창" --> Target
  Target -- "session.command('/plan' 등)" --> Session["DSH 세션"]
  Target -- "setDraft('/goal ')" --> Input["입력창"]
  Target -- "click" --> Seats["[data-slot] 권한·모델 단추<br/>[data-action=search-toggle] 검색 칩(dsh-search)"]
```

| 부품 | 이어지는 곳 | 방법 |
|---|---|---|
| `package.json`·`cordis.patch.yml` | DSH Host | `dsh.client`(platform `web`) 선언과 `insert` 항목으로 번들을 싣게 함 |
| `lib/index.js` | DSH Host | 빈 `apply`. 플러그인 목록에 보이게 하는 자리뿐 |
| `lib/client.js` | DSH 화면 | `window.__ModuleLoader__.load`로 등록, `inject: ['slots', 'sessions']`, 단축키는 `ctx.inject(['shortcuts'])`로 늦게 받음. 공용 모듈은 `react`만 받음 |

## 2. 책임 나누기

| 부품 | 맡는 일 | 맡지 않는 일 |
|---|---|---|
| `src/commands.js` | 단축키 목록·기본 키(`SHORTCUTS`), 계획 상태(`planOn`·`planLineOf`), 목표 상태와 목표 키가 할 일(`goalStateOf`·`goalStepOf`, 입력창의 `/goal` 쓰는 중 읽기 `goalDraftOf`), 칩 글자(`planChipOf`·`goalChipOf`), 단축키 표기(`hintOf`), 실행 결과 한 줄(`commandFailureOf`), 단축키를 받을 입력창 고르기(`pickTarget`), 창이 열려 있을 때 막을지(`modalBlocks`) | DOM, 타이머, DSH 서비스 |
| `createTarget` | 세션 하나의 최신 상태(계획·목표·입력창 글·잠김 저장소·`inputActions`), 칩 요소로 입력창 카드 찾기(같은 요소를 다른 세션 대상이 잡으면 놓음), 실패 한 줄과 보내는 중 표시 | 판단 규칙 |
| `createActions` | 명령 보내기(`session.command`), 목표 키 실행, 권한·모델 단추 열기, 검색 칩 켜기·끄기 단추 누르기, 입력창 초점 | 화면 그리기·검색 상태 |
| `createCatalog` | DSH 단축키 목록 구독, 알림 때만 다시 읽기 | |
| `PlanHold` | 계획 자리를 차지해 DSH 계획 칩을 막음, 그 자리에만 오는 잠김을 대상에 알림 | 그리기 |
| `PlanSeat` | 오른쪽 줄 계획 칩(검색 칩 바로 왼쪽, 사람이 바꿀 때만 움직임), 그 세션의 계획·목표 투영과 입력창 글 채우기, 실패 말풍선(`role="status"`), 말풍선 화면 안 당기기 | |
| `GoalSeat` | 계획 칩 왼쪽 목표 표시(목표가 있거나 입력창이 `/goal`로 시작할 때, 계획 칩과 같은 켜짐 모양·움직임), 누르면 목표 키와 같은 일 | 목표 지우기 |
| `apply` | 스타일 넣기, 계획 자리 지킴이·오른쪽 줄 두 자리 등록, 단축키 여섯을 하나씩 등록(하나가 실패해도 나머지는 살림), 지금 입력창 고르기 | |
| `scripts/build.mjs` | 템플릿 + 순수 모듈 + `style.css` → `lib/client.js` | |

## 3. 객체 관계

```mermaid
classDiagram
  class Target["세션별 대상"] {
    sessionId
    state: plan, goal, draft, locked, inputActions
    status: message, busy
    +card()
    +connected()
    +say(message)
  }
  class PlanHold["계획 자리 지킴이"]
  class PlanSeat["계획 칩"]
  class GoalSeat["목표 표시"]
  class Shortcut["단축키 6개"]
  PlanHold --> Target : 잠김
  PlanSeat --> Target : 상태 채움·누름·말풍선
  GoalSeat --> Target : 상태 채움·누름
  Shortcut --> Target : 지금 입력창 하나
```

| 객체 | 갖는 것 | 관계 |
|---|---|---|
| 세션별 대상 | 마지막으로 그린 계획·목표 투영, 입력창 글, 잠김, 입력 동작, 칩 요소 | 세션 하나에 하나. 계획 칩과 목표 표시가 채우고, 잠김은 지킴이가 채움. 칩 요소 하나는 한 대상만 쥠(DSH가 세션이 바뀌어도 요소를 다시 씀) |
| 단축키 | id `dsh-command-keys.<명령>`, 데스크톱 기본 키 | 화면 전체에 하나씩. 누를 때 초점이 있는 입력창 → 가운데 대화 입력창 → 하나뿐인 입력창 순으로 대상을 고름. 없으면 DSH에 넘김(`pass`) |

## 4. 요청 순서

글 "테스트 모두 통과"를 쓰고 ⌘⇧G를 누를 때:

```mermaid
sequenceDiagram
  participant U as 사람
  participant K as DSH 단축키 서비스
  participant P as 이 플러그인
  participant S as DSH 세션
  U->>K: ⌘⇧G
  K->>P: resolve(지역·창)
  P->>P: 지금 입력창 대상 고르기
  P-->>K: handled
  K->>P: run()
  P->>P: goalStepOf → /goal 테스트 모두 통과
  P->>S: session.command(줄)
  S-->>P: ok, matched
  P->>P: setDraft('') — 성공했을 때만
  S-->>U: 계획 칩 왼쪽 목표 표시(와 DSH 목표 띠)
```

## 5. 데이터 관계

| 데이터 | 출처 | 쓰는 곳 |
|---|---|---|
| 투영 `plan`(`active`·`pending`, 새 세션은 없음 = 꺼짐) | DSH 계획 모드 | 계획 칩 글자, `/plan`·`/plan off` 고르기 |
| 투영 `goal`(`goal.objective`·`goal.phase`) | DSH 목표 | 목표 표시 글·멈춤/막힘 글자, 목표 키가 할 일 |
| 입력창 글 | `useInput(s => s.draft)` | 목표 키. 저장하지 않음 |
| 단축키 목록(`keys`·`aria`) | `shortcuts.catalog` | 칩 설명·`aria-keyshortcuts`. 사람이 바꾼 키를 따라감 |
| 가운데 대화 | `sessions.list` `retainedBy.mainView` | 단축키 대상 고르기 |
