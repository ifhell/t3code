# 内置浏览器

> 本文件为中文翻译，英文原文：[browser.md](../../user/browser.md)。

T3 Code 在对话旁内置了预览浏览器，让你和代理无需离开线程即可查看本地开发服务器、标注 UI 问题、录制流程并测试 Web 应用。

## 打开与导航

- 在线程中打开右侧面板并选择 **Browser**（或点击线程 **Servers** 列表中正在运行的开发服务器）。
- **本地与远程**：在桌面应用中，本地环境的标签页以原生方式运行。在 web、移动端或远程环境中，标签页从主机的无头 Chromium 串流而来（约 120 MB 的一次性下载；参见[浏览器主机设置](./remote-access.md#浏览器主机设置)）。在桌面端，你为远程环境打开的标签页也可以通过[预览隧道](./remote-access.md#远程环境上的浏览器)在本地加载。
- **页面内查找**：在桌面端浏览器标签页中按 `mod+f`（如果页面拦截了 `mod+f`，可使用其 **⋮** 菜单）。
- **默认浏览器（macOS）**：你可以将桌面应用设为[默认 Web 浏览器](./default-browser.md)。

## 配置文件、视口与设置

在 **Settings → Browser** 中配置默认值：

- **Browser profiles**：维护独立的 Cookie/存储配置文件，并设置 **Default browser profile**。桌面端用户可以从 Chrome、Safari、Firefox、Zen 或 Helium 复制已登录的 Cookie（[导入浏览器会话](./browser-import.md)）。
- **Viewport, zoom & appearance**：设置 **Default browser viewport**（填充、自由形式，或带横竖屏旋转的手机/平板预设）、**Default browser zoom** 和 **Default browser appearance**（系统/浅色/深色）。
- **Links & search**：配置 **Open links in** 和 **Search engine**。

## 选取元素、标注与录制

- **元素选取器与标注**：在页面上选取元素或标注区域，将它们作为行内上下文芯片直接附加到输入框中。
- **屏幕录制**：直接从标签页工具栏录制浏览器交互。在 **Settings → Browser** 中配置 **Browser recording frame rate**、**Show key presses in recordings** 和 **Show mouse presses in recordings**。

## 代理的浏览器访问

代理可以使用 T3 Code 的 `preview_*` 工具打开标签页、导航、点击、输入、检查无障碍快照并截图。

- 切换 **Settings → Browser → Agent browser access**（可按环境或项目覆盖；在下一个代理会话开始时生效）。
- **浮动预览**：默认情况下，代理打开的标签页会浮动在聊天之上，关闭右侧面板时其浏览器标签页也会浮动（**Settings → Browser → Auto-show floating preview**）。关闭该选项后，代理标签页会在右侧面板中打开，关闭面板时不会出现浮动窗口。
- **接管控制**：在与代理的标签页交互前点击 **Take control**，并在你希望代理继续时释放控制权。
