// Tests for skills/write-skill/scripts/check-skill.mjs. Run: node --test test/check-skill.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const repo = fileURLToPath(new URL("..", import.meta.url));
const script = join(repo, "skills/write-skill/scripts/check-skill.mjs");
const fixtures = join(repo, "test/fixtures/skills");
const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("SKILL_CHECK_")));

function check(args, env = {}) {
  const res = spawnSync(process.execPath, [script, ...args], { cwd: repo, env: { ...cleanEnv, ...env }, encoding: "utf8" });
  return { code: res.status, out: res.stdout, err: res.stderr };
}
const fixture = (name) => join(fixtures, name);
const lines = (out, level) => out.split("\n").filter((l) => l.trim().startsWith(`${level}:`));

test("clean skill passes with no errors or warnings", () => {
  const r = check([fixture("clean")]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /PASS .*clean \(0 errors, 0 warnings\)/);
  assert.equal(lines(r.out, "error").length + lines(r.out, "warning").length, 0);
});

test("clean skill passes --strict too", () => {
  assert.equal(check(["--strict", fixture("clean")]).code, 0);
});

const errorCases = [
  ["missing-name", /missing or empty `name`/],
  ["missing-description", /missing or empty `description`/],
  ["no-frontmatter", /no frontmatter block/],
  ["name-mismatch", /name "some-other-name" differs from folder name "name-mismatch"/],
  ["broken-link", /SKILL\.md:6: referenced file does not exist: guide\.md/],
  ["broken-references-path", /SKILL\.md:6: referenced file does not exist: references\/rare-case\.md/],
  ["unknown-skill-link", /links to skill "ghost" \(\.\.\/ghost\/SKILL\.md\), which does not exist/],
];
for (const [name, pattern] of errorCases) {
  test(`error: ${name}`, () => {
    const r = check([fixture(name)]);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /^FAIL /m);
    assert.equal(lines(r.out, "error").length, 1, r.out);
    assert.match(r.out, pattern);
  });
}

const warningCases = [
  ["long-description", /description is 369 bytes, over the 300-byte budget for model-invoked skills/],
  ["denylisted-tool", /SKILL\.md:6: hardcoded tool name "workkeel" \(2 occurrences\)/],
  ["long-body", /body is 61 lines, over the 60-line threshold/],
];
for (const [name, pattern] of warningCases) {
  test(`warning: ${name} exits 0 normally and 1 with --strict`, () => {
    const r = check([fixture(name)]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^WARN /m);
    assert.equal(lines(r.out, "warning").length, 1, r.out);
    assert.match(r.out, pattern);
    const strict = check(["--strict", fixture(name)]);
    assert.equal(strict.code, 1, strict.out);
    assert.match(strict.out, /\(strict\)\. FAILED/);
  });
}

test("user-invoked skills are exempt from the description budget by default", () => {
  const r = check([fixture("user-invoked-long")]);
  assert.equal(r.code, 0);
  assert.equal(lines(r.out, "warning").length, 0, r.out);
});

test("user-invoked description budget is configurable by flag and env", () => {
  assert.match(check(["--max-user-description-bytes", "200", fixture("user-invoked-long")]).out, /over the 200-byte budget for user-invoked skills/);
  assert.match(check([fixture("user-invoked-long")], { SKILL_CHECK_MAX_USER_DESCRIPTION_BYTES: "100" }).out, /over the 100-byte budget/);
});

test("model-invoked description budget is configurable; flag beats env", () => {
  assert.equal(lines(check(["--max-description-bytes=400", fixture("long-description")]).out, "warning").length, 0);
  assert.equal(lines(check([fixture("long-description")], { SKILL_CHECK_MAX_DESCRIPTION_BYTES: "400" }).out, "warning").length, 0);
  assert.match(check(["--max-description-bytes", "50", fixture("clean")]).out, /58 bytes, over the 50-byte budget/);
  assert.match(check(["--max-description-bytes", "300", fixture("long-description")], { SKILL_CHECK_MAX_DESCRIPTION_BYTES: "400" }).out, /over the 300-byte budget/);
});

test("denylist is configurable and replaces the default", () => {
  const r = check(["--deny", "acmetool", fixture("denylisted-tool")]);
  assert.match(r.out, /hardcoded tool name "acmetool" \(1 occurrence\)/);
  assert.doesNotMatch(r.out, /"workkeel"/);
  assert.equal(lines(check([fixture("denylisted-tool")], { SKILL_CHECK_DENY: "" }).out, "warning").length, 0);
});

test("body line threshold is configurable", () => {
  assert.equal(lines(check(["--max-body-lines", "61", fixture("long-body")]).out, "warning").length, 0);
  assert.match(check([fixture("long-body")], { SKILL_CHECK_MAX_BODY_LINES: "10" }).out, /over the 10-line threshold/);
});

test("a folder of skills checks every skill in it", () => {
  const r = check([fixtures]);
  assert.equal(r.code, 1);
  assert.match(r.out, /^12 skills checked: 7 errors, 3 warnings\. FAILED$/m);
});

test("a SKILL.md path works like its folder", () => {
  assert.match(check([join(fixture("clean"), "SKILL.md")]).out, /PASS .*clean/);
});

test("usage errors exit 2", () => {
  assert.equal(check(["does/not/exist"]).code, 2);
  assert.equal(check(["--max-body-lines", "abc", fixture("clean")]).code, 2);
  assert.equal(check(["--bogus"]).code, 2);
  assert.equal(check(["--help"]).code, 0);
});

test("the repo's own skills have no errors", () => {
  const r = check([join(repo, "skills")]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /PASS skills\/write-skill \(0 errors, 0 warnings\)/);
});
