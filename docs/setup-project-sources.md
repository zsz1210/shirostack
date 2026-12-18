# setup-project sources

> Design history: this file records the design rationale and history of setup-project. Current rules live in [skills/setup-project/SKILL.md](../skills/setup-project/SKILL.md); if the two differ, the skill wins.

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

## Changes after the bead-sort trial retro (2026-12-17, user decision)

Source: the retrospective of the shirostack end-to-end trial on a small web game (`20261217-retro.md` in the trial's task folder), classes C4 and C5. Event ids are that retro's.

- **Docs check (C4; E15, E16, E17).** The AGENTS.md gate row and the quality baseline are hand-kept. In the trial the gate row missed two gate steps for most of the run, and the baseline's unit-test count went stale (54 recorded, 109 real) because the baseline was not in the ticket's write paths. setup-project now offers one check of its own, [check-docs.mjs](../skills/setup-project/scripts/check-docs.mjs), which the project copies and adds as a gate step: every gate step named in the gate row and given a baseline row. This is the one exception to "do not add checks", because only a gate step stops the drift whatever a ticket's write paths say (retro Q7). Messages name the file, the line or row, and the fix. The architecture alternative (generate both docs from `package.json`) spans two formats and stays an option. The script reads the gate from `package.json` scripts; projects with another gate runner record it as a gap.
- **No test counts in the baseline (C4, E16).** The retro left the choice open ("stop recording counts, or compare them with the runner") and the count part unproven. The user chose to stop storing them; the docs check fails on any Status cell with a count. This was not proven on the trial before the change; it is now, read-only: the check goes red on the trial's baseline at every commit tested (counts in the unit and e2e rows) and green once the counts are removed.
- **Baseline header (C5; E18–E25).** Eight baselines in a row wrote "Commit: <base> + ticket NN working tree (uncommitted)": the header format reached only setup-project, never the executors who update the baseline under the AGENTS.md rule, and a change cannot name its own sha. The rule line in the managed block now states the header (base sha and `dirty: <what>` for uncommitted changes), the quality-baseline reference says why, and the docs check enforces it. Extra ` · ` fields after Working tree are allowed, because the trial added "Measured on".
- **Task records is a folder (E1, one-off).** The pointer was a free location and was written as a file pattern (`docs/tasks/YYYY-MM-DD-slug.md`), while break-down, verify, ship, feedback and retro all write a folder per spec or dated files in one folder. The managed block now asks for a folder and says what goes in it.

## Changes after the independent review of the retro fixes (2026-12-17, user decisions)

- **Exact invocations.** The first docs check matched words, so `npm run test.e2e` or `npm run build -- test` counted as the `test` step, and `npm run --silent lint` reported `--silent` as a missing step. It now parses `npm run [flags] <script>`, `npm test`, `pnpm`/`yarn [run] [flags] <script>` and `bun run <script>`, compares exact script names, and reports anything else (raw commands, `||`, pipes, quotes) as unsupported. It also requires a string gate script, the documented status grammar (status word plus ` (<note>)` or `: <reason>`, reason required for skip and not run), and a non-blank dirty description. Counts such as `162/162` are rejected. On the trial's history this adds a status-word error per row ("passing").
- **Decisions in the managed block.** The block now has `Decision owner:` and `Decision delegate:` lines, read by verify's record check (see [break-down-sources.md](break-down-sources.md)).
- **Rerun exception.** A rerun may also copy the docs check and add its gate step when the user approves it in that run; before, the rerun rule allowed only the block and the baseline.
- **Flags before the script (second review).** `npm run --tag test build` and `npm run --help test` credited `test`, because unknown flags were skipped as if they took no value. Only `--silent`, `-s` and `--if-present` are now allowed before the script name; any other flag makes the command unsupported, because its arity decides which token is the script.
- **Flags after the script (third review).** `npm run test --help` prints npm's usage and runs nothing, yet counted as `test`. A flag anywhere after the script name now makes the command unsupported, unless it comes after `--` (script arguments).
- **Fourth review.** `npm test --help` counted as `test` because `npm test` skipped the flag scan; it is now unsupported like `npm run test --help`. Any number standing for tests fails Status (`pass (162)`, `pass (tests: 162)`), while dates (2026/12/17, 2026-12-17), which the old ratio rule rejected, pass. CRLF files and baseline rows without a trailing pipe are read.
- **Fifth review.** Counts are found anywhere in the Status cell (`Tests run: 162, Failures: 0` passed before), while an exit code (`fail: npm run check, exit code: 1`) is no longer read as one. A gate script with steps on separate lines is split like `&&`, so a newline-joined step is checked instead of vanishing. Fenced code blocks in AGENTS.md and the baseline are ignored, so an example table cannot stand in for the real gate row. A gate row may list steps separated by an ideographic comma (U+3001).

## Changes after the big review (2026-12-19)

- **No test-count scan.** The Status count rule blocked correct notes three times in the R4 trial (a spec number, a round number) and never caught a real count, while counts written in words passed. check-docs now reads only the status grammar; quality-baseline.md still says to leave counts out.
