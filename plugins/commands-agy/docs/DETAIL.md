# Antigravity 명령

Google Antigravity CLI 1.5.21의 슬래시 명령 아홉 가지를 DeepSeek Harness(DSH) Web GUI의 `/` 메뉴에서 `/agy-*` 명령으로 쓸 수 있게 하는 플러그인입니다. 별도 Antigravity 계정이나 CLI 실행 없이 내장 지시문(`prompts.js`)과 Host 경로 `POST /api/dsh-agy-commands/prepare`로 보낼 줄이나 지시 메시지를 조립합니다.

Antigravity·DeepSeek 공식 플러그인이 아니에요.

## 어떻게 쓰나요

1. DSH 플러그인 화면에서 **Antigravity 명령**을 켭니다.
2. 입력창에 `/`를 치고 **Antigravity** 묶음에서 명령을 고르거나, `/agy`를 친 뒤 Space를 눌러 `/agy-` 목록을 연 채로 하위 명령·한국어 낱말(`/agy-계`, `/agy-부스트` 등)을 쳐서 칩을 넣습니다.
3. `/agy 계획 로그인 고치기` 또는 `/agy-boost 워커 큐 경쟁 상태 수정`처럼 한 줄로 치고 Enter를 눌러도 바로 실행됩니다.
4. `/agy-plan`과 `/agy-goal`은 기본 `/plan`·`/goal` 명령으로 변환되어 실행되고, 나머지 일곱 명령은 사용자 메시지 뒤에 Antigravity 지시문을 붙여 대화 대기열(`queue`)로 보냅니다.

입력할 수 있는 예:

- `/agy-grill-me OAuth 로그인 추가 설계 정리`
- `/agy-plan 결제 모듈 리팩터링`
- `/agy-boost 워커 큐 경쟁 상태 원인 찾고 수정`
- `/agy-review-agent`

## 할 수 있는 것

| 하는 일 | 내용 | 도구·명령 |
|---|---|---|
| 계획 | 기본 `/plan` 모드로 들어가 조사·합의 → 계획서 → 승인 뒤 실행 → 검증 → 마무리 정리 순서를 따르게 합니다. `off`·빈 입력은 기본 `/plan`과 같습니다. | `/agy-plan [off\|할 일]` |
| 목표 | 기본 `/goal` 라운드 목표에 끝까지 검증하고 완료 시까지 멈추지 않도록 하는 지시문을 붙입니다(`pause`·`resume`·`clear`는 기본 `/goal` 그대로). | `/agy-goal [목표\|pause\|resume\|clear\|edit 목표]` |
| 요구사항 인터뷰 | 설계 갈래를 하나씩 내려가며 추천 답과 함께 질문을 한 번에 하나씩 묻습니다(`ask_user_question`). | `/agy-grill-me [할 일]` |
| 심층 추론 | 혼자 하기/맡기기를 고르고, 맡길 때 1차 작업자와 개선 작업자를 `subagent`로 차례로 호출해 검증·반복합니다. | `/agy-boost <할 일>` |
| 팀 프로젝트 | 인터뷰(`ask_user_question`) 후 일반 경로 조정자 역할로 `SPEC.md`·마일스톤·시험/리뷰 관문을 거쳐 진행합니다(`[skip-interview]` 지원). | `/agy-teamwork [할 일]` |
| 학습 | 대화에서 바로잡힌 점·성공 사례를 규칙(`AGENTS.md`)과 스킬(`~/.dsh/skills`) 변경안으로 제안하고 승인 후 반영합니다. | `/agy-learn [남길 점]` |
| 디버깅 | 입력 글 뒤에 디버깅 도움 요청 표시 줄을 붙여 보냅니다. | `/agy-debug [문제]` |
| 코드 리뷰 | 읽기 전용 리뷰 `subagent`를 띄워 확인된 문제(`P1`\~`P3`)와 판정을 보고합니다(실험 기능). | `/agy-review-agent [대상]` |
| 딥 에이전트 | 직접 증거와 테스트로 끝까지 검증하는 `subagent`에 작업을 넘깁니다(실험 기능). | `/agy-deepagent <할 일>` |

이 플러그인은 로컬 파일이나 외부 API를 건드리지 않고 입력한 명령과 인자를 `/plan`·`/goal` 줄 또는 지시 메시지로 변환해 세션에 전달할 뿐입니다(`/agy-teamwork` 지시문 자체가 작업 중 `~/.dsh/scratch/teamwork/` 경로를 안내할 수는 있음).

