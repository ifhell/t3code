# DeepSeek Harness

> 本文件为中文翻译，英文原文：[providers-dsh.md](../../user/providers-dsh.md)。

通过官方 ACP 配置文件在 T3 Code 中运行 [DeepSeek Harness (dsh)](https://github.com/deepseek-ai/deepseek-harness)。需要 **dsh 0.2.3-alpha.2+**——dsh 是开发者预览版，其维护者会宣布破坏性变更，因此较新的版本可能需要更新 T3 Code。

## 设置

1. 在服务器机器上安装 dsh：
   ```bash
   npm install -g @deepseek-ai/dsh
   ```
2. 在该机器上的 dsh 配置文件配置中设置模型（其模型列表从已配置的 DeepSeek 账号加载）。
3. 在 **设置 → 提供方 (Settings → Providers)** 中启用 **DeepSeek Harness** 并刷新（如果 `dsh` 不在 `PATH` 中，请设置 **二进制路径 (Binary path)**）。

同一台机器上的所有 dsh 实例共享其 `~/.dsh` 主目录（`DSH_HOME` 可迁移该位置）。社区 [`dsh-tui`](https://github.com/ccch1mneyyy/dsh-TUI) 封装**不**参与其中——T3 Code 通过 ACP 与 dsh 自身的 `dsh --profile acp` 通信。

## 模型

- **默认 (Default)** 使用 dsh 自身配置文件所选择的模型。dsh 的会话会公布其模型（按账号，例如 `["deepseek-official","deepseek-v4-pro"]`）——将其原样添加为 T3 Code 中的自定义模型即可选择它。
- **强度 (Effort)**：dsh 的推理强度（`off`/`low`/`high`/`max`）在模型选项中提供。

## 权限模式

dsh 不公布任何会话模式；每个审批都以 ACP 权限请求的形式到达，因此全部四种 T3 Code 模式都通过 T3 Code 自身的门控生效：

| 模式                                | 行为                                                   |
| ----------------------------------- | ------------------------------------------------------ |
| **监督模式 (Supervised)**           | 每个请求都会到达你这里。                               |
| **自动接受编辑 (Auto-accept edits)** | 工作区编辑会被批准；其他请求会到达你这里。             |
| **自动 (Auto)**                     | 工作区编辑与读取会被批准；有风险的调用会到达你这里。   |
| **完全访问 (Full access)**          | 每个请求都无需询问即被批准。                           |

- 会话通过 `session/resume` 恢复（dsh 公布的是 resume 而非 load），因此重新打开的线程会继续其对话。
- dsh 的插件包启动较慢（配置文件组装与模型列表），因此冷机器上的首轮可能耗时较长。

## 限制

- **不支持 (Not supported)**：T3 Code 的文本生成（标题、提交信息、PR 描述、分支名）——这些请选择其他提供方。dsh 也没有自带自更新命令，因此请手动更新（`npm install -g @deepseek-ai/dsh@latest`）。
- dsh 不会通过 ACP 删除会话；命名任务改为在 T3 Code 自身的提供方上运行。
