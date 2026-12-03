# 승인 규칙

DSH가 도구 실행 전에 띄우는 승인 창을 줄이고, 한 번 허용한 종류의 명령과 읽기 전용 조회를 묻지 않고 통과시키는 플러그인입니다. 이 기기의 DSH 승인 흐름과 로컬 규칙 파일만 사용하므로 별도 계정이나 키가 필요 없습니다.

DeepSeek 공식 플러그인이 아니에요.

## 어떻게 쓰나요

1. DSH 플러그인 화면에서 **승인 규칙**을 켭니다.
2. 읽기 전용 조회(`git status`, `git diff`, `gh pr view`, `gh api` GET 등)는 별도 조작 없이 자동으로 통과합니다.
3. `bash` 승인 창이 떴을 때 버튼 위의 저장 예정 규칙을 확인하고 **항상 허용**을 누르면, 이번 호출을 허용하면서 같은 앞부분으로 시작하는 명령을 규칙에 추가합니다.
4. `/` 메뉴에서 **승인 규칙**(`/allow`)을 쓰거나 직접 입력해 규칙을 관리합니다.
5. 필요에 따라 입력창 접근 모드 메뉴에서 **바이브 코딩**(`/permission vibe-coding`) 또는 **위험만 묻기**(`/permission ask-risky`)를 고릅니다.

자주 쓰는 명령 예:

- `/allow` — 저장한 규칙과 최근에 물어본 명령(최대 10건) 보기
- `/allow last` — 방금 직접 허용한 명령을 모든 폴더 규칙으로 저장
- `/allow last here` — 방금 직접 허용한 명령을 실행한 폴더 안으로 한정해 저장
- `/allow add npm test` — `npm test` 규칙 직접 추가
- `/allow remove 1` — 1번 규칙 삭제
- `/allow off` · `/allow on` — 규칙과 읽기 전용 기본 묶음을 함께 일시 중지·재개

## 할 수 있는 것

| 하는 일 | 내용 | 도구·명령 |
|---|---|---|
| 읽기 전용 기본 묶음 | `git fetch/status/log/diff/show/rev-parse/ls-files/blame/describe/shortlog`, 읽기 전용 `git branch`/`git remote -v`, `gh` 조회 명령, GET `gh api`, `curlHosts`(기본 `api.github.com`)로의 HTTPS `curl` GET을 묻지 않고 통과시킵니다. | `readOnlyPreset: true` |
| 계속 허용 규칙 | `bash` 승인 창의 **항상 허용** 버튼이나 `/allow last`, `/allow add`로 앞부분(`prefix`) 규칙을 저장해 재확인을 건너뜁니다. | **항상 허용** 버튼, `/allow` |
| 바이브 코딩 권한 | 프로젝트 안 편집·패키지 설치·로컬 빌드/캐시 폴더(`dist`, `.next`, `build`, `coverage`, `node_modules/.cache` 등) 정리·작업 공간 상대 경로 `chmod +x`/`755`·상대 경로 heredoc 파일 쓰기·읽기 전용 MCP를 바로 실행하고, 프로젝트 밖 수정·위험 명령·비밀값·쓰기 MCP만 묻습니다. | **바이브 코딩** (`/permission vibe-coding`) |
| 위험만 묻기 권한 | 모델 자동 검토 없이 전체 접근으로 실행하되 항상 묻는 목록과 보호된 MCP 호출만 승인 창을 띄웁니다. | **위험만 묻기** (`/permission ask-risky`) |
| 스킬 폴더 권한 | `~/.gstack`, `~/.impeccable`, `~/.agents`, `~/.dsh/skills` 및 심볼릭 링크가 가리키는 실제 `skills` 폴더 쓰기를 허용하고, `~/.dsh/plugins`, `~/.claude/skills`, `~/.codex/skills` 등의 읽기 전용 도구·명령을 통과시킵니다. | `skillFolders`, `skillReadPreset` |
| MCP 보호 및 허용 | 사용자 프로필/`mcp-manager`에 설치된 MCP(`allowInstalledMcp`)와 지정 목록(`trustedMcpServers`)은 통과시키고, 미등록 MCP는 설정(`guardMcpTools`)에 따라 묻습니다. | `guardMcpTools`, `allowInstalledMcp` |
| 승인 창 번역 | 자동 검토 거부 안내와 샌드박스 권한 상승 안내 문구에 한국어 등 9개 언어 번역을 더합니다. | 자동 적용 |

