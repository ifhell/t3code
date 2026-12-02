# 用量与限制

> 本文件为中文翻译，英文原文：[usage.md](../../user/usage.md)。

跨所有已连接环境跟踪 token 用量、缓存命中率、估算的 API 等效费用，以及汇总的订阅配额。

- **打开用量**：点击侧边栏中的 **Usage**，按 `mod+u`（Web/桌面端，且焦点不在终端内），或在移动端选择 **Usage**。
- **快捷操作**（Web/桌面端的 Usage 页面）：`C`（Cost，费用）、`T`（Tokens，Token）、`L`（Limits，限制）、`mod+Shift+1/2/3/4`（24 小时 / 7 天 / 30 天 / 90 天）、`Esc`（返回）。

## 理解你的用量

用量会汇总你所选环境中 Codex、Claude Code、Grok Build、OpenCode、Antigravity、Pi、Muse Code 和 Cursor 的历史记录。估算值反映 API 等效费率（而非你的订阅账单）；**Premium** 显示 Fast/Ultrafast 的附加费用，**Other** 显示提供方报告但未拆分归类的费用。

- **用量访问权限**：T3 Code 只会读取你已开启并允许的代理的本地历史记录。首次打开 Usage 时，它会询问要包含哪些代理；可在 **Settings → Providers → Usage access**（Web/桌面端）中按代理修改你的选择。Grok 和 OpenCode Go 的限制、Claude 的重置额度，以及将 Claude 限制匹配到你的账户，都需要读取该代理的登录状态，因此同样要等待此授权。
- **留存**：服务器默认保留扫描到的用量历史 **92 天**（以便在 Claude 的 30 天清理之后仍保留 Claude 历史）。可在 `<t3-home>/userdata/settings.json` 中修改 `usageHistoryRetentionDays`（例如 `365` 或 `"unlimited"`；视图最多显示 90 天）。
- **自定义数据目录**：支持 `CODEX_HOME`、`CLAUDE_CONFIG_DIR`、`GROK_HOME`、`PI_CODING_AGENT_DIR` / `PI_CODING_AGENT_SESSION_DIR`、`OPENCODE_DATA_DIR`、`ANTIGRAVITY_DATA_DIR` 以及 `XDG_DATA_HOME`（Muse）。请使用绝对路径或 `~/` 路径。设置 `T3CODE_HOST_ID` 可固定容器的主机标识。
- **排除项**：Codex 和 Claude Code 2.0.63+ 的文本生成运行（标题、提交、PR 文本、评审指南）以及未保存已完成轮次记录的 Grok 轮次不计入其中。

## 自定义模型价格与过滤

- **自定义价格与模型映射**：在 **Usage → Model prices** 中打开环境下拉菜单（或在未定价的模型上点击 **Set price**），即可设置每百万输入/输出/缓存 token 的美元价格；或设置 **Map to**，将预览/别名模型 ID 合并到目标模型的统计中。
- **过滤模型**：在 `<t3-home>/userdata/settings.json` 中添加 `usageModelFilter`（在 **Map to** 之前应用）：

```json
{
  "usageModelFilter": {
    "include": [{ "provider": "claude", "model": "orbit-1" }, { "model": "orbit-2" }],
    "exclude": [{ "model": "drift-9" }]
  }
}
```

## 订阅限制

**Usage → Limits** 会按提供方汇总已连接环境和枢纽中的订阅配额（对在多台机器上登录的同一账户进行去重）。

- **在对话中**：在输入框中运行 `/usage-limits`，即可查看当前模型的快照而无需运行代理；或启用 **Settings → Appearance → Thread details → Usage limits**（Web/桌面端）。
- **重置额度**：点击账户分段/行可查看套餐详情，并通过 **Use reset** 使用已存入的 Codex/Claude 重置额度（通过 macOS Keychain 登录的 Claude 无法使用重置）。
- **提供方说明**：
  - **OpenCode**：带用量上报的 OpenCode 2 服务器会显示所连接工作区的 Go 额度和 Console 预算。本地服务器也可通过 Go API 密钥（`OPENCODE_API_KEY`）上报 Go 用量。
  - **Cursor**：通过 `CURSOR_AUTH_TOKEN` 或默认端点的登录/`CURSOR_API_KEY` 上报月度 Auto + API 配额。
  - **Grok**：仅针对 `grok login`（而非 `XAI_API_KEY`）上报计费周期配额。
  - **Muse Code**：在某个线程中运行后才上报会话/每周限制（不会跨重启持久化）。
  - 纯 API 密钥账户通常不会上报订阅限制。
- **移动端小组件**：在 iOS 或 Android 上添加 **Subscription usage** 小组件，即可在主屏幕上监控 Codex 和 Claude 配额。

## 连接 CLIProxyAPI 枢纽

打开 **Settings → Providers → Usage providers → Add hub**，选择环境，然后输入枢纽 URL 和管理密钥。它会在 **Usage → Limits** 中汇总 Codex、Claude 和 Grok 账户（包括 Codex 的 **Use reset**）。如果你希望线程中显示该枢纽的限制，请把提供方的端点配置为同一个 URL。

## 连接 HTTP 配额来源

打开 **Settings → Providers → Usage providers → Add HTTP source**，填入一个 GET 端点（以及可选的 bearer token），该端点需返回：

```json
{
  "version": 1,
  "accounts": [
    {
      "id": "primary",
      "label": "My coding plan",
      "providerInstanceId": "work-codex",
      "windows": [
        {
          "id": "monthly",
          "kind": "monthly",
          "label": "Monthly budget",
          "usedPercent": 35,
          "resetsAt": "2026-12-01T00:00:00Z"
        }
      ]
    }
  ]
}
```

`kind` 取值为 `session`、`weekly`、`monthly` 或 `other`。设置 `providerInstanceId` 可将配额窗口绑定到该实例的线程详情卡片。
