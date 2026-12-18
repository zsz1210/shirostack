# verify sources

> Design history: this file records the design rationale and history of verify. Current rules live in [skills/verify/SKILL.md](../skills/verify/SKILL.md); if the two differ, the skill wins.

For human maintainers: this records where the method in [verify](../skills/verify/SKILL.md) comes from and why it is written the way it is. Agents do not read it.

1. Two axes in one skill (spec and standards), reported separately and never merged into one conclusion; every finding cites its source; the 12-smell baseline; repo standards override the baseline; review in a context that did not write the code; judgement findings do not converge between runs; parallel review subagents can recurse (one report saw more than 50 agents).
   Source: Matt Pocock, `skills/engineering/code-review/SKILL.md` and `docs/engineering/code-review.md` (github.com/mattpocock/skills, commit 8497ce4).
2. Review comes at the end and in a clean context.
   Source: Matt Pocock, `skills/engineering/implement/SKILL.md` and `implement-spec/SKILL.md`.
3. Seams, tautological assertions and mock drift.
   Source: Matt Pocock, `skills/engineering/tdd/SKILL.md`.
4. Evidence and merge danger in the PR. Belongs to ship, not used here.
   Source: Matt Pocock, `skills/engineering/pr/SKILL.md`.
5. Falsifiable claim, baseline and treatment runs, and three verdicts including inconclusive.
   Source: cursor-team-kit, `verify-this` (pstack repo, commit 67f6abc).
6. Verify the real thing, not a proxy; "it compiles" and the author's report do not count.
   Source: pstack, `principle-prove-it-works` and `poteto-mode/playbooks/feature.md` step 5.
7. The two imagined edits (break the behaviour, change the internals).
   Source: pstack, `principle-test-behavior-not-implementation`.
8. Name the one fact a change is safe because of, and prove it by running real code.
   Source: pstack, `blast-radius`.
9. Proof standards: walk the real user path, check side effects, and observe what a dry run actually skipped.
   Source: pstack, `create-verification-skill`.
10. Only the verdict of an agent that did not write the code counts.
    Source: pstack, `poteto-mode/playbooks/shipping.md`. Also read: `poteto-mode/playbooks/bug-fix.md`, `show-me-your-work`.
11. The safe-check rule, the status words and the quality baseline format.
    Source: [setup-project](../skills/setup-project/SKILL.md) step 4 and [outputs.md](../skills/setup-project/references/outputs.md).
12. The ticket fields verify reads (Covers, acceptance checks, expected write paths, door and blast radius).
    Source: [break-down](../skills/break-down/references/ticket-format.md).
13. Finding levels and must-fix evidence. Called, not copied.
    Source: [review-evidence](../skills/review-evidence/SKILL.md).
14. Format and conventions: [write-skill](../skills/write-skill/SKILL.md), [grill](../skills/grill/SKILL.md), [break-down-sources.md](break-down-sources.md).
15. The task-coordination tool's evidence and review docs (Workkeel public main 050606b: `docs/concepts/evidence-guarantees.md`, `docs/operations/workkeel-review-assessment.md`, `docs/operations/workkeel-evidence.md`), read only to draw the boundary below.
16. A read-only look at a brownfield game project's closed tasks: one that passed review, one whose tests were all green but whose review found two defects, and a check script that once reached production through docker.

Not borrowed: pstack's `interrogate` and arena (multi-model adversarial review), `benchmark-checklist` (performance measurement), and `maintain-verification-skill` (only useful once a harness exists).

## Decisions

