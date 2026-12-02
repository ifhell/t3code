# T3 Code 文档

> 本文件为中文翻译，英文原文：[README.md](../README.md)。

## 使用 T3 Code

初次使用 T3 Code？请从 **[用户指南与索引 (User Guide & Index)](./user/README.md)** 开始，了解 T3 Code 的工作方式、前置条件、预期行为，以及完整的功能指南目录。

### 基础

- [安装 T3 Code](./user/install.md) · [欢迎页面](./user/welcome-page.md) · [常见问题 (FAQ)](./user/faq.md)
- [使用线程](./user/thread-sidebar.md) · [消息与上下文](./user/composer.md) · [权限模式](./user/permission-modes.md)
- [差异与工作区文件](./user/diffs.md) · [源代码管理](./user/source-control.md) · [子代理与委派](./user/subagents.md)
- [设置与项目覆盖](./user/project-settings.md) · [项目配置（`t3.json`）](./user/t3-json.md) · [多仓库项目](./user/multi-repo-projects.md)

### 工作区工具与自动化

- [内置浏览器](./user/browser.md)（[导入会话](./user/browser-import.md) · [默认浏览器](./user/default-browser.md)） · [设备](./user/devices.md)
- [终端](./user/terminal.md) · [可视化回复与 MCP 应用](./user/html-renders.md) · [SnapShots](./user/snap-shot.md) · [语音输入](./user/voice-input.md)
- [工作流](./user/workflows.md) · [文本生成模型](./user/text-generation.md) · [提示词链接](./user/prompt-links.md)
- [活动日志](./user/activity-log.md) · [外观与主题](./user/appearance.md) · [快捷键绑定](./user/keybindings.md) · [键盘焦点](./user/keyboard-focus.md)

### 远程、安全与运维

- [远程访问](./user/remote-access.md) · [T3 Connect 故障排查](./user/t3-connect-troubleshooting.md) · [移动端通知](./user/mobile-notifications.md) · [访客链接](./user/guest-links.md)
- [外部代理 (MCP)](./user/outside-agents.md) · [机密](./user/secrets.md)（[1Password 服务账户](./user/secrets-1password-service-account.md) · [1Password Connect](./user/secrets-1password-connect.md)）
- [后台服务](./user/background-service.md) · [更新 T3 Code](./user/updating.md) · [用量与限制](./user/usage.md) · [维护与诊断](./user/diagnostics.md)
- [CLI 参考（`t3`）](./user/cli.md) · [产品使用数据](./user/telemetry.md) · [托管策略](./user/managed-policy.md) · [排查问题](./user/triage.md) · [V1 迁移](./user/thread-migration.md) · [可移植交接](./user/portable-handoffs.md) · [问题附件](./user/question-attachments.md) · [开源许可证](./user/open-source-licenses.md)

### 提供方

[Codex](./user/providers-codex.md) · [Claude](./user/providers-claude.md) · [Cursor](./user/cursor.md) · [Grok Build](./user/providers-grok.md) · [Antigravity](./user/providers-antigravity.md) · [OpenCode](./user/providers-opencode.md) · [Kiro](./user/providers-kiro.md) · [Pi](./user/providers-pi.md) · [Muse Code](./user/providers-muse.md) · [fx](./user/providers-fx.md) · [AtomCode](./user/providers-atomcode.md) · [DeepSeek Harness](./user/providers-dsh.md) · [ACP 提供方](./user/providers-acp.md)

---

## 参与 T3 Code 开发

请先阅读[开发运行手册](./operations/00_development.md)、[贡献政策](../../CONTRIBUTING.md) 和 [商标政策](../../TRADEMARK.md)。

内部文档记录架构决策、信任边界、约定，以及仅凭源代码无法解释的横切陷阱。大多数代码改动不需要更新内部文档。新增任何内容前，请遵循[文档规则](../../AGENTS.md#documentation)。

### 内部文档（按阅读顺序）

- [00 · 术语表](./internals/00_glossary.md)
- [01 · 架构](./internals/01_architecture.md)
- [02 · Effect 服务](./internals/02_effect-services.md)
- [03 · 提供方](./internals/03_providers.md)
- [04 · 环境认证](./internals/04_environment-auth.md)
- [05 · 远程环境](./internals/05_remote.md)
- [06 · T3 Connect](./internals/06_t3-connect.md)
- [07 · 服务器更新](./internals/07_server-updates.md)
- [08 · 产品分析](./internals/08_product-analytics.md)
- [09 · 连接运行时](./internals/09_connection-runtime.md)
- [10 · Web UI](./internals/10_web-ui.md)
- [11 · 移动端布局](./internals/11_mobile-layout.md)
- [12 · 移动端导航](./internals/12_mobile-navigation.md)
- [13 · 移动端开发生命周期](./internals/13_mobile-development.md)
- [14 · 翻译 UI（i18n）](./internals/14_i18n.md)
- [15 · 测试](./internals/15_testing.md)
- [16 · 性能回归检查](./internals/16_performance-regressions.md)
- [17 · 脚本](./internals/17_scripts.md)

### 运行手册

- [00 · 开发与本地构建](./operations/00_development.md)
- [01 · 开发容器](./operations/01_devcontainer.md)
- [02 · T3 Connect 设置](./operations/02_connect-setup.md)
- [03 · 发布](./operations/03_release.md)
- [04 · 可观测性](./operations/04_observability.md)
- [05 · 中继可观测性](./operations/05_relay-observability.md)
