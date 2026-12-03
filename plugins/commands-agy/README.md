# Antigravity 명령

Google Antigravity의 슬래시 명령을 DeepSeek Harness Web GUI에서 `agy` 접두사로 쓰기 위한 로컬 플러그인입니다. 입력창 `/` 메뉴의 **Antigravity** 묶음에 아홉 명령이 한국어 이름과 Antigravity 아이콘을 달고 나옵니다. 줄을 고르거나 `/agy-boost`처럼 치고 Space·Enter를 누르면 명령 칩이 들어갑니다.

## `/agy` 뒤 자동완성과 한국어 낱말

- `/agy`를 치고 **Space**를 누르면 입력창이 `/agy-`로 바뀌고 아홉 줄이 그대로 열려 있습니다. DSH `/` 메뉴는 공백에서 닫히므로, 공백 대신 `-`를 넣어 목록을 이어 보여 줍니다.
- `/agy-` 뒤에 하위 명령이나 한국어 낱말을 치면 목록이 걸러지고(`/agy-계`, `/agy-부스트`, 조합 중인 글자 포함), **Space**를 누르면 정식 칩(`/agy-plan`)이 들어갑니다.
- `/agy 계획 로그인 고치기`, `/agy plan …`(예전 방식), `/agy-부스트 캐시 …`처럼 한 줄로 치고 **Enter**를 눌러도 같은 명령으로 보냅니다.
- `/agy`만 치거나 모르는 낱말을 쓰고 Enter를 누르면 보내지 않고, 고를 수 있는 명령을 알려 줍니다.

| 명령 | 함께 받는 낱말(띄어쓰기는 있어도 없어도 됨) |
|---|---|
| `/agy-plan` | plan, 계획, 플랜 |
| `/agy-goal` | goal, 목표, 골 |
| `/agy-grill-me` | grill-me, grill, 요구사항 인터뷰, 인터뷰, 요구사항, 그릴미 |
| `/agy-boost` | boost, 심층 추론, 심층, 추론, 부스트 |
| `/agy-teamwork` | teamwork, 팀 프로젝트, 팀워크, 프로젝트, 팀 |
| `/agy-learn` | learn, 학습, 배우기 |
| `/agy-debug` | debug, 디버깅, 디버그 |
| `/agy-review-agent` | review-agent, review, 코드 리뷰, 리뷰 |
| `/agy-deepagent` | deepagent, deep, 딥 에이전트, 딥 |

낱말은 메뉴 줄을 늘리지 않습니다. 메뉴는 늘 아홉 줄이고, 낱말은 찾기와 Space·Enter에서만 씁니다. DSH 언어가 영어여도 한국어 낱말을 받습니다.

## 명령

아홉 명령의 지시문은 모두 Google Antigravity CLI 1.5.21에 들어 있는 원문(영어)을 한 글자도 바꾸지 않고 옮긴 것입니다. 원문이 너무 큰 Teamwork만은 본 대화가 맡는 역할의 절을 골라 넣었고, 고른 절 안의 글은 그대로입니다. `prompts.js`의 `GOOGLE`에 원문을 그대로 두고, 시험(`test/google-fidelity.test.js`)이 설치된 Antigravity 실행 파일 안에 같은 글이 있는지 바이트 단위로 확인합니다. DSH에 없는 도구 이름과 전달 방식만 바꾸고, 바꾼 자리에는 `(DSH: …)`라고 적어 둡니다. 이 키트가 따로 덧붙인 규칙은 없습니다.

계획과 목표를 실제로 돌리는 일은 DeepSeek의 기본 `/plan`(계획 모드)과 `/goal`(목표 라운드)이 그대로 맡습니다. 이 플러그인은 그 명령에 Google 지시문 글만 얹습니다.