- **Why a new skill, and why review-evidence stays.** review-evidence is short and model-invoked, so any review reaches it, not only verify. The README already plans to move its completeness rule into the task-coordination tool, and merging would drag verify along. Following write-skill step 1, verify links it by path and calls it in the last step instead of copying its levels. Rejected: folding review-evidence into verify (loses its independent reach), copying its rules (duplication).
- **Standards as a second axis, not a separate skill.** Both axes read the same diff, commit and ticket; a separate skill would pin the commit and write a record again. Pocock's code-review is also one skill with two axes reported apart. Split it into its own skill when the standards reference grows past about 40 lines, or when the standards axis is often wanted alone. Rejected: a `check-standards` skill now (no project has written conventions to check yet, so it would be an empty shell); postponing the axis (baseline regressions are cheap to catch now).
- **Why user-invoked.** It runs many commands, takes time, and its result needs a person to decide what happens next. That matches grill and break-down. A model-invoked version would let the executor call it on its own work, which is not verification.
- **Bind evidence to a full sha, run in a clean worktree.** Dirty files would pollute results and running in the user's tree could break their work. The record states the sha and whether the tree was clean.
- **Self-check, not refusal.** When the session wrote the change, it still runs but records "self-check" and asks for a fresh-session rerun. Refusing outright would block fast solo iteration.
- **Four verdicts.** pass, fail, inconclusive, not run with a reason: setup-project's status words plus verify-this's inconclusive. A binary pass/fail forces a guess.
- **Wrong surface is not a pass.** A unit test for a screen criterion is the most common false positive.
- **Break the behaviour once, only sometimes.** Only for a one-way-door ticket, or when the only evidence is a test this ticket added. Doing it for every criterion is precise but slow; never doing it lets a test stay green forever.
- **Bug fixes run on base too.** Without red on base, the check may have passed all along.
- **Scope and blast radius.** Extra files and unrequested behaviour are reported (Pocock's scope creep). Listing callers is grep work; proving one safety fact by running code is the useful part.
- **Standards: mechanical vs judgement.** A baseline check that goes pass -> fail is a must-fix with a command repro. Convention and smell findings are at most consider, because they cannot be proven without a run and do not converge between runs. Checks already failing in the baseline are reported, not blamed.
- **No subagents in v1.** The two axes run in order in one session and are written apart. Parallel fresh-context subagents are cleaner but depend on the harness and can recurse.
- **No harness.** When a criterion needs a surface the project cannot drive, the verdict is inconclusive and the gap is listed. Whether to add a setup step for verification waits for the trial.
- **No multi-model review, no benchmarks.** One-way-door tickets get a "recommend independent-model review" note. Measured-number criteria are not run, with the reason.
- **One record file per run**, at Task records, failed ones kept, so retro can see the rework trail and ship can read the result. verify never ticks tickets or the index; that is the executor's or the user's job.
- **Overall verdict.** Both axes pass -> ship. Any fail -> back to the executor. Inconclusive and no fail -> the user decides. This is an AND of two verdicts, not a blended score.
- **Templates untouched.** How a task-coordination tool maps the record onto its own review input belongs in `docs/templates/`, in a separate change after the trial run.

## Changes after the trials (2026-12-14, user decision)

- **Existing state and retry.** In the blind trial on a real failed candidate, the spec axis checked only what the criteria said and missed two known defects: a settlement write that reset an existing bag balance, and a settlement screen that kept showing "—" after a failed first send was retried successfully. The evidence rules now require, for every change that writes existing state, a check that the prior state survives and a check of the fail-then-retry path. The re-run of that trial is only a sanity check, because the rule was written knowing the answer.
- **Other surface means inconclusive.** The trials split between "not run" and "inconclusive" when the needed surface was forbidden but another surface had run. Now any evidence from another surface alone is inconclusive. Neither counts as pass.
- **Loopback ports.** A check inside the project's gate opened a local vite port, and runs were unsure whether that was "network". A loopback port is allowed; connecting to any other host is not. setup-project step 4 uses the same wording, so the two skills agree on what is safe.
- **Source-text checks.** A check that greps source text shows what the code says, not what it does, so it is recorded as a note.

## Boundary with the task-coordination tool

Workkeel already separates implementation from review, binds evidence to a commit and file digests, classifies findings as must fix / consider / note / dismiss with reproducible commands, and requires cross-model review at high risk. It also says that "all tests pass" in a report is only the author's word until someone reruns it. So verify does not do gating or bind records; Workkeel does that. verify does the "how to check": what to run for each criterion, whether it ran on the right surface, whether a test really tests behaviour, the standards axis, and scope. When a project uses Workkeel, the verification record maps onto its review evidence (candidate sha to candidate revision, must-fix to must-fix finding); the exact mapping is a separate change, confirmed with Workkeel's maintainers.

## Terminology

| Term | Status |
| --- | --- |
| verification (built right, against the spec; validation, building the right thing, belongs to feedback) | Established term (software V&V) |
| acceptance criteria, traceability, regression, baseline, scope creep, blast radius, one-way / two-way door, red before green, code smell, falsifiable, seam | Established terms |
| spec axis / standards axis | Pocock's naming, not an industry term; the usual phrasing is requirements conformance and code-review maintainability |
| wrong surface, the inconclusive verdict | Borrowed from pstack (verify-this, feature playbook), not common |
| self-check (the author verifying their own change) | Our own coinage |
| both axes pass means pass | Our own rule (not a blended conclusion) |
| "Done when", the `NN-verify-<short sha>-<mode>.md` file name and format, the Not run section | Our own coinage |

## Risks

1. The spec axis only checks written criteria, so it can miss defects no criterion names. Scope, blast radius and the one-way-door safety fact reduce this but do not guarantee it. This is the largest risk and the first trial result to read.
2. All-green tests can give false comfort. Reading the test and breaking the behaviour once help, but both cost more than running a command; if the trial shows they are too slow, adjust the rule.
3. Running checks has side effects: build and gate commands write output folders and caches. A throwaway worktree, a safe environment and "not run" as the default limit this, but the safety rule is text, not a mechanism. Whether to add a checkable guard waits for the trial.
4. A self-check can be mistaken for verification. Only the record's label and the user's habit prevent it.
5. Records pile up: one file per rerun. retro needs them, but the Task records location must have room.
6. The 60-line body budget is tight; move more into references if it grows.
7. Overlap with the task-coordination tool: it already reviews and binds evidence, so verify may look like an extra layer. The boundary above states the split; the template mapping is confirmed separately.
8. Sampling: the trials use one project and one kind of task (game features). Use it once more on a different project or kind of task before adjusting the rules.

## Changes after the third-party review (2026-12-17)

- **Self-check never reaches ship as passed (M01).** The overall rule ignored Mode, so a passing self-check read as "ready for ship". Now only a Mode verification run with both axes passing goes to ship; a self-check reply says an independent fresh-session rerun is still needed. This turns risk 4 from a habit into a written rule.
- **Unique record names (M02).** `NN-verify-<short sha>.md` gave the self-check, the independent rerun and any later rerun at the same commit the same path. The name now carries the mode and a `-2`, `-3` suffix on collision, as feedback and retro records do, and the record has a Run time. ship's [merge-risk.md](../skills/ship/references/merge-risk.md) says which record applies.
- **Single-axis runs (M05).** Step 1 allowed naming one axis, but the steps and record required both. The other axis is now "not requested": not planned or run, and the run is partial, never ready for ship until that axis runs.

## Changes after the bead-sort trial retro (2026-12-17, user decision)

Source: the retrospective of the shirostack end-to-end trial on a small web game (`20261217-retro.md` in the trial's task folder), classes C1, C2, C3 and C6. Event ids below are that retro's.

- **Spec questions (C1; E12, E13).** Verify proved that a spec rule could never trigger in play, and saw toolbar buttons below touch size with no size in the spec; both stayed notes ("user decides") and came back as playtest defects. A record now has a required `## Spec questions` section (SQ1, SQ2, … or "none"), separate from Notes, and its items go to grill and into the index's Open spec questions table. ship lists the open ones. The retro also counts 02 N4, 03 N1 and 05 N2 as spec questions that would have been carried.
- **Stored state (C2; E26, E28).** Same-model verify passed ticket 07 twice; an independent review by another model family found two must-fix data losses each time: a failed read followed by a write overwrote the unread save, and a second tab writing between another tab's read and write lost a clear. The old rule had only "prior state survives" and "fail then retry" (which did catch E27). [stored-state.md](../skills/verify/references/stored-state.md) now adds "failed read then write" and "second writer" as required paths with one record row each. For a one-way door that changes stored data, ready for ship needs an independent-model review (a family other than the implementer's and the verifier's) or the user's own waiver line; the user decided that only the user may waive. The old "recommend independent-model review" stays for other one-way doors. The rules moved out of `evidence-rules.md`, which was at the 40-line limit, and the record bullets moved to [record-rules.md](../skills/verify/references/record-rules.md) for the same reason.
- **Throwaway metadata is scratch; permission preflight (C3; E9, E10, E11).** Verifiers read the safe-check rule in opposite ways on whether staging in a throwaway worktree (which writes `.git/worktrees/<name>/index`) is "outside", and the runner refused clone, worktree and scratch Playwright runs that verify needs, found only after planning. The user decided: a throwaway worktree's or clone's own git metadata counts as scratch; staging or editing in the candidate worktree is never allowed. Step 1 now tries each throwaway operation first ([preflight.md](../skills/verify/references/preflight.md)) and refused ones go into step 2's single question round. A runner that may only read records "read-only run" and continues with read checks instead of stopping (the retro's false-positive note). The retro suggested a preflight script; it is a step instead, because the operations depend on the project's runner and the permission set lives outside the repo. Revisit if the next trial shows the step skipped.
- **Done and hand-back (C6; E29, E30).** A delegate accepted an inconclusive verify and later two open must-fix findings "for the user", ticked the index and merged. verify's hand-back now says a tick needs a ready-for-ship record or a `User decision:` line signed by the user or an AGENTS.md-authorized delegate; the rule itself lives in break-down's index format.
- **Overall line.** The trial's records already ended with an `Overall:` line; the format now requires it, with "independent review outstanding" as a new value, so the check script can compare the claim with the axis verdicts.

### Record check script

[check-records.mjs](../skills/verify/scripts/check-records.mjs) enforces C1, C2 and C6 on a spec's task-record folder; it reads only, with `--rev` through `git show`. It lives in verify because two of the three rules (Spec questions, Stored state and the review line) are about verify's record format, verify is the skill that runs it after every record (step 6), and it reads verify's verdicts to decide whether a tick is allowed. break-down's index format and ship link to it. Rejected: a shared top-level script (skills are copied one by one, so a script outside a skill folder would not travel), and break-down as owner (break-down never runs after the index is written, so nothing would run the script at the right time). Acceptance against the trial's history: red at the commit that ticked 04 (01 and 04 ticked without a ready record or a decision) and on the main head (01, 04, 06 and 07, plus 07's ship note with an open must-fix); green on a scratch copy with the sections added and decision lines written. The ship-note rule is literal ("no ship note lists an open must-fix"), so an old note keeps a tick red until a `User decision:` line is written; revisit if that proves noisy.

