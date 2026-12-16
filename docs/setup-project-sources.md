# setup-project sources

For human maintainers: this records where the method in [setup-project](../skills/setup-project/SKILL.md) comes from and why it is written the way it is. Agents do not read it.

1. Explore, present, confirm, then write; one question per decision with a recommended answer; never overwrite existing files; one skill whose rerun replaces a separate verify mode.
   Source: Matt Pocock, `setup-matt-pocock-skills` and its `domain.md` (github.com/mattpocock/skills, commit 8497ce4).
2. Glossary format (term, definition, _Avoid_ aliases), the three conditions for an ADR, and creating the ADR folder only when needed.
   Source: Matt Pocock, `domain-modeling` (`GLOSSARY-FORMAT.md`, `ADR-FORMAT.md`).
3. Soft versus hard dependencies: only a hard dependency earns an explicit setup pointer, so grill gets no pointer to setup-project. Rerunning is the verification.
   Source: Matt Pocock, `.agents/adr/0001-explicit-setup-pointer-only-for-hard-dependencies.md` and `.out-of-scope/setup-skill-verify-mode.md`.
4. Interview the repo, not the user: look things up first and ask only what the repo cannot answer.
   Source: pstack, `create-verification-skill` (commit 67f6abc).
5. Detect, read current state, confirm, write; reruns are idempotent.
   Source: pstack, `setup-pstack`.
6. Fix gaps at the highest lever (structure, then lint or check, then docs). Left for a later retro version, not used here.
   Source: pstack, `correct` and `principle-encode-lessons-in-structure`.
7. Format and conventions: [write-skill](../skills/write-skill/SKILL.md), [grill](../skills/grill/SKILL.md), [grill-sources.md](grill-sources.md).
8. A read-only survey of a large brownfield project (TypeScript client, Go server) before writing the spec. It had about 200 custom check scripts and an aggregate gate, but no CI folder, no hooks and no glossary. One check had once reached production through docker and was excluded from the gate.

## Decisions

- **Why user-invoked.** It runs about once per project, asks questions and writes files. A model-invoked description would sit in context every turn, and a false trigger would write files nobody asked for. grill already asks for spec and glossary locations when they are missing, so nothing needs to reach this skill automatically.
- **Baseline in its own file.** `docs/quality-baseline.md` changes whenever results change; keeping it out of AGENTS.md keeps AGENTS.md short. The managed block only points to it.
- **Brownfield runs safe checks.** A baseline that was never measured has no value, so the skill runs checks that write nothing outside the repo, change no tracked file, use no network, and touch no docker or production environment. When unsure, it marks the check `not run` with a reason and leaves the decision to the user. The production incident in the survey (item 8) is why docker and production are excluded outright.
- **Find checks by reading scripts, not by standard names.** The surveyed project had hundreds of custom checks and no `.github`; guessing from standard names would have reported "no tests".
- **AGENTS.md first.** The block goes in AGENTS.md. CLAUDE.md gets a one-line pointer only when it exists and does not already point to AGENTS.md. This avoids two copies of the config.
- **Small glossary seed.** Only conflicting or ambiguous terms, about ten at most, each confirmed by the user. The alternative, starting empty and letting grill add terms lazily, loses the conflicts already visible in existing docs.
- **Conventions are a pointer only.** Coding conventions (for example SOLID-style rules) belong to the project. The skill records where they live, or "none", and never writes, summarizes or extends them.
- **No verification script in v1.** The acceptance checks are shell one-liners for now. Following write-skill step 3, a script is written once the same check is needed a second time.
- **Templates untouched.** How projects using a task-contract tool map specs and task records onto this config belongs in `docs/templates/`, in a separate change after the trial run.
- **No project-specific names in the skill.** Tool names, paths and commands come from the project during exploration; the skill only names its own output files.

## Changes after the third-party review (2026-12-17)

- **Reference split (M09).** `outputs.md` was 97 lines, over the 40-line reference limit. It now keeps the output table and general rules and links [managed-block.md](../skills/setup-project/references/managed-block.md), [glossary-adr.md](../skills/setup-project/references/glossary-adr.md) and [quality-baseline.md](../skills/setup-project/references/quality-baseline.md). Templates, markers and status words are unchanged.
