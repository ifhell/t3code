# 远程访问

> 本文件为中文翻译，英文原文：[remote-access.md](../../user/remote-access.md)。

在你的代理运行于主机或服务器上时，用手机、浏览器（`app.t3.codes`）或另一台桌面应用来驱动 T3 Code。在你工作期间，主机必须保持唤醒并持续运行。

## T3 Connect（推荐）

T3 Connect 把你的主机连接到你的其他设备，无需在路由器上做端口转发。

- **桌面主机**：打开 **设置 → 共享与访问 (Settings → Sharing & access)**，登录，然后开启 **T3 Connect**（注意：关闭桌面应用的最后一个窗口会停止其本地服务器——若需无人值守访问，请使用[后台服务 (background service)](./background-service.md)）。
- **CLI / 无头主机**：运行 `t3 up`（或在非交互脚本中使用 `t3 connect` / `t3 up --connect --lan --yes`），并在任意设备上完成打印出的登录链接。用 `t3 status [--json]` 检查状态。
- **其他设备**：登录同一个 T3 Connect 账户，然后选择环境。

### 批准新设备

默认情况下，任何登录到你 T3 Connect 账户的设备都可以连接。请在主机上的 **设置 → 共享与访问** 中开启**新设备需要批准 (Require approval for new devices)**，这样新设备必须出示一个短代码（有效期 10 分钟），由你从已有设备批准，或通过 `t3 auth connect-device approve <code>` 批准。可随时在 **设置 → 共享与访问** 或 `t3 auth connect-device revoke <code>` 中撤销设备。

### 通过 T3 Chat 增加机器数

免费的 T3 Connect 账户最多可关联 **3 台主机**（手机和浏览器不计入）。从账户菜单 → **T3 Chat → 关联 T3 Chat (Link T3 Chat)** 关联付费 T3 Chat 账户，可将上限提升至 **10** 台（Pro）或 **100** 台（Premier）。

## 通过局域网或专用网络配对

- **桌面主机**：启用 **设置 → 共享与访问 → 网络访问 (Network access)**（会重启桌面端），然后创建一个一次性配对链接。
- **CLI 主机**：运行 `t3 up --lan`（后台服务）或 `t3 serve --lan`（前台），然后运行 `t3 pair` 生成二维码 / 配对 URL（`t3code://pair` 会直接在桌面应用中打开）。
- **托管的 Web 应用（`app.t3.codes`）**：需要 HTTPS 端点（T3 Connect 或 Tailscale HTTPS）。在局域网内使用纯 HTTP 时，请在本地浏览器中打开直接配对 URL，或从桌面/移动应用配对。在 Android 上使用自定义 CA 时，请在 Android 安全设置中安装 CA 证书。
- **会话有效期**：已配对设备在活跃期间保持登录；30 天未使用的会话必须重新配对。

### 通过多种方式访问同一台机器

一台主机可以有多条路由（局域网、Tailscale、VPN、公网 URL、SSH、T3 Connect）。启用网络访问后，T3 Code 会自动学习局域网与 Tailscale 路由，通过最快且可用的路由连接，并在你回到家中时切回更高优先级的���由。可在 **设置 → 环境 (Settings → Environments)** 中重新排序或添加路由（**添加路由 (Add route)**）。

### Tailscale HTTPS

