# Onboarding Guide: T3 Code

> 代码库分析文档（生成于 2026-11-29，基于当时的代码结构）

## Overview

T3 Code（t3.codes）是一个开源的 **coding agents control plane** —— 在本机运行/包装各种 coding agent CLI（Claude Code、Codex、Cursor、OpenCode、Grok 等及任意 ACP agent），提供统一的 web / desktop / mobile 界面。"bring-your-own-subscription" 模式：不转卖 token，直接驱动用户已登录的 agent。定位为 Claude Desktop / Codex App / Cursor Glass 的开源替代（MIT）。

关键卖点：多 agent 一处管理、一个 server 多端同步、远程访问（局域网 / Tailscale / T3 Connect tunnel）、内建 git worktree + checkpoint、性能优先。

## Tech Stack

| 层       | 技术                                                                                           | 版本              |
| -------- | ---------------------------------------------------------------------------------------------- | ----------------- |
| 运行时   | Node（engines 精确锁定）                                                                       | 26.13.1           |
| 包管理   | pnpm monorepo                                                                                  | 12.14.0           |
| 核心范式 | **Effect 全栈**（`effect`、`@effect/platform-node`、`@effect/atom-react`、`@effect/vitest`）   | 4.1.6             |
| 工具链   | vite-plus（`vp` CLI：统一 dev/test/lint/fmt/run）、knip、oxlint（自定义插件）                  | -                 |
| 前端     | React + Tailwind CSS 4 + @tanstack/react-router + @effect/atom-react                           | React 19.3        |
| 桌面     | Electron（main 打包为 `dist-electron/boot.cjs`）                                               | 44+               |
| 移动     | React Native + Expo                                                                            | RN 0.88 / Expo 58 |
| 服务端   | Node WebSocket + HTTP（`apps/server`，npm 包名 `t3`）、Drizzle、SQLite（`statev2.sqlite`）/ PG | -                 |
| 认证     | Clerk（backend / react / electron / expo）                                                     | -                 |
| 云/IaC   | alchemy（TS IaC，部署 Cloudflare）                                                             | -                 |
| 原生     | Rust（cargo）、Swift、C                                                                        | -                 |

TypeScript 配置要点（`tsconfig.base.json` → `tsconfig.effect.json`）：`strict` + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`、`verbatimModuleSyntax`、**import 必须带 `.ts` 扩展名**（`allowImportingTsExtensions`）、Effect 语言服务插件把约 100 条反模式设为 error（禁 `globalConsole`/`globalDate`/`tryCatchInEffectGen` 等）。

## Architecture

客户端-服务器架构（monorepo，5 apps + 33 packages）：

```
apps/web (React SPA)  ─┐
apps/desktop (Electron)─┼─► packages/client-runtime ──认证 WebSocket RPC──► apps/server
apps/mobile (RN/Expo)  ─┘         （共享连接+领域状态）        │
                                                    orchestration-v2/
                                                    Orchestrator → EventSink → EffectWorker
                                                              │
                                                    packages/provider-* （各 agent 适配器）
```

- **Orchestrator** 串行化命令、决定事件（不做 I/O）→ **EventSink** 在单个 SQLite 事务提交事件+投影+outbox → **EffectWorker** commit 后执行副作用（spawn provider CLI、checkpoint、git），结果以新 command 回灌（事件溯源风格）。
- `packages/contracts`（Effect Schema）定义全部 wire 契约；权限由 `CLIENT_GUARDED_RPC_SCOPES` + `permissionAtom` 门控，**server 永远是权威**。
- 每个外部 agent 一个 `packages/provider-*` 适配器（ACP 协议经 `effect-acp`）；checkpoint 用隐藏 git ref，不污染用户分支。

## Key Entry Points

- **server**：`apps/server/src/bin.ts`（`t3` CLI bin）→ `binMain.ts` / `bootstrap.ts` / `http.ts` / `ws.ts`；编排核心在 `apps/server/src/orchestration-v2/`
- **web**：`apps/web/index.html` → `apps/web/src/appInit.tsx` → `AppRoot.tsx`
- **desktop**：`apps/desktop/src/main.ts`（Electron main）、`preload.ts`、`boot.ts`；IPC 在 `apps/desktop/src/ipc/`
- **mobile**：`apps/mobile/index.ts`（Expo）
- **contracts**：`packages/contracts/src/`（按领域分文件：auth.ts、environment.ts、chatAttachment.ts…）

## Directory Map

```
apps/                  → 5 个应用：server（编排核心+CLI）、web、desktop、mobile、marketing（官网）
packages/              → 共享库：contracts（wire 契约）、shared、client-runtime、
                         provider-*（每 agent 一个适配器）、source-control-*（git forge 集成）、
                         secret-provider-*、issue-tracker-{jira,linear}、ssh、tailscale
native/                → Rust/Swift/C 原生模块（resource-monitor、hyprland/kde 截屏、apple-speech、
                         browser-secret、libghostty-vt 终端 VT 解析）
