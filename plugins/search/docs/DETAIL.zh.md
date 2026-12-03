# 搜索

将 Exa、Brave、Naver、Kakao (Daum)、You.com、Parallel、Keenable、Tavily、TinyFish、Jina、Firecrawl 与 Bing 共 12 种网页搜索引擎接入 DSH，提供按自定义顺序依次尝试的 **自动搜索（`auto`）**、韩国组合搜索（`korea`、`korea-group`、`korea-seq`）、`/` 菜单中的搜索分组（`/search`、`/exa`、`/brave`）以及按会话切换或关闭搜索的按钮。

非 Exa、Brave 或 DeepSeek 官方插件。

## 使用方法

1. 在 DSH 插件页面启用 **搜索**。
2. 在插件详情页配置默认网页搜索引擎（默认为 `auto`）、**自动引擎顺序** 以及各引擎的 API 密钥和 **每次搜索结果数**（无需重启，下次搜索立即生效）。
3. 直接在对话中提问即可使用已设引擎搜索；如需仅在本次请求指定引擎或数量，可在 `/` 菜单 **搜索** 分组中选择 `/search`、`/exa` 或 `/brave`。
4. 点击输入框下方的 **搜索** 按钮，可仅为当前会话固定引擎或关闭网页搜索（重启 DSH 后恢复为 `auto`）。也可以在输入框输入 `/search off` 仅为当前会话移除搜索工具，用 `/search on` 重新开启，输入 `/search` 加一个空格后按 Enter 会显示当前状态。

可用命令示例：

- `/search ko Seoul weather` — 同时搜索 Naver 与 Kakao（共同命中的页面优先）
- `/search naver 30 Seoul weather` — 仅本次搜索从 Naver 获取最多 30 条结果
- `/search exa max Seoul weather` — 仅本次搜索使用 Exa 最大结果数（100 条）
- `/exa Seoul weather` · `/brave 10 Seoul weather` — 单独使用 Exa 或 Brave 搜索
- `/search off` · `/search on` — 仅为当前会话移除或恢复搜索工具（`/search` 加空格后按 Enter 显示当前状态）

## 支持功能

| 功能 | 说明 | 工具与命令 |
|---|---|---|
| 自动顺序搜索 | 按 **自动引擎顺序** 从上到下尝试已勾选引擎，遇失败、空结果或超额（402/429）时切换下一引擎；缺少必需密钥的引擎自动跳过。 | `web_search`（默认 `auto`）/ `/search auto` |
| 12 个独立引擎 | 支持 6 个可免密钥引擎（`you`、`parallel`、`keenable`、`tavily`、`firecrawl`、`bing`）与 6 个需密钥引擎（`exa`、`brave`、`tinyfish`、`jina`、`naver`、`kakao`）。 | `engine_search`、`exa_search`、`brave_search` |
| 韩国组合模式 | Naver + Kakao 并发检索：共同结果优先（`korea`/`ko`）、按引擎分组（`korea-group`/`ko-group`）或顺序回退（`korea-seq`/`ko-seq`）。 | `/search ko`、`/search ko-group`、`/search ko-seq` |
| `/` 菜单单次搜索 | 在问题前指定引擎与结果数（`1`–`100` 或 `max`），发送后折叠为 `搜索 · 引擎` 标签。 | `/search`、`/exa`、`/brave` |
| 按会话切换/关闭 | 仅为当前会话锁定 `web_search` 引擎，或关闭搜索工具并保留 `web_fetch` 网页读取。 | 输入框下方 **搜索** 按钮，`/search off`、`/search on`、`/search`（状态） |

插件会将搜索词发送至所选外部搜索引擎，并仅在 DSH 配置与凭据存储中保留顺序、数量与 API 密钥。

## 限制说明

