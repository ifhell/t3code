# Pi

> 本文件为中文翻译，英文原文：[providers-pi.md](../../user/providers-pi.md)。

在 T3 Code 中运行你已有的 [Pi](https://pi.dev) 安装（**0.84.3+**，Node.js **22.19+**），同时保留 Pi 的模型、认证、扩展、技能与原生会话历史。

## 设置 Pi

1. 在服务器机器上安装 Pi（通过 Pi 的安装器，或 `npm install -g --ignore-scripts @earendil-works/pi-coding-agent`）。
2. 在服务器的终端中运行 `pi` 与 `/login`（远程主机请通过 SSH，或在 Pi 实例的环境变量中设置你的模型提供方的 API 密钥）。
3. 打开 **设置 → 提供方 (Settings → Providers)**，启用 **Pi**，然后刷新。如果 `pi` 不在 `PATH` 中，请设置 **二进制路径 (Binary path)**。

- 在 **启动参数 (Launch arguments)** 中，`--provider` 必须与 `--model` 配对使用。改变 Pi 执行模式或会话选择的标志会被拒绝，因为这些由 T3 Code 管理。
- 使用 `pi update` 更新由安装器管理的 Pi，或通过你的包管理器更新（例如 `nix profile upgrade pi`）。

## 功能与扩展

- **模型、思考与速度 (Models, thinking & speed)**：发现 Pi 的模型、思考级别与 `serviceTiers`（以速度选择器形式呈现）。
- **原生会话 (Native sessions)**：恢复、回滚与同实例分叉使用 Pi 的原生会话文件；切换提供方使用[可移植交接](./portable-handoffs.md)。
- **技能与扩展 (Skills & extensions)**：Pi 的用户技能与受信任的项目技能显示在 `$` 中。扩展的 `select`、`confirm`、`input` 与 `editor` 对话框在输入框中渲染，通知显示在活动日志中，状态文本显示在输入框附近。
- **子代理 (Subagents)**：T3 Code 的 `delegate_task` 会创建完整的子线程；Pi 的示例 `subagent` 扩展也会显示任务进度/结果（只读）。

## 权限模式

- **监督模式 (Supervised)**：在执行命令、编辑文件与使用扩展工具前询问（读取直接进行）。
- **自动接受编辑 (Auto-accept edits)**：允许 Pi 的编辑/写入工具；对命令与扩展工具进行询问。
- **完全访问 (Full access)**：允许所有工具调用，无需提示。

不支持 **自动 (Auto)**（按监督模式运行）。更改模式会重启 Pi 会话并恢复同一对话。请注意，权限约束的是 Pi 的工具调用——而非操作系统沙箱。

## 故障排查

- **不受信任的项目文件夹 (Untrusted project folder)**：如果 Pi 跳过项目扩展/技能/MCP，请在服务器上于该文件夹中运行 `pi`（若设置了 `PI_CODING_AGENT_DIR` 请使用相同的值），运行 `/trust`，然后在该工作树中启动新线程。在启动参数中加入 `--no-approve` 可在不显示提示的情况下保持项目文件禁用。
- **发现失败 (Discovery fails)**：T3 Code 会以 `Pi default` 保持 Pi 可用，以便交互式会话可以处理启动提示。
- **上下文窗口 (Context window)**：启用 **设置 → 外观 (Appearance) → 线程详情 (Thread details) → 上下文窗口 (Context window)**（部分模型提供方仅在首条回复完成后才报告用量）。
