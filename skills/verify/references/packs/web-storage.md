# Pack: browser app with Web Storage

Optional. Read this with [probe-kill-set.md](../probe-kill-set.md) when the stored state is browser Web Storage (`localStorage` or `sessionStorage`) behind a read-merge-write layer, and when setting up a Vite app's local server. The general rules stay in [stored-state.md](../stored-state.md).

## Storage calls to fail

The probe injects failures of `getItem`, `setItem` and the lock request (`navigator.locks.request`), with at least two store instances on one `Storage` object (two tabs' worth).

## Planted bugs this stack adds

Beside the general set in the kill set:

1. `numeric-version`: the version is judged from its `JSON.parse`d number, not its stored text.
2. `quota-readonly`: a `QuotaExceededError` from `setItem` marks the store read-only.

In this stack the general bugs read: `reserialize` goes through `JSON.parse` then `JSON.stringify`; `event-trust` uses the value in a `storage` event without a fresh `getItem`; `early-clear` clears pending changes before `setItem` succeeds.

## Raw start values

Start values include strings a `JSON.parse` round trip changes: a big integer, `1e400`, `1.50`, a boundary version and a duplicate key.

## Example probe line

`- Probe: 300 seeded runs (seed 42), two store instances, 20 % of getItem, setItem and lock requests failing; no cleared level lost, unread value unchanged; kills: reserialize, event-trust, write-after-failed-read, early-clear, unlocked-copy, numeric-version, quota-readonly`

## Local server (Vite)

To start a Vite app's local server in a fresh worktree, link the dependencies first (`ln -s <repo>/node_modules node_modules`), then run `npx --no-install vite --host 127.0.0.1 --port <free> --strictPort`. Linking `node_modules` keeps the fresh worktree off the registry.
