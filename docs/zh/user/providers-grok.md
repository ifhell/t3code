# Grok Build

> 本文件为中文翻译，英文原文：[providers-grok.md](../../user/providers-grok.md)。

使用你的 xAI 订阅或 `XAI_API_KEY`，在 T3 Code 中运行 xAI 的 [Grok Build CLI](https://x.ai/cli)。

## 设置 Grok Build

1. 在运行 T3 Code 服务器的机器上安装 Grok Build CLI（`@xai-official/grok`）。
2. 在该机器上进行认证：
   - 运行 `grok login`（在无头/远程主机上运行 `grok login --device-auth`），**或**
   - 在 Grok 实例的 **环境 (Environment)** 设置中设置 `XAI_API_KEY`。
3. 打开 **设置 → 提供方 (Settings → Providers)**，启用 **Grok Build**，然后刷新。如果 `grok` 不在服务器的 `PATH` 中，请设置 **二进制路径 (Binary path)**。

- **多账号 (Multiple accounts)**：为每个提供方实例使用单独的 `GROK_HOME` 环境变量，以隔离登录与用量。
- **更新 (Updates)**：应用内更新遵循你的安装方式（独立脚本、Homebrew、mise 或 Nix——Nix 与固定版本的安装请通过各自的包管理器更新）。

## 能力与限制

- **模型与选项 (Models & options)**：从 Grok Build 发现模型与推理强度级别。在 **自定义模型 (Custom models)** 下添加未列出的模型。
- **权限模式 (Permission modes)**：支持 **监督模式 (Supervised)**、**自动 (Auto)**（Grok 审查常规操作，并将剩余的审批转发给你）与 **完全访问 (Full access)**。不支持 **自动接受编辑 (Auto-accept edits)**（按监督模式运行）。文件审批提供会话范围内的允许；命令审批按请求进行。
- **技能 (Skills)**：Grok 技能显示在输入框的 `$` 菜单中。
- **用量与限制 (Usage & limits)**：**用量 (Usage) → 限制 (Limits)** 下的订阅限制需要 `grok login`（不支持 `XAI_API_KEY` 或自定义端点）。用量总计只包含带有已保存的已完成轮次记录的轮次。
- **不支持 (Not supported)**：对话回退（**从此处编辑 (Edit from here)**）与 Plan 交互模式开关。

## 故障排查

- **提供方检查超时 (Provider check timeouts)**：在大型目录中启动检查可能需要 9–14 秒。如果发现过程超时，请在服务器环境中设置 `T3CODE_GROK_PROBE_TIMEOUT_MS=60000` 并重启（[提供方检查超时](./install.md#提供方检查超时)）。
