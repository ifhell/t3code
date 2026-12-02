# Antigravity

> 本文件为中文翻译，英文原文：[providers-antigravity.md](../../user/providers-antigravity.md)。

T3 Code 在你选择的环境中运行 Google 官方的 Antigravity ACP 代理，其 CLI 安装与登录由 T3 管理，与你的终端或 IDE 相互独立。

## 设置 Antigravity

1. 打开 **设置 → 提供方 (Settings → Providers)**（Web 或桌面端），选择你的环境，并启用 **Antigravity**。
2. 安装托管的运行时（需要 1.25+ GiB 可用磁盘空间；支持 macOS Apple Silicon/Intel、Linux x64/ARM64 glibc/musl 以及 Windows x64/ARM64）。
3. 点击 **登录 (Sign in)** 并完成浏览器登录。等待 T3 Code 确认访问权限并加载模型。（安装完成后，你也可以从移动端登录。）

- **远程登录 (Remote sign-in)**：将 Google 完成页面上的临时代码（或完整 URL）粘贴到 T3 Code 的代码输入框中。
- **手动二进制 (Manual binary)**：安装 [Antigravity CLI](https://antigravity.google/docs/getting-started) 并将 **二进制路径 (Binary path)** 设置为 `agy`。留空则使用托管运行时（或 `PATH`）。
- **更新 (Updates)**：在提供方设置中点击 **更新 Antigravity (Update Antigravity)**。T3 Code 需要 Antigravity **1.5.1+**（建议 1.5.12+）；正在运行的线程会在其原有的运行时上完成。

### 登录方式

在 Antigravity 实例设置中选择 **登录方式 (Sign-in method)**：

| 方式                              | 凭据                                                                    |
| --------------------------------- | ----------------------------------------------------------------------- |
| **Google 账号 (Google account)**  | 个人 Google 浏览器登录                                                  |
| **Gemini Enterprise**             | 浏览器登录、GCP 项目与 GCP 位置                                         |
| **Gemini API key**                | API 密钥（无需浏览器）                                                  |
| **Agent Platform / Vertex AI**    | API 密钥，或 GCP 项目 + 位置配合应用默认凭据 (Application Default Credentials) |

API 密钥存储在 `settings.json` 之外，环境中的 `GEMINI_API_KEY` / Google 环境变量不会覆盖该实例已配置的方式。

## 模型、计划与目标

- 模型（包括你的套餐所包含的 Claude 与 GPT）与思考级别来自你的 Antigravity 账号。
- 使用 `/plan` 进行规划，使用 `/compact` 进行摘要（如果你的运行时支持），或使用 `/clear` 开启新会话。
- **从此处编辑 (Edit from here)** 会在保留对话历史的情况下开启新的 Antigravity 会话。
- **原生目标 (Native goals)**：在运行时支持时发送 `/goal <objective>`。使用 **停止 (Stop)** 中断，然后在开始新工作前告知 Antigravity 停止追求该目标（不支持 `pause`/`resume`/`clear`）。
- **子代理 (Subagents)**：批量化的子代理活动可通过 **子代理工作 (Subagent work)**（移动端为 **工作 (Work)**）以只读方式查看。
- Antigravity 在启动时会在工作区中创建空的 `.gemini/skills` 与 `.agents/skills` 目录（不被 Git 跟踪）。

### 技能与附件

- **项目技能 (Project skills)**：按优先级顺序从 `.gemini/skills`、`.agents/skills`，然后是 `.agent/skills` 加载。
- **全局技能 (Global skills)**：从 `~/.gemini/config/skills` 或 `~/.gemini/antigravity-cli/skills` 加载（将 `~/.agents/skills` 列入 `~/.gemini/config/skills.json` 或 `.agents/skills.json` 即可包含它）。
- **附件 (Attachments)**：图片与音频直接发送给模型；PDF 与文本文件作为文档加载；视频及其他文件传递已保存的文件路径（受支持的视频会以原生方式发送给 Gemini 模型）。

## 多账号与移除

在 **设置 → 提供方** 中为每个 Google 账号添加单独的 Antigravity 实例（运行时在磁盘上共享）。

| 操作                                | 效果                                                    |
| ----------------------------------- | ------------------------------------------------------- |
| **禁用 (Disable)**                  | 停止会话；保留已保存的登录与历史记录。                  |
| **退出登录 (Sign out)**（或对话中的 `/logout`） | 停止会话并移除已保存的登录；保留历史记录。              |
| **移除已下载的运行时 (Remove downloaded runtime)** | 在实例禁用后删除共享运行时；保留凭据。                  |

## 用量与故障排查

- T3 Code 不读取你 Google 账号的 Antigravity 配额；**用量 (Usage)** 显示来自 Antigravity 本地历史的 tokens 与成本。
- 使用 **刷新提供方状态 (Refresh provider status)**（Web/桌面端）或 **刷新模型 (Refresh models)**（移动端）重新加载模型与访问权限。
- 对于 `SUBSCRIPTION_REQUIRED` 或账号限制错误，参见 [Google 的账号套餐](https://antigravity.google/docs/plans)。
