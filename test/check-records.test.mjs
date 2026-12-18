// Tests for skills/verify/scripts/check-records.mjs. Run: node --test test/check-records.test.mjs
// Fixtures: test/fixtures/records/<case>/ is a project root (AGENTS.md + tasks/demo/).
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const repo = fileURLToPath(new URL("..", import.meta.url));
const script = join(repo, "skills/verify/scripts/check-records.mjs");
const fixture = (name) => join(repo, "test/fixtures/records", name);
const read = (p) => readFileSync(join(repo, p), "utf8");
const run = (args) => {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
};
const errors = (out) => out.split("\n").filter((l) => l.startsWith("error:"));

test("green: carried spec question, one-way stored data with review, PR-numbered clean ship note, delegated and owner decisions, a ticket named 05-check-verify-flow.md (folder from AGENTS.md)", () => {
  const r = run([fixture("green")]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /under tasks: .*OK$/m);
});

const greenCases = [
  ["green-review-waived", "one-way stored-data ticket ticked with the Decision owner's waiver"],
  ["green-review-found-must-fix", "a review with must-fix, Overall back to the executor and no tick"],
  ["green-rerun-later-wins", "a passing -2 rerun in the same minute wins over a failing original"],
  ["green-door-inferred", "a ticket Door line marked (inferred) is read as its door"],
  ["green-ship-note-quoted-tickets", "a quoted \"Tickets:\" in note prose is not a second field"],
];
for (const [name, what] of greenCases) {
  test(`${name}: ${what}`, () => {
    const r = run([fixture(name), "--records", "tasks/demo"]);
    assert.equal(r.code, 0, r.out);
  });
}

