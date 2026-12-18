# ship sources

> Design history: this file records the design rationale and history of ship. Current rules live in [skills/ship/SKILL.md](../skills/ship/SKILL.md); if the two differ, the skill wins.

For human maintainers: this records where the method in [ship](../skills/ship/SKILL.md) comes from and why it is written the way it is. Agents do not read it.

1. The Merge Danger section: a door (one-way or two-way) and a blast radius, so the reviewer can decide where to spend attention. "You can walk back through two-way doors, but not one-way doors. A PR that is cheap to roll back is lower risk. Changes that involve destructive actions or hard-to-reverse decisions are one-way doors." Blast radius is the "potential impact or scope of the changes" (layout shift, breakages for consumers, mobile responsiveness).
   Source: Matt Pocock, `skills/engineering/pr/SKILL.md` (github.com/mattpocock/skills, commit 8497ce4; upstream main `dc4eb4d` checked on 2026-12-14, same content).
2. The author's own rating cannot be trusted blindly; "rolling back a commit won't unsend a batch of emails"; write down which changes the project always treats as one-way; a PR format skill can clash with `.github/pull_request_template.md`. The skill is "a format reference, not a workflow" and never pushes or opens a PR.
   Source: Matt Pocock, `docs/engineering/pr.md`.
3. The order code-review → pr → retro.
   Source: Matt Pocock, `skills/engineering/ask-matt/SKILL.md`, line 32.
4. "Listing the callers is not the job": find the one fact the change is safe because of and prove it by running code, or mark it unproven; five levels of confidence (said so, pointed at the line, showed the bad case cannot happen, ran it, reproduced it in the running app); the report ends with "Before you merge".
   Source: pstack, `skills/blast-radius/SKILL.md` (commit 67f6abc; upstream cursor/plugins main `0a7e681` checked on 2026-12-14, no difference).
5. A `## Blast Radius` section in the PR body, and a 40-line cap on the PR body.
   Source: pstack, `skills/poteto-mode/playbooks/opening-a-pr.md`.
6. Only the verdict of an agent that did not write the code counts; a verdict is bound to a patch and checked with patch-id before it is reused.
   Source: pstack, `skills/poteto-mode/playbooks/shipping.md`.
7. What ship reads: the record's Candidate sha, the two axis verdicts, the Scope line's safety fact, Findings and Not run; "Both axes pass: tell the user the next step is ship"; "Evidence and merge danger in the PR. Belongs to ship".
   Source: [verify](../skills/verify/SKILL.md), its [record-format.md](../skills/verify/references/record-format.md), and [verify-sources.md](verify-sources.md) item 4.
8. The safety-fact rule, what does not count as evidence (author reports, PR text, evidence files), grep is not proof, and the safe-check rule. Linked, not copied.
   Source: [evidence-rules.md](../skills/verify/references/evidence-rules.md) and [verify](../skills/verify/SKILL.md).
9. The ticket's Risk line (Door and Blast radius, "(inferred)" marker), used for the planned-versus-actual comparison.
   Source: [break-down](../skills/break-down/references/ticket-format.md).
10. Finding levels. Linked, not redefined.
    Source: [review-evidence](../skills/review-evidence/SKILL.md).
11. Format and conventions: [write-skill](../skills/write-skill/SKILL.md), [verify-sources.md](verify-sources.md), [break-down-sources.md](break-down-sources.md).
12. A read-only look at this repo's PRs #1–#5 (none has a verification record) and at three merges in a brownfield game project: a two-way feature merge with a verification record, a migration whose down step drops new columns and a table, and a migration whose down step drops data players saved.

Not borrowed: Pocock's Summary (a visual of the change's shape) and Evidence (before and after) sections; pstack's Babysit and the merge steps of its shipping playbook (merging is the user's decision); pstack's arena (multi-model review, not in v1).

## Decisions

All decisions below were approved by the user on 2026-12-14.

