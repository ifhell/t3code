# 性能回归检查

> 本文件为中文翻译，英文原文：[16_performance-regressions.md](../../internals/16_performance-regressions.md)。

每个表面一个基准测试，CI 上的传输体积门禁，以及一个启动性能分析器：

| 检查                 | 运行方式                               | 来源                                                                       |
| :--------------------- | :-------------------------------- | :--------------------------------------------------------------------------- |
| 服务端进程         | `vp run report:server`            | [`scripts/metrics/server`](../../../scripts/metrics/server)                     |
| Web 客户端             | `vp run report:client`            | [`scripts/metrics/web`](../../../scripts/metrics/web)                           |
| 移动端客户端          | `vp run mobile:metrics`           | [`scripts/metrics/mobile`](../../../scripts/metrics/mobile)                     |
| 线程负载预算 | CI（`thread-transfer-report.yml`） | [`apps/server/integration`](../../../apps/server/integration) `TransferBudget*` |
| 冷启动             | `vp run profile:startup`          | [`scripts/profile-startup.mjs`](../../../scripts/profile-startup.mjs)           |

每个基准测试都接受 `run`、`ab <checkoutA> <checkoutB>` 与 `compare`，且 `--help` 会说明每个用例
度量什么。在负载机器上做孤立运行说明不了什么：在同一台机器上用 `ab` 比较各个 ref，
它会交替它们（A B，然后 B A），使漂移落在两侧。

[`scripts/metrics/core`](../../../scripts/metrics/core) 是基准测试共享的部分：交替的轮次、
在其他进程与本次运行竞争时发出警告的机器监视器、bootstrap 比较与 A/A 噪声下限、
假的 GitHub，以及 web 与移动端运行所播种的 40 文件分支。基准测试从 `core` 导入共享代码，
绝不从另一个基准测试导入。

## 传输与负载预算

负载预算在
[`transferBudgetV2.integration.test.ts`](../../../apps/server/integration/transferBudgetV2.integration.test.ts)
中强制执行（其需显式启用的对象按契约类型为 `Required`，因此新的客户端启用项必须被测试），
并由 `TransferBudgetReport.integration.ts` 在 PR 上报告。每当改动投影 schema、历史分页、外壳同步或
线程状态时，运行它以及你所改动代码旁边的测试。

核心传输不变量：

- **有界窗口。** 冷打开、历史页与恢复追赶在解码完整负载之前强制执行字节与行数边界，
  并排除活动窗口之外的已结束运行与重复消息表。
- **线程快照上不含原始工具正文。** 原始命令输出、动态工具结果正文与
  内联文件变更正文在传输边界被省略（差异与显式记录导出按需获取完整数据）。
- **实时命令输出绕过编排事件。** 适配器在事件
  摄取之前将原始命令输出流式发送到
  [`CommandOutputHub`](../../../apps/server/src/orchestration-v2/CommandOutputHub.ts)，客户端只在命令行展开时
  订阅。绝不要把输出增量通过 `turn_item.updated` 路由——繁忙的命令会淹没事件存储并阻塞每个线程。
- **增量外壳同步。** 初始外壳只发送活动导航行（省略已归档
  行、空闲子代理与较早的已搁置线程），恢复时发送增量而不是完整
  快照。

## 服务端进程指标

`report:server` 针对假的 Anthropic API 与真实的 `claude` CLI 度量服务端 CPU、唤醒次数、RSS、堆与首次请求延迟：

- 使用 `scaling` 把每线程成本与固定服务端开销分开，使用 `--soak <minutes>` 来
  发现上升的堆斜率（泄漏）。泄漏只会出现在 soak 所驱动的代码中，因此给具有长期存活状态的
  新子系统在其工作负载中安排一份。
- 通过 `working` 引导服务端工作：许多工作树线程同时编辑文件，且一个客户端
  订阅全部它们。线程增加时每分钟轮次保持平稳，意味着瓶颈是服务端，而不是代理。
