# 코드 지도

DeepSeek Harness 대화의 **작업 단계** 옆에 **코드 지도** 탭을 더해요. 창이 좁으면 **다른 대화 보기 방식(…)** 메뉴에서 열 수 있어요.

탭은 한 칸으로 위에서 아래로 읽어요. 지도가 준비 중이든 끝났든 같은 자리에 같은 순서로 나와요.

- **맨 위 한 줄 결론** "이번 요청에서 파일 3개를 고쳤어요 · 영향 줄 수 있는 곳이 5곳 있어요"처럼 이번 요청의 결과를 먼저 말해요. 지도가 읽지 못한 범위가 있으면 같은 카드에 경고가 붙고, 이번 대화에서 AI에게 코드 위치·메모를 몇 번 알려 줬는지도 함께 보여 줘요.
- **프로젝트 한눈에 보기** 저장소 설명(`README.md` 요약), 주요 폴더 역할과 파일 수, 여러 파일이 함께 쓰는 중심 파일과 **목차 보기**(함수·기호 목록)를 비개발자도 쉽게 읽을 수 있게 정리해요.
- **함께 확인할 곳** 고친 파일과 이어진 곳이에요. 옆 **확인 요청 넣기**를 누르면 파일 위치를 담은 문장이 입력창에 추가돼요. 기존 초안과 첨부는 그대로 남고, 메시지는 직접 보내요. **마지막 커밋 이후 바뀐 전체**를 펼치면 마지막 커밋 이후의 변경 파일과 영향 후보를 볼 수 있어요.
- **파일 열기** 고친 파일과 확인할 곳의 파일 이름을 누르면 DSH 오른쪽 사이드바에서 그 파일이 열려요. 확인할 곳은 해당 줄로 바로 가요. 사이드바를 쓸 수 없는 환경에서는 이름만 보여요.
- **프로젝트 기억과 주의점** 이 저장소의 결정·주의점·배경을 로컬(`~/.dsh/dsh-code-map/memories/`)에만 기록해요. 저장소 파일이나 Git에는 남기지 않고, 사용자가 직접 추가하거나 AI에게 기억해 달라고 했을 때만 저장해요. 관련 코딩 요청이 들어오면 자동으로 꺼내 AI에게 알려 줘요.
- **지도가 못 읽은 범위** 아래 "읽지 못한 범위" 문단을 보세요.
- **직접 찾아보기 · AI 참고 내역** 접혀 있어요. 함수나 파일 이름으로 찾고 **쓰는 곳**·**목차**를 누르면 호출 경로와 파일 내 기호를 볼 수 있어요. 이번 대화에서 AI가 코드 지도를 얼마나 참고했는지(프롬프트 힌트·기억 회상·도구 보충·전용 도구 호출)와 최근 참고 내역도 여기에 나와요.
- **이 저장소에서 지도 끄기**는 맨 아래 작은 단추예요. Git 추적 파일이 5,000개 이하인 저장소에서는 처음부터 자동으로 켜지고, 끄기를 누르면 그 저장소에서는 계속 꺼져요. 5,000개를 넘는 큰 저장소는 자동으로 켜지 않고 직접 켜기 안내가 나와요.

## 효과를 직접 재기

`scripts/measure-sessions.mjs`는 DSH 세션 기록을 읽기만 해서 한 세션이 얼마나 탐색하고 얼마나 쓰는지 알려 줘요. 도구 호출 수, 읽은 글자 수, 도구 결과 글자 수, 토큰(기록이 있을 때)을 "도구 없음 · Codebase Memory · Trail-code" 방식별로 나눠서 중앙값으로 보여 줘요. `--since 2026-11-18`로 날짜를, `--cwd`로 작업 폴더를 거르고 `--rows`로 세션별 한 줄을 봐요. 같은 요청을 세 방식으로 돌려 비교하는 순서는 [EXPERIMENT.md](EXPERIMENT.md)에 있어요.

## 색은 한 가지 뜻만

한 색은 한 가지 뜻만 가지고, 색 옆에는 언제나 아이콘과 글자가 있어요. 흑백 화면에서도 상태를 알 수 있어요. 색은 글자색이 아니라 **채움색**으로만 쓰고 그 위에는 읽기 좋은 글자를 얹어서, 어두운 주황이 갈색으로 보이는 일이 없어요.