이 플러그인은 저장한 규칙과 일시 중지 상태만 `~/.dsh/dsh-approval-rules/rules.json`에 기록하며, 항상 묻는 목록의 명령을 자동으로 통과시키거나(`allowDangerRules: false` 기본값) 호출을 임의로 거부(`rejected`)하지 않습니다.

## 항상 묻는 목록

아래 항목은 규칙이 저장되어 있어도 `allowDangerRules: false`(기본값)일 때 항상 승인 창이 뜹니다.

| 종류 | 예 |
|---|---|
| 삭제·시스템 변경 | `rm`, `rmdir`, `sudo`, `chmod`, `chown`, `kill`, `find -delete`, `git clean`, `git reset --hard`, `git branch -d/-D` |
| Push | 강제 Push, `main`·`master` 대상 Push, 대상 브랜치가 없는 `git push` |
| 병합·배포 | `gh pr merge`, `wrangler deploy/publish/delete/rollback`, `clasp push/deploy/undeploy`, `npm publish` |
| 비밀값 | `.env`(예시 파일 `.env.example` 등 제외)·`.credentials`·SSH 키(`.ssh/`, `.pem`, `.p12`)·`.npmrc`·`.netrc` 접근, `secret put/set`, `gh secret`, `gh auth` |
| 외부 쓰기 | `curl`/`wget`의 `-d`·`-X`·`-F`·`-T`·`--data`·`--post-data` 등, 쓰기성 `gh api` |
| 간접 실행 | `bash -c`, `sh`, `eval`, `exec`, `xargs`, `env`, 선행 `변수=값`, 인라인 `node -e`·`python3 -c` |

## 제한 사항