| 메뉴 이름 · 명령 | Antigravity 원문 | 동작 |
|---|---|---|
| 계획 · `/agy-plan [off\|할 일]` | `<PLAN>` | 기본 `/plan`(계획 모드)으로 들어가며, 할 일 뒤에 Google 계획 지시문을 붙입니다. 조사·합의 → 계획서(목표, 검토가 필요한 것, 열린 질문, 바뀔 파일 `[MODIFY]/[NEW]/[DELETE]`, 검증 계획) → 승인 뒤 실행 → 검증 → 마무리 정리(walkthrough) 순서입니다. 할 일 없이 쓰거나 `off`면 `/plan`, `/plan off`와 같습니다. |
| 목표 · `/agy-goal [목표\|pause\|resume\|clear\|edit 목표]` | `/goal` 지시문 | 기본 `/goal`로 실행하되, 목표 글 뒤에 Google `/goal` 지시문(오래 혼자 일할 작업이니 끝까지 꼼꼼히, 다 이뤘다고 확신할 때만 멈추기)을 붙입니다. 지시문이 목표에 들어가 있어서 DSH가 목표 라운드를 이어 갈 때마다 함께 전해집니다. `pause`·`resume`·`clear`와 목표 없이 쓴 `/agy-goal`은 기본 `/goal` 그대로이고, `edit <새 목표>`에는 새 목표 뒤에 지시문을 붙입니다. |
| 요구사항 인터뷰 · `/agy-grill-me [할 일]` | `<GRILL_ME>` | 공유된 이해에 이를 때까지 설계 갈래를 하나씩 내려가며, 질문마다 추천 답을 붙여 한 번에 하나씩 묻습니다. 코드로 답할 수 있으면 묻지 않고 직접 찾습니다. |
| 심층 추론 · `/agy-boost <할 일>` | Boost 오케스트레이터, DeepCoder·DeepInvestigator 조정자, 작업자 4종 | 먼저 **혼자 하기**와 **맡기기**를 고릅니다. 맡길 때는 미리 조사하지 않고, 요청을 그대로 1차 작업자(코딩 또는 조사)에게 넘긴 뒤, 개선 작업자가 1차 결과를 "가설"로 보고 깨뜨려 보고 고칩니다. 본 대화가 직접 다시 확인하고, 남은 문제가 있으면 한 바퀴 더 돌립니다(Google 원문의 "더 돌릴 때" 규칙). |
| 팀 프로젝트 · `/agy-teamwork [할 일]` | `<TEAMWORK>`, PROJECT SENTINEL, teamwork_interviewer, teamwork_orchestrator(일반 경로) | 할 일이 비었으면 무엇을 맡길지 먼저 묻습니다. 본 대화가 감시자·인터뷰어·일반 조정자 역할을 차례로 맡습니다. `[skip-interview]`가 없으면 인터뷰(열린 질문을 한 번에 묻고, `BEGIN PROMPT`\~`END PROMPT` 초안 승인)를 거친 뒤, 라우팅 표로 경로를 고릅니다. 일반 경로는 명세(`SPEC.md`) → 마일스톤 구현·인수 시험 → 시험 관문(Gate 1)과 리뷰 관문(Gate 2)을 거치고, 고치기는 최대 32번, 넘으면 `BLOCKED`로 보고합니다. 메시지가 약 5만 4천 자(1만 4천 토큰 안팎)로 큽니다. |
| 학습 · `/agy-learn [남길 점]` | `<LEARN>` | 최근 대화에서 바로잡힌 점·성공한 방법을 찾아 규칙(지켜야 할 것)과 스킬(여러 단계 절차)로 나눕니다. 있는 규칙·스킬을 먼저 고치는 쪽을 고르고, 크기 한도에 가까우면 나누자고 합니다. 파일은 바로 고치지 않고, 제안서를 답변으로 보여 준 뒤 사용자가 승인해야 고칩니다. 남길 것이 없으면 그렇다고 말하고 끝냅니다. |
| 디버깅 · `/agy-debug [문제]` | `<DEBUG>` | 쓴 글 뒤에 Google의 디버깅 요청 표시 한 줄("The user has requested debugging help.")만 붙여 보냅니다. Antigravity에서도 이 한 줄이 전부입니다. |
| 코드 리뷰 · `/agy-review-agent [대상]` | `<SUBAGENT>`(review-agent), Code Review Subagent 지시문 | 본 대화가 서브에이전트를 하나 띄워 Google 리뷰 지시문을 그대로 넘깁니다. 리뷰어는 읽기만 하고, 호출·피호출 코드와 빠진 등록까지 살피며, 확인된 문제만 `P1`\~`P3`로 나눠 `APPROVE`·`APPROVE WITH SUGGESTIONS`·`REQUEST CHANGES` 판정과 함께 보고합니다. 대상이 없으면 커밋하지 않은 변경을 봅니다. Antigravity에서도 실험 기능입니다. |
| 딥 에이전트 · `/agy-deepagent <할 일>` | `<SUBAGENT>`(deepagent), `<deepagent_effort>` | 본 대화는 직접 하지 않고 서브에이전트에 할 일과 Google 심층 작업 지시문을 넘깁니다. 확신이 없으면 한 번 더 검증하고, 결론마다 직접 증거를 대며, "아마"가 남으면 끝나지 않은 것으로 봅니다. 시험을 약하게 고치지 않습니다. Antigravity에서도 실험 기능입니다. |

