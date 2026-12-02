# Kiro

> 本文件为中文翻译，英文原文：[providers-kiro.md](../../user/providers-kiro.md)。

使用你的 Kiro 账号、自定义代理、引导、钩子与 MCP 配置，在 T3 Code 中运行 [Kiro CLI](https://kiro.dev/docs/cli/)（V3 引擎）。

## 设置 Kiro

1. 在服务器机器上安装 Kiro CLI：
   - macOS / Linux：`curl -fsSL https://cli.kiro.dev/install | bash`
   - Windows 11 (PowerShell)：`irm 'https://cli.kiro.dev/install.ps1' | iex`
2. 运行 `kiro-cli login`（或在 Kiro Pro+ 上于该实例的环境变量中设置 `KIRO_API_KEY`）。
3. 打开 **设置 → 提供方 (Settings → Providers)**，启用 **Kiro**，然后刷新。如果 `kiro-cli`（通常在 `~/.local/bin`）不在 `PATH` 中，请设置 **二进制路径 (Binary path)**。

## 模型与自定义代理

- **模型 (Models)**：从你已登录的 Kiro 账号列出（除非你的账号/组织设置了其他值，否则默认为 `auto`）。受支持的模型会显示 **推理 (Reasoning)** 强度选择器。
- **自定义代理 (Custom agents)**：在模型旁的 **代理 (Agent)** 选择器中选择内置代理（例如 Spec、Plan）或来自 `~/.kiro/agents` 的用户代理（添加/移除代理后请刷新提供方）。项目的 `.kiro/agents` 尚未列出。线程的模型优先于代理的 `model` 字段。

## 权限模式

- **监督模式 (Supervised)**：对写入与命令进行提示，禁用 Kiro Autopilot，并在轮次结束时请你审查文件变更。
- **完全访问 (Full access)**：在开启 Autopilot 的情况下自动批准工具调用。

不支持 **自动 (Auto)** 与 **自动接受编辑 (Auto-accept edits)**。Kiro 的 **始终允许 (Always allow)**（会在工作区范围内持久生效）仅在 Kiro 未提供一次性选项时显示。

## 引导、分叉与压缩

- **引导 (Steering)**：文本跟进消息会在当前步骤之后加入正在运行的轮次；带图片的消息会重新启动该轮次。
- **分叉 (Forking)**：使用 Kiro 原生的对话复制，复制到所选消息为止。
- **压缩 (Compaction)**：支持 `/compact` 以及 Kiro 的自动压缩。
