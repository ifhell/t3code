# 发布运行手册

> 本文件为中文翻译，英文原文：[03_release.md](../../operations/03_release.md)。

统一发布工作流：`.github/workflows/release.yml`。Beta 是产品标签而非发布通道——通道仍是 `stable` 与 `nightly`（另有 `preview` 用于维护者测试构建）。

## 通道与触发

- **Stable（`main` 上 `channel=stable`，或推送 `vX.Y.Z` 标签）：** 手动触发会把**最新已发布的 nightly 提交**（不是 `main` HEAD）用它的基础版本晋升，除非另行覆盖。推送 `vX.Y.Z` 标签则发布那个确切的提交。收尾步骤用 `RELEASE_APP_ID` / `RELEASE_APP_PRIVATE_KEY` 把版本提升提交到 `main`。
- **Nightly（有新提交且已过 >=6 小时时每 30 分钟定时触发，或在 `main` 上手动 `channel=nightly`）：** 发布 GitHub 预发布、`nightly` 桌面更新通道、`nightly` npm dist-tag、托管的 `nightly` Web 别名与营销站点。不会提升 `main` 上的版本。
  - 暂停/恢复自动 nightly：`gh variable set PAUSE_NIGHTLY -b true -R pingdotgg/t3code` / `gh variable delete PAUSE_NIGHTLY -R pingdotgg/t3code`。
- **Preview（`channel=preview`，任意分支——手动触发的默认通道）：** 演练构建、签名、公证与冒烟测试，产物进入**草稿** GitHub 发布，并跳过 npm、Web、AUR 与公告。**绝不要发布 preview 草稿或推送测试标签**——不存在试运行标签路径（任何非 nightly 的 `v*` 标签都会发布 stable），而发布出去的 preview 标签会让 nightly 从更新源中消失。触发 `preview` 前请先变基到 `main`。
- **PR macOS 预览：** 打上 `preview:mac` 标签会触发两个工作流的分工（`desktop-macos-preview.yml` 构建不受信任的 JS bundle；`desktop-macos-preview-publish.yml` 对照 `main` 的 `.github/VOUCHED.td` 校验作者信任，使用 `main` 打包并签名，然后发布到滚动的 `desktop-preview`）。每个提交一次性生效；标签会被自动移除。

## 关键的发布不变量

- **服务器自更新的顺序：** 已连接的服务器会下载 GitHub Release 的 CLI 归档（或 `npx t3@<version>`）来更新到与客户端完全一致的版本。严格保持发布图的顺序：`release`（CLI 归档 + `SHA256SUMS` + 桌面安装程序）→ `publish_cli`（`t3` npm 启动器）→ `deploy_web`（托管通道别名）。归档与 npm 启动器存在之前，绝不要发布客户端。
- **独立 CLI 归档与 Node 版本钉死：** 根 `package.json` 中的 `engines.node` 必须保持精确（Node SEA 构建会拒绝不匹配的版本）。没有 macOS x64 的 CLI 归档（该平台不支持 SEA；x64 桌面端使用 Electron）。
- **冒烟测试夹具：** `scripts/fixtures/desktop-launch` 刻意是一份旧的 SQLite 快照，用于验证打包构建上的前向迁移——绝不要因为模式变更而重新生成它。
- **托管 Web 与营销站点：** Vercel 的 Git 自动部署保持禁用（`apps/{web,marketing}/vercel.ts`）。发布时用 `--skip-domain` 构建，并只在发布完成之后把 `app.t3.codes` / `latest.app.t3.codes`（stable）或 `nightly.app.t3.codes` 加营销站点（nightly）设为别名。

## 更新源

Nightly 安装会检查 `releases.atom`（最新的 10 个 git 标签），再检查 `update-feed` 发布里的 `nightly.json` 指针，最后回退到 GitHub API。**绝不要删除 `update-feed` 发布。**

- 如果 `Check the update feed` 失败，原因是散落的/预览的标签把最新的 nightly 挤出了 `releases.atom`，请删除不需要的标签（`git push origin :refs/tags/<tag>`——把发布转为草稿会保留它的标签）。
- **撤回一个糟糕的 nightly：** 删除它的发布与标签，运行 `gh release delete-asset update-feed nightly.json`（这样安装会回退，直到下一个轮次重写它），并用 `npm dist-tag add t3@<last-good> nightly` 把 npm 的 `nightly` dist-tag 移回。

## T3 Connect 中继部署