- **数量与大小**：默认每次返回 10 条结果（`DEFAULT_COUNT: 10`）；命令可指定 `1`–`100` 或 `max`，并受各引擎上限限制：Exa、Naver、Firecrawl、有密钥 You.com 最多 100 条；Kakao、Keenable、免密钥 You.com 最多 50 条；Brave、Tavily、Jina、有密钥 Parallel 最多 20 条；TinyFish、Bing 与免密钥 Parallel（固定）最多 10 条。Exa 摘要长度默认 400 字符（上限 2,000），搜索命令参数上限 4,000 字符（`MAX_ARGS`）。
- **调用限制**：各引擎限额如下：You.com（免密钥 100 次/天，有密钥 60 天约 2 万次）、Keenable（免密钥每 IP 每小时 1,000 次，有密钥 10 万次/月）、Naver（25,000 次/天）、Kakao（30,000 次/天）、TinyFish（12,000 次/天、30 次/分）、Tavily（免密钥每日少量，免费密钥 1,000 额度/月）、Firecrawl（免密钥每 IP 少量，密钥 1,000 额度/月约 500 次）、Exa（每月 $10 额度约 1,400 次）、Brave（每月 $5 额度约 1,000 次）、Jina（注册送 1,000 万 Token 约 1,000 次）、Parallel（免密钥轻量个人使用，绑卡每月 $5 约 5,000 次）、Bing（无固定配额，高频访问可能被拦截或弹出人机验证）。`auto` 遇 402/429（或免密钥 Firecrawl 403）会冷却该引擎 10 分钟（`QUOTA_COOLDOWN_MS`）；单引擎超时默认 20 秒（1–60 秒），`auto` 总预算 50 秒（`AUTO_BUDGET_MS`）。
- **登录与权限**：Exa、Brave、TinyFish、Jina、Naver（`NAVER_CLIENT_ID` + `NAVER_CLIENT_SECRET`）与 Kakao（仅支持 `KAKAO_REST_API_KEY`）需要密钥，未配置时会在自动搜索中跳过。You.com、Parallel、Keenable、Tavily、Firecrawl 与 Bing 可免密钥运行。凭据存储为只读时无法通过界面保存密钥。
- **数据时效**：返回各外部搜索引擎查询当下的实时网页索引结果；`/search` 指定的结果数量授权（`createCountGrants`）有效期为 30 分钟（`COUNT_GRANT_MS`）。
- **不支持的功能**：搜索命令（`/search`、`/exa`、`/brave`）不可携带文件附件。按会话选择的 **搜索** 状态仅存内存，重启 DSH 后恢复为 `auto`；若 DSH 网页搜索选用其他插件的引擎，则会话锁定不生效。Bing 出现人机验证（CAPTCHA）时直接报错而不绕过。免密钥 Firecrawl 在部分 VPN 或代理下可能返回 403。`/search off`、`/search on` 不能附带问题；关闭状态也只存于内存，重启 DSH 后会重新开启。
- **服务状态**：各服务商的免费额度与接口规则可能随时调整（Naver 自 2026-07-31 起优先请求 NAVER API HUB，旧控制台密钥遇 401/403 时自动回退）。
- **费用**：插件本身免费；免密钥与免费额度内无需付费，超出后的额外计费（如 Exa 超过 10 条、Parallel 有密钥超过 10 条、Firecrawl 每 10 条消耗 2 额度、Jina Token 消耗）由对应服务商账号承担。
- **隐私与存储**：搜索词会发送给所选外部引擎。API 密钥保存在 DSH 凭据存储中（Exa 与 Brave 亦支持 `~/.dsh/exa-api-key`、`~/.dsh/brave-api-key` 及环境变量），报错时自动掩码为 `***`，`/api/dsh-search/*` 路由绝不返回密钥。`autoOrder` 与 `counts` 保存在 DSH 配置中；会话模式与冷却状态仅存内存。
- **地区与语言**：无地区限制，但免密钥 Firecrawl 与 Bing 受网络 IP 影响。界面与提示支持全部 9 种 DSH 语言；Bing 默认市场为 `ko-KR`，安全搜索默认为 `moderate`。
- **网络**：必须联网访问外部搜索引擎，断网时搜索请求将失败。

## 配置项

| 键 | 默认值 | 说明 |
|---|---|---|
| `autoOrder` | `exa, brave, you, parallel, keenable, tavily, tinyfish, jina, firecrawl, naver, kakao, bing` | `auto` 使用的引擎与顺序 |
| `count` / `counts` | `10` | 各引擎默认返回条数（受引擎上限约束） |
| `timeoutMs` | `20000` | 单引擎超时时间（毫秒，1,000–60,000） |
| `bingMarket` | `'ko-KR'` | Bing `mkt` 与 `Accept-Language` 参数 |
| `safeSearch` | `'moderate'` | Brave 与 Bing 安全搜索级别（`off`、`moderate`、`strict`） |
| `exa.type` / `exa.snippetChars` | `'auto'` / `400` | Exa 搜索模式与摘要长度（最大 2,000） |

## 停用与卸载

- 暂时停用：在 DSH 插件页面关闭 **搜索** 卡片；若 `web.searchProvider` 仍指向本插件引擎，请在 **设置 → 网页搜索与抓取** 中改选其他引擎。
- 卸载：运行 `./install.sh --remove` 或在插件页移除。凭据存储及 `~/.dsh/exa-api-key`、`~/.dsh/brave-api-key` 中的密钥会保留，需自行清理。
