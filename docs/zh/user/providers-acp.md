# ACP 提供方

> 本文件为中文翻译，英文原文：[providers-acp.md](../../user/providers-acp.md)。

T3 Code 可以运行来自官方 [ACP Registry](https://agentclientprotocol.com/get-started/registry) 的任何编码代理，或任何本地兼容 ACP 的命令。内置提供方（Codex、Claude、Cursor、Grok、OpenCode、Pi、Antigravity）则直接在 **设置 → 提供方 (Settings → Providers)** 中启用。

T3 Code 在受支持时会协商 ACP v2 预览版，并自动回退到 ACP v1。对于 `claude-agent-acp`，如果你需要 ACP v1，请在该实例的环境覆盖中设置 `CLAUDE_AGENT_ACP_EXPERIMENTAL_V2=0`。

## 添加代理

- **从 ACP Registry 添加 (From the ACP Registry)**：打开 **设置 → 提供方 → 添加提供方 (Add provider) → 显示更多 (Show more)**，搜索与你的服务器兼容的代理，点击 **添加 (Add)**，并完成登录。Registry 中的代理是第三方代码——添加前请审查代理的源码与许可证。
- **本地 ACP 命令 (Local ACP command)**：在 **显示更多 → 本地 ACP 命令 (Local ACP command)** 下，输入可执行文件路径/名称、字面参数（每行一个——不做 shell 展开；例如 `dsh` 配 `--profile` 与 `acp`）以及显示名称。AtomCode 的用法相同（`atomcode` 配 `acp`），前提是其提供方配置已指定模型。
- **无 ACP 即无会话 (No ACP, no session)**：只使用自有协议或仅运行 TUI 的代理无法被驱动——T3 Code 的会话需要代理的结构化流。例如，ZCode 没有 ACP 模式，且有一个未公开的私有 `app-server`，因此在其提供 ACP 之前无法在此添加。（评估于 2026-11：一个 Orca 风格的纯终端移植方案被否决——它依赖 Orca 自己的终端标签页、代理钩子监听器与会话保管库子系统，而这些在此处均不存在，且一个抓取 PTY 的原生适配器需要维护者拥有的集成来对接未公开的协议。上游路径是请求 Z.ai 通过其 `app-server` 暴露 ACP；此后 T3 Code 将通过本页面零代码接入 ZCode。）

## 安装与更新

Registry 中的代理运行在你的 T3 Code 服务器上（包括远程访问时），并安装到 `<t3-home>/tools/<agent-id>/<version>/` 下，在提供时进行 SHA-256 校验。T3 Code 会在后台检查 Registry 更新，并在下次刷新提供方时安装它们。设置 **可执行文件覆盖 (Executable override)** 可使用你自己的本地二进制文件。

## 登录

在 **设置 → 提供方** 中打开该代理的账号部分，并点击 **登录 (Sign in)**（若提供多种认证方式，请选择一种）。

- **浏览器登录 (Browser sign-in)**：在你的设备上打开认证 URL，而代理运行在服务器上。
- **终端登录 (Terminal sign-in)**：在服务器上的应用内终端中运行（移动端则使用响应字段）。
- **API 密钥 (API keys)**：在该实例的 **环境 (Environment)** 设置中添加所需变量。

凭据保留在代理自己的存储中；更改共享登录会停止该代理在服务器上正在运行的线程，但保留历史记录。

## 模型、命令与原生会话

- **模型与选项 (Models & options)**：由代理在模型选择器中自动报告。在 **自定义模型 (Custom models)** 下添加未列出的模型 ID。
- **命令与技能 (Commands & skills)**：代理的斜杠命令显示在 `/` 下的 **提供方 (Provider)** 中；以 `$` 为前缀的命令显示在 `$` 技能菜单中。
- **原生会话 (Native sessions)**：在代理支持时，展开其提供方卡片，选择一个项目，然后选择 **列出会话 (List sessions)**，将已有会话导入 T3 Code 线程。
- **文本生成 (Text generation)**：在 **设置 → 线程 (Threads) → 文本生成模型 (Text generation model)** 中选择一个 ACP 模型，以生成标题、提交信息与 PR 描述。

## 权限与终端

Registry 中的代理执行其自身的沙箱与审批规则（可通过模型选项中的模式选择器切换）。当代理请求审批时，T3 Code 会依据线程的[权限模式](./permission-modes.md)进行应答：

- **监督模式 (Supervised)**：在对话中显示审批请求。
- **自动接受编辑 (Auto-accept edits)**：自动批准线程文件夹内的编辑；其他一切都会询问。
- **自动 (Auto)** 与 **完全访问 (Full access)**：自动批准。

文件读取与搜索从不等待审批。Devin 在 T3 Code 终端中运行命令；其他代理运行自己的终端并报告输出/退出状态。

## 检查点

检查点回滚会照常恢复工作区文件。由于 ACP 代理无法回退自身的对话，下一轮次会以保留的对话历史开启新会话。
