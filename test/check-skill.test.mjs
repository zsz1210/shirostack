// Tests for skills/write-skill/scripts/check-skill.mjs. Run: node --test test/check-skill.test.mjs
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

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
  ["denylisted-tool", /SKILL\.md:6: hardcoded tool name "exampletool" \(2 occurrences\)/, ["--deny", "exampletool"]],
  ["long-body", /body is 61 lines, over the 60-line threshold/],
];
for (const [name, pattern, extra = []] of warningCases) {
  test(`warning: ${name} exits 0 normally and 1 with --strict`, () => {
    const r = check([...extra, fixture(name)]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^WARN /m);
    assert.equal(lines(r.out, "warning").length, 1, r.out);
    assert.match(r.out, pattern);
    const strict = check(["--strict", ...extra, fixture(name)]);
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

// Runs the checker and asserts it exited normally with a PASS line and no warnings.
function assertPass(args, env) {
  const r = check(args, env);
  assert.equal(r.code, 0, r.out + r.err);
  assert.match(r.out, /^PASS .*\(0 errors, 0 warnings\)$/m);
  assert.equal(lines(r.out, "warning").length, 0, r.out);
  return r;
}
// Runs the checker and asserts exit 0 with a WARN line and exactly one warning.
function assertWarn(args, env) {
  const r = check(args, env);
  assert.equal(r.code, 0, r.out + r.err);
  assert.match(r.out, /^WARN .*\(0 errors, 1 warning\)$/m);
  assert.equal(lines(r.out, "warning").length, 1, r.out);
  return r;
}

test("model-invoked description budget is configurable; flag beats env", () => {
  assertPass(["--max-description-bytes=400", fixture("long-description")]);
  assertPass([fixture("long-description")], { SKILL_CHECK_MAX_DESCRIPTION_BYTES: "400" });
  assert.match(assertWarn(["--max-description-bytes", "50", fixture("clean")]).out, /58 bytes, over the 50-byte budget/);
  assert.match(check(["--max-description-bytes", "300", fixture("long-description")], { SKILL_CHECK_MAX_DESCRIPTION_BYTES: "400" }).out, /over the 300-byte budget/);
});

test("denylist is empty by default", () => {
  const r = check([fixture("denylisted-tool")]);
  assert.equal(r.code, 0, r.out);
  assert.doesNotMatch(r.out, /hardcoded tool name/);
});

test("denylist is configurable and replaces the default", () => {
  const r = check(["--deny", "acmetool", fixture("denylisted-tool")]);
  assert.match(r.out, /hardcoded tool name "acmetool" \(1 occurrence\)/);
  assert.doesNotMatch(r.out, /"exampletool"/);
  const env = check([fixture("denylisted-tool")], { SKILL_CHECK_DENY: "exampletool" });
  assert.match(env.out, /hardcoded tool name "exampletool" \(2 occurrences\)/);
  const both = check(["--deny", "acmetool", fixture("denylisted-tool")], { SKILL_CHECK_DENY: "exampletool" });
  assert.doesNotMatch(both.out, /"exampletool"/);
  assertPass([fixture("denylisted-tool")], { SKILL_CHECK_DENY: "" });
});

test("body line threshold is configurable", () => {
  assertPass(["--max-body-lines", "61", fixture("long-body")]);
  assert.match(check([fixture("long-body")], { SKILL_CHECK_MAX_BODY_LINES: "10" }).out, /over the 10-line threshold/);
});

test("a folder of skills checks every skill in it", () => {
  const r = check([fixtures]);
  assert.equal(r.code, 1);
  assert.match(r.out, /^12 skills checked: 7 errors, 2 warnings\. FAILED$/m);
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

test("numeric options that overflow or are not finite are usage errors", () => {
  const huge = "9".repeat(400);
  for (const args of [
    ["--max-body-lines", huge],
    ["--max-description-bytes", "9007199254740993"],
    ["--max-user-description-bytes", huge],
    ["--max-body-lines", "Infinity"],
    ["--max-body-lines", "1e3"],
  ]) {
    const r = check([...args, fixture("clean")]);
    assert.equal(r.code, 2, `${args.join(" ")}: ${r.out}${r.err}`);
    assert.match(r.err, /check-skill: max .* (must be a whole number|is too large)/);
  }
  const env = check([fixture("clean")], { SKILL_CHECK_MAX_BODY_LINES: huge });
  assert.equal(env.code, 2, env.out + env.err);
  assertPass(["--max-user-description-bytes", "none", fixture("clean")]);
  assert.equal(check(["--max-body-lines", "none", fixture("clean")]).code, 2);
});

test("the repo's own skills have no errors", () => {
  const r = check([join(repo, "skills")]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /PASS skills\/write-skill \(0 errors, 0 warnings\)/);
});

// ---- Regression cases built in a temporary skills folder -------------------

const tmpRoot = mkdtempSync(join(tmpdir(), "check-skill-test-"));
after(() => rmSync(tmpRoot, { recursive: true, force: true }));
let tmpCount = 0;

// Writes a skills folder holding one skill `name` and returns the skill path.
// files maps paths relative to the skill folder to their text.
function makeSkill(name, skillMd, files = {}) {
  const dir = join(tmpRoot, String(++tmpCount), name);
  for (const [rel, body] of Object.entries({ "SKILL.md": skillMd, ...files })) {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), body);
  }
  return dir;
}
const fm = (description = "Clean.", name = "clean") => `---\nname: ${name}\ndescription: ${description}\n---\n\n`;

function assertFail(dir, pattern, args = []) {
  const r = check([...args, dir]);
  assert.equal(r.code, 1, r.out + r.err);
  assert.match(r.out, /^FAIL /m);
  assert.equal(lines(r.out, "error").length, 1, r.out);
  assert.match(r.out, pattern);
  return r;
}

// M1: YAML comments in frontmatter.
test("frontmatter: a comment alone is not a description", () => {
  assertFail(makeSkill("clean", fm("# explanation") + "Body."), /missing or empty `description`/);
});

test("frontmatter: a comment after a quoted or plain name is ignored", () => {
  assertPass(["--strict", makeSkill("clean", fm("Clean.", '"clean" # valid name') + "Body.")]);
  assertPass(["--strict", makeSkill("clean", fm("Clean.", "'clean' # valid name") + "Body.")]);
  assertPass(["--strict", makeSkill("clean", fm("Clean. # trailing comment", "clean # plain") + "Body.")]);
});

test("frontmatter: a # inside quotes or a word is part of the value", () => {
  const r = assertWarn(["--max-description-bytes", "10", makeSkill("clean", fm('"Use #tags, C# and a#b."') + "Body.")]);
  assert.match(r.out, /description is 22 bytes/);
  const plain = assertWarn(["--max-description-bytes", "5", makeSkill("clean", fm("C# and a#b") + "Body.")]);
  assert.match(plain.out, /description is 10 bytes/);
});

test("frontmatter: a block scalar header may carry a comment", () => {
  const body = (n) => `---\nname: clean\ndescription: | # explanation\n  ${"界".repeat(n)}\n---\n\nBody.`;
  const r = check(["--strict", makeSkill("clean", body(101))]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /description is 303 bytes, over the 300-byte budget/);
  assertPass(["--strict", makeSkill("clean", body(100))]);
  const folded = `---\nname: clean\ndescription: >- # folded\n  Line one\n  line two.\n---\n\nBody.`;
  assert.match(assertWarn(["--max-description-bytes", "5", makeSkill("clean", folded)]).out, /description is 18 bytes/);
});

test("frontmatter: unreadable values are errors, not guesses", () => {
  assertFail(makeSkill("clean", fm('"never closed') + "Body."), /cannot read `description` in frontmatter: unterminated quoted value/);
  assertFail(makeSkill("clean", fm('"closed" then text') + "Body."), /cannot read `description` in frontmatter: text after the closing quote/);
  assertFail(makeSkill("clean", fm("[a, b]") + "Body."), /cannot read `description` in frontmatter: YAML syntax/);
  // Keys the checker does not read may use any YAML.
  assertPass([makeSkill("clean", "---\nname: clean\ndescription: Clean.\nallowed-tools: [Read, Grep]\n---\n\nBody.")]);
});

// M2: link destination forms and non-ASCII paths.
test("links: angle-bracket destinations are checked", () => {
  assertFail(makeSkill("clean", fm() + "[guide](<missing guide.md>)"), /referenced file does not exist: missing guide\.md/);
  assertPass([makeSkill("clean", fm() + "[guide](<my guide.md>)", { "my guide.md": "# exists" })]);
});

test("links: non-ASCII bare references/ paths are read whole", () => {
  assertFail(makeSkill("clean", fm() + "Read references/指南.md."), /referenced file does not exist: references\/指南\.md$/m);
  assertFail(makeSkill("clean", fm() + "Read references/café.md."), /referenced file does not exist: references\/café\.md$/m);
  assertPass([makeSkill("clean", fm() + "Read references/指南.md and references/café.md.", { "references/指南.md": "#", "references/café.md": "#" })]);
});

test("links: balanced parentheses and escapes stay in the file name", () => {
  assertPass([makeSkill("clean", fm() + "[guide](notes(v1).md) and [b](notes\\(v2\\).md)", { "notes(v1).md": "#", "notes(v2).md": "#" })]);
  assertFail(makeSkill("clean", fm() + "[guide](gone(v1).md)"), /referenced file does not exist: gone\(v1\)\.md/);
});

test("links: percent-encoded characters decode after the fragment is cut", () => {
  assertPass([makeSkill("clean", fm() + "[a](notes%23v1.md#top) [b](my%20notes.md?x=1)", { "notes#v1.md": "#", "my notes.md": "#" })]);
  assertFail(makeSkill("clean", fm() + "[a](gone%23v1.md#top)"), /referenced file does not exist: gone#v1\.md/);
});

// M3: relative links inside reference files.
test("links: a link in a reference file resolves against that file only", () => {
  const dir = makeSkill("clean", fm() + "[guide](references/guide.md)", {
    "references/guide.md": "[notes](references/notes.md)",
    "references/references/notes.md": "# exists",
  });
  assertPass(["--strict", dir]);
  const broken = makeSkill("clean", fm() + "[guide](references/guide.md)", {
    "references/guide.md": "[notes](references/notes.md)",
    "references/notes.md": "# in the wrong place for this link",
  });
  assertFail(broken, /guide\.md:1: referenced file does not exist: references\/notes\.md/);
});

// M4: fence markers.
test("fences: a ~~~ line inside a ``` fence does not hide later links", () => {
  assertFail(makeSkill("clean", fm() + "```text\n~~~\n```\n[guide](missing.md)"), /referenced file does not exist: missing\.md/);
  assertFail(makeSkill("clean", fm() + "~~~\n```\n~~~\n[guide](missing.md)"), /referenced file does not exist: missing\.md/);
});

test("fences: a longer fence closes only on a run at least as long", () => {
  assertPass([makeSkill("clean", fm() + "````md\n```\n[example](inside.md)\n```\n````\nText.")]);
  assertFail(makeSkill("clean", fm() + "````md\n```\n[example](inside.md)\n````\n[guide](missing.md)"), /referenced file does not exist: missing\.md/);
});

// C1: boundaries.
test("description budget: 300 bytes passes, 301 warns (ASCII and multibyte)", () => {
  const cases = [
    ["a".repeat(300), "a".repeat(301)],
    ["界".repeat(100), "界".repeat(99) + "abcd"],
  ];
  for (const [at, over] of cases) {
    assertPass(["--strict", makeSkill("clean", fm(`"${at}"`) + "Body.")]);
    const r = assertWarn([makeSkill("clean", fm(`"${over}"`) + "Body.")]);
    assert.match(r.out, /description is 301 bytes, over the 300-byte budget/);
    assert.equal(check(["--strict", makeSkill("clean", fm(`"${over}"`) + "Body.")]).code, 1);
  }
});

test("body threshold: 60 lines passes, 61 warns", () => {
  const body = (n) => Array.from({ length: n }, (_, i) => `Line ${i + 1}.`).join("\n") + "\n";
  assertPass(["--strict", makeSkill("clean", fm() + body(60))]);
  assert.match(assertWarn([makeSkill("clean", fm() + body(61))]).out, /body is 61 lines, over the 60-line threshold/);
});

const refLines = (n) => Array.from({ length: n }, (_, i) => `Line ${i + 1}.`).join("\n") + "\n";
const withReference = (n) => makeSkill("clean", fm() + "Read [guide](references/guide.md).", { "references/guide.md": refLines(n) });

test("reference threshold: 40 lines passes, 41 warns and fails under --strict", () => {
  assertPass(["--strict", withReference(40)]);
  const over = withReference(41);
  assert.match(assertWarn([over]).out, /references\/guide\.md: reference file is 41 lines, over the 40-line threshold/);
  const strict = check(["--strict", over]);
  assert.equal(strict.code, 1, strict.out);
  assert.match(strict.out, /\(strict\)\. FAILED/);
  // Only files under references/ count; a long root-level .md file does not.
  assertPass(["--strict", makeSkill("clean", fm() + "Body.", { "notes.md": refLines(41) })]);
});

test("reference threshold is configurable by flag and env; flag beats env", () => {
  const dir = withReference(41);
  assertPass(["--strict", "--max-reference-lines", "41", dir]);
  assertPass(["--strict", dir], { SKILL_CHECK_MAX_REFERENCE_LINES: "41" });
  assert.match(assertWarn(["--max-reference-lines=10", dir]).out, /41 lines, over the 10-line threshold/);
  assert.match(check(["--max-reference-lines", "40", dir], { SKILL_CHECK_MAX_REFERENCE_LINES: "100" }).out, /over the 40-line threshold/);
  assert.equal(check(["--max-reference-lines", "abc", dir]).code, 2);
});