- 没有任何用户会每天遇到的上限，例如 20 个客户端同时重连，只用
  `--stress` 运行；默认重连是一个用户的 3 台设备各持有 10 个线程。
- `--quick` 为每个 PR 或夜间检查缩短每个窗口；`compare` 拒绝混合 quick
  与完整运行。`--help` 说明什么场景该信什么。
- 用 `--no-agent-scope` 测试 macOS、Windows 与 Linux：Linux 的 systemd agent scope 会掩盖
  其他平台所运行的每进程轮询路径。

## 客户端切换指标

`report:client` 为生产环境构建 web 应用，用重放的线程播种服务端（无付费
模型）、一个大的差异、假 GitHub 上的一个拉取请求与一个本地页面，并像人一样驱动无头 Chromium。
`--help` 列出各用例以及 `--cases` 接受的分组。它启动 Playwright 的
Chromium 无头 shell，安装依赖并不会下载它；对固定版本的 `playwright-core`，每台机器安装一次：
`node scripts/node_modules/playwright-core/cli.js
install --only-shell chromium`。

- harness、种子与重放代理都来自脚本，因此较旧的检出可作为 A 使用；它无法运行的用例
  会被跳过并指名。`compare` 拒绝工作负载（用例、轮次、长
  线程长度）不同的文件，并把每次运行的中位数作为一个样本：来自一个页面的样本不
  独立，因此它只在每侧 2+ 次运行时才设门禁。
- **切换**是来自一个小的中枢线程的侧边栏点击。一个用例的首次访问与其重访
  是分开的指标，因为首次访问是该线程在该页面中的首次打开。Event Timing 的 16 ms 阈值以下的
  绘制按 16 ms 计。
- Device 表面在 harness 中没有设备流，因此其用例度量的是空状态，而不是
  一个流式设备。面板用例还会记录所打开表面的 DOM 大小，这是确定性的；
  产物中的 `*.census.json` 说明什么占了主导。
- 内存（GC 之后的堆与 DOM）在加载时、首次访问之后以及每个
  已度量轮次运行完之后采样，而不是每次切换采样。渲染器 CPU 在工作线程流式传输
  其重放轮次时采样；该轮次在其之前或期间结束的窗口会被跳过并指名。`--soak <n>` 重复每个
  用例 n 次，并按 soak 后半段对每次迭代的堆、DOM 与监听器增长做拟合。它
  在关闭 V8 编译层的第二个浏览器中运行：随着更多函数变热，编译代码会持续增长数十次
  迭代，而这只在实际是预热时会被读作泄漏。

`--renders` 统计每一步的 React commit 与组件渲染次数，不计 React 跳过的
子树，并给出顶层组件及每次渲染的原因（`mount`、`state#<hook slot>`、
`props:<changed keys>`、`parent-same-props<-Parent`、`context`）。计数在运行之间几乎不动，
因此 `compare` 对它们设门禁，它们能捕获时序噪声所掩盖的问题。探针会拖慢 commit，因此
比较渲染运行要与渲染运行相比。名称需要 `--unminified`；`--slot-diff A,B` 把这些
组件变更的 hook 槽差异写入 `renders.ndjson`。

`--trace` 用 CPU 分析多追踪一轮，并通过构建的 sourcemap 映射它。
每一步，运行其输入的任务会拆分为强制的样式与布局（末尾列出顶层调用点）
与 JS：按包的自有时间，然后按源文件与按库的包含时间，每个样本各计一次，
因为累加嵌套帧会把一个库计很多次。步骤搁置之前的长任务随后列出其顶层来源。
键盘快捷键通常在后一个任务中渲染，因此要读它的长任务，而不是它的输入任务。

`noise <一个检出对自身的 ab 目录> --out floors.json` 度量每个指标的 A/A
离散度并为每个指标写出下限，以及哪些太嘈杂而无法设门禁；用 `--floors` 把它传给 `compare` 或
`ab`。按机器校准；没有下限时，应用默认值。

