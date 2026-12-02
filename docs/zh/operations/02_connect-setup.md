# T3 Connect 设置

> 本文件为中文翻译，英文原文：[02_connect-setup.md](../../operations/02_connect-setup.md)。

T3 Connect 的部署与客户端配置。信任边界参见 [T3 Connect](../internals/06_t3-connect.md)，中继的资源配置参见 [infra/relay/README.md](../../../infra/relay/README.md#deployment)。

## 公共应用配置

全新克隆中 T3 Connect 处于禁用状态。生产环境请把 `.env.example` 复制为 `.env`，或在 `.env` / `.env.local` 中设置这些公共标识符（优先级：进程环境变量 > `.env.local` > `.env`）：

```dotenv
T3CODE_CLERK_PUBLISHABLE_KEY=<publishable key>
T3CODE_CLERK_JWT_TEMPLATE=<JWT template name>
T3CODE_CLERK_CLI_OAUTH_CLIENT_ID=<public OAuth application client ID>
T3CODE_RELAY_URL=https://relay.example.com
```

`CLERK_SECRET_KEY` 只能放在中继的密钥中，绝不能出现在客户端配置里。客户端与内嵌服务器的构建会在构建时嵌入这些值；EAS 的 preview/production 环境需要可发布密钥、JWT 模板与中继 URL。

## Clerk 设置

### CLI OAuth 应用

在 Clerk 中创建一个公共 OAuth 应用（authorization code + PKCE）：

1. 重定向 URI：`http://127.0.0.1:34338/callback`
2. 作用域：`openid`、`profile`、`email`、`offline_access`
3. 启用 **Device authorization grant**（无头/SSH 登录所必需；Clerk 按账号申请开启）。
4. 把 `T3CODE_CLERK_CLI_OAUTH_CLIENT_ID` 设为其公共客户端 ID。

### JWT 模板

创建一个名为 `t3-relay` 的 Clerk JWT 模板，内容为 `{ "aud": "t3-code-relay" }`。在客户端设置 `T3CODE_CLERK_JWT_TEMPLATE=t3-relay`，在中继设置 `CLERK_JWT_AUDIENCE=t3-code-relay`。

### 桌面端 OAuth 重定向

启用 Clerk 的 Native API，把 `t3code-dev://app/` 与 `t3code://app/` 加入 SSO 重定向允许列表，并通过 `PATCH https://api.clerk.com/v1/instance` 把 `t3code-dev://app` 与 `t3code://app` 加入 `allowed_origins`（保留已有条目）。

### Android 原生登录重定向

在 Clerk 的 **Native applications > Allowlist for mobile SSO redirect** 中，允许各变体的回调：

| 变体 | 回调 |
| ----------- | --------------------------------------------- |
| Development | `clerk://com.t3tools.t3code.dev.callback`     |
| Preview     | `clerk://com.t3tools.t3code.preview.callback` |
| Production  | `clerk://com.t3tools.t3code.callback`         |

### 限制注册

对新注册使用 Clerk 的允许列表或 Restricted 模式（启用但为空的允许列表会阻止所有注册）。在 Clerk 中封禁账号即可撤销现有会话。

### 账号删除 Webhook

在 Clerk 的 **Webhooks** 中，添加端点 `https://<relay domain>/v1/webhooks/clerk` 并订阅 `user.deleted`，把它的签名密钥设为中继上的 `CLERK_WEBHOOK_SIGNING_SECRET`。此后在 Clerk 中删除用户会记录该删除，中继的每五分钟一次定时任务会拆除其托管隧道并删除其在中继的数据行，若某轮失败就在该用户的 relay token 过期后重试直到成功。每次删除在 `relay_account_deletions` 中是一行：`completed_at` 为 null 时处于待处理状态（`attempts` 不断增长说明持续失败），完成后作为“哪个账号在何时被删除”的记录保留。从备份恢复中继数据库之前，先导出 `relay_account_deletions`：备份可能早于某些删除请求。恢复之后，插入导出中缺失的行，然后把所有行的 `completed_at` 重新置为 null，使恢复出的数据被再次删除。未配置该密钥时此路由返回 404。

## Android FCM 推送设置

中继通过 FCM HTTP v1 直接发送 Android 推送通知（无需 Expo Push 账号）：

1. 在 Firebase 中注册每个 Android 包（`com.t3tools.t3code.{dev,preview}` / `com.t3tools.t3code`）并下载 `google-services.json`。
2. 本地预构建/构建时传入 `T3CODE_ANDROID_GOOGLE_SERVICES_FILE=/abs/path/google-services.json`，或作为 EAS 文件变量传入（同时可用于指纹生成）。
3. 启用 FCM API，并把 Firebase 服务账号 JSON 只存入中继的 `FCM_SERVICE_ACCOUNT` 密钥（绝不要放进 EAS 应用环境变量或仓库）。仅 Android 的中继阶段请设置 `APNS_ENABLED=false`。
4. 若要在不部署中继的情况下做本地冒烟/监视验证，请在 `infra/relay` 下使用 `vp run push:android:smoke` 与 `vp run push:android:watch`。

## 桌面端通行密钥

对于已签名的 macOS 构建（`com.t3tools.t3code`）：

1. 创建一个显式的 macOS App ID，启用 **Associated Domains**，并准备匹配的分发描述文件。
2. 在 Clerk Native API 设置中添加一个 iOS 应用，使用相同的 Apple Team ID 与 bundle ID，并确认 `https://<frontend-api>/.well-known/apple-app-site-association` 包含 `<TEAM_ID>.com.t3tools.t3code`。
3. 按[Apple 签名与公证](./03_release.md#apple-签名与公证macos)配置签名。本地签名构建使用 `T3CODE_APPLE_TEAM_ID`、`T3CODE_MACOS_PROVISIONING_PROFILE`，可选 `T3CODE_CLERK_PASSKEY_RP_DOMAINS`。修改 Associated Domains 之后请提升构建版本号，以便 macOS 刷新缓存的 Shared Web Credentials。

未签名的 `dev:desktop` 无法验证通行密钥。若要同时使用渲染进程 HMR 与通行密钥，请用已安装的签名构建连接 `vp run dev:web` 启动：

```sh
VITE_DEV_SERVER_URL=http://127.0.0.1:5733 T3CODE_PORT=13773 \
  "/Applications/T3 Code (Alpha).app/Contents/MacOS/T3 Code (Alpha)"
```
