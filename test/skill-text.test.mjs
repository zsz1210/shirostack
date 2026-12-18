// Regression tests for rules that live only in skill text. Run: node --test test/skill-text.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const repo = fileURLToPath(new URL("..", import.meta.url));
const read = (p) => readFileSync(join(repo, p), "utf8");
// The text of step `n` of a SKILL.md, from its heading to the next `## `.
const step = (text, n) => text.split(/^## /m).find((s) => s.startsWith(`${n}. `)) ?? "";
const doneWhen = (s) => (s.match(/^Done when .*$/m) || [""])[0];

test("verify C3: a read-only run is exempt from the clean worktree, the record file and the record check", () => {
  const skill = read("skills/verify/SKILL.md");
  assert.match(doneWhen(step(skill, 1)), /a clean worktree \(or "read-only run"\)/);
  assert.match(step(skill, 1), /In a read-only run, create nothing/);
  const s6 = step(skill, 6);
  assert.match(s6, /In a read-only run, write no file and run no record check/);
  assert.match(doneWhen(s6), /\(read-only run\) the reply holds the full record text marked as neither saved nor checked/);
  const preflight = read("skills/verify/references/preflight.md");
  assert.match(preflight, /exempt from three things .*the clean worktree.*writing the record file.*running the record check/);
  assert.doesNotMatch(preflight, /If the runner cannot write the record file either/);
});

test("verify hand-back points to the whole Done rule, not just 'may be ticked'", () => {
  const s6 = step(read("skills/verify/SKILL.md"), 6);
  assert.doesNotMatch(s6, /the ticket may be ticked/);
  assert.match(s6, /whole Done rule/);
});

test("ship note: Tickets field on the Head line, and 'verified' requires Overall ready for ship", () => {
  const note = read("skills/ship/references/note-format.md");
  assert.match(note, /^Head: <full sha> · Tickets: <NN, NN> · /m);
  assert.match(note, /- verified: <tickets whose record is current, Mode verification, with Overall "ready for ship">/);
});

test("ship: Tickets field is required, and merge-risk orders reruns numerically", () => {
  assert.match(read("skills/ship/references/note-format.md"), /`Tickets:` field is required/);
  assert.match(read("skills/ship/references/merge-risk.md"), /highest `-N` rerun number \(numeric: `-10` after `-9`\)/);
  assert.match(read("skills/break-down/references/ticket-index.md"), /A delegate's scope is recorded for people; the check does not read it\./);
});

test("identity lines are documented where they are written and read", () => {
  assert.match(read("skills/setup-project/references/managed-block.md"), /^Decision owner: <the user's name>$/m);
  assert.match(read("skills/break-down/references/ticket-index.md"), /exactly the AGENTS\.md `Decision owner:` name/);
  assert.match(read("skills/verify/references/stored-state.md"), /exactly the name on the AGENTS\.md `Decision owner:` line/);
});

test("round 2 C2: manual checks are review rows; only the Decision owner signs a Manual check: line", () => {
  const index = read("skills/break-down/references/ticket-index.md");
  assert.match(index, /^\| 01R \| \[<manual check> review\]\(01R-<slug>\.md\) \| 01 \| two-way \| \[ \] \|$/m);
  // Round 3 relaxed the review row (a delegate may write an advisory observation), not the owner's signature.
  assert.match(index, /Only the Decision owner signs `- Manual check: <YYYY-MM-DD> <Decision owner>: <result>`/);
  assert.match(index, /A delegate never writes a plain `Manual check:` line, and a `User decision:` line replaces neither/);
  assert.match(index, /Frontier is never "none" while any row, review rows included, is unticked/);
  assert.match(step(read("skills/break-down/SKILL.md"), 3), /Give every named manual check its own review row/);
  assert.match(read("skills/verify/references/record-rules.md"), /do not mark the criterion inconclusive for it/);
});

test("round 2 C1: stored-data probe before review, and the review loop stops after 3 rounds", () => {
  assert.match(read("skills/break-down/references/ticket-checks.md"), /injected failures of every storage call \(`getItem`, `setItem`, the lock request\)/);
  const stored = read("skills/verify/references/stored-state.md");
  assert.match(stored, /it is the evidence for "failed read then write" and "second writer"/);
  assert.match(stored, /at most 3 review rounds with must-fix\. From round 4 on, the review covers only the diff since the last reviewed candidate plus the stored-data probe's result/);
  assert.match(stored, /the Decision owner, who alone may accept a known limitation or stop the loop \(a delegate never does\)/);
});

test("round 2 C3: one close-out order, pointed to from verify and ship; record-only commits keep a record current", () => {
  assert.match(read("skills/break-down/references/ticket-index.md"), /Close-out, in this order for every ticket: \(1\) verify writes its record; \(2\) .*\(3\) one record commit .*\(4\) \[ship\]/);
  assert.match(step(read("skills/verify/SKILL.md"), 6), /close-out order in break-down's/);
  const ship = read("skills/ship/SKILL.md");
  assert.match(step(ship, 1), /close-out order of break-down's/);
  assert.match(step(ship, 5), /call an item missing only when the head index has no row for it/);
  assert.match(read("skills/ship/references/merge-risk.md"), /they are record-only: the record stays current, and the note lists those commits on one line/);
});

test("round 2 C4: preflight.mjs is the preflight, before dispatch and in step 1", () => {
  const pf = read("skills/verify/references/preflight.md");
  assert.match(pf, /\[scripts\/preflight\.mjs\]\(\.\.\/scripts\/preflight\.mjs\)/);
  assert.match(pf, /does not dispatch while a needed operation is refused/);
  assert.match(read("skills/feedback/SKILL.md"), /\[preflight\.mjs\]\(\.\.\/verify\/scripts\/preflight\.mjs\)/);
  assert.match(step(read("skills/feedback/SKILL.md"), 1), /Run \[preflight\.mjs\]/);
});

test("round 3: three blocking levels; only one-way doors block, advisory lines never fail", () => {
  const close = read("skills/break-down/references/spec-close-out.md");
  assert.match(close, /^- Hard block: a one-way door\. Only the Decision owner signs the independent review waiver/m);
  assert.match(close, /^- Contradiction: records that disagree, .*ship note whose status word differs from the index\. The record check fails these\./m);
  assert.match(close, /^- Advisory: unfinished but reversible work, .*prints `advisory:` lines and still exits 0\. These never block a tick, a merge or the next round\./m);
  const index = read("skills/break-down/references/ticket-index.md");
  assert.match(index, /it must exit 0, and its `advisory:` lines say what is still owed without failing it/);
  assert.match(index, /closed by the spec close-out in \[spec-close-out\.md\]\(spec-close-out\.md\)/);
  // The waiver stays a hard block.
  assert.match(read("skills/verify/references/stored-state.md"), /A delegate never signs a waiver\./);
});

test("round 3 C4: non-blocking spec close-out, Owner review list, status syntax", () => {
  const close = read("skills/break-down/references/spec-close-out.md");
  assert.match(close, /^## Owner review \(advisory\)\n- <row or item>: <what to look at> · <evidence path> · status: pending \| reviewed <YYYY-MM-DD>$/m);
  assert.match(close, /Trigger: the last implementing row \(not a review row\) is ticked\. Frontier may say `spec close-out: grill on <n> rows`; it is a hint, not a condition\./);
  assert.match(close, /One grill amendment answers every `sent to grill` row and every undecided `spec OQn`\. The change that edits the spec sets each answered row to `decided \(spec amendment <date> Qn\)`/);
  assert.match(close, /answer every reversible question by its `Recommended:` answer/);
  assert.match(close, /Write it as `decided \(advisory: owner review, <YYYY-MM-DD>\)` and add it to Owner review/);
  assert.match(close, /Only a one-way-door question waits for the owner, written `sent to grill \(owner: <why>\)`/);
  assert.match(close, /`decided \(owner accepts as open, <YYYY-MM-DD>\)`/);
  assert.match(close, /The close-out never blocks a review row's tick, a merge or the next round/);
  assert.match(close, /Pending items are reported as advisory and never fail the check/);
  const index = read("skills/break-down/references/ticket-index.md");
  assert.match(index, /Status `open`, `sent to grill`, `sent to grill \(owner: <why>\)` or `decided \(<where>\)`/);
  assert.match(index, /Before the last implementing row \(not a review row\) is ticked, no row is still `open`/);
  assert.match(index, /A `\.md` path inside `decided \(<where>\)` must exist/);
});

test("round 3 C4: grill hands an amendment back with answers: <record> SQn", () => {
  const s6 = step(read("skills/grill/SKILL.md"), 6);
  assert.match(s6, /^- Amendment hand-back: .*add a note `Amendment <YYYY-MM-DD>` with `answers: <record> SQn` for each index row it answers; a row cited only for background gets no `answers:`/m);
  assert.match(s6, /In the same change, set each answered row to `decided \(spec amendment <date> Qn\)`/);
  assert.match(s6, /stale \(such as a Covers line\) in that ticket's Record, but never edit acceptance text that was already verified/);
  assert.match(doneWhen(s6), /every row an amendment answers has an `answers:` line and is decided in the same change/);
  assert.match(step(read("skills/grill/SKILL.md"), 3), /witness in its own .Witness. column/);
});

test("round 3 NNR: review rows do not hold the spec open; a delegate writes Manual check (advisory)", () => {
  const index = read("skills/break-down/references/ticket-index.md");
  assert.doesNotMatch(index, /The spec is complete only when every review row is ticked/);
  assert.doesNotMatch(index, /owner the Decision owner only/);
  assert.match(index, /A delegate may write `- Manual check \(advisory\): <YYYY-MM-DD> <delegate>: <notes>` instead/);
  assert.match(index, /An unticked review row does not hold the spec open\./);
  const close = read("skills/break-down/references/spec-close-out.md");
  assert.match(close, /It is an observation, not the owner's confirmation, and it does not tick the row by itself\./);
  assert.match(close, /A ticked review row with only advisory lines is reported as advisory until the owner signs\. A plain `Manual check:` line signed by anyone but the owner fails the check\./);
});

test("round 3 O5: ship notes copy the index's status words", () => {
  const note = read("skills/ship/references/note-format.md");
  assert.match(note, /- open spec questions: <record SQn, short text, status word copied from the index at Head>/);
  assert.match(note, /copied, never paraphrased: a `sent to grill` row is not "open"\. An item may go without a status word/);
  assert.match(step(read("skills/ship/SKILL.md"), 5), /with each row's status word copied from the index \(`open`, `sent to grill`\), never reworded/);
});

test("round 2 A1–A6 amendments are in the skill text", () => {
  assert.match(read("skills/verify/references/record-format.md"), /^- SQ1: .* · Recommended: <answer and why> \| none$/m);
  assert.match(read("skills/verify/references/record-rules.md"), /"as expected"/);
  assert.match(read("skills/break-down/references/ticket-index.md"), /^Record format: 2$/m);
  assert.match(read("skills/break-down/references/ticket-index.md"), /written by the delegate itself in a fresh session, never by the session that implemented the candidate/);
  assert.match(read("skills/feedback/references/record-format.md"), /as `Fixed: <commit>; unconfirmed`; the next run reads that as fixed/);
  assert.match(read("skills/setup-project/references/docs-check.md"), /add the script to that tool's ignore list with a comment naming its source/);
  assert.match(read("skills/break-down/references/ticket-checks.md"), /gives the exact pattern and the file scope/);
});

test("round 3 C2: preflight checks the runner's session tool rules before dispatch", () => {
  const pf = read("skills/verify/references/preflight.md");
  assert.match(pf, /`refused \(session\): no allow rule for <command>` or `denied by <rule>`/);
  assert.match(pf, /pass that runner's real rules: `--allowed-tools "<rules>"` and `--disallowed-tools "<rules>"` exactly as the runner gets them, or `--settings <file>`/);
  assert.match(pf, /`Bash\(node:\*\)` allows `node probe\.mjs`, not what the probe runs/);
  assert.match(pf, /Without rules the summary says `session allowlist not checked`, which is not a pass/);
  assert.match(pf, /add `--human-present`: a missing rule prints `needs approval` and the dispatcher decides/);
  assert.match(pf, /`--read-only` creates nothing and skips the session check/);
  assert.match(pf, /every ticket's `Preflight check:` line too/);
  assert.match(read("skills/feedback/SKILL.md"), /passing the runner's tool rules \(`--allowed-tools` and `--disallowed-tools`, or `--settings`\)/);
  assert.match(read("skills/break-down/references/ticket-checks.md"), /^12\. Preflight checks: .*adds a line `Preflight check: <command>` to the ticket.*tries it with `--check`/m);
});

test("round 3 C1: one shared preflight-server row, --setup, <free>, npx --no-install, environment vs permission", () => {
  const block = read("skills/setup-project/references/managed-block.md");
  assert.match(block, /^\| preflight-server \| --setup "ln -s <repo>\/node_modules node_modules" --server "npx --no-install vite --host 127\.0\.0\.1 --port <free> --strictPort" \| .*before dispatch, in verify step 1 and in feedback\. \|$/m);
  const pf = read("skills/verify/references/preflight.md");
  assert.match(pf, /`--setup` runs in the throwaway worktree before `--server` and each `--check`, which run there too; `<free>` in the server becomes a free loopback port; every `npx` runs as `npx --no-install`/);
  assert.match(pf, /`refused \(permission\): <text>` \(EACCES, EPERM, sandbox\); `refused \(environment\): <text>` \(it started and failed: a missing module, a taken port\)/);
  assert.match(pf, /`refused \(environment\)` is fixed in the setup or the `preflight-server` row, not by granting permissions/);
  assert.match(read("skills/feedback/SKILL.md"), /with the AGENTS\.md `preflight-server` row as `--setup` and `--server`/);
});

test("round 3 O1: numeric and 'can happen' criteria carry a Witness, and break-down's gate requires it", () => {
  const grill = step(read("skills/grill/SKILL.md"), 3);
  assert.match(grill, /numeric target or a "can happen" claim a witness in its own `Witness` column/);
  assert.match(grill, /a `Witness: …` line under the criterion/);
  assert.match(grill, /A bound that shows only a necessary condition is not a witness/);
  assert.match(grill, /When a later answer tightens a settled criterion, re-check its witness before you restate it/);
  assert.match(doneWhen(grill), /every numeric or "can happen" criterion has a witness/);
  const gate = step(read("skills/break-down/SKILL.md"), 1);
  assert.match(gate, /a criterion with a numeric target or a "can happen" claim has a missing or empty `Witness`/);
  assert.match(gate, /`n\/a` counts only for a criterion with neither/);
  assert.match(gate, /The gate checks only that the witness is there; whether it holds stays a judgment/);
  assert.match(doneWhen(gate), /missing criteria and witnesses are listed/);
});

test("round 3 C3: the probe names its kills from a 7-bug default set with 3 probe properties", () => {
  const killSet = "](../../verify/references/probe-kill-set.md)";
  const file = read("skills/break-down/references/ticket-file.md");
  assert.match(file, /^- A stored-data ticket names its probe .*`- Probe: .*; kills: [^`]+`/m);
  assert.match(file, /`kills: <named planted bugs>`/);
  assert.ok(file.includes(killSet));
  const checks = read("skills/break-down/references/ticket-checks.md");
  assert.match(checks, /^10\. Stored data: .*Its `Probe:` line ends with `kills: <named planted bugs>`/m);
  assert.ok(checks.includes(killSet));
  const stored = read("skills/verify/references/stored-state.md");
  assert.match(stored, /Before the first independent review, the implementer plants the bugs in \[probe-kill-set\.md\]\(probe-kill-set\.md\) one at a time as throwaway patches \(the default 7 for a read-merge-write storage layer\)/);
  assert.match(stored, /print the seed and run number, and have the three probe properties there\. The results table goes in the ticket's Record/);
  assert.match(stored, /The kill set never replaces the independent review/);
  const ks = read("skills/verify/references/probe-kill-set.md");
  const section = (title) => ks.split(/^## /m).find((s) => s.startsWith(title)) ?? "";
  const bugs = (section("Planted bugs").match(/^\d+\. `[a-z-]+`/gm) ?? []).map((b) => b.replace(/^\d+\. `|`$/g, ""));
  assert.deepEqual(bugs, ["reserialize", "event-trust", "write-after-failed-read", "early-clear", "unlocked-copy", "numeric-version", "quota-readonly"]);
  for (const b of bugs) assert.ok(file.includes(b), `ticket-file's Probe example kills ${b}`);
  assert.match(section("Planted bugs"), /throwaway patch that is never committed/);
  assert.match(section("Planted bugs"), /print the seed and run number/);
  assert.equal((section("Probe properties").match(/^\d+\. /gm) ?? []).length, 3);
  assert.match(section("Probe properties"), /never from reading the storage layer's state or its decoder/);
  assert.match(section("Probe properties"), /a big integer, `1e400`, `1\.50`, a boundary version, a duplicate key/);
  assert.match(section("Probe properties"), /the writes on page open included, not only an instance after reload/);
  assert.match(section("Edge cases"), /Single writer by design: run the default set anyway/);
  assert.match(section("Edge cases"), /Result `allowed by S6`; never delete it/);
  assert.match(section("Record"), /`Bug \| Result \| Seed \| Run` table/);
  assert.match(section("Record"), /still needs its independent review or the owner's waiver/);
});
