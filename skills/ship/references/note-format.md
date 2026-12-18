# Draft format

Read this in step 5.

## Location and file name

Write one file, `NN-ship-<short sha>.md`, in the spec folder of its tickets under the Task records location, or in the scratch folder the user names. `NN` is the ticket number or the PR number. The Head line's `Tickets:` field is required: it lists every ticket number in the change as two-digit numbers (`Tickets: 01, 03`). The record check finds notes only through it and fails a note whose field is missing, empty, invalid or written anywhere but the Head line. If there is no Task records location and the user named nothing, ask once in the first round. If the project requires records to be created through a tool, hand the content to that tool instead of writing the file. Never paste the draft into the PR.

## Format

```markdown
## Merge risk
Head: <full sha> · Tickets: <NN, NN> · Verify records: <per ticket: NN <path> (<verification | self-check>, candidate <short sha>, current | current, record-only commits: <shas> | stale)> | NN: no verification record

**Door:** one-way | two-way
<reason, with file or command evidence; the ticket's planned door, if different>

**Blast radius:** <what breaks if this is wrong>
Safety fact: <fact> — proved (<command, result>) | unproven (<why>)

**Rollback:** <how to undo; how to confirm after merge>; lost after rollback: <what> | none

**Before merge:**
- verified: <tickets whose record is current, Mode verification, with Overall "ready for ship"> | none
- verify NN: <self-check | partial | stale | spec axis <verdict>, standards axis <verdict>> | no verification record: run verify first
- independent verification outstanding: <tickets with only a self-check: rerun verify in a fresh session> | none
- not verified: <inconclusive and not-run criteria> | none
- open must-fix: <list> | none
- open spec questions: <record SQn, short text, status word copied from the index at Head> | none (write an item the index at Head has no row for as `<record> SQn is missing from the index`)
- independent-model review (one-way door only): recorded (<record>) | waived by the user (<record>) | outstanding: not ready to merge | recommended
```

- The section is 15 lines at most, counting only non-blank lines; blank lines do not count. Each field has at most 2 sentences. For a stale record, put the changed files on the "not verified" line.
- Every ticket in the change appears once in the Verify records line. Write one "verify NN" line for each ticket whose record is failing, missing, stale, partial or a self-check; when that would pass 15 lines, group tickets by state on one line ("stale: 02, 05").
- A self-check is labelled self-check and never counted under "verified".
- On "open spec questions", a status word given for an item (`open`, `sent to grill`, `decided`) is the index's word for that row at Head, copied, never paraphrased: a `sent to grill` row is not "open". An item may go without a status word. The record check compares the words with the index at the note's commit.
- "open must-fix" is exactly `none`, or the findings; a sentence starting with "none", or items under `none`, count as open.
- Keep headings and field names in English; write the content in the language of the PR.
- Put summaries and evidence file paths, not full logs.
- When the PR has a template, the section goes under the template; never replace the template or the author's description.
