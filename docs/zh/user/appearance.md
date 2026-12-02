# 外观与主题

> 本文件为中文翻译，英文原文：[appearance.md](../../user/appearance.md)。

自定义 T3 Code 的主题、浅色/深色外观、数学公式渲染、动效与自定义 CSS。外观设置按设备或浏览器保存。

## 切换主题与外观

- **Web 与桌面端**：打开 **设置 → 外观 (Settings → Appearance)** 选择主题以及浅色、深色或跟随系统模式。在主题卡片上选择浅色或深色预览，可为不同模式搭配不同主题。
  - 从任意位置打开主题选择器：`Cmd+Option+A`（macOS）或 `Ctrl+Alt+A`（Windows/Linux），或命令面板中的**切换主题 (Change theme)**。
  - 在跟随系统 / 浅色 / 深色之间循环：`Cmd+Option+Shift+A`（macOS）或 `Ctrl+Alt+Shift+A`（Windows/Linux），或命令面板中的**切换外观 (Change appearance)**。
- **移动端**：打开 **设置 → 外观**。移动端使用自己的主题以及文本/代码/终端偏好，不跟随环境主题。
  - 在 Android 12+ 上，**Material You** 会从壁纸提取颜色（可分别为浅色与深色配置），**Material You 布局 (Material You Layout)** 独立于主题控制 Material You 的形状与间距。

## 输入框上下文

由 Git 支持的项目会在第一条消息之前，于输入框下方显示分支与工作树控件。开启 **设置 → 外观 → 输入框上下文 (Settings → Appearance → Composer context)**（Web 与桌面端），可在该线程开始后仍保持这些控件可见。

## 数学公式

开启 **设置 → 外观 → 渲染数学公式 (Render math)**（按设备），可在 Web、桌面端与移动端的消息和 Markdown 预览中渲染 LaTeX。

- 支持 `$…$`、`$$…$$`、`\(…\)`、`\[…\]`，以及代码之外的围栏 `math` 块。
- 像 `$5 and $10` 这样的货币金额保持纯文本；使用 `\$` 转义其他字面美元符号。
- 复制公式或导出表格会保留原始 TeX。输入框保持 TeX 源码可编辑。

## 动效

侧边栏、右侧面板与终端抽屉默认立即打开。调整 **设置 → 外观 → 面板动画 (Panel animations)**（0–400 ms）以启用过渡，除非操作系统启用了减少动效。

## 自定义主题

在 Web 与桌面端，于 **设置 → 外观** 中选择**创建主题 (Create theme)**，以编辑调色板、导入 T3 Code 或 VS Code 主题，或将主题导出为 JSON。

### 自定义 CSS

在主题编辑器中打开**自定义 CSS (Custom CSS)**，进行调色板颜色之外的样式设置。自定义 CSS 会随主题一起保存，并包含在导出中。

- 使用 `.dark` 或 `:root:not(.dark)` 针对某一种外观。
- 定位 `data-slot` 与其他 `data-` 属性（例如 `[data-chat-header]` 或 `[data-slot="button"]`），而不是在不同版本之间变化的类名。
- 出于安全考虑，禁止加载外部资源（`@import`、`image-set()`，以及非 `data:`/`#id` 的 `url()`）。全尺寸图片请使用[背景图片 (background image)](#background-image)。
- **恢复**：若自定义 CSS 隐藏了你需要的内容，请在服务器上运行 `t3 theme set t3-chat`，或按 `Cmd+Option+A` / `Ctrl+Alt+A` 切换主题。

### 让代理来改

在 **完全访问 (Full access)** 模式下、与服务器运行在同一台机器上的代理可以为你重新设计 T3 Code 的样式（例如“给 T3 Code 一个 solarized 主题”）。它会发布一个[环境主题 (environment theme)](#environment-themes)，并把已连接的 Web 与桌面客户端切换到该主题。让该代理切回内置主题即可撤销。

## 环境主题

环境主题来自为你的 Web 应用提供服务的服务器，或桌面应用的本地环境（当内置本地环境关闭时，则为本地[后台服务 (background service)](./background-service.md)）。托管的 `app.t3.codes` 与远程连接不会应用它们。

在 **设置 → 外观** 中选择已发布的主题以跟随服务器更新，或**复制 (Duplicate)** 它以获得可独立编辑的副本。

从 CLI 管理服务器默认主题：

```bash
t3 theme set nightfall   # Set default and switch connected/reconnecting clients once
t3 theme clear           # Remove the default without changing current client themes
t3 theme show            # List the default and all published themes
```

### 发布主题

将导出的主题 JSON 保存到服务器上的 `~/.t3/userdata/themes/`（或自定义状态目录下的 `themes/`）。文件名决定主题 ID（例如 `nightfall.json` → `t3 theme set nightfall`）。避免使用保留 ID（`system`、`light`、`dark` 或内置主题 ID）。

也可以使用最小化的调色板格式——其余令牌由 T3 Code 生成：

```json
{
  "name": "Nightfall",
  "appearance": "dark",
  "canvas": "#1a1b26",
  "accent": "#7aa2f7",
  "colors": {
    "terminalSelection": "#292e42",
    "error": "#f7768e"
  }
}
```

可额外包含一个可选的 `css` 字符串用于[自定义 CSS](#custom-css)。请以原子方式写入更新（临时文件 + 重命名），以免客户端读到部分写入的文件。

### 背景图片

将 JPEG、PNG 或 WebP 文件（最大 16 MB）放在已发布主题文件的旁边，并使用相同的基本名（例如 `nightfall.json` 旁的 `nightfall.jpg`），或让代理进行设置。在主题的 CSS 中引用它：

```css
[data-workspace-area="conversation"] {
  background: var(--theme-background-image) center / cover no-repeat;
}
```

删除图片文件即可移除。
