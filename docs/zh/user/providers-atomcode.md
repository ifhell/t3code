# AtomCode

> 本文件为中文翻译，英文原文：[providers-atomcode.md](../../user/providers-atomcode.md)。

使用服务器机器的提供方配置，在 T3 Code 中运行 [AtomCode](https://atomgit.com/atomgit_atomcode/atomcode)。需要 **AtomCode 5.2.9+**（已针对 5.2.9 验证；它通过 stdio 提供 ACP）。

## 设置与更新

1. 在服务器机器上安装 AtomCode：
   ```bash
   npm install -g @atomgit.com/atomcode
   ```
2. 在该机器上登录并选择一个模型——可以运行 `atomcode login`（AtomGit CodingPlan），或使用 `~/.atomcode/config.toml` 中的提供方。在配置模型之前，AtomCode 不会列出任何模型。
3. 在 **设置 → 提供方 (Settings → Providers)** 中启用 **AtomCode** 并刷新（如果 `atomcode` 不在 `PATH` 中，请设置 **二进制路径 (Binary path)**）。

同一台机器上的所有 AtomCode 实例共享其 `~/.atomcode` 配置（`ATOMCODE_HOME` 可迁移该位置）。

- **更新 (Updates)**：对于 npm 安装，请在 **设置 → 提供方** 中点击 **立即更新 (Update now)**（`atomcode upgrade`）。AtomCode 自带的自动更新器可能在两次启动之间替换二进制文件。
- **Windows**：npm 发行版仅提供 x64。

## 模型

- **默认 (Default)** 使用 AtomCode 自身配置所选择的模型；AtomCode 不会向 T3 Code 列出任何模型，因此请通过将其添加为自定义模型来选择其他模型（使用 `atomcode` 自身已知的 id，例如 `AtomGit-glm5.3-flash`）。
- **强度 (Effort)**：AtomCode 的推理强度（`off`/`high`/`max`）在模型选项中提供。

## 权限模式

| 模式                              | 行为                                                                       |
| --------------------------------- | -------------------------------------------------------------------------- |
| **监督模式 (Supervised)**         | AtomCode 的 Build 模式：在其内核升级前询问，T3 Code 还会额外询问。        |
| **自动接受编辑 (Auto-accept edits)** | AtomCode 的 Accept Edits 模式；剩余的提示会到达你这里。                    |
| **完全访问 (Full access)**        | AtomCode 的 Bypass 模式：每个工具调用都无需询问即执行。                    |

- 会话模式沿用 AtomCode 的标准 ACP 模式；更改模式会应用于 AtomCode 保持的会话。
- 会话通过 ACP 恢复（`session/load`），因此重新打开的线程会重放其历史记录。

## 限制

- **不支持 (Not supported)**：T3 Code 的文本生成（标题、提交信息、PR 描述、分支名）——这些请选择其他提供方。
- AtomCode 内置的斜杠命令（`/compact`、`/worktree` 等）属于其自身；T3 Code 不会代理它们。