## Changes after the independent review of the retro fixes (2026-12-17, user decisions)

Source: a read-only review of a511fbb by another model family (`review1.txt` in the retro-apply task folder), seven must-fix items, each reproduced there by editing a fixture in memory. Each fix has a fixture that the a511fbb script passed and the current one fails (listed in `test/check-records.test.mjs`).

- **Done needs Overall exactly "ready for ship".** A record with both axes passing but Overall "back to the executor" let a tick through. Overall is now one exact value from a fixed list, comments on the next line. The trial's own records wrote comments after the value, so 02, 03 and 05 now go red on history as well; that is the rule working, not a regression.
- **Identity by exact name.** Any name without "delegat" passed as the user, and `coordinator-backup` authorized `coordinator`. The user decided: AGENTS.md has one `Decision owner: <name>` line and one `Decision delegate: <name>: <scope>` line per delegate. Names match exactly. A delegate signs only with the delegation marker, an unlisted name fails, a waiver is signed only by the owner, and a missing owner line fails as soon as anything is signed.
- **Complete C2 evidence.** A failing or empty stored-state row, a review line without Report, or a review with must-fix plus a waiver all passed. Rows now need exact path names, a check and a result word, and ready for ship needs all four to pass. Every review field is required, and review and waiver lines exclude each other.
- **Rerun order.** The record that sorted last by file name won, and a missing Run time passed. Run is now required; the latest record is ordered by Run time, then the `-N` rerun number, and a tie fails as ambiguous.
- **Read-only runs (C3).** The preflight said "do not stop" while steps 1 and 6 still required a worktree, a record file and a clean record check. A read-only run is now explicitly exempt from all three, and the reply carries the record text, marked as neither saved nor checked.
- **Also fixed (consider items):** unique SQ ids, exactly one index row per item, non-empty Text, `decided (<where>)`. The script now validates the folder, the table columns and row widths with clear errors. It resolves `--rev` once to a sha, uses NUL-delimited listings, and tells a read error from a missing file. ship's "verified" needs Overall ready for ship.

