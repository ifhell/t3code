# 来自旧版 T3 Code 的线程

> 本文件为中文翻译，英文原文：[thread-migration.md](../../user/thread-migration.md)。

首次启动 V2 时，T3 Code 会自动将你的 V1 数据库（`state.sqlite`）复制到同一数据目录下的 `statev2.sqlite` 并迁移。此后 V1 与 V2 保持相互独立（其中一个的更改不会同步到另一个），而设置、附件和工作区文件仍然共享。

## 迁移的内容

- **包含**：线程元数据（标题、项目、提供方/模型、模式、分支/工作树、归档/搁置/休眠/置顶状态、关联 PR）、用户/助手消息、时间戳，以及受支持的附件。在桌面端，首次启动还会复制 V1 的暂存提示词、草稿、布局和主题（浏览器 cookie/缓存不会延续）。
- **不包含**：实时提供方会话、旧的运行记录、检查点/差异、工具活动、审批，以及提议的计划历史。

## 继续迁移后的线程

发送第一条消息会使用[可移植交接预算](./portable-handoffs.md)启动全新的提供方会话。被省略的文本仍保存在线程中，代理可以读取，但对于较长或关键的线程，值得重述关键约束——或用简短摘要开启新线程。

## 保留恢复副本

T3 Code 没有整线程导出命令。在进行重大服务器更新前，请停止服务器并备份你的 `userdata` 目录（默认为 `~/.t3/userdata`，或 `<base-dir>/userdata`）。

如果迁移后的记录缺失，请以只读方式检查你的备份，而不要让服务器指向它：

```sh
sqlite3 -readonly /path/to/recovery-copy/state.sqlite
```

```sql
-- 列出旧版线程
.headers on
.mode tabs
SELECT thread_id, title, updated_at
FROM projection_threads
ORDER BY updated_at DESC;

-- 打印一条记录
SELECT role, text, created_at
FROM projection_thread_messages
WHERE thread_id = '<thread-id>'
  AND role IN ('user', 'assistant')
ORDER BY created_at, message_id;
```