## 移动端切换指标

`mobile:metrics` 是 `report:client` 的移动端对应物，构建在 [mobile:behavior](../../../scripts/mobile-behavior/README.md) 的栈上：
一个 Simlock iOS 模拟器、一个仅提供方为脚本化 `evalbot` 的服务端、一个为带行为探针的
检出提供服务的 Metro，以及共享的 40 文件分支及其在假 GitHub 上的拉取请求。每一步都是通过
agent-device 的真实点击、滑动或输入字符串，处于一个探针窗口内，该窗口记录应用的触摸、
React commit、首次显示目标线程行的 commit、输入框按键，以及 JS 与 UI 帧。

- 池只安装开发客户端。`--build dev`（默认）运行开发包：
  commit 与渲染计数（`--renders`）以及 A/B 差异具有代表性，绝对时间
  则没有。`--build release` 在同一客户端上以 `hermesc -O` 字节码运行生产包
  （[release-bytecode.ts](../../../scripts/mobile-behavior/release-bytecode.ts)），探针由其 env 标志
  保留，而不是 `__DEV__`。它没有 commit ms（React 的分析
  字段），没有 `--renders`，且 soak 留存中的组件名为压缩后的名称。
- `compare` 像 web 端一样设门禁：每次应用启动的中位数是一个样本，因此只在一种
  模拟器型号上以 `--ab-rounds 2` 或更多设门禁。`noise` 从 A/A 运行校准下限。
- 延迟从 JS 所见的触摸结束开始计，因此忙得接不了触摸的 JS 线程
  会隐藏部分延迟。对原生菜单项（Git 控件的 Review changes、
  列表切换器的 Issues）的点击从不会作为触摸到达 JS，因此它从该项的 JS 处理程序开始计，
  共享的 `Menu` 与原生头部菜单会向探针报告该处理程序：比手指更晚。
- 侧边聊天会播种一次交换，因为空的侧边聊天显示占位符而不是
  时间线，永远不会被计为内容。
- `--soak <n>` 重复切换用例并在每个用例之后采样 Hermes 堆，给出预热后
  每次迭代与每个用例的增长。每次采样前会执行完整的 Hermes `gc()`。用
  `--build release` 做 soak：开发构建每次迭代增长约 5 MB 且没有泄漏，全部来自
  DevTools 后端、启用调试器的 Hermes 使闭包局部变量存活、react-refresh，以及
  React 的开发调试栈。
- `settled` 是一秒安静之前的最后一个 commit。任何流式传输的线程都会让 Home
  持续 commit，因此只有 `switch-working` 流式传输，且它在完成时停止其线程。

## 持久化与后台工作不变量

- 事件存储序列游标与启动恢复候选选择必须查找索引，而不是扫描
  保留的历史或解码已完成的线程，只为发现没有剩余工作。
- Trace 与提供方日志必须使用异步、串行化的写入与轮转——同步追加
  会在慢磁盘（尤其是 Windows）上阻塞服务端事件循环。
- 后台感知与结算工作必须按线程合并，并忽略高频
  记录/工具输出增量。

## 移动端循环动画

`apps/mobile/package.json` 为 iOS 键盘避让启用了 Reanimated 的 `DISABLE_COMMIT_PAUSING_MECHANISM`，
而不使用 React Native 的 `preventShadowTreeCommitExhaustion`。连续的 Reanimated 帧
（`withRepeat`）每一帧都向影子树提交，可能饿死 React 的 JS commit，冻结
屏幕（或在开发中因 `ShadowTree.cpp: assertion failed` 中止）。对于在重量级内容旁边运行的循环动画，
使用 React Native 的 `Animated` 并设 `useNativeDriver: true`（参见
[`thread-work-log.tsx`](../../../apps/mobile/src/features/threads/thread-work-log.tsx)）。
