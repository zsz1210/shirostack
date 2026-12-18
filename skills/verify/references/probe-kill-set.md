# Probe kill set

Read this with [stored-state.md](stored-state.md) when a ticket names a stored-data probe (break-down's [ticket-checks.md](../../break-down/references/ticket-checks.md), check 10). The implementer runs it before the first independent review; the reviewer and verify read its table.

## Planted bugs

Plant each bug below in the storage layer, one at a time, as a throwaway patch that is never committed, in a throwaway worktree under scratch. Run the probe with the ticket's seed and N on each. The probe must fail on every one and print the seed and run number of the failing run. The general set, one or two per required path:

1. `reserialize` (prior state survives): fields the action did not touch are rewritten through a decode then encode.
2. `early-clear` (fail then retry): pending changes are cleared before the write succeeds.
3. `write-after-failed-read` (failed read then write): the write goes ahead after the read failed.
4. `unlocked-copy` (second writer): a backup or copy is made outside the lock.
5. `event-trust` (second writer): another writer's change notice is used as is, without a fresh read.

A stack pack adds the bugs its storage API invites: [packs/web-storage.md](packs/web-storage.md) for browser Web Storage. Add a bug when the layer has a write path these miss; never drop one.

## Probe properties

1. Expected values come from the probe's own model of the actions and injected failures, never from reading the storage layer's state or its decoder.
2. Start values include raw values a decode round trip distorts (the stack pack lists them).
3. After each event is handled, assert on every instance still alive, and check every write, the writes on open included, not only an instance after reload.

## Edge cases

- Single writer by design: run the set anyway; mark the second-writer bugs `n/a: <reason>`.
- Behaviour the spec allows (for example an unlocked window the spec names in S6): keep the row with Result `allowed by S6`; never delete it.

## Record

In the ticket's `## Record`, under `Planted bugs: <sha the patches were applied to>`, write a `Bug | Result | Seed | Run` table with one row per bug. Result is `killed`, `survived`, `n/a: <reason>` or `allowed by <spec item>`. A survivor means the probe is fixed and the whole table rerun before review. The `Probe:` line's `kills:` names every killed bug. The kill set is evidence for the review, never a replacement for it.
