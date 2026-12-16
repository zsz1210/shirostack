---
name: setup-project
description: "Set up a project once so later skills know where specs, glossary, ADRs, conventions and the quality baseline live."
disable-model-invocation: true
---

# setup-project

Write the project config that later skills read: where specs, the glossary, ADRs, task records and coding conventions live, and which checks exist today.

- Never overwrite an existing file. Merge into it.
- Never edit inside another tool's marked block. Put this skill's block beside it.
- On a rerun, redo explore, checks and drafts, but update only this skill's managed block and the quality baseline, plus the docs check (script copy and gate step) when the user approves adding it in that run. A rerun is the verification.
- Do not install tools or add tests, lint, hooks or CI. Record each missing check as a gap. The one exception is the docs check in [references/docs-check.md](references/docs-check.md), added only after the user approves it.
- Do not move or rewrite existing project docs, process docs or coding conventions. Point to them.

## 1. Choose the mode

Suggest brownfield when the repo has source code and commit history, and greenfield otherwise. Ask the user to confirm in one sentence. For greenfield, read [references/greenfield.md](references/greenfield.md). For brownfield, read [references/brownfield.md](references/brownfield.md).

Done when the user has confirmed the mode and you have read its reference file.

## 2. Explore, read-only

Look up facts in the repo yourself before asking anything. Change no file in this step. Find:

1. The tech stack.
2. Existing agent instruction files, and any marked blocks inside them.
3. The docs layout: specs, glossary, ADRs, process docs.
4. The existing checks, found the way the mode's reference file says.
5. Where tasks or issues are recorded.
6. Where the project's coding conventions live. Record the location only, never the rules themselves.

Done when each of the six items has a finding or "none".

## 3. Present findings in one round

Show the findings and the gaps. Then ask every open decision in one round of numbered questions, each with your recommended answer, in the format of [grill](../grill/SKILL.md). Word each question so that "yes" accepts the recommendation. Ask only what the repo cannot answer.

```
Q1 - <title>: <question>
-> Recommended: <answer>
```

Done when the user has answered every question.

## 4. Run safe checks and record them (brownfield only)

First check whether node_modules is a symlink and where build temp files get written. Run a check only when it writes nothing outside the repo, changes no tracked file, connects to no host other than loopback, and touches no docker or production environment. Follow the project's own gate and its exclusion lists. When you are unsure whether a check is safe, do not run it: mark it "not run" with the reason and let the user decide. In greenfield, skip this step; every baseline row is "planned".

Done when every baseline row has a status, and the baseline header has the date, the commit, and whether the working tree was clean.

## 5. Draft, approve, write

Draft every output listed in [references/outputs.md](references/outputs.md), which links each format: the managed block, the glossary and ADRs, and the quality baseline with its status words. Present the drafts, and with them any question that only came up after step 4. Until the user approves them, write nothing. After approval, write or merge each file, then run the docs check if the user approved it.

Done when the user has approved the drafts, every required output exists, and the docs check passes as [references/docs-check.md](references/docs-check.md) defines (or was declined).

## 6. Hand off to grill

Tell the user the next step is [grill](../grill/SKILL.md), which reads the pointers in the managed block.

Done when the reply lists the path of every file written or changed.
