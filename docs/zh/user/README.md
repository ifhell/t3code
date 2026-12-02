# T3 Code 用户指南

> 本文件为中文翻译，英文原文：[README.md](../../user/README.md)。

欢迎使用 T3 Code。本指南说明 T3 Code 的工作方式、开始前需要准备什么、可以预期什么，以及在哪里找到每项功能的文档。

## T3 Code 的工作方式

T3 Code 是面向编码代理的开源控制平面。它为已安装在你的电脑（或服务器）上的编码代理提供一套快速、统一的界面，覆盖**桌面端**、**Web 端**（`app.t3.codes` 或本地）和**移动端**（iOS 与 Android）。

### 核心概念

- **主机（环境）与客户端**：T3 Code **服务器**运行在存放你的代码和提供方 CLI 的机器上（你的笔记本、台式机、工作站或 VPS）。你的桌面应用、浏览器和手机是连接到一台或多台环境的**客户端**。
- **T3 Code 不是 harness**：它驱动你已有的代理 harness——Claude Code、Codex、Cursor、Grok Build、Google Antigravity、OpenCode、Kiro、Pi、Muse Code、fx，或任意 [ACP](./providers-acp.md) 代理。你可以在线程中途切换提供方或模型，甚至让一个代理把任务委派给另一个代理。
- **项目**：项目指向环境上的一个文件夹（单个 Git 仓库、[多仓库文件夹](./multi-repo-projects.md)，或普通文件夹）。你也可以启动[不依赖项目](./thread-sidebar.md#不依赖项目启动)的临时线程。
- **线程与工作树**：每个任务都有自己的**线程**。可以在项目的主检出中运行线程，或选择 **新建工作树 (New worktree)** 为其分配独立的 Git 分支和工作目录，使多个代理可以并行工作而互不干扰。
- **权限模式**：按线程控制代理在行动前是否询问（**监督模式 (Supervised)**）、自动批准文件编辑（**自动接受编辑 (Auto-accept edits)**）、使用提供方自动审查（**自动 (Auto)**），或不弹出提示直接运行（**完全访问 (Full access)**）。

## 前置条件与预期

- **自带订阅或 API 密钥**：T3 Code 免费且不转售 token。开始线程前，主机上至少需要一个**已安装并通过认证的提供方**（Codex 可通过 ChatGPT、Google Antigravity 可直接在 T3 Code 中安装并登录）。
- **代码留在你的机器上**：你的代码和提示词直接从主机发往你选择的提供方——从不经过 T3 Code 服务器。
- **主机必须保持唤醒**：你的手机和 `app.t3.codes` 是远程控制器。如果主机关闭或休眠，代理会暂停直到它唤醒。常开主机请使用[后台服务](./background-service.md)。
- **Git 可选，但能解锁最佳功能**：分支、隔离工作树、轮次差异和一键 PR 都需要 Git 仓库（PR/issue 还需要主机上已登录的 CLI 或 token）。
- **不以本地模型为重点**：T3 Code 面向前沿编码代理（不过 Ollama 等 OpenAI 兼容的本地端点可用于轻量[文本生成](./text-generation.md)，例如线程标题）。
- **设备设置与服务器设置**：外观、快捷键绑定偏好和已保存的 PR 视图按设备保存；提供方配置、线程规则、工作树清理和定时任务保存在各个服务器环境中（可按项目覆盖）。

## 快速开始

1. **安装 T3 Code** 到代理将要运行的机器（[安装 T3 Code](./install.md)）。
2. **至少配置一个代理**，通过[欢迎页面](./welcome-page.md)或 **设置 → 提供方 (Settings → Providers)**（例如 `claude auth login` 或 `codex login`）。
3. **打开或克隆项目**并启动线程（[使用线程](./thread-sidebar.md)）。
4. **可选——连接手机或另一台电脑**：在主机上运行 `t3 up`，或在 **设置 → 共享与访问 (Settings → Sharing & access)** 中启用 **T3 Connect**（[远程访问](./remote-access.md)）。

---

## 文档索引

### 入门

- [安装 T3 Code](./install.md) — 桌面应用、`t3` CLI、移动应用、WSL 和提供方设置。
- [欢迎页面](./welcome-page.md) — 首次运行设置，以及导入现有的 Claude、Codex 和 Pi 会话。
- [常见问题 (FAQ)](./faq.md) — 关于定价、订阅、隐私、限制和故障排查的常见问题。
- [来自旧版 T3 Code 的线程](./thread-migration.md) — V1 → V2 数据库迁移与恢复备份。

### 日常工作流

- [使用线程](./thread-sidebar.md) — 启动线程、临时线程、置顶、搁置、休眠、归档和侧边会话。
- [消息与上下文](./composer.md) — 输入框格式、附件、排队/引导、`@` 线程/模型、`#` PR、`/goal`、暂存和回退。
- [权限模式](./permission-modes.md) — 监督模式、自动接受编辑、自动、完全访问、推送钩子提示，以及提供方差异。
- [差异与工作区文件](./diffs.md) — 轮次差异、分支比较、提交视图、文件编辑器和行内审查评论。
- [源代码管理](./source-control.md) — GitHub、GitLab、Forgejo/Gitea、Bitbucket、Azure DevOps、GitCafe、Cursor Origin、Linear 与 Jira issue、PR 审查指南、堆叠和 PR 监视。
- [活动日志](./activity-log.md) — 查看工具调用、隐藏工作日志 / 禅模式，以及屏幕阅读器播报。
- [子代理与委派](./subagents.md) — 并行的 T3 委派子代理与提供方原生子代理。
- [可移植交接中的上下文](./portable-handoffs.md) — 对话上下文如何在提供方切换与分叉之间传递。
- [问题回答中的文件](./question-attachments.md) — 回答代理提问时附加文件与图片。
- [终端](./terminal.md) — 集成的主机终端、回滚上限、自定义 shell 和 fish 配置。

### 工作区工具与媒体

- [内置浏览器](./browser.md) — 预览标签页、配置文件、视口、元素拾取器、标注、录制，以及代理浏览器访问。
- [导入浏览器会话](./browser-import.md) — 将 Chrome、Safari、Firefox、Zen 或 Helium 的 cookie 复制到桌面预览浏览器。
- [将 T3 Code 用作默认浏览器](./default-browser.md) — 在 macOS 上用 T3 Code 打开链接和 HTML 文件。
- [设备](./devices.md) — 实时 iOS 模拟器、Android 模拟器、实体 Android 设备、SSH 设备主机和 Simlock 池。
- [可视化回复与 MCP 应用](./html-renders.md) — 行内 HTML 图表/示意图/原型，以及可交互的 MCP 应用。
- [SnapShots](./snap-shot.md) — 桌面窗口截图，并将辅助功能文本附加到草稿。
- [语音输入](./voice-input.md) — 设备端、环境端和云端的语音转文字听写与转写清理。
- [提示词链接](./prompt-links.md) — 可分享的预填草稿链接和线程链接。

### 项目、自动化与自定义

- [设置与项目覆盖](./project-settings.md) — 作用域继承、置顶/归档项目、工作树清理、定时任务和 Webhook。
- [项目配置（`t3.json`）与操作](./t3-json.md) — 提交进仓库的配置、setup/dev/settle 脚本和 schema 参考。
- [包含多个仓库的项目](./multi-repo-projects.md) — 多仓库文件夹、外部文件夹、子模块和自定义工作树布局。
- [工作流](./workflows.md) — 持久的多阶段 TypeScript 工作流（Labs），支持计划、Webhook 和审批。
- [文本生成模型](./text-generation.md) — 用于标题、提交、PR 描述和语音清理的快速/廉价 API 模型。
- [外观与主题](./appearance.md) — 内置主题、自定义调色板/CSS、背景图片、LaTeX 数学和环境主题。
- [快捷键绑定](./keybindings.md) — 快捷键、`keybindings.json` 语法、`when` 条件和外接键盘。
- [键盘焦点](./keyboard-focus.md) — 完整的键盘工作区导航（`F6`、侧边栏和设置）。

### 提供方

- [Codex](./providers-codex.md) — ChatGPT 登录、CLI/shadow-home 多账户、图像生成、异步提问、Daybreak。
- [Claude](./providers-claude.md) — 多账户 `CLAUDE_CONFIG_DIR`、空闲压缩、技能、MCP OAuth、Claude in Chrome、OpenRouter。
- [Cursor](./cursor.md) — 本地 Cursor SDK 登录、MCP/插件，以及 Windows 沙箱注意事项。
- [Grok Build](./providers-grok.md) — Grok CLI 设置、`XAI_API_KEY`、`GROK_HOME` 和权限。
- [Antigravity](./providers-antigravity.md) — 托管运行时、Google/Vertex 登录方式、技能和配额。
- [OpenCode](./providers-opencode.md) — OpenCode 1.x/2.x、本地与外部服务器、压缩和审批。
- [Kiro](./providers-kiro.md) — Kiro CLI V3、自定义代理和权限。
- [Pi](./providers-pi.md) — Pi 设置、扩展、思考/速度档位和文件夹信任。
- [Muse Code](./providers-muse.md) — Muse CLI、`META_API_KEY` 和限制。
- [fx](./providers-fx.md) — fx 后端、effort、技能和权限。
- [ACP 提供方](./providers-acp.md) — ACP Registry 代理和本地 ACP 命令。

### 远程、移动端与集成

- [远程访问](./remote-access.md) — T3 Connect、局域网/Tailscale 配对、桌面 SSH、多路由故障转移、负载均衡和已链接环境。
- [T3 Connect 故障排查](./t3-connect-troubleshooting.md) — 诊断隧道、端口 7844、DNS、时钟和账户错误。
- [移动端通知](./mobile-notifications.md) — 推送提醒、iOS 实时活动/小组件和 Android 实时更新。
- [访客链接](./guest-links.md) — 与队友在浏览器中共享实时线程（无需账户）。
- [外部代理](./outside-agents.md) — 通过 MCP 将 Claude Code、Codex、ChatGPT 或机器人连接到 T3 Code，以及 `t3 thread` 主机脚本。
- [机密](./secrets.md) — 1Password CLI 引用和线程内的私有代理机密卡片。
- [1Password 服务账户](./secrets-1password-service-account.md) — 使用服务账户 token 的无头 1Password 设置。
- [1Password Connect](./secrets-1password-connect.md) — 使用 Connect 服务器的无头 1Password 设置。

### 运维、监控与管理

- [在后台运行 T3 Code](./background-service.md) — 后台用户服务、`service.env`、Linux OOM 保护，以及 `t3 doctor`。
- [更新 T3 Code](./updating.md) — 更新桌面端、服务器、提供方、Stable/Nightly 通道，以及重启后继续。
- [用量与限制](./usage.md) — token/成本跟踪、自定义模型定价、池化订阅配额、CLIProxyAPI 中枢和 HTTP 配额来源。
- [维护、电源与诊断](./diagnostics.md) — 后台活动配置、保持唤醒、诊断 UI 和 `t3 trace`。
- [CLI 参考（`t3`）](./cli.md) — `t3` 子命令的完整概览。
- [产品使用数据与诊断](./telemetry.md) — 遥测退出、代理反馈、移动端诊断和 OTLP 导出。
- [排查问题](./triage.md) — 让代理调查 T3 Code 缺陷并起草 issue。
- [托管策略](./managed-policy.md) — 通过 JSON、macOS 配置文件以及 Windows GPO/注册表进行的全机企业配置。
- [开源许可证](./open-source-licenses.md) — 在应用中查看第三方许可证声明。
