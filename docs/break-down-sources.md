# break-down design notes

For maintainers: where the method in [break-down](../skills/break-down/SKILL.md) comes from, and the reasons behind it that still hold. Agents do not read this file. If it differs from the skill, the skill wins.

## Sources

From [mattpocock/skills](https://github.com/mattpocock/skills), commit `8497ce4`:

- `to-tickets`: vertical slices instead of horizontal layers, Blocked by on each ticket, showing the list to the user before writing, prefactoring first, expand-contract for wide changes, and tickets that fit in one fresh context window.
- `implement-spec`: the task graph, the frontier, and a pointer to the spec instead of a copy.
- `to-spec`: what belongs in the spec and what belongs in tickets.
- `tdd`: the phrase "vertical slice".

From [pstack](https://github.com/cursor/plugins/tree/main/pstack), commit `67f6abc`:

- `principle-sequence-verifiable-units`: each unit ends with a check that passes before the next starts.
- `figure-it-out` and the `multi-phase-plan` and `feature` playbooks: units that land independently, a dependency graph, and the files each unit touches.
- `principle-separate-before-serializing-shared-state`: parallel tasks need disjoint write paths.
- `principle-outcome-oriented-execution`: a planned broken middle, kept here as a rare exception.

License notices: [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Design reasons

- **User-invoked.** It asks the user about granularity and dependencies, and it writes files.
- **Vertical slices.** Each ticket is one reviewable change with its own checks. Tickets split by layer cannot be checked until the last layer lands. A spec that is one verifiable unit stays one ticket.
- **Overlap is compared per file.** Folder-level comparison chains almost every ticket in a repo where most work touches the same few folders, so splitting buys no parallel work.
- **Small overlap-only tickets are merged.** They add review units without adding parallel work.
- **No separate integration ticket by default.** Criteria that only the whole spec can show go to the last real slice. A separate ticket that changes no code is one more review for nothing.
- **Only acceptance criteria are a hard gate.** Nothing can be checked without them. Missing write paths or risk are inferred, marked "(inferred)" and confirmed with the user, because stopping would block good specs and a silent guess would stay hidden.
- **A witness for numeric and "can happen" criteria.** It catches a target that the product can never reach before anyone builds toward it.
- **Already-built specs stop.** Tickets for finished work waste the user's review.
- **Tickets name their tests.** Named tests keep the build and fix loop short and show which test proves which criterion. A whole-suite command shows neither.
- **Continuous runs are opt-in.** Without an explicit request, the approval pause stays. With one, the report lists each decision made for the user, and one-way doors still stop the run.
- **Every spec gets an index.** It holds the criterion numbers, the coverage table and the Done boxes, also for a single ticket.
- **A strict Done rule.** A tick needs a record that is ready for ship, or a signed decision that names its kind and the exact candidate. A looser rule lets an inconclusive check or an open must-fix close a ticket unnoticed.
- **Manual checks get their own row.** The scripted part can then finish and merge without someone standing in for the person who has to look.
- **Spec questions have a table.** A gap found during verification would otherwise stay in a record nobody rereads.
- **Handoff, not dispatch.** Running the tickets belongs to the implementation step.

## Terms

Established: vertical slice, tracer bullet, blast radius, one-way and two-way door, prefactoring, expand-contract, coverage table. Borrowed from Matt Pocock: frontier, and the context-window rule of thumb. Our own: break-down as a stage name, "Done when", the `[derived: ...]` marker, review rows (`NNR`) and the folder layout.
