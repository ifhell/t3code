# T3 Connect 故障排查

> 本文件为中文翻译，英文原文：[t3-connect-troubleshooting.md](../../user/t3-connect-troubleshooting.md)。

T3 Connect 连接要经过四个阶段：

1. **本设备**通过互联网到达 T3 Connect。
2. **T3 Connect** 校验你的登录状态与主机关联。
3. **主机的隧道 (tunnel)**（`cloudflared`）把请求转发到主机。
4. **主机上的 T3 Code** 作出应答。

连接失败时，打开 **设置 → 环境 (Settings → Environments)**，选择该环境，然后选择**详情 (Details)**——第一个失败的阶段对应下面的原因。在主机本身上，运行 `t3 connect status` 或查看 **设置 → 共享与访问**。

## 主机的隧道离线

T3 Connect 无法到达主机的隧道（主机睡眠/离线、T3 Code 未运行，或出站端口 7844 被封锁）。

1. 确认主机已唤醒且正在运行 T3 Code。
2. 在主机上运行 `t3 connect status`。
3. 若主机运行旧版本且已离线 7 天以上，请在主机上启动并更新 T3 Code 以重建其隧道。

## 主机上的端口 7844 被封锁

`cloudflared` 通过 **TCP 与 UDP 端口 7844** 向 Cloudflare 发起出站连接（7844 被封锁时普通 Web 流量仍然可用）。

- **Tailscale 出口节点**：在主机上运行 `tailscale set --exit-node=`，或在出口节点上允许出站 7844。
- **工作 VPN / 防火墙**：允许出站 TCP/UDP 7844，或通过添加直接的 Tailscale 路由绕过 T3 Connect（[通过多种方式访问同一台机器](./remote-access.md#通过多种方式访问同一台机器)）。

## 隧道正常，但 T3 Code 不应答

隧道已建立，但 T3 Code 未在 `127.0.0.1` 上响应（崩溃、正在启动、端口变化，或 `T3CODE_HOST` 只绑定了非回环 IP）。

在主机上重启 T3 Code（后台服务使用 `t3 service restart`），然后运行 `t3 connect status`。

## T3 Connect 地址无法解析或不应答

主机的 T3 Connect 地址在 DNS、TLS、连接阶段失败或超时。

1. 确认主机在线并运行 `t3 connect status`。
2. 若只有该主机失败，请检查 DNS/VPN/代理（过期的 DNS 缓存约 30 分钟后清除）。
3. 若该地址不再指向此主机，请重新关联：在 **设置 → 共享与访问** 中把 **T3 Connect** 关闭再打开，或运行 `t3 connect link` 并重启服务器。

## 本设备无法到达 T3 Connect

问题出在客户端设备的网络上：

1. 检查是否有强制门户或断开的 Wi-Fi。
2. 临时禁用 VPN、防火墙、广告拦截器或 DNS 过滤器（在 iPhone 上，试着关闭 Wi-Fi 的**连接助手 (Connectivity Assist)**）。
3. 换一个网络，或添加直接的 Tailscale 路由（[通过多种方式访问同一台机器](./remote-access.md#通过多种方式访问同一台机器)）。

## 登录、账户或关联问题

- **账户不同**：两端登录同一个 T3 Connect 账户（主机上：`t3 connect logout && t3 connect`）。
- **主机上禁用了 T3 Connect**：开启 **设置 → 共享与访问 → T3 Connect**，或运行 `t3 connect`。
- **关联尚未生效**：在主机上重启 T3 Code（`t3 service restart` 或重启桌面应用）。
- **会话过期**：退出 T3 Connect 后重新登录。
- **正在等待设备批准**：从已有设备批准显示的代码，或在主机上运行 `t3 auth connect-device approve <code>`（[批准新设备](./remote-access.md#批准新设备)）。
- **已达机器数上限**：注销一台未使用的主机，或[关联付费 T3 Chat 账户](./remote-access.md#通过-t3-chat-增加机器数)，然后重启主机。

## 时钟不准

T3 Connect 使用短期签名的凭证。请在主机与客户端设备上都启用自动日期与时间，然后重试。

## 主机运行的是较旧的 T3 Code

更新主机上的 T3 Code（[更新 T3 Code](./updating.md)）。

## T3 Connect 返回了错误

| 错误                                             | 修复                                                                                                                           |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `environment_link_limit_exceeded` / 隧道数上限   | 注销一台未使用的主机，或关联付费 T3 Chat 账户，然后重启主机。                                                                  |
| `auth_invalid` / `invalid_bearer`                | 运行 `t3 connect login`（或 `t3 connect logout && t3 connect`），然后重启服务器。                                             |
| 关联凭证过期或无效                               | 同步系统时钟，更新 T3 Code，然后重启。                                                                                         |
| HTTP 403（无法识别）                             | 若已开启设备批准，请更新客户端并批准它；否则检查代理/防火墙，并保存任何 Cloudflare Ray ID。                                     |
| HTTP 408、429 或 5xx                             | 暂时性问题——等待几分钟以便自动重试。                                                                                           |

修复永久性错误后，请重启主机（`t3 service restart` 或重启 `t3 serve`）。若 T3 Code 在 SSH 断开时停止，请参见[后台服务故障排查](./background-service.md#故障排除)。

## 报告问题

在 [GitHub](https://github.com/pingdotgg/t3code/issues) 上提交 issue，并附上：

- 从环境**详情 (Details)** 中获取的**复制诊断信息 (Copy diagnostics)**
- 主机上 `t3 connect status` 的输出
- 跟踪 ID（若显示）
- `~/.t3/userdata/logs/relay-client.ndjson`（隧道令牌已被剥离）
