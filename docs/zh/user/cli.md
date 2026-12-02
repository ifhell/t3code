# CLI 参考（`t3`）

> 本文件为中文翻译，英文原文：[cli.md](../../user/cli.md)。

`t3` 命令用于运行和管理 T3 Code 服务器、后台服务、远程访问、线程、工作流与诊断。运行 `t3 --help` 或 `t3 <command> --help` 查看完整标志。

安装说明见[安装 T3 Code](./install.md#命令行)（`curl -fsSL https://t3.codes/install.sh | sh`、`irm https://t3.codes/install.ps1 | iex` 或 `npx t3@latest`）。

## 运行与连接

| 命令                     | 说明                                                                                                                            |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `t3 [path]` / `t3 start` | 启动前台服务器并打开 Web 应用（可选择在某个项目目录中启动）。                                                                   |
| `t3 serve`               | 启动服务器但不打开浏览器（`--lan`、`--tailscale-serve`、`--host`、`--port`、`--base-dir`）。                                    |
| `t3 app [path]`          | 在正在运行的桌面应用中将某个目录作为项目/线程打开。                                                                             |
| `t3 up`                  | 远程访问（T3 Connect 和/或 LAN）加后台服务的交互式设置（`--connect`、`--lan`、`--no-lan`、`--yes`）。                            |
| `t3 connect`             | 管理 T3 Connect（`t3 connect`、`status`、`login`、`logout`、`link`、`unlink`）。                                                |
| `t3 status`              | 显示其他设备如何访问此主机（`--json`）。                                                                                        |
| `t3 pair`                | 生成一次性配对 URL / 二维码（`--tailscale`、`--scope <scope>`）。                                                               |

## 后台服务与更新

| 命令                          | 说明                                                                                                                                                |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `t3 service`                  | 管理后台服务（`install`、`status`、`restart`、`uninstall`、`protect [--undo]`）。参见[后台服务](./background-service.md)。                          |
| `t3 update [version]`         | 更新 `t3` 与服务（`--channel nightly`、`--allow-downgrade`、`--yes`）。                                                                            |
| `t3 install` / `t3 uninstall` | 安装或移除 `t3` 启动器与后台服务（保留 `~/.t3/userdata`）。                                                                                         |

## 线程、项目与工作流

| 命令          | 说明                                                                                                                                                                                                                          |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `t3 thread`   | 在主机上以脚本方式操作线程（`start`、`send`、`show`、`list`；支持 `--wait`、`--json`、`--worktree`、`--provider`、`--model`、`--option`）。参见[主机脚本](./outside-agents.md#主机脚本t3-thread)。                        |
| `t3 project`  | 管理主机上的项目（例如 `t3 project add <path> --track <folder>`）。                                                                                                                                                           |
| `t3 workflow` | 启动并引导持久工作流（`start`、`list`、`show`、`resume`、`cancel`、`questions`、`signal`、`withdraw`、`hooks`、`store`）。参见[工作流](./workflows.md)。                                                                      |

## 环境、认证、主题与策略

| 命令             | 说明                                                                                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `t3 environment` | 链接或管理对等环境（`t3 environment link <addr> --pairing-code <code> --access <mode>`、`--from <file>`）。                                                  |
| `t3 auth`        | 管理配对码、会话与 T3 Connect 设备批准（`pairing create`、`session list/revoke/issue`、`connect-device list/approve/revoke`）。                              |
| `t3 theme`       | 管理服务器发布的主题（`set <id>`、`clear`、`show`）。参见[外观](./appearance.md#环境主题)。                                                       |
| `t3 policy`      | 校验、检查并生成[托管策略](./managed-policy.md)的 MDM/GPO 模板（`check`、`show`、`settings`、`templates`）。                                                |

## 诊断与维护

| 命令               | 说明                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| `t3 doctor`        | 检查数据库大小并回收磁盘空间（`--dry-run`、`--fix`）。                                                     |
| `t3 browser setup` | 为无头预览浏览器进行一次性 Linux 主机设置（AppArmor 沙箱配置、库、字体）。                                 |
| `t3 trace summary` | 汇总本地服务器跟踪的延迟与错误（`--since 30m`、`--limit 50`）。                                            |
| `t3 triage`        | 在终端中启动 Claude Code、Codex 或 Antigravity 并加载 T3 分诊手册。                                       |
| `t3 feedback`      | 发送或检查代理反馈报告（`list [--json]`、`--kind`、`--subject`、`--expected`、`--actual`）。                |
