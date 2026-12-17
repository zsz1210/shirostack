# Docs check

Read this in step 3 to propose it, and in step 5 to add it. It keeps the docs that describe the gate in step with the gate.

## What it checks

[check-docs.mjs](../scripts/check-docs.mjs) (dependency-free node; `--help` lists its options) reads the gate command from the AGENTS.md Commands row whose Purpose is `gate`, resolves it to a `package.json` script, splits it on `&&` and newlines into steps, and fails when (fenced code blocks are ignored):

1. The gate row does not name every gate step by its exact script name.
2. The quality baseline has no row whose Command runs a gate step (exact script name).
3. The baseline header is not `Date: <YYYY-MM-DD> · Commit: <sha> · Working tree: <clean | dirty: what>` (more ` · ` fields may follow).
4. A baseline Status is not a status word with an optional ` (<note>)` or `: <reason>`, or stores a test count anywhere in the cell (`162`, `162/162`, `Tests run: 162`, `Failures: 0`; dates and exit codes are not counts).
5. A gate step is not a supported invocation: `npm run [flags] <script>`, `npm test`, `pnpm`/`yarn [run] [flags] <script>`, `bun run <script>`, where the only flags allowed are `--silent`, `-s` and `--if-present` before the script; script arguments go after `--`. Any other flag (`npm test --help` included) or shell syntax is reported as unsupported.

Each message names the file, the line or row, and what to write.

## Proposing it

- Ask in step 3's round: "Copy the docs check into the project and run it as a gate step?" Recommend yes. It is the one check this skill adds; every other missing check stays a gap.
- When the project's gate is not a `package.json` script, say so, record the docs check as a gap, and do not add it.

## Adding it, after approval

- Copy the script to where the project keeps its scripts (for example `scripts/check-docs.mjs`), add a script that runs it on the repo root (for example `check:docs`), and add that script as a step of the gate. Name the new step in the gate row and give it a baseline row. If a linter or typechecker covers the copied script (a typed lint over all `.mjs`, a `tsconfig` that includes it), add the script to that tool's ignore list with a comment naming its source (setup-project's docs check); this is part of the docs-check change, not an edit outside it.
- Greenfield: copy the script now; the ticket that creates the gate adds the step.
- Run it once after writing the outputs. Done only when it exits 0, or, in greenfield, when every failure it reports is that the gate does not exist yet.