보낼 때 화면 쪽이 Host 경로 `POST /api/dsh-agy-commands/prepare`에 물어봅니다.

- `/agy-plan`과 `/agy-goal`은 "할 일(목표) + Google 지시문"을 넣은 기본 `/plan`·`/goal` 줄로 바뀌어 DSH 명령으로 그대로 실행됩니다. 계획 모드 대기, goal 라운드 드라이버, 오류 문구가 기본 명령과 같습니다.
- 나머지 일곱 명령은 "사용자가 친 글 + Google 지시문" 메시지 하나를 대화 대기열(`session.prompt(…, 'queue')`)에 넣어, 작업 중인 턴을 끊지 않고 차례로 실행합니다. Antigravity도 지시문을 사용자 메시지 뒤에 붙입니다.

명령을 Host 명령 목록이 아니라 `/` 메뉴 묶음으로 둔 까닭은, DSH가 Host 명령 줄에는 아이콘과 번역된 이름을 붙일 수 없기 때문입니다. 예전 Host `/agy` 명령과 도움말은 없앴고, `/agy <하위 명령>` 줄은 위 자동완성·Enter 처리로 같은 메뉴 명령이 받습니다.

## Google 원문과 다른 점(DSH에 없는 것만)

| Antigravity | 여기서는 | 까닭 |
|---|---|---|
| `ask_question` 도구 | `ask_user_question` | DSH의 질문 도구 이름 |
| 계획서 산출물(`ArtifactMetadata`의 `request_feedback`, `<Artifact Directory>/<plan_name>.md`) | `exit_plan_mode`로 계획 제출 | DSH 계획 모드의 승인 창 |
| walkthrough 산출물(`<Artifact Directory>/walkthrough.md`) | 마지막 답변 | DSH에는 산출물 폴더가 없음 |
| 목표 끝·취소 표시 `<!-- GOAL_COMPLETE -->`·`<!-- GOAL_CANCELLED -->` | `update_goal`의 `complete`·`pause` | DSH 목표는 표시 글이 아니라 `update_goal` 도구로 끝냄 |
| 숨은 DeepCoder·DeepInvestigator 조정자(`invoke_subagent`) | 본 대화가 조정자 원문 절차를 직접 따르고, 작업자는 `subagent`로 띄워 작업자 원문 지시문을 함께 보냄 | DSH 서브에이전트는 자기 서브에이전트를 부를 수 없음(기본 깊이 1) |
| 조정자 단계의 빈칸(`%s`·`%d`) | 작업자 이름(`DeepCoderWorkerL0` 등), 단계 번호, "Send" | Antigravity가 실행할 때 채우는 칸. 개선 작업자 틀 끝의 빈칸 하나는 무엇이 들어가는지 알 수 없어 비워 둠 |
| 작업자의 "Tool Rules" 절 | 넣지 않음 | Antigravity가 실행할 때 도구 목록으로 채우는 절이라 원문이 실행 파일에 없음 |
| 숨은 Teamwork 팀(에이전트 57종, `invoke_subagent`로 부름) | 본 대화가 감시자·인터뷰어·일반 조정자를 맡고, 전문가(`teamwork_spec_miner` 등)는 `subagent`로 띄움 | DSH 서브에이전트는 자기 서브에이전트를 부를 수 없음. 전문가들의 원문 지시문은 넣지 않았습니다 |
| 인터뷰어가 중계 에이전트(`send_message`)로만 사용자에게 묻기 | 본 대화가 곧 중계 에이전트(`Relay to: me`)라 `ask_user_question`과 일반 글로 바로 묻기 | 감시자와 인터뷰어가 같은 대화 |
| 문서 검토·Lean 4·수학 증명·대형 수학 팀·코드 최적화 경로 | 고르면 DSH에 없다고 알리고 일반 경로를 권함 | 그 경로의 에이전트와 도구가 DSH에 없음 |
| 감시자 cron 감시, `BRIEFING.md`, `handoff.md`, 사전 점검, 승리 감사관, 산출물 | 그 단계는 건너뜀 | Antigravity 전용 장치 |
| 넣지 않은 절: 비밀 유지(System Prompt Protection), 감시자의 작업 공간 규칙·상황 파악·감시·사람 보고 절, 인터뷰어의 공통 절, 코드 최적화 캠페인 문서 | 절째로 뺌 | 위 장치에 묶였거나, 사용자에게 지시문을 숨기게 하는 규칙 |
| 작업자의 `send_message` 최종 보고 | 서브에이전트의 마지막 답변 | DSH는 서브에이전트가 끝나면 결과를 알려 줌 |
| `<appDataDir>`, `<run_id>`, `.agents/teamwork/` | `~/.dsh`, UTC 시각, `~/.dsh/scratch/teamwork/<run_id>/.agents/teamwork/` | DSH 데이터 폴더 |
| `/learn` 1단계의 `` `%s` skill in the skills section `` (Antigravity 설정 안내 스킬) | DSH가 읽는 규칙·스킬 위치(작업 폴더와 `~/.dsh`의 `AGENTS.md`, `~/.dsh/skills`) | DSH에는 그 스킬이 없음. 1단계 문장 자체는 Antigravity가 그 칸에 채우는 원문 |
| `/learn` 제안서 산출물(`learning_proposal.md`, `ArtifactMetadata`의 `request_feedback`) | 답변에 제안서를 쓰고 `ask_user_question`으로 승인 받기 | DSH에는 산출물 검토 창이 없음 |
| 숨은 review-agent·deepagent 서브에이전트 종류(`invoke_subagent`의 `TypeName`) | `subagent`로 띄우고 원문 지시문(리뷰어 지시문, `<deepagent_effort>`)을 그대로 넘김 | DSH에 그 서브에이전트 종류가 없음. 부르라는 Google 지시문(`<SUBAGENT>`)은 그대로 두고, 그 뒤에 `(DSH: …)`로 대응을 적음 |


