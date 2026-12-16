// Tests for skills/verify/scripts/check-records.mjs. Run: node --test test/check-records.test.mjs
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const repo = fileURLToPath(new URL("..", import.meta.url));
const script = join(repo, "skills/verify/scripts/check-records.mjs");
const fixture = (name) => join(repo, "test/fixtures/records", name);
const run = (args) => {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
};
const errors = (out) => out.split("\n").filter((l) => l.startsWith("error:"));

test("green: spec questions carried, stored-state rows, review line, delegated decision (folder from the AGENTS.md pointer)", () => {
  const r = run([fixture("green")]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /under tasks: .*OK$/m);
});

test("green: one-way stored-data ticket ticked with the user's waiver", () => {
  const r = run([fixture("green-review-waived"), "--records", "tasks/demo"]);
  assert.equal(r.code, 0, r.out);
});

test("green: a review that found must-fix, with Overall back to the executor and no tick, is not an error", () => {
  const r = run([fixture("green-review-found-must-fix"), "--records", "tasks/demo"]);
  assert.equal(r.code, 0, r.out);
});

const redCases = [
  // C1
  ["red-no-spec-questions", 1, /01-verify-abc1234-verification\.md: no `## Spec questions` section/],
  ["red-spec-question-not-in-index", 1, /index\.md:13: Open spec questions has no row for 01-verify-abc1234-verification\.md SQ1/],
  // C2
  ["red-stored-rows-missing", 2, /Stored state has no row for required path "failed read then write"/],
  ["red-no-independent-review", 1, /Overall says ready for ship, but one-way door that changes stored data, with no `Independent review:`/],
  ["red-review-same-family", 1, /independent reviewer's family \(claude\) is the implementer's or the verifier's/],
  ["red-waiver-by-delegate", 1, /only the user may waive the independent review/],
  // C6
  ["red-tick-not-ready", 1, /index\.md:7: row 01 is ticked, but its latest verify record .* is not ready for ship \(spec axis inconclusive/],
  ["red-tick-open-must-fix", 1, /index\.md:7: row 01 is ticked, but ship note 01-ship-abc1234\.md lists an open must-fix/],
  ["red-delegate-not-authorized", 1, /AGENTS\.md has no `Decision delegate: coordinator` line/],
];
for (const [name, count, pattern] of redCases) {
  test(`${name}: exits 1 with a file and row message`, () => {
    const r = run([fixture(name), "--records", "tasks/demo"]);
    assert.equal(r.code, 1, r.out);
    assert.equal(errors(r.out).length, count, r.out);
    assert.match(r.out, pattern);
  });
}

test("missing folder is a usage error", () => {
  assert.equal(run([fixture("green"), "--records", "nope"]).code, 2);
});

// --rev reads committed records through git show and ignores the working tree.
const tmp = mkdtempSync(join(tmpdir(), "check-records-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
test("--rev reads the committed records, not the working tree", () => {
  cpSync(fixture("red-tick-not-ready"), tmp, { recursive: true });
  const git = (...a) => spawnSync("git", ["-C", tmp, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...a], { encoding: "utf8" });
  git("init", "-q");
  git("add", ".");
  assert.equal(git("commit", "-qm", "red").status, 0);
  writeFileSync(join(tmp, "tasks/demo/01-demo.md"), "# 01\n\nUser decision: 2026-12-17 alice: accept the manual check as done.\n");
  assert.equal(run([tmp, "--records", "tasks/demo"]).code, 0);
  const r = run([tmp, "--rev", "HEAD", "--records", "tasks/demo"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /row 01 is ticked/);
});
