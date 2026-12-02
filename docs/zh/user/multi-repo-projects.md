# 包含多个仓库的项目

> 本文件为中文翻译，英文原文：[multi-repo-projects.md](../../user/multi-repo-projects.md)。

单个 T3 Code 项目可以跨多个 Git 仓库，使一个线程能够读取并编辑全部仓库。这支持：

- 包含多个仓库的普通文件夹（例如 `shop/api` 与 `shop/web`）
- 与磁盘上任意位置的同级外部仓库配对的仓库
- 带有 Git 子模块的仓库

项目文件夹本身不必是 Git 仓库。

## 发现与配置

T3 Code 会自动发现项目文件夹内的每个 Git 仓库——向下探测一层，并在非仓库文件夹（如 `src/` 或 `packages/`）中再深入一层。克隆或删除的仓库会自动更新；其他仓库的工作树会被忽略。在 **设置 → 项目 → 仓库 (Settings → Projects → Repositories)** 中查看已覆盖的仓库。

- **添加外部文件夹**：在 **设置 → 项目 → 仓库** 中使用 **添加文件夹 (Add folder)**（Web/桌面端），从 `.code-workspace` 文件导入条目（Web/桌面端/移动端），或运行 `t3 project add <path> --track <folder>`。添加的文件夹按机器生效（每个项目最多 128 个文件夹）；移除其中一个绝不会删除文件。
- **忽略某个仓库**：在项目文件夹的 `t3.json` 中添加相对路径（在所有机器上生效）：

```json
{
  "ignoreRepositories": ["vendor/big"]
}
```

- **子模块**：创建工作树时会自动检出。若检出失败，在线程文件夹中运行 `git submodule update --init`。被修改的子模块在差异和 Git 操作中显示为独立仓库，而父仓库显示更新后的指向版本。

## 审阅、提交并开启拉取请求

- **轮次差异**：每个轮次按仓库对变更文件分组。在差异面板（Web/桌面端）中，**未提交 (Uncommitted)**、**变更 (Changes)** 与 **提交 (Commits)** 通过仓库选择器一次读取一个仓库。参见[审阅轮次变更](./source-control.md#审查轮次改动)。
- **Git 操作**：提交、推送和 PR 操作按仓库执行——在线程详情面板（Web/桌面端）中展开某个仓库，或打开 **Git 控件 (Git controls)**（移动端）。使用 **其他仓库… (Other repositories…)** 以包含未改动的仓库。PR 会链接在其所属仓库下。

## 工作树线程

**新建工作树 (New worktree)** 会创建与项目布局匹配的线程文件夹，为每个选中的仓库在线程分支上建立各自的工作树。

- 发送前，从工作区选择器旁的仓库控件中选择仓库（8 个或更少时默认全选；更多时不选；没有提交的仓库会被排除）。
- 从 **其他仓库…**（Web/桌面端）或移动端 Git 面板向运行中的线程添加更多仓库。
- 每个仓库都从线程的基础分支分叉（若存在），否则从其自身的默认分支分叉。
- 在普通项目文件夹中，仓库之外的文件是链接（共享）的而非复制——编辑它们会影响所有线程。

### 自定义工作树布局

如需自定义工作区生成（例如每线程构建目录或子模块设置），在项目文件夹的 `t3.json` 中声明 `worktreeLayout`：

```json
{
  "worktreeLayout": {
    "create": "./scripts/new-workspace.sh",
    "remove": "./scripts/remove-workspace.sh"
  }
}
```

`create` 在项目文件夹中运行（超时 10 分钟，按项目串行化），并带有以下环境变量：

| 变量 | 值 |
| -------------------------- | --------------------------------------------- |
| `T3_PROJECT_ROOT`          | 项目文件夹。 |
| `T3_WORKTREE_ROOT`         | 为该线程填充的空文件夹。 |
| `T3_WORKTREE_PROJECT_PATH` | 其中项目文件夹的目标路径。 |
| `T3_WORKTREE_BRANCH`       | 线程的分支名。 |
| `T3_WORKTREE_BASE`         | 基础分支，若没有则为空。 |
| `T3_WORKTREE_REPOSITORIES` | 选中的仓库，每行一个路径。 |

布局脚本的要求：

- 通过 `git worktree add` 在 `T3_WORKTREE_BRANCH` 上创建链接工作树（克隆或其他分支会被拒绝）。
- `create` 必须幂等（若文件夹缺失时重跑，则检出既有分支）。失败的 `create` 运行会回滚已创建的检出。
- `remove`（可选）在 T3 Code 清理之前运行，应能处理部分缺失的文件夹并删除生成的文件。

以下示例（`sh`）适用于单个仓库并同时初始化子模块：

```json
{
  "worktreeLayout": {
    "create": "(git worktree add \"$T3_WORKTREE_PROJECT_PATH\" \"$T3_WORKTREE_BRANCH\" 2>/dev/null || git worktree add -b \"$T3_WORKTREE_BRANCH\" \"$T3_WORKTREE_PROJECT_PATH\" ${T3_WORKTREE_BASE:-HEAD}) && git -C \"$T3_WORKTREE_PROJECT_PATH\" submodule update --init"
  }
}
```

#### 命令批准与安全

在 Web/桌面端，T3 Code 会在运行前提示你批准确切的 `create` 与 `remove` 命令字符串（在 **设置 → 项目 → 工作树布局 (Settings → Projects → Worktree layout)** 中管理批准；需要 `terminal:operate`）。批准按环境存储，若 `t3.json` 中的命令字符串发生变化则失效。

- 未批准的命令会阻止来自移动端、定时任务和代理的工作树创建。
- 代理永远无法批准命令，且必须处于 **完全访问 (Full access)** 才能触发 `worktreeLayout` 或工作树创建安装脚本。
- 管理员可以通过 [`worktreeLayoutCommands`](./managed-policy.md#其他能力) 禁用布局命令。

## 回退与限制

- **回退 (Rewind)**：用较早的快照恢复每个仓库。仓库之外的普通文件夹文件以及没有较早快照的仓库保留当前内容（回退会报告所有跳过的仓库）。
- **限制**：Git 操作一次运行一个仓库；只读取项目文件夹的 `t3.json`；差异面板的仓库选择器与普通文件夹的基础分支字段仅限 Web/桌面端。
