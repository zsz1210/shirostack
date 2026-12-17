# Permission preflight

Read this in step 1, before planning. The runner's permissions live outside the project and the skill, so find out what is refused before planning any check around it.

## Try each throwaway operation

In the scratch folder, try once each operation a verify run uses, and undo it:

1. Create and remove a throwaway worktree of the candidate (`git worktree add` / `remove`), or a local clone.
2. Write and delete a file in the scratch folder.
3. Run `git status` and stage a scratch file inside the throwaway worktree or clone (its own git metadata counts as scratch).
4. Start the project's local server or test runner bound to loopback, with any config kept in scratch, then stop it.
5. Any other operation the ticket's acceptance checks obviously need (a browser runner, a build into scratch).

Record each as allowed or refused, with the refusal text.

## The script

[scripts/preflight.mjs](../scripts/preflight.mjs) tries operations 1 to 4 in a throwaway folder and undoes them: `node <verify skill>/scripts/preflight.mjs <repo> --rev <candidate> --scratch <scratch folder> [--server "<loopback server command>"] [--check "<name>=<command>"]...`. It prints one line per operation, `<operation>: allowed` or `<operation>: refused: <text>`, and a summary line, and exits 1 when any operation is refused. `--read-only` creates nothing: it tries only reading the candidate through git and loopback, reports every write operation as refused (not tried) and exits 0. Add operation 5 with `--check`. Paste its summary line into the record header and every refused line into step 2's questions.

- Before dispatch: whoever starts an unattended verify or feedback run runs the script first, with the runner's real permission set, and does not dispatch while a needed operation is refused: fix the permission list first, or run with the user present. The script sees refusals of the process it runs in (sandbox, file system, network); a runner that approves each command separately must also allow the commands that `--verbose` prints.
- The skill runs it again in step 1.

## When something is refused

- List every refused operation as a question in step 2's single round, before any check is planned around it: "Q - <operation> refused: grant it for this run, or mark the checks that need it not run?" Recommend granting it when the check is safe.
- Never work around a refusal by doing the operation in the candidate worktree or the user's working tree. Staging or editing in the candidate worktree is never allowed.
- A check that still cannot run is "not run", with the refused operation as its reason.

## Read-only run

When the runner may only read (every write, worktree and server operation is refused, or the user asks for a read-only review), do not stop. Write `Runner: read-only run` in the record header, plan only checks that read (reading code and tests, `git show`, `git diff`), and mark the rest not run with the reason "read-only run".

A read-only run is exempt from three things the steps otherwise require: the clean worktree (read the candidate through git), writing the record file, and running the record check. Instead, the reply holds the full record text and says it is neither saved nor checked; whoever saves it runs the record check then.