将两台设备加入同一个 tailnet，并启用 [MagicDNS 与 HTTPS 证书](https://tailscale.com/docs/how-to/set-up-https-certificates)（在 Linux 上，授予[操作员权限 (operator permission)](https://tailscale.com/docs/reference/troubleshooting/linux/linux-operator-permission)）。

- **桌面端**：启用 **设置 → 共享与访问 → Tailscale HTTPS**。
- **CLI**：运行 `t3 serve --tailscale-serve` 或 `t3 pair --tailscale`（若 443 已被占用，使用 `--tailscale-serve-port`；用 `tailscale serve --https=443 --set-path=/ off` 移除）。

### 在机器之间均衡新线程

在连接了 2 台以上机器的 Web 与桌面端，启用 **设置 → 环境 → 负载均衡 (Load balancing)**（按客户端）可为共享项目中的新线程自动选择主机。将每台机器设为**优先 (Prefer)**、**正常 (Normal)**、**较少使用 (Less often)** 或**仅手动 (Manual only)**。

## 桌面端管理的 SSH

在桌面应用中，打开 **设置 → 环境 → 添加环境 → SSH (Settings → Environments → Add environment → SSH)**，输入主机名或 SSH 别名（例如 `user@example.com`）。T3 Code 会把其运行时下载到 Linux 或 Apple Silicon macOS 主机上的 `~/.t3/runtime`，启动或复用服务器，并自动管理端口转发。

- 提供方 CLI 必须位于非交互式登录 shell 的 `PATH` 中（可用 `ssh user@example.com 'sh -lc "command -v claude codex"'` 检查）。
- 对于 macOS/Linux 上启用了 2FA/Duo 的主机，请在 `~/.ssh/config` 中启用 SSH `ControlMaster`，并先打开一个终端 SSH 会话。
- 在 **设置 → 共享与访问** 或 `t3 auth session revoke <id>` 中撤销未使用的 SSH 会话。

## 远程环境上的浏览器

浏览器标签页属于主机环境，因此你和你的代理可在任意设备上共享它们。

- **流式传输与本地加载**：Web 与移动端从主机流式传输标签页。在桌面应用中，为远程环境打开的标签页会在本地加载，同时把 `localhost` 请求通过**预览隧道 (preview tunnel)** 路由到主机（因此元素选择器与标注在本地可用）。
- **端口转发（桌面端）**：通过线程的**服务器 (Servers)** 列表或命令面板中的**已转发端口 (Forwarded ports)**，把任意远程主机端口转发到你的本地 `localhost`（`Cmd/Ctrl` 点击会转发并在浏览器中打开）。
- **在此设备上打开（移动端）**：在流式 `localhost` 标签页上点击**在此设备上打开 (Open on this device)**，或长按聊天中的 `localhost` 链接，以获得原生触摸滚动。
- **禁用预览隧道**：在主机上关闭 **设置 → 共享与访问 → 预览隧道 (Preview tunnel)**（或通过[管理策略](./managed-policy.md#其他能力)），以禁用端口转发与**在此设备上打开**（流式标签页仍可继续工作）。
- **接管控制**：在代理的标签页中输入之前先点击**接管控制 (Take control)**，完成后释放控制。
- **本地服务器**：T3 Code 会把终端与代理监听的端口列为 `http://localhost:<port>`（为 HTTPS 或子路径设置脚本的**预览 URL (Preview URL)**）。使用 `T3CODE_PORT_DISCOVERY=0` 可禁用发现。

### 浏览器主机设置

第一个服务器浏览器标签页会下载约 120 MB 的无头 Chromium（与 [HTML 渲染 (HTML renders)](./html-renders.md) 共享）。在 Ubuntu 23.10+ 或精简 Linux 容器上，请在主机上运行一次性设置命令：

```sh
sudo t3 browser setup
```

这会为 Chrome 的沙箱安装 AppArmor 配置文件，并安装缺失的库与字体。切勿以 root 身份运行 T3 服务器（Chrome 的沙箱会拒绝 root）；若你的主机无法启用沙箱，请在服务器环境中设置 `T3CODE_SERVER_BROWSER_SANDBOX=0` 并重启。

## 关联另一个环境

关联两台 T3 Code 机器（beta），使一台机器上的代理可以启动、发消息给、委派给并管理另一台机器上的线程。

1. 在**两台**机器上都启用 **设置 → 实验室 → 关联环境 (Settings → Labs → Linked environments)**（或在 `userdata/settings.json` 中设置 `"linkedEnvironmentsEnabled": true`）。
2. 在源机器上，打开 **设置 → 环境 → 关联环境 → 关联 (Settings → Environments → Linked environments → Link)**（或在一台机器的 `+` 上拖动到环境地图上的另一台机器，或运行 `t3 environment link <address> --pairing-code <code> --access <mode>`）。批量关联使用**关联多个… (Link several…)** 或 `--from <file>`。
3. 关联是单向的（勾选**也反向关联… (Also link … back)** 可双向），且不会串联。关联在 30 天无活动后过期，可在 **设置 → 共享与访问** 中撤销或选择**忘记 (Forget)**。

- **访问边界**：代理在目标机器上获得的权限绝不会超过关联的访问级别或其自身线程模式。在完全访问以下，已关联的代理只能修改自己启动的线程，并跳过项目设置脚本。
- **委派**：代理可以用 `delegate_task` 指定已关联的机器，或通过线程内审批卡片请你关联一台尚未关联的机器。

### 读取已关联机器的线程

在已关联的机器上打开被委派的任务或线程链接，即可在右侧面板中实时（只读）跟踪，而无需直接配对客户端。点击**连接以交互 (Connect to interact)** 进行配对并执行操作（若关联具有完全访问权限且你能管理访问权限，则一键完成）。在你直接连接之前，文件、图片与 HTML 渲染会保留在远程机器上。

## 管理或撤销访问

在 **设置 → 共享与访问** 或通过 `t3 auth --help` 管理配对链接与活动的客户端会话。

- **受限令牌**：向 `t3 pair`、`t3 auth pairing create` 或 `t3 auth session issue` 传入 `--scope <scope>`（可重复）以限制权限（例如 `orchestration:read`、`source-control:write`、`filesystem:read`、`filesystem:write`、`terminal:operate`、`relay:configure`）。要更改已有客户端的权限范围，请用新的链接重新配对。
- **从 T3 Connect 注销**：打开账户菜单 → **T3 Connect → 注销 (Deregister)**（或在 CLI 主机上使用 `t3 connect unlink` / `t3 connect logout`）。空闲隧道会在离线 5–10 分钟后自动清理，并在重新连接时重建（运行旧版本且离线 7 天以上的主机需要先更新）。
- 请把配对 URL 与代码视同密码——切勿粘贴到日志或截图中。

## 仅作为远程客户端的桌面应用

在桌面应用中关闭 **设置 → 环境 → 本地环境 (Settings → Environments → Local environment)**，即可在不运行本地服务器、WSL 后端或接受传入连接的情况下运行，同时继续驱动远程主机（若本地后台服务使用同一个 T3 home，**打开方式 (Open in)** 仍可在本地工作）。

## 故障排查

分步连接诊断见 [T3 Connect 故障排查](./t3-connect-troubleshooting.md)，MCP 连接见[外部代理 (Outside agents)](./outside-agents.md)。
