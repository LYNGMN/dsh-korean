# 手机工作区

通过手机端可安装网页应用（PWA）同步查看本机 DSH 会话、发送消息、处理审批与提问并查看代码变更。网关仅在本地 `127.0.0.1:3090` 监听，远程访问通过 Cloudflare Tunnel 与 Cloudflare Access 完成。

非 DeepSeek 官方插件。

## 使用方法

1. 在 DSH 插件页面启用 **手机工作区**。
2. 在 Mac 上安装 `cloudflared` 并创建 Cloudflare Tunnel 与 Access 应用（详见 [Cloudflare 配置指南](setup-cloudflare.md)）。
3. 在工具包目录运行配置助手，保存手机访问域名、Access 团队域名、AUD 标签、允许的邮箱和隧道令牌：
   ```bash
   node plugins/handheld/scripts/configure.mjs
   ```
4. 重启 DSH Desktop。
5. 在手机浏览器打开 `https://<域名>/h/`，完成 Access 登录后添加到主屏幕。
6. 从主屏幕图标打开应用，在设置中开启通知并发送测试通知。

## 支持功能

| 功能 | 说明 | 路由与功能 |
|---|---|---|
| 会话与工作区 | 查看会话与工作区列表，新建会话或在指定消息节点分叉会话。 | `/h/`、`/h/api/sessions`、`/h/api/workspaces` |
| 实时对话与发送 | 查看流式回复、思考过程与工具输入输出；生成中可选择排队或插话发送。 | `/h/live`、`/h/api/sessions/:id/prompt` |
| 队列与运行控制 | 编辑、删除或插话发送待发消息，并可中止当前运行。 | `/h/api/sessions/:id/queue/:itemId`、`cancel` |
| 审批、提问与计划审阅 | 手动点击允许、拒绝或提交回答，绝不自动审批。 | `/h/api/pending/:id` |
| Web Push 推送通知 | 为审批请求、提问、计划审阅和回复完成发送 VAPID（`ES256`）推送（最多 20 台设备）。 | `/h/api/push/*` |
| 代码变更、文档与 Git 阶段 | 查看每轮与工具的代码 diff、工作区 Markdown 文档（`.md`/`.markdown`）、计划清单及只读 Git 阶段。 | `DiffSheet`、`document`、`stages` |
| 命令、模型与子智能体 | 查看并运行斜杠命令、切换模型、浏览器语音输入（视浏览器支持而定）及只读查看子智能体对话。 | `commands`、`model`、`subagents` |

仅在用户明确发送消息、修改队列、中止运行、切换模型或提交审批/问答结果时才向 DSH 写入；Git 阶段、文档与子智能体查看均为只读。

## 安全机制

- 网关仅绑定 `127.0.0.1:3090`，所有远程请求均校验证书签名、签发方、AUD 与允许邮箱（Cloudflare Access `RS256` JWT）；未配置 Access 时拒绝一切外部请求。
- 写入请求（`POST`）和 WebSocket（`/h/live`）连接必须匹配配置的 `publicOrigin`。
- 审批仅在手机页面或 Android 通知操作按钮被人工点击时发出。
- 隧道令牌仅通过 `TUNNEL_TOKEN` 环境变量传给 `cloudflared`，不写入命令行或日志。

## 限制说明

- **数量与大小**：单条消息和斜杠命令上限 100,000 字符，API 请求体上限 256 KiB，WebSocket 帧上限 64 KiB（超出时分帧发送），会话缓存上限 512 KiB。历史记录每次加载 20 条（工作状态 30 条，计划扫描每页 100 条），Markdown 文档上限 512 KiB，Git 阶段最多扫描 40 个仓库、20 条提交与 30 个待提交文件。单连接最多实时监听 4 个会话（空闲流 30 个、总计 200 个），推送订阅上限 20 台设备。
- **调用限制**：插件本身无调用配额，但受 Cloudflare Tunnel/Access 会话有效期（建议 24 小时）及浏览器推送服务（Apple、Google、Mozilla、Microsoft）限制。Access 公钥至少间隔 30 秒拉取并在 1 小时后刷新。
- **登录与权限**：远程访问需要 Cloudflare 账号、域名和 Access 应用（`teamDomain`、`audience`、`allowedEmails`）。未配置 Access 时拒绝所有外部请求。
- **数据时效**：会话、消息、队列和待处理审批通过 WebSocket 实时同步。Git 阶段按请求读取，PR 状态缓存 30 秒、主分支缓存 60 秒、仓库列表缓存 10 秒。
- **不支持的功能**：不支持从手机上传图片或文件附件；子智能体对话为只读（不可发消息、中止、切模型、执行命令或分叉）；不可打开工作区外文件或非 Markdown 文件；不可直接执行 Git 推送、合并或部署；不可修改 DSH 插件或本体设置。iOS 端需 iOS 16.4 及以上且从 Safari 添加到主屏幕启动才能接收推送。
- **服务状态**：需宿主机保持 DSH Desktop 运行并连线。DSH 内部接口或 `cloudflared` 更新后需重新确认兼容性。
- **费用**：插件本身免费；远程访问需自备域名与 Cloudflare 服务（Tunnel 与 Zero Trust Access 免费或付费套餐）。
- **隐私与存储**：会话和代码保留在本机 DSH，远程流量仅经用户自建 Cloudflare Tunnel 与 Access 传输。配置文件（`config.json`、`settings.json`）、VAPID 密钥（`vapid.json`）、订阅记录（`subscriptions.json`）及 `tunnel-token` 以仅限所有者权限（`0600`，目录 `0700`）保存在 `~/.dsh/dsh-handheld/`（或 `$DSH_HOME/dsh-handheld/`）。草稿与界面偏好保存在手机浏览器本地。
- **地区与语言**：无地区限制。DSH 插件卡片支持 9 种语言，手机应用界面与推送通知支持 10 种语言（简体中文、繁体中文、英语、日语、韩语、西班牙语、法语、德语、俄语、葡萄牙语）。
- **网络**：远程访问、Cloudflare Access 登录与 Web Push 通知均需要宿主机与手机同时联网；宿主机休眠或退出 DSH 将断开连接。

## 配置与连接信息

| 项目 | 路径 / 默认值 | 说明 |
|---|---|---|
| 网关地址 | `127.0.0.1:3090`（路径 `/h/`） | 仅本机回环监听的 HTTP 与 WebSocket 网关 |
| 数据目录 | `~/.dsh/dsh-handheld/`（`$DSH_HOME/dsh-handheld/`） | 存放 `config.json`、`settings.json`、`vapid.json`、`subscriptions.json`、`tunnel-token` |
| `scripts/configure.mjs` | `--origin`、`--team`、`--aud`、`--emails` | Cloudflare Tunnel 与 Access 配置助手 |

## 停用与卸载

- 仅关闭外部访问：将 `~/.dsh/dsh-handheld/config.json` 中的 `"tunnel"` 改为 `false` 并重启 DSH Desktop，或在 Cloudflare 后台删除隧道。
- 停用或卸载插件：在 DSH 插件页面关闭 **手机工作区**，或运行 `./install.sh --remove`；不再需要数据时可手动删除 `~/.dsh/dsh-handheld/`。
