# 文本生成模型

> 本文件为中文翻译，英文原文：[text-generation.md](../../user/text-generation.md)。

T3 Code 使用 LLM 处理轻量级后台文本任务：线程标题、分支名、提交信息、PR 标题/描述，以及语音转写清理。请在 **设置 → 线程 → 文本生成模型 (Settings → Threads → Text generation model)** 中配置默认值（可分别在 **设置 → 源代码管理与问题** 和 **设置 → 语音 (Settings → Voice)** 中覆盖）。

默认情况下，编码代理通过为每个请求启动一个会话来处理这些任务。添加专用的**文本生成器 (text generator)** API 通常要快得多，也更便宜。

## 添加文本生成器

打开 **设置 → 提供方 → 文本生成器 → 添加生成器 (Settings → Providers → Text generators → Add generator)**（按环境存储；API 密钥支持[密钥 (Secrets)](./secrets.md)）：

- **OpenAI** 或 **Anthropic**：输入 API 密钥。
- **OpenRouter**：输入 OpenRouter API 密钥，以使用其提供的任意模型。
- **自定义（OpenAI 兼容）(Custom (OpenAI-compatible))**：输入基础 URL（例如 Ollama 的 `http://localhost:11434/v1`，或 LM Studio——`localhost` 会在环境的服务器上解析）。

在模型选择器旁点击**测试 (Test)** 验证密钥是否可用，或点击**显示模型 (Show models)** 刷新目录。禁用或移除生成器会回退到环境的默认文本生成模型。

## 限制

- **审查指南 (Review guides)** 始终需要编码代理（Codex 或 Claude），不能使用文本生成器——请在 **设置 → 源代码管理与问题 → 审查指南模型 (Settings → Source control & issues → Review guide model)** 中选择。
- 限制提供方的[管理策略 (managed policy)](./managed-policy.md) 也会禁用文本生成器。
