# Wide changes

Read this in step 3 when the change is mechanical and touches the whole codebase, such as a rename or a shared type change.

A vertical slice cannot hold such a change, and one ticket that touches everything cannot be reviewed. Split it with expand-contract (also called parallel change):

1. Expand: one ticket adds the new path beside the old one. Old callers keep working.
2. Migrate: one or more tickets move callers to the new path, each Blocked by the expand ticket. Migrate tickets with disjoint write paths can run in parallel; split them by directory or module so the paths do not overlap.
3. Contract: one ticket deletes the old path, Blocked by every migrate ticket. Its acceptance check shows that nothing uses the old path.

Every ticket lands green: after each one, the project's checks pass and the code works.

Plan a broken middle (outcome-oriented execution), where checks fail between tickets until the last one lands, only when expand-contract is impossible. Present it as a one-way door in step 4, and use it only when the user explicitly chooses it.
