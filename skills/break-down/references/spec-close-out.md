# Spec close-out and owner review

Read this with [ticket-index.md](ticket-index.md) when the last implementing row is ticked, and when a review row or an Open spec questions row is written.

## Blocking levels

- Hard block: a one-way door. Only the Decision owner signs the independent review waiver ([stored-state.md](../../verify/references/stored-state.md)); pushing, deploying and destructive operations stay the user's. The record check fails these.
- Contradiction: records that disagree, such as a `decided (<where>)` naming a file that does not exist, a row still `sent to grill` that the spec already answers, or a ship note whose status word differs from the index. The record check fails these.
- Advisory: unfinished but reversible work, such as a `sent to grill` row after the last implementing tick, a review row the owner has not confirmed, or a pending Owner review item. The record check prints `advisory:` lines and still exits 0. These never block a tick, a merge or the next round.

## Spec close-out

- Trigger: the last implementing row (not a review row) is ticked. Frontier may say `spec close-out: grill on <n> rows`; it is a hint, not a condition.
- One grill amendment answers every `sent to grill` row and every undecided `spec OQn`. The change that edits the spec sets each answered row to `decided (spec amendment <date> Qn)` and writes `answers: <record> SQn` in the amendment note ([grill](../../grill/SKILL.md), step 6).
- A delegate may run it in a fresh session and answer every reversible question by its `Recommended:` answer.
- A question that needs the user's taste or judgement (a look, a sound, reopening a rejected design) still gets the recommended, reversible answer. Write it as `decided (advisory: owner review, <YYYY-MM-DD>)` and add it to Owner review. If the owner disagrees later, another amendment changes it.
- Only a one-way-door question waits for the owner, written `sent to grill (owner: <why>)`. A question waiting on someone outside (legal, a device test) is written the same way. Both are reported as advisory.
- An owner who closes with a known open question writes `decided (owner accepts as open, <YYYY-MM-DD>)`.
- The close-out never blocks a review row's tick, a merge or the next round.

## Owner review (advisory)

The last section of `index.md` lists what the Decision owner should look at after the round: advisory decisions, review rows, and any call that needed their taste. Pending items are reported as advisory and never fail the check.

```markdown
## Owner review (advisory)
- <row or item>: <what to look at> · <evidence path> · status: pending | reviewed <YYYY-MM-DD>
```

## Review rows

- Only the Decision owner signs `- Manual check: <YYYY-MM-DD> <Decision owner>: <result>`, with the evidence path; that line records that the owner confirmed it.
- A delegate may write `- Manual check (advisory): <YYYY-MM-DD> <delegate>: <notes>` with the evidence path. It is an observation, not the owner's confirmation, and it does not tick the row by itself.
- An unticked review row does not hold the spec open; list it in Frontier and in Owner review. A ticked review row with only advisory lines is reported as advisory until the owner signs. A plain `Manual check:` line signed by anyone but the owner fails the check.
