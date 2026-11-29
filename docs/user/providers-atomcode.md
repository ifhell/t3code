# AtomCode

Run [AtomCode](https://atomgit.com/atomgit_atomcode/atomcode) in T3 Code using the provider configuration of your server machine. Requires **AtomCode 5.2.9+** (verified against 5.2.9; it serves ACP over stdio).

## Set up and update

1. Install AtomCode on the server machine:
   ```bash
   npm install -g @atomgit.com/atomcode
   ```
2. Sign in and pick a model on that machine — either `atomcode login` (AtomGit CodingPlan) or a provider in `~/.atomcode/config.toml`. AtomCode lists no models until one is configured.
3. Enable **AtomCode** in **Settings → Providers** and refresh (set **Binary path** if `atomcode` isn't on `PATH`).

All AtomCode instances on a machine share its `~/.atomcode` config (`ATOMCODE_HOME` relocates it).

- **Updates**: click **Update now** in **Settings → Providers** for npm installs (`atomcode upgrade`). AtomCode's own auto-updater may replace the binary between launches.
- **Windows**: the npm distribution ships x64 only.

## Models

- **Default** uses the model AtomCode's own config selects; AtomCode lists no models to T3 Code, so pick another model by adding it as a custom model (the ids `atomcode` itself knows, e.g. `AtomGit-glm5.3-flash`).
- **Effort**: AtomCode's reasoning effort (`off`/`high`/`max`) is exposed on the model options.

## Permission modes

| Mode                  | Behavior                                                                               |
| --------------------- | -------------------------------------------------------------------------------------- |
| **Supervised**        | AtomCode's Build mode: asks before what its kernel escalates, and T3 Code asks on top. |
| **Auto-accept edits** | AtomCode's Accept Edits mode; remaining prompts reach you.                             |
| **Full access**       | AtomCode's Bypass mode: every tool call runs without asking.                           |

- Session modes ride AtomCode's standard ACP modes; changing modes applies to the session AtomCode keeps.
- Sessions resume over ACP (`session/load`), so reopened threads replay their history.

## Limitations

- **Not supported**: T3 Code text generation (titles, commit messages, PR descriptions, branch names) — pick another provider for those.
- AtomCode's built-in slash commands (`/compact`, `/worktree`, …) are its own; T3 Code does not proxy them.
