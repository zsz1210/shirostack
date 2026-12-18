# Probe kill set

Read this with [stored-state.md](stored-state.md) when a ticket names a stored-data probe (break-down's [ticket-checks.md](../../break-down/references/ticket-checks.md), check 10). The implementer runs it before the first independent review; the reviewer and verify read its table.

## Planted bugs

For a read-merge-write storage layer, plant each default bug below, one at a time, as a throwaway patch that is never committed. Run the probe with the ticket's seed and N on each. The probe must fail on every one and print the seed and run number of the failing run.

1. `reserialize`: fields the action did not touch are rewritten through parse then stringify.
2. `event-trust`: the value in a `storage` event is used as is, without a fresh read.
3. `write-after-failed-read`: the write goes ahead after the read failed.
4. `early-clear`: pending changes are cleared before `setItem` succeeds.
5. `unlocked-copy`: a backup or copy is made outside the lock.
6. `numeric-version`: the version is judged from its parsed number, not its stored text.
7. `quota-readonly`: a quota error marks the store read-only.

Add a bug when the layer has a write path these miss; never drop a default one.

## Probe properties

1. Expected values come from the probe's own model of the actions and injected failures, never from reading the storage layer's state or its decoder.
2. Start values include raw strings that a parse round trip distorts: a big integer, `1e400`, `1.50`, a boundary version, a duplicate key.
3. After each event is handled, assert on every instance still alive, and check every write, the writes on page open included, not only an instance after reload.

## Edge cases

- Single writer by design: run the default set anyway; mark the lock and event bugs (`event-trust`, `unlocked-copy`) `n/a: <reason>`.
- Behaviour the spec allows (for example an unlocked window the spec names in S6): keep the row with Result `allowed by S6`; never delete it.

## Record

In the ticket's `## Record`, under `Planted bugs: <sha the patches were applied to>`, write a `Bug | Result | Seed | Run` table with one row per bug. Result is `killed`, `survived`, `n/a: <reason>` or `allowed by <spec item>`. A survivor means the probe is fixed and the whole table rerun before review. The `Probe:` line's `kills:` names every killed bug.

The kill set is evidence for the review, not a replacement: a one-way-door ticket that changes stored data still needs its independent review or the owner's waiver.
