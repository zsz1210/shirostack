# Stored state

Read this in step 2 when the change writes stored state (a saved record, balance, counter, local storage, a file, a migration), and again in steps 4 and 6.

## Required paths

Plan and run all four for every change that writes stored state. Run each on the surface where the state is stored or shown. If that surface cannot be driven, the criterion is inconclusive; name the path not checked.

1. Prior state survives: start from existing stored data, run the write, and confirm the prior data is kept, not overwritten, reset or zeroed.
2. Fail then retry: a failed first attempt, then a successful retry. The final stored state and the shown result match one clean success.
3. Failed read then write: make the read of existing data fail (throw, unreadable, unavailable), then trigger a write. The unread stored value must be unchanged.
4. Second writer: two instances on one store (two tabs, processes or clients). The second one writes between the first one's read and its write. Nothing the spec promises may be lost. When the store has a single writer by design (a lock, a queue), prove that fact by a run instead.

When the ticket names a stored-data probe (break-down's [ticket-checks.md](../../break-down/references/ticket-checks.md), check 10), rerun it at the candidate with its seed and N, plus its injected `getItem`, `setItem` and lock failures; it is the evidence for "failed read then write" and "second writer", named in their Check cells. A probe that injects no failure does not count for them.

Before the first independent review, the implementer plants the bugs in [probe-kill-set.md](probe-kill-set.md) one at a time as throwaway patches (the default 7 for a read-merge-write storage layer); the probe must fail on each, print the seed and run number, and have the three probe properties there. The results table goes in the ticket's Record. Read that table: a planted bug that survives, unmarked `n/a` or `allowed by`, means the probe does not count for the two paths. The kill set never replaces the independent review below.

A path that loses data is a fail on the criterion it touches, with the loss named; without a criterion to hang it on, it is a must-fix finding in scope.

## Record rows

Under `## Stored state: <what is stored>`, write a `Path | Check | Result` table with exactly one row per path, Path exactly as named: `prior state survives`, `fail then retry`, `failed read then write`, `second writer`. Check names what you ran; Result starts with pass, fail, inconclusive or not run. Ready for ship needs all four to pass. When the change writes no stored state, write `## Stored state: none` and no table or probe list; "none" with rows under it fails the check and is read as stored data.

## Independent-model review (one-way door)

A one-way-door ticket that changes stored data (persisted state, saves, migrations) is ready for ship only when the record has one of these lines under Scope:

```
Independent review: <YYYY-MM-DD> · Reviewer: <model> (<family>) · Implementer: <family> · Verifier: <family> · Candidate: <sha the review read> · Must-fix: <none | list> · Report: <path>
Independent review waived: <YYYY-MM-DD> <user>: <reason>
```

- Every field of the review line is required, Report included. The reviewer's model family differs from both the implementer's and the verifier's. The review reads the diff at the record's candidate, and its Candidate field names that sha; a review of another sha does not count for this one.
- Only the user may waive it: `<user>` is exactly the name on the AGENTS.md `Decision owner:` line. A delegate never signs a waiver.
- Write one of the two lines, never both.
- Ask the user for the report or the waiver in step 2's round. With neither when you write the record, Overall is "independent review outstanding".
- A review that lists must-fix makes Overall "back to the executor", with those findings under Findings.
- Convergence: at most 3 review rounds with must-fix. From round 4 on, the review covers only the diff since the last reviewed candidate plus the stored-data probe's result; any must-fix still left goes to the Decision owner, who alone may accept a known limitation or stop the loop (a delegate never does). Record the round number on the review line's Report.
