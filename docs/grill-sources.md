# Grill sources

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