## 제한 사항

- **수량·크기**: 한 번에 보내는 인자(`args`) 길이는 최대 40,000자(`MAX_ARGS = 40000`)로 제한되며 초과 시 `400 bad-request` 오류가 납니다. `/agy-teamwork`가 생성해 붙이는 지시문은 약 5만 4천 자(1만 4천 토큰 안팎)로 매우 큽니다. DSH는 한 줄에 명령 하나만 실행하므로 여러 명령을 한 줄에 겹쳐 쓸 수 없습니다.
- **호출 제한**: 플러그인 자체의 호출 제한은 없지만, `/agy-boost`·`/agy-teamwork`·`/agy-review-agent`·`/agy-deepagent`는 서브에이전트와 다회 모델 턴을 호출하므로 연결된 LLM 공급자의 레이트 리밋과 컨텍스트 크기 한도의 영향을 받습니다.
- **로그인·권한**: 별도의 Antigravity 계정이나 CLI 로그인은 필요 없으며, DSH에 연결된 모델 세션을 그대로 씁니다. 다만 `/agy-plan`과 `/agy-goal`은 현재 세션의 에이전트 프리셋에 `/plan`·`/goal` 기본 명령이 포함되어 있어야 실행됩니다(기본 `standard` 프리셋에 포함).
- **데이터 시점**: Google Antigravity CLI 1.5.21 기준 원문을 `prompts.js`에 내장하고 있어 실행 중 외부에서 새 버전을 받아 오지 않습니다.
- **안 되는 기능**: **Web GUI** `/` 메뉴 전용이므로 헤드리스/CLI 환경에는 나타나지 않습니다. Antigravity의 지시 글 없이 자체 장치만 켜는 명령(`/schedule`, `/browser`, 화면 좌표 브라우저, macOS 앱 조작, `/compact`, `/swarm`)과 사용 안내 스킬은 포함하지 않습니다. DSH 서브에이전트는 기본 깊이 1이라 중첩 서브에이전트를 부르지 못하므로 DeepCoder·DeepInvestigator·Teamwork 조정자는 본 대화가 직접 맡습니다. `/agy-teamwork`는 일반 경로(`teamwork_orchestrator`)만 지원하며, 문서 검토·Lean 4·수학 증명·대형 수학 팀·코드 최적화 경로는 DSH에 해당 도구가 없어 지원하지 않습니다. `/agy-plan`·`/agy-goal` 외의 7개 명령은 파일 첨부를 받지 않습니다.
- **서비스 상태**: `/agy-review-agent`와 `/agy-deepagent`는 Antigravity 원문에서도 실험 기능입니다. DSH의 `/` 메뉴 입력 트리거(`inputTriggers`)와 기본 `/plan`·`/goal` 명령에 의존하므로 DSH 또는 Antigravity CLI 버전이 바뀌면 동작을 다시 확인해야 합니다.
- **비용**: 플러그인 자체는 무료입니다. 다만 `/agy-boost`·`/agy-teamwork`·`/agy-deepagent` 등은 서브에이전트와 여러 턴의 모델 호출을 유발하므로 모델 토큰 비용이 많이 발생할 수 있습니다.
- **개인정보·저장**: 플러그인 Host(`index.js`)는 파일 시스템이나 네트워크에 접근하지 않으며 별도 데이터를 저장하지 않습니다. `/agy-teamwork` 실행 시 지시문이 안내하는 임시 상태 폴더는 `~/.dsh/scratch/teamwork/<run_id>/.agents/teamwork/`이며, 조립된 메시지는 대화 중인 LLM 공급자로 전송됩니다.
- **지역·언어**: 지역 제한은 없습니다. `/` 메뉴 제목·설명·오류 문구는 9개 DSH 지원 언어를 따르며 한국어·영어·중국어·일본어 검색 낱말을 인식하지만, 실제 AI에게 전달되는 지시문 본문은 Antigravity 영어 원문 그대로입니다.
- **네트워크**: 메뉴 표시와 `POST /api/dsh-agy-commands/prepare` 문구 조립은 로컬에서 동작하지만, 명령을 전송해 AI 응답을 받으려면 DSH에 연결된 모델 공급자용 인터넷 연결이 필요합니다.

## 끄기·지우기

- 잠시 끄기: DSH 플러그인 화면에서 이 카드를 끕니다.
- 지우기: `./install.sh --remove` 또는 플러그인 화면에서 **제거**를 누릅니다. 별도 데이터 폴더를 남기지 않습니다.
