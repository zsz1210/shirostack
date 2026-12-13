# Workkeel snippet for AGENTS.md

For projects that use [Workkeel](https://github.com/zsz1210/workkeel). The [grill](../../skills/grill/SKILL.md) skill drafts a spec and writes it where the project says specs go. This snippet tells grill that, in this project, the spec is a Workkeel task contract and specs go through the Workkeel task flow.

How to use: copy everything between the two `snippet` markers below and paste it into the project's AGENTS.md (or CLAUDE.md) under its own heading, for example `## Specs`. Do not copy the markers.

<!-- snippet: start -->

### Specs (used by grill)

In this project, a spec is a Workkeel task contract (`workkeel.task-contract/v2`). Specs go through the project's Workkeel task flow: `workkeel task new` or `workkeel task create`.

Map grill's decisions to contract fields:

| # | Decision | Contract field |
| --- | --- | --- |
| 1 | Should this be done at all? What happens if it is not? | (gate: may end the interview with no contract) |
| 2 | What is the goal, and whose problem does it solve? | `goal` |
| 3 | What is in this task, and what is out? | `scope.include`, `scope.exclude` |
| 4 | How do we know it is done, and what proves it? | `acceptance.criteria` |
| 5 | Which paths will change? | `environment.write_paths` (also sets the floor of the risk tier) |
| 6 | Risk tier: `low`, `standard`, `high` or `critical`? | `verification.risk_tier` |
| 7 | Which project skills does the task follow? | `skills` |

Add other branches when the idea needs them: dependencies, environment, network, data classification.

Leave fields the interview did not settle unset rather than guessing, because Workkeel records defaults for unstated fields.

Do not run `workkeel task new` or `workkeel task create` until the user approves the draft contract.

<!-- snippet: end -->
