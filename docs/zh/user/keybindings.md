# 快捷键绑定

> 本文件为中文翻译，英文原文：[keybindings.md](../../user/keybindings.md)。

在 Web 与桌面端的 **设置 → 快捷键绑定 (Settings → Keybindings)** 中自定义键盘快捷键。该页面列出所有可用的命令 ID 与默认绑定。

要释放某个默认快捷键，请从其行菜单中选择**取消分配 (Unassign)**（**恢复默认 (Reset to default)** 会将其还原）。

> 说明：`mod` 在 macOS 上表示 `Cmd`，在 Windows 和 Linux 上表示 `Ctrl`。

## 常用输入框快捷键

| 操作                        | 默认              | 说明                                                              |
| --------------------------- | ----------------- | ------------------------------------------------------------------ |
| 开始 / 结束听写             | `mod+shift+d`     | `Esc` 放弃。见[语音输入 (Voice input)](./voice-input.md)。        |
| 相反的排队/引导操作         | `mod+Enter`       | 轮次运行中使用非默认的后续消息行为。                              |
| 在后台开始线程              | `mod+Alt+Enter`   | 在新线程中也可用 `mod+Enter`；立即打开一个新的草稿。              |
| 发送第一条排队的消息        | `mod+Shift+Enter` | 若正在运行则引导，若已停止则开始一个轮次。                        |
| 选择模型                    | `mod+shift+m`     | `mod+shift+up/down` 在选择器内切换提供方。                        |
| 选择主机 / 环境             | `mod+shift+h`     | 绑定**输入框：循环主机 (Composer: Cycle Host)** 即可无需菜单逐项切换。 |
| 选择推理强度                | `mod+shift+e`     | 绑定**提高/降低推理强度 (Increase/Decrease Effort)** 即可无需菜单逐项切换。 |
| 选择权限                    | `mod+shift+a`     |                                                                    |
| 选择工作区模式              | `mod+shift+x`     | `mod+shift+l` 直接复用上一个工作树。                              |
| 选择 Git 分支               | `mod+shift+g`     |                                                                    |

在 **设置 → 聊天 → 发送快捷键 (Settings → Chat → Send shortcut)** 中配置 `Enter` 是发送还是需要 `mod+Enter`（`Shift+Enter` 始终插入换行）。

在模型选择器中，使用 `Left`/`Shift+Tab` 移动到提供方列表，使用 `Right` 返回搜索或进入推理强度层级，使用 `Up`/`Down`/`Enter` 进行选择。

## 复制拉取请求与线程引用

- `mod+shift+c`：复制当前打开的 PR 的 URL（若没有打开的 PR，则复制线程芯片链接）。
- `mod+shift+k`：复制当前打开的 PR 的 `#number`。

在 **设置 → 快捷键绑定** 中的**复制链接或线程 (Copy Link or Thread)** 与**复制编号 (Copy Number)** 下可重新映射。

## 查找

- **当前线程**（`chat.find`，在终端/预览之外默认为 `mod+f`）：搜索线程中的所有消息与计划（需要较新的服务器）。使用 `Enter` / `Shift+Enter` 在匹配项之间切换，使用 `Esc` 关闭。
- **差异**（在差异视图或 PR 代码标签页内为 `mod+f`）：搜索差异中所有已加载的文件，并展开匹配的文件。不可配置。非常大的未提交差异只会搜索目前为止已加载的文件。
- **浏览器页面**（`preview.find`，在桌面浏览器标签页中默认为 `mod+f`）：搜索当前打开的页面。若页面自身处理 `mod+f`，请使用浏览器的 **⋮** 菜单。Web 客户端或流式浏览器标签页不支持。

## iPad 与 Android 上的硬件键盘

- **iPad**：`Cmd+1`–`Cmd+9` 打开前九个可见线程；`Cmd+K` 打开命令面板（加前缀 `>` 只显示操作）；`Cmd+Shift+H` 在新线程上循环切换主机。`Return` 发送（`Shift+Return` 换行；`Cmd+Return` 执行相反的后续消息行为）。在 **设置 → 键盘 (Settings → Keyboard)** 中更改 Return 行为。
- **Android**：输入框的 Return 行为相同，但使用 `Ctrl` 而非 `Cmd`。屏幕键盘的 Return 始终插入换行。

