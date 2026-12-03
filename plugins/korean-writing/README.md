# 한국어 글쓰기

블로그·업무 문서·SNS·메일처럼 읽는 사람에게 보낼 한국어 글을 쓰거나 다듬는 `korean-natural-writing` 스킬을 DSH 스킬 목록에 올리는 플러그인입니다. 원문의 뜻과 말투는 지키고 번역투·군더더기 수식·되풀이되는 문장 틀을 덜어 냅니다. 화면 코드는 없고, 서버 쪽에서 `skills/korean-natural-writing/`을 읽어 등록합니다.

DeepSeek 공식 플러그인이 아니에요.

## 쓰는 법

키트를 `./install.sh`로 넣으면 함께 들어가고 켜집니다. DSH를 다시 켠 뒤 "이 글 자연스럽게 다듬어 줘"처럼 부탁하거나 `/korean-natural-writing`으로 부릅니다.

같은 이름의 스킬을 `~/.dsh/skills`나 `~/.agents/skills`에 직접 두었으면 그것을 쓰고 이 사본은 올리지 않습니다(`DSH_HOME`, `DSH_AGENTS_HOME`을 바꿨으면 그 폴더를 봅니다).

## 원본과 맞추기

`skills/korean-natural-writing/`은 제작자의 원본 스킬에서 개인 작업용 부분(정밀 모드, 다른 스킬과의 순서 규칙, 로컬 경로)을 빼고 만든 사본입니다. 원본을 고친 뒤에는 키트 루트에서 `npm run sync`로 다시 만듭니다. 빼야 할 문구가 원본에서 바뀌었으면 멈추고 알려 줍니다.

## 시험

```bash
npm test
```

스킬을 읽어 DSH 스킬 꼴로 만드는지, 정밀 모드 흔적이 없는지, 직접 둔 같은 이름의 스킬이 있으면 등록하지 않는지 봅니다.

## 출처·라이선스

지침·예문·점검 사례는 새로 썼습니다. 비교한 자료는 `skills/korean-natural-writing/references/sources.md`에 있습니다. 라이선스는 MIT입니다.
