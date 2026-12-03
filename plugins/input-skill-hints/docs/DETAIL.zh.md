# 技能提示

在输入框输入 `/技能名` 后显示灰色参数提示并用 Tab / → 补全选项，使技能菜单说明匹配当前 DSH 语言，去除每行重复的“仅用户”前缀并仅对 AI 也可调用的技能标注“AI 可调用”，支持在 `/` 菜单通过韩语关键词、首字母或英文关键词搜索，并提供 `/skill-hints` 状态检查与命令输出一键复制。仅操作本地技能目录（`~/.dsh/skills`、`~/.agents/skills`）与本地脚本。

非 DeepSeek 官方插件。

## 使用方法

1. 在 DSH 插件页面启用 **技能提示**。
2. 在输入框输入 `/技能名` 即可看到灰色 `argument-hint`（韩语界面）；输入选项前缀后按 **Tab** 或 **→** 可自动补全并附加一个空格。
3. 在 `/` 菜单输入韩语关键词、2 个及以上韩语初声或 2 个及以上英文数字字符，可按简短说明检索技能。
4. 运行 `/skill-hints` 查看当前状态，或运行 `/skill-hints sync` 立即按当前语言同步封装文件说明。

## 支持功能

| 功能 | 说明 | 工具 / 路径 |
|---|---|---|
| 灰色提示与选项补全 | 在全部 9 种 DSH 语言界面显示对应语言的 `argument-hint`，按 **Tab** / **→** 补全 `--` 选项与子命令。 | `--dsh-composer-hint`、合成 `paste` |
| 语言同步与重启提示 | 启动与切换语言时运行 `~/.agents/bin/dsh-sync-skills --apply`，如有更新则弹出重启提示条。 | `sync.js`、`/api/dsh-skill-hints` |
| AI 可调用标注与多语言摘要 | 移除 9 种语言的“仅用户 · ”前缀，在不改动原始 `SKILL.md` 的前提下为仅用户及 AI 可调用技能展示当前语言的简短摘要（含 6 个内置技能）。 | `SKILL_ROW`、`skill-hints.json` |
| 说明关键词与初声搜索 | 在 `/` 菜单中按韩语、中文/日文/西里尔等多语言词或 2+ 英文词搜索当前语言的技能简短说明。 | `installSkillSearch` |
| 状态查看与同步命令 | 显示语言、可调用技能数、缺失韩语摘要数（最多列出 20 个）及同步状态，或立即执行同步。 | `/skill-hints`、`/skill-hints sync` |
| 命令输出一键复制 | 为展开的斜杠命令输出框右上角添加吸顶 **复制** 按钮（排除文件预览与 Markdown 栏）。 | `installCommandCopy` |

仅在运行 `~/.agents/bin/dsh-sync-skills --apply` 时重写 `~/.dsh/skills/*.md` 封装说明；原始 `SKILL.md` 与面向 AI 的描述保持不变。

## 限制说明

- **数量与大小**：Host 缓存技能列表 `2,000 ms`，客户端搜索预处理缓存上限 `2,000` 条。`/skill-hints` 最多列出 `20` 个缺失韩语摘要的技能名。同步脚本超时 `30 s`（`30,000 ms`），窗口获焦刷新节流 `5 s`（`5,000 ms`）。
- **调用限制**：不适用。不访问外部接口，仅读取本地文件与 `/api/dsh-skill-hints`。
- **登录与权限**：无需账号或 API 密钥；自动同步要求存在并可执行（`X_OK`）`~/.agents/bin/dsh-sync-skills`。
- **数据时效**：提示读取 2 秒内的本地文件状态；重写封装文件后需完全退出（`⌘Q`）并重启 DSH 才能在 `/` 菜单看到新说明。
- **不支持的功能**：若 `skill-hints.json` 中某技能缺少对应语言的 `translations` 条目，则保留原 `SKILL.md` 描述；选项补全仅针对 `[…]` 中小写英文选项/子命令，不补全占位符；菜单打开、输入法组合中或光标不在末尾时不拦截 **Tab** / **→**；不覆盖 DSH 原生命令提示；缺少 `dsh-sync-skills` 时跳过自动同步。
- **服务状态**：磁盘封装同步依赖 `~/.dsh/skills/*.md`，而 `/` 菜单中的多语言摘要与输入提示可通过 `/api/dsh-skill-hints` 实时切换。若 DSH 更新变更 `/` 菜单 DOM 选择器或 `--dsh-composer-hint`，部分界面增强可能失效。
- **费用**：免费。
- **隐私与存储**：不向外部发送任何数据。本地读取 `~/.dsh/skills`、`~/.agents/skills` 与 `~/.agents/skill-hints.json`；重启提示关闭状态仅保存在 `sessionStorage`（`dsh-skill-hints:restart-dismissed`）。
- **地区与语言**：无地区限制。`/skill-hints`、重启提示、复制按钮、“AI 可调用”标签、6 个内置技能与 `skill-hints.json` 简短摘要及输入提示全面支持 DSH 全 9 种语言（`ko`、`en`、`zh`、`ja`、`es`、`fr`、`de`、`ru`、`pt`）。
- **网络**：无需网络，支持离线使用。

## 配置与路径

- Host 路由：`GET /api/dsh-skill-hints`（返回 `locale`、`hints`、`labels`、`aiAlso`、`restart`）
- 读取路径：`~/.dsh/skills`、`~/.agents/skills`（前者优先）、`~/.agents/skill-hints.json`、`~/.agents/bin/dsh-sync-skills`

## 停用与卸载

- 停用：在 DSH 插件页面关闭 **技能提示**，即可移除提示、横幅、复制按钮并恢复原生“仅用户”标签；已写入的封装文件保持不变。
- 卸载：运行 `./install.sh --remove` 或在插件页面移除。
