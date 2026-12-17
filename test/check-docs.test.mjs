// Tests for skills/setup-project/scripts/check-docs.mjs. Run: node --test test/check-docs.test.mjs
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const repo = fileURLToPath(new URL("..", import.meta.url));
const script = join(repo, "skills/setup-project/scripts/check-docs.mjs");
const fixture = (name) => join(repo, "test/fixtures/docs", name);
const run = (args) => {
  const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  return { code: r.status, out: r.stdout + r.stderr };
};
const errors = (out) => out.split("\n").filter((l) => l.startsWith("error:"));

for (const [name, what] of [
  ["green", "gate row, baseline rows, header and statuses match the gate"],
  ["green-npm-flags", "`npm run --silent lint` is the script lint, not a step named --silent"],
  ["green-args-after-dashdash", "`npm run lint -- --max-warnings 0` is lint; flags after -- are script arguments"],
  ["green-status-date", "a date in a status note (2026/12/17, 2026-12-17) is not a test count"],
  ["green-row-no-trailing-pipe", "a baseline row without a trailing pipe is still a row"],
  ["green-status-exit-code", "an exit code in a status reason is not a test count"],
  ["green-gate-cjk-list", "a gate row listing steps separated by 、 names each step"],
]) {
  test(`${name}: ${what}`, () => {
    const r = run([fixture(name)]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /OK$/m);
  });
}

const redCases = [
  ["red-gate-row", 1, /AGENTS\.md:10: Commands row "gate" does not name gate step `check:docs`/],
  ["red-baseline-row", 1, /docs\/quality-baseline\.md: no row whose Command runs gate step `typecheck`/],
  ["red-baseline-test-dot-e2e", 1, /no row whose Command runs gate step `test` \(exact script name\)/],
  ["red-baseline-build-args", 1, /no row whose Command runs gate step `test` \(exact script name\)/],
  ["red-npm-tag-flag", 1, /no row whose Command runs gate step `test` \(exact script name\)/],
  ["red-npm-flag-after-script", 1, /no row whose Command runs gate step `test` \(exact script name\)/],
  ["red-npm-help-flag", 1, /no row whose Command runs gate step `test` \(exact script name\)/],
  ["red-unsupported-gate-syntax", 2, /step `tsc --noEmit` is not an npm, pnpm, yarn or bun script invocation; unsupported/],
  ["red-gate-boolean", 1, /package\.json scripts\.check is a boolean, not a string/],
  ["red-header", 1, /docs\/quality-baseline\.md:3: header is "Date: 2026-12-17 · Commit: c03de76 \+ ticket 07/],
  ["red-header-blank-dirty", 1, /docs\/quality-baseline\.md:3: header is .*Working tree: dirty: {3}·/],
  ["red-test-count", 1, /:10: row "Unit tests": Status "pass \(162 tests, 4 files\)" stores a test count/],
  ["red-test-ratio", 1, /:10: row "Unit tests": Status "pass \(162\/162\)" stores a test count/],
  ["red-npm-test-help", 1, /no row whose Command runs gate step `test` \(exact script name\)/],
  ["red-test-count-labeled", 1, /Status "pass \(tests: 162\)" stores a test count/],
  ["red-test-count-bare", 1, /Status "pass \(162\)" stores a test count/],
  ["red-test-count-anywhere", 1, /Status "pass \(via npm run check, Tests run: 162, Failures: 0\)" stores a test count/],
  ["red-gate-newline", 2, /Commands row "gate" does not name gate step `lint`/],
  ["red-gate-row-fenced-example", 1, /AGENTS\.md:30: Commands row "gate" does not name gate step `check:docs`/],
  ["red-status-word", 1, /:10: row "Unit tests": Status "passing" must be pass, fail, skip, not run, missing or planned/],
];
for (const [name, count, pattern] of redCases) {
  test(`${name}: exits 1 and names the file and row`, () => {
    const r = run([fixture(name)]);
    assert.equal(r.code, 1, r.out);
    assert.equal(errors(r.out).length, count, r.out);
    assert.match(r.out, pattern);
  });
}

test("unknown option is a usage error", () => {
  assert.equal(run(["--nope"]).code, 2);
});

// --rev resolves the revision once and reads committed files, ignoring the working tree.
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
  assert.match(r.out, /HEAD \([0-9a-f]{12}\)/);
  assert.equal(run([tmp, "--rev", "no-such-rev"]).code, 2);
});

test("CRLF copy of the green fixture passes", () => {
  const dir = mkdtempSync(join(tmpdir(), "check-docs-crlf-"));
  try {
    cpSync(fixture("green"), dir, { recursive: true });
    for (const f of ["package.json", "AGENTS.md", "docs/quality-baseline.md"]) writeFileSync(join(dir, f), readFileSync(join(dir, f), "utf8").replace(/\n/g, "\r\n"));
    const r = run([dir]);
    assert.equal(r.code, 0, r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
