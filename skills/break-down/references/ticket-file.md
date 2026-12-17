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
<empty at first; later `- User decision: <YYYY-MM-DD> <who>: <what>` lines go here>
```

- An acceptance check is a command or steps whose result someone else can observe. Never write a vague check such as "confirm it works".
- Mark a write path or risk you inferred because the spec lacked it with "(inferred)", for example `Door: two-way (inferred)`.
- The record check reads only the `Door:` line under `## Risk` and `User decision:` lines under `## Record`, outside code fences.
- A ticket carries enough to start from it alone and points to the spec instead of copying it.
