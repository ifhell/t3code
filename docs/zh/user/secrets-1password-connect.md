# 远程服务器上的 1Password Connect

在无头主机或[远程](./remote-access.md) T3 Code 主机上，从自托管的 1Password Connect 服务器读取机密，无需桌面端批准。如果你还没有运行 Connect，[1Password 服务账号](./secrets-1password-service-account.md)更简单。基础知识参见[机密](./secrets.md)。

> 本文件为中文翻译，英文原文：[secrets-1password-connect.md](../../user/secrets-1password-connect.md)。

## 配置步骤

1. 在 1Password 中创建一个 Connect 服务器和一个访问令牌，其范围**仅**限于 T3 Code 所需的保管库。
2. 在 T3 Code 服务器能够访问的位置部署 Connect API 与同步容器。
3. 在 T3 Code 服务器主机上安装 [1Password CLI](https://developer.1password.com/docs/cli/get-started/)（`op`）。
4. 在服务器环境中设置 `OP_CONNECT_HOST`（除非是本机或可信私有网络，否则使用 `https://`）和 `OP_CONNECT_TOKEN`（若以后台服务运行，请把它们加入 [`service.env`](./background-service.md#配置服务环境) 并运行 `t3 service restart`）。不要在同一环境中设置 `OP_SERVICE_ACCOUNT_TOKEN`。
5. 在 **Settings → Secrets → Add provider** 中，输入任意登录地址（例如 `my.1password.com`；配置了 Connect 后 `op` 会忽略它），然后使用 `op://vault/item/field` 引用。

## 验证

在服务器主机上，用干净的环境进行测试：

```bash
curl -s "$OP_CONNECT_HOST/health"
env -i PATH="$PATH" HOME="$(mktemp -d)" OP_CONNECT_HOST="$OP_CONNECT_HOST" OP_CONNECT_TOKEN="$OP_CONNECT_TOKEN" \
  op read --no-newline "op://Automation/provider-token/credential" >/dev/null && echo "Secret read"
```

## 注意事项

- **代理范围**：代理会继承服务器的环境，并能读取 Connect 令牌可访问的任何保管库——只授予你愿意让代理访问的保管库。
- **引用名称**：如果条目标题包含字母、数字、空格、`.`、`_` 和 `-` 之外的字符（例如冒号），请使用条目 ID。
- 通过 Connect 的 `op` 支持 `op read`（不支持 `op vault list`），T3 Code 对机密读取设有 45 秒超时。
