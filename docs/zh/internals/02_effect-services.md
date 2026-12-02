# Effect 服务

> 本文件为中文翻译，英文原文：[02_effect-services.md](../../internals/02_effect-services.md)。

服务器功能都是 Effect 服务。由传输层调用它们：[`ws.ts`](../../../apps/server/src/ws.ts) 中的 WebSocket RPC 处理器、
HTTP 路由、MCP 工具、定时任务与 CLI。本页说明编写这些服务的规则。
[Effect 服务约定](../../../.macroscope/check-run-agents/effect-service-conventions.md)
这项评审检查强制同一套规则；两者须保持同步。

## 功能应该放在哪里

服务器能力是某个领域目录（`project/`、`workspace/`、`git/`、`provider/` 等）中某个服务上的方法。
扩展已经拥有该领域的服务；只有在没有这样的服务时才新增一个。

传输层处理器只做三件事：解码请求、调用一个服务方法、把服务的类型化错误映射为传输层的错误。别无其他。
文件系统、Git、进程或持久化工作，目录命名，多步分发，重试与回滚都属于服务。

原因是可达范围。用户从 WebSocket 触发一项能力，代理通过 MCP 工具触达它，定时任务与 CLI 也会运行它。
写进某个处理器里的逻辑在其它入口就会缺失，而且测试它还需要一个套接字。纯计算的普通函数（一个 slug、
一个 SVG、一条消息）可以和服务放在一起；能力本身是方法。

```ts
// ws.ts: a thin handler
[WS_METHODS.projectsCreateNew]: (input) =>
  projectFolders
    .createNamedProject(input)
    .pipe(Effect.mapError((cause) => new ProjectCreateNewError({ cause }))),
```

处理器不自行添加 span 或请求指标。分组中间件对每次调用做授权
（[`RpcAuthorization.ts`](../../../apps/server/src/auth/RpcAuthorization.ts)），服务器的分组也会为其注入观测
（[`RpcInstrumentation.ts`](../../../apps/server/src/observability/RpcInstrumentation.ts)）。带每次调用上下文
（例如线程 id）的处理器用 `Effect.annotateCurrentSpan` 添加它。

## 服务模块的形态

每个服务一个模块，顺序为：导入、错误与模式、内联接口的 `Context.Service` 标签、`make`，然后是 `layer`。
[`WorkspacePaths.ts`](../../../apps/server/src/workspace/WorkspacePaths.ts) 与
[`T3ProjectFileLoader.ts`](../../../apps/server/src/project/T3ProjectFileLoader.ts) 是很好的参考。

```ts
export class FooWriteError extends Schema.TaggedError<FooWriteError>()("FooWriteError", {
  path: Schema.String,
  cause: Schema.Defect(),
}) {
  override get message(): string {
    return "Failed to write the foo file.";
  }
}

export class Foo extends Context.Service<
  Foo,
  { readonly write: (input: { readonly path: string }) => Effect.Effect<void, FooWriteError> }
>()("t3/area/Foo") {}

const make = Effect.gen(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  // ...
  return Foo.of({ write });
});

export const layer = Layer.effect(Foo, make);
```

- **导入。** 以命名空间方式从其子路径导入 Effect 模块：
  `import * as Effect from "effect/Effect"`，绝不用 `import { Effect } from "effect"`。使用方以同样方式使用
  服务模块：`import * as Foo from "./Foo.ts"`，然后 `yield* Foo.Foo` 与 `Foo.layer`。
  绝不用 `import { layer as fooLayer }`。对于 `@t3tools/contracts` 这类包，以及仅用于纯辅助函数、错误、
  模式、配置值或类型的模块，具名导入是可以的。barrel 以 `export * as TokenStore from "./tokenStore.ts"`
  的形式暴露整个服务模块，而不是重命名的 `make` 与 `layer` 导出。
- **接口。** 不要独立的 `FooShape`；把类型命名为 `Foo["Service"]`。
- **依赖** 来自环境（`yield* FileSystem.FileSystem`），绝不作为 `make` 的参数，这样 `make` 与 `layer`
  的类型就能显示它们需要什么。绝不要把依赖藏进模块全局变量、对单例的闭包，或调用运行时支撑的或命令式 API 的
  `Layer.succeed` 中。测试可以直接传入服务实例。配置、不可变值与有意为之的回调作为参数是可以的；它们不是服务。
- **`make`** 在模块拥有构造逻辑时存在，并且保持私有，除非其它模块导入它。Knip 会因未使用的导出而使 CI 失败。
  不要为了凑 `Layer.effect` 而写 `make = Effect.succeed(...)`；改用合适的构造器，例如 `Layer.succeed` 或
  `Layer.sync`。
- **命名。** 以实现命名的模块使用朴素的 `make` 与 `layer`
  （[`NodePtyAdapter.ts`](../../../apps/server/src/terminal/NodePtyAdapter.ts)）。同时容纳多个实现的端口模块
  则给它们命名，例如 `makeCloudflaredRelayClient` 与 `layerCloudflared`。
