# 测试

> 本文件为中文翻译，英文原文：[15_testing.md](../../internals/15_testing.md)。

编写测试以及在评审中要求测试的规则。

## 测什么

- 测那些可能被破坏的行为，例如编排与事件溯源、提供方协议转换、认证与权限守卫、持久化与迁移、外部格式解析、竞态修复，以及缺陷修复所改动的逻辑。不要为类型已经保证的内容、平凡逻辑、文案文本、冒烟运行、mock 调用镜像、回调连接，以及渲染为静态标记的 props 写测试。
- 先扩展再新增。当现有测试或表格已覆盖该行为时，在那里加一行或一条断言。只有在没有用例适配时才新写 `it`。
- 只在一个层次上测：在 `main` 上会失败的最低层次。不要在包装测试中、在每个调用点、或在同一逻辑的 web 与移动端副本中重复该用例。
- 只为需要真实浏览器的行为写浏览器测试：布局与滚动、焦点与指针输入、真实 worker，或与其 hook 连接的组件。组件所调用的逻辑在其旁边写单元测试（`*.logic.test.ts`）。浏览器测试文件在 CI 中运行首个测试前要花数秒加载其模块图；单元测试只需毫秒。
- 在评审中，只在缺失的测试能捕获真实回归时才要求它。不要为每个常量、标签或 `switch` 分支要求一条断言。标记违反上述规则的新测试，并指出修复方式：并入现有用例或表格、删除、只保留一层，或把断言在不渲染时也能通过的浏览器测试移为单元测试。
- 后端行为变更随附针对该行为的聚焦测试。
- 缺陷修复的证明取决于缺陷类型。逻辑、数据、状态与协议缺陷先写一个失败的测试（在 `main` 上因该原因失败的最少数量，若合适则放在该模块测试文件的现有用例中），然后再修复。纯视觉缺陷（间距、颜色、对齐、布局抖动）以改动前/后截图作为证明，不写测试：不要为细枝末节添加 UI 测试，当截图已经展示问题时也不要在评审中要求测试。无可见表面的仅服务端修复随附测试以及一段简短的运行时记录。

## 等待工作

- 服务端是事件溯源的，副作用在命令提交之后运行。在测试中，排空 effect worker（`OrchestrationEffectWorkerV2.drain`），或等待标记该里程碑的特定已持久化事件或 `Deferred`。绝不要依赖 sleep 或轮询等待。需要超时才能通过的测试是错误的。具体而言：
  - `it.effect` 运行在 `TestClock` 上；`Effect.sleep` 只能通过 `TestClock.adjust` 推进。`it.live` 是墙钟时间，仅用于子进程或网络 fixture。
  - 不要 `yieldNow` 或 `sleep` 轮询循环。等待 `Deferred`、从 `Queue` 取值，或排空 worker。
  - 不要每个测试的超时参数或 `retry`。项目超时就是上限，不稳定的测试要修好，而不是重试。
  - 不要 `performance.now()` 或 `Date.now()` 差值。对事件与计数断言，不要对流逝时间断言。
  - 浏览器测试通过 `expect.element` 或 `vi.waitFor` 断言，绝不用 `requestAnimationFrame` 或 `transitionend`。
  - `vi.mock` 工厂不得展开会引入 Shiki 或 diff worker 的真实模块。
  - `it.skip` 及其同类需要在其上一行有跟踪 issue：`// quarantine: #1234 <why>`。
  - Lint 会强制执行这些：`t3code/no-test-timeout-or-unreasoned-skip`、`t3code/no-frame-waits-in-browser-tests`、`t3code/no-wall-clock-in-tests`、`t3code/no-real-time-wait-in-tests`、`t3code/no-polling-loop-in-tests`。

## Web 浏览器测试

- Web 浏览器测试命名为 `*.browser.test.tsx` 或 `*.browser.test.ts`，并使用 `apps/web/test/render.tsx` 中的 `await using screen = await render(...)` 渲染。`t3code/require-disposable-render` 会对旧写法报错。
  - 在挂载后获取测试所驱动的东西（它推进的假定时器、它在挂载后设置的 spy）要在 render 之后获取，以便它在卸载之前被释放。首次渲染所读取的任何内容都要放在 render 之前。
  - 先渲染再等待或点击的辅助函数要把 screen 放入 `AsyncDisposableStack`，并只在成功时 `move()` 出去，这样失败的等待仍会卸载。
  - `rerender` 每次调用都需要新的 element。
  - 不要生命周期 hook，也不要模块级可变状态。`vi.mock` 工厂读取的共享 mock 状态由测试顶部的 `setup()` 调用重置。
  - `router` 默认开启。仅在附一行说明原因的注释时才传入 `router: false`。

  ```tsx
  it("saves on Enter", async () => {
    const onSave = vi.fn();
    using _now = vi.spyOn(Date, "now").mockReturnValue(0);
    await using screen = await render(<TitleEditor onSave={onSave} />, { router: "/threads/1" });
    await userEvent.type(screen.getByRole("textbox"), "Title{Enter}");
    expect(onSave).toHaveBeenCalledWith("Title");
  });
  ```

## 场景

场景是 [`scripts/scenarios`](../../../scripts/scenarios) 中的 [e2e](https://e2e.com/docs) 测试（`*.e2e.ts`），它们使用免费的 `Replay (dev)` 代理驱动真实应用（服务端、HTTP/WS、Web 浏览器或池化的 iOS 模拟器）。对用户可复现的缺陷修复，用场景作为真实应用证明：

```sh
vp run scenarios                                                  # run all
vp run scenarios:prove scripts/scenarios/<name>.e2e.ts --base main --upload-command "ghdrop upload"
```

- 每个文件一个测试（来自 `./t3.ts` 的 `WEB` 或来自 `./t3-mobile.ts` 的 `IOS`）。在调用 `t3.open(...)` 之前通过 `t3.project` / `t3.thread` 播种项目与线程，这样应用不会落到首次运行设置。
- 在 web 场景中，直接用 `t3.open(thread)` 或 `t3.open("/settings/...")` 导航，除非该场景正是要检验侧边栏导航。
- 只对缺陷所破坏的行为放置 `expect` 断言，并在缺陷显现处调用 `app.screenshot("label")`，以便 `scenarios:prove` 配对基准与修改后的截图。绝不要调用 `agent.act` 或 `agent.assert`（未配置模型）。
- 应用以最小环境启动（`PATH`、`HOME`、临时目录）；通过 `T3_SCENARIO_INHERIT_ENV='VAR,PREFIX_*'` 传入额外环境变量。每个检出一次只运行一个场景。
- `scenarios:prove` 只有在测试在基准上失败且在修改后通过时才以 `0` 退出（`1` = 未能证明，`2` = 应用启动失败，`3` = 场景在断言前就失败）。iOS 场景会租用 Simlock 模拟器，并需要 `SIMLOCK_AGENT_DEVICE_URL` 与 `AGENT_DEVICE_DAEMON_AUTH_TOKEN`。
- 场景无法覆盖桌面外壳/IPC、Android、特定提供方的协议行为（replay 说的是通用 ACP），或时序/性能回归。