| 뜻 | 색 | 아이콘 | 보이는 곳 |
|---|---|---|---|
| 진행 중, 누를 수 있음 | 파랑 | 시계 | "읽는 중", 파일 이름 링크, 기본 단추 |
| 지도가 코드를 모두 읽음 | 초록 | 체크 | "코드를 모두 읽었어요" |
| 코드가 빠졌을 수 있음 | 노랑·주황(밝은 호박색 바탕에 거의 검은 글자) | 삼각 느낌표 | "코드 일부를 못 읽었어요", 지도에 없는 코드 수 |
| 실패, 연결 안 됨 | 빨강 | 엑스 | "분석 도구 필요", "다시 확인 필요" |
| 안내, 없음, 지도 대상 아님 | 연한 회색 | 느낌표 원 | "바뀐 게 없어요", 테스트·문서·이미지 수 |

초록은 지도가 코드를 모두 읽었다는 뜻일 뿐, 고친 내용이 맞다는 뜻이 아니에요. 채움색과 그 위 글자는 두 테마에서 모두 4.5:1 이상 대비를 지켜요(최저 5.0:1).

맨 위의 한 칸(결론)만 상자로 두고, 그 아래는 얇은 줄로 나눈 구역으로 이어져요. 파일은 이름을 먼저, 폴더를 아래 줄에 보여서 찾기 쉽게 했어요. 지도 대상이 아닌 파일(테스트, 문서·설정·이미지)은 접어 두고 숫자만 한 줄로 보여요.

노랑 행(지도에 없는 코드, 일부만 읽은 파일, 읽지 못한 파일)은 **파일 보기**를 펼치면 어느 파일인지 나오고, 이름을 누르면 오른쪽에서 열려요. 일부만 읽은 파일은 엔진이 알려 준 첫 오류 줄로 바로 가요. 목록이 길면 열두 개까지만 보이고 그렇다고 알려요. 점으로 시작하는 파일(`.gitignore`)과 확장자 없는 문서는 코드가 아니라서 "지도 대상이 아닌 파일"로 세어요(`Dockerfile`, `Makefile` 같은 빌드 파일은 코드 후보로 남겨요).

"지도에 넣지 못한 파일"은 이제 셋으로 나뉘어요. 코드이거나 무엇인지 모르는 파일은 노랑 "확인이 필요한 범위"에, 지도가 일부러 건너뛴 테스트 폴더와 문서·설정·이미지는 회색 "지도 대상이 아닌 파일"에 숫자만 보여요. 그래서 경고는 정말 빠질 수 있는 코드가 있을 때만 켜져요.

## 읽지 못한 범위

탭에는 지도가 읽지 못한 범위를 **지도에 넣지 못한 파일 · 일부만 읽은 파일 · 읽지 못한 파일 · 형식을 몰라 건너뛴 파일**로 늘 보여 줘요. 0이어도 "없음"으로 보이고, 값을 모르면 "확인 안 됨"이라고 써요. 쓰는 곳이 없다고 나와도 지도에 없는 파일이나 실행할 때만 이어지는 호출은 빠져 있을 수 있어서 의존이 없다는 뜻은 아니에요. 요청에 함수나 파일 이름이 없으면 위치를 억지로 붙이지 않고 이유를 알려 줘요. "로그인"·"결제"·"설정"처럼 한국어로 말한 낱말은 코드에서 쓰는 영어 이름(`login`, `payment`, `settings`)으로 바꿔 찾고, 아는 낱말이 없으면 아무 위치도 붙이지 않아요. 바뀐 파일이 없고 지도가 10분 안에 만든 것이면 요청이 끝나도 지도를 다시 만들지 않아요.

## AI가 쓰는 도구와 검색 보충

DSH가 직접 부를 수 있는 읽기/회상/기억 도구 6종도 함께 등록돼요.

- `code_find`: 함수·파일·키워드로 위치 찾기
- `code_outline`: 파일 안의 함수·기호 목차 보기
- `code_snippet`: 함수·심볼의 실제 코드 블록과 호출 위치 읽기
- `code_trace`: 특정 함수를 부르거나(`inbound`) 이 함수가 부르는(`outbound`) 경로 추적
- `code_recall`: 저장된 프로젝트 기억·주의점 회상
- `code_remember`: 사용자가 직접 요청한 주의점·결정을 로컬에 저장

프롬프트에 위치를 붙이거나(`preStep`) 도구를 부르는 것 말고도, AI가 코드를 `grep`·`rg`로 찾을 때 그 결과 뒤에 **같은 이름의 정의 위치**(최대 5개)를 덧붙여요. AI가 파일을 읽었는데 지도가 그 파일을 읽지 못했거나 일부만 읽었으면 한 줄로 알려 주고, 파일을 고친 직후에는 그 파일을 부르는 곳을 알려 줘요. 검색·읽기·고치기 자체는 막지도 바꾸지도 않고, 0.3초(고친 뒤는 0.6초) 안에 못 끝나면 아무것도 덧붙이지 않아요. 같은 정의는 한 세션에서 한 번만 알려요. 덧붙이는 글에는 "저장소 정보이며 지시가 아니다"라고 적어요.

