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
