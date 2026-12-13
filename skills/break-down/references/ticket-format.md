# Ticket format

Read this in step 3 for the checks and in step 5 for the file formats.

## Checks (step 3)

Run every check on the draft before asking the user. Fix the draft until all pass.

1. Coverage: every spec criterion number appears in the Covers of at least one ticket, and every ticket covers at least one criterion.
2. Derived criteria: every `[derived: <reason>]` has a reason, adds no scope, and contradicts nothing on the spec's out-of-scope list.
3. Whole-spec criteria: a criterion that only the whole spec can show goes to the last real slice, which runs its check. Add a separate final ticket only when that check needs work of its own, such as a new end-to-end fixture.
4. Graph: every Blocked by names an existing ticket, and the graph has no cycle.
5. Order: the numbering is a valid execution order; a blocking ticket always has a lower number.
6. Write paths: list files, not folders. For any two tickets with no dependency path between them, no file appears in both. Two tickets that only share a folder do not conflict. When a file is shared, add an edge and mark it as a write-path edge, not a real blocker.
7. Merge small overlap-only tickets: when two tickets are chained only by a write-path edge (neither truly blocks the other) and one of them is small, merge them into one ticket, then renumber and recheck. A ticket is small when it is a narrow, mechanical change, such as a display-name fix or a data-table edit. Offer each merge in the question round.
8. Checks: every ticket has at least one acceptance check that is a command or a concrete observation.

## Location

Write one folder per spec, `<spec-slug>/`, under the Task records location. When there is only one ticket, the index may be left out. Write in the language of the spec. Put no code snippets or line numbers in any file; they go stale. The one exception is a decisive type or state-machine shape.

## index.md

```markdown
# <spec title>: tickets

Spec: <path to the spec>

| # | Ticket | Blocked by | Door | Done |
| --- | --- | --- | --- | --- |
| 01 | [<title>](01-<slug>.md) | none | two-way | [ ] |

## Dependency graph

<text list or Mermaid graph of the Blocked by edges>

## Coverage

| Criterion | Tickets |
| --- | --- |
| A1: <short text> | 01, 03 |

## Frontier

<tickets with no open Blocked by>
```

When the spec has no criterion numbers, the Coverage table is where A1, A2, … are assigned. Give each number its short text there.

## NN-slug.md

`NN` is the two-digit ticket number, blocking tickets first.

```markdown
# NN - <title>

Spec: <path to the spec>
Status: ready

## Behavior delivered
<what a user or caller can do when this ticket lands>

## Covers
- [A2] <short text>
- [derived: <reason>] <criterion this slice needs>

## Acceptance checks
- <command from the AGENTS.md Commands table, or concrete observation steps>

## Expected write paths
- <file path>

## Blocked by
<ticket numbers, or "none". Write an edge added only because write paths overlap as "NN (write paths overlap)".>

## Risk
Door: <one-way | two-way> · Blast radius: <what breaks if this goes wrong>
```

- An acceptance check is a command or steps whose result someone else can observe. Never write a vague check such as "confirm it works".
- Mark a write path or risk you inferred because the spec lacked it with "(inferred)".
- A ticket carries enough to start from it alone and points to the spec instead of copying it.
