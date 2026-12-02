# OpenCode

> 本文件为中文翻译，英文原文：[providers-opencode.md](../../user/providers-opencode.md)。

在 T3 Code 中运行 OpenCode **1.14.19+** 或 **OpenCode 2.0.18+**。请在服务器机器上安装并认证 OpenCode，然后在 **设置 → 提供方 (Settings → Providers)** 中启用它（参见[提供方设置](./install.md#提供方)）。

## OpenCode 1.x 与 2.x

T3 Code 会自动检测你安装的版本。OpenCode 1.x 为 **有限支持 (Limited support)**。

- OpenCode 2 作为单独的包发布（`@opencode/cli`，例如 `npm install -g @opencode/cli`）。T3 Code 的更新按钮会升级你已安装的包，但不会把 1.x 切换为 2.x。
- 不要在同一台机器上同时运行 1.x 与 2.x——OpenCode 2 会在首次运行时转换共享数据库。已有的 1.x 线程会在 2.x 上继续。

## 本地或外部服务器

- **托管的本地服务器 (Managed local server)**（默认）：将 **服务器 URL (Server URL)** 留空。使用你配置的密码、`OPENCODE_SERVER_PASSWORD` 或生成的密码。
- **外部服务器 (External server)**：在提供方设置中设置 **服务器 URL** 与密码（不会转发本地的 `OPENCODE_SERVER_PASSWORD`）。
- **更新本地服务 (Updating a local service)**：当 **服务器 URL** 指向本地 OpenCode 后台服务时（使用其精确的 host/port——`0.0.0.0` 用 `127.0.0.1`，`[::]` 用 `[::1]`，而非 `localhost`），T3 Code 会升级 CLI 并重启该服务（会中断正在进行的轮次；通过 `opencode service set env <name> <value>` 配置服务环境变量）。其他外部服务器必须手动重启。

## 压缩、审批与目录刷新

- **压缩 (Compaction)**：手动发送 `/compact`，或在 OpenCode 2 的 `opencode.json` 中配置 `compaction`（`auto`、`buffer`、`keep.tokens`）。
- **审批 (Approvals)**：遵循[权限模式](./permission-modes.md)；**自动 (Auto)** 的行为与 **监督模式 (Supervised)** 相同。在受限模式下读取 `.env` / `.env.local` 需要审批（允许 `.env.example`）。**为工作区允许 (Allow for workspace)** 会应用于共享该工作区的所有 OpenCode 会话——在共享服务器上请使用 **仅允许一次 (Allow once)**。
- **刷新配置 (Refreshing config)**：在认证/配置变更后，点击 **刷新提供方状态 (Refresh provider status)**（Web/桌面端）或 **刷新模型 (Refresh models)**（移动端）。本地辅助缓存会在空闲 30 秒后清除；外部服务器可能需要重启。`opencode.json` 中针对特定项目的模型会在打开该项目模型选择器时加载。
