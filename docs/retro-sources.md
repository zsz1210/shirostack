# retro design notes

For maintainers: where the method in [retro](../skills/retro/SKILL.md) comes from, and the reasons behind it that still hold. Agents do not read this file. If it differs from the skill, the skill wins.

## Sources

From [mattpocock/skills](https://github.com/mattpocock/skills), commit `295a2de`:

- `retro`: improve the agent's environment instead of the code, read the repo's own checks first, treat an unwired check or a missing guardrail as a finding, and give mechanical mistakes a deterministic check.
- The `retro` docs page: propose and wait, and draw each candidate from the record. It also names a weakness, that nobody audits earlier proposals. Step 6 here answers it.

From [pstack](https://github.com/cursor/plugins/tree/main/pstack), commit `f99500f`:

- `correct`: a class counts once it has happened twice; the order architecture, types, lint or CI check, behavior test, docs; and proving a new check on a real past mistake.
- `reflect`: records are data, and a rule a check could enforce does not go into prose.
- `principle-encode-lessons-in-structure` and `no-prose`: an instruction written twice becomes a check.

Not borrowed: committing fixes, editing skills automatically, and reading the session log by default.

License notices: [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Design reasons

- **User-invoked and proposal-only.** Each proposal is the user's to adopt.
- **Two different attempts make a class.** One review that lists the same mistake three times is one incident. Counting findings would inflate it.
- **Severe one-offs are listed apart.** Data loss or a security exposure should not wait for a second occurrence.
- **Record gaps are separate from incidents.** A missing reason does not show that a reproduction was missing. Many gaps point to a record-keeping problem.
- **Guardrails are read first, even without a class.** The check that would have caught the mistake may exist and not run.
- **The highest level that works.** A structure or type that rules a mistake out needs no one to remember a rule. Docs come last, for judgement calls only.
- **Red on a past commit, green after the fix.** Without that, a proposal is marked unproven.
- **Proposals live in the record,** so the next run can follow them up and suggest removing a rule that does not help.

## Terms

Established: retrospective, root cause, guardrail, false positive, regression. Borrowed: mistake class and fix level (pstack), mechanical and judgement call (Matt Pocock). Our own: severe one-off, record gaps and record-keeping as an owner.

## Known limits

- Root causes are judgements. Each class lists its incidents and sources so the user can check the grouping.
- The "about a third" threshold for a record-keeping finding is a guide and has not been measured.
- Follow-up happens only when someone reruns retro.
