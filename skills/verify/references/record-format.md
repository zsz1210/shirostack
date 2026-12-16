# Record format

Read this in step 6.

## Location and file name

Write one file per run, `NN-verify-<short sha>-<mode>.md` (`<mode>` is `verification` or `self-check`), next to the ticket file under the Task records location. `NN` is the ticket number. When a file of that name already exists, add `-2`, `-3` and so on (`01-verify-4422f24-verification-2.md`); never overwrite an earlier record, and keep failed ones so the rework trail stays visible. Never tick the ticket or the index. If the project requires records to be created through a tool, hand the approved content to that tool instead of writing the file. Keep the template's headings and verdict words in English; write the content in the language of the ticket.

## Format

```markdown
# NN - <title>: <verification | self-check> <short sha>

Ticket: <path> · Spec: <path> · Base: <sha> · Candidate: <full sha>
Mode: verification | self-check · Run: <YYYY-MM-DD HH:MM> · Axes: both | partial (<axis> not requested) · Worktree clean at start: yes | no (<what>)

## Spec axis: pass | fail | inconclusive | not requested
| Criterion | Check | Verdict | Evidence |

## Scope
<extra files and unrequested behaviour, or "none">; door/blast radius: <proved fact | unproven>

## Standards axis: pass | fail | inconclusive | not requested
| Baseline check | Baseline status | Candidate | Verdict |
<convention findings, smell findings>

## Findings
<level per review-evidence; each must-fix with its evidence>

## Not run
<check, reason>
```

- Each criterion appears exactly once in the spec-axis table, with exactly one verdict. A not-requested axis has no table, only its heading.
- Axis verdict: not requested when the user named only the other axis; else any fail -> fail; else any inconclusive -> inconclusive; else pass. A not-run criterion makes the axis inconclusive.
- Overall: any fail -> back to the executor with the must-fix list. Else inconclusive -> the user decides. Else a partial run -> partial: never ready for ship; the not-requested axis still has to run, in this or a later run. Else a self-check -> self-check passed: an independent rerun in a fresh session is needed before ship. Else (Mode verification, both axes pass) -> ready for ship. Only this last case goes to ship as passed verification.
- For a one-way-door ticket, add the line "Recommend independent-model review." under Scope.
- Put summaries in Evidence, not full logs. When the full output matters, save it in a scratch folder and give its path.
