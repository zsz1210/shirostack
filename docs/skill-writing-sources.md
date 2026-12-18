# Skill writing sources

> Design history: this file records the design rationale and history of write-skill. Current rules live in [skills/write-skill/SKILL.md](../skills/write-skill/SKILL.md); if the two differ, the skill wins.

For human maintainers: this records the rationale behind [write-skill](../skills/write-skill/SKILL.md), the 15 rules its steps come from. Agents do not read it. Translated from the shirostack skill writing guide draft (2026-12-13), which draws on Matt Pocock's skills (commit 8497ce4) and pstack (commit 67f6abc). Each rule names its source. A note in brackets marks a source changed from the draft or a source that was not checked; see "Source check" at the end.

1. A skill does one job. If existing skills can be composed to do it, do not add a new one.
   Source: Matt Pocock, `SCOPE.md`. [Not checked.]
2. The frontmatter must have `name` and `description`.
   Source: Matt Pocock, `check-frontmatter.mjs`; pstack, "Authoring or modifying a skill" (step 2).
3. Make a skill model-invoked only when the agent or another skill must invoke it on its own.
   Source: Matt Pocock, `writing-for-agents/SKILL-MECHANICS.md`, "Invocation".
4. A model-invoked description lists trigger situations, one trigger per branch.
   Source: Matt Pocock, `writing-for-agents/SKILL.md`, "Context pointers"; `SKILL-MECHANICS.md`, "Invocation".
5. A user-invoked description is a one-line summary written for a person.
   Source: Matt Pocock, `writing-for-agents/SKILL-MECHANICS.md`, "Invocation". [Changed: the draft cited `invocation.md`.]
6. The body is written as steps, and each step ends with a checkable completion condition.
   Source: Matt Pocock, `writing-for-agents/SKILL.md`, "Steps and completion criteria".
7. Keep in the body what every case needs. Move what only some cases need into `references/`.
   Source: Matt Pocock, `writing-for-agents/SKILL.md`, "Information hierarchy". [Wording: the source says "a separate file behind a pointer"; the `references/` folder is this repo's convention.]
8. Do not restate what the agent can look up in the environment (commands, paths, config). Write down only what looking cannot reveal: unwritten conventions, the reason for a choice, a gotcha.
   Source: Matt Pocock, `writing-for-agents/SKILL.md`, "Pruning". [Wording: added the source's exception for what looking cannot reveal.]
9. Do not hardcode a specific tool. Put project-specific details in project config or a seed template. Write a "run setup" pointer only for a hard dependency, where output is wrong without the config.
   Source: Matt Pocock, ADR 0001 (hard vs soft dependencies). [Wording: the ADR is about when to add the setup pointer; keeping tool details in per-repo config follows from the setup it describes.]
10. Personal preferences go in the project's AGENTS.md or CLAUDE.md.
    Source: Matt Pocock, `SCOPE.md`. [Not checked.]
11. When a skill uses another skill, say how to invoke it and do not copy its content.
    Source: Matt Pocock, `invocation.md` [not checked]; pstack, "Authoring or modifying a skill" ("Delegate to other skills by path. Don't restate.").
12. When the same rule is written a second time, turn it into a lint, type, test or script.
    Source: pstack, `principle-encode-lessons-in-structure`, `no-prose`, `reflect`. [Not checked.]
13. Delete sentences that do not change behavior. When in doubt, delete.
    Source: Matt Pocock, `writing-for-agents/SKILL.md`, "Pruning" (no-ops); pstack, "Authoring or modifying a skill" ("When in doubt, delete."). [Changed: the draft gave no file names.]
14. One instruction per sentence, condition first, one name for one thing.
    Source: pstack, `technical-writing`. [Not checked.]
15. After a change, verify: referenced files exist, structural behavior has tests, important changes get a blind comparison.
    Source: pstack, "Authoring or modifying a skill" (steps 2 and 3); pstack eval playbook [not checked]. [Wording: pstack writes tests only for structural changes and skips them when the result is subjective.]

Reference length: the draft gives a median of about 40 lines for pstack's non-principle skills and about 75 for Matt Pocock's skills. Neither project sets a hard limit. [Not checked.]

## Source check

Checked against local copies of: Matt Pocock's `writing-for-agents/SKILL.md`, `SKILL-MECHANICS.md`, `check-frontmatter.mjs`, ADR 0001, and pstack's "Authoring or modifying a skill" section. Marked [Not checked]: `SCOPE.md`, `invocation.md`, pstack's principle skills, `technical-writing`, the eval playbook, and the length figures. These files were not in that material.

## Changes after the third-party review (2026-12-17)

- **Reference line check (M09).** Two references had grown past 40 lines without the checker noticing. `check-skill.mjs` now warns on any `.md` file under `references/` over 40 lines (`--max-reference-lines`, `SKILL_CHECK_MAX_REFERENCE_LINES`), like the body threshold, so `--strict` fails. This follows rule 12: a rule written twice becomes a check.
