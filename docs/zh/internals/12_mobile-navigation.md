# 移动端导航

> 本文件为中文翻译，英文原文：[12_mobile-navigation.md](../../internals/12_mobile-navigation.md)。

Home 与 thread 路由共享[根原生堆栈](../../../apps/mobile/src/Stack.tsx)，使 UIKit 在同一个导航控制器内为头部做动画；iPad 侧边栏有自己的堆栈。堆栈如何映射到列、sheet 和面板，参见[移动端布局](./11_mobile-layout.md)。

## 选择与深入

打开页面有两种意图：

- **选择（Select）**通过 [`selectWorkspaceDetail`](../../../apps/mobile/src/features/layout/workspace/workspace-detail-selection.ts)替换工作区的活跃详情页，在跨手机与分屏就地更新时保留路由键。
- **深入（Drill in）**用 `StackActions.push` 把页面压入堆栈，以便返回。

Lint 拒绝向 `Thread` 或 `PullRequest` 调用 `navigate`，因为其行为取决于顶部恰好是什么。绝不要从过渡事件推断导航意图（UIKit 在侧边栏出现时也会发出这些事件）。列表旁的设置页面共享一个内容可替换的原生页面，因此在设置之间导航不会弹出/压入该列，也不会卸载其头部。

## UIKit 与 `react-native-screens` 分支的约束

[react-native-screens 分支](../../../apps/mobile/deps/README.md#react-native-screens)保留了很容易被破坏的原生头部行为：

- 把品牌保留在 `headerTitle` 中（iOS 26.5 上的 UIKit 会把无背景的前置工具栏项变形为下一屏幕的返回按钮）。
- 保留提供自定义标题几何形状的空原生标签，以便 UIKit 的滚动边缘淡出能识别 Fabric 文本视图。
- 为前置、后置和中间项组（以及头部配置）保留独立缓存，使重建未变化的组不会把按钮从活跃的 UIKit 动画中拉出来。
- 位于前缘的水平 `ScrollView` 必须让位于全屏返回手势。
- 头部滚动视图只能通过 [`NativeScrollViewMarker`](../../../apps/mobile/src/native/NativeScrollViewMarker.tsx) 或 `NativeScrollView` 注册（lint 强制这一点）：通过 bounds origin 而不是 content offset 移位，可以避免 React Native 的布局过程在侧边栏下重置滚动位置。

## 原生媒体呈现

- iOS 用 AVKit 播放全屏视频，用 Quick Look 查看文档，用我们自己的[图片查看器](../../../apps/mobile/modules/t3-native-controls/ios/T3NativeImageViewer.swift)查看图片（Quick Look 会在滑动/关闭时拖动图片）。不要在 AVKit 或 Quick Look 之上再叠一层自定义 UIKit 缩放过渡——这会破坏 AVKit 的 Close 操作和 Quick Look 的交互式关闭。
- 缩略图注册持有弱引用，并只在关闭之后兑现 promise，以便调用方让本地文件租约保持存活。在 UIKit 完成过渡之前，应把关闭视为待处理；视频清理必须恢复先前的音频配置，同时不取消激活共享音频会话。
- 在视频预览的生命周期内固定初始的签名资源 URL（响应令牌刷新会重新开始播放），并把 Quick Look 的输入复制到临时目录，使预览/分享无法修改工作区文件。
