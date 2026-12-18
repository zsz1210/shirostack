# Merge risk

Read this in step 1 for choosing each ticket's record and the stale-record rule, and in steps 2 and 3 to judge the door, the stakes and the safety fact.

## Door: what does it cost to undo after merge?

One-way when any of these holds, even after the commit is reverted:

- Stored data is deleted or rewritten.
- A database migration's down step drops data users wrote. Having a down file does not make it two-way; read what the down step drops.
- Something is sent outward: published, sent, notified. A revert does not unsend it.
- A public interface or data format that others depend on is removed or changed.
- A structure change has already been applied to production.
- The project's Conventions or ADRs list this kind of change as always one-way.

Two-way: reverting the commit restores the previous state and leaves no side effect.

Unsure: one-way, with the reason you are unsure. Diff size does not decide the door.

Evidence for the door is a file in the diff (the down step, the sending code) or a command result. The author's "easy to revert" in the PR text is not evidence.

## Stakes: what does the user lose if this fails?

Ask it beside the door and write the answer in the note's Door reason. Stakes size the checks, not the door: low-stakes stored data (two UI preferences that fall back to their defaults) stays one-way when a revert cannot restore it, but needs no probe, and its review may be the owner's waiver (verify's [stored-state.md](../../verify/references/stored-state.md), Stakes).

## Safety fact

Name the one fact the change is safe because of, and prove it by running real code, per verify's [evidence rules](../../verify/references/evidence-rules.md) ("Blast radius: one safety fact"). Prefer the verify record's fact when the record is current. Write proved with the command and its result, or unproven with why.

## Choosing the verify record

A ticket can have several records (self-check, reruns, `-2`, `-3` suffixes). "Latest" means the latest Run time, then the highest `-N` rerun number (numeric: `-10` after `-9`); a record without a valid Run time, or two records tied on both, make the choice ambiguous: say so and ask the user. Take the newest verified candidate that is the head or an ancestor of head, and use its latest Mode verification record; a later run on an older candidate, or a later self-check, does not replace it (stale rule below). With none, use the latest Mode verification record; it is stale, also when its Candidate is not an ancestor of head. With only self-checks, use the latest one and label it self-check; it is never passed verification.

## Stale verify record

Compare the record's Candidate sha with the head sha. When every commit in `<candidate>..<head>` changes only files under the spec's task-record folder (or the `Fixed:` line of a feedback record beside it), they are record-only: the record stays current, and the note lists those commits on one line. Otherwise mark the record stale and list the commits and the files they change. Do not decide on your own that a code change is harmless; the user decides whether to rerun verify.

## Planned door versus actual door

Read the ticket's Risk line (Door and Blast radius; a value marked "(inferred)" was a guess at planning time). When the planned door differs from the door you found, state both and the reason in the draft. When no ticket gives a door, say so.
