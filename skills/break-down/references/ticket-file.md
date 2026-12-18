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
- <command from the AGENTS.md Commands table, or concrete observation steps>

## Expected write paths
- <file path>

## Blocked by
<ticket numbers, or "none". Write an edge added only because write paths overlap as "NN (write paths overlap)".>

## Risk
Door: <one-way | two-way> · Blast radius: <what breaks if this goes wrong>

## Record
<empty at first; later `- User decision: <YYYY-MM-DD> <who>: <kind>[ <candidate sha>]: <what>` lines go here>
```

- An acceptance check is a command or steps whose result someone else can observe. Never write a vague check such as "confirm it works".
- Mark a write path or risk you inferred because the spec lacked it with "(inferred)", for example `Door: two-way (inferred)`.
- The record check reads only, outside code fences: the `Door:` line under `## Risk`, `Manual check:` lines under `## Acceptance checks`, and `User decision:`, `Manual check:`, `Manual check (advisory):` and `Spec OQn … decided` lines under `## Record`.
- A ticket carries enough to start from it alone and points to the spec instead of copying it.
- A review row's file `NNR-<slug>.md` has the same sections: Acceptance checks holds only `- Manual check: <what is looked at, on which surface, where the evidence goes>`, Blocked by is NN, Door two-way; its Record gets `- Manual check: <YYYY-MM-DD> <Decision owner>: <result>`, or a delegate's `- Manual check (advisory): <YYYY-MM-DD> <delegate>: <notes>`.
- A stored-data ticket names its probe under Acceptance checks, for example `- Probe: 300 seeded runs (seed 42), two store instances, 20 % of getItem, setItem and lock requests failing; no cleared level lost, unread value unchanged; kills: reserialize, event-trust, write-after-failed-read, early-clear, unlocked-copy, numeric-version, quota-readonly`. `kills: <named planted bugs>` names the planted bugs the probe fails on, from verify's [probe-kill-set.md](../../verify/references/probe-kill-set.md).
