# 终端

> 本文件为中文翻译，英文原文：[terminal.md](../../user/terminal.md)。

T3 Code 包含集成终端，运行在环境的宿主机上，重连后可保留回滚缓冲区。

## 选择 shell

在 T3 服务器的环境中将 `T3CODE_TERMINAL_SHELL` 设为可执行文件名或完整路径（不加引号或参数），即可为新终端覆盖平台默认 shell。这不会影响 agent 命令或项目设置/搁置脚本。

Windows 上 Git Bash 的示例（在 PowerShell 中执行，然后完全退出并重新打开 T3 Code）：

```powershell
[Environment]::SetEnvironmentVariable('T3CODE_TERMINAL_SHELL', 'C:\Program Files\Git\bin\bash.exe', 'User')
```

> 注意：请使用 `bin\bash.exe`，而不是 `git-bash.exe`。设为 `$null` 可移除并恢复默认。

## 回滚缓冲区与导航

每个终端在服务器上最多保留 **5,000 行**和 **8 MiB** 的回滚缓冲区。

| 操作                     | macOS                              | Windows / Linux                            |
| -------------------------- | ---------------------------------- | ------------------------------------------ |
| 向上/向下滚动一页        | `Shift+PageUp` / `Shift+PageDown`  | `Shift+PageUp` / `Shift+PageDown`          |
| 跳到开头 / 最新     | `Cmd+Shift+Home` / `Cmd+Shift+End` | `Ctrl+Shift+Home` / `Ctrl+Shift+End`       |
| 选中全部保留的输出 | `Cmd+A`                            | `Ctrl+Shift+A`（`Ctrl+A` 仍是 shell 的行首） |
| 下一个 / 上一个终端   | `Cmd+Shift+]` / `Cmd+Shift+[`      | `Ctrl+Alt+]` / `Ctrl+Alt+[`                |

在 iOS/iPadOS 上，长按终端可粘贴或选择 **Select Text**。

## fish shell

T3 Code 以 `no-query-term` 启动 `fish` 以避免启动延迟，这会覆盖全局 `fish_features`。如需保留自定义标志或重新启用 `query-term`，请在启动 T3 Code 的环境中导出 `fish_features`。
