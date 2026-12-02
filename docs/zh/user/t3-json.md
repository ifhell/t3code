# 项目配置（`t3.json`）与操作

> 本文件为中文翻译，英文原文：[t3-json.md](../../user/t3-json.md)。

将 `t3.json` 文件提交到仓库根目录，即可与所有在 T3 Code 中打开该仓库的人共享项目操作（安装、开发、测试与清理脚本）、工作树默认值、图标与多仓库设置。

## 继承顺序

`t3.json` 可声明的设置按以下顺序解析（第一个非继承值生效）：

1. 设置中的 **项目覆盖**
2. 设置中的 **环境设置**
3. 仓库中的 **`t3.json`**
4. **内置默认值**

## 模式参考

添加 `"$schema": "https://t3.codes/schema/t3.json"` 以获得编辑器自动补全与校验：

```json
{
  "$schema": "https://t3.codes/schema/t3.json",
  "iconPath": "assets/logo.svg",
  "defaultThreadEnvMode": "worktree",
  "worktreeSubmodules": "top-level",
  "worktreeSparsePatternsPath": ".t3/sparse-checkout",
  "ignoreRepositories": ["vendor/big"],
  "scripts": [
    {
      "name": "Setup",
      "command": "pnpm install",
      "icon": "configure",
      "runOnWorktreeCreate": true,
      "async": false
    },
    {
      "name": "Dev",
      "command": "pnpm dev",
      "icon": "play",
      "previewUrl": "http://localhost:3000",
      "autoOpenPreview": true,
      "stopOnSettle": true
    },
    {
      "name": "Clean",
      "command": "cargo clean",
      "icon": "build",
      "runOnSettle": true
    }
  ]
}
```

### 顶层字段

| 字段 | 取值 / 说明 |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `iconPath`                   | 项目图标的工作区相对路径（在自动检测的图标之前检查）。 |
| `defaultThreadEnvMode`       | `"local"` 或 `"worktree"`——新线程的默认工作区模式。 |
| `worktreeSubmodules`         | `"recursive"`（默认）、`"top-level"` 或 `"none"`。 |
| `worktreeSparsePatternsPath` | Git 稀疏检出模式文件的仓库相对路径（非 cone 语法；Git 2.35+）。 |
| `ignoreRepositories`         | 在[多仓库项目](./multi-repo-projects.md)中排除的仓库相对路径。 |
| `worktreeLayout`             | 用于多仓库或自定义工作树的自定义 `{ "create": "...", "remove": "..." }` 命令（需要批准；参见[自定义工作树布局](./multi-repo-projects.md#自定义工作树布局)）。 |
| `scripts`                    | 最多 50 个项目操作（见下文）。 |

## 项目操作（`scripts`）

导入 `t3.json` 脚本，或在 **设置 → 项目 → 操作 (Settings → Projects → Actions)** 中定义本地操作（可在线程详情面板、命令面板，或通过 `script.<id>.run` 的[快捷键绑定](./keybindings.md)运行它们）。

| 字段 | 说明 |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`                | 操作菜单中的显示名称。 |
| `command`             | 在项目根目录的 T3 终端中运行的 shell 命令。 |
| `icon`                | `"play"`（默认）、`"test"`、`"lint"`、`"configure"`、`"build"` 或 `"debug"`。 |
| `runOnWorktreeCreate` | 在创建新工作树时自动运行。对于低于 **完全访问** 的代理发起的工作树会跳过。 |
| `async`               | 仅用于 `runOnWorktreeCreate`：`true`（默认）立即启动代理；`false` 先等待脚本完成。 |
| `stopOnSettle`        | 当其线程搁置时，停止该操作的终端与子进程。 |
| `runOnSettle`         | 每当线程搁置时在线程的工作树中运行（在主检出中跳过）。搁置脚本在整个服务器上逐个运行。成功时终端关闭，失败时保持打开。 |
| `previewUrl`          | 脚本运行时在应用内浏览器中打开此 URL（仅桌面端）。 |
| `autoOpenPreview`     | 脚本启动时自动在 `previewUrl` 处打开浏览器面板。 |

> 注意：在多仓库项目中，只读取项目文件夹的 `t3.json`——嵌套仓库的 `t3.json` 会被忽略。
