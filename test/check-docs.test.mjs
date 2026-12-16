// Tests for skills/setup-project/scripts/check-docs.mjs. Run: node --test test/check-docs.test.mjs
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const repo = fileURLToPath(new URL("..", import.meta.url));
const script = join(repo, "skills/setup-project/scripts/check-docs.mjs");
const fixture = (name) => join(repo, "test/fixtures/docs", name);
const run = (args) => {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
};
const errors = (out) => out.split("\n").filter((l) => l.startsWith("error:"));

test("green: gate row, baseline rows, header and statuses match the gate", () => {
  const r = run([fixture("green")]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /OK$/m);
});

const redCases = [
  ["red-gate-row", /AGENTS\.md:12: Commands row "gate" does not name gate step `check:docs`/],
  ["red-baseline-row", /docs\/quality-baseline\.md: no row whose Command runs gate step `typecheck`/],
  ["red-header", /docs\/quality-baseline\.md:3: header is "Date: 2026-12-17 · Commit: c03de76 \+ ticket 07/],
  ["red-test-count", /docs\/quality-baseline\.md:10: row "Unit tests": Status "pass \(162 tests, 4 files\)" stores a test count/],
];
for (const [name, pattern] of redCases) {
  test(`${name}: exits 1 and names the file and row`, () => {
    const r = run([fixture(name)]);
    assert.equal(r.code, 1, r.out);
    assert.equal(errors(r.out).length, 1, r.out);
    assert.match(r.out, pattern);
  });
}

test("unknown option is a usage error", () => {
  assert.equal(run(["--nope"]).code, 2);
});

// --rev reads committed files through git show and ignores the working tree.
const tmp = mkdtempSync(join(tmpdir(), "check-docs-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
test("--rev reads the committed docs, not the working tree", () => {
  cpSync(fixture("green"), tmp, { recursive: true });
  const git = (...a) => spawnSync("git", ["-C", tmp, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...a], { encoding: "utf8" });
  git("init", "-q");
  git("add", ".");
  assert.equal(git("commit", "-qm", "green").status, 0);
  writeFileSync(join(tmp, "docs/quality-baseline.md"), "# Quality baseline\n\nDate: today\n");
  assert.equal(run([tmp]).code, 1);
  const r = run([tmp, "--rev", "HEAD"]);
  assert.equal(r.code, 0, r.out);
  assert.equal(run([tmp, "--rev", "no-such-rev"]).code, 2);
});
