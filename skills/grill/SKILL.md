---
name: grill
description: "Interview me before work starts until goal, scope and acceptance are settled, then draft the spec."
disable-model-invocation: true
---

# grill

The spec is the agreement on what the work is, made before work starts.
Read where the project's AGENTS.md, CLAUDE.md or docs say specs and the glossary go, and the spec format. If they do not say, ask the user in the first round and record the answer.

## 1. Build the design tree

Each decision branches into the decisions that depend on it. The frontier is every open decision whose prerequisites are settled. Start with these decisions and add the branches the work needs:

1. Should this be done at all, and what happens if it is not? A "no" ends the interview with no spec.
2. Goal: what outcome, and whose problem it solves.
3. Scope: what is in, and what is out.
4. Acceptance criteria: each criterion as an outcome, and how it is verified. Process rules (review rounds, who signs) are never criteria.
5. What will change: the write paths.
6. Risk: how hard it is to undo (one-way or two-way), what else it can break, and the stakes: what does the user lose if this fails?
7. When the work substantially changes gameplay, controls, interactions or visual direction: which product assumption, if wrong, would overturn most of the round, and what is the cheapest early check of it before a full build, such as one representative screen or one playable or interactive slice?

Done when the tree holds these six decisions, plus decision 7 when it applies, plus every field the project's spec format requires, and the frontier is listed.

## 2. Ask in rounds

Ask the whole frontier in one round. Number each question and give your recommended answer. Word each question so that "yes" accepts the recommendation.

```
Q1 - <title>: <question>
-> Recommended: <answer>
```

Before asking, look up facts yourself in the code, docs and existing specs. Ask the user only for decisions. After each round of answers, recompute the frontier and ask the next round.

Done when the frontier is empty and every decision came from the user.

## 3. Sharpen the language

- When a term conflicts with the project glossary, point out the conflict and ask which meaning is meant.
- When a term is vague, propose a precise one.
- Stress-test every scope boundary with a concrete scenario. For an absolute or cross-writer promise ("never lost", "the same on every device"), state its stakes and add a small conflicting-history table: each history, the state an observer sees after it, and the action the promise then requires. When two histories leave the same observable state but require opposite actions, no implementation keeps the promise: take it to the Decision owner before break-down.
- When the user says how something works, check the code and report any contradiction.
- Give every criterion with a numeric target or a "can happen" claim a witness in its own `Witness` column (add the column when the project's spec format lacks it; for criteria written as a list, a `Witness: …` line under the criterion): an instance run on the current code, or an argument checked against the code. A bound that shows only a necessary condition is not a witness. Write `n/a` for a criterion with neither. When a later answer tightens a settled criterion, re-check its witness before you restate it.

Done when every term in the draft has one meaning, every scope boundary has a scenario the user answered, every claim about how the system works has been checked, every numeric or "can happen" criterion has a witness checked after the last answer that tightened it, and every absolute or cross-writer promise has its stakes and a conflicting-history table, with any conflict settled by the Decision owner.

## 4. Close the interview

Close only when the frontier is empty, you have restated the user's goal and problem in your own words, and the user confirms you mean the same thing. If decision 1 ended in "no", record why and stop without a spec.

Done when the user has confirmed your restatement, or the "no" and its reason are recorded.

## 5. Draft the spec

Fill the draft with the settled answers, in the project's spec format. Leave unsettled fields unset instead of guessing, and list them under open questions. Present the draft to the user. Until the user approves the draft, do not write the spec file or create any task. Only when the user explicitly asks to continue without stopping, you may write the spec using each open question's recommended answer, and the report lists every decision made this way; stop and ask when a question is a one-way door, when acceptance criteria are missing, or when the answer depends on the user's taste. Without that explicit request, this approval pause stays. During a continuous run, the remaining requirements in steps 2 to 5 for the user's answer, confirmation or approval do not block writing: use your recommended answer. The stops above still apply, and a promise conflict found in step 3 still waits for the Decision owner. A spec written this way is marked `draft` until the user approves it, and the report lists the decisions made this way. After approval, write the spec where the project says specs go, with its status set to `approved` (or the word the project's spec format uses for an approved spec). For a one-way spec with high stakes, recommend a cross-model sanity check before break-down: a model from another family reads the approved spec for contradictions and criteria nobody can verify, and you settle what it finds with the user.

Done when the user has approved the draft and the spec exists at the project's spec location with an approved status.

## 6. Record what was settled

- When a term is resolved, add it to the project's glossary at once, not later. If no glossary file exists, create it where the project config or the user's first-round answer places it.
- Offer an ADR only when the decision is hard to reverse, surprising without context, and the result of a real trade-off.
- Amendment hand-back: when you amend an approved spec (such as the spec close-out in break-down's [spec-close-out.md](../break-down/references/spec-close-out.md)), add a note `Amendment <YYYY-MM-DD>` with `answers: <record> SQn` for each index row it answers; a row cited only for background gets no `answers:`. In the commit that edits the spec text, set each answered row to `decided (spec amendment <date> Qn)`: a spec decision never lands before its spec edit. List the ticket text the amendment makes stale (such as a Covers line) in that ticket's Record, but never edit acceptance text that was already verified.
Done when every resolved term is in the project's glossary, every ADR offered meets all three conditions, and every row an amendment answers has an `answers:` line and is decided in the commit that edits the spec.
