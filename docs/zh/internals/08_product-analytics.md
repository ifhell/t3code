# 产品分析

> 本文件为中文翻译，英文原文：[08_product-analytics.md](../../internals/08_product-analytics.md)。

服务器负责为所有已连接的客户端交付分析数据、处理退出与身份识别。客户端从不加载分析浏览器 SDK，未通过认证连接访问托管 Web 站点也不计为产品使用。

## 身份

- **`distinct_id` 就是安装 ID。** 两者都是持久化在状态目录中的随机 ID 的哈希。事件在两个名称下都携带它，因为旧版本曾从 Codex 或 Claude 的登录文件推导 `distinct_id`，所以摄取端按 `installId` 统计安装量。
- **身份绝不来自提供方。** 不要读取提供方的登录文件，也不要从用户的 OpenAI、Claude 或其他提供方账号推导 ID 或所有者，即使经过哈希也不行：用户并未为了被 T3 Code 识别而登录这些账号。
- **在查询时解析所有者。** `install.owner_observed` 将安装与所有者（Connect 账号、客户端设备）关联起来。两个 Connect 账号永远不会被合并为同一个人。
- **在所有位置都用[同一个辅助函数](../../../packages/shared/src/telemetryId.ts)做哈希。** 客户端与服务器使用相同的 SHA-256 辅助函数进行哈希，使 ID 可以相互关联；服务器只接受来自客户端的哈希。

## 归因边界

- 客户端维度（`surface` 等）属于该事件的 WebSocket 连接，绝不是服务器全局的"当前客户端"。保持客户端维度与服务器维度分离，缺失的客户端元数据应留作未知，而不是从服务器属性回填。
- 活跃使用报告统计 `client.turn.requested`（按命令 ID 去重），而不是连接数（T3 Connect 会话每小时续期）。

## 采集边界与交付

- 载荷严格限于产品元数据、封闭的协议枚举与归一化度量：绝不附加提示词、文件路径、凭据、原始提供方载荷、设备名、对话 ID 或用户命名的提供方实例 ID。内置清单或厂商自有模型列表中的模型会报告其目录 slug，别名与路由 ID 会映射到它。任何其他模型 ID 都可能指明某个用户、某次部署或某个本地文件，因此只报告 `custom:<driver>`。
- 唯一的例外是选择加入的 `agent.feedback`，[`FeedbackService`](../../../apps/server/src/feedback/FeedbackService.ts) 会清除其中的路径、私有值和形似机密的字符串，并且只在用户明确预览并发送时才附加有界的对话跟踪记录。每份报告都以自己的 ID 发送，不带 `installId` 或主机属性，且使用独立的请求，因此它不与任何安装或其他报告关联；未预览就发送的报告只携带其分类。
- 交付（[`AnalyticsService.ts`](../../../apps/server/src/telemetry/AnalyticsService.ts)）为每个事件附加一个 UUID，失败时退避重试，并在有界重试后丢弃批次，使卡住的批次不会无限循环。
- 开发运行器服务器和 CI 运行器上的服务器默认禁用遥测（以及中继跟踪），以免抬高安装计数。CI 检测是 [`otelEnvironment.ts`](../../../packages/shared/src/otelEnvironment.ts) 中的 `isCiEnvironment`。显式设置 `T3CODE_TELEMETRY_ENABLED=true` 会覆盖这两个默认值；拒绝遥测的托管策略会覆盖一切。
