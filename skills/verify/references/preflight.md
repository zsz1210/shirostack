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

## When something is refused

- List every refused operation as a question in step 2's single round, before any check is planned around it: "Q - <operation> refused: grant it for this run, or mark the checks that need it not run?" Recommend granting it when the check is safe.
- Never work around a refusal by doing the operation in the candidate worktree or the user's working tree. Staging or editing in the candidate worktree is never allowed.
- A check that still cannot run is "not run", with the refused operation as its reason.

## Read-only run

When the runner may only read (every write, worktree and server operation is refused, or the user asks for a read-only review), do not stop. Write `Runner: read-only run` in the record header, plan only checks that read (reading code and tests, `git show`, `git diff`), and mark the rest not run with the reason "read-only run". If the runner cannot write the record file either, put the record's full text in the reply for the user to save.
