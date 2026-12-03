---
name: gpsm
description: "역할(기획·설계·코딩·테스트·리뷰·디자인 등)별 gpsm 안내 명령 목록을 보여 주고 상황에 맞는 역할을 추천한 뒤, 사용자가 고른 역할의 안내를 연다."
argument-hint: "[역할 이름이나 하려는 일]"
disable-model-invocation: true
---

# gpsm · 역할별 스킬 안내

gpsm은 gstack + pstack + superpowers + matt 네 묶음을 역할별로 묶은 안내 명령이다.

## AI가 할 일

1. 아래 「안내문」을 줄이거나 바꾸지 말고 그대로 보여 준다.
2. 인자가 역할 명령 하나뿐이면(예: `review`, `/gpsm-review`) 안내문을 건너뛰고 바로 4번으로 간다.
3. 안내문 아래에 **추천**을 쓴다. 인자로 받은 상황과 지금까지의 대화를 보고 맞는 역할 1~2개를 이유 한 줄과 함께 고른다. 상황을 알 수 없으면 추천 대신 짧은 질문 하나만 한다. 그다음 "어느 역할을 볼까요?"라고 묻고 기다린다.
4. 사용자가 역할을 고르면 「실행 파일」 표에서 그 역할의 파일을 끝까지 읽고 그대로 따른다. 처음에 받은 인자(상황)는 그 역할에 넘긴다.

## 안내문

**역할별 스킬 안내** — 하려는 일에 맞는 역할을 고르면, 그 역할에서 쓸 수 있는 스킬을 자세히 보여 드리고 지금 상황에 맞는 것을 추천해요. 실행할 스킬은 직접 고르세요.

| 명령 | 역할 | 이럴 때 |
|---|---|---|
| `/gpsm-plan` | 기획 | 무엇을 왜 만들지 정할 때 |
| `/gpsm-architect` | 설계 | 구조와 순서를 정할 때 |
| `/gpsm-code` | 코딩 | 실제로 코드를 쓸 때 |
| `/gpsm-test` | 테스트 | 시험을 쓰거나 돌리거나 정리할 때 |
| `/gpsm-debug` | 디버깅 | 버그·시험 실패의 원인을 찾을 때 |
| `/gpsm-check` | 완료 확인 | 다 됐다고 하기 전에 확인할 때 |
| `/gpsm-review` | 리뷰 | 바뀐 코드를 검토할 때 |
| `/gpsm-refactor` | 코드 정리 | 동작은 두고 구조를 낫게 할 때 |
| `/gpsm-ui` | 디자인·화면 | 화면을 디자인하거나 브라우저로 확인할 때 |
| `/gpsm-perf` | 성능 | 느린 곳을 재고 고칠 때 |
| `/gpsm-security` | 보안 | 보안 점검이나 위험한 작업을 할 때 |
| `/gpsm-explain` | 코드 이해 | 낯선 코드를 이해할 때 |
| `/gpsm-docs` | 문서·글 | 문서·그림·PDF를 만들 때 |
| `/gpsm-ship` | 출시 | 저장(커밋)·합치기 요청(PR)·병합·실제 반영(배포)할 때 |
| `/gpsm-parallel` | 여러 AI 함께 | 보조 AI 여러 개로 나눠 할 때 |
| `/gpsm-retro` | 회고·이어받기 | 돌아보거나 멈춘 일을 이어받을 때 |

**한 작업에는 흐름의 주인을 하나만 정하세요.** 여러 묶음의 전체 흐름을 동시에 돌리면 단계가 겹쳐요.

- 새 기능을 빠짐없이 만들기 → superpowers 흐름(`/superpowers-brainstorming`부터)
- 웹앱을 검토·실전 점검(QA)·출시까지 → gstack 흐름(`/gstack-office-hours` → `/gstack-autoplan` → `/gstack-review` → `/gstack-qa` → `/gstack-ship`)
- 까다로운 버그·성능·구조 정리(리팩터링), 낯선 코드 이해 → pstack(`/pstack-poteto-mode`)
- 질문 공세로 생각을 깎아 명세·일감(티켓)·시험 먼저 짜기(TDD)로 만들기 → matt 흐름(`/matt-grill-with-docs` → `/matt-to-spec` → `/matt-to-tickets` → `/matt-implement` → `/matt-code-review` → `/matt-pr`)

matt 안의 흐름 추천이 따로 필요하면 `/matt-ask-matt`, 저장소에 할 일 목록(이슈 트래커)·용어집·중요한 설계 결정 기록(ADR) 경로를 처음 잡을 때는 `/matt-setup`을 쓰세요. 어느 역할을 볼까요?

## 실행 파일

| 역할 명령 | 읽을 파일 |
|---|---|
| `/gpsm-plan` | - |
| `/gpsm-architect` | - |
| `/gpsm-code` | - |
| `/gpsm-test` | - |
| `/gpsm-debug` | - |
| `/gpsm-check` | - |
| `/gpsm-review` | - |
| `/gpsm-refactor` | - |
| `/gpsm-ui` | - |
| `/gpsm-perf` | - |
| `/gpsm-security` | - |
| `/gpsm-explain` | - |
| `/gpsm-docs` | - |
| `/gpsm-ship` | - |
| `/gpsm-parallel` | - |
| `/gpsm-retro` | - |
