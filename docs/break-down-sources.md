# break-down sources

> Design history: this file records the design rationale and history of break-down. Current rules live in [skills/break-down/SKILL.md](../skills/break-down/SKILL.md); if the two differ, the skill wins.

For human maintainers: this records where the method in [break-down](../skills/break-down/SKILL.md) comes from and why it is written the way it is. Agents do not read it.

1. Vertical slices (tracer bullets) instead of horizontal layers; Blocked by on each ticket; show the list to the user before publishing; prefactoring first; the expand-contract exception for wide refactors; each ticket should fit in one fresh context window. The cautionary case: 26 tickets split by layer, about three quarters of which turned out to be rework.
   Source: Matt Pocock, `skills/engineering/to-tickets/SKILL.md` and `docs/engineering/to-tickets.md` (github.com/mattpocock/skills, commit 8497ce4).
2. Task graph, frontier, and a context pointer to the spec instead of a copy.
   Source: Matt Pocock, `skills/engineering/implement-spec/SKILL.md`.
3. The split of work between spec and tickets, and keeping file paths out of the spec.
   Source: Matt Pocock, `skills/engineering/to-spec/SKILL.md`.
4. The phrase "vertical slice".
   Source: Matt Pocock, `skills/engineering/tdd/SKILL.md`, line 33.
5. Each unit ends with a check, and the next unit starts only after it passes.
   Source: pstack, `principle-sequence-verifiable-units` (commit 67f6abc).
6. Split into units that land independently, most uncertain first, scaffolding and verification before features, parallel only at seams.
   Source: pstack, `figure-it-out`, Phase B.
7. A plan carries a dependency graph: which units are independent, which wait on which, and which files each touches; each unit has its own evidence.
   Source: pstack, `poteto-mode/playbooks/multi-phase-plan.md` and `poteto-mode/playbooks/feature.md` (throughput checkpoints).
8. Parallel tasks need disjoint write paths; overlap means serialize.
   Source: pstack, `separate-before-serializing-shared-state`.
9. A planned broken middle. Mentioned once in the wide-changes reference as the exception, not the default.
   Source: pstack, `principle-outcome-oriented-execution`.
10. Format and conventions: [write-skill](../skills/write-skill/SKILL.md), [grill](../skills/grill/SKILL.md), [setup-project](../skills/setup-project/SKILL.md) and its [outputs.md](../skills/setup-project/references/outputs.md), [setup-project-sources.md](setup-project-sources.md).
11. A read-only look at a brownfield project's hand-made breakdown table (with "dependency" and "suggested order" columns) and a free-form proposal that a person had split into three tickets.

Not borrowed: Matt Pocock's `wayfinder` (a map of decision tickets) belongs to a different stage.

## Decisions

