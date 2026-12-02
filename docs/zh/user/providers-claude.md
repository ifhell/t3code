# Claude

> 本文件为中文翻译，英文原文：[providers-claude.md](../../user/providers-claude.md)。

T3 Code 驱动你已安装的 Claude Code 及其登录、技能与插件。初始安装见[提供方设置](./install.md#提供方)。

## 多账号与预设

使用不同的 `CLAUDE_CONFIG_DIR` 目录来隔离多个 Claude 账号或路由预设：

```bash
mkdir -p ~/.claude_personal
CLAUDE_CONFIG_DIR=~/.claude_personal claude auth login
```

在 **设置 → 提供方 (Settings → Providers)** 中添加第二个 Claude 实例（移动端为 **添加 Claude 账号 (Add Claude account)**），将 **CLAUDE_CONFIG_DIR 路径 (CLAUDE_CONFIG_DIR path)** 指向 `~/.claude_personal`（留空则使用默认目录）。请始终使用 `CLAUDE_CONFIG_DIR` 而非 `HOME`，以保持系统钥匙串路径不变。

- 已有线程只能在共享同一配置目录的 Claude 实例之间切换。
- 将 API 密钥与端点覆盖放在 **环境变量 (Environment variables)** 中（而非 **启动参数 (Launch arguments)**）。
- `--settings` 与 `--append-system-prompt-file` 中的路径会把 `~` 展开为服务器的主目录；其他相对路径从该线程的工作区解析。

## 压缩长对话

- **自动压缩阈值 (Auto-compact threshold)**：在 Claude 实例设置中设置 **在以下之后自动压缩 (Auto-compact after)**（`100000`–`1000000` tokens），以在不改变模型上下文窗口的情况下更早触发摘要。
- **手动压缩 (Manual compaction)**：在对话中发送 `/compact`。
- **空闲压缩 (>200k tokens) (Idle compaction)**：配置 **设置 → 提供方 → 高级 (Advanced) → 压缩空闲线程 (Compact idle threads)**（可按实例覆盖）：
  - **当你返回时 (When you return)**（默认）：一旦 Claude 的提示缓存过期（订阅约 1 小时，API/Bedrock/Vertex 为 5 分钟），会在发送按钮旁显示 **压缩 (Compact)** 标签。如果你希望保留完整历史，点击它可切换为 **保留 (Keep)**。
  - **在缓存过期前 (beta) (Before the cache expires)**：在缓存过期前不久、历史仍被缓存时自动发送 `/compact`（若错过则回退到 **当你返回时**）。
  - **从不 (Never)**：禁用空闲压缩提示。

## 引导、用量限制与任务

- **引导 (Steering)**：被引导的消息会等到 Claude 完成当前工具调用后进入同一轮次（若 Claude 退出或丢弃，则排队到下一轮次）。
- **用量限制 (Usage limits)**：轮次中途触达限制时会显示窗口与重置时间；Claude 会保持该轮次直到重置，你也可以停止并在稍后恢复。
- **任务列表 (Task lists)**：在该实例的 **环境 (Environment) → 变量 (Variables)** 中添加 `CLAUDE_CODE_ENABLE_TODO_TOOLS=1`，即可在 Web 与桌面线程中显示 Claude 的任务列表进度。
- **自动模式 (Auto mode)**：使用 Claude Code 的原生自动模式（若在 Claude 的托管、用户或项目设置中设置了 `disableAutoMode`，则禁用）。参见[权限模式](./permission-modes.md)。

## 技能与 MCP 登录

- **技能 (Skills)**：从 `<CLAUDE_CONFIG_DIR>/skills`、项目的 `.claude/skills`（名称冲突时配置目录优先）以及已启用的 Claude 插件（例如 `plugin:review`）加载。通过 `$` 调用。带有 `disable-model-invocation` 的技能需每条消息发送一个。
- **MCP OAuth**：当 Claude MCP 服务器需要登录时，点击线程通知上的 **登录 (Sign in)**，在浏览器中批准，然后将最终重定向 URL 粘贴到 T3 Code（**完成登录 (Finish sign-in)**）。在 `claude.ai` 上添加的连接器改为在那里认证。

## Claude in Chrome

要在 T3 Code 线程中使用 [Claude in Chrome 扩展](https://code.claude.com/docs/en/chrome)，请在 Claude 实例设置的 **启动参数 (Launch arguments)** 中加入 `--chrome`（对新会话生效）。需要直接的 Anthropic `/login` 套餐——不支持 API 密钥、`setup-token`、Bedrock/Vertex 或 WSL。

## OpenRouter 与本地路由

创建一个拥有独立配置目录的单独 Claude 实例（例如 `~/.claude_openrouter`；若其中缓存过 Anthropic 登录，请先运行 `/logout`），并设置 **环境变量 (Environment variables)**：

| 变量                   | 值                            |
| ---------------------- | ----------------------------- |
| `ANTHROPIC_BASE_URL`   | `https://openrouter.ai/api`   |
| `ANTHROPIC_AUTH_TOKEN` | 你的 OpenRouter API 密钥（标记为敏感） |
| `ANTHROPIC_API_KEY`    | 显式留空                      |

通过实例设置中的 **添加自定义模型 (Add custom model)** 添加未列出的 OpenRouter 模型。本地路由配置参见 [OpenRouter Claude Code 指南](https://openrouter.ai/docs/cookbook/coding-agents/claude-code-integration) 或 [Claude Code Router](https://github.com/musistudio/claude-code-router)。
