# 提示词链接

> 本文件为中文翻译，英文原文：[prompt-links.md](../../user/prompt-links.md)。

提示词链接会打开 T3 Code 并预填一份草稿——便于分享提示词，或在拉取请求评论中添加一键修复。

链接**绝不会**自动发送，也不会改变你的权限模式、分支或工作树。它们只会打开一份草稿供你审阅并发送。

## 创建链接

- **从输入框**：打开命令面板并选择 **复制提示词链接 (Copy prompt link)**（在 GitHub 项目上则为 **复制带仓库与模型的提示词链接**）。
- **从已发送的消息**：点击 **复制提示词链接**。
- **手动构造**（对提示词做 URL 编码，例如使用 `encodeURIComponent`）：

```text
https://app.t3.codes/new?prompt=Rate%20my%20swearing
https://app.t3.codes/new?prompt=Fix%20the%20build&repo=owner/name&provider=codex&model=gpt-5.5
https://app.t3.codes/new?pr=owner/name/123&prompt=Fix%20the%20failing%20check
```

| 参数 | 说明 |
| ---------- | ----------------------------------------------------------------- |
| `prompt`   | 草稿文本（最多 8,000 字符）。除非设置了 `pr`，否则必填。 |
| `repo`     | GitHub 仓库（`owner/name` 或 URL）。 |
| `provider` | 提供方 ID（例如 `codex`、`claude`）。 |
| `model`    | 该提供方的模型 ID 或名称。 |
| `pr`       | GitHub 拉取请求（`owner/name/123` 或 URL）。 |

## 链接如何打开

在 `app.t3.codes` 上打开链接时，会询问你使用桌面/移动应用、当前浏览器，还是下载页（勾选 **记住我的选择** 则下次跳过）。

- **无 `repo`**：在你上次使用的机器上打开一个无项目草稿。
- **`repo`**：在你该仓库最近的项目中打开（或提供 **克隆 (Clone)** / **不使用项目**）。
- **`provider` / `model`**：若已配置则应用；否则回退到你的默认值并给出提示。
- **`pr`**：打开与该 PR 关联的线程，或在你确认检出后于 PR 分支上准备一个新的工作树草稿。
- **线程提示词链接**（`https://app.t3.codes/<environment>/<thread>?prompt=…`）：预填该线程的输入框（若已有草稿则先询问再覆盖）。

T3 Code 会剥离不可见字符（例如零宽字符与隐藏标签字符），若提示词中包含这些字符会警告你。

## 分享线程

**复制线程 (Copy thread)** 会复制一个链接（`https://app.t3.codes/threads/<environment>/<thread>`），它在桌面端、Web 或移动端的 T3 Code 中打开，并可粘贴到任意输入框成为线程引用块。只有连接到运行该线程的机器的人才能查看它。
