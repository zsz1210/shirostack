# Record rules

Read this in step 6 with [record-format.md](record-format.md).

## Verdicts

- Each criterion appears exactly once in the spec-axis table, with exactly one verdict. A not-requested axis has no table, only its heading.
- Axis verdict: not requested when the user named only the other axis; else any fail -> fail; else any inconclusive -> inconclusive; else pass. A not-run criterion makes the axis inconclusive.
- Overall, the first that applies: any fail -> back to the executor with the must-fix list. Inconclusive -> the user decides. A partial run -> partial: never ready for ship; the not-requested axis still has to run. A self-check -> self-check passed: an independent rerun in a fresh session is needed before ship. A one-way-door ticket that changes stored data with no review or waiver line -> independent review outstanding (see [stored-state.md](stored-state.md)). Else (Mode verification, both axes pass) -> ready for ship. Only this last case goes to ship as passed verification.
- The `Overall:` line holds exactly one of these values and nothing else: ready for ship, back to the executor, the user decides, partial, self-check passed, independent review outstanding. Put any comment on the next line. A stored-state path that did not pass, or a review with must-fix, rules out ready for ship.
- For any other one-way-door ticket, add the line "Recommend independent-model review." under Scope.
- The header's `Run: <YYYY-MM-DD HH:MM>` is required: the latest record is the one with the latest Run time, then the highest `-N` rerun number. Reruns are numbered -2, -3, … (the first run has no suffix; -0 and -1 fail the check). Two records with the same Run time and rerun number make the latest ambiguous; rerun with a later time.
- Each section heading appears once. Lines inside code fences, or under a section other than the one that defines them, do not count.

## Spec questions

- List under Spec questions every point where the spec is silent, wrong, contradicts itself or describes something that cannot happen in the product (a rule that can never trigger, a criterion that fixes no size or threshold the result depends on). Number them SQ1, SQ2, … uniquely, as `- SQn: <question>`. Write "none" when there are none.
- A spec question is never a must-fix against the executor and never only a note: it goes to [grill](../../grill/SKILL.md).
- When the record is added to the repo, each item gets exactly one row in the index's Open spec questions table, with Question `<record file> SQn`, a non-empty Text and a Status (break-down's [ticket-index.md](../../break-down/references/ticket-index.md)).

## Evidence and the check script

- Put summaries in Evidence, not full logs. When the full output matters, save it in a scratch folder and give its path.
- After writing the record, run [check-records.mjs](../scripts/check-records.mjs) with node on the project root with `--records <spec folder>`. It reads only. Fix every error it reports in your own record; report the rest (index rows, ticks) in the hand-back.