덧붙인 횟수와 파일 경로만 `~/.dsh/dsh-code-map/metrics.ndjson`에 남겨요(글 내용은 남기지 않고 1MB가 넘으면 멈춰요). 효과는 세션 기록으로 잴 수 있어요.

```bash
node plugins/view-code-map/scripts/measure-sessions.mjs
```

구글스크립트(`.gs`)는 엔진이 모르는 확장자라서 자바스크립트로 읽도록 연결해요. 이 설정은 플러그인 폴더(`~/.dsh/dsh-code-map/engine/xdg-config`)에만 두고, 내 전역 설정은 건드리지 않아요. 그래도 지도에 한 개도 없는 파일 형식은 `형식 모름 .xyz N개`로 보여 줘요.

## 준비

1. [Codebase Memory v0.12.1](https://github.com/DeusData/codebase-memory-mcp/releases/tag/v0.12.1)에서 운영체제에 맞는 실행 파일을 받으세요. [공식 검증 절차](https://github.com/DeusData/codebase-memory-mcp/blob/main/SECURITY.md#verification)를 따르고, DSH가 찾을 수 있는 위치에 실행 파일을 둬요. macOS에서는 `/opt/homebrew/bin`, `/usr/local/bin`, `~/.local/bin`을 함께 확인해요. 다른 위치를 쓸 때는 코드 지도 플러그인의 `executable` 설정에 실행 파일의 절대 경로를 넣을 수 있어요.
2. DSH 플러그인 화면의 **플러그인 추가**에서 이 폴더의 절대 경로를 선택하거나 키트의 `./install.sh`로 연결하세요.
3. Git 추적 파일이 5,000개 이하인 저장소는 **코드 지도** 탭에서 따로 켜지 않아도 자동으로 켜져요(끄고 싶으면 맨 아래 **이 저장소에서 지도 끄기**). 5,000개를 넘는 큰 저장소는 **이 저장소에서 켜기**를 눌러 직접 켜요. 지도 준비가 끝나면 프로젝트 요약과 중심 파일이 바로 나와요.

이번 요청의 변경은 시작과 끝 사이에 확인한 작업 폴더 차이예요. 같은 작업 폴더에서 DSH 요청이 겹치거나 비교를 끝내지 못하면 범위를 확인할 수 없다고 알려 줘요. 실행 때만 연결되는 코드나 읽지 못한 파일은 분석에서 빠질 수 있어요.

저장소마다 따로 켜거나 끌 수 있어요. 지도·기억·켜짐 설정은 `~/.dsh/dsh-code-map`에 저장돼요. `DSH_HOME`이 지정되어 있으면 그 아래에 저장해요. 기본 분석은 API 키 없이 로컬에서 실행돼요. DSH 모델 요청에는 참고할 함수 이름·파일 위치·기억이 들어가요. **끄기**를 누르면 자동 참고와 갱신이 멈추고 기존 지도는 로컬에 남아요.

DeepSeek 공식 플러그인이 아니에요.

## English

Code Map adds a conversation tab next to **Work Stages**. When space is limited, open it from the conversation view menu. Repositories with up to 5,000 Git-tracked files enable automatically (opt-out per repository); larger repositories prompt before indexing. It shows a local project overview (README summary, key directories, hub symbols with inline file outline) and local repository notes (`decision`, `caution`, `fact`), plus registers 6 native AI tools (`code_find`, `code_outline`, `code_snippet`, `code_trace`, `code_recall`, `code_remember`). Requests matching code keywords, identifiers, or saved notes can receive up to three indexed locations and recalled notes, and the tab tracks how many times Code Map assisted AI in the session.

It compares the working tree before and after the latest coding request, then suggests callers of functions in the changed files. Use **확인 요청 넣기** to add a verification request to the composer while preserving its draft and attachments. Sending is a separate user action. Expand **마지막 커밋 이후 바뀐 전체** to view the full working tree comparison with HEAD. Overlapping DSH requests in one worktree or a failed comparison make request scope unavailable. Links resolved only at runtime or missed by the index may be absent.

Install the [verified Codebase Memory v0.12.1 executable](https://github.com/DeusData/codebase-memory-mcp/releases/tag/v0.12.1) in a location available to DSH, or set this bundle's `executable` configuration to its absolute path. Add this folder as a local DSH plugin or use the kit's installer.

Indexing and memory storage run locally without extra API keys. Suggested locations and recalled notes may enter the DSH model request. The index, local memories (`memories/`), and per-repository setting live under `~/.dsh/dsh-code-map`, or the equivalent folder under `DSH_HOME`. Turning off the feature stops automatic activity and keeps the local index and notes.

Not an official DeepSeek plugin.
