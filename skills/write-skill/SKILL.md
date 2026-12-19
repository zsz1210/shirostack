---
name: write-skill
description: "Writing agent instructions. Use when creating, editing, or reviewing a skill (SKILL.md), AGENTS.md, or CLAUDE.md."
---

# write-skill

Write or review an instruction document so an agent reaches the right outcome reliably without over-constraining how it solves the task.

For AGENTS.md or CLAUDE.md, run items 3 and 5 only.

## 1. Decide whether a new skill is needed

A skill does one job. List the existing skills that touch this job and try to compose them: call them in sequence, or add one part to an existing skill.

Done when you have written down why existing skills cannot be composed for this job. If they can, stop here and propose the composition instead.

## 2. Choose invocation

- **Model-invoked** when the agent or another skill must reach it on its own. Leave out `disable-model-invocation`. The description lists trigger situations: leading word first, one trigger per distinct case.
- **User-invoked** when only a person typing its name starts it. Set `disable-model-invocation: true`. The description is a one-line summary for a person.

A model-invoked description sits in context on every turn, so choose it only when that reach is needed.

Done when the choice and its reason are stated and the description follows the matching style.

## 3. Write the body

- Lead with the goal, the reason behind each kept rule, and checkable completion criteria ("Done when ...").
- Prescribe ordered steps only when order, completeness, or safety genuinely requires them (e.g. destructive commands, sign-in, approval gates); otherwise state the target outcome and boundaries.
- Keep in the body what every run needs. Move situational details into `references/` and link them with the condition for reading them.
- Put content that changes what the agent does in the skill (body or `references/`). Put sources, rationale and research notes in `docs/`, not in the skill.
- Point to where the project records its tool names, paths and commands (root docs, AGENTS.md, CLAUDE.md, config) instead of hardcoding them. Add a setup pointer only when the skill cannot work without that config.
- Link another skill by its path and say when to call it, instead of copying its text.
- Put personal preferences in the project's AGENTS.md or CLAUDE.md.
- One instruction per sentence, condition first, one name per thing. State the behavior you want.
- When the same rule needs writing a second time, turn it into a lint, test or script.
- Delete every sentence that does not change what the agent does.

Done when every required outcome has a checkable completion condition, ordered steps appear only where order or safety matters, situational content sits in `references/`, and no project-specific tool name, path or command remains.

## 4. Run the check script

Run [scripts/check-skill.mjs](scripts/check-skill.mjs) with node on the skill folder, or on the whole skills folder. Its `--help` lists the budgets and the tool-name denylist. Fix every error. Fix each warning or record why it stays.

Done when the script exits 0.

## 5. Trial run

Give the skill one real task and follow it as written. Record the task, what happened, and where it went off course, wherever the project keeps task results (a PR description works). Fix the skill and run again. For an important change, run the old and new versions on the same task and have someone compare the two results without knowing which is which.

Done when at least one real scenario has run and its result is recorded, plus a blind old-vs-new comparison for an important change.
