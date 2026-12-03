# 휴대폰 작업 공간

휴대폰에 설치한 앱(PWA)으로 Mac의 DSH 세션을 이어 보고 메시지를 보내며, 승인 요청·질문·바뀐 코드를 확인합니다. 이 기기(`127.0.0.1:3090`)에서 게이트웨이를 열고, 외부 접속에는 Cloudflare Tunnel과 Cloudflare Access를 사용합니다.

DeepSeek 공식 플러그인이 아니에요.

## 어떻게 쓰나요

1. DSH 플러그인 화면에서 **휴대폰 작업 공간**을 켭니다.
2. Mac에 `cloudflared`를 설치하고 Cloudflare 터널과 Access 앱을 준비합니다(자세한 절차는 [Cloudflare 설정 안내](setup-cloudflare.md) 참고).
3. 키트 폴더에서 설정 도우미를 실행해 휴대폰 접속 주소, Access 팀 도메인, AUD 태그, 허용 이메일, 터널 토큰을 저장합니다.
   ```bash
   node plugins/handheld/scripts/configure.mjs
   ```
4. DSH Desktop을 다시 시작합니다.
5. 휴대폰 브라우저에서 설정한 주소(`https://<도메인>/h/`)를 열고 Access로 로그인한 뒤 **홈 화면에 추가**합니다.
6. 홈 화면 아이콘으로 앱을 열고 **설정 → 알림 켜기 → 시험 알림**을 눌러 푸시 알림을 확인합니다.

## 할 수 있는 것

| 하는 일 | 내용 | 경로·기능 |
|---|---|---|
| 세션·작업 공간 보기 | DSH 세션 목록과 작업 공간을 보고 새 세션을 만들거나 특정 시점에서 세션을 가지치기합니다. | `/h/`, `/h/api/sessions`, `/h/api/workspaces` |
| 실시간 대화·보내기 | 스트리밍 응답·생각 과정·도구 입출력을 보고 글을 보내며, 작업 중에는 대기열(`queue`) 또는 끼어들기(`steer`)를 고릅니다. | `/h/live`, `/h/api/sessions/:id/prompt` |
| 대기열·실행 제어 | 대기 중인 메시지를 편집·삭제·끼어들기로 올리고, 실행 중인 작업을 중단합니다. | `/h/api/sessions/:id/queue/:itemId`, `cancel` |
| 승인·질문·계획 검토 | 승인 요청과 질문·계획 검토에 사람이 직접 허용·거부·답변을 보냅니다. 자동 승인은 하지 않습니다. | `/h/api/pending/:id` |
| 웹 푸시 알림 | 승인 요청, 질문, 계획 검토, 작업 완료 시 기기로 Web Push 알림을 보냅니다(최대 20대). | `/h/api/push/*`, VAPID (`ES256`) |
| 코드 변경·문서·Git 단계 | 턴별·도구별 코드 diff, 작업 공간 마크다운 문서(`.md`·`.markdown`), 계획 체크리스트, 읽기 전용 Git 작업 단계를 봅니다. | `DiffSheet`, `document`, `stages` |
| 명령·모델·하위 에이전트 | 슬래시 명령 목록 조회·실행, 세션 모델 선택, 음성 입력(브라우저 지원 시), 하위 에이전트 대화 읽기를 지원합니다. | `commands`, `model`, `subagents` |

이 플러그인은 세션 메시지 전송, 대기열 수정, 작업 중단, 모델 변경, 승인·질문 응답을 수행할 때만 DSH에 쓰기 요청을 보내며, Git 작업 단계와 하위 에이전트·문서 보기는 읽기 전용입니다.

## 안전장치

- 게이트웨이는 `127.0.0.1:3090`에서만 열리고, 모든 외부 요청의 Cloudflare Access JWT(`RS256`) 서명·발급자·AUD·허용 이메일을 검증합니다. Access 설정이 비어 있으면 외부 요청을 모두 거부합니다.
- 쓰기(`POST`) 요청과 WebSocket(`/h/live`) 연결은 요청 `Origin`이 설정한 `publicOrigin`과 일치해야 합니다.
- 승인은 휴대폰 화면이나 Android 알림의 허용·거부 버튼을 사람이 직접 눌렀을 때만 전송됩니다.
- 터널 토큰은 명령줄 인자나 로그로 노출하지 않고 환경 변수(`TUNNEL_TOKEN`)로만 전달합니다.

## 제한 사항

