# Ticket checks

Read this in step 3. Run every check on the draft before asking the user, also when there is only one ticket. Fix the draft until all pass.

1. Coverage: every spec criterion number appears in the Covers of at least one ticket, and every ticket covers at least one criterion.
2. Derived criteria: every `[derived: <reason>]` has a reason, adds no scope, and contradicts nothing on the spec's out-of-scope list.
3. Whole-spec criteria: a criterion that only the whole spec can show goes to the last real slice, which runs its check. Add a separate final ticket only when that check needs work of its own, such as a new end-to-end fixture.
4. Graph: every Blocked by names an existing ticket, and the graph has no cycle.
5. Order: the numbering is a valid execution order; a blocking ticket always has a lower number.
6. Write paths: list files, not folders. For any two tickets with no dependency path between them, no file appears in both. Two tickets that only share a folder do not conflict. When a file is shared, add an edge and mark it as a write-path edge, not a real blocker.
7. Merge small overlap-only tickets: when two tickets are chained only by a write-path edge (neither truly blocks the other) and one of them is small, merge them into one ticket, then renumber and recheck. A ticket is small when it is a narrow, mechanical change, such as a display-name fix or a data-table edit. Offer each merge in the question round.
8. Checks: every ticket has at least one acceptance check that is a command or a concrete observation.
9. Manual checks: every check a person must perform (look at a screenshot, a picture, a device) is the only kind of check in its own review row `NNR`, Blocked by the ticket NN that builds it, Door two-way, signed only by the Decision owner. Ticket NN keeps only its scripted checks, so its verify can reach ready for ship without a stand-in.
10. Stored data: a ticket that writes stored state has an acceptance check the implementer runs before the independent review: a seeded random probe with at least two store instances on one storage (one for a single-writer server store), random user actions and reloads, and injected failures of every storage call (`getItem`, `setItem`, the lock request), asserting the spec's promises (nothing promised is lost, an unread value is unchanged, unknown data is kept, a key that must never be written is not) over N runs. The ticket names the injected failures, the seed and N; a probe of the happy path alone does not count.
11. Name searches: a check that searches for names gives the exact pattern and the file scope ("the level-format fields `seed`, `misplacedRatio` in `src/levels/level-*.ts`"), never a bare word over whole folders, where an earlier ticket's identifiers can collide. The criterion in Covers and the check name the same surface ("5 undos shown" is checked on screen, not by a hook report).
12. Preflight checks: an acceptance check that needs an operation beyond the gate and verify's base preflight (staging a file in a scratch clone, a browser runner) adds a line `Preflight check: <command>` to the ticket, with the command the agent will type, so the preflight before dispatch tries it with `--check` against the runner's tool rules.

With a single ticket, checks 4 to 7 pass trivially: it has Blocked by "none" and no other ticket to share files with.
