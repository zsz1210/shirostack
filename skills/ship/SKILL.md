---
name: ship
description: "Draft the merge-risk section of a PR description for one change at its exact head: door, blast radius, rollback, and what to check before merge."
disable-model-invocation: true
---

# ship

Draft, for one change about to merge, the merge-risk section a reviewer needs: can it be undone cheaply (door), what breaks if it is wrong (blast radius), how to roll it back, and what to check before merge.

- Read-only and draft-only. Never push, open or edit a PR, merge, or dispatch. The only files you write are the draft in step 5 and scratch files in a scratch folder outside the project.
- Read the project's AGENTS.md managed block for Task records, Conventions and ADRs, and any PR template. If Task records is "none" and the user named no folder, ask once in the first round.
- Bind every judgement to the full head sha. Author claims in the PR text or evidence files are not evidence.
- Run only checks that are safe under the rule in [verify](../verify/SKILL.md). When unsure, do not run it and mark the fact unproven.
- Before running any check, run verify's permission preflight ([preflight.md](../verify/references/preflight.md)) for the operations you need.

## 1. Pin the change

Take the PR, or base and head, from the user; with neither, use the branch point from main as base and the branch head. Record the full head sha, the changed-file list, the current PR description and any PR template. A change can hold several tickets. List every ticket in the change, and for each its spec and verify records (from the Task records pointer, or the paths the user gives). Per [references/merge-risk.md](references/merge-risk.md), pick each ticket's applicable record and compare its Candidate with head. Ship runs last in the close-out order of break-down's [ticket-index.md](../break-down/references/ticket-index.md): on the record commit that already holds the verify record, decision lines, index rows and tick.

Done when the head sha, the file list, and for every ticket its applicable verify record path with its Mode (or "no verification record") and whether it is current or stale are recorded; or the diff is empty or the sha does not exist, and you have said so and stopped.

## 2. Decide the door

Read [references/merge-risk.md](references/merge-risk.md) and run its door checklist against the diff, including the project's Conventions and ADRs. Read each ticket's planned door (its Risk line) and compare. When unsure, call it one-way and say why.

Done when the door is one-way or two-way with at least one reason backed by a file or a command result, and you have recorded whether it matches the ticket's planned door, with the reason for any mismatch.

## 3. Name the blast radius and its safety fact

Name the concrete things that break if the change is wrong: callers, stored data, screens, other readers of the same data. Cite the verify records' safety facts and their status. Without one, prove it per verify's [evidence rules](../verify/references/evidence-rules.md) within the safe-check rule, or mark it unproven. A grep listing callers is never a proof.

Done when the blast radius names concrete things and the safety fact is marked proved (command and result) or unproven (why).

## 4. Write the rollback

Say how to undo the change after merge (revert, down migration, redeploy the previous build) and how to confirm after merge that it landed as expected.

Done when the rollback names what is lost after rollback, or "none".

## 5. Draft the merge-risk section

Write the draft in the format of [references/note-format.md](references/note-format.md): one section, 15 lines at most. Show every ticket's record with its Mode. Under Before merge, summarize per ticket the two axis verdicts, the inconclusive and not-run criteria, and open must-fix findings at the levels of [review-evidence](../review-evidence/SKILL.md); link the records instead of copying them. Every ticket whose record is failing, missing, stale, partial or a self-check shows there. With no record, write "no verification record" and recommend running [verify](../verify/SKILL.md) first. Label a self-check as a self-check, never count it as passed verification, and list the independent fresh-session verification as outstanding. For a stale record, list the commits and files since its Candidate and leave the rerun to the user. For a one-way door, state the independent-model review: recorded, waived by the user, outstanding (stored data: not ready to merge), or recommended. For open spec questions, read each record's `## Spec questions` and the index at head: list the index's rows that are not decided, with each row's status word copied from the index (`open`, `sent to grill`), never reworded, and call an item missing only when the head index has no row for it.

Done when the draft file exists, has every field of the format, names every ticket's record and Mode, is at most 15 lines, and its Head equals the full head sha.

## 6. Hand back

Reply with the draft path, the door, any mismatch with the planned door, and every ticket whose verify record is stale, missing, partial or a self-check. Tell the user that pasting the draft into the PR and merging are their decisions, and that a ticket whose note lists an open must-fix, or whose record is not ready for ship, may be ticked done only with a decision of the kind it needs for that candidate (the Decision owner's `accept-limitation <sha>` for a must-fix), per verify's [record-rules.md](../verify/references/record-rules.md) (Decisions).

Done when the reply has the draft path and the door, and the PR description, PR state, branches and working tree are unchanged.
