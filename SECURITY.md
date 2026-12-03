# 보안 정책

한국어 DSH 키트의 플러그인이나 `install.sh`에서 보안 문제를 찾았다면 공개 이슈 대신 비공개 제보로 알려 주세요.

## 알리는 법

1. [비공개 취약점 제보](https://github.com/dsh-korean/dsh-korean/security/advisories/new)를 엽니다. 저장소의 **Security** 탭 → **Report a vulnerability**와 같은 곳입니다.
2. 아래 내용을 적어 주세요.
   - 플러그인 이름과 키트 버전, DeepSeek Harness 버전
   - 다시 일으키는 순서와 실제로 생기는 일
   - 생각하는 영향(키가 새는지, 명령이 실행되는지 등)
3. 실제 API 키·토큰·쿠키·비밀번호는 넣지 마세요. 값은 가리고 모양만 적어 주면 됩니다.

공개 이슈, Discussions, SNS에는 고쳐진 버전이 나오기 전까지 올리지 말아 주세요.

## 고치는 버전

가장 최근 릴리스만 고칩니다. 옛 버전에서 생긴 문제라도 최근 버전에서 다시 확인한 뒤 고친 버전을 냅니다. 고친 내용은 [CHANGELOG.md](CHANGELOG.md)와 릴리스 노트에 적습니다.

혼자 관리하는 개인 프로젝트라 정해진 답변 기한은 없습니다. 제보를 확인하면 제보 창에서 답합니다.

## 범위

| 문제가 있는 곳 | 알릴 곳 |
|---|---|
| 이 저장소의 플러그인(`plugins/`), `install.sh` | 이곳 |
| 외부 서비스 플러그인(X, Bluesky, Melon) | 각 저장소(`dsh-korean/app-x`, `dsh-korean/app-bluesky`, `dsh-korean/app-melon`)의 비공개 제보 |
| DeepSeek Harness 앱 자체 | [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) |
| 플러그인이 잇는 외부 서비스(Exa, Brave 등)의 서버 | 그 서비스 |

## Security policy (English)

If you find a security issue in a kit plugin or `install.sh`, please report it privately instead of opening a public issue.

- Open a [private vulnerability report](https://github.com/dsh-korean/dsh-korean/security/advisories/new) (**Security** tab → **Report a vulnerability**).
- Include the plugin name, kit version, DeepSeek Harness version, steps to reproduce and the impact you expect.
- Never paste real API keys, tokens, cookies or passwords. Mask the values.
- Please keep the issue private until a fixed release is out.

Only the latest release receives fixes. This is a one-person project, so there is no fixed response time; replies come in the report thread. Problems in the DeepSeek Harness app itself belong to [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness), and the X, Bluesky and Melon plugins have their own repositories under `dsh-korean`.
