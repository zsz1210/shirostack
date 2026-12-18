# Lightweight path

Read this when a change may be small and reversible: a comment, docs, a small fix that stores nothing. It replaces the spec folder, the tickets, the fresh-session verify and the ship note with one record, the gate and a diff check.

## Who may take it

Every one of these holds, settled before work starts (break-down step 2, or the user directly):

- Two-way door: reverting the commit restores the previous state ([merge-risk.md](../../ship/references/merge-risk.md)).
- Low stakes: if it fails, the user loses nothing a revert does not give back.
- It writes no stored state, changes no public interface or data format, and touches no auth, billing or permissions.
- It changes only the files it names up front, a handful at most.

## The record

One file, `<YYYYMMDD>-light-<slug>.md`, directly in the Task records folder, or in the PR description when the project keeps no task records:

```markdown
# Light: <the outcome, in one line>
Files: <the files it may change> · Door: two-way · Stakes: <what the user loses if it fails>
Candidate: <full sha> · Base: <sha> · Gate: <the AGENTS.md gate command>: pass | fail
Diff: <files changed in base..candidate>; within Files: yes | no
Check: <the acceptance check, its command or observation, and the result>
```

- Done when the gate passes at the candidate, the diff stays within Files and the check passes.
- The session that made the change may write and check it: no fresh-session verify, independent review, probe, spec close-out or ship note. The record check reads only spec folders, so it skips this file, and a Task records folder that holds only light records passes it.
- Merge risk is the record itself, with a revert of the candidate's commits as the rollback.

## Re-escalate

Stop and take the full path (grill, break-down, verify, ship) as soon as the change touches stored state, a public interface or data format, auth, billing or permissions, or grows beyond its Files. Write why at the end of the record and keep it.
