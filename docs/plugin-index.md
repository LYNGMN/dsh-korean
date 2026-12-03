# 둘러보기 인덱스

DSH 플러그인 화면의 **둘러보기 → 인덱스 소스**에 `https://dsh-korean-index.dsh-korean.workers.dev/index.json`을 더하면, 이 키트의 플러그인을 목록에서 보고 바로 설치할 수 있습니다. 그 주소가 가리키는 파일이 인덱스(`index.json`)입니다.

## 1. 어떻게 돌아가나

```
market/index.config.json ─┐
GitHub origin/main ───────┼─ npm run index:build ─→ market/dist/index.json, icons/*.svg
                          │                                   │
                          │                     npm run index:deploy (cf, dsh-korean 계정)
                          │                                   ↓
                          │        https://dsh-korean-index.dsh-korean.workers.dev/index.json
                          │                                   │ DSH가 읽음
                          └──── 설치 버튼: git+https://github.com/LYNGMN/dsh-korean.git#<커밋>&path:/plugins/<폴더>
```

- 인덱스 형식은 DSH 앱의 `@deepseek-ai/dsh-plugin-market-index`(format 1)를 따릅니다. 설치 버튼이 패키지를 받는 곳은 npm과 GitHub 커밋 두 가지뿐입니다. 이 키트는 GitHub 커밋을 씁니다. npm 계정과 공개 등록이 필요 없고, 저장소 안 `plugins/<폴더>`만 받아 갑니다.
- 그래서 인덱스에는 **GitHub `origin/main`에 올라간 커밋만** 적습니다. 본 폴더의 미저장 작업이나 Push하지 않은 브랜치는 목록에 나오지 않습니다. `scripts/build-index.mjs`가 다른 커밋을 받으면 거절합니다.
- 카드의 만든이는 `@dsh-korean`입니다(`market/index.config.json`의 `author`). 패키지 이름은 그대로 `@lyngmn/dsh-<폴더>`라서 상세 화면의 패키지 이름·저장소 주소에는 `lyngmn`·`LYNGMN`이 보입니다(2026-12-03 사용자 결정: 만든이 글자만 바꾸기).
- Cloudflare에는 정적 파일만 올립니다(서버 코드 없는 정적 자산 전용 Worker `dsh-korean-index`). 정적 파일 요청은 Workers 요금에 세지 않아 쓴 만큼 드는 비용이 없습니다.

## 2. 버전과 업데이트

- 플러그인마다 `package.json`의 `version`이 바뀐 지점을 `origin/main` 기록에서 찾아 최근 5개까지 적습니다. 한 버전 안에서 여러 번 고쳤으면 그 버전의 가장 새 커밋을 적습니다.
- DSH는 설치한 버전보다 높은 버전이 인덱스에 있을 때만 "업데이트"를 띄웁니다. 버전을 올리지 않고 고친 것은 이미 설치한 사람에게 가지 않습니다. 고친 것을 보내려면 그 플러그인 `version`을 올리고 Push한 뒤 인덱스를 다시 배포합니다.
- 이름이 바뀌기 전 기록(다른 `name`)은 버전에서 뺍니다. 설치한 패키지 이름이 인덱스 이름과 같아야 DSH가 "설치됨"으로 알아봅니다.

## 3. 다시 만들고 배포하기

| 하는 일 | 명령 |
|---|---|
| 인덱스만 만들기(GitHub에서 받아 와서) | `npm run index:build` |
| 받아 오지 않고 만들기 | `node scripts/build-index.mjs --offline` |
| 만들고 Cloudflare에 올리기 | `npm run index:deploy` |
| 올리지 않고 확인만 | `npm run index:build && (cd market && CLOUDFLARE_ACCOUNT_ID=183e6f6d2b0c817060745b7029d26553 cf deploy dist --dry-run)` |

올리는 곳은 Cloudflare 계정 `dsh-korean`(계정 ID `183e6f6d2b0c817060745b7029d26553`, 대시보드 Workers & Pages)입니다. `index:deploy`가 `CLOUDFLARE_ACCOUNT_ID`로 이 계정을 고정하므로, 로그인한 계정이 여러 개여도 다른 계정에 올라가지 않습니다. 계정 ID는 비밀값이 아닙니다.

처음 한 번은 사용자가 `cf` 로그인 프로필 `dsh-korean`을 만듭니다. 브라우저가 열리면 dsh-korean 계정에 접근할 수 있는 Cloudflare 로그인으로 허락합니다.

```bash
cf auth create dsh-korean
```

새 계정은 Cloudflare 대시보드에서 workers.dev 하위 주소를 한 번 정해야 할 수 있습니다. 배포는 사용자 승인 뒤에만 합니다(`AGENTS.md` 작업·배포 흐름).

## 4. 플러그인을 넣고 빼기

- 새 플러그인: `market/index.config.json`의 `plugins`에 `"<폴더>": "<분류>"`를 더합니다. 분류 id는 같은 파일 `categories`에 있는 것(dshbazaar와 같은 id)을 씁니다. 줄 순서가 목록 기본 순서입니다. 빠뜨리면 `test/plugin-index.test.mjs`가 알려 줍니다.
- 목록에서 빼기: `exclude`에 폴더 이름을 넣습니다(지금은 본 폴더에서 지운 `footnote-hover`).
- `~/Dev/dsh-app-*` 저장소(Bluesky·Melon·X)는 아직 넣지 않았습니다. 넣으려면 먼저 각 저장소를 GitHub에 공개로 올리고, `scripts/build-index.mjs`가 그 저장소들도 읽게 넓혀야 합니다.

## 5. 제한

- GitHub 저장소가 공개여야 설치·상세 설명 읽기가 됩니다. 비공개로 바꾸면 설치가 실패합니다.
- 설치하는 사람의 DSH가 GitHub(`codeload.github.com`)에 닿아야 합니다.
- 상세 화면의 긴 설명은 그 커밋의 `locale/<언어>.json` `meta.detail` 파일, 없으면 README를 GitHub에서 읽습니다.
- 인덱스 소스 추가·삭제는 사용자만 DSH 화면에서 합니다.

## 6. 되돌리기

- 목록에서 한 플러그인 빼기: `exclude`에 넣고 다시 배포합니다.
- 인덱스 전체 내리기: Cloudflare 대시보드에서 `dsh-korean-index` Worker를 지우거나 workers.dev 주소를 끕니다. 이미 설치한 사람의 플러그인은 그대로 남습니다.
