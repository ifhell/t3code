# Codex

> 本文件为中文翻译，英文原文：[providers-codex.md](../../user/providers-codex.md)。

使用你的 ChatGPT 套餐或已有的 Codex CLI 登录，在 T3 Code 中运行 Codex。

## 使用 ChatGPT 连接

在引导流程中连接，或在 **设置 → 提供方 (Settings → Providers)** 中连接（远程机器请先选择目标环境）。T3 Code 负责管理 Codex 运行时，并通过 OpenAI 为你完成登录。

- 通过 T3 Code 中的 **管理用量 (Manage usage)** 管理共享用量与额度。
- **远程登录 (Remote sign-in)**：如果登录未自动返回，请将完整的 `localhost` 重定向 URL 粘贴到登录面板中。
- **速度选项 (Speed options)**：通过 ChatGPT 共享无法使用 Fast 与 Ultrafast 速度——请改为[使用已有的 Codex 登录](#use-an-existing-codex-login)。
- 断开连接会停止正在运行的线程，但保留历史记录。

## 使用已有的 Codex 登录

在环境的机器上运行 `codex login`，然后在 **设置 → 提供方** 中通过 **手动配置 (Configure manually)** 添加 Codex 实例。安装细节见[提供方设置](./install.md#提供方)。

如果提供方状态检查在较慢的机器上超时，请在服务器环境中设置 `T3CODE_CODEX_PROBE_TIMEOUT_MS=60000` 并重启。参见[提供方检查超时](./install.md#提供方检查超时)。

## 使用多账号

在 **设置 → 提供方** 中添加另一个 ChatGPT 账号，或使用 **影子主目录 (shadow home)** 配置多个 CLI 登录，使工作账号与个人账号可以继续同一批线程：

```bash
mkdir -p ~/.codex_personal
CODEX_HOME=~/.codex_personal codex login
```

| 实例           | CODEX_HOME 路径 | 影子主目录路径      |
| -------------- | --------------- | ------------------- |
| Codex Work     | `~/.codex`      | _（留空）_          |
| Codex Personal | `~/.codex`      | `~/.codex_personal` |

- 两个实例必须共享同一个 **CODEX_HOME 路径**。请保持影子目录精简——不要把你的完整 Codex 主目录复制进去。
- 影子账号需要基于文件的凭据存储（`auth.json`）；参见 [OpenAI 的凭据存储指南](https://learn.chatgpt.com/docs/auth#credential-storage)。
- 如果你需要完全隔离的会话，请使用单独的 **CODEX_HOME 路径**（不使用影子主目录）。

要在对话中途切换账号，请从模型选择器中挑选另一个共享相同 **CODEX_HOME 路径** 的兼容 Codex 实例。

## 功能与选项

- **图像生成 (Image generation)**：当你的 Codex 版本、模型与账号允许时受支持。如果在 Codex 配置中被禁用，请在该实例的 **启动参数 (Launch arguments)** 中加入 `-c features.image_generation=true`（对新会话生效）。
- **异步提问 (Async questions)**：Codex 可以在继续工作的同时提出问题；在问题面板中回答（会引导当前轮次或开启新轮次），或直接关闭而不发送。
- **应用访问审批 (App access approvals)**：直接在对话中响应外部应用访问请求（取决于工具，可为一次性、会话内或永久）。
- **MCP OAuth 登录 (MCP OAuth sign-in)**：点击线程通知上的 **登录 (Sign in)**，在浏览器中批准，然后将最终重定向 URL 粘贴到 **完成登录 (Finish sign-in)**（需要提供方管理权限）。
- **Daybreak**：带有 cyber access 计划的模型会显示 **Cyber Access** 选项（`Standard` 或 `Daybreak`，由 `config.toml` 中的 `daybreak = true` 初始化）。
- **用量限制 (Usage limits)**：达到限制而停止时会显示已耗尽的窗口、重置时间，以及（在工作区套餐下）是需要调整额度还是支出上限。
- **向 OpenAI 反馈 (Feedback to OpenAI)**：在已有的 Codex 线程中发送 `/feedback <description>`，将对话与 Codex 日志上传到 OpenAI。

## OpenAI Chrome 扩展

通过 [OpenAI 的 Chrome 扩展](https://learn.chatgpt.com/docs/chrome-extension) 使用你已登录的 Chrome 配置文件，需要为 Codex 线程建立浏览器连接。对于远程环境，请转发远程页面的端口或使用可访问的 URL——T3 Code 内置的预览浏览器使用其自己独立的会话。
