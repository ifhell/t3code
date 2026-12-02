# 源代码管理

> 本文件为中文翻译，英文原文：[source-control.md](../../user/source-control.md)。

T3 Code 与 GitHub、GitLab、Forgejo、Gitea、Bitbucket、Azure DevOps、GitCafe、Cursor Origin、Linear 和 Jira Cloud 集成，用于克隆/发布仓库、审查并合并拉取请求、管理议题以及监视 CI。

## 连接账户

在运行 T3 Code 服务器的机器上安装 Git 并完成认证（对于远程环境，请在远程机器上操作），然后点击 **Settings → Source control & issues** 中的 **Rescan**。

| 主机                               | 设置                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **GitHub**                         | 1) 在 **Settings → Source control & issues → GitHub** 中保存令牌，2) 设置 `GH_TOKEN`（Enterprise 还需 `GH_ENTERPRISE_TOKEN` + `GH_HOST`），或 3) 使用 [GitHub CLI](https://cli.github.com/) 2.81.0+ 登录（`gh auth login`；Enterprise 使用 `--hostname`）。存在多个 `gh` 登录时，在设置中选择账户或禁用主机。                                                                                |
| **GitLab**                         | 安装 [GitLab CLI](https://gitlab.com/gitlab-org/cli) 并运行 `glab auth login`。                                                                                                                                                                                                                                                                                                                                        |
| **Forgejo / Gitea**                | 安装 [`fj`](https://codeberg.org/forgejo-contrib/forgejo-cli)（`fj --host https://your-server auth add-token`）或 [`gt`](https://gitea.com/gitea/cli) 2.0+（`gt auth login --host https://your-server`；它取代了已归档的 `tea`，因此需要重新登录）。优先使用 `fj`，回退到 `gt`（子路径托管的服务器请使用 `gt`）。存在多个服务器时请使用完整 URL。                                          |
| **Bitbucket**                      | 在 **Settings → Source control & issues → Bitbucket** 中保存仓库/项目/工作区的 **Access token** 或 **Atlassian email + API token**（需具备 repo/PR 读写、`read:user:bitbucket`、`read:workspace:bitbucket` 权限），或在服务器环境中设置 `T3CODE_BITBUCKET_ACCESS_TOKEN` / `T3CODE_BITBUCKET_EMAIL` + `T3CODE_BITBUCKET_API_TOKEN`（或 [`service.env`](./background-service.md#配置服务环境)）。 |
| **Azure DevOps**                   | 安装 [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/)，运行 `az extension add --name azure-devops`，然后运行 `az login`。                                                                                                                                                                                                                                                                                           |
| **GitCafe**                        | 在设置中保存令牌，设置 `CAFE_TOKEN`（+ `CAFE_HOST`），或安装 `@gitcafe/cli` 并运行 `cafe auth login --host https://git.cafe/api`。尚不支持行级评论；stack 的合并/更新为原生支持。                                                                                                                                                                                                        |
| **Cursor Origin**                  | 安装 [Origin CLI](https://cursor.com/docs/origin/cli) 并运行 `origin auth login`（若推送时提示输入凭据，运行 `origin auth setup-git`）。使用私有 HTTPS 仓库；镜像到 GitHub 的 PR 仍留在 GitHub。                                                                                                                                                                                                             |
| **TanStack Source**（私有 beta）   | 设置 `T3CODE_FEATURE_FLAGS=tanstack_source` 并重启服务器。在设置中保存令牌，设置 `SRC_TOKEN`，或运行 `src auth login --web`。支持实时 CI 日志、公共仓库上的私有 PR 以及议题。                                                                                                                                                                                                              |

> 注意：Git `push` 和 `clone` 仍需服务器上的 Git SSH/HTTPS 凭据，这与 API 令牌是分开的。

> 注意：存在多个 `gt` 服务器且未登录 `fj` 时，`owner/repo` 和新发布的仓库会进入 `gt` 的默认服务器（`gt config set default_host https://your-server`）。同一服务器上有多个 `gt` 账户时，可用 `gt auth switch <user> --host https://your-server` 选择一个。如果 SSH 远程使用的主机名与服务器的 Web 地址不同，请运行 `gt config set ssh_host <ssh-host> --host https://your-server`。

## 新建、克隆或发布项目

- **New project**：从命令面板（`Cmd/Ctrl+K`）运行 **New project** 或 **Add Project**，在 `~/.t3/projects/<slug>` 中初始化新的 Git 仓库，包含 README、图标和首次提交（可选创建私有 GitHub 仓库）。
- **Clone**：使用 **Add Project** 选择主机（在 **Settings → Source control & issues** 中启用非 GitHub 主机），或粘贴 Git URL 或网页 URL。克隆在后台运行，因此你可以立即起草第一条提示；若 SSH 认证失败会回退到 HTTPS。启用 **Clone into host folders**（**Settings → Threads**，移动端为 **Source control**）以获得 `ghq` 风格的 `<host>/<owner>/<repo>` 路径。
- **Publish**：对于没有远程的本地仓库，**Publish Repository** 会创建远程、添加 `origin` 并推送提交。

## 审查轮次改动

一个轮次的差异只显示该轮次自身的编辑、提交和冲突修复——不包括 pull、merge 或 rebase 带入的无关文件。使用分支比较可查看相对基础分支的所有改动。

- **Commits view**（Web/桌面端）：将 Diff 面板的来源选择器切换为 **Commits**，即可逐一检查最近 100 个本地提交。
- **Commit links**：指向本地提交的链接会在 Diff 面板中打开（取决于 **Settings → Diffs → Open pull requests in T3 Code**；`Cmd/Ctrl+Click` 在浏览器中打开）。
- **Multi-repo projects**：使用 Diff 面板中的仓库选择器，并在线程详情中展开各仓库行。参见 [包含多个仓库的项目](./multi-repo-projects.md)。

## 创建、审查和合并拉取请求

- **Create**：从线程的 Git 操作中提交、推送并打开 PR。在 **Settings → Source control & issues → Commits & pull requests**（**Repository conventions** 或 **Custom instructions**）中配置 AI 生成的提交/PR 撰写风格。
- **Review**：打开 **Pull requests** 以检查差异、评论、检查项、提交并请求审查者。行级评论草稿在提交前保留在本地。若审查期间有新提交被推送，请在合并或提交前点击 **Load new commits**。
- **Saved views**：在 **Views → Save current view** 下保存并更新筛选/排序设置（按设备存储）。
- **Mark files viewed**：在 **Code** 标签页中勾选文件以折叠它们（新推送时会重新展开为 **Changed**）。与 GitHub 原生同步；其他主机则存储在 T3 Code 服务器上。
- **Mobile**：跨环境打开 **Pull requests**（缓存的列表、详情、指南和差异离线也可读）。点击 **Work on PR** 在 PR 的分支上启动工作树线程。
- **Quick actions & options**：
  - 在 **Settings → Source control & issues** 中启用 **Remove agent credits when merging**，以在 GitHub 合并/压缩提交时移除可识别的 agent 共同作者/生成者署名（保留人类共同作者）。
  - 在 GitHub PR 列表（Web/桌面端）中按住 `Shift` 可拖动关闭多个 PR（`Esc` 取消）。
  - GitHub、GitLab 和 Azure DevOps 支持自动合并；GitHub 还支持批准 fork 工作流和打开回滚 PR。
  - Azure DevOps 的评论必须在主机站点上编辑；Bitbucket 无法重新打开已拒绝的 PR。

### 审查指南（beta）

启用 **Settings → Source control & issues → Review guides**，为拉取请求添加 **Guide** 标签页。点击 **Write guide**，让 Claude 或 Codex 在临时的只读检出中阅读 PR，并生成按顺序排列的改动导览（高亮 **Look closely** 位置，并将机械性改动归到末尾）。

- 通过 **Settings → Source control & issues** 中的 **Review guide instructions** 自定义强调/排序（可按项目覆盖）。
- 在 Web 端，可在任一站点中选中行以添加审查评论，或就该站点询问 agent。
- 在被要求时，agent 也可为多个 PR 生成指南。新推送后可从 PR 的 **⋯** 菜单中选择 **Rewrite guide**。

### 跨环境的拉取请求共享

默认禁用。在 **Settings → Environments → Pull request sharing**（移动端为 **Pull request routing**）中，让可信环境选择加入 **Read PRs** 或 **Read and act**，以便审查的读取/操作可以经由同一主机上登录同一账户的另一个已连接环境路由（凭据始终不离开其所在机器）。请在源环境和目标环境上都启用；只对你自己控制的环境授予 **Read and act**。

## 关联的拉取请求与监视

线程可以关联多个 PR（甚至可以是同一主机上不同仓库的 PR）。通过 Git 操作、`gh pr create`、`glab mr create` 或 agent 的 `link_pull_request` 创建 PR 时会自动关联；可在 **Linked items** 或命令面板中管理关联。

- **Agent PR tools**：agent 可以使用你配置的登录读取、打开、更新、评论和合并该线程仓库中的 PR（若 head 自上次读取后已变动则拒绝合并）。
- **Watch / babysit a PR**：让 agent 监视或照看某个 PR（或在 **Linked items** 中切换，或点击线程详情中的眼睛图标）。服务器每 2 分钟轮询一次，并在检查失败、必需的检查通过、来自他人的新评论/审查、冲突、合并队列掉落或合并/关闭时唤醒 agent。
  - 受监视的线程在检查运行期间（或 agent 等待操作期间直到合并/关闭）会留在 **Working** 区域，且绝不会自动搁置。
  - 监视会在合并/关闭、Stop、搁置/归档、连续 10 次仅评论唤醒或连续 8 次读取失败时自动停止。子代理无法监视 PR——由父线程监视。

## GitHub stacks

拉取请求页面会显示 stack 层级位置和导航：

- **Merge stack**：合并所选 PR 及其下方的每一个打开层，同时遵守分支规则和合并队列。
- **Rebase stack**：自下而上更新远程分支，而不修改你的本地检出（可能重写历史并重启检查）。

## 议题

从侧边栏工具行打开 **Issues**，或使用命令面板中的 **Open issues**，浏览、筛选、搜索、保存视图、评论、编辑和流转 GitHub、GitLab、Azure DevOps、Forgejo、Linear 和 Jira Cloud 上的议题。

- **Linear**：在 **Settings → Source control & issues** 中连接 API 密钥，并为项目绑定一个或多个团队（支持多个 Linear 账户）。除非另行指定，agent 会在第一个绑定的团队中提交新议题。通过完整 URL 关联的议题无需绑定：任何线程（包括 No project 线程）都可以从已连接的工作区打开和修改议题，范围以你的 Linear 账户权限为限。
- **Jira Cloud**：在 **Settings → Source control & issues** 中连接你的站点（`yourteam.atlassian.net`）、账户邮箱和 [API token](https://id.atlassian.com/manage-profile/security/api-tokens)，然后绑定 Jira 项目（支持多个 Jira 站点和账户）。议题会沿其工作流的流转推进；不支持表情反应和关联的拉取请求，新议题以 Task 形式提交。在 Jira Service Management 议题上，评论是 **Internal note**，除非你在发送前切换为 **Reply to customer**，否则客户永远看不到。
- **Link to threads**：在线程旁的议题上点击 **Link to this thread**（或让 agent 调用 `link_issue`），即可在 **Linked items** 中跟踪该议题。
- 远程写入议题需要 `source-control:write` 权限范围。

## 疑难解答

- **Not authenticated**：在服务器上运行主机的 CLI 登录，然后点击 **Rescan**（对于 Bitbucket/令牌，请检查设置或服务器环境变量）。
- **GitHub verification fails**：将 `gh` 升级到 2.81.0+，或在设置中保存令牌。
- **Push fails**：请分别检查 Git SSH/HTTPS 凭据与 API 认证。
- **Fork PR badge missing**：使用 `git branch --set-upstream-to=<remote>/<branch>` 设置上游。
