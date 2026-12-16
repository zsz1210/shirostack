# Fix levels

Read this before step 4, and again in step 5 to write the acceptance and false positives.

## Read the existing guardrails first

- Before proposing anything, read the project's check command (Commands, Quality baseline), lint and type settings, tests, git hooks and CI configuration.
- An existing check that would have caught the class but is unwired (not run by hooks or CI), switched off, or silently broken (passes without running, covers the wrong files) is the finding. The proposal is to wire it up or repair it, not to add a new one.
- A repo with no guardrail (no pre-commit hook, and no CI running lint, types or tests) is itself a finding. Write it on the Guardrails line and in the reply.

## Mechanical or judgement call

- Mechanical: a fixed pattern a program can detect, such as a banned API, an import form, a file-location rule or a required field. It gets a deterministic check, never only a written rule.
- Judgement call: it needs context no check can see, such as whether an abstraction fits. Only these go into review standards or docs.

## Fix levels, highest first

Pick the first level that can stop the class, and write why the level above it does not work.

1. Architecture: change the structure so the mistake has no place to happen.
2. Types: make the wrong state impossible to write.
3. Lint or CI check whose error message names the fix (the file, type or function to use instead).
4. Behavior test: a test that fails on the wrong observable behaviour.
5. Review standard or docs, last, and only for judgement calls.

"Why not higher" gives a concrete reason, such as "the type system cannot express a file location" or "the structure change spans several modules; grill first". "Docs are easier" is not a reason.

## Process or skill mistakes

When the owner is the process or a skill, first look for a script or check that enforces the rule (a format check, a required-field check, a check script run in CI). Propose more prose only when no check can do it, and say why.

## Proof

- The acceptance names one past incident and its commit: the new check goes red on that version and green after the fix.
- You may build the smallest version of the check in a throwaway worktree outside the project to try this, within the safe-check rule. Never commit it or touch the user's working tree. Record the command and result.
- If not tried, write unproven. Reading the code alone never makes a proposal proven.

## False positives and exceptions

List the correct code the check might block; write "none known" only after looking. An exception goes on the line that breaks the rule, with its reason, never in a global ignore list.
