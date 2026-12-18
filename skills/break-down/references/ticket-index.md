# index.md

Read this in step 5. Write it for every spec, including a single ticket. When the spec has no criterion numbers, the Coverage table is where A1, A2, … are assigned, each with its short text.

```markdown
# <spec title>: tickets

Spec: <path to the spec>
Record format: 3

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
- Done: the Done cell is exactly `[ ]` or `[x]`, in the index's only tickets table. Tick a row only when the ticket's applicable verify record has Overall exactly "ready for ship" and no ship note about its candidate (naming the ticket on its `Tickets:` line) lists an open must-fix, or when `User decision:` lines for that candidate in the `## Record` of the row's own ticket file cover what it lacks, by kind and signer: verify's [record-rules.md](../../verify/references/record-rules.md) (Decisions). Decision lines elsewhere, or inside code fences, do not count; `<who>` is exactly the AGENTS.md `Decision owner:` name or a delegate's marked name. Whoever ticks a row rewrites Frontier in the same change; Frontier is never "none" while any row, review rows included, is unticked.
- One row and one ticket file per number: two rows with the same `#`, or two `NN-*.md` ticket files with the same NN, fail the check. Only verify records whose `Ticket:` field names the row's own file count for it. Door: each row's Door is `one-way` or `two-way`; when it is blank, the `Door:` line under the ticket file's `## Risk` counts (a trailing "(inferred)" is allowed), and a door known from neither fails the check (and counts as one-way).
- Open spec questions: the change that adds a verify record adds exactly one row per Spec questions item: Question `<record file> SQn`, its short text (never empty), Status `open`, `sent to grill`, `sent to grill (owner: <why>)` or `decided (<where>)`. Each item's `Recommended:` answer goes in Text, so the user or a delegate can accept it. Before the last implementing row (not a review row) is ticked, no row is still `open`: each is `sent to grill` or `decided (<where>)`. A spec open question (`spec OQn`) answered in a ticket's Record has a row `spec OQn` citing that ticket, e.g. `decided (09 Record)`. A `.md` path inside `decided (<where>)` must exist, from the repo root or this folder. After the last implementing row is ticked, the remaining `sent to grill` rows are closed by the spec close-out in [spec-close-out.md](spec-close-out.md), which also holds the blocking levels and the `## Owner review (advisory)` section that ends the index.
- Review rows: every named manual check (a person looks at a screenshot, a picture, a device) is its own row `NNR` linking `NNR-<slug>.md`, e.g. `06R - AC10 selection screenshot review`: Blocked by NN, Door two-way. Ticket NN's acceptance names only its scripted checks, so it reaches ready for ship and merges first; a ticket file whose Acceptance checks hold a `Manual check:` line must be a review row. Only the Decision owner signs `- Manual check: <YYYY-MM-DD> <Decision owner>: <result>`, with the evidence path (a scratch folder outside `/tmp` and the repo). A delegate may write `- Manual check (advisory): <YYYY-MM-DD> <delegate>: <notes>` instead ([spec-close-out.md](spec-close-out.md), Review rows); a one-way review row closes only with the owner's line. A delegate never writes a plain `Manual check:` line, and a `User decision:` line replaces neither. An unticked review row does not hold the spec open.
- Close-out, in this order for every ticket: (1) verify writes its record; (2) when Overall is "the user decides", the `User decision:` lines go into the ticket's Record; (3) one record commit adds the record, the decision lines, the Open spec questions rows for its Spec questions, the tick and Frontier, and, when the ticket is the last one fixing a feedback item, `Fixed: <commit>; unconfirmed` on that item in the feedback record; (4) [ship](../../ship/SKILL.md) runs on that record commit. Nothing but these records changes after the verified candidate; `check-records.mjs --head <record commit>` checks it.
- Check: run verify's [check-records.mjs](../../verify/scripts/check-records.mjs) with node on the project root with `--records <this folder>` before committing; it must exit 0, and its `advisory:` lines say what is still owed without failing it. A project may add it to its gate. It checks a folder only when its index has the line `Record format: 3` (under Spec); a folder without it, written in an older format, is reported as "legacy, not checked" and does not fail. Write the line in every new index; never add it to an old folder without bringing its records to this format. Once every implementing row is ticked, a later record commit may add `Frozen: <YYYY-MM-DD>` under it: the check then reports the folder as frozen and never reads it again, so a newer check cannot break closed history. Never edit a frozen folder; a correction goes in a new dated note.
