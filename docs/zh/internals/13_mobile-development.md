# 移动端开发生命周期

> 本文件为中文翻译，英文原文：[13_mobile-development.md](../../internals/13_mobile-development.md)。

## 热重载与原生模块陷阱

- **HMR 边界。** [连接运行时 HMR 包装器](../../../apps/mobile/src/lib/hot-swappable-atom-runtime.ts)通过可写 atom 替换 Effect 层，而不是重置共享的 atom 注册表；重置注册表会丢弃已挂载消费者上的监听器，而 Metro 不会重新渲染它们。
- **注册表作用域的 supervisor。** 环境 supervisor 作用域是注册表作用域的子级，因此被中断的启动或运行时替换会关闭迟到者，而不是泄漏套接字。
- **原生模块的 `file:` 副本。** `apps/mobile/modules/` 下的模块是 `file:` 依赖，pnpm 会把它们复制到其虚拟存储中。Gradle 和 CocoaPods 直接编译工作树，但 Metro 打包的是 pnpm 的副本——编辑本地模块的 TypeScript 之后要运行 `vp i`，否则改动不会出现在设备上。

## React Compiler

Expo 通过 `app.config.ts` 中的 `experiments.reactCompiler` 启用编译器（不是 `babel.config.js`），并且 release 构建会静默发布未记忆化的退出优化（`panicThreshold: "NONE"`）。[`reactCompilerCoverage.test.ts`](../../../apps/mobile/src/reactCompilerCoverage.test.ts)强制源码文件都能编译，并在出现新的退出优化或 `KNOWN_BAILOUTS` 中的过期条目时失败。修复已列出的文件时，要在同一次改动中删除其条目以及手写的 `useMemo`/`useCallback`/`memo`（常见改法见 [Web UI](./10_web-ui.md#react-compiler)）。
