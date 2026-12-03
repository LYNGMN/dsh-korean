# 한국어 DSH 키트 작업 지침

DeepSeek Harness(DSH) 플러그인을 모은 키트입니다. 구조는 [docs/architecture.md](docs/architecture.md)를 따르고, 플러그인 폴더에 `AGENTS.md`가 있으면 그 플러그인을 고칠 때 함께 따릅니다. 같은 주제에서 플러그인 지침과 다르면 플러그인 지침이 우선합니다.

## 지킬 것

- `/Applications/DeepSeek Harness.app` 안의 파일은 읽기만 합니다.
- 플러그인 이름은 `@dsh-korean/<폴더>`, `author`는 `이영민 (https://github.com/LYNGMN)`, `repository.directory`는 `plugins/<폴더>`입니다. `cordis.patch.yml`의 플러그인 `id`와 데이터 폴더 이름은 처음 정한 그대로 둡니다(사용자 설정이 id로 저장됨).
- 만든이는 사람 이름 자리면 `이영민`, 핸들·브랜드 자리면 대문자 `LYNGMN`으로 씁니다. 패키지 이름 앞부분은 GitHub 단체와 같은 `@dsh-korean`이고(2026-12-03 사용자, 저장소는 `github.com/dsh-korean`), 만든이를 소문자 `@lyngmn`으로 쓰지 않습니다. LICENSE는 `Copyright (c) 2026 이영민`이고, README 끝 "제작자" 절(영어 "Maker")과 플러그인 상세 화면 맨 아래 제작자 구역에는 이름과 GitHub·X·Bluesky 세 곳만 둡니다. 이름은 화면 언어를 따릅니다: 한국어 `이영민 (李榮敏)`, 영어 `Youngmin Lee (이영민)`, 중국어 간체 `李荣敏 (이영민)`, 번체 `李榮敏 (이영민)`, 일본어 `李栄敏 (이영민)`. 한국어가 아닌 곳에는 반드시 한글 본명을 괄호에 둡니다. 구역 제목은 제작자·Maker·开发者·開發者·制作者입니다(2026-12-03 사용자). 커뮤니티(Discord 등)는 제작자 개인 것이 아니므로 제작자에 넣지 않고, GitHub 단체 설명은 손대지 않습니다. 대신 제작자 바로 위에 **DSH Korean** 절·구역을 두고(제목은 모든 언어에서 `DSH Korean`) GitHub 단체 `@dsh-korean`(https://github.com/dsh-korean)과 Discord 줄을 둡니다. Discord는 열리기 전까지 주소 없이 빈 칸으로 두고 "준비 중" 같은 자리 표시 글은 쓰지 않습니다(2026-12-03 사용자). 키트 플러그인의 상세 화면 구역은 언어팩(`plugins/korean/src/maker.js`)이 그리고, 외부 서비스 저장소(`dsh-app-*`)는 자기 `client.js`가 자기 패키지 화면에만 그립니다. 패키지 화면(`subject.kind` `bundle`)과 구성 요소 줄 화면(`row`) 모두에 그립니다. — 2026-12-03 사용자 — 지키는 방법: `test/plugin-card.test.mjs`의 `author` 검사, `plugins/korean/test/maker.test.mjs`
- 폴더(영어 핸들)는 비슷한 종류끼리 앞에 종류를 붙입니다: `view-`(대화 보기 탭), `render-`(답·파일 미리 보기 그리기), `input-`(입력창), `commands-`(`/` 메뉴 명령 묶음), `workspace-`(작업 공간 메뉴), 외부 서비스는 따로 저장소의 `app-`. 혼자인 종류는 붙이지 않습니다. 카드 제목(`meta.title`)에는 종류를 붙이지 않고 핸들 뒷부분과 같은 단어로 씁니다(영어는 단어마다 대문자). 같은 플러그인은 카드·README 표·플러그인 README 첫 제목에서 같은 이름으로 부르고, 한국어 용어는 한국어 언어팩 `glossary.json`을 따릅니다(작업 공간, 미리 보기, 코드 블록). 이름을 바꾸면 `install.sh`의 `previous_folders`에 옛 폴더를 적습니다. — 2026-12-03 사용자 — 지키는 방법: `test/plugin-card.test.mjs`, `test/install.test.mjs`
- 플러그인 카드에는 아이콘과 한국어 설명을 꼭 넣습니다. 아이콘은 Lucide 아이콘을 36칸 SVG로 옮겨 DSH 파란색 그라데이션(`#3D94EE`→`#3F77D8`)으로 칠하고, 외부 서비스를 잇는 플러그인은 그 서비스의 공식 로고를 씁니다. 한국어 언어팩만 예외로 고딕체 한글 "한"(Pretendard SemiBold 윤곽을 경로로 옮김, OFL-1.1)을 씁니다. 직접 그린 획은 어색하다는 사용자 판단입니다(2026-11-18). "가"보다 한국어·한글의 첫 글자인 "한"이 맞다는 사용자 판단입니다(2026-12-03). 작업 단계(`view-stages`)도 예외로 Git 공식 로고의 마름모 마크(Jason Long, CC BY 3.0)를 씁니다. 다루는 도구가 Git이라는 사용자 판단입니다. 모양만 빌리고 다른 아이콘처럼 배경을 칠하지 않습니다. 마름모는 2px 테두리로 두고, 로고에서 하얗게 빠진 가지(점·선)를 DSH 파란색 그라데이션으로 채웁니다(2026-12-03 사용자). Antigravity 명령(`commands-agy`)도 예외로 Antigravity 로고(lobe-icons, MIT) 모양만 빌려 DSH 파란색 그라데이션으로 칠합니다(2026-12-03 사용자). 출처는 SVG 주석에 남깁니다. 보이는 크기는 √(√(빈틈을 메운 넓이×잉크 폭·높이)×가장 긴 쪽)으로 재어 19.96px(Lucide 원본 중앙값)의 ±1.5%에 맞추고, 채운 로고는 그 0.97로 둡니다. 잉크는 어느 방향이든 22px 안(48px 칸 여백 13px 이상), 눈에 보이는 중심은 0.5px 안에 두고, 키우거나 줄이면 선 굵기를 배율로 나눠 같게 보이게 합니다(2026-12-03 사용자). 그라데이션 id는 `dsh-<폴더>-icon`입니다. 제목·설명은 `locale/ko.json`(`meta.title`, `meta.description`, 해요체)과 `locale/en.json`에 두고 `exports`에 `./icon`, `./locale/*.json`을 엽니다. — 2026-11-14 사용자 — 지키는 방법: `test/plugin-card.test.mjs`
- 카드 설명은 끝에 같은 꼴의 한 문장으로 공식 플러그인이 아님을 밝힙니다. 이 문장은 본문과 빈 줄 하나(`\n\n`)를 두고 씁니다(2026-12-03 사용자). 한국어는 "DeepSeek 공식 플러그인이 아니에요.", 영어는 "Not an official DeepSeek plugin."입니다. 다른 플랫폼(외부 서비스·제품)을 함께 쓰고 그 이름이나 로고가 카드(제목·설명·아이콘)에 드러나면 그 이름을 DeepSeek 앞에 붙입니다. 예: "Exa·Brave·DeepSeek 공식 플러그인이 아니에요.", "Not an official Exa, Brave or DeepSeek plugin." 승인·허가·무관 같은 말을 덧붙이지 않고 이 한 문장으로 짧게 씁니다. 그런 플러그인은 `test/plugin-card.test.mjs`의 `PLATFORMS`에 이름을 더합니다. 상세 문서·README에도 같은 한국어 문장을 한 번 쓰되 맨 끝이 아니라 첫 소개 문단 바로 아래(첫 `##` 앞)에 둡니다. 맨 끝에 두면 제작자·라이선스 절에 붙은 말처럼 읽히기 때문입니다(2026-12-03 사용자). 영어 절이 있으면 그 절 첫 문단 아래에 영어 문장을 둡니다. 제작자 절의 표 머리는 `서비스 | 계정`(영어 `Service | Account`)이고 GitHub도 `@LYNGMN`으로 씁니다. `package.json` `description`은 영어 카드 설명의 빈 줄을 공백으로 바꾼 한 줄로 둡니다. — 2026-11-15·2026-12-03 사용자 — 지키는 방법: `test/plugin-card.test.mjs`
- 상세 설명(`meta.detail`이 가리키는 `docs/DETAIL.md`)은 [docs/plugin-detail-template.md](docs/plugin-detail-template.md) 양식을 따르고, 제한 사항 열 가지(수량·크기, 호출 제한, 로그인·권한, 데이터 시점, 안 되는 기능, 서비스 상태, 비용, 개인정보·저장, 지역·언어, 네트워크)를 하나도 빼지 않습니다. 해당이 없으면 그 까닭을 씁니다. — 2026-12-03 사용자 — 지키는 방법: `test/plugin-card.test.mjs`
- 승인·질문 답은 사람이 직접 누를 때만 보냅니다. 자동 승인 코드를 넣지 않습니다.
- API 키·토큰·쿠키는 로그·화면·저장소에 내보내지 않습니다.
- 새 npm 의존성은 그 플러그인 지침이 허락할 때만 들입니다. 플러그인 사이에 공용 코드 패키지를 만들지 않습니다.
- 화면 글자는 한국어 기본, `word-break: keep-all`, 입력창 16px 이상, 터치 대상 44px 이상입니다.
- DSH 프로필(`~/.dsh/profiles/*`)은 손으로 고치지 않습니다. 설치·제거는 사용자가 `install.sh`나 DSH 플러그인 화면으로 합니다.

## 새 플러그인 넣기

1. `plugins/<폴더>/`를 만들고 `package.json` 이름을 `@dsh-korean/<폴더>`로 둡니다. `test` 명령을 넣습니다.
2. `cordis.patch.yml`의 `name`과 화면 번들 `id`를 패키지 이름과 같게 둡니다.
3. 아이콘·`locale/ko.json`·`locale/en.json`을 넣습니다.
4. 상세 설명 `docs/DETAIL.md`를 [docs/plugin-detail-template.md](docs/plugin-detail-template.md) 양식대로 쓰고 `locale/*.json`의 `meta.detail`에 그 경로를 적습니다. 제한 사항 열 가지는 코드·README에서 확인한 사실로만 채웁니다.
5. 루트에서 `npm test`가 통과하는지 봅니다. `install.sh`는 `plugins/`를 스스로 훑으므로 고칠 것이 없습니다.
6. 루트 `README.md`의 표와 `CHANGELOG.md`에 한 줄씩 더합니다.

외부 서비스(멜론·블루스카이·X 등)를 잇는 플러그인은 키트에 넣지 않고 `~/Dev/dsh-app-<서비스>` 폴더(GitHub `dsh-korean/app-<서비스>`)에 패키지 `@dsh-korean/app-<서비스>`로 만듭니다. 카드·상세 설명 규칙은 이 문서와 같고, 상세 설명 검사는 그 저장소 시험에 둡니다. — 2026-12-03 사용자

이 플러그인의 이름(카드 제목 `meta.title`, README에서 카드를 부르는 이름)은 한국어 카드에서도 플랫폼이 스스로 쓰는 원래 표기로 둡니다(예: Bluesky, Melon). 옛 이름을 괄호로 덧붙일 때도 원래 표기로 씁니다(`X (Twitter)`, `X (트위터)` 아님). 설명·명령·`/` 메뉴 글자 같은 내용은 한국어 표기나 흔히 쓰는 말(블루스카이, 멜론, X(트위터))로 써도 됩니다. 플러그인 상세 화면의 구성 요소 줄은 플랫폼 이름만 두고, 플랫폼이 쓰는 특수 글자가 있으면 그것으로 씁니다(X는 `𝕏`, U+1D54F). — 2026-12-03 사용자 — 지키는 방법: 각 저장소 `test/card.test.js`의 제목 검사

## 자주 쓰는 명령

| 하는 일 | 명령 |
|---|---|
| 의존성 연결 | `npm install` |
| 전체 시험(키트 규칙 + 모든 플러그인) | `npm test` |
| 빌드(필요한 플러그인만) | `npm run build` |
| 한국어 번역 검사 | `npm run check` |
| 사본 맞추기(`view-stages`의 단계 규칙·Git 읽기를 고친 뒤, 커밋·PR 글쓰기 스킬 원본을 고친 뒤) | `npm run sync` |
| 설치 미리 보기 | `./install.sh --dry-run` |

## 작업·배포 흐름

1. 검토: 코드는 다른 세션이나 도구가 리뷰합니다. 화면은 사람이 실제 앱에서 봅니다.
2. 넓은 검사: 루트 `npm test`와 `npm run check`를 커밋 전에 한 번 돌립니다. 공개 저장소에는 시험이 없으므로 이 검사와 3번의 공개판 검사가 마지막 관문입니다.
3. 배포 실행기: 서버 배포는 없습니다. 개발 기록(이 지침, 시험, 설계 문서, 작업 브랜치)은 이 로컬 저장소에만 두고, GitHub 공개 저장소에는 설치에 필요한 공개판만 올립니다. `node scripts/build-public.mjs`(검사만) → `node scripts/build-public.mjs <공개 저장소 작업본>`이 파일을 고르고, 개인 경로·작업 메모·날짜 붙은 결정 메모·커뮤니티 자리 표시 글("준비 중")·깨진 링크가 하나라도 있으면 만들지 않습니다. 공개 저장소 작업본은 `.git`만 남기고 비운 뒤 만들고, 커밋 `v<버전>`과 Git 태그 `v<버전>`을 붙입니다. 사용자는 공개 저장소를 받아 `./install.sh`로 설치합니다. 공개판에 넣을 파일은 루트는 `scripts/build-public.mjs`의 `ROOT_FILES`, 플러그인은 각자 `package.json` `files`로 정합니다. `dsh-app-*`도 같은 이름의 스크립트로 같은 흐름을 따릅니다.
4. 병합·배포하는 사람: 사용자가 승인한 뒤에만 Push·병합·태그를 합니다.
5. 사용자 승인이 필요한 일: GitHub 저장소 만들기, Push, 태그, npm 공개 등록, `install.sh` 전체 재설치, Desktop 종료·재시작.
6. 빠른 로컬 테스트 반영(2026-11-25 사용자): 로컬 플러그인을 고치거나 새로 만들었을 때는 사용자가 바로 확인해 볼 수 있도록 `dsh plugin --profile desktop add link:<작업본 플러그인 경로>`로 `desktop` 프로필에 먼저 연결하고, `⌘Q` 재시작 안내를 함께 합니다.
7. 운영 확인: `./install.sh` 또는 작업본 연결 뒤 DSH 플러그인 화면에서 카드마다 아이콘·한국어 제목이 보이고 켜고 끌 수 있는지, 검색 키·예비 키 설정이 이어지는지, Desktop 로그에 오류가 없는지 봅니다.
8. 기록: 키트 전체 변경은 루트 `CHANGELOG.md`, 플러그인 변경은 그 플러그인 `CHANGELOG.md`에 적습니다(없으면 루트에).
9. 되돌리기: `./install.sh --remove` 또는 DSH 플러그인 화면에서 끄기·제거.

## 작업하며 배운 것

키트 전체에 맞는 교훈입니다. 한 플러그인에만 맞는 교훈은 그 플러그인 `AGENTS.md`에 둡니다.

- `dsh` 명령은 PATH에 없고 `/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh`에 있습니다. `dsh plugin --profile <이름> <pnpm 인자>`는 인자를 프로필 폴더의 pnpm에 넘깁니다. 로컬 폴더는 `link:<절대 경로>`로만 받고, `~/`로 시작하면 패키지 이름으로 읽혀 설치가 안 됩니다. — 처음 2026-11-14 — 지키는 방법: `install.sh`
- DSH 플러그인 카드에는 만든이 칸이 없습니다(제목·설명·아이콘·버전·출처만). 만든이는 패키지 이름의 핸들과 플러그인 마켓 목록의 `author`로만 드러납니다. — 처음 2026-11-14 — 지키는 방법: 패키지 이름 규칙, `test/plugin-card.test.mjs`
- 플러그인 상세 화면의 구성 요소 줄은 그 줄 모듈의 `meta.title`을 읽습니다. 모듈이 패키지 자신이면 카드와 같은 이름이 됩니다. 줄 이름만 따로 두려면 `cordis.patch.yml`의 `name`을 하위 경로(`@dsh-korean/<패키지>/<id>`)로 바꿉니다. 그리고 `exports`에 `./<id>`(진입 파일), `./<id>/locale/*.json`, `./<id>/icon`을 엽니다. 하위 경로는 `package.json`을 읽지 않으니 아이콘도 따로 열어야 기본 그림으로 바뀌지 않습니다. 설정은 `id`와 플러그인 `name` 내보내기로 이어지므로 그대로 둡니다. — 처음 2026-12-03 — 지키는 방법: `dsh-app-x/test/card.test.js`
- DSH 플러그인 화면의 설명 칸(카드·상세)은 줄바꿈을 공백으로 합칩니다. `\n`, U+2028, U+2029 모두 같습니다. 공식 아님 문장 앞 빈 줄은 한국어 언어팩이 상세 화면 설명 칸(`[data-plugin-detail] p[class$="_detailDesc"]`)에만 `white-space:pre-line`을 붙여서 보입니다. 4줄로 잘리는 카드에서는 공백 하나로 보입니다. 언어팩이 꺼져 있으면 상세 화면도 공백 하나입니다. — 처음 2026-12-03 — 지키는 방법: `plugins/korean/test/build.test.mjs`
- `link:` 설치는 연결한 폴더의 `dependencies`를 받지 않습니다. 런타임 npm 패키지를 쓰는 플러그인(지금은 휴대폰 작업 공간의 `ws`)은 `install.sh`가 키트 루트에서 `npm install --omit=dev`로 받고, 빌드가 필요한 화면은 빌드물을 커밋합니다. — 처음 2026-11-15 — 지키는 방법: `install.sh`, `test/install.test.mjs`, `plugins/handheld/test/web-dist.test.js`
- 같은 플러그인을 옛 이름과 새 이름으로 함께 깔면 `cordis.patch.yml`의 id가 겹칩니다. 이름을 바꿀 때는 옛 이름을 먼저 뺍니다. — 처음 2026-11-14 — 지키는 방법: `install.sh`의 옛 이름 확인
- `/` 메뉴 줄 앞 아이콘은 화면 쪽 메뉴 공급원 후보의 `icon`(React 컴포넌트, `{ size, className }`을 받음)이나 `ctx.commandUi.register`의 `icon`으로만 붙습니다. Host `ctx.commands.register` 명령에는 아이콘 칸이 없고(agy를 메뉴 묶음으로 옮긴 까닭), DSH가 기본 명령 6개에만 아이콘을 고정으로 줍니다. 기본 메뉴 아이콘은 16칸 SVG에 선 굵기 1입니다. — 처음 2026-12-02 — 지키는 방법: 각 플러그인 `client` 시험
- 메시지를 보내기 전인 새 세션(blank Session)에서는 DSH가 명령 기록 줄을 그리지 않아 Host 명령 결과가 사라진 것처럼 보이고, 입력창 알림 칸은 줄바꿈을 무시합니다. Host 명령 줄에는 아이콘·번역 이름 칸도 없습니다. Host 명령을 가진 플러그인은 화면 쪽에 같은 조각(`installCommandFace`: `/` 메뉴 `command` 공급원 후보를 감싸 아이콘·이름 붙이기, 세션 스냅숏 `blank`면 `command/executed` 결과를 `conversation.input.for(actx).notify`로 띄우기, 알림 칸 `white-space:pre-line`)을 플러그인마다 복사해 둡니다. — 처음 2026-12-03 — 지키는 방법: `model-spare-keys`·`approval-rules`·`input-skill-hints`·`tool-arg-hints`의 `client` 시험
- DOM을 훑어 단추·막대를 붙이는 플러그인은 다른 플러그인이 넣은 막대까지 자기 대상으로 잘못 잡습니다(스킬 힌트의 명령 출력 복사가 마크다운 플러그인의 전체 복사·다운로드 막대 아래 `.md` 본문과 `.txt` 미리 보기에 "복사"를 겹쳐 붙임). 새 막대를 넣거나 훑는 조건을 바꿀 때는 오른쪽 사이드바 파일 미리 보기(`[data-textpreview-body]`)와 키트 플러그인 막대(`data-dsh-*`)를 서로 제외하는지 봅니다. — 처음 2026-12-03 — 지키는 방법: `plugins/input-skill-hints/test/client.test.js`의 파일 미리 보기 시험
- 뜨지 못한 프로그램(없는 폴더·없는 실행 파일)은 오류가 알려지기 전까지 프로세스 번호가 0이라, 그 사이에 `child.kill()`을 부르거나 `spawn`의 `signal` 옵션으로 중단하면 자기 프로세스 묶음 전체(DSH 포함)에 종료 신호가 갑니다. 강제 종료는 `child.pid > 0`일 때만 하고, 중단 신호는 `spawn`에 넘기지 않고 직접 듣습니다. — 처음 2026-12-02 — 지키는 방법: `plugins/view-code-map/test/trust.test.mjs`, `plugins/handheld/test/tunnel.test.js`
