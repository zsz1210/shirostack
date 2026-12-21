# Record format

Read this in step 6, with [record-rules.md](record-rules.md) for the verdict rules.

## Location and file name
Write one file per run, `NN-verify-<short sha>-<mode>.md` (`<short sha>` begins the Candidate sha; `<mode>` is its Mode, `verification` or `self-check`; a name that disagrees with either is invalid), next to the ticket file under the Task records location. `NN` is the ticket number. When a file of that name already exists, add `-2`, `-3` and so on (`01-verify-4422f24-verification-2.md`); never overwrite an earlier record, and keep failed ones so the rework trail stays visible. Never tick the ticket or the index. When tickets are verified on the same candidate sha, write the gate evidence they share (commands, standards axis, stored-state checks, review) once and point to it from the other tickets' records; each ticket's record still holds its own spec-axis verdict and Overall. If the project requires records to be created through a tool, hand the approved content to that tool instead of writing the file. Keep the template's headings and verdict words in English; write the content in the language of the ticket.

## Format

```markdown
# NN - <title>: <verification | self-check> <short sha>

Ticket: <path to the ticket file the index row links> · Spec: <path> · Base: <sha> · Candidate: <full sha>
Mode: verification | self-check · Run: <YYYY-MM-DD HH:MM> · Axes: both | partial (<axis> not requested) · Worktree clean at start: yes | no (<what>) · Runner: full | read-only run

## Spec axis: pass | fail | inconclusive | not requested
| Criterion | Check | Verdict | Evidence |

## Stored state: none | <what is stored>
| Path | Check | Result |

## Scope
<extra files and unrequested behaviour, or "none">; door/blast radius: <proved fact | unproven>
<Independent review: ... | Independent review waived: ... | Recommend independent-model review.>

## Standards axis: pass | fail | inconclusive | not requested
| Baseline check | Baseline status | Candidate | Verdict |
<convention findings, smell findings>

## Spec questions
- SQ1: <where the spec is silent, wrong or unreachable; the evidence> · Recommended: <answer and why> | none

## Findings
<level per review-evidence; each must-fix with its evidence and a tag: code, spec or probe (stored-state.md, Convergence)>

## Not run
<check, reason>
Overall: <ready for ship | back to the executor | the user decides | partial | self-check passed | independent review outstanding>
```
