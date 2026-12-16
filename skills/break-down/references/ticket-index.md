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
```

When the spec has no criterion numbers, the Coverage table is where A1, A2, … are assigned. Give each number its short text there.
