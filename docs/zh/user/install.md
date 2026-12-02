# 安装 T3 Code

> 本文件为中文翻译，英文原文：[install.md](../../user/install.md)。

T3 Code 在你的电脑（或服务器）上运行编码代理，并让你从桌面应用、Web 应用或移动应用控制它们。请先在代理将要运行的机器上安装 T3 Code。

## 要求

开始线程前，你至少需要一个已安装并通过认证的编码代理（提供方）。你可以先启动 T3 Code，再从[欢迎页面](./welcome-page.md)或 **设置 → 提供方 (Settings → Providers)** 配置提供方。

## 命令行

将 `t3` 命令安装到 `~/.local/bin`：

```bash
# macOS / Linux
curl -fsSL https://t3.codes/install.sh | sh
```

```powershell
# Windows (PowerShell)
irm https://t3.codes/install.ps1 | iex
```

设置 `T3CODE_CHANNEL=nightly` 可使用 nightly 构建，或设置 `T3CODE_VERSION=<ver>` 固定版本。想先试用而不安装，请运行 `npx t3@latest`（需要 Node.js；始终运行最新的稳定版）。

| 任务                     | 命令                                                                    |
| ------------------------ | ----------------------------------------------------------------------- |
| 启动服务器并打开 Web 应用 | `t3`（或 `t3 ./my-project`）                                            |
| 启动服务器但不打开浏览器  | `t3 serve`                                                              |
| 设置远程访问             | `t3 up`（[远程访问](./remote-access.md)）                               |
| 在后台运行               | `t3 service install`（[后台服务](./background-service.md)）             |
| 更新                     | `t3 update`                                                             |
| 回收数据库空间           | `t3 doctor`（[详情](./background-service.md#回收数据库空间)）   |
| 卸载                     | `t3 uninstall`                                                          |

如果 `t3` 提示服务器已在运行，请用 `t3 pair` 连接，或传入单独的 `--base-dir`。运行 `t3 --help` 查看所有命令。

### Intel Mac

Intel Mac 没有独立的 `t3` 二进制文件——请使用桌面应用，或用 `vp` 从源代码构建服务器（[开发运行手册](../operations/00_development.md#首次检出)）：

```bash
git clone https://github.com/pingdotgg/t3code
cd t3code && vp i && vp run build:desktop
node apps/server/dist/bin.mjs
```

## 桌面应用

从 [GitHub Releases](https://github.com/pingdotgg/t3code/releases) 下载，或通过包管理器安装：

| 平台                    | 命令                                                             |
| ----------------------- | ---------------------------------------------------------------- |
| macOS                   | `brew install --cask t3-code`                                    |
| Windows                 | `winget install T3Tools.T3Code` 或 `scoop install extras/t3code` |
| Debian / Ubuntu         | `sudo apt install ./T3-Code-*.deb`                               |
| Arch Linux              | `yay -S t3code-bin`（或 `yay -S t3code-nightly-bin`）            |
| Nix（flakes，Nix 2.30+） | `nix profile add github:NixOS/nixpkgs/nixos-unstable#t3code`     |

- **Linux AppImage**：`chmod +x ./T3-Code-*.AppImage && ./T3-Code-*.AppImage`（x86_64 与 ARM64）。`.deb` 在密码提示下自行更新；通过你的 AUR 助手更新 AUR 包（`yay -Syu`）。
- **NixOS / Home Manager**：将 `pkgs.t3code` 加入 `environment.systemPackages` 或 `home.packages`（`t3code-desktop` 启动应用；`t3` 已包含在内）。请通过 Nix 更新，而不是应用内更新程序。

### `t3` 命令

桌面应用自带 `t3`，并在首次启动时完成设置（之后随时可在 **设置 → 关于 → t3 command (Settings → About → t3 command)** 中管理）。如有需要请点击 **添加到 PATH (Add to PATH)**，然后打开新的终端。

- **在运行中的桌面应用里打开文件夹**：在终端运行 `t3 app`（或 `t3 app ../my-project`），或从文件管理器把文件夹拖到桌面侧边栏上。

### Windows Subsystem for Linux

在 **设置 → 共享与访问 (Settings → Sharing & access)** 中选择一个 WSL 发行版，即可在 WSL 内运行代理和项目（请在该发行版内安装提供方 CLI）。T3 Code 会自动在 WSL 内管理自己的服务器运行时。

## 移动应用

从 [App Store](https://apps.apple.com/us/app/t3-code-remote-claude-more/id6787819824) 或 [Google Play](https://play.google.com/store/apps/details?id=com.t3tools.t3code) 安装（二维码也可在 **设置 → 关于 → 移动应用 (Settings → About → Mobile app)** 中找到）。移动应用通过[远程访问](./remote-access.md)连接到另一台机器上的服务器。

- 应用商店版本可同时配合 Stable 和 Nightly 服务器使用。可选的 Android beta APK 位于 [Android beta 发布](https://github.com/pingdotgg/t3code/releases?q=android-beta-)。
- 如果移动应用启动时崩溃，请在下次启动时打开 **设置 → 诊断 (Settings → Diagnostics)** 复制最近的启动崩溃报告。

## 提供方

打开 **设置 → 提供方 (Settings → Providers)**（Web 或桌面端），选择环境，并启用你使用的提供方。安装和登录始终在**环境所在的机器**上进行。

| 提供方           | 安装与认证                                                                                                               | 指南                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| **Codex**        | 在设置中用 ChatGPT 连接，或安装 [Codex CLI](https://developers.openai.com/codex/cli) 并运行 `codex login`。              | [Codex](./providers-codex.md)             |
| **Claude**       | 安装 [Claude Code](https://claude.com/product/claude-code) 并运行 `claude auth login`。                                  | [Claude](./providers-claude.md)           |
| **Cursor**       | 在设置中登录，或安装 [Cursor CLI](https://cursor.com/cli) 并运行 `agent login`。                                        | [Cursor](./cursor.md)                     |
| **Grok Build**   | 安装 [Grok Build CLI](https://x.ai/cli) 并运行 `grok login`。                                                             | [Grok](./providers-grok.md)               |
| **Antigravity**  | 安装托管运行时，并在设置中用 Google 登录。                                                                               | [Antigravity](./providers-antigravity.md) |
| **OpenCode**     | 安装 [OpenCode](https://opencode.ai) 并运行 `opencode auth login`。                                                      | [OpenCode](./providers-opencode.md)       |
| **Kiro**         | 安装 [Kiro CLI](https://kiro.dev/docs/cli/) 并运行 `kiro-cli login`。                                                    | [Kiro](./providers-kiro.md)               |
| **Pi**           | 安装 [Pi](./providers-pi.md)（Node.js 22.19+）并运行 `pi` → `/login`。                                                   | [Pi](./providers-pi.md)                   |
| **Muse Code**    | 安装 [Muse Code](https://dev.meta.ai/docs/muse-code) 并运行 `muse login`。                                               | [Muse Code](./providers-muse.md)          |
| **fx**           | 安装 [fx](https://fx.sh) 并运行 `fx login`。                                                                             | [fx](./providers-fx.md)                   |
| **ACP Registry** | 在 **设置 → 提供方 → 添加提供方 → 显示更多 (Settings → Providers → Add provider → Show more)** 中添加 GitHub Copilot 及其他代理。 | [ACP](./providers-acp.md)                 |

- **二进制路径**：如果某个 CLI 不在服务器的 `PATH` 上（在版本管理器下很常见），请在提供方设置中设置 **二进制路径 (Binary path)**。
- **更新**：在过期的提供方卡片上点击 **立即更新 (Update now)**（支持 Homebrew、mise `latest`、npm/pnpm/Yarn/Bun/Volta/Vite+，或 CLI 自带的更新程序；Nix、Chocolatey 或固定版本的 mise 安装请手动更新）。
- **多实例**：为不同账户、API 密钥或自定义端点添加额外的提供方实例（将机密环境变量标记为敏感）。

### 提供方检查超时

如果工作正常的 CLI 在 T3 Code 的就绪检查中超时，请在服务器的环境中增大其探测截止时间（毫秒）（或 systemd 覆盖配置 / `service.env`）并重启：

```bash
T3CODE_CODEX_PROBE_TIMEOUT_MS=60000 T3CODE_CLAUDE_PROBE_TIMEOUT_MS=60000 t3 serve
```

| 提供方       | 环境变量                               |
| ------------ | -------------------------------------- |
| Codex        | `T3CODE_CODEX_PROBE_TIMEOUT_MS`        |
| Claude       | `T3CODE_CLAUDE_PROBE_TIMEOUT_MS`       |
| Cursor       | `T3CODE_CURSOR_PROBE_TIMEOUT_MS`       |
| Antigravity  | `T3CODE_ANTIGRAVITY_PROBE_TIMEOUT_MS`  |
| Grok         | `T3CODE_GROK_PROBE_TIMEOUT_MS`         |
| Kiro         | `T3CODE_KIRO_PROBE_TIMEOUT_MS`         |
| fx           | `T3CODE_FX_PROBE_TIMEOUT_MS`           |
| Pi           | `T3CODE_PI_PROBE_TIMEOUT_MS`           |
| Muse Code    | `T3CODE_MUSE_PROBE_TIMEOUT_MS`         |
| OpenCode     | `T3CODE_OPENCODE_PROBE_TIMEOUT_MS`     |
| ACP Registry | `T3CODE_ACP_REGISTRY_PROBE_TIMEOUT_MS` |

## 后续步骤

- [用户指南索引](./README.md)：T3 Code 工作方式概览。
- [使用线程](./thread-sidebar.md)：启动任务并组织并行工作。
- [权限模式](./permission-modes.md)：控制代理在行动前何时询问。
- [远程访问](./remote-access.md)：从另一台设备连接。
- [更新 T3 Code](./updating.md)：让应用、服务器和提供方保持最新。
