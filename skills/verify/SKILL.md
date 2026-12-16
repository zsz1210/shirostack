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
- A check is safe only when it writes nothing outside the worktree or a scratch folder, changes no tracked file, connects to no host other than loopback, and touches no docker or production environment. When unsure, mark it "not run" with the reason.

## 1. Pin the target and check the gate

Take the ticket from the user or the Task records pointer, and the spec from the ticket. Find fields by meaning, not by heading: acceptance criteria with how each is verified, expected write paths, door and blast radius. If there is no acceptance criterion, or a criterion has no verification method, stop, list what is missing and send the user to [grill](../grill/SKILL.md) (or [break-down](../break-down/SKILL.md) for a ticket). Pin the base (ticket creation commit, branch point or main) and the full candidate sha (default: branch HEAD). Check that the diff is not empty. Create a clean worktree of the candidate, or use the clean one the user names; never run in the user's working tree. Run both axes unless the user names one; then mark the other axis "not requested", skip its planning and running, and record the run as partial.

Done when the ticket, spec, base, full candidate sha, changed-file list, a clean worktree and the axes to run are recorded, or what is missing is listed and you have stopped.

## 2. Plan the checks

Read [references/evidence-rules.md](references/evidence-rules.md) first. Plan only the requested axes. For each criterion, plan at least one check, one per part when it has several: start from the ticket's acceptance check and add what is needed. Write its falsifiable claim (condition and expected result), the surface it must be observed on, and whether it is safe. List the quality-baseline checks for the standards axis. Ask about every check that may be unsafe in one round of numbered questions in the format of [grill](../grill/SKILL.md), recommending "do not run".

```
Q1 - <title>: <question>
-> Recommended: do not run
```

Done when, for each requested axis, every criterion has at least one check and surface (spec axis) or the baseline checks are listed (standards axis), every check is marked safe or "not run" with a reason, and the user has answered every question.

## 3. Run the spec axis

Skip this step when the spec axis is not requested. Run each check in the worktree and record the command, observed result and expected result. Give each criterion exactly one verdict. Not run: the check is unsafe, or the user or the project's rules forbid it; give the reason. Inconclusive: the criterion needs a specific surface but evidence exists only from another surface (including when the right check was forbidden or not run), the project cannot drive the needed surface, or the result does not decide. A criterion with several parts takes its worst part's verdict: fail, then inconclusive, then not run, then pass. Plan every required check in the evidence rules. For a bug-fix criterion, run the same check on base too: red on base, green on candidate. When a test is the evidence, judge whether it asserts observable behaviour, per the evidence rules. When the criterion needs a surface the project cannot drive, mark it inconclusive and list it as a gap; do not build a harness.

Done when the spec axis is not requested, or every criterion has one verdict, every pass has a command and output summary (or a concrete observation), and every fail has repro steps, observed, expected and the sha.

## 4. Check scope and blast radius

Compare the changed files with the ticket's expected write paths. List each extra file and any behaviour the spec did not ask for. For a one-way-door ticket, or a diff outside the expected write paths, prove the one fact the whole change is safe because of, per the evidence rules, or mark it unproven. For a one-way-door ticket, add "recommend independent-model review" to the record.

Done when every extra file is explained as justified or not, and every one-way-door ticket has one safety fact proved or marked unproven.

## 5. Run the standards axis

Skip this step when the standards axis is not requested. Follow [references/standards-axis.md](references/standards-axis.md): baseline regressions, the project's conventions, and the smell baseline. Skip what tooling already enforces.

Done when the standards axis is not requested, or every baseline row has its status from the baseline file and its candidate result, every finding cites its source (file and rule, or smell name and snippet), and no judgement finding is must-fix.

## 6. Write the record and hand back

Classify the findings with [review-evidence](../review-evidence/SKILL.md). Write the record in the format of [references/record-format.md](references/record-format.md), with one verdict per axis and the Mode; never merge the axes into one score. Hand back by the record's overall rule. Any fail: hand the must-fix list back to the executor. Inconclusive and no fail: the user decides. Partial: name the axis that still has to run before ship. Self-check: report its verdicts and say an independent rerun in a fresh session is needed before ship. Only a Mode verification run with both axes passing: tell the user the next step is ship.

Done when the record exists and names the full candidate sha and the Mode, the two axes have separate verdicts (or "not requested"), every must-fix has complete evidence, and the reply lists the record path and the verdicts.