- **수량·크기**: 한 번에 보내는 글과 슬래시 명령은 100,000자까지, API 요청 본문은 256 KiB까지, 실시간 WebSocket 프레임은 64 KiB(넘으면 분할 전송), 세션 캐시는 512 KiB까지입니다. 이전 대화는 한 번에 20건(작업 이력 30건, 계획 탐색 페이지당 100건), 마크다운 문서는 512 KiB까지 읽고, Git 작업 단계는 저장소 최대 40개·커밋 20건·변경 파일 30개까지 읽습니다. 연결당 실시간 감시 세션은 최대 4개(유휴 피드 30개, 전체 200개), 웹 푸시 구독은 최대 20대까지 유지합니다.
- **호출 제한**: 플러그인 자체 호출 횟수 제한은 없으나 Cloudflare Tunnel·Access 세션 정책과 브라우저 푸시 서버(Apple·Google·Mozilla·Microsoft)의 전송 제한을 따릅니다. Access 공개키는 최소 30초 간격으로 새로 조회하며 1시간마다 갱신합니다.
- **로그인·권한**: 외부 접속에는 Cloudflare 계정·도메인·Access 앱(`teamDomain`, `audience`, `allowedEmails`) 로그인이 필요합니다. Access 설정이 없으면 외부 요청이 모두 거부됩니다.
- **데이터 시점**: 세션 목록·대화·대기열·승인 요청은 DSH Host와 WebSocket으로 실시간 동기화됩니다. Git 작업 단계는 조회 시점 기준이며 PR 상태는 30초, 기본 브랜치는 60초, 저장소 목록은 10초 동안 캐시합니다.
- **안 되는 기능**: 휴대폰에서 이미지·파일 첨부 전송, 하위 에이전트 대화에 메시지 전송·중단·모델 변경·명령 실행·가지치기, 작업 공간 밖 파일이나 마크다운 외 파일 열기, Git 푸시·병합·배포 직접 실행, DSH 플러그인·앱 본체 설정 변경은 지원하지 않습니다. iOS에서는 Safari로 홈 화면에 추가한 앱(iOS 16.4 이상)에서만 푸시 알림을 받을 수 있습니다.
- **서비스 상태**: Mac의 DSH Desktop이 켜져 있고 Host와 연결된 상태에서만 동작합니다. DSH 내부 API·이벤트나 `cloudflared` 변경에 따라 앱 업데이트 후 확인이 필요할 수 있습니다.
- **비용**: 플러그인 자체는 무료입니다. 외부 접속에는 개인 도메인과 Cloudflare 계정(Tunnel·Zero Trust Access 무료 또는 유료 요금제)이 필요합니다.
- **개인정보·저장**: 대화와 코드는 이 기기의 DSH에 남고, 외부 통신은 사용자가 구성한 Cloudflare Tunnel과 Access를 통해서만 오갑니다. 설정(`config.json`, `settings.json`), VAPID 서명 키(`vapid.json`), 구독 정보(`subscriptions.json`), 터널 토큰(`tunnel-token`)은 `~/.dsh/dsh-handheld/`(또는 `$DSH_HOME/dsh-handheld/`)에 소유자 전용(`0600`, 폴더 `0700`)으로 저장됩니다. 휴대폰 브라우저에는 임시 작성 글과 화면 설정이 저장됩니다.
- **지역·언어**: 지역 제한은 없습니다. DSH 플러그인 카드는 9개 언어를 지원하고, 휴대폰 앱 화면과 푸시 알림은 한국어·영어·일본어·중국어(간체·번체)·스페인어·프랑스어·독일어·러시아어·포르투갈어 등 10개 언어를 지원합니다.
- **네트워크**: 외부 접속, Cloudflare Access 인증, 웹 푸시 알림(Apple·Google·Mozilla·Microsoft 푸시 서버)에는 Mac과 휴대폰 모두 인터넷 연결이 필요합니다. Mac이 절전·오프라인이거나 DSH가 종료되면 접속이 끊깁니다.

## 설정·연결 정보

| 파일·항목 | 위치·기본값 | 설명 |
|---|---|---|
| 게이트웨이 주소 | `127.0.0.1:3090` (경로 `/h/`) | 로컬 전용 HTTP·WebSocket 게이트웨이 |
| 데이터 폴더 | `~/.dsh/dsh-handheld/` (`$DSH_HOME/dsh-handheld/`) | `config.json`, `settings.json`, `vapid.json`, `subscriptions.json`, `tunnel-token` 저장 |
| `scripts/configure.mjs` | `--origin`, `--team`, `--aud`, `--emails` | Cloudflare Tunnel·Access 설정 저장 도우미 |

## 끄기·지우기

- 외부 접속만 끄기: `~/.dsh/dsh-handheld/config.json`에서 `"tunnel": false`로 바꾼 뒤 DSH Desktop을 다시 시작하거나 Cloudflare 대시보드에서 터널을 삭제합니다.
- 플러그인 끄기·지우기: DSH 플러그인 화면에서 **휴대폰 작업 공간**을 끄거나 `./install.sh --remove`로 제거합니다. 데이터 폴더 `~/.dsh/dsh-handheld/`는 남으므로 필요 없으면 직접 지웁니다.
