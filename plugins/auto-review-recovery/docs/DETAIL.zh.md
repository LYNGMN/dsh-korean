# 自动审查恢复

减少 DSH 自动审查（Auto review）因限流或临时错误失败而直接拦截工具调用的情况。仅拦截自动审查流（`purpose: 'auto-review'`），在临时故障时退避重试，并在重试耗尽后转为由用户手动审批。

非 DeepSeek 官方插件。

## 使用方法

1. 在 DSH 插件页面启用 **自动审查恢复**。
2. 在开启 **Auto review** 的会话中使用，默认参数（`maxRetries: 3`、`initialDelayMs: 500`、`maxDelayMs: 8000`、`jitterRatio: 0.2`、`askOnFailure: true`、`reasonLanguage: 'auto'`）即开即用。
3. 当工具调用前的自动审查遇到 `429`、`5xx` 或超时时，插件会自动等待并重试。
4. 若重试次数耗尽仍失败，将弹出手动审批卡片而非直接阻断工具；如需备用模型，可在 `cordis.patch.yml` 中配置 `fallback`。

## 支持功能

| 功能 | 说明 | 工具与操作 |
|---|---|---|
| 临时错误重试 | 遇到 `RATE_LIMIT`、`SERVER`、`TIMEOUT`、`TRANSPORT`、`EMPTY_RESPONSE` 及 `HTTP_429`/`500`/`502`/`503`/`504` 时按指数退避（初始 500ms、上限 8,000ms、抖动 `0.2`）自动重试。 | `llm/stream` 钩子（`purpose: 'auto-review'`） |
| 流式缓冲保护 | 单次最多缓冲 2,000 个分片或 2 MiB，确认完成后再输出，避免重试时夹杂半截输出。 | `collect` 缓冲 |
| 备用模型切换 | 配置 `fallback`（`{ provider, model }`）后，从第 `fallbackAfter` 次重试（默认 `2`）起改用备用模型审查。 | `fallback`、`fallbackAfter` |
| 手动审批兜底 | 重试耗尽出现 `AUTO_REVIEW_FAILED` 时转为 `ask` 决策，并提供 9 种语言审批提示。 | `tools/pre-execute` 钩子（`askOnFailure: true`） |
| 拒绝原因语言 | `reasonLanguage: 'auto'` 时根据 DSH 界面语言在政策末尾追加提示，使拒绝 `reason` 使用对应语言。 | `reasonLanguage` |

不在磁盘写入任何文件，也不会放行真正的风险拒绝（`AUTO_REVIEW_DENIED`）或擅自返回 `allow`。

## 限制说明

- **数量与大小**：单次审查流缓冲上限为 2,000 个分片（`MAX_COLLECT_CHUNKS`）或 2 MiB（`2 * 1024 * 1024` 字节），超限即中止。审批卡片附带的错误详情截断至 240 字符。配置范围：`maxRetries` 0–10、`initialDelayMs` 10–60,000 ms、`maxDelayMs` 为 `initialDelayMs`–120,000 ms、`jitterRatio` 0–1。
- **调用限制**：无法消除账号本身的速率限制，仅通过重试和手动审批减少工具中断。鉴权错误、配额耗尽（`quota`）、上下文超长或用户取消（`AbortError`/`ABORTED`）不会重试。
- **登录与权限**：沿用 DSH 中配置的模型服务商账号与密钥。触发 `askOnFailure` 时必须由人工点击允许；无审批者的无头运行仍会失败。
- **数据时效**：不适用。不缓存历史数据，仅实时包装工具执行前的自动审查请求。
- **不支持的功能**：未开启自动审查的会话或普通对话流（`purpose !== 'auto-review'`）不受影响；真正的 `AUTO_REVIEW_DENIED` 拒绝保持拦截；未配置 `fallback` 时不会切换模型；通过手动审批兜底放行的调用不经过自动审查。
- **服务状态**：依赖 DSH 的 `llm/stream`、`tools/pre-execute` 钩子及 `AUTO_REVIEW_FAILED` 错误码，DSH 更新后需复查兼容性。
- **费用**：插件免费；重试及 `fallback` 模型请求按所用模型服务商的令牌/调用费率计费。
- **隐私与存储**：不在本地磁盘写入数据。默认仅向原模型重试；启用 `fallback` 时会将审查输入（系统提示与会话工具调用上下文）发送至指定的备用服务商。
- **地区与语言**：无地区限制。审批提示支持全部 9 种 DSH 语言；`reasonLanguage: 'auto'` 会在非英文界面要求使用当前界面语言填写拒绝原因（英文界面保留原提示）。
- **网络**：自动审查需要连接模型 API，断网时会在耗尽重试后转为手动审批或失败。

## 停用与卸载

- 暂时停用：在 DSH 插件页面关闭此卡片即可立即恢复 DSH 原有行为。
- 卸载：运行 `./install.sh --remove` 或在插件页面点击 **移除**，不会残留数据目录。
