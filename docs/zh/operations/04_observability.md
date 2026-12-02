# 可观测性

> 本文件为中文翻译，英文原文：[04_observability.md](../../operations/04_observability.md)。

服务器的可观测性有三个输出：格式化 stdout 日志（不本地持久化，SSH 托管启动的除外，位于 `~/.t3/ssh-launch/<state>/server.log`）、本地 NDJSON 追踪文件（始终开启），以及可选的 OTLP 导出（追踪、指标、日志）。

## 本地追踪与事件循环停顿

默认追踪路径（`server.trace.ndjson`）：

- 生产 / 显式 `--home-dir` / `T3CODE_HOME`：`<home>/userdata/logs/server.trace.ndjson`
- 关联工作树的开发运行：`<worktree>/.t3/userdata/logs/server.trace.ndjson`
- 非工作树的开发运行：`~/.t3/dev/logs/server.trace.ndjson`

离线汇总计数、速率与延迟分位数（即使服务器已停顿或停止也可以）：

```sh
t3 trace summary --since 30m --limit 40
# Set T3CODE_TRACE_FILE=/path/to/server.trace.ndjson for dev or copied traces
```

在活动 span 内发出的日志（`Effect.log*`）会作为 span 事件附带，除非配置了 `T3CODE_OTLP_LOGS_URL`（此时所有日志记录直接导出以避免重复）。

事件循环停顿（>2 秒）会写入 `server.eventLoop.stall` span，并追加到追踪文件旁的 `event-loop-stalls.ndjson`。SQLite span 带有 `db.connection`（`writer`/`reader`）与 `db.lock_wait_ms`（离开事件循环的队列等待时间——在归咎于查询速度之前先把它减去）。指标默认只在进程内，除非启用 OTLP 导出。

在追踪级别 Info 或以上（默认）、启用了计时的情况下，本地服务器文件会对常规 span 采样：SQLite、工作流运行（步骤代码、重试调度、清理，以及运行所启动的 agent 线程均被排除；作者在工作流主体内自行添加的 span 会被采样），以及由 `@t3tools/shared/observability` 中 `routineSpan` 标记的 span（高频查询与遍历）。一个在 10 毫秒内成功且没有事件的常规 span，只有在其自身 span ID 以 `00` 结尾时才会保留（约 1/256）。判断依据是每个 span 自身，而不是每个追踪或父级，因为后台 fiber 共享服务器的启动追踪，重复的定时心跳会复用同一个父 span。因此本地文件与 设置 → 诊断 中这些 span 的计数与平均值是有偏样本。`T3CODE_TRACE_MIN_LEVEL=Debug` 会保留全部。该采样不适用于 OTLP 导出。

## 本地 OTLP 栈（Grafana LGTM）

```sh
docker run --name lgtm -p 3000:3000 -p 4317:4317 -p 4318:4318 --rm -ti grafana/otel-lgtm
```

打开 `http://localhost:3000`（`admin`/`admin`），在 shell 中导出 OTLP URL，并从同一个 shell 重启服务器（从 Finder/Dock/开始菜单启动的打包桌面应用不会继承 shell 环境变量）：

```sh
export T3CODE_OTLP_TRACES_URL=http://localhost:4318/v1/traces
export T3CODE_OTLP_METRICS_URL=http://localhost:4318/v1/metrics
export T3CODE_OTLP_LOGS_URL=http://localhost:4318/v1/logs
export OTEL_RESOURCE_ATTRIBUTES=deployment.environment.name=development
vp run dev
```

## OTLP 配置与总开关

- **端点：** `T3CODE_OTLP_{TRACES,METRICS,LOGS}_URL` 优先于标准 `OTEL_EXPORTER_OTLP_{TRACES,METRICS,LOGS}_ENDPOINT` 与 `OTEL_EXPORTER_OTLP_ENDPOINT`。`T3CODE_OTLP_HEADERS` / `T3CODE_OTLP_PROTOCOL`（默认 `http/json`）只作用于 `T3CODE_OTLP_*` 端点；`OTEL_EXPORTER_OTLP_*` 端点读取 `OTEL_EXPORTER_OTLP_*` 的 headers/protocol（默认 `http/protobuf`）。设置项的优先级参见[用户遥测](../user/telemetry.md#将诊断导出到你自己的-opentelemetry-接收器)。
- **服务名是固定的：** `t3code-server`（后端）、`t3code-desktop`（Electron 主进程，仅追踪/日志）与 `t3code-web`（UI）。`OTEL_SERVICE_NAME` 会被忽略——用 `OTEL_RESOURCE_ATTRIBUTES` 区分安装（例如 `deployment.environment.name=staging`）。
- **总开关：** `T3CODE_OTEL_SDK_DISABLED`（优先于 `OTEL_SDK_DISABLED`，接受标准布尔写法；`OTEL_SDK_DISABLED` 只接受 `true`）禁用服务器与桌面端的全部 OTLP 导出，同时保持本地追踪与 stdout 不变。`OTEL_{TRACES,METRICS,LOGS}_EXPORTER=none` 禁用单个信号，除非被 `T3CODE_OTLP_*_URL` 覆盖。
- **追踪调优：** `T3CODE_TRACE_FILE`、`T3CODE_TRACE_MAX_BYTES`、`T3CODE_TRACE_MAX_FILES`、`T3CODE_TRACE_MIN_LEVEL`、`T3CODE_TRACE_TIMING_ENABLED`。
- **埋点规则：** 通过 `Effect.fn("Service.operation")` 划定追踪操作边界（参见 [Effect 服务](../internals/02_effect-services.md)）。把高基数 ID/路径放在 span 属性上，绝不要放在指标标签上。

## 堆快照

在 macOS 与 Linux 上（不支持 Windows），向 `server-runtime.json`（位于服务器状态目录、`logs/` 旁边）中的服务器 PID 发送 `SIGUSR2`，即可写出 `<logsDir>/server-<pid>-<timestamp>.heapsnapshot`，供 Chrome DevTools 的 Memory 面板使用：

```sh
pid="$(jq .pid "${T3CODE_HOME:-$HOME/.t3}/userdata/server-runtime.json")"
ps -p "$pid" -o command=   # verify it is the T3 server—never signal desktop or launcher
kill -USR2 "$pid"
```

- 写入会使服务器暂停（堆较大时可达一分钟以上），并需要大约与堆等量的空闲内存——只发一次，避免在正在换页的主机上执行。
- 快照包含 token、密钥与线程内容。绝不要公开分享，用完后请手动删除。