## 编辑配置文件

快捷键绑定以 JSON 数组的形式存储在环境所在机器的 `~/.t3/userdata/keybindings.json` 中：

```json
[
  { "key": "mod+g", "command": "terminal.toggle" },
  { "key": "mod+shift+g", "command": "terminal.new", "when": "terminalFocus" }
]
```

新的默认绑定会在启动时添加，且不会覆盖已自定义的命令。无效规则会被忽略；无法解析的文件会回退到默认值。

### 规则结构与按键语法

每条规则都需要 `key` 与 `command`，另可选带 `when` 条件。项目脚本使用 `script.{id}.run`（例如 `script.test.run`）。

用 `+` 连接修饰键与按键（`mod`、`cmd`/`meta`、`ctrl`/`control`、`alt`/`option`、`shift`）。

### When 条件

可用的上下文键：`terminalFocus`、`terminalOpen`、`previewFocus`、`previewOpen`、`rightPanelOpen`、`modelPickerOpen`、`usagePageOpen`、`composerFocus`、`draftThreadRoute`、`turnRunning`、`composerEmpty`、`editableFocus`、`isWeb`、`isDesktop`。未知键的求值结果为 `false`。

使用 `!`、`&&`、`||` 与括号组合：

```json
{ "key": "mod+j", "command": "terminal.toggle", "when": "terminalOpen && !terminalFocus" }
```

> 提示：`mod+1`–`mod+9` 默认带有 `isDesktop`，因此不会劫持浏览器标签页。若希望 Web 上也能跳转线程，请在设置中移除该条件。

## 优先级

`keybindings.json` 中最后一条匹配的规则生效，即使它们属于不同命令。请把更具体的规则放在通用规则之后。

## 具有特殊行为的命令

- `thread.stop`：中断正在运行的轮次（默认未绑定）。
- `thread.regenerateTitle`：重新生成当前聚焦线程的标题（默认未绑定）。
- `thread.undo`（`mod+z`）：在 5 秒内撤销最近的侧边栏操作（取消固定、搁置、休眠、归档、丢弃草稿），包括同一类型的连续操作。
- `navigation.back`（`mod+[`）/ `navigation.forward`（`mod+]`）：在访问过的页面之间移动。
- `chat.new` / `chat.newLocal` / `chat.newWithoutProject`（`mod+alt+n`）：使用你的[新线程默认值 (new-thread defaults)](./thread-sidebar.md#启动线程) 或[不指定项目](./thread-sidebar.md#不依赖项目启动) 开始新线程。

## 保留快捷键与平台快捷键

- `mod+w`（桌面端）会关闭当前聚焦的终端、右侧面板中选中的标签页范围；若没有选中范围，则关闭活动标签页。在 Web 上，浏览器会拦截 `mod+w`。请把 `rightPanel.close` 与 `terminal.close` 重新绑定到诸如 `alt+w` 的快捷键。
- `mod+shift+t`：按顺序重新打开上次关闭的面板标签页（文件、差异、PR、浏览器、设备）。浏览器标签页会以全新会话重新打开。若你的浏览器会拦截它，请在 Web 上重新绑定。
- 在重新映射不应拦截终端输入的快捷键时，请保留 `!terminalFocus`。`sidebar.toggle` 在终端内会忽略 `Ctrl+B`，以便 `tmux` 保留其前缀（在 macOS 上 `Cmd+B` 仍然有效）。

## 桌面端退出快捷键

`Cmd+Q`（macOS）或 `Ctrl+Q`（Windows/Linux）默认为**长按 (Hold)** 模式：按住 1.2 秒，或在 500 ms 内按两次。在 **设置 → 通用 → 确认 → 退出快捷键 (Settings → General → Confirmations → Quit shortcut)** 中将其改为**直接 (Direct)** 或**按两次 (Double press)**。从应用程序菜单退出始终立即生效。
