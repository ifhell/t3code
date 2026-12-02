# 脚本

> 本文件为中文翻译，英文原文：[17_scripts.md](../../internals/17_scripts.md)。

仓库脚本与包脚本用 TypeScript 配合 Effect 与 `effect/cli` 编写，由固定版本的 Node 运行时直接执行（`#!/usr/bin/env node`）。不要用普通 Node 胶水脚本绕过 Effect。

## 规则

- **用 `effect/cli` 解析 CLI。** 用 `Command.make`、`Flag` 与 `Argument`（用 `Flag.withSchema` 校验值）定义命令、标志与位置参数。不要手写 `process.argv` 解析器，也不要添加第三方 CLI 解析器。
- **平台服务优先于原生 Node 内置模块。** 使用 Effect 平台服务——`FileSystem.FileSystem`、`Path.Path`、`ChildProcess` / `ChildProcessSpawner`、`Config`、`Console` 与 `HttpClient`——通过 `@effect/platform-node/NodeServices` 提供。不要直接导入 `node:fs`、`node:child_process` 或读取 `process.env`，也不要抑制 `nodeBuiltinImport`，除非外部 API 确实需要它（并附上明确的 `-- <reason>` 注释）。
- **作用域资源与类型化错误。** 遵循 [Effect 服务](./02_effect-services.md)：子路径命名空间导入（`import * as Effect from "effect/Effect"`）、失败使用 `Schema.TaggedError`、可复用步骤使用 `Effect.fn("...")`，以及 `Effect.scoped`（例如 `fs.makeTempDirectoryScoped`），使临时目录与子进程总能被清理。
- **可导入且可测试的入口。** 导出核心 Effect 函数，并用 `if (import.meta.main)` 守卫 CLI 执行：

  ```ts
  if (import.meta.main) {
    Command.run(command, { version: "0.0.0" }).pipe(
      Effect.provide(NodeServices.layer),
      NodeRuntime.runMain,
    );
  }
  ```

- **参考：** [`scripts/build-npm-launcher.ts`](../../../scripts/build-npm-launcher.ts) 与 [`scripts/resolve-nightly-release.ts`](../../../scripts/resolve-nightly-release.ts)。

## 例外

在依赖存在之前运行的轻量引导垫片（例如 `scripts/install.sh` / `scripts/install.ps1` 以及零依赖的 `scripts/npm-launcher/t3.mjs`），以及 `scripts/scenarios/` 下的 e2e 测试文件（在 `e2e` 运行器下运行），不使用 `effect/cli`。