`.github/workflows/deploy-relay.yml` 在每次推送到 `main` 时部署 Alchemy 的 `prod` 阶段。所需的变量与密钥见 [infra/relay/README.md](../../../infra/relay/README.md#deployment-ci)。让 `.env.example` 与 `production` 的公开标识符保持同步，以便预览构建能在非 `main` 分支上工作。编辑密钥或变量后，手动运行 **Deploy T3 Connect relay**（`force` 不勾选）。

给同仓库的 PR 打上 `relay:preview` 标签会部署 `pr-<number>` 阶段（取消标签或关闭时清理）。

### 托管隧道清理的推出

`RELAY_TUNNEL_CLEANUP_MODE` 与 `RELAY_LEGACY_TUNNEL_CLEANUP_MODE` 接受 `off`（默认）、`dry-run` 或 `enabled`，并在下一次中继部署时生效（不带 `force`）。在 Axiom 中监控 `relay.managed_endpoint_reaper.sweep` 跨度。要在事故期间停止清理，把模式设为 `off` 并重新部署中继。

## 移动端发布

- **iOS TestFlight / App Store：** 合并到 `main` 会发布兼容的 OTA，并构建 TestFlight 预发布（`3.0.0` 的 `testflight` 配置）。要产出 App Store 构建，触发 **Mobile EAS Production**（`mode=build`、`profile=production`、`platform=ios`、显式版本）。在把 `3.0.0` 发到 App Store 之前，把 `apps/mobile/eas.json` 中的 `build.testflight.env.T3CODE_MOBILE_VERSION` 推进到下一个尚未发布的大版本。
- **Android APK 镜像：** `.github/workflows/mobile-android-apk.yml` 每小时轮询 Google Play Alpha，并把新的 Play 签名通用 APK 镜像到 `android-beta-<build-number>` 预发布（`GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`）。nightly 在有可用的内测 APK 时会附带最新的那份。

## Windows 载荷拓扑与更新校验

Windows 会把打包的服务器及其解包的原生模块放进 `resources/server.asar`（外加 `server.asar.unpacked`），并把对应架构的 Linux CLI 归档嵌入为 `resources/wsl-runtime.tar.gz` 加 SHA-256 校验文件（通过 `--wsl-runtime` 传入）。避免整包智能解包（可让解包文件数与 NSIS 差分块图保持有界）。`scripts/build-desktop-artifact.ts` 在构建时强制执行所有结构性检查、原生加载检查与 WSL 归档检查。

## 一次性凭据设置

### npm OIDC 可信发布

为 `.github/workflows/release.yml` 在 npm 上为 `t3` 配置 GitHub Actions Trusted Publishing（该工作流仅通过 `npm publish --provenance` 发布 `t3` 启动器 tarball）。把发布者的环境设为 `production`，`publish_cli` 声明了该环境。

### Apple 签名与公证（macOS）

- **密钥：** `CSC_LINK`（base64 的 `.p12`）、`CSC_KEY_PASSWORD`、`APPLE_API_KEY`（原始 `.p8`）、`APPLE_API_KEY_ID`、`APPLE_API_ISSUER`、`MACOS_PROVISIONING_PROFILE`（`com.t3tools.t3code` 的描述文件 base64，含 Associated Domains）。
- **变量：** `APPLE_TEAM_ID`，可选 `CLERK_PASSKEY_RP_DOMAINS`。
- 打包器只启用描述文件中确实存在的通行密钥权限（`keychain-access-groups`、`com.apple.developer.web-browser.public-key-credential`）；在 Apple 批准托管能力后，重新生成并重新上传 `MACOS_PROVISIONING_PROFILE`。按 [Connect 设置](./02_connect-setup.md#桌面端通行密钥)完成 Clerk AASA 配置。

### Azure 可信签名（Windows）

用一个已被授予 Trusted Signing 权限的 Entra 服务主体设置密钥 `AZURE_TENANT_ID`、`AZURE_CLIENT_ID`、`AZURE_CLIENT_SECRET`、`AZURE_TRUSTED_SIGNING_ENDPOINT`、`AZURE_TRUSTED_SIGNING_ACCOUNT_NAME`、`AZURE_TRUSTED_SIGNING_CERTIFICATE_PROFILE_NAME` 与 `AZURE_TRUSTED_SIGNING_PUBLISHER_NAME`。

## 日常 stable 发布检查清单

1. 验证最新的 nightly（桌面端启动、`npm view t3@<version> version`、远程服务器更新 + 数据库迁移冒烟测试）。
2. 在 `main` 上触发 **Release**，`channel=stable`（除非要覆盖 nightly 的基础版本，否则 `version` 留空）。
3. 确认 `Resolve release commit` 与已验证的 nightly 一致，然后确认 `release` → `publish_cli` → `deploy_web` 全部成功。
4. 对已发布的产物做冒烟测试。