- **迁移。** 移动一个服务会删除旧文件并更新每个使用方，包括编排、MCP、测试与集成测试框架。不留再导出垫片。
- **测试** 通过服务验证行为，只有外部依赖才使用测试 layer。不要 mock 被测逻辑。

## Effect 函数与追踪

可复用函数使用 `Effect.fn("Service.operation")`，而不是返回 `Effect.gen` 的箭头函数或声明。
具名形式会创建 span；`Effect.fn(function* ...)` 只捕获栈帧。内联程序与 layer 构造仍用 `Effect.gen`。
对与外围操作共用同一 span 的内联处理器使用 `Effect.fnUntraced(function* ...)`。

服务操作与 I/O 默认使用具名 span。对按块/按事件的工作、紧凑循环，或已被同一操作的 span 覆盖的辅助函数，
有意识地使用 `Effect.fnUntraced`。在函数旁或一组相关函数旁说明理由。循环本身并不构成豁免：
其外层操作仍可以拥有有用的 span，而不必追踪每一次迭代。把已有的 span 名称与选项移入 `Effect.fn`，
而不是为同一操作再加第二个 span；对依赖函数参数的属性使用当前 span 的注解。当外层追踪器覆盖必须覆盖
span 创建时，在未追踪函数内部保留显式的 `withSpan`。

把 effect 组合子放在生成器函数体之后。需要函数输入的变换在 effect 之后接收它。当生成器需要显式返回类型时，
使用 `Effect.fn.Return<A, E, R>`，并保留泛型参数、惰性、作用域与中断行为。

## 运行时边界

`ManagedRuntime.make`、`runPromise` 与 `runPromiseExit` 属于应用与框架边界：React、原生回调、CLI、HTTP 适配器。
绝不要放在领域服务、仓库、持久化代码或服务构造器里。具名适配器可以把服务桥接为 Promise API，但不得有
Effect 服务依赖它。

在应用拥有的 layer 中组合一次共享资源，并把其上下文提供给集成运行时。不要为每个功能创建一个托管运行时或
Atom 运行时再分发出去。当获取可能失败且调用方需要回退时，保持失败为类型化：操作上的错误或显式的可选服务 layer。
不要用命令式运行时绕过 layer。

## 错误

- **属性。** 失败是带结构化属性的 `Schema.TaggedError` 类：操作或阶段、资源路径或实体 id、规范化的类别或状态。
  消息是固定的，或由这些属性构造，绝不来自 `cause`、`cause.message` 或字符串化的缺陷。
  不要有复制 `cause.message` 的 `detail` 字段。
- **原因。** 包装失败的 error 把直接底层错误保留为 `cause`；当每次构造都会包装一个错误时，将其设为必填。
  底层没有东西的校验错误与领域错误则没有 cause。
- **安全的值。** 属性与日志注解保持有界：不含原始载荷、命令参数或输出、签名 URL、凭据、查询字符串或任意缺陷文本。
  确切的值只存在于 `cause` 中。改为暴露类别、长度、计数，或 URL 的协议与主机。
  `DeviceBootError.diagnostics` 是有意为之的例外：经授权的设备用户与代理需要设备中心的启动命令与失败文本
  来诊断主机设置。它被限制在 2,000 个字符以内，并包含在错误消息中；其它服务错误仍遵循上述规则。
- **转换。** 在失败发生处构造错误，只在传输层把它映射为传输错误。转换边界让已在目标通道中的领域错误原样通过，
  只包装未知的或更低层的失败。在已知其上下文的地方逐个映射失败；不要把整条流水线包在一个通用错误里。
- **判别项。** 不要把同一个区分编码两次，既用具体标签又用单值 `operation`、`reason`、`kind` 或 `phase` 字面量。
  当该区分驱动控制流或面向用户的消息时，拆分类；只对诊断有帮助的字段保持为字段。
  抵达 HTTP、RPC、持久化状态或 UI 的消息属于行为，重构时必须保留。
- **映射器。** 不要写只做 `(...args) => new SomeError({ ...args })` 的辅助函数。只有当归一化、透传领域错误
  或添加上下文时才保留映射器。属于目标错误的映射器是该类上的静态工厂。
- **谓词** 直接导出为 `export const isFoo = Schema.is(Foo)`，而不是包装私有 `Schema.is` 的函数。
- **捕获。** 用 `Effect.catchTags({ ... })` 捕获已知标签，即使只有一个标签，也不要使用 `catchTag` 或
  带模式谓词的 `catchIf`。`Effect.catch` 用于处理整个通道；`catchIf` 用于结构性检查，例如平台错误码。

## 推送之前

- 你改动过的处理器是否做了解码、调用与错误映射之外的事？
- 代理（MCP）或定时任务能否使用这项能力？如果不能，这是有意为之吗？
- 你在新增服务之前，是否扩展了该领域已有的服务？
- 你运行 knip 了吗？没有导入者的新导出会让它失败。
- 你添加的每条禁用 lint、类型检查器或 LSP 诊断的指令，是否都说明了原因，写在 `-- reason` 后缀或上方注释中？
