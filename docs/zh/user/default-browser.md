# 将 T3 Code 用作默认浏览器

> 本文件为中文翻译，英文原文：[default-browser.md](../../user/default-browser.md)。

在 macOS 上，你可以将 T3 Code 桌面应用设为默认 Web 浏览器，让其他应用和本地 HTML 文件中的链接直接在 T3 Code 中打开。

## 启用

在 **系统设置 → 桌面与程序坞 → 默认 Web 浏览器 (System Settings → Desktop & Dock → Default web browser)** 中选择 **T3 Code**（随时可在那里切回）。

## 链接如何打开

- 若当前活动线程的浏览器面板已打开，链接会在其中作为新标签页打开；否则 T3 Code 会新建一个无项目线程并将浏览器面板最大化，让你可以立即向代理询问该页面。
- 已连接项目的拉取请求链接会在 PR 视图中打开（当启用 **在 T3 Code 中打开拉取请求 (Open pull requests in T3 Code)** 时）。
- 指向 `app.t3.codes` 的[提示词链接](./prompt-links.md)会作为草稿打开。
