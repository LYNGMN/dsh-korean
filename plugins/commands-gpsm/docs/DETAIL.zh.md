# GPSM 命令

在 DeepSeek Harness（DSH）中按开发角色选择并组合使用 `gstack`、`pstack`、`superpowers`、`matt` 四套技能包。插件将内置的 17 个角色指引（若存在 `~/.agents/skills/gpsm` 则优先使用）展示为 `/` 菜单中的 **GPSM** 分组，并在发送时将所选指引正文按本机环境调整后放入消息。若缺少这四套技能包，可用 `/gpsm-setup` 检查并补齐。

非 DeepSeek 官方插件。

## 使用方法

1. 在 DSH 插件页面启用 **GPSM 命令**。首次使用时，在输入框键入 `/gpsm-setup` 查看四套技能包能否在 DSH 中调用，再用 `/gpsm-setup 安装` 补齐缺少的部分。
2. 在输入框键入 `/` 并从 **GPSM** 分组选择角色，或输入命令名/关键字筛选（如 `/gpsm-re`、`/rev`）。
3. 插入如 `GPSM · 代码审查` 的标签后，在其前后补充当前任务描述并发送。
4. AI 会列出对应技能，结合上下文推荐 1–2 个并说明理由，等待你选定后再执行。

输入示例：

- `/gpsm-plan` 重新设计 OAuth 登录流程
- `/gpsm-review` 合并计费模块 PR 前检查改动
- `/gpsm-test` 为接口超时问题补写回归测试
- `/gpsm` 查找当前阶段适用的角色

## 支持功能

| 功能 | 说明 | 工具与路由 |
|---|---|---|
| `/` 菜单 GPSM 分组 | 在命令（1）与技能（2）之间（`order: 1.5`）添加 **GPSM** 分组，支持按角色名、命令名及子序列搜索。 | `/` 菜单 → **GPSM** |
| 角色标签展示 | 输入时插入 `GPSM · <角色>` 标签，发送后的气泡中也仅显示简洁标签而非整段指引正文。 | `inputTriggers`、`conversation.user.text.node` |
| 发送时实时展开 | 发送消息时通过 `GET /api/dsh-gpsm`（`no-store`）重新读取最新正文并以 `<gpsm-guide>` 块发给 AI。 | `GET /api/dsh-gpsm` |
| 技能包检查与安装 | `/gpsm-setup` 按技能包列出已就绪的技能、仅以原名（`/review`）存在的技能和缺少的技能；`/gpsm-setup 安装` 仅按固定提交下载缺少的技能包，并创建 `~/.dsh/skills/<包>-<名称>.md` 包装文件。指引中有缺少的技能时，AI 会通过 `gpsm_setup` 工具建议安装，须由用户在 DSH 审批窗口中亲自点击批准才会安装。 | `/gpsm-setup`、`gpsm_setup` |
| 按本机调整正文 | 发送时用实际路径填写指引中的“可执行文件”表，为缺少的技能标注“未安装”，为仅以原名存在的技能标注本机尚无 GPSM 名称（并附上当前的 `/名称`）。菜单行中也会显示这些数量。 | `GET /api/dsh-gpsm` |
| 9 种语言界面 | 为内置 17 个角色（`gpsm` 列表及 `plan`、`architect`、`code`、`test`、`debug`、`check`、`review`、`refactor`、`ui`、`perf`、`security`、`explain`、`docs`、`ship`、`parallel`、`retro`）提供 9 语言名称与摘要。 | `ROLE_TITLE`、`ROLE_SUMMARY` |

指引文件仅作只读。只有在用户键入 `/gpsm-setup 安装` 或在审批窗口中允许 `gpsm_setup` 时才会写入文件，且不会改动已有文件。

## 限制说明

- **数量与大小**：内置多语言标题与摘要覆盖含 `gpsm` 总览在内的 17 个角色；更多自定义 `gpsm-*` 文件将直接采用文件中的标题和摘要。
- **调用限制**：不请求外部 API。菜单与正文仅通过本地 Host 路由 `GET /api/dsh-gpsm` 读取磁盘文件（窗口聚焦自动刷新间隔不少于 5 秒）。只有 `/gpsm-setup 安装` 会用 `git` 下载 GitHub 仓库，每套技能包一次。
- **登录与权限**：无需账号或 API 密钥。菜单只需主目录的读取权限；安装需要 `git` 可执行文件以及 `~/.agents/sources`、`~/.dsh/skills` 的写入权限。AI 调用的 `gpsm_setup` 无论权限设置如何，始终弹出审批窗口。
- **数据时效**：打开菜单、切换窗口聚焦（5 秒冷却）以及发送消息时都会以 `cache-control: no-store` 重新读取磁盘文件，修改后无需重启 DSH 即可生效。
- **不支持的功能**：不会运行下载的技能代码。需要 gstack 的 `bin/` 工具或浏览器（`browse`）的步骤，须另行完成 gstack 官方安装（`./setup`，需要 bun）。不会把已下载的源文件升级到新版本，部分 `pstack` 流程仅限 Claude Code / Codex。`codex`、`claude-code`（gstack）、`using-superpowers`、`poteto-mode`、`poteto-help`（pstack）在 DSH 中有意排除。新建的包装文件可能需要用 ⌘Q 退出并重新打开 DSH 后才会出现在 `/` 菜单中。若 `~/.dsh/skills/gpsm*.md` 中存在同名文件会导致 `/` 菜单重复显示。仅支持 Web GUI，无头/CLI 环境不可见。
- **服务状态**：依赖 DSH 的 `inputTriggers`、`uiConversation.userText` 与 `conversation.user.text.node` 插槽；若外部技能包结构变更，指引也需同步调整。安装需要能访问 GitHub（`garrytan/gstack`、`obra/superpowers`、`backnotprop/pstack`、`mattpocock/skills`），固定提交会随本插件版本升级一同更新。
- **费用**：插件免费；但展开后的完整指引正文会计入发送给模型的输入令牌用量。
- **隐私与存储**：不向外部发送任何信息。安装时会将源文件下载到 `~/.agents/sources/<作者>/<仓库>`（若该位置已有其他文件夹，则下载到 `~/.dsh/dsh-gpsm/sources`），并在 `~/.dsh/skills/<包>-<名称>.md` 创建包装文件。四套技能包全部下载约占用 150MB。发送消息时，展开的正文与用户输入会发送至当前 LLM 服务商。
- **地区与语言**：无地区限制。内置 17 个角色的菜单名称、摘要、标签和引导头支持全部 9 种 DSH 语言，而 `SKILL.md` 正文及自定义角色内容保持磁盘文件原有语言。
- **网络**：菜单加载与标签渲染可离线运行。发送消息获取 AI 推荐需要连接所用模型服务商，用 `/gpsm-setup 安装` 下载源文件需要连接 GitHub（通常几十秒）。

## 停用与卸载

- 暂时停用：在 DSH 插件页面关闭此卡片。
- 卸载：运行 `./install.sh --remove` 或在插件页面点击 **移除**。安装生成的文件会保留，请删除 `~/.dsh/skills` 中第一行下方带有 `@dsh-korean/commands-gpsm` 标记的文件以及 `~/.dsh/dsh-gpsm` 文件夹。下载到 `~/.agents/sources` 的技能包也可能被其他工具使用，请确认后再删除。
