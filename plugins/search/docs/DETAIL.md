# 검색

Exa·Brave·Naver·Kakao(Daum)·You.com·Parallel·Keenable·Tavily·TinyFish·Jina·Firecrawl·Bing 12개 웹검색 엔진을 DSH에 연결하고, 정한 순서로 차례로 시도하는 **자동 검색(`auto`)**, 네이버와 카카오를 묶어 찾는 한국 검색(`korea`·`korea-group`·`korea-seq`), `/` 메뉴의 검색 묶음(`/search`·`/exa`·`/brave`), 대화별 **검색** 버튼을 제공합니다.

Exa·Brave·DeepSeek 공식 플러그인이 아니에요.

## 어떻게 쓰나요

1. DSH 플러그인 화면에서 **검색**을 켭니다.
2. 이 플러그인 상세 화면에서 기본 웹 검색 엔진(`auto` 기본값), **자동 엔진 순서**, 그리고 엔진별 API 키와 **가져올 결과 수**를 필요에 맞게 설정합니다(설정은 재시작 없이 다음 검색부터 바로 적용됩니다).
3. 대화창에서 바로 질문하면 설정된 엔진으로 검색하고, 이번 요청만 특정 엔진이나 결과 수를 쓰려면 `/` 메뉴의 **검색** 묶음에서 `/search`, `/exa`, `/brave`를 고릅니다.
4. 입력창 아래 **검색** 버튼을 누르면 이 대화에서만 쓸 엔진을 고정하거나 검색을 잠시 끌 수 있습니다(다시 켜거나 DSH를 재시작하면 `auto`로 돌아옵니다). 입력창에 `/search off`를 쳐도 이 대화만 검색 도구가 빠지고, `/search on`으로 다시 켜며, `/search` 뒤에 한 칸 띄우고 Enter를 누르면 지금 상태를 알려 줍니다.

대화창에서 바로 쓸 수 있는 명령 예:

- `/search ko 서울 날씨` — 네이버·카카오 동시 검색(둘 다 찾은 결과 우선)
- `/search naver 30 서울 날씨` — 이번 검색만 네이버에서 최대 30개 가져오기
- `/search exa max 서울 날씨` — 이번 검색만 Exa 최대 개수(100개)로 검색
- `/exa 서울 날씨` · `/brave 10 서울 날씨` — Exa 또는 Brave 단독 검색
- `/search off` · `/search on` — 이 대화만 검색 도구를 빼거나 되돌리기(`/search` 뒤에 한 칸 띄우고 Enter를 누르면 지금 상태)

## 할 수 있는 것

| 하는 일 | 내용 | 도구·명령 |
|---|---|---|
| 자동 순차 검색 | **자동 엔진 순서**에 체크된 엔진을 위에서부터 차례로 시도하고, 실패·빈 결과·할당량 초과(402·429) 시 다음 엔진으로 넘어갑니다. 키가 필요한데 없는 엔진은 건너뜁니다. | `web_search` (`auto`, 기본값) / `/search auto` |
| 12개 엔진 개별 검색 | 키 없이 쓰는 6개(`you`, `parallel`, `keenable`, `tavily`, `firecrawl`, `bing`)와 키가 필요한 6개(`exa`, `brave`, `tinyfish`, `jina`, `naver`, `kakao`)를 각각 호출합니다. | `engine_search`, `exa_search`, `brave_search` |
| 한국(네이버+카카오) 묶음 | 네이버와 카카오를 함께 찾아 공통 결과를 우선 정렬(`korea`·`ko`), 엔진별로 묶어 표시(`korea-group`·`ko-group`), 또는 네이버 실패 시 카카오로 전환(`korea-seq`·`ko-seq`)합니다. | `/search ko` · `/search ko-group` · `/search ko-seq` |
| `/` 메뉴 1회성 검색 | 질문 앞에 엔진과 개수(`1`~`100` 또는 `max`·`최대`)를 붙여 이번 검색만 엔진·개수를 지정합니다. 보낸 줄은 `검색 · 엔진` 칩으로 접혀 표시됩니다. | `/search`, `/exa`, `/brave` |
| 대화별 검색 전환·끄기 | 현재 대화의 `web_search` 엔진을 고정하거나, 검색 도구(`web_search`, `engine_search`, `exa_search`, `brave_search`)를 꺼서 `web_fetch`(주소 직접 읽기)만 남깁니다. | 입력창 아래 **검색** 버튼, `/search off`·`/search on`·`/search`(상태) |

