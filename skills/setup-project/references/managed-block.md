# AGENTS.md managed block

Read this in step 5. When `AGENTS.md` does not exist, create it with only this block. When it exists, add the block outside every other marked block, or replace the content between these markers on a rerun. Write "none" for any pointer with no location. The Conventions pointer names where conventions live; never write convention rules into the block or any other output.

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
