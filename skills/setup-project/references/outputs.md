# Outputs

Read this in step 5. Write each file below. When the file already exists, merge into it. Write file content in the language of the project's existing docs. Keep the template headings and markers as they are.

| File | Required | Minimum content |
| --- | --- | --- |
| `AGENTS.md` managed block | yes | The block in [managed-block.md](managed-block.md). |
| `CLAUDE.md` pointer | only when `CLAUDE.md` exists and does not already point to `AGENTS.md` | One line pointing to `AGENTS.md`. Never create `CLAUDE.md`. |
| `GLOSSARY.md` (repo root) | yes | Format in [glossary-adr.md](glossary-adr.md). In greenfield it may hold only the header. |
| `docs/adr/NNNN-slug.md` | zero or more | One to three sentences each; when to propose one and where, in [glossary-adr.md](glossary-adr.md). |
| `docs/quality-baseline.md` | yes | Format and status words in [quality-baseline.md](quality-baseline.md). |
| Docs check (script copy and gate step) | only when the user approves it | Per [docs-check.md](docs-check.md). |
