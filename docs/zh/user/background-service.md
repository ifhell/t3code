# 在后台运行 T3 Code

> 本文件为中文翻译，英文原文：[background-service.md](../../user/background-service.md)。

在 Linux、macOS 或 Windows 上将 T3 Code 作为后台用户服务运行，这样主机无需保持终端打开也能保持可访问。

## 管理服务

先在主机上安装 `t3` CLI（[命令行](./install.md#命令行)），然后运行以下命令：

| 任务                                    | 命令                                                   |
| --------------------------------------- | --------------------------------------------------------- |
| 设置来自其他设备的访问        | `t3 up`                                                   |
| 查看其他设备如何连接        | `t3 status`                                               |
| 安装并启动（或修复）           | `t3 service install`                                      |
| 查看状态和日志路径               | `t3 service status`                                       |
| 更新到较新版本               | `t3 update`                                               |
| 重启                                 | `t3 service restart`                                      |
| 停止并从开机启动项中移除            | `t3 service uninstall`                                    |
| 移除服务、启动器和下载内容 | `t3 uninstall`（保留 `~/.t3/userdata` 和 `service.env`） |

- 配对码绝不会写入日志；在主机上运行 `t3 pair` 或 `t3 up` 以连接设备。
- `t3 update` 会在重启前询问（在脚本中传入 `--yes`）。用 `t3 update 0.0.42` 固定版本，用 `--channel nightly` 切换通道，或用 `--allow-downgrade` 降级。

## 本地网络访问

新服务只绑定 localhost。运行 `t3 up --lan`（在 `service.env` 中设置 `T3CODE_LAN=true`）可监听局域网和 Tailscale 地址，供桌面端/移动端直接连接；运行 `t3 up --no-lan` 可禁用它。该网络上的任何人都能访问该端口（受配对保护）。`T3CODE_HOST` 会覆盖 `T3CODE_LAN`。托管版 `app.t3.codes` 始终使用 T3 Connect。

## 配置服务环境

在 T3 主目录下的 `service.env`（默认为 `~/.t3/service.env`）中添加 `KEY=VALUE` 条目。取值按字面处理（含空格或 `#` 时需加引号；不做 shell 展开），并且在安装和更新后仍会保留。

```dotenv
T3CODE_PORT=3773
T3CODE_HOST=127.0.0.1
```

- `PATH`、`T3CODE_HOME`、`T3_BOOT_SERVICE_UNIT` 和 `T3_SERVICE_LAUNCHER_CONTEXT` 无法在此覆盖。
- 编辑后运行 `t3 service restart`（若其中保存了密钥，请执行 `chmod 600 ~/.t3/service.env`）。

## 平台支持

- **Linux**：需要启用 lingering 的 systemd 用户服务，这样 T3 Code 会在开机时启动并在注销后继续运行。
- **macOS**：登录时启动，注销时停止。无人值守访问时请保持 Mac 处于登录且唤醒状态。如果代理无法读取 Desktop/Documents/Downloads，请在 `~/Library/LaunchAgents/com.t3tools.t3code.service.plist` 中为 `t3` 路径授予完全磁盘访问权限。
- **Windows**：在已登录状态下通过任务计划程序（`t3code-<domain>-<user>`）无窗口运行，并在退出时自动重启。无人值守访问时请锁定屏幕而不是注销。

> 注意：退出登录 T3 Connect 不会停止或卸载后台服务。

## 在内存压力下保持服务器响应（Linux）

在 Linux 上，代理的运行优先级低于服务器，但大量的内存占用仍可能触发 OOM killer。以你的普通用户身份运行：

```sh
t3 service protect
```

它会预览系统改动，请求确认并获取 `sudo` 权限，还可选择一并保护 Tailscale 和 SSH。运行 `t3 service restart` 使 OOM killer 保护生效，或运行 `t3 service protect --undo` 将其移除。

当主机出现问题时，侧边栏（移动端为线程列表顶部）会给出提示：**Memory is slowing agents down**（这可能发生在内存耗尽之前）、**Almost out of disk space**（T3 Code 存放数据和工作树的位置）或 **Machine overloaded**（任务在等待 CPU 或磁盘）。仅仅比较繁忙的机器不会显示任何内容。若有多台机器出现问题，一条通知会覆盖全部。在 Linux 上，该警告会列出占用内存或 CPU 最多的代理，你可以在那里强制停止其中一个，把机器让给其余代理。它们的线程也会在线程列表中显示警告图标。

## 故障排除

在主机上运行 `t3 service status` 可查看日志路径和健康检查：

| 状态                                 | 修复                                                                                                                                             |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `linger-disabled`                      | 运行 `sudo loginctl enable-linger "$(id -un)"`（或 `ssh -t your-server '...'`），然后以普通用户身份重试安装。切勿以 root 身份运行 T3 Code。 |
| `linger-unavailable`                   | 检查 `loginctl show-user "$(id -un)" --property=Linger` 并验证 `systemd-logind`。                                                           |
| `user-manager-unavailable`             | 在登录会话中运行 `systemctl --user status` 以验证 systemd 用户支持。                                                                |
| `service-disabled` / `service-stopped` | 查看日志和 `systemctl --user status t3code.service`，然后运行 `t3 service install`。                                                      |
| `restart-pending`                      | 运行 `t3 service restart` 切换到新安装的版本。                                                                              |

关于 T3 Connect 的问题，请参阅 [T3 Connect 故障排除](./t3-connect-troubleshooting.md)。

## 回收数据库空间

T3 Code 会自动清理旧的内部历史记录，同时保留对话。仍持有已释放空间的旧数据库会在 **Settings → Maintenance** 中显示 **Reclaim** 按钮，前提是至少有 1 GiB 可回收（修复期间会暂停服务器/代理）。

对于手动启动的服务器（或 CLI 使用），停止任何手动启动的服务器或桌面应用，然后运行：

```sh
t3 doctor          # Interactive repair (auto-stops/restarts a background service)
t3 doctor --dry-run
t3 doctor --fix    # Non-interactive recommended repairs
```

- 需要约 2 倍活动数据大小的可用磁盘空间（位于 `TMPDIR`/`/var/tmp` 以及数据库旁边）。大型数据库可能需要一个多小时。
- `t3 doctor` 可选择移除 0.1.0 之前的旧版 `state.sqlite` 备份，但仅当所有活动项目和线程都存在于当前数据库中时才会提供该选项（`--fix` 绝不会自动删除它）。