## Changes after the second independent review (2026-12-17, user decisions)

Source: the re-review of b2deb2d (`review2.txt` in the retro-apply task folder): four new false greens, each reproduced by editing a fixture in memory. Each fix has a fixture that the b2deb2d script passes and the current one fails.
- **Ship notes need a declared `Tickets:` field.** When the field was missing the check guessed from the file name, so a PR-numbered note escaped it, and an empty field silently matched nothing. Now a missing, empty or invalid field, or a ticket number that isn't in the index, is an error, with no guessing from the file name. On the trial's history this makes `07-ship-f67ba8e.md` red for its missing field.
- **Door.** A blank index Door made a one-way ticket count as two-way. The ticket file's `Door:` line now fills a blank or invalid cell. With neither, the check fails and treats the ticket as one-way.
- **Done cell and tables.** `[x] 2026-12-17` counted as not ticked, and a second tickets table was ignored. Only `[ ]` and `[x]` are allowed, and an index may have only one tickets table.
- **Duplicates, file names.** Duplicate `Overall:` lines and repeated review fields (last one won) now fail. A record is a file named `NN-verify-<hex sha>-…`, so a ticket such as `02-check-verify-flow.md` is no longer validated as a record.
- **Not machine-checked:** a delegate's scope. It is written for people; enforcing it would need a scope grammar per project.

