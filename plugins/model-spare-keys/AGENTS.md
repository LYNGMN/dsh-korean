# dsh-model-spare-keys

## 문서

- 새 제공자를 추가하는 원칙과 점검표는 `README.md`를 따른다. 같은 내용을 여기에 복사하지 않는다.

## 작업하며 배운 것

- DSH/Cordis의 `ctx.get('service')`는 추적용 Proxy를 돌려준다. 서비스 메서드를 Proxy에 대입하면 일시적인 shadow에만 쓰이고 원본 서비스에는 반영되지 않는다 — 2026-11-14 — `service[Symbol.for('cordis.original')]`로 원본 인스턴스를 얻어 그 위에 대입하고, effect 정리에서 원래 메서드로 되돌린다.
- 메인 키와 사용 중인 키를 같은 credential ref에 두면 예비 키로 넘어갈 때 Models 페이지의 메인 키 칸까지 바뀐다 — 2026-11-14 — 메인 키는 `*_API_KEY`에 그대로 두고, 사용 중인 키는 `*_ACTIVE_KEY`에 기록한 뒤 `credentials.resolve`만 리다이렉트한다.
- 딥시크 공식(`deepseek-official`)은 `llm-deepseek` 네임스페이스의 단일 연결이라 설정의 `providers` 맵 스캔으로 발견되지 않는다 — 2026-11-14 — 호스트는 `ctx.llm.listConfigurableProviders()` 디렉터리와 설정을 함께 읽고, 클라이언트는 `settings.models.provider-card` 슬롯에 `llm-pi-ai`와 `llm-deepseek` 키를 모두 등록한다.
- `ctx.get('credentials')`는 strict라 자격 증명 서비스가 아직 ACTIVE가 아니면 `undefined`를 준다. 시작 때 한 번만 `resolve`를 바꿔 끼우면 그 실행 내내 리다이렉트가 빠질 수 있다 — 2026-11-23 River 잔액 부족 때 예비 키로 안 넘어간 일 — 요청마다 `ensure()`로 다시 확인하고, 바꾼 키가 `resolve`로 실제 보일 때만 다시 보낸다.
- 훅 안의 `catch`가 실패를 조용히 삼키면 "왜 안 넘어갔는지" 흔적이 남지 않는다 — 2026-11-23 같은 일 — 삼키는 곳마다 `journal.note`로 남기고 `/model-keys log`로 본다. 키 값은 절대 적지 않는다.
- River는 잔액 부족을 `402 … Billing: insufficient_funds`에 `INVALID_REQUEST` 코드로 보낸다 — 2026-11-23 — 코드만 보지 말고 상태·메시지로도 QUOTA를 판단한다.
- Host 명령 줄에는 아이콘 칸이 없고(`/` 메뉴는 DSH 기본 명령에만 아이콘을 줌), 같은 이름의 화면 명령(`commandUi.register`)은 Host 명령과 겹치면 오류가 난다 — 2026-12-03 하위 명령을 한 줄로 묶을 때 — `/model-keys` 하나만 Host에 두고, 고르기 목록은 `commandUi.decorate`, 열쇠 아이콘·한국어 이름은 `command` 메뉴 공급원의 `candidates`를 감싸 붙인다(`test/client.test.mjs`).
