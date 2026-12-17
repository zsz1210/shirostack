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
- Done: the Done cell is exactly `[ ]` or `[x]`, in the index's only tickets table. Tick a row only when the ticket's latest verify record (latest Run time, then highest rerun number) has Overall exactly "ready for ship" and no ship note naming the ticket on its `Tickets:` line lists an open must-fix, or when the row's own ticket file (the `NN-<slug>.md` its Ticket link names) has a line `User decision: <YYYY-MM-DD> <who>: <what>` in its `## Record` section; decision lines elsewhere, or inside code fences, do not count. `<who>` is exactly the AGENTS.md `Decision owner:` name, or a name on a `Decision delegate: <name>: <scope>` line written as `<name> (delegated by <owner>, AGENTS.md)`; any other name fails. A delegate's scope is recorded for people; the check does not read it. Whoever ticks a row rewrites Frontier in the same change.
- One row and one ticket file per number: two rows with the same `#`, or two `NN-*.md` ticket files with the same NN, fail the check. Only verify records whose `Ticket:` field names the row's own file count for it. Door: each row's Door is `one-way` or `two-way`; when it is blank, the `Door:` line under the ticket file's `## Risk` counts (a trailing "(inferred)" is allowed), and a door known from neither fails the check (and counts as one-way).
- Open spec questions: the change that adds a verify record adds exactly one row per Spec questions item: Question `<record file> SQn`, its short text (never empty), Status `open`, `sent to grill` or `decided (<where>)`.
- Check: run verify's [check-records.mjs](../../verify/scripts/check-records.mjs) with node on the project root with `--records <this folder>` before committing; it must exit 0. A project may add it to its gate.