## Changes after the third independent review (2026-12-17)

Source: `review3.txt` in the retro-apply task folder. Each fix has a fixture that the a4b7c46 scripts pass and the current ones fail.
- **Malformed names are errors.** A record or note with a 6-character sha was skipped, so a failing rerun or a note with an open must-fix disappeared. Any `NN-verify-*` or `NN-ship-*` file that does not match the exact pattern (sha of 7 to 40 hex characters) is now an error. A ticket named `NN-verify-…` would also be flagged; name tickets without that prefix.
- **Door from a field line only.** The ticket fallback read the first `Door:` anywhere, including in a quoted sentence. It now reads only a line that starts with `Door: one-way` or `Door: two-way`.
- **Tickets on the Head line only.** A `Tickets:` field in the body counted. The note needs exactly one Head line carrying it, and a `Tickets:` field anywhere else is an error.

## Changes after the fourth independent review (2026-12-17)

Source: `review4.txt` in the retro-apply task folder. Each fix has a fixture that the bc2434d scripts get wrong and the current ones get right.
- **Lines count only in their own section, outside code fences.** A waiver line quoted in a fenced block under Findings made a one-way ticket ready for ship. The check now ignores fenced blocks, reads review and waiver lines only under Scope, and fails when `## Stored state`, `## Spec questions` or another record section appears twice, because the first copy used to win.
- **Open must-fix is exactly "none".** "none of the saves survive reload", or items indented under `none`, used to read as none.
- **Rerun numbers start at -2,** as documented (the first run has no suffix); -0 and -1 fail.
- **Smaller fixes.** CRLF files read as LF; a quoted `"Tickets:"` in note prose is no longer a second field; index rows without a trailing pipe are read, not skipped.

