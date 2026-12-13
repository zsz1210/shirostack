# Outputs

Read this in step 5. Write each file below. When the file already exists, merge into it. Write file content in the language of the project's existing docs. Keep the template headings and markers as they are.

| File | Required | Minimum content |
| --- | --- | --- |
| `AGENTS.md` managed block | yes | The block below. |
| `CLAUDE.md` pointer | only when `CLAUDE.md` exists and does not already point to `AGENTS.md` | One line pointing to `AGENTS.md`. Never create `CLAUDE.md`. |
| `GLOSSARY.md` (repo root) | yes | Format below. In greenfield it may hold only the header. |
| `docs/adr/NNNN-slug.md` | zero or more | One to three sentences: context, decision, reason. Propose an ADR only when the decision is hard to reverse, surprising without context, and the result of a real trade-off. Create the folder only with the first ADR. |
| `docs/quality-baseline.md` | yes | Format below. |

## AGENTS.md managed block

When `AGENTS.md` does not exist, create it with only this block. When it exists, add the block outside every other marked block, or replace the content between these markers on a rerun. Write "none" for any pointer with no location.

```markdown
<!-- shirostack:setup-project:begin -->
## Project

<one sentence: what this project is>

### Commands

| Purpose | Command | What it proves |
| --- | --- | --- |
| build | ... | ... |
| lint | ... | ... |
| test | ... | ... |
| gate | ... | ... |

### Specs
<location, and the spec format or a pointer to it>

### Glossary
GLOSSARY.md

### ADRs
<docs/adr/, or "none">

### Quality baseline
docs/quality-baseline.md

### Task records
<location, or "none">

### Conventions
<location of the project's existing coding conventions, or "none">

When you add or remove a check, update the quality baseline in the same change.
<!-- shirostack:setup-project:end -->
```

The Conventions pointer names where conventions live. Never write convention rules into the block or any other output.

## GLOSSARY.md

```markdown
# Glossary

<one or two sentences: what domain these terms belong to>

## Language

**<term>**: <one or two sentence definition>
_Avoid_: <aliases not to use>
```

## docs/quality-baseline.md

```markdown
# Quality baseline

Date: <YYYY-MM-DD> · Commit: <short sha> · Working tree: <clean | dirty: what>

| Check | Command | What it proves | Where it runs | Status | Duration |
| --- | --- | --- | --- | --- | --- |

## Gaps

| Area | Present | Suggested task |
| --- | --- | --- |
| Types | yes / no / partial | ... |
| Lint | ... | ... |
| Unit tests | ... | ... |
| Integration / e2e | ... | ... |
| Build | ... | ... |
| CI | ... | ... |
| Pre-commit hook | ... | ... |
| Dependency security | ... | ... |
```

- Where it runs: `local`, `CI`, or `none`.
- Status is exactly one of: `pass`, `fail`, `skip`, `not run`, `missing`, `planned`. Add the reason after `not run` and `skip`.
- Every `pass` and `fail` must be reproducible by running that row's command. When the project's gate covers a check, run the gate and record that step's result inside the gate, naming the gate in the Status cell.
- Add a row to the gaps table when a gap fits none of the listed areas.
- Write one suggested task per gap whose Present is `no` or `partial`.
