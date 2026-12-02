# 中继可观测性

> 本文件为中文翻译，英文原文：[05_relay-observability.md](../../operations/05_relay-observability.md)。

中继的 Alchemy 栈（`infra/relay`）会创建按阶段隔离的 Axiom 数据集（`t3-code-relay-traces-<stage>`、`t3-code-mobile-logs-<stage>`、`t3-code-mobile-metrics-<stage>`）、作用域受限的只写摄取 token、`t3-code-mobile-sourcemaps-<stage>` R2 存储桶，以及健康看板（`t3-code-relay-health`、`t3-code-mobile-health`）。

优先使用 Axiom 看板与 APL 查询，而不是跟踪 Cloudflare Worker 日志。脚本化查询使用账号级 `AXIOM_TOKEN` + `AXIOM_ORG_ID`（运行时摄取 token 是只写的）。Effect HTTP 属性位于 `attributes.http.*` 下，中继自定义注解位于 `attributes.custom` 下。

## 告警

[`infra/relay/src/monitoring.ts`](../../../infra/relay/src/monitoring.ts) 中的阈值监视器在设置 `RELAY_ALERT_NOTIFIER_ID` 后启用（可选的警告发往 `RELAY_WARNING_NOTIFIER_ID`）。监视器统计 HTTP 状态码而非 span 错误——9 秒的中继超时即使没有 span 错误标志也会返回 504，而主机离线时 `/connect` 返回 502 是正常的。

- **链路 / 隧道恢复失败 / Cloudflare 429：** 检查 `t3-code-relay-health` 上的 “Link failures by reason” 与 Cloudflare API 状态。持续的 429 说明 Cloudflare API 限流或恢复循环；Postgres 变慢则指向 DB/Hyperdrive。
- **环境不可达：** 在归咎主机之前，先检查 Cloudflare Tunnel 状态与最近的中继部署。
- **推送投递失败：** 查看 `relay.apns_deliveries.process_signed_job` 或 `relay.fcm.process` 的错误——APNs 密钥或 FCM 服务账号过期会让每个任务都失败。
- **流量被丢弃：** 先检查 `https://relay.t3.codes/health`。
- **隧道清理停止 / 删除失败：** 检查 `relay.managed_endpoint_reaper.sweep` span 与 Cloudflare API 错误。要在事故期间暂停清理，请设置 `RELAY_TUNNEL_CLEANUP_MODE=off` 并重新部署中继（参见[托管隧道清理上线](./03_release.md#托管隧道清理的推出)）。
- **账号删除失败：** 某个 Clerk 账号删除持续失败。`select * from relay_account_deletions where completed_at is null order by attempts desc` 可查出是哪个，而每次 `relay.account_deletion.process_pending` 遍历下失败的 `relay.account_deletion.delete_account` span 会指明阶段（通常是 Cloudflare 隧道拆除）。该记录会保留并每 5 分钟重试，直到成功。

## 移动端崩溃与错误

移动应用把 `expo-observe` 遥测发往中继（`/v1/mobile/observe`），中继将日志、指标与 span 转发到 Axiom，并使用 R2 中的 source map 对发布版 Hermes JS 栈做符号化（`relay.symbolication.status` 记录结果）。

- **统计真实原生崩溃：** 致命 JS 错误也会触发一次原生 abort；统计原生崩溃时请过滤掉 `relay.crash.js_fatal`（以及 Android 系统的 `SIGKILL`，它表示内存压力/滑动关闭）：

  ```apl
  ['t3-code-mobile-logs-prod']
  | where ['attributes.expo.error.source'] == 'nativeCrash'
  | where isnull(['attributes.relay.crash.js_fatal'])
  | summarize count() by ['attributes.exception.type'], ['attributes.exception.message']
  ```

- **符号化 iOS 原生崩溃：** 从 R2 的 `ios/dsym/<easBuildId>.zip` 下载该构建的 dSYM 归档，并解析偏移（`T3Code + <offset>`）：

  ```sh
  unzip <easBuildId>.zip
  atos -arch arm64 -o T3Code.app.dSYM/Contents/Resources/DWARF/T3Code -l 0x100000000 \
    $(printf '0x%x' $((0x100000000 + <offset>)))
  ```

- **Source map 上传密钥：** `MOBILE_SOURCEMAPS_R2` 来自 Alchemy 输出 `mobileSourceMapsUploadCredentials`（`cd infra/relay && vp exec alchemy state read T3CodeRelay/prod/output`）。把它存为 GitHub Actions 密钥（用于 OTA 更新）以及 EAS 仅 `production` 的密钥（绝不要用于 `preview`，那里会运行 PR 代码）。
- **移动端告警（[`infra/relay/src/mobileTelemetry/monitoring.ts`](../../../infra/relay/src/mobileTelemetry/monitoring.ts)）：** 发布后立刻出现的崩溃尖峰通常意味着糟糕的 OTA——在 EAS 中回滚。Android 系统 kill 的尖峰滞后于发布，指向内存泄漏或主线程卡死。
