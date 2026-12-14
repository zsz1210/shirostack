# Draft format

Read this in step 5.

## Location and file name

Write one file, `NN-ship-<short sha>.md`, at the Task records location, or in the scratch folder the user names. `NN` is the ticket number or the PR number. If there is no Task records location and the user named nothing, ask once in the first round. If the project requires records to be created through a tool, hand the content to that tool instead of writing the file. Never paste the draft into the PR.

## Format

```markdown
## Merge risk
Head: <full sha> · Verify record: <path> (candidate <sha>, current | stale: <commits since>) | no verification record

**Door:** one-way | two-way
<reason, with file or command evidence; the ticket's planned door, if different>

**Blast radius:** <what breaks if this is wrong>
Safety fact: <fact> — proved (<command, result>) | unproven (<why>)

**Rollback:** <how to undo; how to confirm after merge>; lost after rollback: <what> | none

**Before merge:**
- verify: spec axis <verdict>, standards axis <verdict> | no verification record: run verify first
- not verified: <inconclusive and not-run criteria> | none
- open must-fix: <list> | none
- recommend independent-model review (one-way door only)
```

- The section is 15 lines at most, counting only non-blank lines; blank lines do not count. Each field has at most 2 sentences. For a stale record, put the changed files on the "not verified" line.
- Keep headings and field names in English; write the content in the language of the PR.
- Put summaries and evidence file paths, not full logs.
- When the PR has a template, the section goes under the template; never replace the template or the author's description.
