# Record rules

Read this in step 6 with [record-format.md](record-format.md).

## Verdicts

- Each criterion appears exactly once in the spec-axis table, with exactly one verdict. A not-requested axis has no table, only its heading.
- Axis verdict: not requested when the user named only the other axis; else any fail -> fail; else any inconclusive -> inconclusive; else pass. A not-run criterion makes the axis inconclusive.
- Overall, the first that applies: any fail -> back to the executor with the must-fix list. Inconclusive -> the user decides. A partial run -> partial: never ready for ship; the not-requested axis still has to run. A self-check -> self-check passed: an independent rerun in a fresh session is needed before ship. A one-way-door ticket that changes stored data with no review or waiver line -> independent review outstanding (see [stored-state.md](stored-state.md)). Else (Mode verification, both axes pass) -> ready for ship. Only this last case goes to ship as passed verification.
- The `Overall:` line holds exactly one of the values above (the list in [record-format.md](record-format.md)) and nothing else; put any comment on the next line. A stored-state path that did not pass, or a review with must-fix, rules out ready for ship; so does an earlier record's review must-fix on the same candidate, until a new review of it lists none.
- For any other one-way-door ticket, add the line "Recommend independent-model review." under Scope.
- The header's `Run: <YYYY-MM-DD HH:MM>` is required: of one candidate's records, the latest is the one with the latest Run time, then the highest `-N` rerun number. Reruns are numbered -2, -3, … (the first run has no suffix; -0 and -1 fail the check). Two records with the same Run time and rerun number make the latest ambiguous; rerun with a later time.
- Each section heading appears once. Lines inside code fences, or under a section other than the one that defines them, do not count.

## Decisions

- Done reads one applicable record per ticket: the newest candidate's latest Mode verification record. Without `--head` that is the latest record's candidate, and verifying an older candidate again after a newer one is stale; with `--head` it is the newest verified candidate in head's history. A decision never replaces that record.
- A ticket's `## Record` holds `- User decision: <YYYY-MM-DD> <who>: <kind>[ <candidate sha>]: <what>`, one kind per line, covering only that candidate. The check reads every such line, whether or not its row is ticked:
  - `answer-sq`: answers a spec question, and names no sha (`answer-sq: <what>`). It covers nothing in the Done rule.
  - `accept-candidate <sha>`: accepts an inconclusive record (Overall "the user decides"). The Decision owner, or a delegate granted it on a two-way door.
  - `accept-limitation <sha>`: accepts a fail, or a must-fix in a record's review or in a ship note about that candidate, as a known limitation. It covers the candidate as a whole, including a must-fix a later note adds, so sign it after reading them all. The Decision owner only.
  - `waive-review <sha>`: accepts an independent review that is missing or read another sha; it never clears a must-fix a review of that candidate found. The Decision owner only.
- No decision covers a partial run, a self-check, a missing axis or an unrecorded stored-state path: rerun verify.
- A delegate signs `<name> (delegated by <owner>, AGENTS.md)`, only the kinds its line grants (`Decision delegate: <name>: <answer-sq, accept-candidate> until <YYYY-MM-DD>`), on or before that date, in a fresh session, never the one that implemented the candidate.

## Manual checks

- A named manual check that break-down gave its own review row (`NNR`) is outside this ticket: do not plan or judge it, and do not mark the criterion inconclusive for it. A manual check still inside the ticket's acceptance is not run by verify (only the Decision owner signs it); record it as not run and say it belongs in a review row.

## Spec questions

- List under Spec questions every point where the spec is silent, wrong, contradicts itself or describes something that cannot happen in the product (a rule that can never trigger, a criterion that fixes no size or threshold the result depends on). Read the executor's Record too: a line saying a spec property holds or fails "as expected" where the spec does not say what to expect is a spec question. Number them SQ1, SQ2, … uniquely, as `- SQn: <question> · Recommended: <answer and why>`, so the user or a delegate can accept the recommendation instead of the executor inventing a reading. Write "none" when there are none.
- A spec question is never a must-fix against the executor and never only a note: it goes to [grill](../../grill/SKILL.md).
- When the record is added to the repo, each item gets exactly one row in the index's Open spec questions table, with Question `<record file> SQn`, a non-empty Text and a Status (break-down's [ticket-index.md](../../break-down/references/ticket-index.md)).

## Evidence and the check script

- Put summaries in Evidence, not full logs. When the full output matters, save it in a scratch folder and give its path.
- After writing the record, run [check-records.mjs](../scripts/check-records.mjs) with node on the project root with `--records <spec folder>`. It reads only. Fix every error it reports in your own record; report the rest (index rows, ticks) in the hand-back.
- `check-records.mjs` is a structural sanity check against accidental omissions (a missing record, field, row or decision line), not an adversarial security boundary: records edited on purpose to satisfy it will pass, so the Decision owner still reads what they sign.
