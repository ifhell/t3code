# 外部代理

> 本文件为中文翻译，英文原文：[outside-agents.md](../../user/outside-agents.md)。

通过 MCP 把外部代理（终端里的 Claude Code 或 Codex、ChatGPT，或任何支持 OAuth 的 MCP 客户端）连接到你的 T3 Code 环境，以读取项目与线程、启动线程并向线程发消息，以及监控事件。

## 快速设置

打开命令面板（`Cmd/Ctrl+K`）并运行 **Use T3 Code in another app (MCP)**（或打开 **Settings → Sharing & access**），选择你的应用，然后按提示操作。

- 云端助手（例如 ChatGPT 或 Claude）要求环境上启用 **T3 Connect**。
- 若还要通过同一连接访问其他机器，请启用 **Settings → Labs → Linked environments** 并[将它们关联起来](./remote-access.md#关联另一个环境)。
- 要复制你所在这台机器的原始 MCP 端点（`https://<environment-address>/mcp`），请使用 **Settings → Sharing & access** 中的 **MCP URL**：隧道开启时它是 T3 Connect 地址，否则是 `localhost` 或 `https://` 地址。对于已保存的远程环境，在 **Settings → Environments → Copy MCP URL** 中打开它的菜单。OAuth 要求 `https://` 或 `localhost`（纯 `http://` 的局域网/Tailscale 地址无法完成 OAuth）。

### CLI 客户端与 ChatGPT

- **Claude Code**：
  ```sh
  claude mcp add --transport http t3 https://<environment-address>/mcp
  claude mcp login t3   # add --no-browser on headless hosts
  ```
- **Codex**：
  ```sh
  codex mcp add t3 --url https://<environment-address>/mcp
  codex mcp login t3    # add --no-browser on headless hosts
  ```
- **ChatGPT / 其他 OAuth MCP 客户端**：添加一个指向 `https://<environment-address>/mcp` 的自定义远程 MCP 服务器，并使用 **OAuth** 认证（无需客户端 ID 或密钥）。

## 批准访问与权限

外部代理首次连接时，需要批准它的登录页面（通过你的 T3 Connect 账号、已获授权的浏览器，或 **Settings → Sharing & access** / `t3 auth pairing create` 生成的一次性配对码）。

- **Read only**：查看项目、线程、提供方和模型。
- **Supervised → Full access**：还可启动、发消息和停止线程，直至授予的权限模式。管理[工作流运行](./workflows.md)或使用跳过审批的代理模式需要 **Full access**（或你的策略允许的最高模式）。
- 登录状态持续 **30 天**；可随时在 **Settings → Sharing & access** 中撤销。

## 可用工具与限制

以运行中的 T3 线程身份执行操作的工具（`delegate_task`、`create_threads`、`request_secret`、`html_render`、`preview_*`、`device_*`、`t3_worktree_handoff`）仅对运行在 T3 Code **内部**的代理有效。

- 使用 `t3_thread_launch` + `t3_thread_wait` / `t3_thread_read` 来运行并跟进工作。
- 显式传入 `projectId` 或 `threadId`（或在 `t3_thread_list` 上使用 `allProjects: true`）。
- **MCP Events (`io.modelcontextprotocol/events`)**：机器人可以通过 HTTPS webhook 轮询、流式接收或订阅（租约最长 1 小时；内存中缓存最近 1,000 条里程碑），以获取轮次、审批、访客、PR 监视和工作流事件。若要在本地测试 webhook，请在服务器上设置 `T3CODE_MCP_WEBHOOK_ALLOWED_HOSTS=localhost,127.0.0.1`。

## 主机脚本（`t3 thread`）

在服务器机器本身上，无需 OAuth 即可直接驱动线程：

```sh
id=$(t3 thread start . "Find why the tests are slow")
t3 thread send "$id" "Now fix it" --wait
t3 thread show "$id"
t3 thread list
```

- 可传入 `--worktree <base-branch>`、`--title` / `--generate-title`、`--provider <id> --model <slug>`、`--option id=value`（例如 Codex 用 `reasoningEffort=high`，Claude 用 `effort=high`），或用 `-` 从标准输入读取提示词。
- `--wait` 会打印回复，并在失败/停止时以 `1` 退出，在等待用户输入时以 `2` 退出。加上 `--json` 可输出包含线程 ID 的结构化结果。
