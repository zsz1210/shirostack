# shirostack

shirostack is my own AI engineering workflow (codename: shirokuma).

It uses [Workkeel](https://github.com/zsz1210/workkeel) for task coordination (contracts, handoff, review, acceptance) and adds the steps Workkeel does not cover.

## Workflow

Work moves through these steps in order:

setup-project -> grill -> break-down -> build -> verify -> ship -> feedback -> retro

`build` is the plain implementation step; it is not a shirostack skill. `setup-project` runs once per project, and rerunning it refreshes the setup.

Two supporting skills are used across the workflow rather than at one step:

- `review-evidence` applies whenever review findings are written or a review is recorded as passing.
- `write-skill` applies whenever a skill (SKILL.md), AGENTS.md or CLAUDE.md is created, edited or reviewed.

## Skills

| Skill | What it does | Sources |
| --- | --- | --- |
| [`setup-project`](skills/setup-project/SKILL.md) | Explores a project and, after one round of confirmation, writes an AGENTS.md managed block with pointers (specs, glossary, ADRs, task records, conventions, decision owner), a `GLOSSARY.md` and a measured quality baseline. With my approval it adds the docs check [`check-docs.mjs`](skills/setup-project/scripts/check-docs.mjs) as a gate step so the gate row and the baseline cannot drift. | [docs/setup-project-sources.md](docs/setup-project-sources.md) |
| [`grill`](skills/grill/SKILL.md) | Interviews me before work starts until goal, scope and acceptance are settled, then drafts a spec where the project says specs go and marks it approved once I approve it. | [docs/grill-sources.md](docs/grill-sources.md) |
| [`break-down`](skills/break-down/SKILL.md) | Splits an approved spec into vertical-slice tickets, each with its own acceptance checks, Blocked by, and door and blast radius, and writes an index that defines when a ticket is Done. Does not implement or dispatch. | [docs/break-down-sources.md](docs/break-down-sources.md) |
| [`verify`](skills/verify/SKILL.md) | Checks one finished ticket at an exact commit in a clean worktree, gives every acceptance criterion one verdict, reruns the quality baseline, and writes a verification record. Read-only: it does not fix, tick or merge. | [docs/verify-sources.md](docs/verify-sources.md) |
| [`ship`](skills/ship/SKILL.md) | Drafts the merge-risk section of a PR description for one change at its exact head: door, blast radius, rollback, and what to check before merge. Read-only: it never pushes, edits the PR or merges. | [docs/ship-sources.md](docs/ship-sources.md) |
| [`feedback`](skills/feedback/SKILL.md) | Triages one batch of outside feedback after release: classifies, dedupes and shallowly reproduces each anonymized item, then suggests where it goes next, in one feedback record. Read-only: it never replies, opens or edits issues, or writes specs or tickets. | [docs/feedback-sources.md](docs/feedback-sources.md) |
| [`retro`](skills/retro/SKILL.md) | Reads the development records of a period I name, groups repeated mistakes into classes, picks the highest fix level per class, and writes one draft fix task per class in a retrospective record. Read-only: it never changes code, checks or skills, or opens tasks. | [docs/retro-sources.md](docs/retro-sources.md) |
| [`review-evidence`](skills/review-evidence/SKILL.md) | Classifies review findings as must fix / consider / note / dismiss, and requires every must-fix to carry a repro, observed vs. expected, and the exact commit. | - |
| [`write-skill`](skills/write-skill/SKILL.md) | Guides creating, editing or reviewing a skill, AGENTS.md or CLAUDE.md, and runs [`check-skill.mjs`](skills/write-skill/scripts/check-skill.mjs) until it exits 0, followed by a trial run on one real task. | [docs/skill-writing-sources.md](docs/skill-writing-sources.md) |

## Full path vs. lightweight path

A change takes the lightweight path only when all of these hold, settled before work starts:

- It is a two-way door: reverting the commit restores the previous state.
- The stakes are low: if it fails, I lose nothing a revert does not give back.
- It writes no stored state, changes no public interface or data format, and touches no auth, billing or permissions.
- It changes only the files it names up front, a handful at most.

On the lightweight path, one light record with the gate, a diff check and the acceptance check replaces the spec, the tickets, the fresh-session verify and the ship note. The session that made the change may write and check that record.

Everything else takes the full path: grill -> break-down -> build -> verify -> ship.

A lightweight change re-escalates to the full path as soon as it touches stored state, a public interface or data format, auth, billing or permissions, or grows beyond its named files.

Details: [skills/verify/references/lightweight.md](skills/verify/references/lightweight.md).

## About the record check

[`skills/verify/scripts/check-records.mjs`](skills/verify/scripts/check-records.mjs) is a structural sanity check against accidental omissions (a missing record, field, row or decision line). It is not an adversarial security boundary: records edited on purpose to satisfy it will pass. See [skills/verify/references/record-rules.md](skills/verify/references/record-rules.md).

## Using with Workkeel

Projects that use Workkeel paste [docs/templates/workkeel-agents-snippet.md](docs/templates/workkeel-agents-snippet.md) into their AGENTS.md so grill writes the spec as a Workkeel task contract.

## Planned

- Move review-evidence's completeness rule (every must-fix has a repro, observed result, expected result and commit) into a fixed validator in Workkeel later; once it exists, the skill can shrink.