- **Why user-invoked.** Before approval it asks the user a round of questions about granularity and dependencies, and it writes files. That matches grill and setup-project, and Pocock's `to-tickets` is user-invoked too. Nothing calls it automatically today; switch to model-invoked when such a caller exists.
- **Vertical slices.** Each ticket runs through every layer and is verifiable alone: one reviewable change with its own checks. When the whole spec is one verifiable unit, it stays one ticket. Splitting by layer is the failure in source item 1.
- **Dependencies.** Blocked by only when a ticket truly blocks another. Tickets that can run at the same time need disjoint write paths, compared per file, or they get an extra edge. Folder-level comparison was tried in trial A on a repo where most work touches the same few folders: every ticket got chained to the one before it and splitting bought no parallel work. Numbering puts blockers first. A fully linear chain is simpler but loses parallel work.
- **Acceptance flows down.** Spec criteria are numbered (A1, A2, …), each ticket lists the ones it owns, and slice-level criteria are marked `[derived: reason]` and may not add scope. The index holds a coverage table. Criteria only the whole spec can show go to the last real slice; a separate final ticket exists only when that check needs work of its own. Trial A's separate integration ticket changed no code and pushed the count to 5 tickets against 1 to 2 made by people. Pasting the whole spec into every ticket was rejected: executors read too much and cannot tell what each ticket owns.
- **The gate is acceptance criteria only.** Without a criterion and a way to verify it, nothing can be checked, so the skill stops and sends the user to grill. Goal, scope, write paths and risk are used when the spec has them and inferred per ticket when it does not; inferred values are marked and confirmed in the question round. Trial A showed that stopping on missing write paths or risk blocks proposals that are otherwise fine, while inferring them silently is a guess the user never sees.
- **Already-built specs stop and ask.** In trial A and B, both runs found the behavior already in main. Writing tickets for finished work wastes the user's review, so the skill states what exists and where, and asks before writing anything.
- **Merge small overlap-only tickets.** After fixes 1 to 4, trial A3 still produced 5 tickets against 1 to 2 made by people. Per-file comparison freed 01 and 02 to start in parallel, but the small display-name ticket and two others were chained only by shared files, so the split added review units without adding parallel work. The user chose (2026-12-14) to merge a small ticket into the one it shares files with.
- **Risk per ticket.** Each ticket records its door and blast radius, so a docs ticket and a migration ticket are not treated alike. Spec-level risk is the highest of its tickets. One-way doors are called out in the question round.
- **Index plus one file per ticket**, at the project's Task records pointer, so each ticket's status and delivery stay separate. When the pointer is "none", the first round asks, as grill does. When the project creates tickets through a tool, the approved list goes to that tool.
- **Handoff, not dispatch.** The reply lists paths and the frontier. Dispatching belongs to the implementation and coordination layer.
- **No check script in v1.** The output checks are shell one-liners for now. Following write-skill step 3, a script is written once the same check is needed a second time.
- **Wide-changes reference included.** Renames and shared type changes are common in typed multi-language projects, so expand-contract ships in v1 (about 20 lines).
- **grill unchanged.** grill does not name break-down as its next step yet; it was just merged, and this is a soft dependency, which gets no explicit pointer (Matt Pocock, `.agents/adr/0001-explicit-setup-pointer-only-for-hard-dependencies.md`; see [setup-project-sources.md](setup-project-sources.md) item 3). Revisit after the trial run if users skip the step.
- **Templates untouched.** How projects using a task-contract tool map tickets onto their own records belongs in `docs/templates/`, in a separate change after the trial run.
- **No lead bot.** The rules live in the skill, so any session can run it. A coordinating bot is worth proposing only after break-down has been accepted on at least two real specs and handing tickets to executors has become weekly manual work.

## Terminology

| Term | Status |
| --- | --- |
| vertical slice, tracer bullet, ticket, dependency, blast radius, one-way / two-way door, prefactoring, expand-contract (parallel change), coverage table (requirements traceability matrix) | Established terms |
| frontier (tickets that can start now) | Borrowed from Pocock; a graph term, not common in software work |
| a ticket fits in one fresh context window | Pocock's rule of thumb, not a standard |
| break down as a stage name, "Done when", the `[derived: …]` marker, the `<spec-slug>/index.md` folder layout | Our own coinage |

## Changes after the third-party review (2026-12-17)

- **Single ticket still checked (M03).** Step 2 sent one verifiable unit straight to step 4, skipping step 3, where the ticket is built and checked. Now only slicing and the dependency graph are skipped.
- **Index for every spec (M03).** Step 1 numbered criteria "in the index only", the reference allowed leaving the index out for one ticket, and steps 5 and 6 needed it. The index is now written for every spec, since it holds the criterion numbers, the coverage table and the Done box.
- **Reference split (M09).** `ticket-format.md` was 82 lines, over the 40-line reference limit. It is now a short entry file (location rules) linking [ticket-checks.md](../skills/break-down/references/ticket-checks.md), [ticket-index.md](../skills/break-down/references/ticket-index.md) and [ticket-file.md](../skills/break-down/references/ticket-file.md); no rule was dropped.

