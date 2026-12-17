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

test("round 2 C2: manual checks are review rows signed only by the Decision owner", () => {
  const index = read("skills/break-down/references/ticket-index.md");
  assert.match(index, /^\| 01R \| \[<manual check> review\]\(01R-<slug>\.md\) \| 01 \| two-way \| \[ \] \|$/m);
  assert.match(index, /owner the Decision owner only/);
  assert.match(index, /A delegate never signs it, and a `User decision:` line does not replace it/);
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

test("round 2 A1–A6 amendments are in the skill text", () => {
  assert.match(read("skills/verify/references/record-format.md"), /^- SQ1: .* · Recommended: <answer and why> \| none$/m);
  assert.match(read("skills/verify/references/record-rules.md"), /"as expected"/);
  assert.match(read("skills/break-down/references/ticket-index.md"), /^Record format: 2$/m);
  assert.match(read("skills/break-down/references/ticket-index.md"), /written by the delegate itself in a fresh session, never by the session that implemented the candidate/);
  assert.match(read("skills/feedback/references/record-format.md"), /as `Fixed: <commit>; unconfirmed`; the next run reads that as fixed/);
  assert.match(read("skills/setup-project/references/docs-check.md"), /add the script to that tool's ignore list with a comment naming its source/);
  assert.match(read("skills/break-down/references/ticket-checks.md"), /gives the exact pattern and the file scope/);
});
