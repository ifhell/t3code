# 语音输入

> 本文件为中文翻译，英文原文：[voice-input.md](../../user/voice-input.md)。

你可以向输入框、引用评论、差异/文件标注、PR 评论以及桌面端浏览器标注中口述内容。转写结果会进入你的草稿供你审阅——在你提交之前，任何内容都不会发送给代理。

## 选择音频的去向

- **Web 与桌面端**：在你于 **Settings → Voice → Transcribe with** 中选择目标之前，不会录制或发送任何内容：
  - **On this Mac (Apple Speech)**（macOS 26+ 桌面端）：在你的 Mac 上本地转写（无法使用静音过滤和口语填充词移除；词典仅在启用清理时生效）。
  - **已连接的环境**：通过你的已认证连接把音频发送到该主机上本地转写，并丢弃音频。绝不会静默回退到其他主机。
  - **云端提供方（OpenAI、Grok Voice Transcribe、OpenRouter）**：在某个环境上配置 API 密钥（或[密钥引用](./secrets.md)），即可把录音转发给该提供方。OpenRouter 允许每个用户从其实时 STT 目录中选择模型，并请求零数据留存。
- **移动端（iOS 与 Android）**：默认在设备上转写（需要 iOS 26+ 或 Android 12+ 且具备兼容的 Google 语音服务；首次使用可能需要下载语音模型，之后可离线工作）。若要在已配对的环境或云端提供方上转写，请配置 **Settings → Voice → Transcribe on**。在 Android 上口述时请保持 T3 Code 处于打开状态。

## 设置本地转写模型

在 **Settings → Voice → Transcription** 中，按语言筛选、下载模型，然后选择 **Use model**（会复用 Handy 或 Hugging Face 缓存中的匹配文件，也可通过 **Use existing** 链接现有文件——不支持 Core ML/ONNX/MLX 构建版本）。

- **Advanced**：可配置 GPU/CPU（**Auto** 在 GPU 出错后会回退到 CPU）、空闲卸载超时，以及 **Streaming transcription**（如果实时预览卡顿，请禁用）。

## 口述与快捷键

- 按下麦克风按钮或 `mod+shift+d` 开始/停止（`Esc` 丢弃；最长录音时长：**5 分钟**）。
- 在 **Settings → Voice → Dictation shortcut** 中配置轻按与按住的行为（**Auto**、**Hold** 或 **Toggle**），或在[快捷键](./keybindings.md)中重新映射该组合键。
- 录音时按下 **Send**（或 Save/Comment/Submit），会先完成转写再自动提交。

## 改善识别与清理

- **语言与翻译**：选择一种语言或 **Auto**（在支持的地方还可启用 **Translate to English**）。
- **个人与项目词典**：在 **Settings → Voice**（设备级）中添加自定义术语和常见拼写错误别名，或将其限定到某个项目/环境（合计最多 100 条；项目条目优先）。
- **静音过滤与填充词移除**：跳过静音（默认开启）并去除犹豫词。
- **转写清理**（默认关闭）：把已完成的转写文本及周围的草稿文本（绝不发送音频）发送给你的[文本生成模型](./text-generation.md)（或专用的 **Cleanup model**），以修正标点、数字和口述中的自我更正（可选择使用自定义的 **Correction cue**，例如 "scratch that"）。清理期间按 **Skip** 可插入原始文本。

## 麦克风与测试

- **麦克风优先级**：在 **Settings → Voice** 中为内置、有线、蓝牙和 CarPlay（iOS）设备排序——T3 Code 会使用列表中第一个已连接的设备。
- **测试**：使用 **Test microphone**（本地 10 秒回环，不做转写）验证输入，使用 **Test model** 预览未经清理的原始转写。
- 浏览器录音需要 **HTTPS** 或 `localhost`——对于纯 HTTP 的远程服务器，请使用桌面应用。
