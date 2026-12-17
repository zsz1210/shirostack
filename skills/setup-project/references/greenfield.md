# Greenfield

Read this when the user confirmed greenfield mode in step 1.

## Inputs

- A one-sentence goal for the project.
- The tech stack preference. When the user has none, propose one.
- Where specs and task records will go.

## In steps 2 and 3

- Keep the interview to at most one round. Fold the inputs above into the step 3 questions.
- When a stack choice is hard to reverse, surprising without context, and the result of a real trade-off, propose an ADR for it.
- Propose day-one checks: types or build, lint, at least one test that runs, the docs check in [docs-check.md](docs-check.md), and CI running the same command as the local gate.
- For Conventions, ask where coding conventions will live. Record the answer or "none". Do not write the conventions.

## Outputs

Every file in [outputs.md](outputs.md). In the quality baseline, every check row has status `planned`, and each day-one check that does not exist yet is a gap with a suggested task.