// [fixture, expected error count, pattern]
const redCases = [
  // C1 spec questions
  ["red-no-spec-questions", 1, /01-verify-abc1234-verification\.md: no `## Spec questions` section/],
  ["red-spec-question-not-in-index", 1, /index\.md:13: Open spec questions has no row for 01-verify-abc1234-verification\.md SQ1/],
  ["red-sq-duplicate-id", 1, /Spec questions id SQ1 is used twice/],
  ["red-sq-empty-text", 1, /row 01-verify-abc1234-verification\.md SQ1 has an empty Text cell/],
  ["red-sq-decided-no-where", 1, /status "decided" must be open, sent to grill, sent to grill \(owner: <why>\) or decided \(<where>\)/],
  // C2 stored state and independent review (must-fix 3)
  ["red-stored-rows-missing", 3, /Stored state has no row named exactly "failed read then write"/],
  ["red-stored-path-fail", 2, /Overall says ready for ship, but stored-state path "second writer" is fail/],
  ["red-stored-path-empty", 3, /Stored state row "failed read then write" needs a check and a result/],
  ["red-no-independent-review", 1, /Overall says ready for ship, but one-way door that changes stored data, with no `Independent review:`/],
  ["red-review-same-family", 2, /independent reviewer's family \(claude\) is the implementer's or the verifier's/],
  ["red-review-no-report", 3, /review line is incomplete \(missing report\)/],
  ["red-review-and-waiver", 3, /has both an `Independent review:` and an `Independent review waived:` line/],
  // Identity (must-fix 2)
  ["red-waiver-by-delegate", 2, /the waiver is signed by "coordinator \(delegated by alice, AGENTS\.md\)", not by the Decision owner "alice"/],
  ["red-waiver-by-delegate-plain", 3, /the waiver is signed by "coordinator", not by the Decision owner "alice"/],
  ["red-decision-delegate-no-marker", 1, /"coordinator" is a delegate and must sign as `coordinator \(delegated by alice, AGENTS\.md\)`/],
  ["red-decision-unlisted", 1, /"bob" is neither the Decision owner nor a listed delegate/],
  ["red-delegate-not-authorized", 1, /"coordinator" has no `Decision delegate: coordinator: <scope>` line/],
  ["red-delegate-prefix-name", 1, /"coordinator" has no `Decision delegate: coordinator: <scope>` line/],
  ["red-no-decision-owner", 1, /AGENTS\.md has no `Decision owner: <name>` line; add it/],
  // Done rule (must-fix 1, 4, 5)
  ["red-tick-not-ready", 1, /row 01 is ticked, but its latest verify record .* is not ready for ship \(spec axis inconclusive/],
  ["red-tick-overall-not-ready", 1, /row 01 is ticked, but .* not ready for ship \(Overall is "back to the executor"\)/],
  ["red-tick-open-must-fix", 1, /row 01 is ticked, but ship note 01-ship-abc1234\.md lists an open must-fix/],
  ["red-ship-note-pr-numbered", 2, /row 01 is ticked, but ship note 42-ship-abc1234\.md lists an open must-fix/],
  ["red-ship-note-no-tickets", 1, /42-ship-abc1234\.md: declares no `Tickets: NN, NN` field/],
  ["red-ship-note-empty-tickets", 1, /01-ship-abc1234\.md: Tickets field "" is not a list of two-digit ticket numbers/],
  ["red-ship-note-invalid-tickets", 1, /01-ship-abc1234\.md: Tickets field "all" is not a list/],
  ["red-ship-tickets-off-head", 2, /42-ship-abc1234\.md: has a `Tickets:` field outside its Head line/],
  ["red-ship-short-sha", 1, /42-ship-abc123\.md: file name is not `NN-ship-<short sha>\.md`/],
  ["red-verify-short-sha", 1, /01-verify-abc123-verification-2\.md: file name is not `NN-verify-/],
  ["red-door-in-prose", 2, /Overall says ready for ship, but one-way door that changes stored data/],
  // Door: index cell, else the ticket file; never unknown as two-way
  ["red-door-blank-ticket-one-way", 2, /Overall says ready for ship, but one-way door that changes stored data/],
  ["red-door-unknown", 1, /row 01: Door "sideways" is not one-way or two-way, and the ticket file has no `Door: one-way \| two-way` line/],
  // Done cell and table count
  ["red-done-cell-malformed", 1, /row 01: Done cell "\[x\] 2026-12-17" must be exactly \[ \] or \[x\]/],
  ["red-two-tickets-tables", 1, /index\.md:21: has 2 tickets tables/],
  // Duplicates
  ["red-overall-duplicate", 2, /has 2 `Overall:` lines; keep exactly one/],
  ["red-review-duplicate-mustfix", 3, /review line repeats field\(s\) must-fix/],
  ["red-rerun-same-minute", 1, /latest verify record 01-verify-abc1234-verification-2\.md is not ready for ship \(spec axis fail/],
  ["red-run-missing", 2, /no valid `Run: <YYYY-MM-DD HH:MM>`/],
  ["red-rerun-ambiguous", 1, /latest verify record is ambiguous/],
  // Index schema
  ["red-index-no-hash-column", 1, /index\.md:5: tickets table lacks column\(s\) #/],
  ["red-index-short-row", 1, /index\.md:7: row has 1 cells, its table header has 5/],
  // Fourth review
  ["red-duplicate-stored-state", 1, /has 2 `## Stored state` sections; keep exactly one/],
  ["red-duplicate-spec-questions", 1, /has 2 `## Spec questions` sections; keep exactly one/],
  ["red-waiver-in-fence", 2, /one-way door that changes stored data, with no `Independent review:`/],
  ["red-waiver-outside-scope", 2, /one-way door that changes stored data, with no `Independent review:`/],
  ["red-decision-in-fence", 1, /row 01 is ticked, but its latest verify record .* is not ready for ship/],
  ["red-decision-outside-record", 2, /01-demo\.md: has 1 `User decision:` line\(s\) outside its `## Record` section/],
  ["red-door-in-fence", 2, /one-way door that changes stored data/],
  ["red-ship-mustfix-none-sentence", 1, /ship note 01-ship-abc1234\.md lists an open must-fix/],
  ["red-ship-mustfix-after-none", 1, /ship note 01-ship-abc1234\.md lists an open must-fix/],
  ["red-index-row-no-trailing-pipe", 1, /index\.md:7: row 01 is ticked, but its latest verify record/],
  ["red-row-links-other-ticket", 2, /row 01: Ticket link "04-demo\.md" is not this row.s own ticket file/],
  ["red-rerun-suffix-one", 2, /verification-1\.md: rerun number -1 is invalid/],
  ["red-rerun-suffix-zero", 2, /verification-0\.md: rerun number -0 is invalid/],
  // Fifth review
  ["red-stored-none-with-table", 3, /Stored state says none but has a table or probes under it/],
  ["red-stored-none-with-table-no-review", 3, /one-way door that changes stored data, with no `Independent review:`/],
  ["red-row-other-slug", 2, /name ticket 01-demo\.md in their `Ticket:` field, not 01-other\.md/],
  ["red-duplicate-row-number", 1, /index\.md:8: ticket number 01 is used by 2 rows/],
  ["red-reviewer-no-model", 3, /review line is incomplete/],
];
for (const [name, count, pattern] of redCases) {
  test(`${name}: exits 1 with a file and row message`, () => {
    const r = run([fixture(name), "--records", "tasks/demo"]);
    assert.equal(r.code, 1, r.out);
    assert.equal(errors(r.out).length, count, r.out);
    assert.match(r.out, pattern);
  });
}

test("usage errors: missing folder, a file as folder, unknown option", () => {
  assert.equal(run([fixture("green"), "--records", "nope"]).code, 2);
  const r = run([fixture("green"), "--records", "AGENTS.md"]);
  assert.equal(r.code, 2);
  assert.match(r.out, /AGENTS\.md is not a folder/);
  assert.equal(run(["--nope"]).code, 2);
});

// --rev resolves the revision once and reads committed records, not the working tree.
const tmp = mkdtempSync(join(tmpdir(), "check-records-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
test("--rev reads the committed records, not the working tree", () => {
  cpSync(fixture("red-tick-not-ready"), tmp, { recursive: true });
  const git = (...a) => spawnSync("git", ["-C", tmp, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...a], { encoding: "utf8" });
  git("init", "-q");
  git("add", ".");
  assert.equal(git("commit", "-qm", "red").status, 0);
  writeFileSync(join(tmp, "tasks/demo/01-demo.md"), "# 01\n\n## Record\n- User decision: 2026-12-17 alice: accept-candidate abc1234: accept the manual check as done.\n");
  assert.equal(run([tmp, "--records", "tasks/demo"]).code, 0);
  const r = run([tmp, "--rev", "HEAD", "--records", "tasks/demo"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /row 01 is ticked/);
  assert.match(r.out, /at HEAD \([0-9a-f]{12}\)/);
  const dot = run([tmp, "--rev", "HEAD", "--records", "./tasks/demo"]);
  assert.equal(dot.code, 1, dot.out);
  assert.match(dot.out, /row 01 is ticked/);
  assert.equal(run([tmp, "--rev", "no-such-rev", "--records", "tasks/demo"]).code, 2);
});

// CRLF line ends read the same as LF.
test("CRLF copy of the green fixture passes", () => {
  const dir = mkdtempSync(join(tmpdir(), "check-records-crlf-"));
  try {
    cpSync(fixture("green"), dir, { recursive: true });
    const crlf = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) crlf(p); else writeFileSync(p, readFileSync(p, "utf8").replace(/\n/g, "\r\n")); } };
    crlf(dir);
    const r = run([dir]);
    assert.equal(r.code, 0, r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// The lightweight path (verify's references/lightweight.md) keeps its one record directly in the Task records
// folder and promises the record check never reads it; the spec folders beside it are still checked.
test("lightweight path: a light record in the Task records folder is skipped; spec folders are still checked", () => {
  const dir = mkdtempSync(join(tmpdir(), "check-records-light-"));
  try {
    cpSync(fixture("green"), dir, { recursive: true });
    const light = read("skills/verify/references/lightweight.md").match(/```markdown\n([\s\S]*?)```/)[1];
    writeFileSync(join(dir, "tasks/20261219-light-fix-typo.md"), light.replace(/<[^>]*>/g, "x"));
    const r = run([dir]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^check-records: 1 spec folder\(s\) checked, under tasks: .*OK$/m);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// The ticket template's Risk line carries Stakes after the door; check-records still reads the door from it
// (the fixture's index leaves Door blank, and its record writes stored data with no independent review).
test("ticket template Risk line with Stakes: the door it names is the door the check reads", () => {
  const risk = read("skills/break-down/references/ticket-file.md").match(/^Door: <one-way \| two-way> · .*$/m)[0];
  for (const door of ["two-way", "one-way"]) {
    const dir = mkdtempSync(join(tmpdir(), "check-records-stakes-"));
    try {
      cpSync(fixture("red-door-blank-ticket-one-way"), dir, { recursive: true });
      const ticket = join(dir, "tasks/demo/01-demo.md");
      const line = risk.replace("<one-way | two-way>", door).replace(/<[^>]*>/g, "x");
      writeFileSync(ticket, readFileSync(ticket, "utf8").replace(/^Door: .*$/m, line));
      const r = run([dir, "--records", "tasks/demo"]);
      if (door === "two-way") assert.equal(r.code, 0, r.out);
      else { assert.equal(r.code, 1, r.out); assert.match(r.out, /one-way door that changes stored data/); }
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});