## Changes after the bead-sort trial retro (2026-12-17, user decision)

Source: the retrospective of the shirostack end-to-end trial on a small web game (`20261217-retro.md` in the trial's task folder). Event ids are that retro's.

- **Done rule (C6; E29, E30).** The index's Done box had no rule for when it may be ticked. A delegate ticked ticket 04 on an inconclusive verify, and ticket 07 while its ship note listed two open must-fix findings, each "for the user" with no record of the user's decision. [ticket-index.md](../skills/break-down/references/ticket-index.md) now defines Done: the latest verify record says ready for ship and no ship note lists an open must-fix, or the ticket file has `User decision: <date> <who>: <what>`. The user decided that a user-reserved decision is signed by the user, or by a delegate the project's AGENTS.md authorizes (`Decision delegate: <who>: <scope>`), and then the line says `(delegated by <user>, AGENTS.md)`. The check is verify's [check-records.mjs](../skills/verify/scripts/check-records.mjs); see [verify-sources.md](verify-sources.md) for why it lives there. The retro notes a false positive: tickets 01 and 06, closed by the delegate's own runs, also go red; that is intended and costs one decision line each.
- **Open spec questions table (C1).** The index gets a table of verify's Spec questions items with their status (open, sent to grill, decided), filled by the change that adds the verify record, so a spec gap found at verify is not lost in a record nobody rereads.
- **Frontier owner (E32, one-off).** Frontier was written once and still said "01" after all tickets were done. Whoever ticks a row now rewrites Frontier in the same change.

## Changes after the independent review of the retro fixes (2026-12-17, user decisions)

- **Who may sign.** A review of the first version showed that any name passed as the user's and that a delegate prefix matched another delegate. The user decided that AGENTS.md names the user on a `Decision owner:` line and each delegate on a `Decision delegate: <name>: <scope>` line, matched exactly; setup-project writes both in its managed block. The Done rule also now requires Overall exactly "ready for ship", orders reruns by Run time and rerun number, and finds ship notes by their `Tickets:` line so PR-numbered notes count.
- **Index cells (second review).** The Done cell is exactly `[ ]` or `[x]`, there is one tickets table, and a blank Door falls back to the ticket's `Door:` line, else fails as one-way. A delegate's scope is documented as not machine-checked.

## Changes after the fourth independent review (2026-12-17)

- **A decision counts only in its own ticket's `## Record`.** A row could link another ticket's file and borrow its `User decision:` line, and a decision quoted in a code fence counted. The ticket template now has a `## Record` section for decision lines; the record check reads only that section of the file the row links, and the link must be `NN-<slug>.md` for the row's own number. Decision lines elsewhere in the ticket are reported and do not count.
- **Door from the Risk section.** The fallback reads only the `Door:` line under `## Risk`, outside fences, and accepts the documented "(inferred)" mark (`Door: two-way (inferred)`).
- **Rows without a trailing pipe** are read as rows; before, a ticked row written that way was skipped and escaped the Done rule.
- **One row and one file per number (fifth review).** Two rows numbered 01, or `01-demo.md` and `01-other.md` side by side, let a row reuse another ticket's verification. Both now fail, and a verify record counts only for the row whose file its `Ticket:` field names.

## Changes after the big review (2026-12-19)

- **Lightweight path.** A small, two-way, low-stakes change that writes no stored state gets one light record (gate, diff check, acceptance check) instead of an index, tickets, a fresh-session verify and a ship note; it re-escalates to the full path when it touches stored state, a public interface, auth, billing or permissions, or grows beyond its files. Defined in verify's `references/lightweight.md`. Light records sit directly in the Task records folder, which the record check never reads.
- **Stakes on the Risk line.** Each ticket states what the user loses if it fails. A stored-data ticket with low stakes keeps the four paths but skips the probe and its planted bugs.
- **Spec decisions land with the spec edit,** in the same commit; no new status word marks an edit as pending.
