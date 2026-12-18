# Evidence rules

Read this in step 2 to plan each check, and again in steps 3 and 4 when judging a test or proving a safety fact.

## Prove it on the criterion's surface

- Command output: run the command in the worktree; record the command, exit code and the lines that show the result. Test: run and name it; it counts only when it asserts the behaviour the criterion names (see below).
- UI, CLI or API: drive it the way a user or caller would and record what you observed (screen state, printed output, response body and status).
- Side effects: check the effect itself (file written, row stored, message sent), not only the return value. For a dry run, observe what it actually skipped.
- Wrong surface: when the criterion needs a specific surface and the evidence comes only from another surface (a unit test for "the screen shows X"), the verdict is inconclusive, not pass, even when the right check was not run or forbidden and the other surface did run. The same applies when the project has no way to drive the needed surface: mark it inconclusive and list the missing surface as a gap.
- Red before green: for a bug-fix criterion, run the same check on base and on candidate. It must fail on base and pass on candidate. If it passes on base, it does not prove the fix: mark inconclusive and say so. A fix for a must-fix works the same way with the rejected candidate as base: its repro test is written before the fix, fails on the rejected candidate sha and passes on the new one; without that red run, the must-fix stays open.
- A criterion that is a measured number (performance, benchmark) is not run, with the reason "needs measurement discipline".

## What does not count

- "It compiles" or "it builds", unless the criterion is exactly that.
- The author's report, PR text or evidence file, unless you rerun what it claims. Cached output, or a result from another commit.
- A check that did not run: skipped, filtered out, zero tests collected, or exited before the assertion.
- A check that greps or matches source text shows what the code says, not what it does. Record it as a note, not as behaviour evidence.

## Does the test assert observable behaviour?

Read the test and imagine two edits:
1. Break the behaviour the criterion names. The test must go red. If it stays green, it is not evidence.
2. Change the internals without changing behaviour. The test should stay green. If it goes red, it tests implementation, not behaviour; note it.
Also reject: tautological assertions (the expected value is computed by the code under test, or asserts what the setup just wrote), and mock drift (the mock returns something the real dependency no longer does).

Break the behaviour for real, once per qualifying criterion, only when the ticket is a one-way door, or the only evidence for a criterion is a test this ticket added. Do it in a throwaway worktree under the scratch folder, as with the planted bugs of [probe-kill-set.md](probe-kill-set.md); record the edit and the red result, then delete that worktree.

## Blast radius: one safety fact

Name the one fact the change is safe because of (for example, "no caller passes null here", "the migration is reversible"). Prove it by running real code: a query, a script, a test on real data. If you cannot run it, write the fact as unproven. Listing callers with grep is not a proof.

## Stored state

Every change that writes stored state (a saved record, balance, counter, local storage, migration) has four required paths and, for a one-way door, an independent-model review: read [stored-state.md](stored-state.md).