infra/                 → alchemy IaC：relay（T3 Connect tunnel）、task-cache
oxlint-plugin-t3code/  → 自定义 oxlint 规则（如 no-low-value-comments）
docs/internals/        → 15+ 篇架构决策文档（必读，见 AGENTS.md 索引表）
evals/                 → 模型行为评测（agent instructions、MCP tool 描述）
scripts/               → dev-runner、构建分发、metrics（本身是 workspace）
patches/               → 约 35 个依赖补丁（配置在 pnpm-workspace.yaml）
.repos/                → vendored 只读参考仓库（如 effect 源码）。禁止编辑/导入
```

## Request Lifecycle

一次典型操作（如"启动一个 agent 会话"）：

1. 客户端（web/desktop-renderer/mobile 共用 `client-runtime`）通过 `createEnvironmentRpcCommand` 发起 mutation，命令类型来自 `packages/contracts`（Effect Schema）。
2. 连接管理（重连、多环境、relay/tunnel）在 `packages/client-runtime/src/connection`。
3. server 传输层 handler 极薄 → `orchestration-v2/Orchestrator.ts` 串行化并决定事件 → `EventSink.ts` 单事务落库 → `EffectWorker.ts` 执行副作用（spawn CLI、checkpoint、git 操作）。
4. provider 适配器（`packages/provider-*` / `effect-acp`）包装各 agent CLI/ACP 协议；结果以新 command 回灌。
5. dev 模式单 origin：Vite 代理 `/api`、`/ws`、`/oauth`、`/.well-known`；**禁止**设置 `VITE_HTTP_URL`/`VITE_WS_URL`。

## Conventions

- **文件命名**：模块 camelCase（`attachmentStore.ts`）；入口小写（`bin.ts`/`main.ts`/`boot.ts`）；React 组件 PascalCase（`AppRoot.tsx`）；测试 colocated。
- **Effect 深度采用**：server 功能为 Effect service，用 `Effect.fn("Service.operation")`；错误用 Schema tagged。参考 `docs/internals/02_effect-services.md`。
- **状态管理**：`@effect/atom-react`；React effects 仅用于同步外部系统，必须写理由注释（oxlint 强制 `no-unreasoned-state-sync`）。
- **注释**：默认不写，只写代码无法表达的约束（1–4 行），lint 强制 `no-low-value-comments`。
- **UI**：组件 own 自己的样式（shadcn/no-restyle）；禁持续重绘动画；性能回归视为 bug。
- **Git**：单 `main` 分支 + PR；Conventional Commits（`fix(web): ...`、`fix(desktop): ...`）；PR body 需说明问题+修法并注明所用 model/harness；UI 改动附 before/after 截图；**不主动开 PR**。

## Common Tasks

```bash
pnpm dev                  # 全栈 dev（经 scripts/dev-runner.ts）
pnpm dev:server|dev:web|dev:desktop|dev:share
pnpm typecheck            # alias: tc（effect-tsgo，带缓存）
pnpm test                 # 或 vp test run <files> 迭代单个文件
pnpm lint / pnpm fmt
pnpm check:changed        # ★ 推前必跑（AGENTS.md 要求；不要跑全量检查，CI 负责）
pnpm build:desktop        # 桌面构建；dist:desktop:{dmg,win,linux} 出安装包
pnpm migrate-dev-db       # dev 数据库迁移
```

测试：vite-plus test（vitest 内核）+ `@effect/vitest`；命名 colocated `foo.test.ts`，浏览器测试 `.browser.test.ts`；指南见 `docs/internals/15_testing.md`。

## Where to Look

| I want to...        | Look at...                                                                      |
| ------------------- | ------------------------------------------------------------------------------- |
| 加/改一个 RPC 命令  | `packages/contracts/src/`（Schema）+ `apps/server/src/orchestration-v2/`        |
| 加一个新 agent 支持 | 新建 `packages/provider-*`，参考 `effect-acp`、`docs/internals/03_providers.md` |
| 改 UI               | `apps/web/src/`（三端覆盖要求见 AGENTS.md "Hit every surface"）                 |
| 理解架构            | `docs/internals/01_architecture.md` + 完整索引表在 `AGENTS.md`                  |
| 改 server 编排      | `apps/server/src/orchestration-v2/`（Orchestrator / EventSink / EffectWorker）  |
| 原生功能            | `native/`（Rust 用 `pnpm build:resource-monitor` 编译）                         |

## ⚠️ 新人必读

1. 根目录 `AGENTS.md` 是权威说明（`CLAUDE.md` 只是指针 `@AGENTS.md`），其中列出**三个自杀陷阱**：禁止按模式 kill 进程（`pkill -f`）；禁止写 live install 的 `~/.t3/userdata`；禁止 dev 时设 `VITE_HTTP_URL`/`VITE_WS_URL`。
2. 项目哲学：反复杂度、yagni、复杂度放 adapter 边界、编排保持纯净、UI 保持 dumb、inferred types 优先（`any` 是敌人）。
3. 改某区域代码前，先读 `docs/internals/` 对应文档（AGENTS.md 有索引表）。
