# 托管策略

> 本文件为中文翻译，英文原文：[managed-policy.md](../../user/managed-policy.md)。

托管策略让管理员为一台机器上的每个用户设置默认值、锁定设置并限制能力（例如最高权限模式、允许的提供方或远程访问）。T3 Code 服务器会对所有已连接的客户端（桌面、Web 和移动端）强制执行该策略。

## 推行策略

1. 编写 JSON 策略（参见[编写策略](#write-a-policy)）。**不要**包含机密——所有本地用户都能读取该策略。
2. 校验：`t3 policy check policy.json`。
3. 通过 MDM/GPO 或文件部署到[受支持位置之一](#where-the-policy-goes)。
4. 在该机器上重启 T3 Code（策略仅在启动时加载）。
5. 使用 `t3 policy show` 验证。

## 编写策略

```json
{
  "schemaVersion": 1,
  "organization": "Example Corp",
  "supportUrl": "https://it.example.com/t3",
  "settings": {
    "defaultRuntimeMode": { "value": "approval-required", "locked": false },
    "enableAgentBrowserAccess": { "value": false, "locked": true }
  },
  "limits": {
    "maxRuntimeMode": "auto-accept-edits",
    "clients": ["desktop", "local-browser"],
    "telemetry": false
  }
}
```

`schemaVersion` 与 `organization` 为必填项。被锁定的控件会在设置中显示你的组织名称以及可选的 `supportUrl`。

## 策略放置位置

每台机器只用**一个**来源（同时存在原生策略和策略文件会导致 T3 Code 无法启动）：

| 操作系统    | 原生策略                                                                          | 策略文件（仅管理员可写）                          |
| ----------- | --------------------------------------------------------------------------------- | ------------------------------------------------- |
| **macOS**   | 面向 `com.t3tools.t3code` 的设备配置描述文件                                      | `/Library/Application Support/T3Code/policy.json` |
| **Windows** | GPO 模板，或 `HKLM\SOFTWARE\Policies\T3Tools\T3Code` 下的 `Policy`（`REG_SZ`）    | `C:\Program Files\T3Code\policy.json`             |
| **Linux**   | —                                                                                 | `/etc/t3code/policy.json`                         |

- **macOS 描述文件**：使用 `t3 policy templates <dir> --policy policy.json` 生成 `macos/t3code.mobileconfig`（或 `plutil -convert xml1 -o com.t3tools.t3code.plist policy.json`）。以单一设备描述文件部署（描述文件无法表示 `null`；如有需要请使用策略文件）。
- **Windows GPO**：使用 `t3 policy templates <dir>` 生成 `windows/t3code.admx` 与 `windows/en-US/t3code.adml`，导入到 **计算机配置 → 管理模板 → T3 Code (Computer Configuration → Administrative Templates → T3 Code)** 下的 `PolicyDefinitions`/Intune，设置 **组织 (Organization)**，运行 `gpupdate /target:computer /force`，然后重启 T3 Code。
- **Windows 注册表**：将 `Policy`（`REG_SZ`）设为单行 JSON（不要与 GPO 模板值混用）。

## 检查服务器已加载的内容

以运行 T3 Code 的用户身份运行 `t3 policy show`，检查已安装的策略、指纹，以及正在运行的服务器是否已加载它。任何策略变更或移除之后，重启桌面应用或运行 `t3 service restart`。移除策略会恢复用户自己保存的设置。

> 注意：如果策略无法读取、无效、使用了较新版本中的未知键，或与另一策略来源冲突，T3 Code **将拒绝启动**。部署更新的键之前，务必用 `t3 policy check` 校验并升级 T3 Code。

## 设置

运行 `t3 policy settings` 可列出 `settings.json` 中所有可管理的路径及其默认值。

- `"locked": false` 设置默认值（用户可覆盖）。
- `"locked": true` 在设置界面与项目覆盖中强制该值。

关键约束：

- 将 `worktreeCleanup` 与 `storageCleanup` 的工作树规则一起锁定。
- `observability`（OTLP 端点）无法由策略管理。
- 管理 `idleCompaction`（而非旧版 `compactIdleThreads`）。
- 整体锁定 `providerInstances.<id>`，或在 [`limits.providers.instances`](#providers) 下按驱动固定字段。

## 限制

```json
{
  "schemaVersion": 1,
  "organization": "Example Corp",
  "limits": {
    "maxRuntimeMode": "auto-accept-edits",
    "clients": ["desktop"],
    "connect": false,
    "webhookTasks": false,
    "browserCookieImport": false,
    "previewTunnel": false,
    "worktreeLayoutCommands": false,
    "telemetry": false,
    "providers": {
      "allowedDrivers": ["claudeAgent", "codex"],
      "instances": {
        "claudeAgent": {
          "locked": true,
          "environment": [{ "name": "CLAUDE_CODE_USE_BEDROCK", "value": "1" }]
        }
      }
    },
    "updates": { "mode": "auto", "feedUrl": "https://updates.example.com/t3code/" }
  }
}
```

### 权限模式

`maxRuntimeMode` 为所有线程设置上限（`approval-required`、`auto-accept-edits`、`auto` 或 `full-access`）。超过上限的线程在降低之前无法运行。

设置 `maxRuntimeMode` 后，用户无法修改提供方启动设置（`binaryPath`、`launchArgs`、配置主目录或环境变量）——请在 `providers.instances` 中固定所需的值（包括绝对的 `binaryPath`，以免用户的 `PATH` 条目将其遮蔽）。如果你不希望用户添加任意的 ACP Registry 代理，请将 `acpRegistry` 排除在 `allowedDrivers` 之外。

### 客户端与 T3 Connect

`clients` 允许 `desktop`、`local-browser` 和 `remote` 的任意子集（桌面机器上请保留 `desktop`）。

- 省略 `remote` 会将服务器限制为回环地址、撤销已配对的设备、禁用 LAN/Tailscale Serve/T3 Connect，并在仍有 Tailscale Serve 路由转发到 T3 Code（或旧版服务启用了 LAN——运行 `t3 up --no-lan`）时拒绝启动。
- 设置 `"connect": false` 可禁用 T3 Connect，同时仍允许 LAN/Tailscale 远程访问。

### 其他能力

- `webhookTasks: false`：禁用定时任务与工作流 Webhook。
- `browserCookieImport: false`：禁用从其他浏览器导入 Cookie。
- `previewTunnel: false`：禁用远程 `localhost` 隧道与端口转发（改为流式传输标签页）。
- `worktreeLayoutCommands: false`：禁用 `t3.json` 的 `worktreeLayout` `create`/`remove` 命令。
- `telemetry: false`：为服务器、桌面应用以及服务器打开的浏览器禁用产品使用数据与中继跟踪（不控制 `app.t3.codes` 或移动端）。

### 提供方

- `providers.allowedDrivers`：驱动 ID 白名单（`codex`、`claudeAgent`、`cursor`、`grok`、`opencode`、`antigravity`、`fx`、`kiro`、`pi`、`muse`、`acpRegistry`）。
- `providers.instances`：为某个驱动的所有实例设置或锁定（`"locked": true`）字段（例如 Bedrock/网关环境变量、`binaryPath`、`launchArgs`）。锁定 `codex`（或使用 `maxRuntimeMode`）会禁用 ChatGPT 托管的 Codex；锁定 `opencode` 会禁用外部 `serverUrl`。

### 更新

- `mode`：`"auto"` 或 `"off"`（当更新由外部管理时）。
- `feedUrl`：与 GitHub Release 布局匹配的自定义更新镜像（`latest*.yml` 与安装程序位于根目录；`t3-*` 归档与 `SHA256SUMS` 位于 `v<version>/` 下）。
- `allowNightly: false`：禁用 nightly 通道。

## 策略未覆盖的内容

- **提供方 CLI**：使用它们自己的托管设置来限制底层 CLI（例如 Claude Code 的托管设置）。
- **WSL**：受管理的 Windows 桌面会禁用其 WSL 环境；在 WSL 内部手动启动的服务器会读取该发行版中的 `/etc/t3code/policy.json`。
- **本地管理员 / 端口转发**：管理员可以修改策略或 T3 Code 二进制文件，用户也仍可用外部工具对回环套接字进行端口转发。请使用操作系统/MDM 控制来实现二进制完整性与网络隔离。
