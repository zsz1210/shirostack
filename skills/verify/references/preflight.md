# Permission preflight

Read this in step 1, before planning. The runner's permissions live outside the project and the skill, so find out what is refused before planning any check around it.

## The script

[scripts/preflight.mjs](../scripts/preflight.mjs) tries, in a throwaway folder, each operation a verify run uses, and undoes it: reading the candidate through git, loopback, writing in scratch, `cp -R`, a throwaway worktree (`git worktree add` / `remove`), `git status` and staging inside it, the project's local server (the AGENTS.md `preflight-server` row, its setup first), and any other operation the acceptance checks need, as `--check "<name>=<command>"` (every ticket's `Preflight check:` line too):

`node <verify skill>/scripts/preflight.mjs <repo> --rev <candidate> --scratch <scratch folder> [--setup … --server …] [--check …]... [<the runner's tool rules>]`

It prints one line per operation and a summary: `allowed`; `refused (session): no allow rule for <command>` or `denied by <rule>`; `refused (permission): <text>` (EACCES, EPERM, sandbox); `refused (environment): <text>` (it started and failed: a missing module, a taken port); `refused: <text>` (not tried); or `needs approval: <command>`. It exits 1 when an operation is refused. Paste the summary line into the record header and every refused line into step 2's questions.

- Server: `--setup` runs in the throwaway worktree first, then `--server` and each `--check` run there; `<free>` becomes a free loopback port; every `npx` runs as `npx --no-install`, so a missing package fails instead of reaching the registry. Fix `refused (environment)` in the setup or the `preflight-server` row, not by granting permissions. A project whose dependencies cannot be linked runs the server check in the candidate worktree and says so.
- Session rules: the script cannot see a runner that approves each command separately, so pass that runner's real rules: `--allowed-tools "<rules>"` and `--disallowed-tools "<rules>"` exactly as the runner gets them, or `--settings <file>`, plus `--permission-mode` when it sets one. Each command the agent types is judged before it runs (deny, then ask, then allow: an ask rule wins over any allow rule or mode, and ask rules alone are checked too), each operation runs exactly the command judged, and one the session refuses or would ask about is never run here; a refused setup holds back the server and checks. A rule allows only the typed command: `Bash(node:*)` allows `node probe.mjs`, not what the probe runs, and `git -C <dir> add` does not match `Bash(git add:*)`. Without rules the summary says `session allowlist not checked`, which is not a pass. With someone present to answer prompts, add `--human-present`: a missing rule prints `needs approval` and the dispatcher decides.
- One role: `--only <operations>` tries just the base operations a role needs, e.g. `--only git-read` for a reviewer that only reads; `--setup`, `--server`, `--check` and `--also clone,archive,sed-i` are tried whenever given.
- Before dispatch: whoever starts an unattended verify or feedback run runs the script first, with the runner's real permissions and tool rules, and does not dispatch while a needed operation is refused: fix the rules or the setup, or run with the user present. The skill runs it again in step 1.

## When something is refused

- List every refused operation as a question in step 2's single round, before any check is planned around it: "Q - <operation> refused: grant it for this run, or mark the checks that need it not run?" Recommend granting it when the check is safe.
- Never work around a refusal by doing the operation in the candidate worktree or the user's working tree. Staging or editing in the candidate worktree is never allowed.
- A check that still cannot run is "not run", with the refused operation as its reason.

## Read-only run

When the runner may only read (every write, worktree and server operation is refused, or the user asks for a read-only review), do not stop. `--read-only` creates nothing and skips the session check: it tries reading the candidate through git and loopback, reports every write operation as refused (not tried) and exits 0. Write `Runner: read-only run` in the record header, plan only checks that read (reading code and tests, `git show`, `git diff`), and mark the rest not run with the reason "read-only run".

A read-only run is exempt from three things the steps otherwise require: the clean worktree (read the candidate through git), writing the record file, and running the record check. Instead, the reply holds the full record text and says it is neither saved nor checked; whoever saves it runs the record check then.
