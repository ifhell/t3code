# 产品使用数据与诊断

> 本文件为中文翻译，英文原文：[telemetry.md](../../user/telemetry.md)。

T3 Code 会发送轻量的产品使用事件和中继连接跟踪数据，以保持应用可靠、快速。提示词、响应、文件内容和凭据绝不会被包含在内（除非你明确批准一张附带对话文本的[代理反馈](#agent-feedback)卡片）。

## 产品使用事件

服务器会以哈希化的随机安装 ID（登录时还会附带哈希化的 T3 Connect 账户 ID，以及随机的客户端设备 ID）向 `ingest.t3.codes` 发送使用事件。事件包含提供方、目录中的模型名称（非目录模型上报为自定义）、推理强度、权限模式、轮次/请求结果、时长、发布通道以及 token 计数。

## 禁用遥测

- **服务器 / CLI**：在启动前设置 `T3CODE_TELEMETRY_ENABLED=false` 或 `DO_NOT_TRACK=1`（`DO_NOT_TRACK=1` 优先）。CI 环境（`CI`、`GITHUB_ACTIONS`、`GITLAB_CI`、`JENKINS_URL`）默认禁用遥测，除非设置了 `T3CODE_TELEMETRY_ENABLED=true`。
- **桌面应用**：在你的 shell 配置文件（macOS/Linux）或用户环境变量（Windows）中导出 `T3CODE_TELEMETRY_ENABLED=false` 或 `DO_NOT_TRACK=1`，然后重启。
- **托管策略**：管理员可在[托管策略](./managed-policy.md#其他能力)中为服务器和桌面应用设置 `"telemetry": false`。
- **移动应用**：在 **设置 → 关于 T3 Code → 诊断 (Settings → About T3 Code → Diagnostics)** 中分别切换 **发送崩溃报告 (Send crash reports)** 与 **发送连接跟踪 (Send connection traces)**。

## 中继连接诊断

T3 Connect 会向 Axiom 发送连接计时、请求路径、环境/线程 ID 以及错误类型（不含地址、日志或堆栈帧）。可通过上述服务器遥测退出选项或 `T3CODE_OTEL_SDK_DISABLED` / `OTEL_SDK_DISABLED` 禁用。

## 代理反馈

这是一个可选工具，供代理报告 T3 Code 缺陷或缺失能力。在 **设置 → 实验室 → 代理反馈 (Settings → Labs → Agent feedback)** 中配置：

- **关闭 (Off)**（默认）：反馈工具与 `t3 feedback` 被禁用。
- **当我要求时 (When I ask)**：仅在你要求时由代理提交报告，任何内容离开你的机器之前都会以交互式批准卡片展示。
- **自动 (Automatic)**：当代理遇到 T3 工具失败时，还会发送极简的自动报告（仅问题类型 + 工具/命令名，不含文本或对话）；并启用 `t3 feedback` CLI 报告（每小时最多 10 次）。

批准卡片会展示确切负载（预期/实际/变通方法、不含文本的轮次概要，以及可选的 **包含对话 (Include the conversation)**，上限 16 KB）。文件路径、用户名、主机名、Git 远程地址和疑似机密字符串在保存前均会被清除，且报告使用一次性随机 ID。使用 `t3 feedback list [--json]` 检查本地报告。

## 用于移动端通知的代理活动

**设置 → 共享与访问 → 发布代理活动 (Settings → Sharing & access → Publish agent activity)** 会将项目/线程标题、模型名称和轮次状态发送到 T3 Connect 中继，用于[移动端通知与实时活动](./mobile-notifications.md)。此功能独立于遥测——如果你不需要，可直接在主机上关闭它。

## 将诊断导出到你自己的 OpenTelemetry 接收器

打开 **设置 → 维护 → 诊断 (Settings → Maintenance → Diagnostics)**（按环境生效），输入 OTLP HTTP 端点（例如 `http://localhost:4318/v1/traces`），保存并重启服务器。使用 **测试 (Test)** 验证连通性。

`T3CODE_OTLP_*_URL` 和标准 `OTEL_EXPORTER_OTLP_*` 环境变量会覆盖已保存的设置（使用 `T3CODE_OTLP_HEADERS` / `T3CODE_OTLP_PROTOCOL=http/protobuf` 或对应的标准 `OTEL_EXPORTER_OTLP_*` 等价项来配置认证与 protobuf）。
