# GPSM 명령

`gstack`·`pstack`·`superpowers`·`matt` 네 스킬 묶음을 역할별(단계별)로 골라 쓰는 DeepSeek Harness(DSH) 플러그인입니다. 플러그인에 든 역할별 안내 17개(`~/.agents/skills/gpsm`이 있으면 그쪽이 먼저)를 `/` 메뉴의 **GPSM** 묶음으로 보여 주고, 고른 안내문 본문을 이 컴퓨터에 맞춰 메시지에 담아 보냅니다. 네 묶음이 없으면 `/gpsm-setup`으로 확인하고 채웁니다.

DeepSeek 공식 플러그인이 아니에요.

## 어떻게 쓰나요

1. DSH 플러그인 화면에서 **GPSM 명령**을 켭니다. 처음이면 입력창에 `/gpsm-setup`을 쳐서 네 묶음이 DSH에서 부를 수 있는지 보고, `/gpsm-setup 설치`로 빠진 것을 채웁니다.
2. 입력창에 `/`를 치고 **GPSM** 묶음에서 역할을 고르거나 `/리뷰`, `/gpsm-re`, `/rev`처럼 입력해 찾습니다(한글은 자모 조합 중에도 검색됩니다).
3. 입력창에 `GPSM · 리뷰` 같은 칩이 들어가면, 칩 앞뒤에 현재 작업 상황을 적어 보냅니다.
4. AI가 해당 역할의 스킬 목록을 보여 주고 상황에 맞는 1\~2개 스킬을 이유와 함께 추천하면, 원하는 스킬을 골라 실행합니다.

입력할 수 있는 예:

- `/gpsm-plan` 로그인 방식 새로 설계하고 싶음
- `/gpsm-review` 결제 모듈 PR 올리기 전 점검
- `/gpsm-test` API 타임아웃 재현 테스트 작성
- `/gpsm` 지금 작업 단계에 맞는 역할 찾기

## 할 수 있는 것

| 하는 일 | 내용 | 도구·명령 |
|---|---|---|
| `/` 메뉴 GPSM 묶음 | 명령(1)과 스킬(2) 사이(`order: 1.5`)에 **GPSM** 묶음을 표시하고, 역할 이름·명령 이름·`gpsm-`을 뗀 이름·자모 조합으로 검색합니다. | `/` 메뉴 → **GPSM** |
| 역할 칩 삽입·표시 | 고르면 입력창에 `GPSM · <역할>` 칩을 넣고, 보낸 메시지 말풍선에서도 긴 본문 대신 칩만 간결하게 그립니다. | `inputTriggers`, `conversation.user.text.node` |
| 실시간 안내 본문 확장 | 전송 시 `GET /api/dsh-gpsm`으로 최신 파일을 다시 읽어 `<gpsm-guide>` 본문으로 확장해 AI에게 전달합니다. | `GET /api/dsh-gpsm` |
| 묶음 점검·설치 | `/gpsm-setup`은 묶음마다 준비된 스킬, 원래 이름(`/review`)으로만 있는 스킬, 빠진 스킬을 보여 주고, `/gpsm-setup 설치`는 없는 묶음만 고정 커밋으로 받아 `~/.dsh/skills/<묶음>-<이름>.md` 감싸개를 만듭니다. 안내에 빠진 스킬이 있으면 AI가 `gpsm_setup` 도구로 설치를 제안하고, 사용자가 DSH 승인 창에서 직접 눌러야 설치됩니다. | `/gpsm-setup`, `gpsm_setup` |
| 이 컴퓨터에 맞춘 본문 | 보낼 때 「실행 파일」 표를 실제 경로로 채우고, 없는 스킬에는 `설치 안 됨`, 원래 이름으로만 있는 스킬에는 `이 컴퓨터에서는 아직 /이름`을 붙입니다. 메뉴 줄에도 그 수가 보입니다. | `GET /api/dsh-gpsm` |
| 다국어 역할 이름·요약 | 기본 17개 역할(`gpsm` 목록 안내 + `plan`, `architect`, `code`, `test`, `debug`, `check`, `review`, `refactor`, `ui`, `perf`, `security`, `explain`, `docs`, `ship`, `parallel`, `retro`)의 메뉴 이름·요약·칩·머리말을 9개 언어로 표시합니다. | `ROLE_TITLE`, `ROLE_SUMMARY` |

안내 파일은 읽기만 합니다. 파일을 쓰는 일은 사용자가 `/gpsm-setup 설치`를 치거나 승인 창에서 `gpsm_setup`을 허락했을 때뿐이고, 이미 있는 파일은 건드리지 않습니다.

## 기본 역할 목록

| 역할 | 명령 | 역할 | 명령 |
|---|---|---|---|
| 역할별 스킬 목록 | `/gpsm` | 성능 | `/gpsm-perf` |
| 기획 | `/gpsm-plan` | 보안 | `/gpsm-security` |
| 설계 | `/gpsm-architect` | 코드 이해 | `/gpsm-explain` |
| 코딩 | `/gpsm-code` | 문서·글 | `/gpsm-docs` |
| 테스트 | `/gpsm-test` | 출시 | `/gpsm-ship` |
| 디버깅 | `/gpsm-debug` | 여러 AI 함께 | `/gpsm-parallel` |
| 완료 확인 | `/gpsm-check` | 회고·이어받기 | `/gpsm-retro` |
| 리뷰 | `/gpsm-review` | 디자인·화면 | `/gpsm-ui` |
| 코드 정리 | `/gpsm-refactor` | — | — |

