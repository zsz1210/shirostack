# ship design notes

For maintainers: where the method in [ship](../skills/ship/SKILL.md) comes from, and the reasons behind it that still hold. Agents do not read this file. If it differs from the skill, the skill wins.

## Sources

From [mattpocock/skills](https://github.com/mattpocock/skills), commit `8497ce4`:

- `pr`: the Merge Danger section, with a door and a blast radius. "You can walk back through two-way doors, but not one-way doors. A PR that is cheap to roll back is lower risk. Changes that involve destructive actions or hard-to-reverse decisions are one-way doors."
- The `pr` docs page: do not trust the author's own rating, and "rolling back a commit won't unsend a batch of emails".

From [pstack](https://github.com/cursor/plugins/tree/main/pstack), commit `67f6abc`:

- `blast-radius`: find the one fact the change is safe because of and prove it by running code, or mark it unproven. Listing callers proves nothing.
- `opening-a-pr` playbook: a blast radius section and a length cap for the PR body.
- `shipping` playbook: only the verdict of an agent that did not write the code counts, and a verdict belongs to one version of the change.

Not borrowed: the PR summary and evidence sections, and any step that merges.

License notices: [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

## Design reasons

- **Separate from verify.** verify proves that a ticket meets its spec. ship explains merge risk to a reviewer. The head can move after verify, and one PR can hold several tickets.
- **Only the merge-risk section.** The verify record already holds the evidence, and the author's description stays as written.
- **Write a file, never paste.** Editing a PR is an outward action that the user takes.
- **Unsure means one-way.** "Two-way, small blast radius" is the claim most worth doubting, and the cautious default costs only some review.
- **A down migration does not make a change two-way.** What matters is whether it drops data that users wrote.
- **Stakes size the checks and never change the door.** Low-stakes data can still be impossible to restore.
- **It runs without a verify record.** Door and rollback can be judged from the diff. The draft says the record is missing and recommends verify.
- **A self-check is never listed as verified.** The author's own check would otherwise read as an independent one.
- **A stale record is listed, not judged.** The draft names the commits since, and the user decides whether to rerun verify.
- **Every ticket is listed.** A passing ticket could otherwise hide a failing one in the same PR.
- **The newest candidate counts.** Rechecking an older version must not hide a newer failure.
- **15 lines, two sentences per field.** Without the second limit, drafts squeeze long lists into single lines.

## Terms

Established: rollback, revert, migration, blast radius, one-way and two-way door. Borrowed: safety fact and "before you merge" (pstack). Our own: the "no verification record" marker, the section cap and ship as a stage name.

## Known limits

- The door is a judgement. The checklist cannot list every way a change leaves something behind.
- Without a verify record, the draft rests on the diff, and the safety fact is often unproven.
