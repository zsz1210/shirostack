Example of the block:

```markdown

<!-- shirostack:setup-project:begin -->
## Project
A demo project.

### Commands
| Purpose | Command | What it proves |
| --- | --- | --- |
| lint | `npm run lint` | ESLint reports no errors. |
| test | `npm test` | Unit tests pass. |
| gate | `npm run check` | Runs check:docs, typecheck, lint, test in that order; all must pass. |

### Quality baseline
docs/quality-baseline.md
<!-- shirostack:setup-project:end -->
```

<!-- shirostack:setup-project:begin -->
## Project
A demo project.

### Commands
| Purpose | Command | What it proves |
| --- | --- | --- |
| lint | `npm run lint` | ESLint reports no errors. |
| test | `npm test` | Unit tests pass. |
| gate | `npm run check` | Runs typecheck, lint, test in that order. |

### Quality baseline
docs/quality-baseline.md
<!-- shirostack:setup-project:end -->
