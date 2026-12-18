# Grill sources

> Design history: this file records the design rationale and history of grill. Current rules live in [skills/grill/SKILL.md](../skills/grill/SKILL.md); if the two differ, the skill wins.

For human maintainers: this records where the method in [grill](../skills/grill/SKILL.md) comes from and why it is written the way it is. Agents do not read it.

1. Work a design tree in rounds: ask the whole frontier at once, each question with a recommended answer.
   Source: Matt Pocock, `grilling` (github.com/mattpocock/skills).
2. Sharpen terms against a glossary, record resolved terms, and write ADRs sparingly (hard to reverse, surprising without context, real trade-off).
   Source: Matt Pocock, `domain-modeling` (github.com/mattpocock/skills).
3. Restate the user's goal in your own words and get confirmation before closing.
   Source: pstack, `in-your-own-words`, by Lauren Tan.

## Why the skill is generic

Earlier versions of grill named Workkeel, its commands and its task contract fields. The skill now produces a spec and writes it where the project's AGENTS.md or CLAUDE.md says, so it works in projects without Workkeel. Projects that use Workkeel paste [templates/workkeel-agents-snippet.md](templates/workkeel-agents-snippet.md) into their AGENTS.md; the template maps the old behavior onto the generic skill, with creation through the Workkeel task flow taking the place of writing a spec file.

## Change: the skill now writes the spec

The old grill only drafted: after approval, the spec came into existence when Workkeel created the task. The generic skill has no task system to rely on, so after the user approves the draft it writes the spec where the project says specs go. The approval gate is unchanged: nothing is written before the user approves.

## Why it is user-invoked

The interview spends the user's time, so only the user should start it, and no other skill calls it. To make it model-invoked, remove `disable-model-invocation: true` and rewrite the description as trigger situations.

## Change after the bead-sort trial retro (2026-12-17)

- **Approved status (E3, one-off).** The approved spec in the trial still said `Status: draft`, and feedback later reasoned from that word. grill now sets the approved status (`approved`, or the project's own word) when it writes the spec. Source: the trial retro `20261217-retro.md`, event E3.

## Changes after the big review (2026-12-19)

Source: the stabilization review of b7017fb (Codex and Claude, `shirostack-big-review-20261219`). In the bead-sort trial (R4), a settings store holding two booleans took six Codex review rounds and two owner interruptions; 5 of the 9 must-fix findings in reviews 1 to 5 came from earlier fixes, and the round cap was copied into the spec's AC8, the driver and a test, which read it three ways.
- **Stakes beside the door.** Decision 6 now asks what the user loses if the change fails, so a low-stakes store does not get the full stored-data ceremony only because it is one-way.
- **Conflicting-history table.** An absolute or cross-writer promise gets a small table of histories, what an observer sees after each and the action the promise requires. Two histories that look the same but need opposite actions make the promise impossible to implement, and the owner changes it before break-down instead of the reviewers finding it one round at a time.
- **Outcomes only.** Acceptance criteria state outcomes; process rules such as the review round cap live only in verify's stored-state.md.
- **Cross-model spec check** is recommended for a one-way spec with high stakes, before break-down.
- **Same commit.** A spec decision and the spec edit it implies land in one commit, so no row waits in a "spec edit pending" state.
