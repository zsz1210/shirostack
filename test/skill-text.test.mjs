// Consistency tests across the skill text: each record template and vocabulary list must agree everywhere
// the skills name it. Wording is not pinned here.
// Run: node --test test/skill-text.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const repo = fileURLToPath(new URL("..", import.meta.url));
const read = (p) => readFileSync(join(repo, p), "utf8");
// The record vocabulary the skills share.
const RECORD_FORMAT = "3";
const KINDS = ["answer-sq", "accept-candidate", "accept-limitation", "waive-review"];
const OWNER_ONLY = ["accept-limitation", "waive-review"];
const OVERALL = ["ready for ship", "back to the executor", "the user decides", "partial", "self-check passed", "independent review outstanding"];
const PATHS = ["prior state survives", "fail then retry", "failed read then write", "second writer"];
const REVIEW_FIELDS = ["reviewer", "implementer", "verifier", "candidate", "must-fix", "report"];
const STATUS_WORDS = ["pass", "fail", "skip", "not run", "missing", "planned"];

test("the ticket-index template writes the current Record format and the tickets table", () => {
  const index = read("skills/break-down/references/ticket-index.md");
  assert.match(index, new RegExp(`^Record format: ${RECORD_FORMAT}$`, "m"));
  assert.match(index, /^\| # \| Ticket \| Blocked by \| Door \| Done \|$/m);
});

test("decision kinds: record-rules.md documents exactly the record's decision kinds, owner-only ones as such", () => {
  const rules = read("skills/verify/references/record-rules.md");
  const decisions = rules.split(/^## /m).find((s) => s.startsWith("Decisions")) ?? "";
  const documented = [...decisions.matchAll(/^ {2}- `([a-z-]+)/gm)].map((m) => m[1]);
  assert.deepEqual(documented, KINDS);
  for (const k of OWNER_ONLY) assert.match(decisions, new RegExp(`^ {2}- \`${k}\\b.*The Decision owner only\\.`, "m"));
  // The delegate line setup-project writes is the grammar record-rules.md documents.
  const delegate = read("skills/setup-project/references/managed-block.md").match(/^Decision delegate: .*$/m)[0];
  assert.ok(decisions.includes(`\`${delegate}\``), delegate);
  assert.match(read("skills/break-down/references/ticket-file.md"), /`- User decision: <YYYY-MM-DD> <who>: <kind>\[ <candidate sha>\]: <what>`/);
});

test("record-format.md's Overall values and stored-state.md's paths are the record vocabulary", () => {
  const overall = read("skills/verify/references/record-format.md").match(/^Overall: <(.*)>$/m)[1].split(" | ");
  assert.deepEqual(overall, OVERALL);
  const rows = read("skills/verify/references/stored-state.md").split(/^## /m).find((s) => s.startsWith("Record rows")) ?? "";
  for (const p of PATHS) assert.ok(rows.includes(`\`${p}\``), `stored-state.md names the path "${p}"`);
});

test("the independent review line template has every required field", () => {
  const line = read("skills/verify/references/stored-state.md").match(/^Independent review: .*$/m)[0];
  for (const f of REVIEW_FIELDS) assert.match(line, new RegExp(`· ${f}: `, "i"), f);
});

test("the ship note's Head line carries the Tickets field", () => {
  assert.match(read("skills/ship/references/note-format.md"), /^Head: <full sha> · Tickets: <NN, NN> · /m);
});

test("the quality baseline lists exactly the status words", () => {
  const baseline = read("skills/setup-project/references/quality-baseline.md").match(/^- Status is exactly one of: (.*?)\. /m)[1];
  assert.deepEqual([...baseline.matchAll(/`([^`]+)`/g)].map((m) => m[1]), STATUS_WORDS);
});

test("the ticket-file Probe example kills only planted bugs the kill set or a pack defines", () => {
  const defined = [read("skills/verify/references/probe-kill-set.md"), read("skills/verify/references/packs/web-storage.md")]
    .flatMap((t) => [...t.matchAll(/^\d+\. `([a-z-]+)`/gm)].map((m) => m[1]));
  const kills = read("skills/break-down/references/ticket-file.md").match(/`- Probe: .*; kills: ([^`]+)`/)[1].split(/,\s*/);
  for (const k of kills) assert.ok(defined.includes(k), `${k} is a defined planted bug`);
});

// Fix round 1 (stabilize-codex-review.md, MUST-FIX 9): whether a stored-data ticket gets a probe is decided in one
// place, ticket-checks check 10 (which takes low stakes from verify's stored-state.md); the ticket template points there.
test("the ticket template's probe line defers to ticket-checks check 10, which reads the stakes from stored-state.md", () => {
  const probe = read("skills/break-down/references/ticket-file.md").split("\n").find((l) => l.includes("- Probe:"));
  assert.match(probe, /\]\(ticket-checks\.md\)/);
  const check10 = read("skills/break-down/references/ticket-checks.md").split("\n").find((l) => l.startsWith("10. "));
  assert.match(check10, /\]\(\.\.\/\.\.\/verify\/references\/stored-state\.md\)/);
});
