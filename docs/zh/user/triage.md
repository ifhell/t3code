# 对问题分诊

> 本文件为中文翻译，英文原文：[triage.md](../../user/triage.md)。

让你自己的编码代理调查 T3 Code 的问题——读取本地日志/状态、针对你所安装版本检查源码、核对已知问题，并帮助起草 GitHub issue。代理在应用修复或发布任何内容之前总是先询问你。

## 在应用内

打开命令面板（`Cmd/Ctrl+K`）并运行 **对问题分诊 (Triage an issue)**。系统会在当前活动机器上打开一个无项目的线程，并附带分诊手册——选择任意提供方，描述问题并发送。

## 在终端中

如果应用无法启动或在应用内分诊失败，请运行：

```sh
npx t3 triage
# Or choose a specific CLI agent and model:
npx t3 triage --agent codex --model <model-id>
npx t3 triage --agent antigravity
```

支持 Claude Code、Codex 以及独立的 Antigravity（`PATH` 上的 `agy`，需其自身的登录；T3 的托管 ACP 运行时不含独立的终端 CLI）。
