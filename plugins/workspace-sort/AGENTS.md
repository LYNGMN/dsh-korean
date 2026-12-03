# dsh-workspace-sort 작업 지침

DSH 작업 공간 우클릭 메뉴에 폴더별 '정렬 기준'(마지막 업데이트·생성 날짜·이름·사용자 지정 순서, 내림·오름차순)을 더하는 플러그인이에요(DeepSeek 공식 플러그인 아님). 일은 거의 화면 쪽 `lib/client.js`가 하고, Host 쪽 `index.js`는 생성 시각 경로 하나(`GET /api/workspace-sort/created`)만 엽니다.

## 지킬 것

- `/Applications/DeepSeek Harness.app` 안의 파일은 읽기만 합니다. 앱 내부 모듈은 import하지 않고, 화면 모듈 로더가 주는 `react`와 ctx 서비스(`slots`, `contextMenus`, `sessions`, `workspaces`)만 씁니다.
- 새 npm 의존성을 들이지 않습니다.
- 앱의 보기 저장소는 공식 통로가 없어서 `ctx.slots.entries('sidebar.workspaces')`의 `store.create().actions.setSessionOrder`로만 씁니다. **이 작업 공간의 순서만** 쓰고(세 번째 인자 `{}`), 다른 작업 공간·`orderBy`는 직접 바꾸지 않습니다. 못 찾으면 메뉴 줄을 숨기고 아무것도 쓰지 않습니다.
- Host 쪽은 `connection`·`sessionPersistence`만 주입받고, `sessionPersistence.list()` 머리글에서 **세션 id와 생성 시각만** 돌려줍니다(제목·경로·내용은 보내지 않습니다). Host 진입 파일이 없으면 DSH가 플러그인을 아예 로드하지 않으니 `index.js`·`main`·`exports["."]`를 지우지 않습니다.
- 사람이 기준을 고른 폴더의 세션을 끌어 옮기면 그 폴더를 사용자 지정 순서로 돌립니다. 앱이 이 폴더 순서를 `setSessionOrder`로 쓰는 곳은 사이드바 끌어 놓기뿐이라, 같은 `actions` 객체의 `setSessionOrder`를 감싸 플러그인이 쓰지 않은 호출을 손으로 옮긴 것으로 봅니다. 플러그인 쓰기는 감싸기 전 원래 함수로 하고, 플러그인을 내리면 원래 함수로 돌려놓습니다. 감쌀 수 없으면 알림 없이 예전처럼 동작합니다.
- `localStorage`의 `dsh.workspace.view.v5`를 직접 고치지 않습니다(앱 메모리 상태가 다시 덮어씁니다).
- 설정 키는 `lyngmn.dsh-workspace-sort.v2`(`{ 작업 공간 id: { by, direction } }`)이고, v2가 없을 때만 0.1.0의 `v1`(켠 id 목록)을 마지막 업데이트·내림차순으로 읽습니다. 플러그인 id `dsh-workspace-sort`는 처음 정한 그대로 둡니다.
- `lib/client.js`는 빌드 결과물입니다. `src/`를 고친 뒤 `node scripts/build.mjs`로 다시 만들고 함께 커밋합니다.
- 카드 아이콘·한국어 설명과 이름 규칙은 키트 루트 `AGENTS.md`를 따릅니다.

## 자주 쓰는 명령

| 하는 일 | 명령 |
|---|---|
| 화면용 번들 만들기 | `node scripts/build.mjs` |
| 플러그인 시험 | `node --test test/*.test.mjs` |

## 작업·배포 흐름

1. 검토: 코드는 다른 세션이나 도구가 리뷰합니다. 화면은 사람이 실제 DSH에서 봅니다.
2. 넓은 검사: `node scripts/build.mjs`와 `node --test test/*.test.mjs`, 키트 루트 `npm test`를 커밋 전에 돌립니다.
3. 배포 실행기: 서버 배포는 없습니다. 완성본은 Git 태그이고 사용자가 `./install.sh`로 설치합니다.
4. 병합·배포하는 사람: 사용자가 승인한 뒤에만 Push·병합·태그를 합니다.
5. 사용자 승인이 필요한 일: 프로필 설치·제거, Desktop 재시작, 상위 저장소에 이슈 올리기.
6. 운영 확인(0.1.0은 메뉴 표시까지만 확인했습니다): 사용자가 재시작한 뒤 ⓐ 작업 공간 메뉴에 **정렬 기준** 하위 메뉴가 보이고 처음에는 **사용자 지정 순서**에 체크가 있는지, ⓑ 마지막 업데이트·생성 날짜·이름을 고르면 그 폴더 순서가 바뀌는지, ⓒ 내림·오름차순이 뒤집히는지, ⓓ 다른 폴더·전체 정렬 설정은 그대로인지, ⓔ 새 활동이 생기면 다시 맞춰지는지, ⓕ 사용자 지정 순서로 돌리기와 앱 재시작 뒤 기억, ⓖ 기준을 고른 폴더의 세션을 끌어 옮기면 사용자 지정 순서로 돌아오는지 봅니다. ⓑ가 안 되면 슬롯 등록부 통로가 막힌 것이니 `docs`에 요청서를 쓰고 멈춥니다.
7. 기록: 바뀐 내용은 `CHANGELOG.md`에 적습니다.
8. 되돌리기: 플러그인 화면에서 끄거나 제거합니다. 이미 쓴 순서는 DSH가 직접 정렬로 가지고 있으니 필터 메뉴에서 '최근 업데이트순'으로 바꾸면 풀려요.

## 새 DSH 버전이 나오면

1. `node scripts/build.mjs && node --test test/*.test.mjs`를 돌립니다.
2. 앱 안 `dsh-client-ui-workspace/src/client/stores.ts`에서 `setSessionOrder(accountKey, order, initialOrders)`·`SessionOrderBy`·저장 키가, `index.ts`에서 `sidebar.workspaces` 등록의 `store: viewStore`와, `rows/WorkspaceBrowser.tsx`의 `saveSessionOrder`가 부를 때마다 `actions.setSessionOrder`를 찾는지(끌어 놓기 감지), `contextMenus.register({ target: 'workspace' })`가, `dsh-client-ui-renderer/src/client/registry.ts`의 `entries()`가 그대로인지, `dsh-session-persistence/src/index.ts`의 `list()`가 머리글(`header.id`·`header.createdAt`)을 돌려주는지, 메뉴 항목의 `children`(하위 메뉴)이 그대로인지 봅니다.
3. 실제 DSH에서 운영 확인 6번을 다시 합니다.