이 플러그인은 외부 웹검색 API에 검색어를 보내 결과를 읽고, 플러그인 페이지에서 정한 순서·개수와 API 키만 DSH 설정·자격 증명 저장소에 기록합니다.

## 제한 사항

- **수량·크기**: 기본 결과 수는 엔진당 10개(`DEFAULT_COUNT: 10`)이며, 명령으로 `1`~`100`개 또는 `max`를 지정할 수 있습니다. 실제 상한은 엔진별로 다릅니다: Exa·Naver·Firecrawl·You.com(키 있음) 최대 100개, Kakao·Keenable·You.com(키 없음) 최대 50개, Brave·Tavily·Jina·Parallel(키 있음) 최대 20개, Parallel(키 없음, 고정)·TinyFish·Bing 최대 10개. Exa 스니펫 길이는 기본 400자(최대 2,000자)이며, `/` 검색 명령 인자 길이는 최대 4,000자(`MAX_ARGS`)입니다.
- **호출 제한**: 엔진별 무료·키 없음 한도는 다음과 같습니다: You.com(키 없음 하루 100회 / 키 약 60일 2만 회), Keenable(키 없음 IP당 시간당 1,000회 / 키 월 10만 회), Naver(하루 25,000회), Kakao(하루 30,000회), TinyFish(하루 12,000회·분당 30회), Tavily(키 없음 소량 / 무료 키 월 1,000크레딧), Firecrawl(키 없음 IP당 소량 / 키 월 1,000크레딧·최대 500회), Exa(월 $10 크레딧 약 1,400회), Brave(월 $5 크레딧 약 1,000회), Jina(가입 1,000만 토큰 약 1,000회), Parallel(키 없음 소량 / 카드 등록 월 $5 약 5,000회), Bing(고정 한도 없으나 빈번한 요청 시 차단 또는 사람 확인 페이지 발생). `auto` 모드에서 402·429(또는 Firecrawl 키 없음 403)가 나면 해당 엔진을 10분간(`QUOTA_COOLDOWN_MS`) 건너뛰며, 엔진당 제한 시간은 기본 20초(`timeoutMs`, 1~60초), `auto` 전체 예산은 50초(`AUTO_BUDGET_MS`)입니다.
- **로그인·권한**: Exa·Brave·TinyFish·Jina·Naver(`NAVER_CLIENT_ID`+`NAVER_CLIENT_SECRET`)·Kakao(`KAKAO_REST_API_KEY`, REST API 키만 사용)는 키가 없으면 자동 검색에서 건너뛰며 단독 호출 시 키 필요 오류가 납니다. You.com·Parallel·Keenable·Tavily·Firecrawl·Bing은 키 없이도 동작합니다. 자격 증명 저장소가 읽기 전용이면 페이지에서 키를 저장할 수 없습니다.
- **데이터 시점**: 검색 시점에 각 외부 검색 엔진이 반환하는 실시간 웹 색인을 사용합니다. `/search` 명령의 개수 허용(`createCountGrants`)은 30분(`COUNT_GRANT_MS`) 동안 유효합니다.
- **안 되는 기능**: `/` 검색 줄(`/search`, `/exa`, `/brave`)은 첨부 파일과 함께 보낼 수 없습니다. 대화별 **검색** 버튼 상태는 메모리에만 유지되어 DSH를 재시작하면 `auto`로 돌아가며, DSH 웹 검색 엔진이 다른 플러그인의 엔진으로 설정돼 있으면 대화별 고정은 적용되지 않습니다. Bing 결과 페이지에서 사람 확인(CAPTCHA) 페이지가 나오면 차단 오류로 처리해 우회하지 않습니다. Firecrawl은 키 없이 VPN·프록시 환경에서 403으로 거절될 수 있습니다. `/search off`·`/search on` 줄에는 질문을 붙일 수 없고, 꺼 둔 상태도 메모리에만 있어 DSH를 재시작하면 다시 켜집니다.
- **서비스 상태**: 각 검색 서비스의 무료 한도와 API 명세는 제공사의 정책 변경에 따라 예고 없이 달라질 수 있습니다(Naver는 2026-07-31 이후 NAVER API HUB 키 우선·구 개발자 콘솔 키 401/403 시 폴백).
- **비용**: 플러그인 자체는 무료입니다. 각 엔진은 키 없음·무료 등급 범위에서 무료로 쓸 수 있으며, 유료 플랜이나 추가 결과 과금(예: Exa 10개 초과, Parallel 키 사용 10개 초과, Firecrawl 결과 10개당 2크레딧, Jina 토큰 차감)은 각 제공사 계정에 부과됩니다.
- **개인정보·저장**: 입력한 검색어는 선택한 외부 검색 엔진 서버로 전송됩니다. API 키는 DSH 자격 증명 저장소에 저장되고(Exa·Brave는 `~/.dsh/exa-api-key`, `~/.dsh/brave-api-key` 파일과 환경 변수도 읽음), 화면·오류·`/api/dsh-search/*` 경로에는 키 원문을 남기지 않습니다(`***` 마스킹). 순서(`autoOrder`)와 엔진별 개수(`counts`)는 DSH 프로필 설정에, 대화별 모드와 엔진 휴식 상태는 메모리에만 저장합니다.
- **지역·언어**: 지역 제한은 없으나 Firecrawl(키 없음)·Bing 등은 네트워크·IP 환경에 따라 응답이 다를 수 있습니다. UI·명령 안내는 9개 언어를 지원하며, Bing 시장 기본값은 `ko-KR`, 안전 검색 기본값은 `moderate`입니다.
- **네트워크**: 외부 검색 엔진 호출을 위해 인터넷 연결이 반드시 필요합니다. 오프라인 상태에서는 검색 요청이 실패합니다.

