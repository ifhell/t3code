# DeepSeek Harness

Run [DeepSeek Harness (dsh)](https://github.com/deepseek-ai/deepseek-harness) in T3 Code via its official ACP profile. Requires **dsh 0.2.3-alpha.2+** — dsh is a developer preview whose maintainers announce breaking changes, so newer releases may need a T3 Code update.

## Set up

1. Install dsh on the server machine:
   ```bash
   npm install -g @deepseek-ai/dsh
   ```
2. Configure a model in dsh's profile config on that machine (its model list loads from the configured DeepSeek accounts).
3. Enable **DeepSeek Harness** in **Settings → Providers** and refresh (set **Binary path** if `dsh` isn't on `PATH`).

All dsh instances on a machine share its `~/.dsh` home (`DSH_HOME` relocates it). The community [`dsh-tui`](https://github.com/ccch1mneyyy/dsh-TUI) wrapper is **not** involved — T3 Code talks to dsh's own `dsh --profile acp` over ACP.

## Models

- **Default** uses the model dsh's own profile config selects. dsh's session advertises its models (per account, e.g. `["deepseek-official","deepseek-v4-pro"]`) — add one verbatim as a custom model in T3 Code to select it.
- **Effort**: dsh's reasoning effort (`off`/`low`/`high`/`max`) is exposed on the model options.

## Permission modes

dsh advertises no session modes; every approval arrives as an ACP permission request, so all four T3 Code modes work through T3 Code's own gating:

| Mode                  | Behavior                                                       |
| --------------------- | -------------------------------------------------------------- |
| **Supervised**        | Every request reaches you.                                     |
| **Auto-accept edits** | Workspace edits are approved; other requests reach you.        |
| **Auto**              | Workspace edits and reads are approved; risky calls reach you. |
| **Full access**       | Every request is approved without asking.                      |

- Sessions resume over `session/resume` (dsh advertises resume, not load), so reopened threads continue their conversation.
- dsh's plugin-bundle boot is slow (profile assembly and model listing), so the first turn on a cold machine can take a while.

## Limitations

- **Not supported**: T3 Code text generation (titles, commit messages, PR descriptions, branch names) — pick another provider for those. dsh also ships no self-update command, so update it manually (`npm install -g @deepseek-ai/dsh@latest`).
- dsh does not delete sessions over ACP; naming tasks run on T3 Code's own providers instead.
