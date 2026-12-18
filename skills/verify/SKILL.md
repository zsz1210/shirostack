---
name: verify
description: "Verify one finished ticket against its spec at an exact commit: run every acceptance criterion, check standards, and write a verification record."
disable-model-invocation: true
---

# verify

Prove, at one exact commit, that a finished ticket meets its spec (spec axis) and did not lower the project's standards (standards axis). Report the two axes separately.

- Read-only. Never fix code, edit the ticket, index or spec, tick any box, merge or dispatch. The only file you write in the project is the record in step 6; put repro scripts, logs and throwaway worktrees in a scratch folder outside it.
- Read the project's AGENTS.md managed block for Commands, Quality baseline, Glossary, ADRs, Conventions and Task records. If Task records is "none", ask the user in the first round and record the answer.
- If this session wrote the change, record the run as "self-check", not "verification", and tell the user to rerun in a fresh session. A self-check never goes to ship as passed verification, even when both axes pass.
- A check is safe only when it writes nothing outside the worktree or a scratch folder, changes no tracked file, connects to no host other than loopback, and touches no docker or production environment. A throwaway worktree's or clone's own git metadata (its index, refs and `.git/worktrees/<name>/`) counts as scratch. Never stage, commit or edit in the candidate worktree; do that in a throwaway clone or worktree. When unsure, mark it "not run" with the reason.

## 1. Pin the target and check the gate

Take the ticket from the user or the Task records pointer, and the spec from the ticket. Find fields by meaning, not by heading: acceptance criteria with how each is verified, expected write paths, door and blast radius. If there is no acceptance criterion, or a criterion has no verification method, stop, list what is missing and send the user to [grill](../grill/SKILL.md) (or [break-down](../break-down/SKILL.md) for a ticket). Pin the base (ticket creation commit, branch point or main) and the full candidate sha (default: branch HEAD). Check that the diff is not empty. Run the permission preflight in [references/preflight.md](references/preflight.md) with its script, `scripts/preflight.mjs`, and keep its output for the record. Create a clean worktree of the candidate, or use the clean one the user names; never run in the user's working tree. In a read-only run, create nothing and read the candidate through git instead. Run both axes unless the user names one; then mark the other axis "not requested", skip its planning and running, and record the run as partial.

Done when the ticket, spec, base, full candidate sha, changed-file list, a clean worktree (or "read-only run"), the axes to run and each preflight operation as allowed or refused (or "read-only run") are recorded, or what is missing is listed and you have stopped.

## 2. Plan the checks

Read [references/evidence-rules.md](references/evidence-rules.md) first. Plan only the requested axes. For each criterion, plan at least one check, one per part when it has several: start from the ticket's acceptance check and add what is needed. Write its falsifiable claim (condition and expected result), the surface it must be observed on, and whether it is safe. When the change writes stored state, plan the four paths in [references/stored-state.md](references/stored-state.md). List the quality-baseline checks for the standards axis. Ask about every check that may be unsafe, every operation the preflight found refused, and (one-way door changing stored data) the independent review report or the user's waiver, in one round of numbered questions in the format of [grill](../grill/SKILL.md), recommending "do not run" for unsafe checks.

```
Q1 - <title>: <question>
-> Recommended: do not run
```

Done when, for each requested axis, every criterion has at least one check and surface (spec axis) or the baseline checks are listed (standards axis), every check is marked safe or "not run" with a reason, and the user has answered every question.

## 3. Run the spec axis

Skip this step when the spec axis is not requested. Run each check in the worktree and record the command, observed result and expected result. Give each criterion exactly one verdict. Not run: the check is unsafe, or the user or the project's rules forbid it; give the reason. Inconclusive: the criterion needs a specific surface but evidence exists only from another surface (including when the right check was forbidden or not run), the project cannot drive the needed surface, or the result does not decide. A criterion with several parts takes its worst part's verdict: fail, then inconclusive, then not run, then pass. Plan every required check in the evidence rules. For a bug-fix criterion, run the same check on base too: red on base, green on candidate. When a test is the evidence, judge whether it asserts observable behaviour, per the evidence rules. When the criterion needs a surface the project cannot drive, mark it inconclusive and list it as a gap; do not build a harness.

Done when the spec axis is not requested, or every criterion has one verdict, every pass has a command and output summary (or a concrete observation), and every fail has repro steps, observed, expected and the sha.

## 4. Check scope and blast radius

Compare the changed files with the ticket's expected write paths. List each extra file and any behaviour the spec did not ask for. For a one-way-door ticket, or a diff outside the expected write paths, prove the one fact the whole change is safe because of, per the evidence rules, or mark it unproven. For a one-way-door ticket that changes stored data, record the independent-model review or the user's waiver per [references/stored-state.md](references/stored-state.md); for any other one-way door, add "recommend independent-model review" to the record.

Done when every extra file is explained as justified or not, every one-way-door ticket has one safety fact proved or marked unproven, and every one-way door changing stored data has a review line, a waiver line, or Overall "independent review outstanding".

## 5. Run the standards axis

Skip this step when the standards axis is not requested. Follow [references/standards-axis.md](references/standards-axis.md): baseline regressions, the project's conventions, and the smell baseline. Skip what tooling already enforces.

Done when the standards axis is not requested, or every baseline row has its status from the baseline file and its candidate result, every finding cites its source (file and rule, or smell name and snippet), and no judgement finding is must-fix.

## 6. Write the record and hand back

Classify the findings with [review-evidence](../review-evidence/SKILL.md). Write the record in the format of [references/record-format.md](references/record-format.md) and the rules of [references/record-rules.md](references/record-rules.md), with one verdict per axis, the Mode, the Spec questions and the Overall line; never merge the axes into one score. Run the record check named there. In a read-only run, write no file and run no record check: put the full record text in the reply and say it is neither saved nor checked. Hand back by Overall. Back to the executor: the must-fix list. The user decides: say that ticking the ticket now needs a `User decision: … accept-candidate <sha>: …` line in the ticket, signed by the Decision owner or a delegate AGENTS.md grants that kind ([references/record-rules.md](references/record-rules.md), Decisions); only the owner accepts a fail or a must-fix (`accept-limitation <sha>`). Partial: name the axis still to run. Self-check: an independent rerun in a fresh session is needed. Independent review outstanding: ask the user for the review or a waiver. Ready for ship: the next step is ship; ticking still follows the whole Done rule in that file (no ship note with an open must-fix). List every Spec questions item as "for grill", to be copied into the index's Open spec questions table with the record. Whoever closes the ticket follows the close-out order in break-down's [ticket-index.md](../break-down/references/ticket-index.md): record, decision lines, one record commit with the index rows and the tick, then ship on that commit.

Done when the record names the full candidate sha and the Mode, the two axes have separate verdicts (or "not requested"), every must-fix has complete evidence, and the reply lists the verdicts, Overall and the spec questions; and either the record file exists, its path is in the reply and the record check reports no error in it, or (read-only run) the reply holds the full record text marked as neither saved nor checked.