## 함께 쓰는 순서

DSH는 **한 줄에 명령 하나만** 실행합니다. Antigravity 1.1.4부터는 `/plan /grill-me <할 일>`처럼 여러 명령을 한 줄에 쌓을 수 있지만, 여기서는 순서대로 나눠 씁니다.

| 상황 | 순서 |
|---|---|
| 요구가 애매함 | `/agy-grill-me` → 다음 턴에 `/agy-plan` |
| 큰 변경을 끝까지 | `/agy-plan` → 계획 승인 → `/agy-goal <승인된 목표>` |
| 며칠짜리 이전·연구 | `/agy-teamwork <작업>` 단독(인터뷰를 이미 포함) |
| 어려운 코딩·조사 하나 | `/agy-boost <작업>` |

## 설치

한국어 DSH 키트의 다른 플러그인과 함께 저장소 루트에서 `./install.sh`로 설치합니다.
이 플러그인만 넣으려면 DSH 플러그인 화면 → **플러그인 추가**에 이 폴더의 절대 경로(`<키트 폴더>/plugins/commands-agy`)를 넣습니다.

## 되돌리기

DSH 플러그인 화면에서 이 플러그인을 끄거나 제거합니다. 키트 전체를 빼려면 저장소 루트에서 `./install.sh --remove`를 실행합니다.

## 제약

- `/` 메뉴 묶음은 **Web GUI** 표면입니다. 헤드리스/CLI에는 노출되지 않습니다.
- `/agy-plan`·`/agy-goal`은 해당 프리셋에 `/plan`·`/goal`이 있어야 동작합니다. 기본 `standard` 프리셋에는 있습니다.
- `boost`/`teamwork`는 실제 서브에이전트와 모델 턴을 많이 씁니다. 작은 작업에 남용하지 마세요.
- Host 쪽 코드는 네트워크·파일 접근 없이 경로 하나로 보낼 줄이나 지시문만 만들어 돌려줍니다.

## 파일

- `client.js` — `/` 메뉴의 Antigravity 묶음(한국어·영어 이름, 아이콘), `/agy` 뒤 자동완성·한국어 낱말, 칩, 보내기
- `index.js` — Host 경로 `prepare`(보낼 `/plan`·`/goal` 줄이나 지시문)
- `prompts.js` — Antigravity 원문(`GOOGLE`: `<PLAN>`, `/goal`, `<GRILL_ME>`, Boost 조정자·작업자, `<TEAMWORK>`와 감시자·인터뷰어·일반 조정자, `<LEARN>`, `<DEBUG>`, 리뷰 서브에이전트, `<deepagent_effort>`)과 `(DSH: …)` 바꿈
- `test/google-fidelity.test.js` — `GOOGLE`의 글이 설치된 Antigravity 실행 파일에 그대로 있는지 확인(Antigravity가 없으면 건너뜀, 다른 경로는 `AGY_BINARY`)
- `cordis.patch.yml` — 프로필 로더에 행을 추가하는 번들 패치
- `package.json` — `dsh.bundle.patch`와 화면 번들(`dsh.client`) 선언
