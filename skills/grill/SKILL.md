---
name: grill
description: "Interview the user before a Workkeel task is created, until the goal, scope, acceptance, write paths and risk are settled, then draft the Workkeel task contract. Draft only: never create the task before the user confirms."
---

# grill

The pre-work interview of shirostack. Run it before `workkeel task new` or `workkeel task create`.
Workkeel checks that a task contract is well formed, but nothing in it helps the user work out what the contract should say. This skill fills that gap.

It borrows from:

- Matt Pocock's `grilling`: work a design tree in rounds.
- Matt Pocock's `domain-modeling`: sharpen terms, keep a glossary, write ADRs sparingly.
- pstack's `in-your-own-words`: restate the user's goal before closing.

## 1. Build the design tree

Every decision branches into the decisions that hang off it. The **frontier** is every decision whose prerequisites are already settled.

Cover at least these decisions, each mapped to the Workkeel task contract (`workkeel.task-contract/v2`):

| # | Decision | Contract field |
| --- | --- | --- |
| 1 | Should this be done at all? What happens if it is not? | (gate: may end the interview with no contract) |
| 2 | What is the goal, and whose problem does it solve? | `goal` |
| 3 | What is in this task, and what is out? | `scope.include`, `scope.exclude` |
| 4 | How do we know it is done, and what proves it? | `acceptance.criteria` |
| 5 | Which paths will change? | `environment.write_paths` (also sets the floor of the risk tier) |
| 6 | Risk tier: `low`, `standard`, `high` or `critical`? | `verification.risk_tier` |
| 7 | Which project skills does the task follow? | `skills` |

Add other branches when the idea needs them (dependencies, environment, network, data classification).

## 2. Ask in rounds

Ask the whole frontier in one round. Number each question and give your recommended answer. Word each question so that "yes" accepts the recommendation.

```
Q1 - <question title>: <question>
-> Recommended: <your answer>

Q2 - <question title>: <question>
-> Recommended: <your answer>
```

Wait for the user's answers. Their answers reshape the tree: recompute the frontier and ask the next round. A question that depends on another open question belongs to a later round.

Finding facts is your job, never the user's. Look up the repository, docs and existing contracts yourself. Decisions belong to the user.

## 3. Sharpen the language

- If the user uses a term that conflicts with the project's glossary, point it out and ask which meaning is meant.
- If a term is vague, propose a precise one.
- Stress-test boundaries with concrete scenarios.
- When the user says how something works, check the code and surface contradictions.

## 4. Close the interview

The interview is done only when all three hold:

1. The frontier is empty: no decision is left silently assumed.
2. You have restated, in your own words, what you think the user's goal is and what problem they are solving.
3. The user confirms that you both understand the same thing.

If decision 1 ended with "do not do this", stop here and record why. Do not draft a contract.

## 5. Draft the contract

Write a draft task contract with the settled answers in the fields above. Leave fields the interview did not settle unset rather than guessing; Workkeel records defaults for unstated fields.

Present the draft to the user. **Do not run `workkeel task new` or `workkeel task create` until the user approves the draft.**

## 6. Write down what was settled

- A resolved term goes into the project's `GLOSSARY.md` when it is resolved, not later.
- Offer an ADR only when all three are true: the decision is hard to reverse, it would be surprising without context, and it came from a real trade-off.

## Attribution

The interview method adapts Matt Pocock's `grilling` and `domain-modeling` (github.com/mattpocock/skills). The restatement step adapts pstack's `in-your-own-words` by Lauren Tan. The contract fields follow Workkeel (zsz1210/workkeel).
