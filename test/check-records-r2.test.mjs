// Tests for the round 2 rules of skills/verify/scripts/check-records.mjs: review rows for manual checks (C2),
// --head (C3), open spec questions (A1) and the Record format header (A2).
// Run: node --test test/check-records-r2.test.mjs. Each case copies test/fixtures/records/green and edits it.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const repo = fileURLToPath(new URL("..", import.meta.url));
const script = join(repo, "skills/verify/scripts/check-records.mjs");
const green = join(repo, "test/fixtures/records/green");
const tmp = mkdtempSync(join(tmpdir(), "check-records-r2-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;
// A fresh copy of the green fixture; edit(dir) changes files under tasks/demo.
function project(edit) {
  const dir = join(tmp, `p${++n}`);
  cpSync(green, dir, { recursive: true });
  edit?.(join(dir, "tasks/demo"));
  return dir;
}
const run = (args) => { const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" }); return { code: r.status, out: r.stdout + r.stderr }; };
const errors = (out) => out.split("\n").filter((l) => l.startsWith("error:"));
const sub = (d, f, a, b) => { const p = join(d, f); const t = readFileSync(p, "utf8"); assert.ok(t.includes(a), `${f} lacks ${a}`); writeFileSync(p, t.replace(a, b)); };
// Points ticket t's record at a real commit: the record is renamed for the sha (a record is named after its
// candidate), and its header, its review line, the index's spec-question row and the ticket's decision name it.
const setCand = (d, t, sha) => {
  const f = `${t}-verify-abc1234-verification.md`;
  const to = `${t}-verify-${sha.slice(0, 7)}-verification.md`;
  sub(d, f, "Candidate: abc1234abc1234abc1234abc1234abc1234abc12", `Candidate: ${sha}`);
  if (readFileSync(join(d, f), "utf8").includes("Candidate: abc1234 ·")) sub(d, f, "Candidate: abc1234 ·", `Candidate: ${sha.slice(0, 7)} ·`);
  if (t === "03" || t === "04") sub(d, `${t}-demo.md`, "accept-candidate abc1234", `accept-candidate ${sha.slice(0, 7)}`);
  writeFileSync(join(d, to), readFileSync(join(d, f), "utf8"));
  rmSync(join(d, f));
  if (readFileSync(join(d, "index.md"), "utf8").includes(f)) sub(d, "index.md", f, to);
};
const addRow = (d, row) => sub(d, "index.md", "| 04 | [Demo 04](04-demo.md) | none | two-way (inferred) | [x] |", `| 04 | [Demo 04](04-demo.md) | none | two-way (inferred) | [x] |\n${row}`);
const review = (d, { done = true, record = "- Manual check: 2026-12-17 alice: the AC1 screenshot shows the outline." } = {}) => {
  addRow(d, `| 01R | [AC1 screenshot review](01R-screenshot-review.md) | 01 | two-way | ${done ? "[x]" : "[ ]"} |`);
  writeFileSync(join(d, "01R-screenshot-review.md"), `# 01R - AC1 screenshot review\n\nSpec: docs/specs/0001-demo.md\n\n## Acceptance checks\n- Manual check: one iPhone SE screenshot of a selection, reviewed by the Decision owner.\n\n## Risk\nDoor: two-way · Blast radius: none.\n\n## Record\n${record}\n`);
};

// C2: manual checks are review rows
test("C2 green: a ticked review row signed by the Decision owner", () => {
  const r = run([project((d) => review(d)), "--records", "tasks/demo"]);
  assert.equal(r.code, 0, r.out);
});
test("C2 red: an implementing ticket's acceptance names a manual check", () => {
  const r = run([project((d) => appendFileSync(join(d, "02-demo.md"), "\n## Acceptance checks\n- npm test\n- Manual check: a screenshot reviewed by the owner.\n")), "--records", "tasks/demo"]);
  assert.equal(r.code, 1, r.out);
  assert.equal(errors(r.out).length, 1, r.out);
  assert.match(r.out, /02-demo\.md:\d+: is ticked and its acceptance names a manual check .*own review row \(`02R`/);
});
test("C2: a Manual check line outside Acceptance checks does not make a review row necessary", () => {
  const r = run([project((d) => appendFileSync(join(d, "02-demo.md"), "\n## Record\n- Manual check: pending.\n")), "--records", "tasks/demo"]);
  assert.equal(r.code, 0, r.out);
});
test("C2 red: a ticked review row signed by a delegate", () => {
  const r = run([project((d) => review(d, { record: "- Manual check: 2026-12-17 coordinator (delegated by alice, AGENTS.md): looks right." })), "--records", "tasks/demo"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /review row 01R is ticked, but a `Manual check:` line is signed by "coordinator \(delegated by alice, AGENTS\.md\)"; only the Decision owner "alice" signs a manual check/);
});
for (const [what, record] of [["only a pending line", "- Manual check: pending."], ["only a User decision line", "- User decision: 2026-12-17 alice: accept-candidate abc1234: accept without the screenshot."]]) {
  test(`C2 red: a ticked review row with ${what}`, () => {
    const r = run([project((d) => review(d, { record })), "--records", "tasks/demo"]);
    assert.equal(r.code, 1, r.out);
    assert.equal(errors(r.out).length, 1, r.out);
    assert.match(r.out, /review row 01R is ticked, but 01R-screenshot-review\.md has no `Manual check: <YYYY-MM-DD> alice: <result>` line/);
  });
}
test("C2 red: Frontier none while a review row is unticked; green when Frontier names it", () => {
  const red = run([project((d) => review(d, { done: false, record: "" })), "--records", "tasks/demo"]);
  assert.equal(red.code, 1, red.out);
  assert.equal(errors(red.out).length, 1, red.out);
  assert.match(red.out, /index\.md:\d+: Frontier says none, but 1 row\(s\) are unticked \(01R\), including review row\(s\) 01R still owed a manual check/);
  const ok = run([project((d) => { review(d, { done: false, record: "" }); sub(d, "index.md", "## Frontier\n\nnone", "## Frontier\n\n01R (manual check owed)"); }), "--records", "tasks/demo"]);
  assert.equal(ok.code, 0, ok.out);
});
test("C2 red: Frontier none with an unticked ordinary row", () => {
  const r = run([project((d) => sub(d, "index.md", "| 03 | [Demo 03](03-demo.md) | none | two-way | [x] |", "| 03 | [Demo 03](03-demo.md) | none | two-way | [ ] |")), "--records", "tasks/demo"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /Frontier says none, but 1 row\(s\) are unticked \(03\); list them/);
});

// C3 --head: only record commits follow the newest verified candidate
test("C3 --head: green after record-only commits, red after a code commit; a ticket ticked before later code is not checked again", () => {
  const dir = join(tmp, "git");
  mkdirSync(dir);
  const git = (...a) => { const r = spawnSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...a], { encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  git("init", "-q");
  cpSync(join(green, "AGENTS.md"), join(dir, "AGENTS.md"));
  writeFileSync(join(dir, "a.js"), "1\n");
  git("add", "."); git("commit", "-qm", "older ticket code");
  const older = git("rev-parse", "HEAD");
  cpSync(join(green, "tasks"), join(dir, "tasks"), { recursive: true });
  const d = join(dir, "tasks/demo");
  for (const t of ["01", "03", "04"]) setCand(d, t, older);
  // Tickets 01, 03 and 04 are ticked in their record commit; ticket 02 is still open.
  const rec02 = readFileSync(join(d, "02-verify-abc1234-verification.md"), "utf8");
  rmSync(join(d, "02-verify-abc1234-verification.md"));
  const row02 = "| 02 | [Demo 02](02-demo.md) | none | one-way |";
  sub(d, "index.md", `${row02} [x] |`, `${row02} [ ] |`);
  sub(d, "index.md", "## Frontier\n\nnone", "## Frontier\n\n02");
  git("add", "."); git("commit", "-qm", "record commit for 01, 03 and 04");
  writeFileSync(join(dir, "a.js"), "2\n");
  git("commit", "-qam", "ticket 02 code");
  const cand = git("rev-parse", "HEAD");
  writeFileSync(join(d, "02-verify-abc1234-verification.md"), rec02);
  setCand(d, "02", cand);
  sub(d, "index.md", `${row02} [ ] |`, `${row02} [x] |`);
  sub(d, "index.md", "## Frontier\n\n02", "## Frontier\n\nnone");
  writeFileSync(join(d, "02-verify-fffffff-verification-2.md"), readFileSync(join(d, `02-verify-${cand.slice(0, 7)}-verification.md`), "utf8").replace(cand, "f".repeat(40)).replace(`Candidate: ${cand.slice(0, 7)} ·`, "Candidate: fffffff ·").replace("Run: 2026-12-17 01:00", "Run: 2026-12-17 00:30"));
  git("add", "."); git("commit", "-qm", "record commit");
  const ok = run([dir, "--records", "tasks/demo", "--head", "HEAD"]);
  assert.equal(ok.code, 0, ok.out);
  assert.match(ok.out, /head HEAD \([0-9a-f]{12}\)/);
  writeFileSync(join(dir, "tasks/20261217-feedback.md"), "- Fixed: abc1234; unconfirmed\n");
  git("add", "."); git("commit", "-qm", "record: Fixed line in the feedback record");
  assert.equal(run([dir, "--records", "tasks/demo", "--head", "HEAD"]).code, 0, "a feedback record beside the folder is a record");
  writeFileSync(join(dir, "b.js"), "cleanup\n");
  git("add", "b.js"); git("commit", "-qm", "cleanup after verify");
  const red = run([dir, "--records", "tasks/demo", "--head", "HEAD"]);
  assert.equal(red.code, 1, red.out);
  assert.equal(errors(red.out).length, 1, red.out);
  assert.match(red.out, new RegExp(`commit [0-9a-f]{12} after ticket 02's verified candidate ${cand.slice(0, 12)} changes b\\.js, outside tasks/demo/`));
  assert.equal(run([dir, "--records", "tasks/demo"]).code, 0, "without --head the range is not checked");
  assert.equal(run([dir, "--records", "tasks/demo", "--head", "no-such-rev"]).code, 2);
});
test("C3 --head red: a verified candidate that is not a commit", () => {
  const dir = project();
  spawnSync("git", ["-C", dir, "init", "-q"]);
  spawnSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "--allow-empty", "-m", "x"]);
  const r = run([dir, "--records", "tasks/demo", "--head", "HEAD"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /--head: ticket 01's verified candidate abc1234abc1234abc1234abc1234abc1234abc12 is not a commit/);
});

// A1: open spec questions and spec OQn rows
test("A1 red: every row ticked and an Open spec questions row still open", () => {
  const r = run([project((d) => sub(d, "index.md", "| Stuck can never happen | sent to grill |", "| Stuck can never happen | open |")), "--records", "tasks/demo"]);
  assert.equal(r.code, 1, r.out);
  assert.equal(errors(r.out).length, 1, r.out);
  assert.match(r.out, /every ticket row is ticked, but Open spec questions row "01-verify-abc1234-verification\.md SQ1" is still open/);
});
test("A1 green: an open row while a ticket is still unticked", () => {
  const r = run([project((d) => {
    sub(d, "index.md", "| Stuck can never happen | sent to grill |", "| Stuck can never happen | open |");
    sub(d, "index.md", "| 03 | [Demo 03](03-demo.md) | none | two-way | [x] |", "| 03 | [Demo 03](03-demo.md) | none | two-way | [ ] |");
    sub(d, "index.md", "## Frontier\n\nnone", "## Frontier\n\n03");
  }), "--records", "tasks/demo"]);
  assert.equal(r.code, 0, r.out);
});
const answerOq = (d) => appendFileSync(join(d, "03-demo.md"), "- User decision: 2026-12-17 alice: answer-sq: spec OQ2: words are our own.\n");
test("A1 red: a spec OQn answered in a ticket Record with no index row", () => {
  const r = run([project(answerOq), "--records", "tasks/demo"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /03-demo\.md answers spec OQ2 in its Record, but Open spec questions has no `spec OQ2` row; add it citing ticket 03/);
});
test("A1: a spec OQn row must cite the ticket that answers it", () => {
  const add = (d, text, status) => { answerOq(d); appendFileSync(join(d, "index.md"), ""); sub(d, "index.md", "| Stuck can never happen | sent to grill |", `| Stuck can never happen | sent to grill |\n| spec OQ2 | ${text} | ${status} |`); };
  const red = run([project((d) => add(d, "Praise words", "decided (spec)")), "--records", "tasks/demo"]);
  assert.equal(red.code, 1, red.out);
  assert.match(red.out, /03-demo\.md answers spec OQ2 in its Record, but the `spec OQ2` row does not cite ticket 03/);
  const ok = run([project((d) => add(d, "Praise words", "decided (03 Record)")), "--records", "tasks/demo"]);
  assert.equal(ok.code, 0, ok.out);
  const file = run([project((d) => add(d, "Praise words", "decided (see 03-demo.md)")), "--records", "tasks/demo"]);
  assert.equal(file.code, 0, file.out);
});

// A2: Record format header
const dropFormat = (d) => sub(d, "index.md", "\nRecord format: 3\n", "\n");
test("A2: a folder without Record format is not checked, and fails unless it is frozen", () => {
  const bogus = (d) => { dropFormat(d); sub(d, "index.md", "| Stuck can never happen | sent to grill |", "| Stuck can never happen | bogus |"); };
  const r = run([project(bogus), "--records", "tasks/demo"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^error: tasks\/demo\/index\.md: an index with no `Record format:` line is older than the 3 this check reads, so the folder is not checked/m);
  assert.match(r.out, /0 spec folder\(s\) checked, 1 legacy not checked/);
  // Frozen, only its closure is read, so the bogus status does not count.
  const frozen = run([project((d) => { bogus(d); sub(d, "index.md", "Spec: ", "Frozen: 2026-12-19\nSpec: "); }), "--records", "tasks/demo"]);
  assert.equal(frozen.code, 0, frozen.out);
  assert.match(frozen.out, /^frozen, not checked: tasks\/demo \(Frozen: 2026-12-19; no Record format line\)$/m);
});
test("A2: an older Record format is not checked; an unknown one or two lines fail", () => {
  const older = run([project((d) => sub(d, "index.md", "Record format: 3", "Record format: 2")), "--records", "tasks/demo"]);
  assert.equal(older.code, 1, older.out);
  assert.match(older.out, /tasks\/demo\/index\.md: Record format 2 is older than the 3 this check reads, so the folder is not checked/);
  const newer = run([project((d) => sub(d, "index.md", "Record format: 3", "Record format: 4")), "--records", "tasks/demo"]);
  assert.equal(newer.code, 1, newer.out);
  assert.match(newer.out, /Record format "4" is not one this check knows/);
  const two = run([project((d) => appendFileSync(join(d, "index.md"), "Record format: 3\n")), "--records", "tasks/demo"]);
  assert.equal(two.code, 1, two.out);
  assert.match(two.out, /has 2 `Record format:` lines; keep exactly one/);
});
test("A2: a legacy folder beside a current one: only the current one is checked, and the legacy one is reported", () => {
  const dir = project((d) => sub(d, "index.md", "| Stuck can never happen | sent to grill |", "| Stuck can never happen | open |"));
  cpSync(join(dir, "tasks/demo"), join(dir, "tasks/old"), { recursive: true });
  dropFormat(join(dir, "tasks/old"));
  const r = run([dir]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /tasks\/old\/index\.md: an index with no `Record format:` line is older than the 3 this check reads/);
  assert.equal(errors(r.out).length, 2, r.out);
  assert.match(r.out, /tasks\/demo\/index\.md:\d+: every ticket row is ticked/);
  assert.match(r.out, /1 spec folder\(s\) checked, 1 legacy not checked/);
});

// Round 2 review fixes
test("C2 red: a ticked review row whose ticket file is missing", () => {
  const r = run([project((d) => addRow(d, "| 01R | [AC1 screenshot review](01R-gone.md) | 01 | two-way | [x] |")), "--records", "tasks/demo"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /review row 01R is ticked, but its ticket file 01R-gone\.md is missing/);
});
test("C2 red: an owner signature does not cover a delegate's, and dates must be real", () => {
  const both = run([project((d) => review(d, { record: "- Manual check: 2026-12-17 alice: ok.\n- Manual check: 2026-12-18 coordinator (delegated by alice, AGENTS.md): ok." })), "--records", "tasks/demo"]);
  assert.equal(both.code, 1, both.out);
  assert.match(both.out, /signed by "coordinator \(delegated by alice, AGENTS\.md\)"/);
  const date = run([project((d) => review(d, { record: "- Manual check: 2026-99-99 alice: ok." })), "--records", "tasks/demo"]);
  assert.equal(date.code, 1, date.out);
  assert.match(date.out, /impossible date 2026-99-99/);
});
test("A1: only an answer-sq decision answers a spec OQn; a date is no citation", () => {
  const prose = run([project((d) => appendFileSync(join(d, "03-demo.md"), "- Spec OQ2 decided: words are our own.\n")), "--records", "tasks/demo"]);
  assert.equal(prose.code, 0, prose.out);
  const decision = run([project(answerOq), "--records", "tasks/demo"]);
  assert.equal(decision.code, 1, decision.out);
  assert.match(decision.out, /03-demo\.md answers spec OQ2 in its Record, but Open spec questions has no/);
  const date = run([project((d) => { answerOq(d); sub(d, "index.md", "| Stuck can never happen | sent to grill |", "| Stuck can never happen | sent to grill |\n| spec OQ2 | Words | decided (2026-12-03) |"); }), "--records", "tasks/demo"]);
  assert.equal(date.code, 1, date.out);
  assert.match(date.out, /row does not cite ticket 03/);
});

// Round 2 review 2 fixes
test("C3 --head: a later rerun outside head's history does not hide the candidate at head; a merge is compared with its candidate-side parent", () => {
  const dir = join(tmp, "git2");
  mkdirSync(dir);
  const git = (...a) => { const r = spawnSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...a], { encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  git("init", "-q", "-b", "main");
  cpSync(join(green, "AGENTS.md"), join(dir, "AGENTS.md"));
  writeFileSync(join(dir, "a.js"), "1\n");
  git("add", "."); git("commit", "-qm", "code");
  const cand = git("rev-parse", "HEAD");
  git("checkout", "-qb", "side"); writeFileSync(join(dir, "side.js"), "x\n"); git("add", "."); git("commit", "-qm", "off-branch code");
  const off = git("rev-parse", "HEAD");
  git("checkout", "-q", "main");
  cpSync(join(green, "tasks"), join(dir, "tasks"), { recursive: true });
  const d = join(dir, "tasks/demo");
  for (const t of ["01", "02", "03", "04"]) setCand(d, t, cand);
  writeFileSync(join(d, `02-verify-${off.slice(0, 7)}-verification-2.md`), readFileSync(join(d, `02-verify-${cand.slice(0, 7)}-verification.md`), "utf8").replace(cand, off).replace(`Candidate: ${cand.slice(0, 7)} ·`, `Candidate: ${off.slice(0, 7)} ·`).replace("Run: 2026-12-17 01:00", "Run: 2026-12-17 02:00"));
  git("add", "."); git("commit", "-qm", "records");
  const ok = run([dir, "--records", "tasks/demo", "--head", "HEAD"]);
  assert.equal(ok.code, 0, ok.out);
  git("checkout", "-qb", "other", cand); writeFileSync(join(dir, "other.js"), "y\n"); git("add", "."); git("commit", "-qm", "unverified code");
  git("checkout", "-q", "main");
  git("merge", "-q", "--no-ff", "-m", "merge other", "other");
  const red = run([dir, "--records", "tasks/demo", "--head", "HEAD"]);
  assert.equal(red.code, 1, red.out);
  assert.match(red.out, /changes other\.js, outside tasks\/demo\//);
  assert.doesNotMatch(red.out, /side\.js/);
});
test("A1: every spec OQn an answer names counts; a Ticket path in another folder is not this ticket", () => {
  const both = run([project((d) => { appendFileSync(join(d, "03-demo.md"), "- User decision: 2026-12-17 alice: answer-sq: spec OQ2 and spec OQ3: use blue.\n"); sub(d, "index.md", "| Stuck can never happen | sent to grill |", "| Stuck can never happen | sent to grill |\n| spec OQ2 | Blue | decided (03 Record) |"); }), "--records", "tasks/demo"]);
  assert.equal(both.code, 1, both.out);
  assert.match(both.out, /answers spec OQ3 in its Record, but Open spec questions has no/);
  const other = run([project((d) => sub(d, "02-verify-abc1234-verification.md", "Ticket: 02-demo.md", "Ticket: tasks/other/02-demo.md")), "--records", "tasks/demo"]);
  assert.equal(other.code, 1, other.out);
  assert.match(other.out, /name ticket tasks\/other\/02-demo\.md in their `Ticket:` field, not 02-demo\.md/);
  const same = run([project((d) => sub(d, "02-verify-abc1234-verification.md", "Ticket: 02-demo.md", "Ticket: tasks/demo/02-demo.md")), "--records", "tasks/demo"]);
  assert.equal(same.code, 0, same.out);
  const dot = run([project((d) => sub(d, "02-verify-abc1234-verification.md", "Ticket: 02-demo.md", "Ticket: ./02-demo.md")), "--records", "tasks/demo"]);
  assert.equal(dot.code, 0, dot.out);
});

test("C3 --head red: a malformed Candidate header is reported even beside a usable record", () => {
  const dir = project((d) => writeFileSync(join(d, "02-verify-abc1234-verification-2.md"), readFileSync(join(d, "02-verify-abc1234-verification.md"), "utf8").replace("Candidate: abc1234abc1234abc1234abc1234abc1234abc12", "Candidate: abc1234").replace("Run: 2026-12-17 01:00", "Run: 2026-12-17 02:00")));
  spawnSync("git", ["-C", dir, "init", "-q"]);
  spawnSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "--allow-empty", "-m", "x"]);
  const head = spawnSync("git", ["-C", dir, "rev-parse", "HEAD"], { encoding: "utf8" }).stdout.trim();
  for (const t of ["01", "02", "03", "04"]) setCand(join(dir, "tasks/demo"), t, head);
  const r = run([dir, "--records", "tasks/demo", "--head", "HEAD"]);
  assert.equal(r.code, 1, r.out);
  assert.equal(errors(r.out).length, 1, r.out);
  assert.match(r.out, /02-verify-abc1234-verification-2\.md: --head: the header needs exactly one `Candidate: <full 40-character sha>`/);
});

// Round 3 (PR 1): three blocking levels. Hard blocks and contradictions are errors (exit 1);
// unfinished but reversible work prints `advisory:` lines and leaves the exit code alone.
const advisories = (out) => out.split("\n").filter((l) => l.startsWith("advisory:"));
const ROW = "| 01-verify-abc1234-verification.md SQ1 | Stuck can never happen | sent to grill |";
const setStatus = (d, st) => sub(d, "index.md", ROW, `| 01-verify-abc1234-verification.md SQ1 | Stuck can never happen | ${st} |`);
const untick03 = (d) => { sub(d, "index.md", "| 03 | [Demo 03](03-demo.md) | none | two-way | [x] |", "| 03 | [Demo 03](03-demo.md) | none | two-way | [ ] |"); sub(d, "index.md", "## Frontier\n\nnone", "## Frontier\n\n03"); };
// The index's Spec: line names docs/specs/0001-demo.md (from the project root); d is tasks/demo.
const writeSpec = (d, body) => { mkdirSync(join(d, "../../docs/specs"), { recursive: true }); writeFileSync(join(d, "../../docs/specs/0001-demo.md"), `# 0001 Demo\n\nStatus: approved\n\n${body}\n\n## Goal\n\nDemo.\n`); };

test("C4 (a): every implementing row ticked with a bare sent to grill row is advisory, exit 0", () => {
  const r = run([project((d) => writeSpec(d, "No amendment.")), "--records", "tasks/demo"]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(errors(r.out), [], r.out);
  assert.match(r.out, /^advisory: tasks\/demo\/index\.md:\d+: 1 sent to grill row\(s\) await spec close-out/m);
  assert.match(r.out, /\(1 advisory line\(s\) above; they do not fail the check\)\. OK$/m);
  const early = run([project((d) => { writeSpec(d, "No amendment."); untick03(d); }), "--records", "tasks/demo"]);
  assert.equal(early.code, 0, early.out);
  assert.doesNotMatch(early.out, /await spec close-out/);
});
test("C4 (a): review rows do not hold the close-out back, and unticked review rows never fail", () => {
  const r = run([project((d) => { writeSpec(d, "No amendment."); review(d, { done: false, record: "" }); sub(d, "index.md", "## Frontier\n\nnone", "## Frontier\n\n01R"); }), "--records", "tasks/demo"]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /1 sent to grill row\(s\) await spec close-out/);
});
test("C4 status syntax: sent to grill (owner: <why>) and decided (advisory: owner review, <date>)", () => {
  const owner = run([project((d) => { writeSpec(d, "No amendment."); setStatus(d, "sent to grill (owner: needs a device test)"); }), "--records", "tasks/demo"]);
  assert.equal(owner.code, 0, owner.out);
  assert.match(owner.out, /^advisory: .*1 sent to grill \(owner: …\) row\(s\) wait for the Decision owner/m);
  assert.doesNotMatch(owner.out, /await spec close-out/);
  const unlisted = run([project((d) => setStatus(d, "decided (advisory: owner review, 2026-12-18)")), "--records", "tasks/demo"]);
  assert.equal(unlisted.code, 0, unlisted.out);
  assert.match(unlisted.out, /^advisory: .*row 01-verify-abc1234-verification\.md SQ1 is decided as an advisory owner review, but `## Owner review \(advisory\)` has no item for it/m);
  const listed = run([project((d) => {
    setStatus(d, "decided (advisory: owner review, 2026-12-18)");
    appendFileSync(join(d, "index.md"), "\n## Owner review (advisory)\n\n- 01-verify-abc1234 SQ1: is stuck really unreachable · tasks/demo/01-verify-abc1234-verification.md · status: pending\n- 01R: look at the screenshot · ~/scratch/01R · status: reviewed 2026-12-18\n");
  }), "--records", "tasks/demo"]);
  assert.equal(listed.code, 0, listed.out);
  assert.doesNotMatch(listed.out, /has no item for it/);
  assert.match(listed.out, /^advisory: .*Owner review \(advisory\) has 1 pending item\(s\) for the Decision owner/m);
  const bad = run([project((d) => setStatus(d, "decided (advisory: later)")), "--records", "tasks/demo"]);
  assert.equal(bad.code, 1, bad.out);
  assert.match(bad.out, /status "decided \(advisory: later\)" must be exactly decided \(advisory: owner review, <YYYY-MM-DD>\)/);
  const badOwner = run([project((d) => setStatus(d, "sent to grill (owner)")), "--records", "tasks/demo"]);
  assert.equal(badOwner.code, 1, badOwner.out);
});
const AMEND = "**Amendment 2026-12-17 (delegated).** Ticket 01's verification sent one spec question to grill. answers: 01-verify-abc1234-verification.md SQ1. The delegate answered Q50.\n- [Q50] Stuck is reachable on level 06 only.";
test("C4 (b) red: a spec answer to a record SQn whose row is still sent to grill", () => {
  const r = run([project((d) => writeSpec(d, AMEND)), "--records", "tasks/demo"]);
  assert.equal(r.code, 1, r.out);
  assert.equal(errors(r.out).length, 1, r.out);
  assert.match(r.out, /index\.md:\d+: Open spec questions row 01-verify-abc1234-verification\.md SQ1 is still "sent to grill", but docs\/specs\/0001-demo\.md:5 answers it; write decided \(spec amendment <date> Qn\)/);
  const owner = run([project((d) => { writeSpec(d, AMEND); setStatus(d, "sent to grill (owner: why)"); }), "--records", "tasks/demo"]);
  assert.equal(owner.code, 1, owner.out);
  const ok = run([project((d) => { writeSpec(d, AMEND); setStatus(d, "decided (spec amendment 2026-12-17 Q50)"); }), "--records", "tasks/demo"]);
  assert.equal(ok.code, 0, ok.out);
  assert.deepEqual(advisories(ok.out), [], ok.out);
});
test("C4 (b): `answers: <record> SQn` anywhere answers it; a citation without answers: never does", () => {
  const answers = run([project((d) => writeSpec(d, "Rule 6 changed. answers: 01-verify-abc1234-verification.md SQ1.")), "--records", "tasks/demo"]);
  assert.equal(answers.code, 1, answers.out);
  assert.match(answers.out, /SQ1 is still "sent to grill", but docs\/specs\/0001-demo\.md:5 answers it/);
  const background = run([project((d) => writeSpec(d, "**Amendment 2026-12-18.** Background: `01-verify-abc1234-verification.md` SQ1 stays with the owner.\n- [Q60] answers: 02-verify-abc1234 SQ1.")), "--records", "tasks/demo"]);
  assert.equal(background.code, 0, background.out);
  const otherSpec = run([project((d) => writeSpec(d, "**Amendment 2026-12-18.** This closes `03-verify-2ed92cf-verification.md` SQ1 of spec 0002.")), "--records", "tasks/demo"]);
  assert.equal(otherSpec.code, 0, otherSpec.out);
  const prose = run([project((d) => writeSpec(d, "Ticket 01's verification (`01-verify-abc1234-verification.md`) raised SQ1, outside any amendment note.")), "--records", "tasks/demo"]);
  assert.equal(prose.code, 0, prose.out);
});
test("C4 (b): a spec the index cannot point to is skipped with an advisory", () => {
  const r = run([project(), "--records", "tasks/demo"]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /^advisory: tasks\/demo\/index\.md: rule \(b\) skipped: the spec named on the index's `Spec:` line cannot be read/m);
  const link = run([project((d) => { writeSpec(d, AMEND); sub(d, "index.md", "Spec: docs/specs/0001-demo.md", "Spec: [docs/specs/0001-demo.md](../../docs/specs/0001-demo.md)"); }), "--records", "tasks/demo"]);
  assert.equal(link.code, 1, link.out);
  assert.match(link.out, /docs\/specs\/0001-demo\.md:5 answers it/);
});
test("C4 (c): a .md path in decided (<where>) must exist", () => {
  const red = run([project((d) => setStatus(d, "decided (docs/specs/9999-none.md)")), "--records", "tasks/demo"]);
  assert.equal(red.code, 1, red.out);
  assert.equal(errors(red.out).length, 1, red.out);
  assert.match(red.out, /row 01-verify-abc1234-verification\.md SQ1: decided \(…\) names docs\/specs\/9999-none\.md, which does not exist from the repo root or tasks\/demo\//);
  const root = run([project((d) => { writeSpec(d, "No amendment."); setStatus(d, "decided (docs/specs/0001-demo.md, Q50)"); }), "--records", "tasks/demo"]);
  assert.equal(root.code, 0, root.out);
  const folder = run([project((d) => setStatus(d, "decided (see 01-demo.md)")), "--records", "tasks/demo"]);
  assert.equal(folder.code, 0, folder.out);
  const noPath = run([project((d) => setStatus(d, "decided (01 Record)")), "--records", "tasks/demo"]);
  assert.equal(noPath.code, 0, noPath.out);
});
test("A1: once every implementing row is ticked an open row fails, even with a review row unticked", () => {
  const r = run([project((d) => { setStatus(d, "open"); review(d, { done: false, record: "" }); sub(d, "index.md", "## Frontier\n\nnone", "## Frontier\n\n01R"); }), "--records", "tasks/demo"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /every ticket row is ticked, but Open spec questions row "01-verify-abc1234-verification\.md SQ1" is still open/);
});

// NNR relaxation: a delegate's advisory observation never counts as the owner's check.
const ADV = "- Manual check (advisory): 2026-12-18 coordinator: the outline reads at arm's length · ~/scratch/01R/sel.png";
test("NNR: a ticked review row with only a delegate's Manual check (advisory) line is advisory, exit 0", () => {
  const r = run([project((d) => review(d, { record: ADV })), "--records", "tasks/demo"]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /^advisory: tasks\/demo\/index\.md:\d+: review row 01R is ticked with only "coordinator"'s `Manual check \(advisory\):` line\(s\); the Decision owner "alice" has not confirmed it/m);
  const marked = run([project((d) => review(d, { record: "- Manual check (advisory): 2026-12-18 coordinator (delegated by alice, AGENTS.md): ok." })), "--records", "tasks/demo"]);
  assert.equal(marked.code, 0, marked.out);
  const withOwner = run([project((d) => review(d, { record: `${ADV}\n- Manual check: 2026-12-19 alice: agreed.` })), "--records", "tasks/demo"]);
  assert.equal(withOwner.code, 0, withOwner.out);
  assert.doesNotMatch(withOwner.out, /has not confirmed it/);
  const unticked = run([project((d) => { review(d, { done: false, record: ADV }); sub(d, "index.md", "## Frontier\n\nnone", "## Frontier\n\n01R"); }), "--records", "tasks/demo"]);
  assert.equal(unticked.code, 0, unticked.out);
  assert.doesNotMatch(unticked.out, /review row 01R/);
});
test("NNR red: a non-owner Manual check: line without (advisory) still fails, as do strangers and bad dates", () => {
  const plain = run([project((d) => review(d, { record: "- Manual check: 2026-12-18 coordinator: looks right." })), "--records", "tasks/demo"]);
  assert.equal(plain.code, 1, plain.out);
  assert.match(plain.out, /review row 01R is ticked, but a `Manual check:` line is signed by "coordinator"; only the Decision owner "alice" signs a manual check/);
  const mixed = run([project((d) => review(d, { record: `${ADV}\n- Manual check: 2026-12-18 coordinator: looks right.` })), "--records", "tasks/demo"]);
  assert.equal(mixed.code, 1, mixed.out);
  const stranger = run([project((d) => review(d, { record: "- Manual check (advisory): 2026-12-18 mallory: fine." })), "--records", "tasks/demo"]);
  assert.equal(stranger.code, 1, stranger.out);
  assert.match(stranger.out, /`Manual check \(advisory\):` line is written by "mallory", who is neither the Decision owner nor a listed delegate/);
  const date = run([project((d) => review(d, { record: "- Manual check (advisory): 2026-13-01 coordinator: fine." })), "--records", "tasks/demo"]);
  assert.equal(date.code, 1, date.out);
  assert.match(date.out, /impossible date 2026-13-01/);
});
