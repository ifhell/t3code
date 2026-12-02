# 移动端布局

移动端应用运行在手机、折叠屏、平板和可调整大小的 iPad 窗口上。有一条规则让这一切保持可控：下面每一层只做一个决策，且没有任何层替别的层做决策。功能页面从不询问自己处于哪个平台或哪个窗口宽度。

> 本文件为中文翻译，英文原文：[11_mobile-layout.md](../../internals/11_mobile-layout.md)。

![宽窗口分为五个层叠的层：路由、工作区外壳、功能页面、设计系统、原生](../../internals/images/mobile-workspace-split.png)

![一个紧凑的 Android 屏幕，同样分为五层](../../internals/images/mobile-layers.png)

## 各层

1. **路由。** [根堆栈](../../../apps/mobile/src/Stack.tsx)就是布局状态：选中了什么、压入了什么、打开了哪个 sheet。旋转、折叠或调整大小会以不同方式渲染同一个堆栈。没有任何东西记得某个页面曾在哪一列。每个路由用一个[预设](../../../apps/mobile/src/features/layout/route-options.ts)声明自己是什么（`pageRoute`、`sheetRoute`、`modalRoute`、`immersiveRoute`）；预设负责 detents、圆角、头部外观和 Android 回退方案。参见[移动端导航](./12_mobile-navigation.md)。
2. **工作区外壳。** [`features/layout`](../../../apps/mobile/src/features/layout/)负责位置和宽度，宽度类别来自 [`layout.ts`](../../../apps/mobile/src/lib/layout.ts)：
   - _Expanded_（扩展）：侧边栏、内容与检查器列。
   - _Medium_（中等，宽 600–720pt）：侧边栏位于列表旁，并浮在页面上方。
   - _Compact_（紧凑，任一边小于 600pt）：侧边栏是根，页面压入。
   - 检查器列放不下的地方，检查器是一个 sheet。

   工作区标签页、停靠区和工具栏位于 `features/layout/workspace`。嵌套在 sheet 或 popover 中的堆栈，以及以自己的路由渲染的页面，也都来自这里。

3. **功能页面。** 页面按角色放置内容。它绘制一个 `AppBar`（表单 sheet 则用 `SheetHeader`），渲染自己的页面，用 `<Inspector>` 声明自己的检查器面板，并用 `showInspector()` 请求它们。由外壳在列和 sheet 之间做选择。在这里按宽度或平台选择路由、组件、头部选项或内边距，正是这套结构要防止的缺陷。
4. **设计系统。** 每个面板、页面、sheet 和 modal 都有一个 `AppBar`，在两种平台上具有相同的契约；sheet 或 modal 会传入 `onClose`。[`PaneContext`](../../../apps/mobile/src/components/ui/Pane.tsx)告诉该栏自己位于哪一列，以便它添加该列的控制项，例如侧边栏切换按钮。内容与栏相接的位置来自 [`useBarInset`](../../../apps/mobile/src/components/ui/useBarInset.ts)。外壳装饰只在层内按平台分支。
5. **原生。** 在 iOS 26 上，各列是带各自导航栏的 `UISplitViewController` 列。在 Android 和 iPadOS 18–25 上，外壳在 JS 中根据窗口和铰链指标绘制相同的列。Android 从不显示原生堆栈头部；每个栏都在树内绘制。

平台分支位于第 1、2、4 层，以 `.ios` 和 `.android` 文件的形式存在。

## 陷阱

- iPadOS 18–25 运行 JS 列，而 iOS 部署目标是 18。在 JS 列路径中看起来仅限 Android 的代码，在那些 iPad 上依然生效。
- Android 会渲染两次 `Home`：一次位于侧边栏列，一次作为内容堆栈的根。侧边栏中的那份从不是聚焦路由，因此以聚焦为条件的 hook（例如返回处理）还必须接受 `usePaneRole() === "sidebar"`。
- Modal 和全屏页面在列之上呈现，渲染时没有面板角色，因此它们得不到列的装饰。
- 在 iOS 上，每个检查器面板都是自己的原生页面，且只有活跃的那个被挂载。用 opacity 隐藏的面板，其原生栏、工具栏和滚动视图仍在窗口中，UIKit 会把它们显示在可见面板之上。
- 从检查器 sheet 打开的路由必须通过 `InspectorSheetContext` 等待该 sheet 关闭。在正在关闭的 sheet 之上呈现，会在 iOS 上与其关闭过程竞争。