## Changes after the fifth independent review (2026-12-17)

Source: `review5.txt` in the retro-apply task folder. Each fix has a fixture that the bf6e733 scripts get wrong and the current ones get right.
- **"none" with a table is a contradiction.** `## Stored state: none` over a table with a failed path passed. It is now an error, and the section is read as stored data, so the path results and the independent-review rule still apply.
- **Records belong to one ticket file.** A row could point at `01-other.md` and borrow the verification of `01-demo.md`, and two ticked rows 01 shared one record. Duplicate row numbers, two ticket files with one number, and a record whose `Ticket:` field names another file are now errors.
- **Smaller fixes.** `Reviewer: (openai)` without a model name is incomplete; `--records ./path` is normalized instead of failing.

## Changes after the big review (2026-12-19)

Source: the stabilization review of b7017fb (Codex and Claude, `shirostack-big-review-20261219`). Each fix has a test that the b7017fb scripts get wrong and the current ones get right.
- **A decision no longer bypasses Done.** Any valid `User decision:` line ticked a row, including one that only answered a spec question, so a ticket with no verify record, a failing record or an open must-fix could close. A decision now names its kind and the candidate sha: `answer-sq` covers nothing, `accept-candidate` covers an inconclusive record, and only the Decision owner signs `accept-limitation` (a fail or must-fix) and `waive-review`. A partial run or self-check is never covered.
- **One candidate per ticket.** The latest record by Run time won, so re-verifying an older candidate after a newer one failed brought the old pass back. Done now reads the newest candidate's record (with `--head`, the newest verified candidate in head's history), the review line names the sha it read, and a ship note citing only another candidate's record does not count against this one.
- **Delegate scope is machine-checked:** `<kinds> until <date>`, replacing "Not machine-checked" above. A delegate never accepts a one-way-door candidate, and a one-way review row closes only with the owner's `Manual check:` line.
- **Record format 3 and frozen folders.** The grammar change makes earlier folders legacy, and `Frozen: <date>` on a closed index keeps later check upgrades from re-judging closed history.
- **Preflight judges the session rules first.** It ran each command and judged it afterwards, so a `--check` the session would deny still ran. Now a refused or approval-needing operation is reported and never executed, a refused setup holds back the server and checks, and `--only` tries just one role's base operations.
- **Subtraction (second commit).** The ship-note status-copy rule (O5), the "missing from the index" claim parser, the older `Amendment <date>` answer form and the prose "Spec OQn … decided" markers are gone: each parsed English sentences, and the index already holds the status. A spec question is answered by an `answer-sq` decision or an `answers:` clause only. The Web Storage planted bugs, raw JSON values and the Vite server row moved to the optional pack `references/packs/web-storage.md`; the kill set keeps one or two general bugs per required path. `test/skill-text.test.mjs` now checks only contracts between templates and the scripts that read them, not wording.
- **Convergence (third commit).** Must-fix findings are tagged `code`, `spec` or `probe`. A `spec` tag, a promise failing again, or a fix that needs new state or a relaxed assertion stops the loop before the next round and goes to the Decision owner: those are spec problems, and another fix round does not converge on them. Each fix starts with a repro that fails on the rejected candidate. The round cap is stated once, in `references/stored-state.md`: every round after round 3 requires explicit owner authorization. No parser reads that authorization; the record check stays out of round counting.
- **Stakes and the lightweight path (third commit).** stored-state.md first asks what the user loses if the change fails; low stakes keep the four paths as quick checks but drop the probe, and the owner's waiver becomes the recommended answer for a one-way door. Small two-way changes take `references/lightweight.md`: one record with the gate, a diff check and the acceptance check, written by the session that made the change, with re-escalation triggers.

## Changes after the review of the stabilize commits (2026-12-19)

