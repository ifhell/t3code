# 远程服务器上的 1Password 服务账号

使用 1Password 服务账号，让无头、虚拟机或[后台服务](./background-service.md)形式的 T3 Code 服务器通过 `op` 读取机密，而无需桌面端批准。基础知识参见[机密](./secrets.md)；自托管 Connect 参见 [1Password Connect](./secrets-1password-connect.md)。

> 本文件为中文翻译，英文原文：[secrets-1password-service-account.md](../../user/secrets-1password-service-account.md)。

## 配置步骤

1. 在 1Password 中（**Developer → Service Accounts**）创建一个服务账号，仅授予 T3 Code 所需保管库的读取权限（无法访问 Personal/Private/Employee 保管库）。复制一次性令牌。
2. 在 T3 Code 服务器主机上安装 [1Password CLI](https://developer.1password.com/docs/cli/get-started/)（`op`）。
3. 在服务器环境中设置 `OP_SERVICE_ACCOUNT_TOKEN`（若以后台服务运行，请把它加入 [`service.env`](./background-service.md#配置服务环境) 并运行 `t3 service restart`）。不要在同一环境中设置 `OP_CONNECT_HOST` / `OP_CONNECT_TOKEN`。
4. 在 **Settings → Secrets → Add provider** 中，输入任意登录地址（例如 `my.1password.com`；设置了令牌后 `op` 会忽略它），然后使用 `op://vault/item/field` 引用。

## 验证

在服务器主机上，用干净的环境进行测试：

```bash
env -i PATH="$PATH" HOME="$(mktemp -d)" OP_SERVICE_ACCOUNT_TOKEN="$OP_SERVICE_ACCOUNT_TOKEN" \
  op read --no-newline "op://Automation/provider-token/credential" >/dev/null && echo "Secret read"
```

## 注意事项

- **代理范围**：代理会继承服务器的环境，并能读取服务账号可访问的任何保管库——只授予你愿意让代理访问的保管库。
- **引用名称**：如果条目标题包含字母、数字、空格、`.`、`_` 和 `-` 之外的字符，请使用条目 ID。
- T3 Code 对机密读取设有 45 秒超时。
