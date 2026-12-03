# 다른 하네스에서 검색 쓰기 (web-search MCP 서버)

검색 플러그인의 엔진을 Claude Code·Codex·Antigravity 같은 다른 AI 도구에서도 쓰게 해 주는 MCP 서버 `web-search`예요. 여러 하네스에서 쓰므로 DSH 이름을 붙이지 않았어요. DSH 안에서 돌던 엔진 코드를 그대로 불러 쓰고, 설정과 키는 DSH에 있는 것을 그대로 읽어요.

## 무엇을 주나요

| 도구 | 하는 일 |
|---|---|
| `web_search` | 자동 엔진. DSH 검색 플러그인 페이지에서 정한 순서로 엔진을 차례로 쓰고, 실패하거나 키가 없거나 결과가 없으면 다음 엔진으로 넘어가요. |
| `engine_search` | 엔진 하나를 골라 검색해요. `korea`(네이버+카카오 합치기), `korea-group`(엔진별로 나눠 보기), `korea-seq`(네이버가 안 되면 카카오), 또는 `exa`·`brave`·`naver`처럼 엔진 이름을 줘요. |

두 도구 모두 `count`("20", "max")로 이번 검색의 결과 수를 정할 수 있어요. 빼면 플러그인 페이지에서 정한 수를 써요.

## 어디서 무엇을 읽나요

- 엔진 순서·결과 수·쓸 엔진: `~/.dsh/profiles/desktop/cordis.patch.yml`의 `@dsh-korean/search` 설정. 검색할 때마다 파일이 바뀌었는지 보고 다시 읽으므로, 플러그인 페이지에서 순서를 바꾸면 다음 검색부터 다른 하네스에도 반영돼요.
- API 키: `~/.dsh/.credentials.yaml`의 `refs`(플러그인 페이지에서 넣은 키), 없으면 환경변수, Exa·Brave는 예전 키 파일(`~/.dsh/exa-api-key` 등)까지 봐요. 키 값은 화면·로그·오류 문구에 나오지 않아요(오류 문구 속 키는 `***`로 가려요).
- YAML은 맥 기본 ruby(`/usr/bin/ruby`)로 읽어요. 새 npm 패키지가 필요 없어요.
- 다른 위치를 쓰려면 환경변수 `DSH_HOME`(기본 `~/.dsh`), `DSH_SEARCH_PROFILE`(프로필 패치 파일 경로)를 주세요.

## 연결하기

Node 22.15 이상이 필요해요. 아래 `<키트>`는 이 저장소를 받은 폴더예요. `node`가 22.15보다 낮으면 그 버전의 `node` 절대 경로로 바꿔 적어요. 키는 어느 설정에도 적지 않아요.

Claude Code:

```bash
claude mcp add --scope user web-search -- node <키트>/plugins/search/mcp-server.js
```

Codex(`~/.codex/config.toml`):

```toml
[mcp_servers.web-search]
command = "node"
args = ["<키트>/plugins/search/mcp-server.js"]
startup_timeout_sec = 20
tool_timeout_sec = 120
```

Antigravity(`~/.gemini/antigravity/mcp_config.json`의 `mcpServers`):

```json
"web-search": { "command": "node", "args": ["<키트>/plugins/search/mcp-server.js"] }
```

연결한 뒤 그 도구를 새로 열면 `web-search`의 두 도구가 보여요. 키트 루트에서 `npm install`을 한 번 해 두어야 해요(엔진 코드가 쓰는 패키지).

## 파일

- `mcp-server.js`: MCP 규약(표준 입출력, 한 줄에 메시지 하나)과 두 도구. 엔진은 `index.js`의 `EngineSearchProvider`·`AutoSearchProvider`·`KoreaSearchProvider`를 그대로 써요.
- `mcp-config.js`: DSH 프로필 설정과 키 파일 읽기.
- 시험: `test/mcp-server.test.mjs`, `test/mcp-config.test.mjs` (실제 `~/.dsh`와 네트워크를 쓰지 않아요).
