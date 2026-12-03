# 审批规则

减少 DSH 执行工具前弹出的确认窗口，持续允许你批准过的命令并自动放行只读检查。仅在本地处理 DSH 审批流程与本地规则文件，无需账号或 API 密钥。

非 DeepSeek 官方插件。

## 使用方法

1. 在 DSH 插件页面启用 **审批规则**。
2. 只读查询（`git status`、`git diff`、`gh pr view`、`gh api` GET 等）会自动放行，无需手动确认。
3. 当 `bash` 审批卡片出现时，查看按钮上方显示的规则前缀并点击 **始终允许**，即可放行本次调用并将该前缀保存为规则。
4. 在 `/` 菜单中使用 **审批规则**（`/allow`）随时管理规则。
5. 可按需在输入框权限模式菜单中切换 **氛围编程**（`/permission vibe-coding`）或 **仅询问高风险**（`/permission ask-risky`）。

常用命令示例：

- `/allow` — 查看已保存规则和最近询问的命令（最多 10 条）
- `/allow last` — 将刚手动批准的命令保存为全局规则
- `/allow last here` — 将刚批准的命令仅限在该目录内自动允许
- `/allow add npm test` — 手动添加规则
- `/allow remove 1` — 删除第 1 条规则
- `/allow off` · `/allow on` — 暂停或恢复规则及只读预设

## 支持功能

| 功能 | 说明 | 工具与操作 |
|---|---|---|
| 只读默认预设 | 自动放行只读 `git`（`fetch`、`status`、`log`、`diff`、`show`、`rev-parse`、`ls-files`、`blame`、`describe`、`shortlog`、只读 `branch`/`remote -v`）、只读 `gh`、GET `gh api` 及指向 `curlHosts`（默认 `api.github.com`）的 HTTPS `curl` GET。 | `readOnlyPreset: true` |
| 持续允许规则 | 通过 `bash` 卡片上的 **始终允许** 按钮或 `/allow last`、`/allow add` 保存命令前缀。 | **始终允许** 按钮、`/allow` |
| 氛围编程模式 | 项目内编辑、装包、安全清理构建缓存目录（`dist`、`.next`、`build`、`coverage`、`node_modules/.cache` 等）、工作区相对路径 `chmod +x`/`755`、相对路径 heredoc 写文件及只读 MCP 直接放行；仅对项目外修改、危险命令、密钥及写入型 MCP 询问。 | **氛围编程** (`/permission vibe-coding`) |
| 仅询问高风险模式 | 全权限运行且不经过模型自动审查，仅对始终询问列表与受保护的 MCP 弹窗确认。 | **仅询问高风险** (`/permission ask-risky`) |
| 技能目录授权 | 为 `~/.gstack`、`~/.impeccable`、`~/.agents`、`~/.dsh/skills` 及软链接指向的 `skills` 目录授予写入权限，并放行技能/插件目录的只读查询。 | `skillFolders`、`skillReadPreset` |
| MCP 保护与放行 | 自动放行用户安装或配置的 MCP（`allowInstalledMcp`）及 `trustedMcpServers`，未登记 MCP 按 `guardMcpTools` 询问。 | `guardMcpTools`、`allowInstalledMcp` |
| 多语言审批提示 | 为自动审查拒绝与沙盒提权提示补全 9 种 DSH 界面语言翻译。 | 自动生效 |

本插件仅向 `~/.dsh/dsh-approval-rules/rules.json` 写入规则与暂停状态，默认（`allowDangerRules: false`）绝不自动放行高危列表命令，也不会擅自拒绝调用。

## 限制说明

- **数量与大小**：每条规则前缀最多 8 个词、单词最长 120 字符；运行时最多记住 300 条待处理调用（`MAX_CALLS`），`/allow` 最多显示 10 条最近记录（`MAX_RECENT`）。
- **调用限制**：不适用。不请求外部接口，仅评估本地审批钩子与磁盘规则（技能目录缓存 15 秒，已安装 MCP 列表缓存 10 秒）。
- **登录与权限**：无需账号或密钥。规则文件以仅所有者可读写权限保存（目录 `0700`，文件 `0600`）；不在 `headless` 配置文件中运行。
- **数据时效**：`/allow` 修改立即生效；磁盘技能目录与 MCP 列表分别每 15 秒和 10 秒刷新一次。
- **不支持的功能**：含命令替换（`$(...)`）、反引号、文件重定向（`>`）、后台 `&`、here-doc（`<`）、子壳括号及内联执行（`bash -c`、`node -e`、`python3 -c`、`eval`、`xargs`、`env`）和删除/推送默认分支/合并/部署/密钥/外部写入命令无法保存或自动放行。组合命令需每一段均匹配才放行。**始终允许** 按钮仅出现在 `bash` 卡片上。新建会话首屏选择预设可能回退为默认权限，需在会话打开后再切换。
- **服务状态**：依赖 DSH 内部 UI 插槽及 `cordis.patch.yml` 权限预设表覆盖；DSH 更新后需重新验证按钮与图标。
- **费用**：免费。无付费 API 调用，**氛围编程** 与 **仅询问高风险** 跳过模型自动审查，不产生审查令牌费用。
- **隐私与存储**：不对外发送任何数据。规则保存于 `~/.dsh/dsh-approval-rules/rules.json`（或 `$DSH_HOME/dsh-approval-rules/rules.json`），盾牌图标轮廓缓存于浏览器 `localStorage`（`dsh-approval-rules:shield`）。
- **地区与语言**：无地区限制。`/allow`、审批卡片与预设名称支持全部 9 种 DSH 语言。
- **网络**：无需网络，断网状态下同样可用。

## 停用与卸载

- 暂时停用：在 DSH 插件页面关闭此卡片，或执行 `/allow off`。
- 卸载：运行 `./install.sh --remove` 或在插件页面点击 **移除**；如需清理规则文件请手动删除 `~/.dsh/dsh-approval-rules/rules.json`。
