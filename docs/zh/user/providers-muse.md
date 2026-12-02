# Muse Code

> 本文件为中文翻译，英文原文：[providers-muse.md](../../user/providers-muse.md)。

在你的 T3 Code 服务器上运行 [Muse Code](https://dev.meta.ai/docs/muse-code)。Muse Code 默认处于禁用状态。

## 设置 Muse Code

1. 在服务器机器上安装 Muse Code，并以运行 T3 Code 的用户身份运行 `muse login`。
2. 打开 **设置 → 提供方 (Settings → Providers)**，选择环境，启用 **Muse Code**（若不在 `PATH` 中请设置 **二进制路径 (Binary path)**），然后刷新提供方状态。

> 注意：提供方状态不会验证登录——如果你已退出登录，轮次会失败，直到你在主机上运行 `muse login`。

- **API 密钥 (API key)**：T3 Code 会忽略继承自服务器的 `META_API_KEY`。要通过 API 密钥而非 `muse login` 为该实例计费，请在该实例的 **环境 (Environment)** 设置中添加 `META_API_KEY`（会覆盖已保存的登录）。
- **多实例 (Multiple instances)**：同一主机上的实例共享 `muse login`，除非为它们指定各自的 `META_API_KEY`。
- **更新 (Updates)**：当 T3 Code 识别出 Muse 启动器时，应用内更新可用；否则请在主机上手动更新 Muse。

## 模型、权限与限制

- **模型 (Models)**：由主机上的 Muse 报告（配置变更后请刷新提供方状态）。如果列出的模型因访问错误而失败，请选择另一个，或在 **自定义模型 (Custom models)** 下添加允许的 ID。
- **权限模式 (Permission modes)**：仅支持 **监督模式 (Supervised)** 与 **完全访问 (Full access)**（**自动 (Auto)** 与 **自动接受编辑 (Auto-accept edits)** 不可用）。
- **技能 (Skills)**：Muse 加载自己的技能（主机上的 `muse skills`）；它们不会显示在输入框的 `$` 菜单中。
- **分叉与回退 (Forks & rewind)**：分叉会以复制的对话上下文开启新会话；不支持对话回退。
- **T3 工具 (T3 tools)**：在可访问时，Muse 可以使用 T3 Code 的 MCP 工具（若不可用，轮次会继续，但不使用这些工具）。
