# GPSM 命令

在 DeepSeek Harness（DSH）中按开发角色选择并组合使用 `gstack`、`pstack`、`superpowers`、`matt` 四套技能包。插件读取本地 `~/.agents/skills/gpsm/*/SKILL.md` 与 `~/.agents/skill-hints.json`，在 `/` 菜单展示 **GPSM** 分组，并在发送时将所选角色指引正文展开给 AI。

非 DeepSeek 官方插件。

## 使用方法

1. 在 DSH 插件页面启用 **GPSM 命令**（需存在 `~/.agents/skills/gpsm/*/SKILL.md` 指引文件）。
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
| 9 种语言界面 | 为内置 17 个角色（`gpsm` 列表及 `plan`、`architect`、`code`、`test`、`debug`、`check`、`review`、`refactor`、`ui`、`perf`、`security`、`explain`、`docs`、`ship`、`parallel`、`retro`）提供 9 语言名称与摘要。 | `ROLE_TITLE`、`ROLE_SUMMARY` |

本插件对本地指引文件仅作只读操作，不会写入磁盘，仅在发送时将所选角色正文填入提示词。

## 限制说明

- **数量与大小**：内置多语言标题与摘要覆盖含 `gpsm` 总览在内的 17 个角色；更多自定义 `gpsm-*` 文件将直接采用文件中的标题和摘要。
- **调用限制**：不适用。不请求外部 API，仅通过 `GET /api/dsh-gpsm` 读取本地磁盘文件（窗口聚焦自动刷新间隔不少于 5 秒）。
- **登录与权限**：无需账号或密钥，仅需本地 `~/.agents/skills/gpsm` 与 `~/.agents/skill-hints.json` 的读取权限。
- **数据时效**：打开菜单、切换窗口聚焦（5 秒冷却）以及发送消息时都会以 `cache-control: no-store` 重新读取磁盘文件，修改后无需重启 DSH 即可生效。
- **不支持的功能**：若 `~/.agents/skills/gpsm` 不存在或为空，菜单中不会显示 GPSM 分组。本插件仅传递引导文本以供 AI 推荐，不负责安装或代为运行 `gstack`、`pstack`、`superpowers`、`matt` 本体（例如部分 `pstack` 流程仅限 Claude Code / Codex）。若 `~/.dsh/skills/gpsm*.md` 中存在同名文件会导致 `/` 菜单重复显示。仅支持 Web GUI，无头/CLI 环境不可见。
- **服务状态**：依赖 DSH 的 `inputTriggers`、`uiConversation.userText` 与 `conversation.user.text.node` 插槽；若外部技能包结构变更，需同步更新本地 `SKILL.md`。
- **费用**：插件免费；但展开后的完整指引正文会计入发送给模型的输入令牌用量。
- **隐私与存储**：插件自身不写入任何文件或上报数据，仅读取 `~/.agents/skills/gpsm/*/SKILL.md` 与 `~/.agents/skill-hints.json`；发送消息时，展开的正文与用户输入会发送至当前 LLM 服务商。
- **地区与语言**：无地区限制。内置 17 个角色的菜单名称、摘要、标签和引导头支持全部 9 种 DSH 语言，而 `SKILL.md` 正文及自定义角色内容保持磁盘文件原有语言。
- **网络**：菜单加载与标签渲染可离线运行；发送消息获取 AI 推荐需要连接所用模型服务商。

## 停用与卸载

- 暂时停用：在 DSH 插件页面关闭此卡片。
- 卸载：运行 `./install.sh --remove` 或在插件页面点击 **移除**，`~/.agents/skills/gpsm` 原文件不会被删除。
