# Antigravity 命令

将 Google Antigravity CLI 1.5.21 的九个斜杠命令以 `/agy-*` 形式接入 DeepSeek Harness（DSH）Web GUI 的 `/` 菜单。通过内置指令文本（`prompts.js`）与本地 Host 路由 `POST /api/dsh-agy-commands/prepare` 组装消息，无需 Antigravity 账号或外部 CLI。

非 Antigravity 或 DeepSeek 官方插件。

## 使用方法

1. 在 DSH 插件页面启用 **Antigravity 命令**。
2. 在输入框输入 `/` 并从 **Antigravity** 分组选择命令，或输入 `/agy` 后按空格展开为 `/agy-` 并继续键入子命令或关键词筛选。
3. 也可直接输入 `/agy <子命令> <任务>` 或 `/agy-boost <任务>` 后按回车发送。
4. `/agy-plan` 与 `/agy-goal` 会转为 DSH 原生 `/plan`、`/goal` 命令执行；其余七条会将用户输入与 Antigravity 指令拼接后放入会话队列（`session.prompt(..., 'queue')`）。

输入示例：

- `/agy-grill-me 梳理 OAuth 登录设计`
- `/agy-plan 重构计费模块`
- `/agy-boost 排查并修复队列竞态问题`
- `/agy-review-agent`

## 支持功能

| 功能 | 说明 | 命令 |
|---|---|---|
| 计划 | 进入原生 `/plan` 模式，附带调研对齐、计划审批、验证与总结指引（`off` 或留空等同原生 `/plan`）。 | `/agy-plan [off\|消息]` |
| 目标 | 进入原生 `/goal` 模式，附带长期运行与持续验证指令（`pause`、`resume`、`clear` 与留空保持原生行为）。 | `/agy-goal [<目标>\|clear\|edit <目标>\|pause\|resume]` |
| 需求访谈 | 逐分支每次提一个问题并给出推荐答案，直至需求对齐（`ask_user_question`）。 | `/agy-grill-me [任务]` |
| 深度推理 | 选择独立完成或委派给子智能体（`subagent`）进行编码/调研并经改进智能体复核验证。 | `/agy-boost <任务>` |
| 团队协作 | 先做需求访谈，再按通用编排流程生成 `SPEC.md`、里程碑与测试/审查关卡（支持 `[skip-interview]`）。 | `/agy-teamwork [任务]` |
| 学习 | 从当前对话提炼纠偏与成功做法，建议更新规则（`AGENTS.md`）或技能（`~/.dsh/skills`）并在批准后应用。 | `/agy-learn [保留内容]` |
| 调试 | 在消息末尾附带调试协助请求标记。 | `/agy-debug [问题]` |
| 代码审查 | 启动只读审查子智能体并按 `P1`–`P3` 报告问题与结论（实验性）。 | `/agy-review-agent [目标]` |
| 深度智能体 | 将任务交给要求全程实证验证的子智能体执行（实验性）。 | `/agy-deepagent <任务>` |

插件本身不修改本地文件也不发起外部网络请求，仅将输入组装为 `/plan`/`/goal` 命令行或队列提示词。

## 限制说明

- **数量与大小**：单次参数（`args`）上限为 40,000 字符（`MAX_ARGS = 40000`），超出返回 `400 bad-request`。`/agy-teamwork` 附带的指令文本约 5.4 万字符（约 1.4 万 tokens）。DSH 每行仅执行一条命令，不可单行叠加多个斜杠命令。
- **调用限制**：插件无自身限流，但 `/agy-boost`、`/agy-teamwork`、`/agy-review-agent` 与 `/agy-deepagent` 会触发子智能体与多轮调用，受限于所用 LLM 服务商的速率与上下文上限。
- **登录与权限**：无需 Antigravity 账号或 CLI 登录，直接使用当前 DSH 会话模型。`/agy-plan` 和 `/agy-goal` 需当前会话智能体预设包含 `/plan`、`/goal`（默认 `standard` 预设已包含）。
- **数据时效**：指令原文静态内置自 Google Antigravity CLI 1.5.21（`prompts.js`），运行时不会在线拉取更新。
- **不支持的功能**：仅在 **Web GUI** `/` 菜单可用，无头/CLI 模式不可见。不包含纯触发内部装置的命令（`/schedule`、`/browser`、坐标浏览器、macOS 应用控制、`/compact`、`/swarm`）及引导技能。受限于 DSH 子智能体深度为 1，Boost 与 Teamwork 的协调职责由主对话承担。`/agy-teamwork` 仅含通用路径（`teamwork_orchestrator`），不支持文档审阅、Lean 4、数学证明或代码库优化路径。除 `/agy-plan` 与 `/agy-goal` 外，其余七条不接受附件。
- **服务状态**：`/agy-review-agent` 与 `/agy-deepagent` 在原版中亦属实验性功能。依赖 DSH `inputTriggers` 与原生 `/plan`/`/goal`，DSH 或 Antigravity 更新后需重新验证。
- **费用**：插件免费；但多智能体与多轮命令会显著增加模型令牌消耗。
- **隐私与存储**：`index.js` 不读写磁盘或访问网络，不保存持久化数据。`/agy-teamwork` 运行指引中会使用 `~/.dsh/scratch/teamwork/<run_id>/.agents/teamwork/` 临时目录，组装后的消息会发送至当前 LLM 服务商。
- **地区与语言**：无地区限制。菜单与错误提示支持全部 9 种 DSH 语言并识别中/英/韩/日关键词，但追加给 AI 的 Antigravity 指令正文保持英文原文。
- **网络**：菜单展示与 `POST /api/dsh-agy-commands/prepare` 在本地运行；发送命令获取 AI 回复需要连接模型服务商的网络。

## 停用与卸载

- 暂时停用：在 DSH 插件页面关闭此卡片。
- 卸载：运行 `./install.sh --remove` 或在插件页面点击 **移除**，无残留数据目录。