Source: an independent read-only review of the three commits above by another model family (`stabilize-codex-review.md` in the big-review task folder), ten must-fix items, each reproduced there. Each fix has a regression test that fails on the third commit (`test/check-records-fix1.test.mjs`, two tests in `test/preflight.test.mjs`, one in `test/skill-text.test.mjs`).

- **Frozen is checked, not trusted.** Adding `Frozen:` to a folder in the current format made it pass with a ticked row that had no verify record, and an indented unticked row escaped the freeze's own regex. A folder in Record format 3 is now read in full, frozen or not, and the freeze reads the index with the check's own table parser: one tickets table, every row ticked. Frozen takes effect once the check reads a newer format: then only the folder's closure is read (also the Decision owner's `Manual check:` on each one-way review row). Not covered: whether an older folder's rows were ticked in the freezing commit itself; that needs the old check or the history, so an older folder is frozen only after the check of its own format passed on it.
- **An older folder fails instead of passing unread.** A format 2 folder with unticked rows printed "legacy, not checked" and then "records complete". It is now an error (with how to keep it checked), counted as "legacy not checked"; a frozen one is reported and passes, and a run that checked no current folder says only the closures were read.
- **A record is named after its candidate and Mode, and one tie rule picks the latest.** A record whose file name, Mode or Candidate disagree is an error, and `--head` uses the same tie rule as the run without it, so a failing rerun cannot hide behind a passing record of the same candidate and Run time, or behind an invalid Mode.
- **A ship note's citations must exist.** A note citing a missing record was read as being about another candidate, which dropped its open must-fix. A cited record must be in the folder, for a ticket the note names, one candidate per ticket; a citation that names no record counts against the candidate.
- **Each ticked ticket's own range (`--head`).** Only the folder's newest candidates were range-checked, so a ticket verified at A and ticked with another verified at B hid B's code change. A ticket whose candidate is older is now checked from its own candidate too: it passes when a commit reached from that candidate through record commits alone ticks its row, so later work, or a branch from the candidate merged after the tick, does not reopen it.
- **A known must-fix stays open across reruns of one candidate.** A later record with no review, or the owner's `waive-review`, cleared a must-fix an earlier independent review had found. It stays open until a new review of that candidate lists none or the owner signs `accept-limitation`, which covers the candidate as a whole (documented; findings have no ids to bind it to).
- **Every decision line is checked, and answer-sq names no sha.** Decisions were read only on ticked implementing rows, so the index could cite an expired delegate's answer on an open ticket; `answer-sq <sha>:` parsed but escaped the spec OQn citation check.
- **Preflight: an ask rule wins, and the judged command is the run command.** Ask rules alone were never checked and a broad allow rule hid them, so an asked `--check` ran; git operations ran as `git -C <dir> …` while the rules judged `git …`. Ask now comes after deny and before every allow rule and mode, ask rules alone turn the check on, and each operation runs, through the shell in its folder, exactly the command printed and judged.
- **Smaller fixes.** The ticket template asked for a probe on every stored-data ticket; it now defers to break-down's check 10, which drops it for low stakes. A Task records folder holding only light records passes the record check instead of exiting 2; there, a subfolder with ticket files but no index fails.

## Changes after the recheck of the fix round (2026-12-19, user decision)

Source: the recheck of the fourth commit (`stabilize-codex-recheck.md` in the big-review task folder). By the user's decision, only its one new regression is fixed; the remaining adversarial edge cases of MF2 to MF6 are not pursued.

- **Scope.** `check-records.mjs` is a structural sanity check against accidental omissions, not an adversarial security boundary; verify's record-rules.md now says so. Records edited on purpose to satisfy it can pass, and the Decision owner still reads what they sign.
- **A folder with tickets but no index fails again, light record or not (MF10).** The light-only pass looked for ticket files only in subfolders, so `--records` naming a spec folder whose index.md was gone passed when a light record sat beside its tickets, and it returned before resolving `--head`, so an unknown `--head` passed too. The named folder itself is now checked, and `--head` is resolved first (`test/check-records-fix2.test.mjs`). A subfolder without index.md beside an indexed one is still skipped, as it was before.
