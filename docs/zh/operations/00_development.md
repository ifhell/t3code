# 开发

> 本文件为中文翻译，英文原文：[00_development.md](../../operations/00_development.md)。

## 首次检出

安装 [Vite+](https://viteplus.dev/guide/)（`vp` 会从 `package.json` 提供固定版本的 Node）：

```sh
curl -fsSL https://vite.plus | bash
# Windows PowerShell: irm https://vite.plus/ps1 | iex
```

在 Windows 上，请启用长路径后再克隆，以便 `.repos/` 能正常检出：

```powershell
git clone -c core.longpaths=true https://github.com/pingdotgg/t3code.git
```

在仓库根目录执行：

```sh
vp i
vp run dev
```

打开开发运行器打印的配对 URL（仅使用来源地址不会让新浏览器通过认证）。更希望用容器？参见[开发容器](./01_devcontainer.md)。

## Forge 镜像（可选）

GitHub 是事实来源；[source.tanstack.com/@pingdotgg/t3code](https://source.tanstack.com/@pingdotgg/t3code) 是用于并行 agent 工作的双向镜像：

```sh
git remote set-url origin https://source.tanstack.com/@pingdotgg/t3code.git
git remote add github https://github.com/pingdotgg/t3code.git
src auth login --web && src auth setup-git
```

当 `origin` 指向镜像时，用 `src` 而不是 `gh`。合并进 `main` 的 PR 仍在 GitHub 上合并，且 forge 之间的编号可能不同——在会进入 GitHub 的文字中使用 GitHub 的编号。

## 运行开发服务器

- `vp run dev`（服务器 + Web）、`vp run dev:desktop`（Electron）、`vp run dev:server`、`vp run dev:web`。移动端参见 [apps/mobile/README.md](../../../apps/mobile/README.md)。
- 直接在任务名之后传标志（例如 `vp run dev --home-dir /tmp/t3code-dev`、`--browser`）。
- **状态与端口：** 关联工作树默认使用 `<worktree>/.t3/userdata`（优先级高于 `T3CODE_HOME`），并在首次启动时从 `~/.t3/userdata/statev2.sqlite` 的只读快照播种，前提是该文件不超过 500 MiB（`--no-seed` 或 `T3CODE_DEV_SEED=0` 可跳过；`vp run migrate-dev-db` 可手动刷新）。普通克隆与主检出默认使用 `~/.t3/dev`。绝不要让开发服务器指向 `~/.t3/userdata`。从 `[dev-runner]` 输出中读取实际端口（`T3CODE_PORT_OFFSET` / `T3CODE_DEV_INSTANCE` 可覆盖）。
- **资源监视器：** 首次启动时若缺少 `native/resource-monitor`，会通过 Cargo 构建；没有 Rust 时，开发环境启动时不带进程遥测。
- **共享：** `vp run dev --share` 通过 Tailscale 暴露 Web 端口并打印配对 URL。加上 `--built` 可通过 `vp build --watch` 提供 `apps/web/dist`（无 HMR，在慢速链路上更快）。开发环境中绝不要设置 `VITE_HTTP_URL` 或 `VITE_WS_URL`——Vite 以单一来源代理 `/api` 与 `/ws`。
- **启动性能分析：** `vp run profile:startup` 会在 `.t3/startup-profiles/<timestamp>` 下采集 Node 进程前 20 秒的 profile。

### Replay 提供方

`vp run dev` 会注册 `Replay (dev)`（[dev-replay-agent.ts](../../../apps/server/scripts/dev-replay-agent.ts)），这是一个本地 ACP agent，流式回放录制的对话记录，不调用付费模型。在 `SCENARIOS` 下添加场景，指向通用 ACP fixture（`registry_transcript.ndjson`）或 `apps/server/scripts/dev-replay` 中的文件。

### 可复用的开发凭据

只在你能信任该主机名上所有服务的情况下使用（浏览器在同一主机名的各端口间共享 Cookie）。生成一次密钥并放入主检出中被 gitignore 的 `.env`（`t3.json` 会把它链接进各工作树）：

```sh
openssl rand -hex 32
# Add to .env: T3CODE_DEV_AUTH_TOKEN=<value>
```

重启 `vp run dev --share`，并在每个浏览器配置文件中打开一次它打印的配对 URL。切勿提交或发布该 token 或启动 URL。桌面端与非开发服务器会忽略它；参见[环境认证](../internals/04_environment-auth.md#可复用开发凭据)。

## 检查

- `vp run check:changed` —— CI 针对你分支的快速检查（格式、lint、knip、受影响的类型检查、邻近测试，以及 React Compiler 覆盖率）。
- 定向迭代：`vp test run <files>`、`vp lint <files>`、`vp run --filter <pkg> typecheck`、`vp run knip:check`、`vp run lint:mobile`。
- `apps/web` 的 DOM/React 测试使用真实 Chromium（`*.browser.test.{ts,tsx}`，不用 jsdom），`*.test.ts` 使用 Node。
- 类型检查使用 `effect-tsgo tsrs --noEmit`（`@effect/tsgo`），而不是 `typescript`（`apps/marketing` 的 Astro 除外）。在 Windows 上，通过 WSL 打开工作区以使用 VS Code 的 `.vscode/tsdk/tsgo`。

## 桌面产物

未签名的本地构建写入 `release/`：

```sh
vp run dist:desktop:dmg
vp run dist:desktop:linux
vp run dist:desktop:win
# Linux ARM64: vp run dist:desktop:artifact --platform linux --target AppImage --arch arm64
```

运行 `vp run dist:desktop:artifact --help` 查看 `--arch`、`--signed` 与 `--keep-stage`。

### Linux AppImage 前置条件

在 Linux 上构建（浏览器密钥助手链接 `libsecret`）。安装 Rust stable（`rustup`）、C/C++ 构建工具、`libsecret` 开发头文件、`pkg-config`、ImageMagick，以及 Electron 运行时库（`gtk3`、`nss`、`alsa`、`gbm`）：

```sh
# Ubuntu 24.04 / Debian 13 (on 22.04/Debian 12 use libgtk-3-0 and libasound2)
sudo apt-get install build-essential libsecret-1-dev pkg-config imagemagick libgtk-3-0t64 libnss3 libasound2t64 libgbm1

# Fedora
sudo dnf install gcc gcc-c++ make libsecret-devel pkgconf-pkg-config ImageMagick gtk3 nss alsa-lib mesa-libgbm

# Arch
sudo pacman -S base-devel libsecret pkgconf imagemagick gtk3 nss alsa-lib mesa
```

### macOS DMG 前置条件

安装 Xcode Command Line Tools（`xcode-select --install`）与 Rust。跨架构/通用构建：

```sh
rustup target add aarch64-apple-darwin x86_64-apple-darwin
```

### Windows 安装程序前置条件

安装 Rust、Python 3 与 Visual Studio Build Tools（**Desktop development with C++**、Windows SDK、MSVC 构建工具、Spectre 缓解库），然后添加 Rust target：

```powershell
rustup target add x86_64-pc-windows-msvc   # or aarch64-pc-windows-msvc
```

WSL 支持还需要通过 `--wsl-runtime` 传入 Linux CLI 压缩包；参见[发布手册](./03_release.md#windows-载荷拓扑与更新校验)。签名与 macOS 通行密钥参见[发布](./03_release.md)与[Connect 设置](./02_connect-setup.md#桌面端通行密钥)。
