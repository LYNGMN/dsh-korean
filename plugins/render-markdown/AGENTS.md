# dsh-render-markdown 작업 지침

DeepSeek Harness(DSH)의 마크다운 화면 편의 기능 세 가지(각주 미리 보기, 다이어그램, 마크다운 미리 보기 경로 바로가기)를 하나의 플러그인 카드로 모은 `@dsh-korean/render-markdown`입니다(DeepSeek 공식 플러그인이 아님). 서버 쪽 일은 없고, 화면 쪽 번들 `lib/client.js`와 처음 필요할 때 불러오는 Mermaid 조각 `lib/client.mermaid.js`로 동작합니다.

## 구조

| 파일 | 하는 일 |
| --- | --- |
| `src/plugin.jsx` | 플러그인 진입점: 옵션 스토어, `plugins.bundle.config` 설정 카드, 각주·Mermaid·경로 바로가기·문서 스크롤 버튼 연결 |
| `src/options.js` | `localStorage` 기반 기능별 옵션 스토어(`dsh-markdown:options`), 즉시 정리·복원 도우미 `mountToggleFeature`·`mountScrollNavFeature` |
| `src/options-ui.jsx`, `src/options-style.css` | 플러그인 상세 페이지의 기능 설정 카드(스위치 4종 + 문서 스크롤 버튼 3단 라디오) |
| `src/footnote.js` | 각주 미리 보기(`sup` 알약 뱃지, 테마 맞춤 미리 보기 카드, 본문/각주 이동·번호/`본문으로` 돌아가기) |
| `src/path-links.js` | 마크다운 미리 보기 절대 경로 링크화 및 `↗` Finder 열기 |
| `src/scroll-nav.js` | `/plan`·마크다운 문서·텍스트/코드 파일 미리 보기 우측 하단 맨 위로/맨 아래로 플로팅 스크롤 버튼(`off` · `auto` · `always`) |
| `src/doc-export.js` | `/plan`·마크다운 문서 미리 보기 위 전체 복사·`.md` 다운로드 막대(사이드바 파일 미리 보기 `[data-textpreview-body]` 안은 제외), 공용 `copyText`·`downloadData` |
| `src/file-actions.jsx` | 파일 미리 보기 머리줄 버튼 자리(`sidebar.right.tab.document.action`, 텍스트·마크다운·코드·표·HTML 보기 id별)에 읽기 모드(눈)·전체 복사·다운로드. 일부만 읽힌 파일은 `remote.workspaceFiles.readBytes`로 전체를 받음 |
| `src/reading-view.jsx` | 눈 버튼이 본문(`[data-textpreview-body]`)에 포털로 겹쳐 그리는 원문·서식 화면, 탭별 보기 상태, DSH 본문을 숨기는 `data-dshrd-active` CSS. 새 보기를 등록하지 않는 까닭: 플러그인 보기(`priority:'extension'`)가 DSH 기본 마크다운 보기를 밀어냄 |
| `src/mermaid/*` | 채팅 답 Mermaid 코드 블록 카드, 지연 로딩, 전체 화면 확대/이동, SVG/PNG 저장 |
| `scripts/build.mjs` | `lib/client.js`와 `lib/client.mermaid.js` 번들 생성 |

## 지킬 것

- `/Applications/DeepSeek Harness.app` 안의 파일은 읽기만 합니다.
- `@deepseek-ai/*` client 패키지를 `require`하지 않습니다. 공용 모듈은 `react`, `react-dom`만 씁니다. — 지키는 방법: `test/bundle.test.mjs`
- 새 런타임 `dependencies`를 들이지 않습니다. `mermaid`와 `esbuild`는 빌드용 `devDependencies`로만 두고 결과물 `lib/`를 커밋합니다.
- 옵션 기본값은 세 기능 모두 켜짐이며, 스위치를 끄면 재시작 없이 열려 있는 화면의 DOM·스타일·리스너를 즉시 치우고(Mermaid는 원래 `children` 코드 블록으로 복귀), 다시 켜면 즉시 복원합니다.
- Mermaid 보안 설정(`securityLevel: 'strict'`, `secure` 키, 원문 50,000자·연결선 500개 상한, Shadow DOM)은 느슨하게 하지 않습니다. — 지키는 방법: `test/mermaid-pure.test.mjs`
- 화면 글자는 한국어 기본, `word-break: keep-all`, 터치 대상 44px 이상, 밝음/어두움 DSH 토큰을 따릅니다.
- 플러그인 카드 아이콘(`icon.svg`)은 공식 Markdown Mark(CC0 1.0)를 36칸 파란 그라데이션으로 옮겨 `measure-icon-optics.mjs`로 크기(±5%)·중심(0.5px 안)을 맞춥니다. 옵션 줄 아이콘은 세 기능의 원래 아이콘을 그대로 유지합니다.

## 자주 쓰는 명령

| 하는 일 | 명령 |
| --- | --- |
| 번들 둘 다 만들기 | `npm run build` |
| 화면 번들만 다시 만들기 | `node scripts/build.mjs --client-only` |
| 플러그인 테스트 | `node --test test/*.test.mjs` |
