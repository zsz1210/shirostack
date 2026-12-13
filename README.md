# shirostack

shirostack is my own AI engineering workflow (codename: shirokuma).

It uses [Workkeel](https://github.com/zsz1210/workkeel) for task coordination (contracts, handoff, review, acceptance) and adds the steps Workkeel does not cover.

## Skills

| Skill | What it does |
| --- | --- |
| [`grill`](skills/grill/SKILL.md) | Interviews me before a Workkeel task is created, then drafts the task contract. |
| [`retro`](skills/retro/SKILL.md) | Retrospective (回顧), user-invoked: groups repeated mistakes from closed tasks and proposes one fix per class. Draws on Matt Pocock's [`retro`](https://github.com/mattpocock/skills) and pstack's `correct`. |
| [`review-evidence`](skills/review-evidence/SKILL.md) | Review (審查), model-invoked: classifies findings as must fix / consider / note / dismiss and requires every must-fix to carry a repro, observed vs expected, and the exact commit. Uses Workkeel's review levels and pstack `interrogate`'s rule that a finding counts only when a run proves it. |

## Task records for retro

In projects that use Workkeel, task records live in the repo's `.ai-org/` (committed). Workkeel's own development records live in the private workspace `.ai-org/work-items/` on the Mac mini and are not committed.

## Planned

- Move review-evidence's completeness rule (every must-fix has a repro, observed result, expected result and commit) into a fixed validator in Workkeel later; once it exists, the skill can shrink.

The sources and rationale behind write-skill's rules are in [docs/skill-writing-sources.md](docs/skill-writing-sources.md).
