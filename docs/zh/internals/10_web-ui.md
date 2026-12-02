# Web UI

> 本文件为中文翻译，英文原文：[10_web-ui.md](../../internals/10_web-ui.md)。

## 基础组件

控件来自 [`components/ui`](../../../apps/web/src/components/ui)，这些导出自己负责自己的外观。挑选一个 `variant` 或 `size`；不要用 `className` 重新给它加样式。如果没有合适的变体、且这种外观属于通用概念，就给组件加一个变体；只属于某个功能的外观留在该功能自己的组件里，而不是放进 `components/ui`。布局类（宽度、flex、外边距、定位）属于父级元素。违规时 `shadcn/no-restyle` 会让 lint 失败。

不要给裸 `<button>`、`<input>`、`<select>` 或 `<textarea>` 加样式，让它看起来像某个基础组件提供的控件。当元素并不是那种控件时，裸元素才是正确选择：语义化的行、标签页、调整大小的把手、色块、编辑器表面，以及任何行为或几何形状按设计就不同的东西。

## 样式

在渲染该元素的组件里用 Tailwind 类写样式。

- 全局 CSS（位于 [`index.css`](../../../apps/web/src/index.css) 或任何其他样式表）只用于拥有该元素的组件上的类无法表达的内容：生成的 Markdown 或命令式 DOM、自定义元素与 shadow root、动画、运行时主题变量，以及浏览器或 Electron 集成。
- 静态值只要有类能覆盖，就不要用 `style={{ ... }}` 或内联 `<style>`。运行时计算出的值可以用。
- 只涉及主题的规则使用 `@variant dark` 和 `@variant light`，而不是 `.dark` 选择器。

## 组合

输入框横幅是参照范例。

- [`ComposerBanner.tsx`](../../../apps/web/src/components/chat/ComposerBanner.tsx) 导出一个由小槽位组成的对象。槽位自己拥有自己的类，接受 `className`，并透传其余 props，用 `cn` 合并类。变体和密度是 `Root` 上的 props。需要控件的槽位渲染 `Button`。
- [`ComposerBannerStack.tsx`](../../../apps/web/src/components/chat/ComposerBannerStack.tsx) 组合这些槽位，只负责堆叠行为：优先级、展开与折叠、关闭过渡。

用同样的方式构建新 UI。组合或扩展组件，而不是复制它的标记和类。当某个调用点重复了另一处已经用过的处理方式时，把它做成共享组件上的变体或槽位。新的输入框横幅或提示使用 `ComposerBanner` 的槽位。

## 大型组件中的处理函数

V8 让同一次渲染中创建的每个闭包共用一个作用域。被记忆化的处理函数保留创建它的那次渲染的作用域，而该作用域持有那次渲染中其他被记忆化的值。当一个组件中的处理函数在不同时间变化时，各自保留着持有更旧处理函数的更旧作用域，旧渲染连同其服务器配置和线程数据会在组件挂载期间一直留在内存中。React Compiler 记忆化的闭包也会如此。

在 `ChatView` 和 `ChatComposer` 这类大型、长生命周期的组件中，把处理函数写成普通函数，只在它们离开组件的地方用 [`useStableCallback`](../../../apps/web/src/hooks/useStableCallback.ts) 包裹：props、hook 依赖数组，以及 effect 或 memo 的函数体。组件内部的调用仍使用普通函数，因此 `await` 之后恢复的工作仍然作用于它开始时的那次渲染。子组件在渲染期间或 `await` 之后调用的函数，来自以输入为记忆化键的模块级工厂，因此其闭包只保留这些输入。

## React Compiler

只有当编译器能证明代码遵循 React 的规则时，它才会记忆化一个组件或 hook。它无法证明的任何东西，例如在渲染期间读取 ref 或从 effect 中调用 `setState`，都会让它跳过整个函数，且不产生构建错误。Lint 会把每次跳过报告为 `react(...)` 警告，并附带说明“React Compiler skipped optimizing this component or hook”。

`apps/web/src` 下的每个文件都必须能通过编译。Lint 在那里把那些规则变成错误，且 `t3code/no-manual-memo` 会拒绝 `useMemo` 和 `useCallback`，因为编译器已使它们冗余；没有任何上游规则直接禁用它们。它还会拒绝 `"use memo"`。当一个值在 hook 调用的两侧都到达普通函数调用时，编译器会不给出缓存作用域。`"use memo"` 辅助函数可以强制给出一个，但会掩盖顺序问题。应当改为修正顺序：值的普通使用放在 hook 之前，或者把辅助函数内联。不调用任何 hook 的 `use*` 辅助函数会作为普通函数编译，不缓存任何东西，因此派生值辅助函数应自己读取其来源 hook，而不是把值作为参数接收。`t3code/no-hookless-use-function` 会拒绝不调用任何 hook 的 `use*` 函数。Lint 会漏掉一些退出优化的情形，尤其是带 `finally` 的 `try` 以及 `try` 内部的 `throw`，因此 [`reactCompilerCoverage.test.ts`](../../../apps/web/src/reactCompilerCoverage.test.ts) 会编译每个文件，并在任何跳过时失败。异步处理函数很少需要 `try`：atom 命令会落定为结果，因此清理可以跟在 `await` 之后。`useStableCallback` 仍然会标记那些离开大型组件的处理函数，如上文所述。
