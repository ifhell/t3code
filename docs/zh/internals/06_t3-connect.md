# T3 Connect

> 本文件为中文翻译，英文原文：[06_t3-connect.md](../../internals/06_t3-connect.md)。

T3 Connect 使用 Clerk 做云身份。中继管理环境链接、引导凭据与受管隧道分配。常规 HTTP 与 WebSocket 流量直接从客户端发往环境的隧道主机名——中继 Worker 不在数据路径上。

唯一的转发例外是自动化 webhook（[`HookForwarder.ts`](../../../infra/relay/src/hooks/HookForwarder.ts)），它为发送方提供稳定的 URL，同时把令牌/签名校验留给环境，并让请求体/令牌不进入追踪。可选的离线保留会把原始 webhook 请求存入每条链接一个的 Durable Object（[`HookInboxObject.ts`](../../../infra/relay/src/hooks/HookInboxObject.ts)），而不是 Queues 或 Postgres，因为保留的请求需要按链接排序、重试时序与更大的载荷上限。

部署与 Clerk 配置见 [Connect 设置运行手册](../operations/02_connect-setup.md)。

## 中继是受信代理

- **DPoP 绑定的引导铸造。** 对于已链接用户，中继请求环境铸造一个绑定到客户端 DPoP 密钥的一次性引导凭据。客户端直接与环境兑换，换取[环境会话](./04_environment-auth.md)。中继从不见到会话令牌，且引导凭据在没有客户端证明密钥时毫无用处。
- **双向认证。** 环境只接受有界的、防重放的中继证明，其针对自身身份、已链接用户与操作；中继校验绑定到请求 nonce 与客户端证明密钥的已签名环境响应，因此隧道背后的任何东西都无法冒充环境（[`CloudLink.ts`](../../../apps/server/src/cloud/CloudLink.ts)、[`EnvironmentConnector.ts`](../../../infra/relay/src/environments/EnvironmentConnector.ts)）。
- **明确的信任假设与设备批准。** DPoP 保护的是一次诚实的交换，而不是被攻陷的中继签名密钥。启用 `requireConnectDeviceApproval` 会把信任从中继转移到已批准的 DPoP 密钥指纹：不受信的密钥铸造出的凭据在某个持有 `access:write` 的人批准该密钥之前无法使用，而撤销一个密钥会撤销其所有会话与待处理凭据。批准会接纳一个已登录属主云账户的设备，且不向批准者返回任何凭据，因此仅有 `access:write` 就足够，关闭该设置也是如此。
- **防劫持与防 SSRF 规则。** 受管隧道只暴露服务器自身的回环 HTTP 源（忽略调用方提供的源）。中继拒绝在不同密钥下重新链接一个仍活动的环境 ID，直到它被取消链接；只从自己的受管分配解析端点；且在健康检查或铸造请求上绝不跟随重定向。

## 链接、分配与隧道的生命周期

- CLI 授权、期望暴露与运行中的连接器各自有独立的生命周期：链接可以在停止时记录意图，而登出会撤销云凭据而不卸载后台服务。
- 正常的 CLI 关闭会释放其付费隧道，同时保留主机名预留与分配记录（因此环境显示为离线而非未授权）。客户端安装的链接与更新交接会在关闭期间保留隧道，使更新不必支付 DNS/路由传播延迟。
- 每次分配变更都会递增其 `generation`。取消链接会在外部拆除之前提交授权撤销，而释放/回收以所认领的 generation 加锁，因此延迟的清理绝不会删除被并发重启或重新链接复用的隧道（[`ManagedEndpointProvider.ts`](../../../infra/relay/src/environments/ManagedEndpointProvider.ts)）。
- 空闲隧道回收只删除其主机已注册恢复的隧道（且绝不删除未分配的孤儿），因此无法自愈的主机不被触碰。

## T3 Chat 套餐上限链接

T3 Chat 使用 WorkOS 而非 Clerk，因此账户通过共享密钥经用户同意链接。T3 Chat 拥有链接与套餐状态；中继不存储副本，只在账户达到新环境的默认上限时查询 T3 Chat，若失败则关闭为默认上限而不打断现有槽位。

## OAuth 陷阱

- 交互式客户端使用 Clerk 会话模板 JWT；无头 CLI 使用无密钥的公共 PKCE OAuth 客户端。中继必须同时接受两者。
- 回环 CLI 登录从托管的 `/connect` 页面开始，使登录在 Clerk 的 authorize 端点之前完成（直接去 authorize 会在登录重定向中丢失参数）。
- SSH 与无头会话直接对 Clerk 的令牌端点使用 Clerk 的 OAuth 设备授权授予，该授予必须在 CLI OAuth 应用上保持启用。
