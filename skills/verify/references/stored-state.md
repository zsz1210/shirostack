# Stored state

Read this in step 2 when the change writes stored state (a saved record, balance, counter, local storage, a file, a migration), and again in steps 4 and 6.

## Stakes

First ask what the user loses if this fails, and take the answer from the ticket's Risk line when it has one. Stakes are low when the loss is small and easy to redo, such as two UI preferences that fall back to their defaults; when in doubt, they are not low. Low stakes keep the door and the four paths below, run as quick checks on the real surface, but drop the stored-data probe and its planted bugs; for a one-way door, recommend in step 2's round that the Decision owner waive the independent review, with the stakes as the reason.

## Required paths

Plan and run all four for every change that writes stored state. Run each on the surface where the state is stored or shown. If that surface cannot be driven, the criterion is inconclusive; name the path not checked.

1. Prior state survives: start from existing stored data, run the write, and confirm the prior data is kept, not overwritten, reset or zeroed.
2. Fail then retry: a failed first attempt, then a successful retry. The final stored state and the shown result match one clean success.
3. Failed read then write: make the read of existing data fail (throw, unreadable, unavailable), then trigger a write. The unread stored value must be unchanged.
4. Second writer: two instances on one store (two tabs, processes or clients). The second one writes between the first one's read and its write. Nothing the spec promises may be lost. When the store has a single writer by design (a lock, a queue), prove that fact by a run instead.

When the ticket names a stored-data probe (break-down's [ticket-checks.md](../../break-down/references/ticket-checks.md), check 10), rerun it at the candidate with its seed, N and injected read, write and lock failures; it is the evidence for "failed read then write" and "second writer", named in their Check cells. A probe that injects no failure does not count for them, nor does one whose planted-bug table in the ticket's Record ([probe-kill-set.md](probe-kill-set.md)) has a survivor not marked `n/a` or `allowed by`.

A path that loses data is a fail on the criterion it touches, with the loss named; without a criterion to hang it on, it is a must-fix finding in scope.

## Record rows

Under `## Stored state: <what is stored>`, write a `Path | Check | Result` table with exactly one row per path, Path exactly as named: `prior state survives`, `fail then retry`, `failed read then write`, `second writer`. Check names what you ran; Result starts with pass, fail, inconclusive or not run. Ready for ship needs all four to pass. When the change writes no stored state, write `## Stored state: none` and no table or probe list; "none" with rows under it fails the check and is read as stored data.

## Independent-model review (one-way door)

A one-way-door ticket that changes stored data (persisted state, saves, migrations) is ready for ship only when the record has one of these lines under Scope:

```
Independent review: <YYYY-MM-DD> · Reviewer: <model> (<family>) · Implementer: <family> · Verifier: <family> · Candidate: <sha the review read> · Must-fix: <none | list, each tagged code, spec or probe> · Report: <path>
Independent review waived: <YYYY-MM-DD> <user>: <reason>
```

- Every field of the review line is required, Report included. The reviewer's model family differs from both the implementer's and the verifier's. The review reads the diff at the record's candidate, and its Candidate field names that sha; a review of another sha does not count for this one.
- Only the user may waive it: `<user>` is exactly the name on the AGENTS.md `Decision owner:` line. A delegate never signs a waiver. Write one of the two lines, never both.
- Ask the user for the report or the waiver in step 2's round. With neither when you write the record, Overall is "independent review outstanding".
- A review that lists must-fix makes Overall "back to the executor", with those findings under Findings. A later record of the same candidate keeps them open until a new review of it lists none or the Decision owner signs `accept-limitation`; a waiver or a record without a review does not clear them.
- Convergence: the reviewer tags each must-fix `code` (the candidate breaks a promise of the spec), `spec` (the promise itself is contradictory, impossible or unclear) or `probe` (the probe or a test is wrong). Stop before the next fix round, and take it to the Decision owner, when any must-fix is tagged `spec`, a promise that failed in an earlier round fails again, or the fix needs new stored state or a relaxed assertion. Each fix starts with a repro test that fails on the rejected candidate ([evidence-rules.md](evidence-rules.md), Red before green).
- Round cap (stated only here; a spec's acceptance criteria state outcomes, never a cap): every round after round 3 requires explicit owner authorization, noted in the ticket's Record; a delegate never gives it. Such a round reviews only the diff since the last reviewed candidate plus the probe's result. The Decision owner alone may accept a known limitation or stop the loop. Record the round number on the review line's Report.
