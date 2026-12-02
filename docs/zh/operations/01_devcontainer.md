# 开发容器

> 本文件为中文翻译，英文原文：[01_devcontainer.md](../../operations/01_devcontainer.md)。

`.devcontainer/` 提供与 CI 一致的 Linux 开发环境，其中已安装 `vp`、Rust 与 GitHub CLI，并在你接入之前预先准备好工作区依赖。在 VS Code 中用 “Reopen in Container” 打开仓库，或创建一个 GitHub Codespace。

## 可用功能

- `vp run dev`（通过转发的 Web 端口打开打印出的配对 URL；在浏览器版 Codespaces 中，若被拒绝，请通过 `T3CODE_DEV_ALLOWED_ORIGINS` 传入转发来源）。
- Linux CI 检查：定向的 `vp test run <files>`、`vp lint <files>`、各包类型检查、`vp run build:desktop`，以及资源监视器的 Cargo 构建与测试。

## 状态与缓存

`T3CODE_HOME` 指向工作区内被 gitignore 的 `.t3`。命名 Docker 卷保存 pnpm store 与根目录 `node_modules`，使容器重建保持快速且避免缓慢的宿主机绑定挂载。宿主机上看到的 `node_modules` 为空；请在容器内运行工具链。

## 不在范围内

- 带窗口的 Electron 开发与移动端原生构建（Xcode / Android SDK）仅在宿主机进行；无头桌面打包与静态检查可在容器内运行。
- `vp run dev --share` 需要 Tailscale，此环境未提供。

## 预构建

Codespaces 预构建会自动固化 `onCreateCommand` 与 `updateContentCommand`。注意预构建快照不包含命名缓存卷，因此以预构建优先的工作流可能更希望去掉这些卷挂载。在 Codespaces 之外，用以下命令推送预构建镜像：

```bash
devcontainer build --workspace-folder . --push true --image-name <registry>/t3code-devcontainer:latest
```