## 설정

| 항목 | 기본값 | 뜻 |
|---|---|---|
| `autoOrder` | `exa, brave, you, parallel, keenable, tavily, tinyfish, jina, firecrawl, naver, kakao, bing` | `auto` 엔진이 시도하는 순서 및 포함 여부 |
| `count` / `counts` | `10` | 엔진별 기본 결과 수(엔진 상한 내 적용) |
| `timeoutMs` | `20000` | 엔진당 응답 제한 시간(밀리초, 1,000~60,000) |
| `bingMarket` | `'ko-KR'` | Bing 검색 `mkt` 및 `Accept-Language` |
| `safeSearch` | `'moderate'` | Brave·Bing 안전 검색(`off` · `moderate` · `strict`) |
| `exa.type` / `exa.snippetChars` | `'auto'` / `400` | Exa 검색 방식 및 하이라이트 글자 수(최대 2,000) |

## 끄기·지우기

- 잠시 끄기: DSH 플러그인 화면에서 **검색** 카드를 끄면 등록된 엔진·도구·`/` 검색 묶음이 내려갑니다. `web.searchProvider`가 이 플러그인 엔진을 가리키고 있었다면 **설정 → 웹 검색과 가져오기**에서 다른 엔진으로 바꿉니다.
- 지우기: `./install.sh --remove` 또는 플러그인 화면에서 제거합니다. DSH 자격 증명 저장소와 `~/.dsh/exa-api-key`, `~/.dsh/brave-api-key` 파일의 키는 직접 지우지 않는 한 남아 있습니다.
