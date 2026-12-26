---
name: break-down
description: "Break an approved spec into vertical-slice tickets, each with its own acceptance checks and Blocked by."
disable-model-invocation: true
---

# break-down

Turn one approved spec into tickets that an executor can start from one ticket plus the spec pointer. Do not implement or dispatch. During a continuous run, also accept the `draft` spec that grill wrote in that run; it stays `draft` until the user approves it.

- Never edit the spec or make a new product decision. When the spec is missing something, send the user back to [grill](../grill/SKILL.md).
- Read the project's AGENTS.md managed block for Commands, Glossary, ADRs, Quality baseline, Task records and Conventions. If Task records is "none", ask the user in the first round and record the answer.

## 1. Read the spec and check the gate

Take the spec path from the user or the Specs pointer. Find fields by meaning, not by heading: goal, scope in and out, acceptance criteria with how each is verified, write paths, risk. Number the acceptance criteria A1, A2, … in order. If the spec has no numbers, number them in the index only; step 5 writes the index for every spec, even with one ticket. The only hard gate is acceptance criteria: if there are none, a criterion has no verification method, or a criterion with a numeric target or a "can happen" claim has a missing or empty `Witness` (its column cell, or a `Witness: …` line for a list), stop, list what is missing and tell the user to run grill. `n/a` counts only for a criterion with neither. The gate checks only that the witness is there; whether it holds stays a judgment. Never guess a criterion or a witness. If the spec lacks goal, scope, write paths or risk, do not stop: use what it says and infer the rest per ticket in step 3.

Done when the spec is read and its criteria numbered, or the missing criteria and witnesses are listed and you have stopped.

## 2. Decide whether to split

Explore the code read-only, and use the project glossary's terms. First check whether the spec's behavior already exists in the code. If it does, stop: say what exists and where, and ask the user whether to break down only the rest, use another spec, or do nothing. Write nothing until the user answers. One verifiable unit makes one ticket: do not force a split. Still build and check that ticket in step 3; skip only the slicing and the dependency graph. Otherwise plan vertical slices, each running through every layer it touches. Put any prefactoring ticket first. When the whole change is small and two-way, its stakes are low and it writes no stored state, recommend verify's lightweight path ([lightweight.md](../verify/references/lightweight.md)) instead of tickets; if the user takes it, write nothing and hand back.

Done when the reply states "already built" with where and asks the user, or "lightweight" with the reason and the user's answer, or "1 ticket" with the reason, or "N slices" and whether there is a prefactoring ticket.

## 3. Draw slices and dependencies

For each ticket, write the title, the behavior delivered, the criteria it covers, the expected write paths (file level), Blocked by, and the door (one-way or two-way) with its blast radius and stakes (what the user loses if it fails). Write Blocked by only when the other ticket truly blocks it. When the change is mechanical and codebase-wide (a rename, a shared type change), read [references/wide-changes.md](references/wide-changes.md) first. Give every named manual check its own review row (`NNR`, per [references/ticket-index.md](references/ticket-index.md)) and keep the implementing ticket's acceptance to scripted checks; a ticket that writes stored data gets the stored-data probe unless its stakes are low (verify's [stored-state.md](../verify/references/stored-state.md), Stakes). Run the checks in [references/ticket-checks.md](references/ticket-checks.md), also for a single ticket.

Fold a criterion that only the whole spec can show into the last real slice, and merge a small ticket into one it is linked to only by shared files; add a separate final ticket only when that check needs work of its own.

Done when every criterion is covered by at least one ticket, every named manual check has its own review row, every ticket covers at least one criterion and has a runnable or observable check, the graph has no cycle, the numbering is a valid order, and tickets with no dependency path between them have disjoint write paths (compared per file) or an added edge.

## 4. Ask the user in one round

List every ticket by number with its title, Blocked by, behavior delivered, door and stakes. Mark every one-way door. Then ask in one round of numbered questions, each with your recommended answer, in the format of [grill](../grill/SKILL.md). Word each question so that "yes" accepts the recommendation. Mark every write path or risk you inferred because the spec lacked it. Ask whether the granularity is right, whether each dependency truly blocks, which tickets to merge or split, and how to handle each one-way door.

```
Q1 - <title>: <question>
-> Recommended: <answer>
```

Until the user approves, write nothing. Only when the user explicitly asks to continue without stopping, you may write the tickets using each open question's recommended answer, and the report lists every decision made this way; stop and ask when a question is a one-way door, when acceptance criteria are missing, or when the answer depends on the user's taste. Without that explicit request, this approval pause stays. During a continuous run, the requirement that the user has approved the final list does not block writing the tickets, and the report lists the decisions made this way.

Done when the user has approved the final list.

## 5. Write the tickets

Write the index (for every spec, including a single ticket) and one file per ticket in the format of [references/ticket-format.md](references/ticket-format.md), at the Task records location. If the project requires tickets to be created through a tool, hand the approved list to that tool instead of writing files.

Done when the index and every ticket exist, the coverage table is complete, and the spec file is unchanged.

## 6. Hand off

Tell the user that the project's executors implement the tickets, that a row is ticked only under the Done rule and close-out order in [references/ticket-index.md](references/ticket-index.md), and that a review row is the Decision owner's to sign. Do not dispatch any ticket.

Done when the reply lists the path of every file written and the frontier: the tickets that can start now.
