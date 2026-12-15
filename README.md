# shirostack

shirostack is my own AI engineering workflow (codename: shirokuma).

It uses [Workkeel](https://github.com/zsz1210/workkeel) for task coordination (contracts, handoff, review, acceptance) and adds the steps Workkeel does not cover.

## Skills

| Skill | What it does |
| --- | --- |
| [`break-down`](skills/break-down/SKILL.md) | Break down (拆解), user-invoked: splits an approved spec into vertical-slice tickets, each with its own acceptance checks, Blocked by, and door and blast radius; confirms the list with me in one round, then writes an index and one file per ticket where the project keeps task records. Runs after `grill`; does not implement or dispatch. Draws on Matt Pocock's [`to-tickets`](https://github.com/mattpocock/skills) and pstack's `sequence-verifiable-units` and `figure-it-out`. Sources in [docs/break-down-sources.md](docs/break-down-sources.md). |
| [`feedback`](skills/feedback/SKILL.md) | Feedback (回饋), user-invoked: triages one batch of outside feedback after release (user reports, reviews, support messages, crash reports, analytics notes) into anonymized items, each with one category (bug / performance / feature request / question or feedback), a dedupe result, a shallow reproduction bound to a full sha (or not run with a reason), a suggested severity for bugs, and one status and route (needs decision / needs info / ready for grill / ready for break-down / no action); writes one feedback record where the project keeps task records, and on a rerun checks that fixed items are gone. Runs after `ship`; read-only, never replies, opens or edits issues, or writes specs or tickets. Draws on Matt Pocock's [`triage`](https://github.com/mattpocock/skills) and pstack's `triage-issue-reports`. Sources in [docs/feedback-sources.md](docs/feedback-sources.md). |
| [`grill`](skills/grill/SKILL.md) | Interview (訪談), user-invoked: interviews me before work starts until goal, scope and acceptance are settled, then drafts a spec where the project says specs go. |
| [`retro`](skills/retro/SKILL.md) | Retrospective (回顧), user-invoked: groups repeated mistakes from closed tasks and proposes one fix per class. Draws on Matt Pocock's [`retro`](https://github.com/mattpocock/skills) and pstack's `correct`. |
| [`review-evidence`](skills/review-evidence/SKILL.md) | Review (審查), model-invoked: classifies findings as must fix / consider / note / dismiss and requires every must-fix to carry a repro, observed vs expected, and the exact commit. Uses Workkeel's review levels and pstack `interrogate`'s rule that a finding counts only when a run proves it. |
| [`setup-project`](skills/setup-project/SKILL.md) | Project setup (專案設定), user-invoked: explores a new or existing project, confirms findings with me in one round, then writes an AGENTS.md managed block with pointers (specs, glossary, ADRs, task records, conventions), a `GLOSSARY.md` and a measured quality baseline. Runs once before `grill`; rerunning refreshes it. Draws on Matt Pocock's setup skill and pstack's `setup-pstack`. Sources in [docs/setup-project-sources.md](docs/setup-project-sources.md). |
| [`ship`](skills/ship/SKILL.md) | Ship (出貨), user-invoked: drafts the merge-risk section of a PR description for one change at its exact head: whether it is a one-way or two-way door, its blast radius with one safety fact proved or marked unproven, the rollback and what is lost after it, and what to check before merge from the verification record. Writes the draft to a file where the project keeps task records; runs after `verify`; read-only, never pushes, edits the PR or merges. Draws on Matt Pocock's [`pr`](https://github.com/mattpocock/skills) and pstack's `blast-radius`. Sources in [docs/ship-sources.md](docs/ship-sources.md). |
| [`verify`](skills/verify/SKILL.md) | Verification (驗證), user-invoked: checks one finished ticket at an exact commit in a clean worktree, giving every acceptance criterion one verdict (pass / fail / inconclusive / not run) on the right surface, then checks scope and reruns the quality baseline for regressions; reports the spec and standards axes separately and writes one verification record per run where the project keeps task records. Runs after build, before ship; read-only, does not fix, tick or merge. Draws on Matt Pocock's [`code-review`](https://github.com/mattpocock/skills) and pstack's `verify-this`, `prove-it-works` and `blast-radius`. Sources in [docs/verify-sources.md](docs/verify-sources.md). |

Projects that use Workkeel paste [docs/templates/workkeel-agents-snippet.md](docs/templates/workkeel-agents-snippet.md) into their AGENTS.md so grill writes the spec as a Workkeel task contract.

## Planned

- Move review-evidence's completeness rule (every must-fix has a repro, observed result, expected result and commit) into a fixed validator in Workkeel later; once it exists, the skill can shrink.

The sources and rationale behind write-skill's rules are in [docs/skill-writing-sources.md](docs/skill-writing-sources.md).
