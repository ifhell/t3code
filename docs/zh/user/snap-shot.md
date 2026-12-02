# SnapShots

> 本文件为中文翻译，英文原文：[snap-shot.md](../../user/snap-shot.md)。

捕获桌面上的任意窗口——连同其应用名称、窗口标题以及辅助功能文本/控件——并直接附加到当前草稿，让代理能够理解屏幕上显示的内容。

在桌面应用中提供，支持 **macOS**、**Windows** 和 **Linux（Wayland）**（不支持 X11）。默认关闭。

## 设置与使用

1. 启用 **Settings → SnapShots**，并完成对应平台的权限与快捷键步骤。
   - **macOS**：需要 Screen Recording 权限（仅当启用 **Include app text** 时才需要 Accessibility）。
   - **Windows**：无需额外权限。
   - **Linux（Wayland）**：使用与合成器相关的辅助程序/扩展（见下文）。
2. 切换到任意窗口并按下快捷键（macOS/Windows 默认：同时按下左右两个 Shift 键）。T3 Code 会将捕获内容附加到当前活动草稿（或新建一个草稿），并将自身切换到前台。

- **Include app text**：在 **Settings → SnapShots** 中切换，以包含或省略辅助功能树数据（并非所有应用都会暴露文档/终端内容；响应较慢的应用会回退为仅截图）。
- **Sound, flash, and animation**：每一项都可以在 Settings 中单独切换。
- **Customize shortcut**：在 Settings 中选择一对修饰键（macOS/Windows）或组合键（Linux 仅使用组合键）。

## Linux Wayland 桌面

- **GNOME**：安装按用户级别的 **T3 Code SnapShots** 扩展（注销并重新登录一次以启用；可通过 GNOME Extensions 撤销）。
- **KDE Plasma 6**：安装内置的捕获辅助程序（在 **System Settings → Keyboard → Shortcuts** 中管理快捷键；通过 **Manage capture → Access → Advanced** 移除）。
- **Hyprland / Omarchy**：安装该辅助程序，并在保存备份并重新加载之前预览确切的配置绑定（如有提示，请批准屏幕共享）。
- **Niri**：预览、校验并将绑定添加到你的 Niri 配置中（需要 `gdbus`）。
- **其他 Wayland 桌面**：使用截图门户，或回退到手动选择窗口（不包含辅助功能数据）。支持 Wayland 中的 XWayland 窗口。
