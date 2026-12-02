# 差异与工作区文件

在线程内即可检查变更、浏览或编辑工作区文件，并直接把针对具体行的反馈发送给代理。

> 本文件为中文翻译，英文原文：[diffs.md](../../user/diffs.md)。

## 差异面板

在右侧面板（Web 和桌面端）打开 Diff 面板，并从来源选择器中选择来源：

- **Turn changes**：由某个特定轮次编辑、提交或解决冲突的文件（不包含 `git pull`/`merge`/`rebase` 带入的无关文件）。
- **Uncommitted**：当前工作树的变更。
- **Changes**：与基础分支的完整分支比较。
- **Commits**：逐条检查最多最新的 100 个本地提交。

在[多仓库项目](./multi-repo-projects.md)中，使用来源选择器旁的仓库选择器按仓库过滤。

- **在差异中查找**：点击进入某个差异并按 `mod+f`，可在所有已加载的文件中搜索（会自动展开匹配的文件；`Enter` / `Shift+Enter` 在匹配项间导航）。

## 工作区文件

从代理的文件链接、文件选择器或差异面板打开文件，即可在对话旁读取或编辑（通过远程连接编辑需要 `filesystem:write`）。

- 支持语法高亮的代码/JSON、Markdown、HTML、CSV 和 TSV 的渲染视图与原始视图、PDF 预览，以及最大 50 MB 的 ZIP 浏览。
- 工作区之外的文件以只读方式打开。

## 行内评审评论

在任意差异或工作区文件中选择若干行即可留下评审评论。评论会作为行内上下文标签附加到输入框，让你可以跨多个文件收集反馈，并用一条消息发送给代理。

## 差异设置

在 **Settings → Diffs & pull requests** 中配置默认值：

- **Diff layout**：统一（上下堆叠）或分栏（并排）。
- **Diff colors**：标准或色盲友好的配色方案。
- **Hide whitespace changes**：忽略仅涉及空白字符的编辑。
- **Default diff file state**：默认展开或折叠。
- **Open pull requests and changes panels proactively**：轮次结束时自动打开相关面板。
- **Open pull requests in T3 Code**：在 T3 Code 内部打开 PR 和本地提交链接，而不是外部浏览器（`Cmd/Ctrl+Click` 始终在外部浏览器中打开）。
