# setup-project design notes

For maintainers: where the method in [setup-project](../skills/setup-project/SKILL.md) comes from, and the reasons behind it that still hold. Agents do not read this file. If it differs from the skill, the skill wins.

## Sources

From [mattpocock/skills](https://github.com/mattpocock/skills), commit `8497ce4`:

- `setup-matt-pocock-skills`: explore, present, confirm, then write; one recommended answer per question; never overwrite a file; a rerun doubles as the check.
- `domain-modeling`: the glossary format, the three conditions for an ADR, and creating the ADR folder only when needed.
- ADR 0001: only a hard dependency earns an explicit setup pointer.

From [pstack](https://github.com/cursor/plugins/tree/main/pstack), commit `67f6abc`:

- `create-verification-skill`: look things up in the repo first and ask only what it cannot answer.
- `setup-pstack`: detect, read the current state, confirm, write, and keep reruns idempotent.

License notices: [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Design reasons

- **User-invoked.** It runs about once per project, asks questions and writes files. A false trigger would write files nobody asked for.
- **AGENTS.md holds pointers.** The skill adds one marked block and leaves the rest of the file alone. CLAUDE.md gets at most one line pointing there, so the config has one copy.
- **The baseline has its own file.** Its results change often, and AGENTS.md is loaded in every session.
- **Safe checks run; the others are marked "not run".** A baseline nobody measured has no value, but a project's check scripts can have side effects outside the repo. Docker and production are therefore excluded outright, and the user decides on anything unclear.
- **Checks are found by reading scripts.** A project can have many custom checks and no standard file names or CI folder.
- **A small glossary.** It starts with terms that already conflict in the docs, about ten at most, each confirmed by the user.
- **Conventions are a pointer only.** Coding rules belong to the project.
- **No test counts in the baseline.** They go stale with each ticket.
- **The header names a base commit and a dirty state.** A change cannot name its own sha.
- **Verification tiers survive a rerun.** When a project defines which checks each kind of change needs, a rerun must not restore a gate row that demands every check each time.
- **A named decision owner.** Records that need the owner's signature compare names exactly, so the block states the name once.
- **Task records is a folder.** The later skills write one subfolder per spec and dated files beside them.
