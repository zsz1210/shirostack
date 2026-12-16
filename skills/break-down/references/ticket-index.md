# index.md

Read this in step 5. Write it for every spec, including a single ticket.

```markdown
# <spec title>: tickets

Spec: <path to the spec>

| # | Ticket | Blocked by | Door | Done |
| --- | --- | --- | --- | --- |
| 01 | [<title>](01-<slug>.md) | none | two-way | [ ] |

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

When the spec has no criterion numbers, the Coverage table is where A1, A2, … are assigned. Give each number its short text there.

## Rules for whoever updates the index later

- Done: tick a row only when the ticket's latest verify record has Overall "ready for ship" and no ship note for it lists an open must-fix, or when the ticket file has a line `User decision: <YYYY-MM-DD> <who>: <what>`. A decision the skills reserve for the user is signed by the user, or by a delegate the project's AGENTS.md authorizes with a line `Decision delegate: <who>: <scope>`; the delegate then signs as `<who> (delegated by <user>, AGENTS.md)`. Whoever ticks a row rewrites Frontier in the same change.
- Open spec questions: the change that adds a verify record adds one row per Spec questions item: Question `<record file> SQn`, its short text, Status `open`, `sent to grill` or `decided (<where>)`.
- Check: run verify's [check-records.mjs](../../verify/scripts/check-records.mjs) with node on the project root with `--records <this folder>` before committing; it must exit 0. A project may add it to its gate.
