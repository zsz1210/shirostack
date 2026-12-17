# Quality baseline

Date: 2026-12-17 · Commit: c03de76 · Working tree: dirty: ticket 07 · Measured on: local

| Check | Command | What it proves | Where it runs | Status | Duration |
| --- | --- | --- | --- | --- | --- |
| Docs | `npm run check:docs` | proves it | local | pass | 1 s |
| Typecheck | `npm run typecheck` | proves it | local | pass | 1 s |
| Lint | `npm run lint` | proves it | local | pass | 1 s |
| Unit tests | `npm test` | proves it | local | pass (162 tests, 4 files) | 1 s |
| Gate | `npm run check` | proves it | local | pass (all steps) | 1 s |
