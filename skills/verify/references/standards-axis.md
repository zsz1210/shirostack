# Standards axis

Read this in step 5.

## Baseline regressions

Read the Quality baseline pointer. Rerun, in the worktree, every check whose status is `pass`, using the safe-check rule, unless the project's rules declare verification tiers; then rerun the passing checks the declared tier for this change requires. A check the tier defers is recorded as `not run: due at <the point the project names>`. It never counts as pass, and it does not lower this axis's verdict, which rests on the checks the tier requires. The ticket that names the deferred check cannot defer it. When no ticket or acceptance point names it, report that as a finding. A check that goes from pass to fail is a must-fix; its repro is the command and the failing output. Report checks whose baseline status is not `pass` (fail, skip, not run, missing, planned) with their current result, but do not blame them on this change. If the baseline is older than base, also run each check that fails on the candidate on base before calling it a regression.

## Conventions

Read the documents the Conventions pointer names. Check the changed lines against them. Cite each finding as file and rule (for example, `docs/style.md`, "no default exports"). When the pointer is "none", skip this part and say so.

## Smell baseline

Check the changed code for these smells. The repo's own conventions override this list: when they allow something, it is not a finding.

1. Mysterious name: a name that does not say what it does or holds -> rename it.
2. Duplicated code: the same logic shape in more than one hunk or file -> extract it and call it from both.
3. Feature envy: a function uses another module's data more than its own -> move it to that data.
4. Data clumps: the same few fields or parameters travel together -> bundle them into one type.
5. Primitive obsession: a primitive or string stands in for a domain concept -> give the concept a small type.
6. Repeated switches: the same switch or if-chain on the same type recurs -> use polymorphism or one shared map.
7. Shotgun surgery: one logical change forces scattered edits across many files -> gather what changes together.
8. Divergent change: one module is edited for several unrelated reasons -> split it by reason.
9. Speculative generality: abstraction, parameters or hooks the spec does not need -> delete them.
10. Message chains: long a.b().c().d() navigation -> hide the walk behind one method.
11. Middle man: a function or class that mostly delegates -> call the real target directly.
12. Refused bequest: a subtype ignores or overrides most of what it inherits -> use composition.

Cite each smell finding by smell name and the snippet's file and line.

## Levels

- Do not repeat as a convention or smell finding what a formatter, linter, type checker or test already reports. A pass -> fail in one of those checks is a baseline regression.
- A finding is must-fix only when a command reproduces it (a regressed check, a failing lint rule). Every other convention or smell finding is at most consider.
