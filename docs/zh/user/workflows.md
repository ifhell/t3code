# 工作流

> 本文件为中文翻译，英文原文：[workflows.md](../../user/workflows.md)。

工作流 (Workflows，Labs) 是持久化的 TypeScript 脚本，可把代理、代码步骤、定时调度、Webhook、问题/PR 触发器与人工审批串联成多阶段运行，并在服务器重启后依然存活。每个完成的步骤都会被记入检查点，因此重启后会从中断处继续。

对单个提示词配定时器或 Webhook 时使用**定时任务**；多阶段流水线（例如 分诊 → 修复 → 审批 → 发布）使用**工作流**。

## 启用工作流

在将要运行它们的服务器上打开 **设置 → 实验室 → 工作流 (Settings → Labs → Workflows)**（或在无头服务器上于 `~/.t3/userdata/settings.json` 中设置 `"workflowsEnabled": true`）。禁用期间已有运行会暂停，重新启用后继续。

## 创建工作流

将 `.ts` 文件放入 `~/.t3/workflows/`（或 `T3CODE_WORKFLOWS` 指定的路径）。服务器会监视该文件夹并热重载有效的修改。

- **借助代理（推荐）**：把 [`t3-workflows` 技能](https://github.com/pingdotgg/t3code/blob/main/skills/t3-workflows/SKILL.md) 复制到代理的技能文件夹（例如 `~/.claude/skills/` 或 `~/.agents/skills/`），然后描述你想要的内容。
- **直接编辑**：编辑 `~/.t3/workflows/` 中的文件，或使用工作流页面上的**定义 (Definitions)**（命令面板中的**打开工作流 (Open workflows)**；在应用内保存/删除需要终端访问权限）。

示例（`~/.t3/workflows/release.ts`）：

```ts
const { workflow, step, ask, stop, title } = T3;

export default workflow(
  "release",
  { version: 1, payload: Schema.Struct({ name: Schema.String }) },
  Effect.fn(function* (payload) {
    yield* title(`Release ${payload.name}`);
    const notes = yield* step("notes", { returns: Schema.String }, Effect.succeed("3 fixes"));
    const answer = yield* ask("ship", {
      title: `Ship ${payload.name}? ${notes}`,
      choices: ["Ship", "Hold"],
    });
    if (Option.isNone(answer) || answer.value.choice !== "Ship") return yield* stop("held back");
    return { shipped: payload.name };
  }),
);
```

- `T3`、`Effect`、`Schema` 和 `Option` 是全局变量——无需 import。
- 文件名可使用字母、数字、`-`、`_` 和 `.`。点开头的文件与子文件夹会被忽略（请把共享辅助文件放入子文件夹；编辑被引用的辅助文件后重启服务器）。
- **版本管理**：只要旧版本还有未完成的运行，就保留其定义；提升 `version` 可在活动运行继续的同时部署新步骤。

## CLI 命令

```sh
t3 workflow start <name> --input '<json>' --key <key>
t3 workflow list [--status paused] [--tag <tag>] [--subject <url or id>]
t3 workflow show <run>
t3 workflow resume <run>
t3 workflow cancel <run> [--reason '<why>']
t3 workflow questions [--kind <kind>]
t3 workflow signal '{"choice":"yes"}' --run <run> --wait <name>
t3 workflow signal '<json>' --workflow <name> --channel <channel>
t3 workflow withdraw --run <run> --wait <name> [--reason '<why>']
t3 workflow hooks
t3 workflow store list
t3 workflow store set <key> '<json>'
```

- `--key` 在重试与版本提升之间对启动去重。
- `signal` 回答未决问题或唤醒通道等待（在通道等待之前发送的信号默认缓冲 7 天）。
- `withdraw` 取消未决问题，使 `ask` 返回 `None`。
- `store` 读取/写入在运行之间持久化的共享状态。

## 问题、标签与对象

- **问题类型与标签**：在工作流选项中声明 `asks: { kindKey: "Label" }`，并把 `kind` 传给 `ask(...)`，以在**需要你 (Needs you)** 下筛选未决问题（以及 `t3 workflow questions --kind <kind>`）。使用 `tags([...])` 为运行打标签以便筛选。
- **丰富的选项与链接**：传入 `links: [{ label, url }]` 与选项对象 `{ value, description, requireReason }`，可在回答前要求填写说明。回答会记录 `answeredAt` 与 `answeredBy`。
- **对象**：调用 `subject(issueOrPrOrThreadOrUrl)`（或向 `start(...)` 传入 `{ subject }`），以在运行列表、问题/PR 视图以及 `t3 workflow list --subject <url>` 中显示并链接目标项。

## 并发限制

- **整个工作流的并发上限**：在工作流选项中设置 `concurrency: 4`。
- **步骤池**：用 `within("builders", { limit: 4 }, ...)` 包裹一段逻辑（`limit: 1` 相当于锁）。等待中的运行按 FIFO 顺序显示为**排队中 (Queued)**；恢复的运行会先重新获取各自的池。
- 避免在同一个池名（或工作流自身的并发池）上嵌套 `within`，也避免在 `invoke` 期间持有锁而子任务需要同一个池。以 `@pool:` 开头的步骤名是保留的。

## 触发器

- **定时调度**：`every` 按间隔运行；`daily` 在本地一天的某个时刻运行（离线期间错过超过 10 分钟则跳过）。
- **Webhook**：运行 `t3 workflow hooks` 获取每个 hook 的密钥路径（在前面拼接你的服务器 URL）。按投递头（例如 `X-GitHub-Delivery`）对重试去重，拒绝大于 1 MiB 的请求体，并限制为每分钟 60 次运行（`429`）。若管理策略禁用 Webhook 则会被阻止。
- **问题与 PR**：通过 **设置 → 源代码管理与问题 (Settings → Source control & issues)** 在新的问题或 PR 上自动触发（约每分钟轮询一次；仅包含工作流首次加载之后开启的条目）。

## 跟踪运行、代理线程与失败

从命令面板（Web/桌面端）打开**打开工作流 (Open workflows)**，可按**需要你**、**运行中 (Running)** 或**全部 (All)** 筛选，查看代理线程，回答问题，继续运行或取消运行。

- **代理步骤**：每个 `agent` 步骤都在一个普通线程中运行（在侧边栏列表中隐藏），你可以从运行中实时打开。支持自定义 `workspace`、`runtimeMode`、`interactionMode`、`title`、带类型的 `returns`，以及[关联环境](./remote-access.md#关联另一个环境)。
- **重试与暂停**：失败的代码步骤会在 5、20 和 80 分钟后自动重试（或点击**继续运行 (Resume)** 后立即重试）。失败或超时的代理步骤会暂停以等待手动继续（离线启动失败会自动重试）。取消会永久停止活动的代理轮次与子运行。
- **跳过的运行**：每个工作流最多保留 500 条被跳过的顶层运行（可通过 **设置 → 实验室 → 保留的跳过运行 (Settings → Labs → Skipped runs kept)** 或 `settings.json` 中的 `"workflowSkippedRunsKept"` 配置）。
- **常开要求**：只有当启动运行的那台服务器在线时，运行才会推进。
