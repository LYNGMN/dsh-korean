# Antigravity 명령 플러그인 지침

키트 루트 `AGENTS.md`와 함께 따릅니다.

## 지킬 것

- 지시문 글 자체가 Google Antigravity가 쓴 원문이어야 합니다. 원문은 `prompts.js`의 `GOOGLE`에 실행 파일에 든 그대로(`%s` 칸 포함) 두고, 줄이거나 고쳐 쓰거나 제목·꼬리표를 덧붙이지 않습니다. DSH에 없는 도구·전달 방식만 `adapt`로 그 자리를 `(DSH: …)`로 바꾸거나, Boost처럼 앞머리 `(DSH: …)` 안내에 대응을 적습니다. 바꾼 목록은 `README.md`의 "Google 원문과 다른 점" 표에 둡니다. — 2026-12-02 사용자 — 지키는 방법: `test/google-fidelity.test.js`, `test/plugin.test.js`
- 계획·목표를 돌리는 장치는 DeepSeek 기본 `/plan`·`/goal`이 그대로 맡습니다. 이 플러그인은 Google 지시문 글만 얹고, 멈춤 훅·산출물 폴더 같은 Antigravity 장치를 따로 만들지 않습니다. — 2026-12-02 사용자
- 원문은 설치된 Antigravity CLI(`~/.antigravity/antigravity/bin/agy`)를 UTF-8로 읽어 뽑습니다. `strings`는 `—`·`→`·빈 줄을 깨뜨리므로 쓰지 않습니다. 판이 바뀌면 원문 대조 시험을 돌리고, 실패한 조각만 다시 뽑아 `prompts.js` 머리의 판 번호를 고칩니다.
- Antigravity의 지시 글이 있는 명령은 모두 옮깁니다: plan, goal, grill-me, boost, teamwork, learn, debug, review-agent, deepagent(1.5.21 기준). 지시 글 없이 Antigravity 장치를 켜기만 하는 명령(`/schedule`, `/browser`, 화면 좌표 브라우저, macOS 앱 조작, `/compact`, `/swarm`)과 Antigravity 사용법 안내 스킬은 옮기지 않습니다. — 2026-12-02 사용자("넷 다 넣기")
- `/agy-teamwork`는 본 대화가 맡는 핵심 역할(`<TEAMWORK>` 안내, PROJECT SENTINEL, teamwork_interviewer, 일반 경로 teamwork_orchestrator)만 원문으로 넣습니다. 원문은 절 단위로 넣거나 빼고, 절 안 글은 고치지 않습니다. 전문가 에이전트 지시문과 다른 경로는 넣지 않습니다. — 2026-12-02 사용자 선택("핵심 역할만 원문으로")

## 작업하며 배운 것

- Antigravity 1.5.21의 Teamwork는 감시자가 조정자 아홉 종류(일반·SWE·문서·Lean·증명·최적화·의존성·파이프라인·옛 판)로 나눠 보내고, 감시자 원문만 80KB, 인터뷰어가 44KB입니다. 한 메시지에 통째로 넣을 수 없습니다. — 처음 2026-12-02
- Antigravity 숨은 서브에이전트(review-agent·deepagent)는 원문 `<SUBAGENT>` 지시를 그대로 두고, 바로 뒤 `(DSH: …)` 안내로 `subagent`에 원문 지시문을 넘기게 옮깁니다. 자기 서브에이전트를 부르지 않는 에이전트라 깊이 1로 충분합니다. — 처음 2026-12-02
- `/learn`의 `%s` 칸에는 Antigravity가 "Check the `%s` skill in the skills section …" 문장(또 `%s` 칸이 있음)을 채웁니다. 두 문장이 실행 파일에 따로 들어 있습니다. — 처음 2026-12-02
- DSH 서브에이전트는 기본 깊이 1이라 자기 서브에이전트를 부를 수 없습니다. Antigravity의 조정자 에이전트(DeepCoder·DeepInvestigator·Teamwork)는 본 대화가 맡게 옮깁니다. — 처음 2026-12-02 — 지키는 방법: `prompts.js`의 `(DSH: …)` 문구
