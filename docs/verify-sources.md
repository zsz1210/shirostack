# verify design notes

For maintainers: where the method in [verify](../skills/verify/SKILL.md) comes from, and the reasons behind it that still hold. Agents do not read this file. If it differs from the skill, the skill wins.

## Sources

From [mattpocock/skills](https://github.com/mattpocock/skills), commit `8497ce4`:

- `code-review`: two axes reported apart, the smell list, project standards that override it, and review in a context that did not write the code. The smell names come from Martin Fowler's *Refactoring*, chapter 3.
- `implement` and `implement-spec`: review at the end, in a clean context.
- `tdd`: tautological assertions and mock drift.

From [pstack](https://github.com/cursor/plugins/tree/main/pstack), commit `67f6abc`:

- `principle-prove-it-works` and the `feature` playbook: verify the real thing instead of a proxy.
- `principle-test-behavior-not-implementation`: the two imagined edits.
- `blast-radius`: one safety fact, proved by running code.
- `create-verification-skill`: walk the real user path and check side effects.
- `shipping` playbook: only the verdict of an agent that did not write the code counts.

From [cursor-team-kit](https://github.com/cursor/plugins/tree/main/cursor-team-kit), commit `67f6abc`:

- `verify-this`: a falsifiable claim, baseline and treatment runs, and an inconclusive verdict.

Not borrowed: multi-model adversarial review as a default, performance benchmarks and parallel review subagents.

License notices: [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Design reasons

### Runs and verdicts

- **User-invoked.** It runs many commands, and a person decides what happens next. An executor that calls it on its own work is not verifying.
- **An exact commit in a clean worktree.** Uncommitted files would change the result, and running in the user's tree could disturb their work.
- **A self-check is allowed and labelled.** Refusing it would slow down solo work. It never counts as passed verification.
- **Four verdicts.** Pass or fail alone forces a guess when a check could not run or did not decide.
- **The wrong surface is inconclusive.** A unit test does not show what appears on screen.
- **Bug fixes also run on the base commit.** A check that passes there does not prove the fix.
- **Breaking the behavior once is limited** to one-way doors and criteria whose only evidence is a new test. Doing it for each criterion is slow; never doing it lets a test that cannot fail go unnoticed.

### The standards axis

- **A second axis in the same skill.** Both axes read the same diff and commit. They stay apart so that a pass on one does not hide a failure on the other.
- **Only a regressed check or another reproducible failure is a must-fix.** Smell findings vary from run to run, so they are at most "consider".
- **Verification tiers.** Running the full gate for each ticket can cost more than it finds. A project may define which checks each kind of change needs. Deferred checks are recorded as not run with the point where they are due, so they never look like passes.

### Stored state

- **Four required paths.** Acceptance criteria tend to describe the successful write. Data is lost elsewhere: in an overwrite of existing data, a retry after a failure, a write after a failed read, or a second writer.
- **Independent-model review for one-way changes to stored data.** A model can repeat its own blind spots when it checks its own family's work. Only the decision owner may waive the review.
- **A probe with planted bugs.** A random test that has never failed proves little, so it must first catch known bugs.
- **Stakes come first.** Low-stakes data keeps the four paths and skips the probe.
- **Fix rounds stop on spec problems.** When the promise itself is contradictory, another code fix does not settle it.

### Records

- **One file per run, failed runs included.** retro and ship read them, and an old pass must not replace a newer failure.
- **Spec questions have their own section.** As plain notes, gaps in the spec tend to come back as defects.
- **Decisions name a kind and a commit.** Answering a question is different from accepting a known failure.
- **The rules are read by people and agents.** They catch accidental omissions. They are not a security boundary, and the decision owner still reads what they sign.

## Terms

Established: verification, acceptance criteria, traceability, regression, baseline, scope creep, code smell. Borrowed: spec axis and standards axis (Matt Pocock), the inconclusive verdict (cursor-team-kit). Our own: self-check, wrong surface as a rule, and the record format.

## Known limits

- The spec axis checks written criteria and can miss a defect that none of them names.
- The safe-check rule is text. Nothing enforces it.
- Records pile up, one file per run.
