# 분석 끄기

DSH Desktop이 클릭·화면 보기 같은 사용 기록과 기기 정보(기기 id·계정 id·앱 버전·OS·CPU·메모리)를 DeepSeek 수집 서버(`https://dsh-otel-collector.deepseeksvc.com/v1/logs`)로 보내는 제품 분석을 끄는 플러그인입니다. DSH 화면에는 이것을 끄는 설정이 없어, DSH 설정 줄 `product-analytics`와 `desktop-product-telemetry`를 `disabled: true`로 덮어씁니다. 코드는 없고 `cordis.patch.yml` 하나가 일을 합니다.

DeepSeek 공식 플러그인이 아니에요.

## 쓰는 법

키트를 `./install.sh`로 넣으면 함께 들어가고 켜집니다. DSH를 완전히 껐다가(⌘Q) 다시 켜면 그때부터 보내지 않습니다. 다시 보내게 하려면 플러그인 화면에서 카드를 끄고 DSH를 다시 켭니다.

## 끄지 않는 것

- 대화 기록 전송(`session-telemetry-otel`): DSH 기본값이 피드백을 직접 보낼 때만 그 대화를 보내는 방식(`FEEDBACK_ONLY`)이라 그대로 둡니다.
- 모델 요청, 계정 로그인, 업데이트 확인처럼 DSH가 일하려고 보내는 요청.
- DSH 0.2.3 미리 보기에 새로 생긴 전송(개인화 추천 등). 아직 확인하지 않았습니다.

이미 보낸 기록은 DeepSeek 서버에 있어 이 플러그인으로 지울 수 없습니다.

## 시험

```bash
npm test
```

덮어쓰는 줄 이름이 DSH 0.2.2-rc.5 원문(`test/fixtures/web-app-0.2.2-rc.5.yml`)과 맞는지 봅니다.

## 라이선스

MIT
