# 设备

> 本文件为中文翻译，英文原文：[devices.md](../../user/devices.md)。

在线串流并操作 iOS 模拟器、Android 模拟器和实体 Android 设备，就显示在线程旁边，并让代理通过 `device_*` 工具和 `agent-device` CLI 检查与驱动这些设备。

## 打开设备

在项目线程中打开右侧面板，选择 **Device**（首次设置会启动设备中心、检查 iOS/Android 工具，并询问是否允许代理控制设备）。

- 启动已停止的设备，或附加到正在运行的设备；通过 **+ → Device** 打开更多设备。
- 直接在实时画面上点击、拖动和输入；使用工具栏执行 Home、Back、Recents、旋转、关机、**3D view**（折叠屏上还有折叠/展开）、**Tools** 或 **Float device over chat**。
- **Tools 抽屉**：检查前台应用、切换深色模式、文字大小、无障碍叠加层、模拟位置、应用权限、iOS VoiceOver / 测试推送通知，以及 Android 的方向 / 网络开关。
- 关闭标签页会停止串流，但不会关闭设备。关闭 **Settings → Devices → Use devices** 可停止辅助进程。

## 主机前置条件

设备运行在环境的服务器机器上（或 SSH/Simlock 设备主机上）：

- **iOS 模拟器**：macOS 与 Xcode。
- **Android 模拟器**：Android SDK Platform-Tools、Android Emulator、Command-line Tools（最新版）、在 Android Studio 中创建的 AVD，以及位于 `PATH` 上的带 `libx264` 的 `ffmpeg`（或 `SERVE_EMU_FFMPEG`）。自定义 SDK 路径请设置 `ANDROID_HOME`。
- **实体 Android 设备**：仅需 SDK Platform-Tools（不需要 `ffmpeg`）。启用 **USB debugging**（小米设备还需启用 **USB debugging (Security settings)**），或通过 `adb pair <addr>:<pairing-port>` 然后 `adb connect <addr>:<port>` 进行无线配对。

安装 SDK 工具或更改 `PATH` / `SERVE_EMU_FFMPEG` 后，请重启环境服务器。

## 代理与设备

启用 **Settings → Devices → Agents can use devices**，代理即可通过 `agent-device` 驱动设备（启用后请重启已有的代理会话）。首次 iOS 点击会为每台服务器构建一次小型测试运行器（约 2 分钟）。

代理打开设备时，默认悬浮在对话之上（关闭 **Settings → Browser → Auto-show floating preview** 则改为在右侧面板中打开）。在移动端，点击输入框上方的设备按钮即可观看和操作。

## 远程连接

设备视频通过环境服务器串流（可在局域网、Tailscale 和 T3 Connect 下工作）。实时视频需要 HTTPS 或 `localhost`——纯 HTTP 的远程源在 iOS 上会回退为静态图像，在 Android 上会禁用视频（Expo Simulators 除外）。

## SSH 设备主机

在另一台 macOS 或 Linux 机器上使用模拟器（例如从 Linux/Windows 连接到 Mac 构建主机）：

1. 打开 **Settings → Devices → Add source → Machine over SSH**，输入 SSH 别名或 `user@host`（使用环境服务器的 SSH 配置/密钥；不会提示输入密码）。
2. 运行 **Test connection** 以验证 SSH、Node.js 22.12+、npm 和 SDK 工具（SSH 主机上的 Android 需要完整的 SDK 工具，模拟器还需要 `ffmpeg`）。
3. 首次列出设备时会在 SSH 主机上安装固定版本的设备辅助程序。

> 注意：除非配置端口转发或使用可达的网络地址，远程模拟器无法访问主主机上的 `localhost` 开发服务器（例如 Metro）。

## Simlock 主机（alpha）

连接到 [Simlock](https://incubator.callstack.com/simlock/) 设备池（需要 Simlock 0.9.0 或更高版本，且启用 `capabilities.stream.enabled` 与 `capabilities.input.enabled`）：

1. 启用 **Settings → Labs → Simlock device hosts (alpha)** 和 **Settings → Devices → Use devices**。
2. 选择 **Add source → Simlock pool**，通过 HTTPS 或 Tailscale 使用代理令牌（`simlock --gateway token create --role agent`）（为每个 T3 服务器分配各自的令牌；请像对待 worker shell 访问权限一样对待它）。
3. 使用 **Return device to the pool** 关闭设备即释放租约；模拟器和仿真器会被清除。工具栏工具/旋转/截图在界面中不可用（代理仍可通过 `device_open` 调用它们）。

### 已登记的手机和平板

在已连接、未排空的 worker 上就绪的已登记手机和平板会出现在列表中，位于该 worker 的模拟器和仿真器旁边，标记为 **Physical**，每个机型与操作系统版本各占一项。Worker 的配置参见 Simlock 的 [Use a real phone](https://incubator.callstack.com/simlock/docs/using-devices/agent-device#use-a-real-phone)。

- 租约结束时手机不会被清除。Simlock 会移除登记时手机上不存在的应用，iPhone 上的 App Store 和 TestFlight 应用除外；设置、文件、账户、钥匙串项目以及其他所有应用的数据都会保留给下一个租用者。
- 已租用的手机在设备列表中没有停止按钮。打开它并选择 **Return device to the pool**。
- iPhone 的画面需要 iOS 27 或更高版本，以及运行 Xcode 27 或更高版本的 worker，并且它不接受面板上的点击或输入。代理仍可驱动它。

## 设备工具更新

T3 服务器会在自身和 SSH 主机上自动管理设备中心与 `agent-device` 的版本。在 **Settings → Devices → Check versions** 中查看版本；升级远程 T3 服务器以获取更新的设备工具。
