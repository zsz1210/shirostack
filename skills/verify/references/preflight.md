# Permission preflight

Read this in step 1, before planning. The runner's permissions live outside the project and the skill, so find out what is refused before planning any check around it.

## Try each throwaway operation

In the scratch folder, try once each operation a verify run uses, and undo it:

1. Create and remove a throwaway worktree of the candidate (`git worktree add` / `remove`), or a local clone.
2. Write and delete a file in the scratch folder.
3. Run `git status` and stage a scratch file inside the throwaway worktree or clone (its own git metadata counts as scratch).
4. Start the project's local server or test runner bound to loopback, with the AGENTS.md `preflight-server` row (its setup first) and any config kept in scratch, then stop it.
5. Any other operation the ticket's acceptance checks obviously need (a browser runner, a build into scratch).

Record each as allowed or refused, with the refusal text.

## The script

[scripts/preflight.mjs](../scripts/preflight.mjs) tries operations 1 to 4 in a throwaway folder and undoes them: `node <verify skill>/scripts/preflight.mjs <repo> --rev <candidate> --scratch <scratch folder> [<the preflight-server row's --setup and --server>] [--check "<name>=<command>"]... [<the runner's tool rules>]`. It prints a summary line and one line per operation: `allowed`; `refused (session): no allow rule for <command>` or `denied by <rule>` (the runner's tool rules); `refused (permission): <text>` (EACCES, EPERM, sandbox); `refused (environment): <text>` (it started and failed: a missing module, a taken port); `refused: <text>` (not tried); or `needs approval: <command>`. It exits 1 when any operation is refused. `--read-only` creates nothing and skips the session check: it tries only reading the candidate through git and loopback, reports every write operation as refused (not tried) and exits 0. Add operation 5 with `--check`, and every ticket's `Preflight check:` line too. Paste its summary line into the record header and every refused line into step 2's questions.

- Server: `--setup` runs in the throwaway worktree before `--server` and each `--check`, which run there too; `<free>` in the server becomes a free loopback port; every `npx` runs as `npx --no-install`, so a missing package fails instead of reaching the registry. `refused (environment)` is fixed in the setup or the `preflight-server` row, not by granting permissions. A project whose dependencies cannot be linked (native modules built for one path) runs the server check in the candidate worktree and says so.
- Session rules: the script's own process cannot see a runner that approves each command separately, so pass that runner's real rules: `--allowed-tools "<rules>"` and `--disallowed-tools "<rules>"` exactly as the runner gets them, or `--settings <file>`, plus `--permission-mode` when it sets one. Each command the agent types is checked: worktree add and remove, `git add` in the throwaway worktree, `cp -R`, with `--also clone,archive,sed-i` those copy and edit commands, the setup, the server and each `--check`. A rule allows only the typed command: `Bash(node:*)` allows `node probe.mjs`, not what the probe runs, and `git -C <dir> add` does not match `Bash(git add:*)`. Without rules the summary says `session allowlist not checked`, which is not a pass. With someone present to answer prompts, add `--human-present`: a missing rule prints `needs approval` and the dispatcher decides. The rules are judged before each operation runs: one the session refuses or would ask about is reported and never run here, and a refused setup holds back the server and checks.
- One role: `--only <operations>` tries just the base operations a role needs, e.g. `--only git-read` for a reviewer that only reads the candidate; `--setup`, `--server`, `--check` and `--also` are tried whenever given.
- Before dispatch: whoever starts an unattended verify or feedback run runs the script first, with the runner's real permission set and tool rules, and does not dispatch while a needed operation is refused: fix the rules or the setup first, or run with the user present.
- The skill runs it again in step 1.

## When something is refused

- List every refused operation as a question in step 2's single round, before any check is planned around it: "Q - <operation> refused: grant it for this run, or mark the checks that need it not run?" Recommend granting it when the check is safe.
- Never work around a refusal by doing the operation in the candidate worktree or the user's working tree. Staging or editing in the candidate worktree is never allowed.
- A check that still cannot run is "not run", with the refused operation as its reason.

## Read-only run

When the runner may only read (every write, worktree and server operation is refused, or the user asks for a read-only review), do not stop. Write `Runner: read-only run` in the record header, plan only checks that read (reading code and tests, `git show`, `git diff`), and mark the rest not run with the reason "read-only run".

A read-only run is exempt from three things the steps otherwise require: the clean worktree (read the candidate through git), writing the record file, and running the record check. Instead, the reply holds the full record text and says it is neither saved nor checked; whoever saves it runs the record check then.
