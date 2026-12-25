# NN-slug.md

Read this in step 5. `NN` is the two-digit ticket number, blocking tickets first.

```markdown
# NN - <title>

Spec: <path to the spec>
Status: ready

## Behavior delivered
<what a user or caller can do when this ticket lands>

## Covers
- [A2] <short text>
- [derived: <reason>] <criterion this slice needs>

## Acceptance checks
- [A2] <command narrowed to the named tests, or concrete observation steps>: <test classes or tests, "(new)" if not written yet>

## Expected write paths
- <file path>

## Blocked by
<ticket numbers, or "none". Write an edge added only because write paths overlap as "NN (write paths overlap)".>

## Risk
Door: <one-way | two-way> · Blast radius: <what breaks if this goes wrong> · Stakes: <what the user loses if it fails>

## Record
<empty at first; later `- User decision: <YYYY-MM-DD> <who>: <kind>[ <candidate sha>]: <what>` lines go here>
```

- An acceptance check is a command or steps whose result someone else can observe. Never write a vague check such as "confirm it works". The named tests are the default scope while building and fixing this ticket, plus any test that failed and the tests of anything else the fix touches; a wider run needs a project rule, cited in the Record.
- Mark a write path or risk you inferred because the spec lacked it with "(inferred)", for example `Door: two-way (inferred)`.
- Write the `Door:` line under `## Risk`, `Manual check:` lines under `## Acceptance checks`, and `User decision:`, `Manual check:` and `Manual check (advisory):` lines under `## Record`, outside code fences. Lines anywhere else do not count.
- A ticket carries enough to start from it alone and points to the spec instead of copying it.
- A review row's file `NNR-<slug>.md` has the same sections: Acceptance checks holds only `- Manual check: <what is looked at, on which surface, where the evidence goes>`, Blocked by is NN, Door two-way; its Record gets the lines in [spec-close-out.md](spec-close-out.md), Review rows.
- A stored-data ticket that check 10 of [ticket-checks.md](ticket-checks.md) gives a probe (every one but a low-stakes one) names it under Acceptance checks, for example `- Probe: 300 seeded runs (seed 42), two store instances, 20 % of reads, writes and lock requests failing; no saved item lost, unread value unchanged; kills: reserialize, early-clear, write-after-failed-read, unlocked-copy, event-trust`, with the planted bugs from verify's [probe-kill-set.md](../../verify/references/probe-kill-set.md).
