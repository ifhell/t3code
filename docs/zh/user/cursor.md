# Cursor

> 本文件为中文翻译，英文原文：[cursor.md](../../user/cursor.md)。

使用你已付费的 Cursor 账号或 `CURSOR_API_KEY`，在 T3 Code 中运行 Cursor 的本地代理。

## 前提条件与登录

- 环境机器上安装 **Node.js 22.13+**。
- 通过浏览器登录或 `CURSOR_API_KEY` 使用 **付费的 Cursor 套餐**。
- 打开 **设置 → 提供方 → Cursor (Settings → Providers → Cursor)** 并选择 **登录 (Sign in)**（在远程环境和已配置的移动实例上同样可用）。

每个 Cursor 实例的登录都与你的 Cursor 编辑器或 CLI 相互独立。已配置的 `CURSOR_API_KEY` 会覆盖浏览器登录。**切换账号 (Change account)** 或 **退出登录 (Sign out)** 会停止该实例正在运行的线程，但保留历史记录（如需提前吊销密钥，请在 Cursor 仪表板中删除它）。

## 能力与限制

- 支持流式文本、推理、工具活动、计划、图片附件、轮次中途的文本引导（带附件的引导或模式变更会重新启动运行），以及 **从此处编辑 (Edit from here)** / 检查点回退（回退到首条消息会开启新的会话）。
- **子代理 (Subagents)**：Cursor 的 `task` 子代理显示为只读的子线程；请向父线程发送消息进行交互。
- **分叉 (Forking)**：使用[可移植交接](./portable-handoffs.md)进入新的 Cursor 会话。
- **云端代理 (Cloud agents)**：尚不支持——运行在你的 T3 Code 工作区中本地进行。
- **权限 (Permissions)**：**完全访问 (Full access)** 会禁用 Cursor 的沙箱；受限模式则启用它。在 Windows 上，Cursor SDK 没有文件系统沙箱，因此在启用 Cursor Auto-review 时，**自动 (Auto)** 与 **监督模式 (Supervised)** 在无文件系统隔离的情况下运行，而 **自动接受编辑 (Auto-accept edits)** 在 Windows 上无法启动。

## MCP 服务器与插件

Cursor 从 `~/.cursor/mcp.json`、`~/.cursor/plugins` 以及（仅在 **完全访问** 下）项目的 `.cursor/mcp.json` 加载 MCP 服务器与插件。

对于 OAuth MCP 服务器，请在启动会话前从项目根目录通过 CLI 进行认证：

```bash
agent mcp login <server>
```

在添加或更改技能、插件或 MCP 登录后，请从命令面板运行 **重启代理会话 (Restart agent session)**。
