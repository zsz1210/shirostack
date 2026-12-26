# shirostack

shirostack is a set of nine agent skills that take a code change from an idea to a reviewed merge, then feed what you learn back into the next change.

You approve the spec, the tickets and the merge. The skills do the work around those decisions: they interview you until a change is specified, split it into tickets, check each finished ticket at an exact commit, and draft the merge-risk note. None of them merges, deploys or replies to anyone for you.

## Status

This is a personal project with one maintainer. File formats and skill behavior may change without notice, and there are no versioned releases. Pin a commit if you depend on it.

## Install

Install all nine folders under `skills/` together, side by side. The skills link to each other with relative paths such as `../verify/`, so copying only one leaves broken links.

For one project in Claude Code:

```sh
git clone https://github.com/zsz1210/shirostack.git
mkdir -p your-project/.claude/skills
cp -R shirostack/skills/* your-project/.claude/skills/
```

To use them in all your projects, copy the folders to `~/.claude/skills/` instead. Before you copy, check that the destination has no folder with the same name (`verify`, `ship` and `feedback` are common names), because `cp` overwrites matching files.

Start a new session and type `/setup-project`. To update, pull the repo and copy the nine folders again.

### Supported tools

| Tool | State |
| --- | --- |
| Claude Code | Used in development. With version 2.1.352, all nine skills load from a project's `.claude/skills/`. |
| Other agent tools | Not tested. |

Seven of the skills set `disable-model-invocation: true`, so that only you can start them. A tool that ignores this setting may start them by itself.

## Example

Say you want to add CSV export to an existing app.

1. `/setup-project`, once per project. It explores the repo, asks one round of questions, runs the checks that are safe to run, and writes a block in `AGENTS.md`, a `GLOSSARY.md` and `docs/quality-baseline.md`.
2. `/grill add CSV export to the orders page`. Each question comes with a recommended answer:

   ```
   Q1 - Columns: should the export hold the same columns as the table on screen?
   -> Recommended: yes
   ```

   When you approve the draft, the skill writes the spec where `AGENTS.md` says specs go.
3. `/break-down` with the path of that spec. It proposes tickets, and writes an index and one file per ticket after you approve the list.
4. Build ticket 01 with your agent as usual.
5. `/verify` ticket 01 in a fresh session. It writes a record with a verdict for every acceptance criterion.
6. `/ship`. It drafts the merge-risk section. You decide whether to paste it into the PR and merge.

With specs in `docs/specs/` and task records in `docs/tasks/`, you end up with files like these:

```
AGENTS.md
GLOSSARY.md
docs/quality-baseline.md
docs/specs/csv-export.md
docs/tasks/csv-export/index.md
docs/tasks/csv-export/01-export-orders.md
docs/tasks/csv-export/01-verify-3f9c2ab-verification.md
docs/tasks/csv-export/01-ship-7d01e4c.md
```

## Workflow

Work moves through these steps in order:

setup-project -> grill -> break-down -> build -> verify -> ship -> feedback -> retro

- `setup-project` runs once per project; rerunning it refreshes the setup.
- `build` is the plain implementation step. It is not a shirostack skill.
- `feedback` and `retro` close the loop: `feedback` suggests which reports go back to `grill` or `break-down`, and `retro` turns repeated mistakes into draft fixes.

Two supporting skills apply across the workflow. Your agent can also start these two by itself:

- `review-evidence` applies whenever review findings are written or a review is recorded as passing.
- `write-skill` applies whenever a skill (`SKILL.md`), `AGENTS.md` or `CLAUDE.md` is created, edited or reviewed.

## Skills

| Skill | Step | What it does |
| --- | --- | --- |
| [`setup-project`](skills/setup-project/SKILL.md) | Setup | Writes a block in `AGENTS.md` that points to specs, glossary, architecture decision records (ADRs), task records, conventions and the decision owner, plus a `GLOSSARY.md` and a measured quality baseline: which checks exist and whether they pass today. |
| [`grill`](skills/grill/SKILL.md) | Spec | Interviews you until goal, scope and acceptance are settled, then drafts a spec and marks it approved once you approve it. If you explicitly ask it to continue without stopping, it can use its recommended answers and write the spec as `draft`. It lists every decision made that way, and the spec stays `draft` until you approve it. It still stops for hard-to-undo choices, missing acceptance criteria and matters of taste. |
| [`break-down`](skills/break-down/SKILL.md) | Tickets | Splits an approved spec into vertical-slice tickets, each a thin end-to-end change with its own checks, and writes an index with the status of the round. In a run you asked not to interrupt, it also accepts the `draft` spec from that run. Does not implement or dispatch. |
| [`verify`](skills/verify/SKILL.md) | Check | Checks one finished ticket at an exact commit, gives every acceptance criterion one verdict, and writes a verification record. It reruns the passing checks in the quality baseline. If your project's rules define verification tiers, it reruns those the tier for this change requires and records the deferred ones as not run, never as passed. Does not change your code. |
| [`ship`](skills/ship/SKILL.md) | Merge | Drafts the merge-risk section of a PR description: door, blast radius, rollback, and what to check before merge. Does not push, edit the PR or merge. |
| [`feedback`](skills/feedback/SKILL.md) | After release | Triages one batch of outside feedback into one anonymized record and suggests where each item goes next. Does not reply or open issues. |
| [`retro`](skills/retro/SKILL.md) | Retrospective | Groups repeated mistakes from a period's records into classes and writes one draft fix task per class. Does not apply the fixes. |
| [`review-evidence`](skills/review-evidence/SKILL.md) | Any step | Classifies review findings as must fix, consider, note or dismiss, and requires every must-fix to carry a repro, observed and expected results, and the exact commit. |
| [`write-skill`](skills/write-skill/SKILL.md) | Any step | Guides creating, editing or reviewing a skill, `AGENTS.md` or `CLAUDE.md`, and includes a script that checks a skill's metadata, links and length. |

Terms used above:

- **Door**: whether you can undo a change cheaply after merge. Reverting a two-way door restores the previous state; reverting a one-way door does not, for example when a migration has deleted data.
- **Blast radius**: what breaks if the change is wrong.

[`docs/`](docs/) explains where each method comes from and why the skills are written this way.

## Full path and lightweight path

A change takes the lightweight path only when all of these hold, settled before work starts:

- It is a two-way door: reverting the commit restores the previous state.
- The stakes are low: if it fails, you lose nothing that a revert does not give back.
- It writes no stored state, changes no public interface or data format, and touches no auth, billing or permissions.
- It changes only the files it names up front, a handful at most.

On the lightweight path, one short record replaces the spec, the tickets, the fresh-session verify and the ship note. It holds the result of the project's check for a change of that size, a diff check and the acceptance check. The session that made the change may write that record.

Everything else takes the full path: grill -> break-down -> build -> verify -> ship. A lightweight change moves to the full path as soon as it breaks one of the limits above.

Details: [skills/verify/references/lightweight.md](skills/verify/references/lightweight.md).

## Safety

These skills tell an agent to run commands in your project. The limits in them are written instructions, not a sandbox, so keep your tool's permission prompts on and read a skill before you install it.

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Contributing

External pull requests are not accepted for now.

## License and third-party sources

shirostack is released under the [MIT License](LICENSE).

It adapts wording and methods from [mattpocock/skills](https://github.com/mattpocock/skills), [pstack](https://github.com/cursor/plugins/tree/main/pstack) and [cursor-team-kit](https://github.com/cursor/plugins/tree/main/cursor-team-kit), all under the MIT License. Their notices are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
