# Record format

Read this in step 6.

## Location and file name

Write one file per run, `NN-verify-<short sha>.md`, next to the ticket file under the Task records location. `NN` is the ticket number. A rerun on a new sha is a new file; keep failed records so the rework trail stays visible. Never tick the ticket or the index. If the project requires records to be created through a tool, hand the approved content to that tool instead of writing the file. Keep the template's headings and verdict words in English; write the content in the language of the ticket.

## Format

```markdown
# NN - <title>: verification <short sha>

Ticket: <path> · Spec: <path> · Base: <sha> · Candidate: <full sha>
Mode: verification | self-check · Worktree clean at start: yes | no (<what>)

## Spec axis: pass | fail | inconclusive
| Criterion | Check | Verdict | Evidence |

## Scope
<extra files and unrequested behaviour, or "none">; door/blast radius: <proved fact | unproven>

## Standards axis: pass | fail | inconclusive
| Baseline check | Baseline status | Candidate | Verdict |
<convention findings, smell findings>

## Findings
<level per review-evidence; each must-fix with its evidence>

## Not run
<check, reason>
```

- Each criterion appears exactly once in the spec-axis table, with exactly one verdict.
- Axis verdict: any fail -> fail; else any inconclusive -> inconclusive; else pass. A not-run criterion makes the axis inconclusive.
- Overall: both axes pass -> ready for ship. Any fail -> back to the executor with the must-fix list. Inconclusive and no fail -> the user decides.
- For a one-way-door ticket, add the line "Recommend independent-model review." under Scope.
- Put summaries in Evidence, not full logs. When the full output matters, save it in a scratch folder and give its path.
