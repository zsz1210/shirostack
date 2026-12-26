# write-skill design notes

For maintainers: where the method in [write-skill](../skills/write-skill/SKILL.md) comes from, and the reasons behind it that still hold. Agents do not read this file. If it differs from the skill, the skill wins.

## Sources

The rules draw on [mattpocock/skills](https://github.com/mattpocock/skills) (commit `8497ce4`) and [pstack](https://github.com/cursor/plugins/tree/main/pstack) (commit `67f6abc`).

| Rule | Source |
| --- | --- |
| A skill does one job; compose existing skills before adding one. | Matt Pocock, `SCOPE.md` |
| Frontmatter has `name` and `description`. | Matt Pocock, `check-frontmatter.mjs`; pstack, "Authoring or modifying a skill" |
| Model-invoked only when an agent or another skill must reach it. Its description lists triggers; a user-invoked one is a one-line summary for a person. | Matt Pocock, `writing-for-agents` |
| Completion criteria can be checked. | Matt Pocock, `writing-for-agents` |
| The body holds what every run needs; the rest sits behind a pointer. | Matt Pocock, `writing-for-agents` |
| Leave out what the agent can look up. | Matt Pocock, `writing-for-agents` |
| No hardcoded project tools; a setup pointer only for a hard dependency. | Matt Pocock, ADR 0001 |
| Personal preferences go in AGENTS.md or CLAUDE.md. | Matt Pocock, `SCOPE.md` |
| Link another skill by its path instead of copying it. | pstack, "Authoring or modifying a skill" (Matt Pocock's `invocation.md` calls the skill by name instead) |
| A rule written twice becomes a lint, test or script. | pstack, `principle-encode-lessons-in-structure`, `no-prose` |
| Delete sentences that do not change behavior. | Matt Pocock, `writing-for-agents`; pstack, "Authoring or modifying a skill" |
| One instruction per sentence, condition first, one name per thing. | pstack, `technical-writing` |
| Test structure, and compare important changes blind. | pstack, "Authoring or modifying a skill" and the `eval` playbook |

License notices: [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Design reasons

- **Outcomes before steps.** Ordered steps are kept for work where order, completeness or safety needs them. Elsewhere a goal and a checkable finish leave the agent free to choose the route.
- **Rationale stays out of the skill.** Sources and history do not change what the agent does, so they live in `docs/`.
- **Length limits are checked by a script.** `check-skill.mjs` warns when a body passes 60 lines or a reference file passes 40. Files grew past these limits unnoticed while they were only written rules. The numbers are this repo's choice; neither source sets a hard limit.
- **`references/` is this repo's convention** for the "separate file behind a pointer" idea.
- **A trial run on a real task.** A script can check links and length, but not whether an agent understands the text.