- **A new skill, verify unchanged.** Following write-skill step 1: verify proves a ticket meets its spec; ship explains merge risk to a reviewer. They differ in input (ticket and spec versus PR), output (record versus PR section) and timing (head can move after verify; one PR can hold several tickets). verify's body is already 55 lines, and Pocock also splits code-review from pr. Rejected: (a) a step 7 in verify (over budget, one ticket at a time, head may change between verify and ship); (b) a model-invoked PR format skill as Pocock does (it would apply before verify and take over the whole PR description, clashing with project templates).
- **Name: ship.** Matches the stage name ship; later ship-stage work (such as a post-merge check) can join it. Rejected: `merge-risk` (accurate but narrow), `pr` (reads as "open a PR").
- **Only the merge-risk section.** Evidence is already the verify record, so the draft cites it. No Summary visual, no Evidence rewrite, no rewrite of the author's description. Rejected: all three Pocock sections (overlaps templates and what the author wrote).
- **User-invoked.** The user decides whether to paste the draft and whether to merge; matches grill, break-down and verify.
- **No verify record: still run.** Door and rollback can be judged from the diff. Before merge says "no verification record" and recommends verify first. Stopping instead would block every PR in this repo so far.
- **Write a file, never paste.** The draft goes to `NN-ship-<short sha>.md` at Task records or the scratch folder the user names. Pasting into a PR is an outward action that needs the user's explicit consent each time, so v1 has no `gh pr edit`, no push, no PR creation, no merge.
- **Unsure means one-way.** Pocock's docs warn that "two-way, small blast radius" is the claim most worth doubting; the conservative default costs a little extra review.
- **Stale record: list, do not judge.** When the record's Candidate differs from head, the draft marks it stale and lists the commits and files since; the user decides whether to rerun verify. Rejected for v1: deciding automatically that docs-only or test-only differences are harmless (pstack's patch comparison; more rules).
- **Having a down file is not two-way.** What matters is whether the down step drops data users wrote.
- **No post-merge step in v1.** Rollback carries one line on how to confirm after merge; the rest can go to the feedback stage.
- **Section cap of 15 lines**, not counting blank lines. pstack caps the whole PR body at 40; one section should be well under that.
- **Templates untouched.** The mapping onto the task-coordination tool is a separate change (see Boundary).
- **Trial later.** The trial plan (this repo's PRs #1–#5 for the two-way, no-record and stale cases; the brownfield merges for one-way migrations) is run later by someone else, in a fresh session, blind.

## Changes after the trials (2026-12-14, user decision)

- **Each field at most 2 sentences.** In the trials, drafts squeezed long lists into single lines to stay under the 15-line cap, so several fields were crammed and hard to read. The cap still counts only non-blank lines.

## Boundary with the task-coordination tool

Workkeel assigns each task a risk level (low / standard / high / critical) and raises the floor from the write paths a task touches. That is a different thing from the door: the door asks whether the change can be undone cheaply after merge; the risk level asks how bad a mistake would be and how much review it needs. The door and blast radius can be one input to the risk level, and the merge-risk draft can be attached to a PR or task record. Whether and how to map one onto the other is a later, separate change in `docs/templates/`, confirmed with Workkeel's maintainers. The skill itself names no tool.

## Terminology

| Term | Status |
| --- | --- |
| ship, release, merge, PR description, rollback, revert, database migration, blast radius, one-way / two-way door | Established terms |
| merge risk | Plain industry phrasing; Pocock's section name is "Merge Danger", not a common term |
| safety fact, "Before you merge" | Borrowed from pstack `blast-radius`, not common |
| stale (verification record) | Established term; the usage is borrowed from pstack's shipping playbook |
| the "no verification record" marker, unsure means one-way, the `NN-ship-<short sha>.md` file name, the 15-line section cap, "Done when", ship as a stage name | Our own coinage |

## Risks

1. The door is a judgement. The checklist covers common one-way cases but cannot list every way a change leaves something behind; the one-way default and the reason line make a wrong call visible to the reviewer.
2. Without a verify record, the draft rests on the diff alone, and the safety fact is often unproven. The draft says so, but a reviewer may still read the section as a green light.
3. A stale record lists changes but does not judge them, so the user must read the list.
4. The 15-line cap may be tight for a PR with several tickets; adjust after the trial.
5. Sampling: the trial uses this repo and one brownfield project; use it on a different kind of project before adjusting the rules.

## Changes after the third-party review (2026-12-17)

- **Mode in the draft (M01).** The draft had no field for a verify record's Mode, so an author's self-check could read as passed verification. Each record now shows its Mode; a self-check is labelled, never counted under "verified", and the fresh-session verification is listed under Before merge.
- **Choosing among several records (M02).** verify now keeps one uniquely named record per run. [merge-risk.md](../skills/ship/references/merge-risk.md) picks the latest Mode verification record at head; a later self-check does not replace it.
- **Several tickets per change (M04).** The steps handled one ticket and one record, so a passing ticket could hide a failing one in the same PR. Step 1 lists every ticket with its records; any ticket whose record is failing, missing, stale, partial or a self-check shows under Before merge, summarized to keep the 15-line limit.

## Changes after the bead-sort trial retro (2026-12-17, user decision)

Source: the retrospective of the shirostack end-to-end trial on a small web game (`20261217-retro.md` in the trial's task folder). Event ids are that retro's.

- **Open spec questions under Before merge (C1).** Spec gaps verify found never reached the person merging. The draft now lists the open rows of the index's Open spec questions table. With this line the template is exactly 15 non-blank lines with one "verify NN" line; with more tickets, group them by state as before.
- **Independent-model review state (C2).** "recommend independent-model review" became a status: recorded, waived by the user, outstanding (stored data: not ready to merge), or recommended, per verify's [stored-state.md](../skills/verify/references/stored-state.md).
- **Preflight pointer (C3).** ship runs checks under verify's safe-check rule, so it also runs verify's permission preflight first.
- **Hand-back and Done (C6; E30).** ship listed the two open must-fix findings correctly, yet the ticket was ticked and merged. The hand-back now says a ticket whose note lists an open must-fix may be ticked only with a `User decision:` line, per break-down's Done rule; verify's [check-records.mjs](../skills/verify/scripts/check-records.mjs) enforces it.

## Changes after the independent review of the retro fixes (2026-12-17)

- **Tickets field.** A note named by PR number (`42-ship-…`) escaped the record check, which matched notes by the `NN-` file name. The Head line now carries `Tickets: <NN, NN>`, the note lives in the spec folder of its tickets, and the check reads that field (file name as fallback).
- **"verified" means Overall ready for ship**, not just two passing axes, so a one-way stored-data ticket with its independent review outstanding is not listed as verified.
- **Tickets field required (second review).** The file-name fallback hid PR-numbered and empty-field notes, so the field is now required and the record check reads only it. merge-risk's "latest record" uses the same order as the record check: Run time, then numeric rerun number, and an ambiguous choice goes to the user.
- **Open must-fix exactly "none" (fourth review).** The record check read "none of the saves survive reload" and items under `none` as no must-fix; note-format now says the value is exactly `none` or the findings.

## Changes after the big review (2026-12-19)

- **Open spec questions are ids only.** The note copied each row's status word from the index and the record check compared them (O5), parsing English to do it. The line now lists the Question of each row not decided at Head; the index keeps the status, and a ticket's Done no longer depends on that wording.
- **Applicable record.** "Latest" by Run time let a rerun of an older candidate replace the newest one's failure. Ship takes the newest verified candidate in head's history, as the record check does with `--head`.
- **Stakes and the lightweight path (third commit).** The door reason states what the user loses if the change fails; stakes size the checks but never change the door. A change on verify's lightweight path needs no ship run: its light record is the merge-risk section, with a revert as the rollback.
