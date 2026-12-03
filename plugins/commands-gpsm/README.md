# GPSM 명령

`gstack` · `pstack` · `superpowers` · `matt` 네 스킬 묶음을 **역할별(단계별)로 골라 쓰는** DeepSeek Harness(DSH) 플러그인입니다. `/` 메뉴 묶음 이름인 `GPSM`은 네 묶음의 머리글자입니다.

| 묶음 | 제작자 | 닉네임 | 설명 | 저장소 |
| --- | --- | --- | --- | --- |
| **G** (`gstack`) | Garry Tan (개리 탄) | `garrytan` | 기획·디자인·설계·브라우저 실전 점검(QA[^qa])·보안·출시까지 가상 개발팀처럼 역할을 나눠 확인하는 묶음 | [garrytan/gstack](https://github.com/garrytan/gstack) |
| **P** (`pstack`) | Lauren Tan (로렌 탄) | `poteto` | 상황별 작업 순서표(플레이북[^playbook]), 짧은 판단 원칙(`principle-*`), 코드 이해(`how`·`why`)·영향 범위·구조 정리(리팩터링[^refactor])를 다루는 묶음 | 원본 [cursor/plugins/pstack](https://github.com/cursor/plugins/tree/main/pstack) · 미러 [backnotprop/pstack](https://github.com/backnotprop/pstack) · Grok [xai-org/plugin-marketplace](https://github.com/xai-org/plugin-marketplace/blob/main/.grok-plugin/marketplace.json) |
| **S** (`superpowers`) | Jesse Vincent (제시 빈센트) | `obra` | 아이디어 정리 → 계획 → 시험 먼저 짜기(TDD[^tdd]) → 검토 → 완료 전 확인을 단계별 관문으로 진행하는 개발 절차 묶음 | [obra/superpowers](https://github.com/obra/superpowers) |
| **M** (`matt`) | Matt Pocock (맷 포콕) | `mattpocock` | 끝까지 캐묻는 질문(`grill`)으로 모호함을 없애고 용어집·명세·순서 연결 일감·TDD·2축 코드 검토로 구현하는 실전 엔지니어링 묶음 | [mattpocock/skills](https://github.com/mattpocock/skills) |

## 무엇을 하나

1. **`/` 메뉴의 GPSM 묶음**: 입력창에 `/`를 치면 명령과 스킬 사이에 **GPSM** 묶음이 따로 보입니다. 줄은 한국어 역할 이름(리뷰, 테스트, 디자인·화면 …)이고 뒤에 명령 이름(`gpsm-review`)이 붙습니다. `/리뷰`, `/rev`, `/gpsm-re` 어느 쪽으로 쳐도 찾고, 한글은 치는 중에도 찾습니다.
2. **칩으로 넣기**: 줄을 고르면 입력창에 `GPSM · 리뷰` 칩이 들어갑니다. 칩 앞뒤에 지금 상황을 적어 보내면 됩니다(예: `GPSM · 리뷰` 로그인 화면 바꾼 것 봐 줘).
3. **추천 받고 직접 고르기**: 보낼 때 칩은 그 역할의 안내문 전체로 바뀌어 AI에게 갑니다. AI는 안내문대로 스킬 목록을 보여 주고, 적은 상황·대화·작업 폴더를 보고 맞는 스킬 1\~2개를 이유와 함께 추천한 뒤 **사용자가 고르기를 기다립니다**. 번호나 이름으로 고르면 그 스킬을 실행합니다.
4. **보낸 메시지는 짧게**: 대화창에는 긴 안내문 대신 같은 칩만 보입니다.

## 단계별 적절한 스킬 추천

지금 하려는 일에 맞춰 아래 표에서 역할과 대표 스킬을 먼저 고를 수 있습니다. 더 많은 선택지와 AI 상황 추천을 보려면 `/` 메뉴 **GPSM**에서 해당 역할을 고르세요. 낯선 말에는 각주(`[^…]`)로 쉬운 풀이를 달아 두었습니다.

| 단계(역할) | 명령 | 추천 스킬 (`gstack · pstack · superpowers · matt`) | 이럴 때 고르세요 |
| --- | --- | --- | --- |
| **기획** | `/gpsm-plan` | `/superpowers-brainstorming` · `/gstack-office-hours` · `/gstack-spec` · `/pstack-sharpen` · `/matt-grill-with-docs` · `/matt-grill-me` · `/matt-to-spec` · `/matt-wayfinder` | 막연한 요구는 `superpowers-brainstorming`, 제품 방향 검증은 `gstack-office-hours`, 끝까지 캐물어 프로젝트 용어집[^glossary]·결정 기록(ADR[^adr])까지 남기려면 `matt-grill-with-docs`(작업 폴더 밖은 `matt-grill-me`), 여러 대화에 걸치는 큰 일은 `matt-wayfinder` |
| **설계** | `/gpsm-architect` | `/superpowers-writing-plans` · `/gstack-plan-eng-review` · `/gstack-autoplan` · `/pstack-architect` · `/matt-domain-modeling` · `/matt-codebase-design` · `/matt-to-tickets` · `/matt-prototype` | 단계별 계획서는 `superpowers-writing-plans`, 기술 계획 확정은 `gstack-plan-eng-review`, 코드 형식과 덩어리 경계[^seam]부터 잡으려면 `pstack-architect` · `matt-codebase-design`, 순서가 연결된 작은 일감 분할은 `matt-to-tickets`, 시험판(시제품)으로 먼저 확인은 `matt-prototype` |
| **코딩** | `/gpsm-code` | `/superpowers-executing-plans` · `/superpowers-subagent-driven-development` · `/pstack-poteto-mode` · `/matt-implement` · `/matt-implement-spec` | 계획서를 차례로 직접 실행하면 `superpowers-executing-plans`, 작업마다 보조 AI[^subagent] 검수까지 받으려면 `superpowers-subagent-driven-development`, `matt` 명세·일감 1건씩 구현은 `matt-implement`, 연결된 일감 전체 병렬 구현은 `matt-implement-spec` |
| **테스트** | `/gpsm-test` | `/superpowers-test-driven-development` · `/matt-tdd` · `/pstack-tdd` · `/gstack-qa` · `/gstack-qa-only` · `/gstack-test-audit` | 기본 시험 먼저 짜기(TDD[^tdd])는 `superpowers-test-driven-development`, 기능 한 조각씩 끝까지 짜는 TDD는 `matt-tdd`, 실제 앱을 움직여 시험·수정하는 실전 점검(QA[^qa])은 `gstack-qa`(보고만은 `gstack-qa-only`), 쓸모없는 시험 정리는 `gstack-test-audit` |
| **디버깅** | `/gpsm-debug` | `/superpowers-systematic-debugging` · `/matt-diagnosing-bugs` · `/pstack-poteto-mode` · `/gstack-qa` | 평소 원인 추적이 필요할 때는 `superpowers-systematic-debugging`, 바로 실패가 드러나는 짧은 재현 명령부터 잡아 고치려면 `matt-diagnosing-bugs`, 직접 써 보며 찾고 바로 고치려면 `gstack-qa` |
| **완료 확인** | `/gpsm-check` | `/gstack-verify` · `/superpowers-verification-before-completion` | 저장소의 문법·형식 검사(타입·린트[^lint])와 시험을 통과할 때까지 돌릴 때는 `gstack-verify`, "다 됐다"고 말하기 전 최종 실제 확인은 `superpowers-verification-before-completion` |
| **리뷰** | `/gpsm-review` | `/gstack-review` · `/matt-code-review` · `/matt-triage` · `/superpowers-requesting-code-review` · `/pstack-interrogate` · `/pstack-blast-radius` | 합치기(병합) 전 깊은 점검은 `gstack-review`, 코딩 규칙·원래 명세 2축 병렬 검토는 `matt-code-review`, 외부 버그 제보·합치기 요청(PR[^pr]) 정리는 `matt-triage`, 바뀐 코드 때문에 다른 곳이 깨지지 않는지 확인은 `pstack-blast-radius` |
| **코드 정리** | `/gpsm-refactor` | `/matt-improve-codebase-architecture` · `/gstack-deslop-shared-libs` · `/gstack-health` · `/pstack-correct` · `/pstack-poteto-mode` | 흩어진 코드를 묶어 구조를 깊게 만들 후보는 `matt-improve-codebase-architecture`, 공용으로 뺄 만한 코드 추천은 `gstack-deslop-shared-libs`, 코드 건강 점수는 `gstack-health`, 반복 실수 구조 차단은 `pstack-correct` |
| **디자인·화면** | `/gpsm-ui` | `/gstack-design-consultation` · `/gstack-design-shotgun` · `/gstack-design-html` · `/gstack-design-review` · `/gstack-browse` | 디자인 체계 제안은 `gstack-design-consultation`, 시안 여러 개 비교는 `gstack-design-shotgun`, 만든 화면 점검·수정은 `gstack-design-review`, 실제 브라우저로 열어 확인은 `gstack-browse` |
| **성능** | `/gpsm-perf` | `/gstack-benchmark` · `/pstack-benchmark-checklist` · `/pstack-poteto-mode` · `/matt-diagnosing-bugs` | 웹 속도 기준선(벤치마크[^benchmark]) 비교는 `gstack-benchmark`, 잰 숫자를 믿어도 되는지 점검은 `pstack-benchmark-checklist`, 예전보다 느려진 문제(성능 회귀[^regression]) 원인 진단 루프는 `matt-diagnosing-bugs` |
| **보안** | `/gpsm-security` | `/gstack-cso` · `/gstack-careful` · `/gstack-freeze` · `/gstack-guard` | 공격 위험 분석(위협 모델링[^threat-model])·국제 보안 약점 목록(OWASP[^owasp]) 점검은 `gstack-cso`, 위험한 명령 경고는 `gstack-careful`, 정한 폴더 밖 수정 잠금은 `gstack-freeze`, 둘 다 켜려면 `gstack-guard` |
| **코드 이해** | `/gpsm-explain` | `/pstack-how` · `/pstack-why` · `/pstack-teach` · `/pstack-bro` · `/matt-research` · `/matt-teach` · `/matt-wait-what` | 동작 구조·흐름은 `pstack-how`, 이렇게 만든 배경·근거는 `pstack-why`, 공식 문서·실제 코드(1차 자료) 조사 문서 남기기는 `matt-research`, 설명이 어려워 쉬운 말로 다시 들을 때는 `matt-wait-what` · `pstack-bro` |
| **문서·글** | `/gpsm-docs` | `/pstack-technical-writing` · `/gstack-document-release` · `/gstack-diagram` · `/gstack-make-pdf` · `/matt-writing-for-agents` · `/matt-to-questionnaire` · `/matt-wizard` | 기술 문서는 `pstack-technical-writing`, 출시 후 문서 맞추기는 `gstack-document-release`, AI가 읽는 지침서(`AGENTS.md`·스킬)는 `matt-writing-for-agents`, 남에게 물어볼 질문지는 `matt-to-questionnaire`, 사람 절차용 자동 안내 스크립트(bash[^bash])는 `matt-wizard` |
| **출시** | `/gpsm-ship` | `/superpowers-finishing-a-development-branch` · `/gstack-ship` · `/gstack-land-and-deploy` · `/gstack-canary` · `/matt-pr` | 작업 갈래(브랜치[^branch]) 마무리는 `superpowers-finishing-a-development-branch`, 시험부터 합치기 요청(PR[^pr])까지 한 번에는 `gstack-ship`, PR 설명 다듬기는 `matt-pr`, 병합·실제 배포는 `gstack-land-and-deploy` (단계마다 승인) |
| **여러 AI 함께** | `/gpsm-parallel` | `/superpowers-dispatching-parallel-agents` · `/pstack-swarm` · `/pstack-arena` | 서로 상관없는 일 동시 처리는 `superpowers-dispatching-parallel-agents`, 여러 파일 일괄 점검은 `pstack-swarm`, 여러 시안 비교는 `pstack-arena` (`matt` 일감 병렬 구현은 `/gpsm-code`의 `matt-implement-spec`) |
| **회고·이어받기** | `/gpsm-retro` | `/matt-retro` · `/matt-handoff` · `/pstack-reflect` · `/pstack-recall` · `/gstack-retro` · `/gstack-context-save` · `/superpowers-diagnosing` | 대화 회고로 규칙·검사 개선은 `matt-retro`, 다른 세션·도구 인계 문서 작성은 `matt-handoff`, 주간 회고는 `gstack-retro`, 꼬인 AI 작업 진단은 `superpowers-diagnosing` |

### 한 작업에는 흐름의 주인을 하나만 정하세요

여러 묶음의 전체 흐름을 한 작업에 동시에 섞으면 계획서와 확인 절차가 겹칩니다. 목적에 맞는 주인 하나를 고른 뒤 진행하세요.

- **새 기능을 빠짐없이 단계별로 만들기** → `superpowers` 흐름(`/superpowers-brainstorming`부터)
- **웹앱을 기획·검토·실전 점검(QA)·출시까지 한 번에** → `gstack` 흐름(`/gstack-office-hours` → `/gstack-autoplan` → `/gstack-review` → `/gstack-qa` → `/gstack-ship`)
- **까다로운 버그·성능·구조 정리, 낯선 코드 이해** → `pstack` 흐름(`/pstack-poteto-mode`, Claude Code · Codex 전용)
- **질문 공세로 생각을 깎아 명세·일감·TDD로 만들기** → `matt` 흐름(`/matt-grill-with-docs` → `/matt-to-spec` → `/matt-to-tickets` → `/matt-implement` → `/matt-code-review` → `/matt-pr`)

`matt` 안에서 무엇을 쓸지 고르려면 `/matt-ask-matt`, 저장소 할 일 목록·용어집·결정 기록(ADR) 구조를 처음 잡을 때는 `/matt-setup`을 쓰세요.

## 어려운 말 쉬운 풀이

[^owasp]: **OWASP**: 웹 서비스에서 흔히 뚫리는 대표 보안 약점 10가지를 정리해 둔 국제 기준 목록입니다. (예: 로그인 허점, 남의 정보 노출, 잘못된 입력 처리 등)
[^threat-model]: **위협 모델링**: "이 기능에서 나쁜 사람이 어디를 어떻게 뚫고 들어올 수 있을까?"를 공격 시나리오별로 미리 따져 보는 위험 분석입니다.
[^tdd]: **TDD (테스트 주도 개발)**: 기능을 바로 짜지 않고, 먼저 "이 기능이 통과해야 할 시험"을 만들어 실패를 본 다음, 그 시험을 통과할 만큼만 코드를 짜는 방식입니다.
[^qa]: **QA (품질 보증 실전 시험)**: 코드만 눈으로 보지 않고 실제 브라우저나 앱을 열어 직접 눌러 보고 명령을 실행해 보며 고장 난 곳을 찾는 검증입니다.
[^playbook]: **플레이북**: 버그 수정·새 기능·성능 개선처럼 상황마다 AI가 따라야 할 단계별 작업 순서표입니다.
[^refactor]: **리팩터링**: 밖에서 보이는 기능과 동작은 똑같이 유지하면서, 안쪽 코드만 더 읽기 쉽고 고치기 좋게 정리하는 작업입니다.
[^glossary]: **용어집 (`GLOSSARY.md`)**: 한 프로젝트 안에서 쓰는 단어 뜻(예: "회원" vs "계정")이 헷갈리지 않게 하나로 정리해 둔 사전 파일입니다.
[^adr]: **ADR (아키텍처 결정 기록)**: "왜 데이터베이스나 구조를 이렇게 골랐는지" 나중에 되돌리기 어려운 중요한 결정의 배경과 이유를 짧게 남긴 메모입니다.
[^seam]: **모듈 경계 (seam)**: 프로그램 안의 기능 덩어리들이 서로 맞물려 데이터를 주고받는 접점입니다. 경계를 잘 나누면 한쪽을 고쳐도 다른 쪽이 덜 망가집니다.
[^subagent]: **보조 AI (서브에이전트)**: 지금 대화하는 AI가 큰 일을 쪼개어 따로 실행시키는 일꾼 AI입니다. 꼼꼼하지만 비용이 더 듭니다.
[^lint]: **린트 (lint) · 타입 검사**: 코드를 실행해 보기 전에 문법 실수, 위험한 습관(린트), 글자·숫자 같은 값 종류 오류(타입)를 자동으로 훑어 찾는 검사입니다.
[^pr]: **PR (Pull Request, 합치기 요청)**: 내가 따로 작업한 코드 변경을 원래 코드에 합쳐 달라고 올리는 요청서입니다. 변경 이유와 시험 결과를 함께 적습니다.
[^benchmark]: **벤치마크**: 수정 전후에 앱이나 페이지가 얼마나 빨라졌는지 같은 조건으로 속도와 점수를 재서 비교하는 기준선입니다.
[^regression]: **회귀 버그 / 성능 회귀**: 전에는 잘 되거나 빨랐던 기능이 다른 코드를 고친 뒤 다시 망가지거나 느려지는 현상입니다.
[^bash]: **bash 스크립트**: 사람이 매번 터미널 명령을 외워 치지 않도록, 실행할 명령을 차례대로 묶어 둔 자동 안내 파일입니다.
[^branch]: **브랜치 (작업 갈래)**: 원본 코드를 건드리지 않고, 새 기능이나 수정을 따로 안전하게 만들어 보기 위해 복사해 떼어 낸 작업 줄기입니다.

## 처음 쓸 때: `/gpsm-setup`

GPSM 안내는 `/gstack-review`처럼 **`<묶음>-<이름>`** 꼴 이름으로 스킬을 부릅니다. DeepSeek Harness 안에서는 이 이름을 기준으로 씁니다. 네 묶음을 공식 방법대로 깔면 이름이 이렇게 되지 않고(gstack은 `review`, Claude Code 플러그인은 `superpowers:brainstorming`), DSH는 `~/.dsh/skills`와 `~/.agents/skills` 바로 아래만 읽습니다. 그래서 이 플러그인이 DSH에 `<묶음>-<이름>` 이름을 더하자고 제안하고, 승인하면 맞춰 줍니다.

1. 입력창에 `/gpsm-setup`을 치면 묶음마다 준비된 스킬 수, 원래 이름(`/review`)으로만 있는 스킬 수, 빠진 스킬 수와 원본 위치를 보여 줍니다.
2. `/gpsm-setup 설치`를 치면 빠진 것을 채웁니다. `설치` 대신 `install`, `安装`, `インストール`처럼 DSH 언어의 낱말을 써도 됩니다. GPSM 안내를 쓰다가 빠진 스킬이 있으면 AI가 `gpsm_setup` 도구로 같은 설치를 제안합니다. 이때 DSH 승인 창이 뜨고, 권한 설정과 상관없이 사용자가 직접 눌러야 설치됩니다.
   - **원본**: 이미 있는 곳을 먼저 씁니다. 찾는 차례는 `~/.agents/sources/<만든이>/<저장소>`, Claude Code에 깐 gstack(`~/.claude/skills/gstack`), Claude Code·Codex 플러그인 사본(`~/.claude/plugins/cache`, `~/.codex/plugins/cache`)입니다. 어디에도 없으면 아래 표의 고정 커밋 하나만 `~/.agents/sources/<만든이>/<저장소>`에 받습니다. 그 자리에 다른 폴더가 있으면 `~/.dsh/dsh-gpsm/sources`에 받습니다.
   - **감싸개**: DSH에 `<묶음>-<이름>` 이름이 없는 스킬마다 `~/.dsh/skills/<묶음>-<이름>.md`를 만듭니다. 원래 이름(`/review`)으로만 있던 스킬도 이때 `/gstack-review`가 생기고, 감싸개는 이미 있는 그 원본을 가리킵니다. 감싸개는 원본 `SKILL.md`를 읽고 따르라는 짧은 안내입니다. 사람이 고를 때만 쓰이고, AI가 스스로 부르지 않습니다.
   - **이미 있는 파일은 그대로**: 같은 이름 파일이 있으면 건드리지 않습니다. 원래 이름 스킬도 지우거나 고치지 않으므로, 그런 스킬은 `/` 메뉴에 두 이름으로 보일 수 있습니다.
3. 새 스킬이 `/` 메뉴에 바로 안 보이면 DeepSeek Harness를 ⌘Q로 끄고 다시 켭니다.

| 묶음 | 받는 곳 | 고정 커밋 | 라이선스 |
| --- | --- | --- | --- |
| gstack | `github.com/garrytan/gstack` | `9a550bc` | MIT |
| superpowers | `github.com/obra/superpowers` | `22f0b46` | MIT |
| pstack | `github.com/backnotprop/pstack` | `2a56216` | MIT |
| matt | `github.com/mattpocock/skills` (정식 27개) | `6f7f783` | MIT |

DSH에서 일부러 빼는 스킬: `codex`·`claude-code`(gstack), `using-superpowers`, `poteto-mode`·`poteto-help`(pstack). 안내에는 `DSH에서 쓰지 않음`으로 보입니다.

### 제한

- 원본을 받으려면 `git`과 인터넷 연결이 필요합니다. 네 묶음을 모두 받으면 디스크를 약 150MB 씁니다(대부분 gstack). 받는 데는 보통 수십 초면 됩니다.
- 받은 코드는 실행하지 않습니다. gstack의 `bin/` 도구나 브라우저(`browse`)가 필요한 단계는 gstack 공식 설치(`./setup`, bun 필요)를 따로 해야 됩니다. 공식대로 `~/.claude/skills/gstack`에 깔아 두면 그 사본을 그대로 씁니다.
- 원본을 새 버전으로 올리지는 않습니다. 고정 커밋은 이 플러그인 버전이 오를 때 함께 바뀝니다.
- 지우려면 `~/.dsh/skills`에서 첫 줄 아래에 `@dsh-korean/commands-gpsm가 만든 파일` 표시가 있는 파일과 `~/.dsh/dsh-gpsm` 폴더를 지웁니다. `~/.agents/sources`에 받은 묶음은 다른 도구도 쓸 수 있어 직접 확인한 뒤 지웁니다.

## 안내는 어디서 오나

- 플러그인에 든 `guides/<이름>/SKILL.md`(역할별 안내 17개)를 읽습니다. `~/.agents/skills/gpsm/<이름>/SKILL.md`가 있으면 그쪽이 먼저입니다(안내를 직접 고쳐 쓰는 사람용).
- 제목은 본문 첫 줄 `# gpsm-review · 리뷰`의 가운뎃점 뒤, 메뉴 설명은 `~/.agents/skill-hints.json`의 `summary`(없으면 `description`)와 `argument-hint`입니다.
- 순서는 목록 안내(`gpsm`)가 맨 앞이고, 그다음은 목록 안내 표에 적힌 차례입니다.
- 보낼 때마다 본문을 이 컴퓨터에 맞춥니다. 「실행 파일」 표의 경로를 실제 파일로 채웁니다. 스킬 이름은 늘 `<묶음>-<이름>` 그대로 둡니다. 원래 이름으로만 있는 스킬에는 `이 컴퓨터에서는 아직 /review`를 붙이고(지금 파일로 실행은 됨), 없는 스킬에는 `설치 안 됨`을 붙여 AI가 추천하지 않게 합니다. 둘 중 하나라도 있으면 AI가 안내를 마친 뒤 `gpsm_setup` 도구로 설치를 한 번 제안합니다. 메뉴 줄에도 그 수가 보입니다.
- 메뉴를 열 때와 보낼 때마다 파일을 다시 읽으므로 안내를 고치면 DSH를 다시 켜지 않아도 바로 반영됩니다.
- 본문을 메시지에 직접 넣기 때문에, AI가 작업 폴더 밖의 안내 파일을 따로 읽을 필요가 없습니다. 고른 스킬을 실행할 때만 「실행 파일」 표에 적힌 파일을 읽습니다.

## 설치

한국어 DSH 키트의 다른 플러그인과 함께 저장소 루트에서 `./install.sh`로 설치합니다.
이 플러그인만 넣으려면 DSH 플러그인 화면 → **플러그인 추가**에 이 폴더의 절대 경로(`<키트 폴더>/plugins/commands-gpsm`)를 넣습니다. 그다음 입력창에서 `/gpsm-setup`을 칩니다.

## 시험

```bash
npm test --workspace plugins/commands-gpsm
```
