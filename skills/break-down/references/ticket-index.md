# index.md

Read this in step 5. Write it for every spec, including a single ticket. When the spec has no criterion numbers, the Coverage table is where A1, A2, … are assigned, each with its short text.
```markdown
# <spec title>: tickets

Spec: <path to the spec>
Record format: 3
Base: <sha the round starts from> · Candidate: <full sha of the current candidate, or none yet> · Implemented: <tickets and scope in the candidate, or none>
Self-check: <records and their Overall, or none> · Independent review: <reviewer, reviewed sha and result, or none> · Superseded: <earlier specs or candidates this round replaces, or none>

| # | Ticket | Blocked by | Door | Done |
| --- | --- | --- | --- | --- |
| 01 | [<title>](01-<slug>.md) | none | two-way | [ ] |
| 01R | [<manual check> review](01R-<slug>.md) | 01 | two-way | [ ] |

## Dependency graph
<text list or Mermaid graph of the Blocked by edges, or "none" for a single ticket>

## Coverage

| Criterion | Tickets |
| --- | --- |
| A1: <short text> | 01, 03 |
## Frontier
<tickets with no open Blocked by>
## Open spec questions

| Question | Text | Status |
| --- | --- | --- |
```

## Rules for whoever updates the index later
- Done: the Done cell is exactly `[ ]` or `[x]`, in the index's only tickets table. Tick a row only when the ticket's applicable verify record has Overall exactly "ready for ship" and no ship note about its candidate (naming the ticket on its `Tickets:` line) lists an open must-fix, or when `User decision:` lines for that candidate in the `## Record` of the row's own ticket file (outside code fences) cover what it lacks: verify's [record-rules.md](../../verify/references/record-rules.md), Decisions. Whoever ticks a row rewrites Frontier in the same change; Frontier is never "none" while any row, review rows included, is unticked.
- One row and one ticket file per number: never two rows with the same `#`, or two `NN-*.md` ticket files with the same NN. Only verify records whose `Ticket:` field names the row's own file count for it. Door: each row's Door is `one-way` or `two-way`; when it is blank, the `Door:` line under the ticket file's `## Risk` counts (a trailing "(inferred)" is allowed), and a door known from neither is an error to fix (until then it counts as one-way).
- Open spec questions: the change that adds a verify record adds exactly one row per Spec questions item: Question `<record file> SQn`, its short text (never empty), Status `open`, `sent to grill`, `sent to grill (owner: <why>)` or `decided (<where>)`. Each item's `Recommended:` answer goes in Text. Before the last implementing row is ticked, no row is still `open`. A `spec OQn` answered by an `answer-sq` decision in a ticket's Record has a row `spec OQn` citing that ticket, e.g. `decided (09 Record)`. A decision that changes what the spec says lands in the same commit as that spec edit; no row waits for one. A `.md` path inside `decided (<where>)` must exist, from the repo root or this folder. After the last implementing row is ticked, the spec close-out in [spec-close-out.md](spec-close-out.md) closes the remaining `sent to grill` rows; that file also holds the blocking levels and the `## Owner review (advisory)` section that ends the index.
- Review rows: every named manual check (a person looks at a screenshot, a picture, a device) is its own row `NNR` linking `NNR-<slug>.md`, e.g. `06R - AC10 selection screenshot review`: Blocked by NN, Door two-way. Ticket NN's acceptance names only its scripted checks, so it reaches ready for ship and merges first; a ticket file whose Acceptance checks hold a `Manual check:` line must be a review row. Who signs a review row, with the evidence path (a scratch folder outside `/tmp` and the repo): [spec-close-out.md](spec-close-out.md), Review rows.
- Close-out, in this order for every ticket: (1) verify writes its record; (2) when Overall is "the user decides", the `User decision:` lines go into the ticket's Record; (3) one record commit adds the record, the decision lines, the Open spec questions rows for its Spec questions, the tick and Frontier, and, when the ticket is the last one fixing a feedback item, `Fixed: <commit>; unconfirmed` on that item in the feedback record; (4) [ship](../../ship/SKILL.md) runs on that record commit. Nothing but these records changes after the verified candidate; the diff from the candidate to the record commit shows it.
- Round status: the lines under Record format say where the round stands; update them whenever the candidate, its checks or its reviews change, and list open decisions in the Open spec questions table. They are a summary for the next reader, never evidence: a tick still follows the Done rule. An older index without them is read as it stands.
- Check: before committing, read this folder against these rules and verify's [record-rules.md](../../verify/references/record-rules.md); fix every error, and report what is still owed as advisory ([spec-close-out.md](spec-close-out.md), Blocking levels). The line `Record format: 3` (under Spec) says which version of these rules the folder's records follow. Write it in every new index; never add it to an old folder without bringing its records to this format, and keep reading an older folder by the rules of its own format while work goes on in it. Once every row is ticked, a later record commit may add `Frozen: <YYYY-MM-DD>` under it: the folder is closed history, a newer format does not apply to it, and a correction goes in a new dated note.
