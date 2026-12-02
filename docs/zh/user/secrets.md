# 机密

把凭据保存在 1Password 中，而不是在 T3 Code 里存储原始值；让代理由私密卡片请求一次性机密，而不是让它进入对话历史。

> 本文件为中文翻译，英文原文：[secrets.md](../../user/secrets.md)。

> 注意：**Settings → Secrets** 处于预览阶段，可能不会出现在每个版本中。代理在线程内发起的机密请求卡片在所有版本中均可用。

## 连接 1Password

在 **T3 Code 服务器主机**上安装并登录 [1Password CLI](https://developer.1password.com/docs/cli/)（`op`）。在无头服务器或远程服务器上，请使用 [1Password 服务账号](./secrets-1password-service-account.md) 或 [1Password Connect](./secrets-1password-connect.md)，这样 `op` 就不必等待桌面端批准。

1. 打开 **Settings → Secrets → Add provider**（按环境配置）。
2. 输入名称，以及 1Password 账号简称、登录地址（不含 `https://`）或 `op account list` 中的 ID。

## 使用机密引用

设置中的凭据字段（提供方环境变量、源代码管理令牌、用量密钥、设备主机令牌）都带有来源选择器：选择 **Value** 填入字面值，或选择你的 1Password 提供方并粘贴形如 `op://vault/item/field` 的引用。

- 点击检查按钮可立即校验引用。
- T3 Code 按需读取机密（例如启动提供方时）。如果 1Password 处于锁定状态，请在服务器上解锁，然后在 **Settings → Providers** 中点击 **Refresh**。
- 移除机密提供方会在 T3 Code 中清空引用它的字段，但不会改动 1Password。

## 当代理请求机密时

当代理调用 `request_secret` 时，T3 Code 会在线程中显示一张私密卡片（Web、桌面端和移动端），而不是要求你在对话中粘贴。

- 输入值（或在已配置且被允许时选择 1Password 引用），然后点击 **Save securely**，或点击 **Decline**。
- 值永远不会出现在对话历史中。对于 T3 工具，机密会直接传递，不会暴露给代理；对于 shell 命令，卡片会告知你该值被写入一个私有临时文件，代理的命令可在约 24 小时内读取它。
