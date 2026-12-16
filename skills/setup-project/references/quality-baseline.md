# docs/quality-baseline.md

Read this in step 5. Required.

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