- **수량·크기**: 한 규칙의 접두사(`prefix`)는 최대 8단어, 단어당 최대 120자까지 저장됩니다. 실행 중 기억하는 대기 호출은 최대 300건(`MAX_CALLS`), `/allow`에 표시되는 최근 기록은 최대 10건(`MAX_RECENT`)입니다.
- **호출 제한**: 해당 없음. 외부 서비스를 호출하지 않고 로컬 승인 훅(`tools/pre-execute`, `approval/request`)과 디스크 규칙만 평가합니다. 스킬 폴더 캐시는 15초, 설치된 MCP 서버 목록 캐시는 10초마다 디스크를 다시 읽습니다.
- **로그인·권한**: 별도 계정이나 API 키가 필요 없습니다. 규칙 저장 파일은 소유자 전용 권한(폴더 `0700`, 파일 `0600`)으로 관리되며, 승인자가 없는 헤드리스(`headless`) 프로필에서는 동작하지 않습니다.
- **데이터 시점**: `/allow`로 추가·삭제·중지한 규칙은 즉시 반영됩니다. 디스크의 스킬 폴더와 프로필 MCP 목록은 각각 최대 15초·10초 간격으로 최신 상태를 반영합니다.
- **안 되는 기능**: 명령어 치환(`$(...)`), 백틱(`` ` ``), 파일 리다이렉션(`>`), 백그라운드(`&`), here-doc(`<`), 괄호 묶음처럼 안전하게 분해할 수 없는 명령과 항상 묻는 목록의 명령은 규칙으로 저장되거나 자동 통과되지 않습니다. 여러 명령을 `&&`·`;`·`|`로 연결하면 모든 조각이 규칙에 맞아야 통과합니다. **항상 허용** 버튼은 `bash` 승인 카드에만 표시되며 다른 도구 승인에는 나오지 않습니다. 새 세션을 여는 첫 화면에서 프리셋을 고르면 기본 권한으로 열릴 수 있으므로 세션이 열린 뒤 접근 모드 메뉴에서 선택해야 합니다.
- **서비스 상태**: DSH의 내부 UI 슬롯(`conversation.composer`, `conversation.approval.card`)과 `cordis.patch.yml`의 권한 `presets` 전체 덮어쓰기에 의존하므로, DSH 업데이트 이후에는 버튼과 프리셋 아이콘 동작을 다시 확인해야 합니다.
- **비용**: 들지 않습니다. 유료 API나 키를 쓰지 않으며, **바이브 코딩**과 **위험만 묻기**는 모델 자동 검토를 건너뛰어 검토용 토큰 비용이 발생하지 않습니다.
- **개인정보·저장**: 외부로 데이터를 전송하지 않습니다. 저장된 규칙과 일시 중지 상태는 `~/.dsh/dsh-approval-rules/rules.json`(또는 `$DSH_HOME/dsh-approval-rules/rules.json`)에, 메뉴 방패 아이콘 윤곽 캐시는 브라우저 `localStorage`(`dsh-approval-rules:shield`)에 보관됩니다.
- **지역·언어**: 지역 제한은 없습니다. `/allow` 명령 출력, 승인 카드 안내, 프리셋 이름·설명은 9개 DSH 지원 언어(`ko`, `en`, `zh`, `ja`, `es`, `fr`, `de`, `ru`, `pt`)를 따릅니다.
- **네트워크**: 필요 없습니다. 오프라인 환경에서도 규칙 평가, `/allow`, 권한 프리셋 보호가 동작합니다.

## 설정

`cordis.patch.yml`에서 아래 항목을 조정할 수 있습니다.

| 키 | 기본값 | 뜻 |
|---|---|---|
| `enabled` | `true` | `false`면 플러그인이 동작하지 않음 |
| `readOnlyPreset` | `true` | 읽기 전용 기본 묶음 사용 여부 |
| `curlHosts` | `['api.github.com']` | HTTPS `curl` GET을 통과시킬 호스트 목록 |
| `alwaysButton` | `true` | `bash` 승인 창에 **항상 허용** 버튼 추가 |
| `presetIcon` | `true` | 권한 메뉴의 **바이브 코딩**·**위험만 묻기** 아이콘 표시 |
| `skillFolders` | `true` | 스킬 쓰기 폴더 자동 허용 |
| `skillReadPreset` | `true` | 스킬·플러그인 폴더의 읽기 전용 조회 통과 |
| `workspaceBoundary` | `true` | **바이브 코딩**에서 작업 공간 밖 쓰기 확인 |
| `extraWritableRoots` | `[]` | **바이브 코딩**에서 추가로 쓰기를 허용할 폴더 목록 |
| `guardMcpTools` | `true` | **위험만 묻기**의 미등록 MCP 확인(`true`, `'write-only'`, `false`) |
| `allowInstalledMcp` | `true` | 사용자 설치·프로필 MCP 서버 자동 통과 |
| `trustedMcpServers` | `[]` | 항상 통과시킬 MCP 서버 이름 목록 |
| `allowDangerRules` | `false` | `true`면 항상 묻는 목록도 저장 규칙으로 통과(비권장) |

## 끄기·지우기

- 잠시 끄기: DSH 플러그인 화면에서 이 카드를 끄거나 `/allow off`를 실행합니다.
- 지우기: `./install.sh --remove` 또는 플러그인 화면에서 **제거**를 누릅니다. 저장된 규칙 파일(`~/.dsh/dsh-approval-rules/rules.json`)은 남으므로 필요 없으면 직접 삭제합니다.
