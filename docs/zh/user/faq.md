# 常见问题 (FAQ)

> 本文件为中文翻译，英文原文：[faq.md](../../user/faq.md)。

## T3 Code 是 harness 吗？

不是。harness 把 LLM 变成代理（工具、执行循环和结果）——例如 Claude Code 的 Agent SDK 或 Codex App Server。T3 Code 通过一套快速界面驱动这些 harness；没有至少一个已安装的代理，它无法工作。

自带代理：Claude Code、Codex、Cursor、Grok Build、OpenCode、Google Antigravity、Kiro、Pi、Muse Code、fx，或任意 [ACP 代理](./providers-acp.md)。参见[提供方设置](./install.md#提供方)。（延伸阅读：[什么是 harness？](https://t3.gg/blog/post/what-is-a-harness)）

## 为什么要用 T3 Code 而不是 Claude Code 或 Codex 应用？

- **自带订阅**：在一个地方使用 Claude、Codex 以及你已安装的所有其他代理。
- **远程优先**：在任意机器上运行 `t3 up`，即可从任何地方驱动。
- **原生移动应用**：在 iOS 和 Android 上批准步骤、审查 PR、引导线程。
- **开源（MIT）**：如果你想要不同的东西，可以在自己的品牌下分叉源代码。

## 我可以用自己的 Claude Code 订阅配合 T3 Code 吗？

可以。

## T3 Code 收费多少？

免费。你自行支付模型/代理提供方的费用。T3 Connect 每个账户最多可免费连接 3 台主机（手机和浏览器不计数）。你也可以自托管，或使用局域网/Tailscale。

## 我可以分叉或再分发 T3 Code 吗？

可以，仅限源代码。[MIT 许可证](../../../LICENSE)只覆盖源代码——不覆盖 T3 Code 的商标、名称、字标、徽标或图标。任何公开分叉或构建都必须使用自己的品牌，并明确声明其为非官方且与 T3 Tools, Inc. 无关。参见 [TRADEMARK.md](../../../TRADEMARK.md)。

## 我可以用 T3 Connect 连接超过 3 台机器吗？

可以。从账户菜单 → **T3 Chat → 链接 T3 Chat (T3 Chat → Link T3 Chat)** 关联付费 T3 Chat 账户：T3 Chat Pro 将上限提高到 10 台机器，Premier 提高到 100 台。参见[用 T3 Chat 获得更多机器](./remote-access.md#通过-t3-chat-增加机器数)。

## 为什么我的 Claude 5 小时限制消耗得这么快？

自 v0.1.7 起，T3 Code 中的 Claude 与直接使用 Claude Code 以相同速率消耗你的 5 小时限制（早前 Anthropic Agent SDK 的差异已解决）。如果仍然出现，请在运行代理的机器上[更新 T3 Code](./updating.md)。

## 如何远程使用 T3 Code？

你的代理运行在 T3 Code 服务器所在的位置（桌面端、服务器或 VPS）。在该机器上运行 `t3 up`，然后通过 T3 Connect、局域网、Tailscale 或 [app.t3.codes](https://app.t3.codes) 连接。参见[远程访问](./remote-access.md)。

## 如何在手机上使用 T3 Code？

安装 [iOS](https://apps.apple.com/us/app/t3-code-remote-claude-more/id6787819824) 或 [Android](https://play.google.com/store/apps/details?id=com.t3tools.t3code) 应用，并用 T3 Connect 或配对链接连接到你的电脑。手机是远程控制器——你的主机电脑负责运行代理且必须保持开机。参见[移动应用](./install.md#移动应用)和[远程访问](./remote-access.md)。

## 为什么 T3 Connect 总是断开？

打开 **设置 → 环境 (Settings → Environments)**，选择该机器，然后选择 **详情 (Details)**——第一项失败的检查会指出原因。参见 [T3 Connect 故障排查](./t3-connect-troubleshooting.md)。Tailscale 也是非常好的直接备选方案。

## 使用我的订阅会被封禁吗？

不会。T3 Code 遵守 Claude Code、Codex、Google Antigravity、Grok Build、Cursor 和官方 ACP 绑定的服务条款。

## 我可以为同一个提供方添加一堆账户吗？

T3 Code 有意不包含自动多账户切换器，以避免提供方服务条款封禁的风险。支持添加单独的工作/个人账户（[Codex](./providers-codex.md#使用多账号)、[Claude](./providers-claude.md#多账号与预设)）。对于外部管理的更大池（例如通过 [CLIProxyAPI](https://github.com/router-for-me/CLIProxyAPI)），T3 Code 可以在用量下显示池化限制（[连接中枢](./usage.md#连接-cliproxyapi-枢纽)）。

## 我可以用 API 密钥或 OpenRouter 而不是订阅吗？

可以。在 **设置 → 提供方 (Settings → Providers)** 中添加另一个提供方实例，使用其自己的环境变量和端点（你的订阅设置保持不变）。参见[用于 Claude 的 OpenRouter](./providers-claude.md#openrouter-与本地路由)和[提供方](./install.md#提供方)。

## T3 Code 支持本地模型吗？

不支持。T3 Code 专注于前沿编码代理。

## 我的代码会发到 T3 服务器吗？

不会。代码和提示词从你的机器直接发往你选择的提供方。使用 T3 Connect 时，流量经过 Cloudflare 隧道（你机器上的 `cloudflared`）；T3 的中继负责协调链接，而不代理你的 HTTP/WebSocket 会话。

T3 Code 会发送基本的产品使用事件（提供方、模型、token 总量——不含提示词或文件内容）。可通过 `T3CODE_TELEMETRY_ENABLED=false` 或 `DO_NOT_TRACK=1` 禁用。参见[产品使用数据](./telemetry.md)。

## 工作树正在占用我的磁盘。如何清理？

在 **设置 → 工作树 → 清理 (Settings → Worktrees → Cleanup)** 中启用自动清理或运行 **立即删除 (Delete now)**。参见[存储清理](./project-settings.md#存储清理)。

## 有语音输入吗？

有——iOS、Android 和 macOS 26+ 桌面端支持设备端语音，或在 Web/桌面端/移动端通过已配对的环境使用。参见[语音输入](./voice-input.md)。

## 它支持 Windows、Mac 和 Linux 吗？

支持，三者皆可（桌面应用和 CLI）。注意：Intel Mac 没有独立的 `t3` 二进制文件（那里请使用桌面应用），Windows 用户还可以在 WSL 内运行代理。参见[安装](./install.md)。

## 为什么我的提供方没有显示？

通常是提供方 CLI 未安装、未登录，或不在**服务器机器**的 `PATH` 上（尤其是在版本管理器下）。请先在服务器机器上完成认证（例如 `codex login` 或 `claude auth login`），如有需要在 **设置 → 提供方 (Settings → Providers)** 中设置 **二进制路径 (Binary path)**。