## 제한 사항

- **수량·크기**: 내장 다국어 역할 번역(`ROLE_TITLE`, `ROLE_SUMMARY`)은 목록 안내 `gpsm`을 포함해 17개 역할입니다. 사용자가 추가한 `gpsm-*` 역할이 더 있으면 파일에 적힌 제목과 요약을 그대로 표시합니다.
- **호출 제한**: 외부 API를 호출하지 않습니다. 메뉴와 본문은 로컬 Host 경로(`GET /api/dsh-gpsm`)로 디스크 파일만 읽습니다(창 포커스 복귀 시 자동 새로고침은 최소 5초 간격). `/gpsm-setup 설치`만 `git`으로 GitHub 저장소를 받으며, 묶음마다 한 번씩입니다.
- **로그인·권한**: 별도 계정이나 API 키가 필요 없습니다. 메뉴는 홈 폴더 읽기 권한만, 설치는 `git` 실행 파일과 `~/.agents/sources`·`~/.dsh/skills` 쓰기 권한이 있어야 합니다. AI가 부르는 `gpsm_setup`은 권한 설정과 상관없이 늘 승인 창을 띄웁니다.
- **데이터 시점**: 메뉴 후보 조회, 창 포커스(5초 간격), 메시지 전송 시마다 캐시 없이(`cache-control: no-store`) 디스크의 `SKILL.md`와 `skill-hints.json`을 다시 읽으므로 파일을 수정하면 DSH 재시작 없이 바로 반영됩니다.
- **안 되는 기능**: 받은 스킬 코드는 실행하지 않습니다. gstack의 `bin/` 도구나 브라우저(`browse`)가 필요한 단계는 gstack 공식 설치(`./setup`, bun 필요)를 따로 해야 합니다. 받은 원본을 새 버전으로 올리지 않고, 일부 `pstack` 흐름은 Claude Code·Codex 전용입니다. `codex`·`claude-code`(gstack), `using-superpowers`, `poteto-mode`·`poteto-help`(pstack)는 DSH에서 일부러 뺍니다. 새로 만든 감싸개는 DSH를 ⌘Q로 껐다 켜야 `/` 메뉴에 보일 수 있습니다. 같은 파일이 `~/.dsh/skills/gpsm*.md`에도 있으면 `/` 메뉴에 두 번 보일 수 있습니다. 또한 Web GUI `/` 메뉴와 대화창 슬롯 전용이므로 헤드리스/CLI에서는 보이지 않습니다.
- **서비스 상태**: DSH의 `inputTriggers`, `uiConversation.userText`, `conversation.user.text.node` 슬롯에 의존하며, 연결된 외부 스킬 묶음(`gstack`, `pstack`, `superpowers`, `matt`) 구성이 바뀌면 안내도 함께 맞춰야 합니다. 설치는 GitHub(`garrytan/gstack`, `obra/superpowers`, `backnotprop/pstack`, `mattpocock/skills`)가 열려 있어야 하고, 고정 커밋은 이 플러그인 버전이 오를 때 함께 바뀝니다.
- **비용**: 플러그인 자체는 무료입니다. 다만 전송 시 안내문 본문 전체가 메시지에 포함되므로 해당 길이만큼 모델 입력 토큰이 사용됩니다.
- **개인정보·저장**: 외부로 보내는 정보는 없습니다. 설치하면 원본을 `~/.agents/sources/<만든이>/<저장소>`(그 자리에 다른 폴더가 있으면 `~/.dsh/dsh-gpsm/sources`)에 받고, 감싸개를 `~/.dsh/skills/<묶음>-<이름>.md`에 만듭니다. 네 묶음을 모두 받으면 약 150MB를 씁니다. 칩을 넣어 메시지를 보내면 안내 본문과 입력 문장이 대화 중인 LLM 공급자로 전송됩니다.
- **지역·언어**: 지역 제한은 없습니다. 기본 17개 역할의 메뉴 이름·요약·칩·머리말·오류 문구는 9개 DSH 지원 언어를 따르며 한글 자모 조합 중 검색을 지원합니다. 다만 디스크의 `SKILL.md` 본문 자체와 사용자 추가 역할 문구는 파일에 적힌 언어로 전달됩니다.
- **네트워크**: 메뉴 목록 읽기와 칩 표시는 오프라인에서도 동작합니다. 메시지를 보내 AI 추천을 받으려면 모델 공급자용 인터넷 연결이, `/gpsm-setup 설치`로 원본을 받으려면 GitHub 연결이 필요합니다(보통 수십 초).

## 설정

`cordis.patch.yml`에서 경로를 바꿀 수 있습니다.

| 키 | 기본값 | 뜻 |
|---|---|---|
| `root` | `~/.agents/skills/gpsm` | 역할별 `SKILL.md` 폴더 경로 |
| `overlay` | `~/.agents/skill-hints.json` | 메뉴 요약·인자 힌트 JSON 경로 |

## 끄기·지우기

- 잠시 끄기: DSH 플러그인 화면에서 이 카드를 끕니다.
- 지우기: `./install.sh --remove` 또는 플러그인 화면에서 **제거**를 누릅니다. 설치로 만든 파일은 남으므로, `~/.dsh/skills`에서 첫 줄 아래에 `@dsh-korean/commands-gpsm가 만든 파일` 표시가 있는 파일과 `~/.dsh/dsh-gpsm` 폴더를 지웁니다. `~/.agents/sources`에 받은 묶음은 다른 도구도 쓸 수 있어 확인한 뒤 지웁니다.
