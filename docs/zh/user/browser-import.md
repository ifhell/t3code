# 导入浏览器会话

> 本文件为中文翻译，英文原文：[browser-import.md](../../user/browser-import.md)。

把其他浏览器的 Cookie 导入桌面应用的[预览浏览器](./browser.md)，以复用已有的已登录会话。

## 导入配置文件

1. 关闭来源浏览器。
2. 打开 **Settings → Browser → Browser profiles → Add profile**，在 **Import from** 下选择一个浏览器。
3. 允许任何操作系统钥匙串解锁提示。

这是一次性复制——之后的登录变更各自独立，某些站点可能仍要求重新登录。

## 平台说明

- **macOS (Safari)**：需要临时的**完全磁盘访问权限**（在系统设置中授予，若 macOS 要求则退出并重新打开 T3 Code，然后重新打开导入向导）。之后你可以撤销完全磁盘访问权限。
- **Windows**：支持使用标准加密的 Firefox、Zen 和 Helium 配置文件。其他 Chromium 浏览器使用应用绑定加密，无法导入。
- 所有平台都会跳过分区 Cookie。管理员可通过[托管策略](./managed-policy.md#其他能力)禁用 Cookie 导入。
