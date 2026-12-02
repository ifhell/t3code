# 维护、电源与诊断

> 本文件为中文翻译，英文原文：[diagnostics.md](../../user/diagnostics.md)。

控制 T3 Code 执行后台检查的积极程度、在代理工作时保持计算机不进入睡眠、检查服务器健康状况，并分析本地跟踪文件。

## 后台活动与电源

在 **设置 → 维护 (Settings → Maintenance)** 下配置（按环境生效）：

- **后台活动 (Background activity)**：选择 **均衡 (Balanced)**、**性能 (Performance)** 或 **省电 (Battery saver)**，或展开 **高级 (Advanced)** 以自定义主机锁定时 / 低电量时 / 使用电池时暂停、**Git 获取间隔 (Git fetch interval)** 以及提供方健康检查间隔。
- **代理工作时保持唤醒 (Keep awake while agents work)**：在代理轮次运行时阻止主机操作系统进入睡眠。
- **重启后继续线程 (Continue threads after restarts)**：在更新、崩溃或重启后自动恢复受支持的活动线程（[详情](./updating.md#重启后继续线程)）。
- **提供方更新检查 (Provider update checks)**：启用对更新版提供方 CLI 和更新模型目录的检查。
- **工件与日志 / 立即删除 (Artifacts and logs / Delete now)**：管理磁盘清理（[存储清理](./project-settings.md#存储清理)）与数据库压缩（[回收数据库空间](./background-service.md#回收数据库空间)）。

## 诊断视图

打开 **设置 → 维护 → 诊断 (Settings → Maintenance → Diagnostics)**（选择一个环境）以检查：

- 实时服务器日志与近期故障
- 跟踪跨度 (trace spans) 与 CPU/内存资源历史
- 正在运行的子进程（含向其发送信号或停止的控件）
- **OpenTelemetry 导出 (OpenTelemetry export)**（OTLP HTTP 端点；参见[导出诊断](./telemetry.md#将诊断导出到你自己的-opentelemetry-接收器)）

在移动端，过去 7 天的启动崩溃记录在 **设置 → 诊断 (Settings → Diagnostics)** 下，供提交缺陷报告使用。

## 检查本地跟踪文件（`t3 trace`）

直接从主机终端汇总服务器轮转跟踪文件中的延迟、速率、中断与故障：

```sh
t3 trace summary                    # Top 25 busiest spans
t3 trace summary --since 30m        # Spans ended in the last 30 minutes
t3 trace summary --since 2h --limit 50
```

传入 `--base-dir <path>`（或设置 `T3CODE_HOME`）以使用非默认数据目录。
