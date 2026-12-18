// Regression tests for the record check fixes after the Codex review of the stabilize commits
// (stabilize-codex-review.md, MUST-FIX 2 to 8 and 10). Each test fails on 826027d and passes after the fix.
// Run: node --test test/check-records-fix1.test.mjs. Each case copies test/fixtures/records/green and edits it.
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
const tmp = mkdtempSync(join(tmpdir(), "check-records-fix1-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;
function project(edit) {
  const dir = join(tmp, `p${++n}`);
  cpSync(green, dir, { recursive: true });
  edit?.(join(dir, "tasks/demo"));
  return dir;
}
const run = (args) => { const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" }); return { code: r.status, out: r.stdout + r.stderr }; };
const check = (dir) => run([dir, "--records", "tasks/demo"]);
const sub = (d, f, a, b) => { const p = join(d, f); const t = readFileSync(p, "utf8"); assert.ok(t.includes(a), `${f} lacks ${a}`); writeFileSync(p, t.replaceAll(a, b)); };
const A = "abc1234abc1234abc1234abc1234abc1234abc12";
const decide = (d, file, line) => {
  const p = join(d, file);
  if (!/^## Record$/m.test(readFileSync(p, "utf8"))) appendFileSync(p, "\n## Record\n");
  appendFileSync(p, `- User decision: ${line}\n`);
};
const tick = (d, row, done) => sub(d, "index.md", row.replace("DONE", done ? "[ ]" : "[x]"), row.replace("DONE", done ? "[x]" : "[ ]"));
const ROW01 = "| 01 | [Demo 01](01-demo.md) | none | two-way | DONE |";
const ROW03 = "| 03 | [Demo 03](03-demo.md) | none | two-way | DONE |";
// A record's text with some header and verdict fields changed.
const variant = (text, { verdict, mode, overall, run: time, sq } = {}) => {
  let t = text;
  if (verdict) t = t.replace(/^## Spec axis: \w+/m, `## Spec axis: ${verdict}`);
  if (mode) t = t.replace(/^Mode: \S+/m, `Mode: ${mode}`);
  if (overall) t = t.replace(/^Overall: .*$/m, `Overall: ${overall}`);
  if (time) t = t.replace(/Run: \d{4}-\d{2}-\d{2} \d{2}:\d{2}/, `Run: ${time}`);
  if (sq === "none") t = t.replace(/^- SQ1: .*$/m, "none");
  return t;
};
const record = (d, name) => readFileSync(join(d, name), "utf8");

// A git repository holding AGENTS.md; commit(file, text) commits one file and returns the new sha.
function gitProject(name) {
  const dir = join(tmp, name);
  mkdirSync(dir);
  const git = (...a) => { const r = spawnSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...a], { encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  git("init", "-q", "-b", "main");
  cpSync(join(green, "AGENTS.md"), join(dir, "AGENTS.md"));
  const commit = (file, text, msg) => { writeFileSync(join(dir, file), text); git("add", "."); git("commit", "-qm", msg); return git("rev-parse", "HEAD"); };
  return { dir, git, commit, d: join(dir, "tasks/demo") };
}
// Binds ticket t's green record to a real commit: the file name, the Candidate, the review line and decisions.
function bind(d, t, sha) {
  const from = `${t}-verify-abc1234-verification.md`;
  const to = `${t}-verify-${sha.slice(0, 7)}-verification.md`;
  writeFileSync(join(d, to), record(d, from).replace(`Candidate: ${A}`, `Candidate: ${sha}`).replace("Candidate: abc1234 ·", `Candidate: ${sha.slice(0, 7)} ·`));
  rmSync(join(d, from));
  if (record(d, "index.md").includes(from)) sub(d, "index.md", from, to);
  if (record(d, `${t}-demo.md`).includes("abc1234")) sub(d, `${t}-demo.md`, "abc1234", sha.slice(0, 7));
}

test("MF2: Frozen never skips a folder in the current Record format, and a freeze needs every row ticked", () => {
  const freeze = (d) => sub(d, "index.md", "Record format: 3", "Record format: 3\nFrozen: 2026-12-19");
  // Adding Frozen to a folder whose tick has no verify record does not make it pass.
  const unverified = check(project((d) => { rmSync(join(d, "04-verify-abc1234-verification.md")); freeze(d); }));
  assert.equal(unverified.code, 1, unverified.out);
  assert.match(unverified.out, /row 04 is ticked, but it has no verify record/);
  // An indented row is a table row like any other.
  const indented = check(project((d) => { freeze(d); sub(d, "index.md", ROW01.replace("DONE", "[x]"), `  ${ROW01.replace("DONE", "[ ]")}`); }));
  assert.equal(indented.code, 1, indented.out);
  assert.match(indented.out, /tasks\/demo\/index\.md: is Frozen, but row\(s\) 01 are unticked/);
});

test("MF2: a frozen folder in an older format needs a tickets table, every row ticked and the owner's one-way manual checks", () => {
  const legacy = (d) => sub(d, "index.md", "Record format: 3", "Record format: 2\nFrozen: 2026-12-19");
  const indented = check(project((d) => { legacy(d); sub(d, "index.md", ROW01.replace("DONE", "[x]"), `  ${ROW01.replace("DONE", "[ ]")}`); }));
  assert.equal(indented.code, 1, indented.out);
  assert.match(indented.out, /is Frozen, but row\(s\) 01 are unticked/);
  const noTable = check(project((d) => { legacy(d); sub(d, "index.md", "| # | Ticket | Blocked by | Door | Done |\n| --- | --- | --- | --- | --- |\n", ""); }));
  assert.equal(noTable.code, 1, noTable.out);
  assert.match(noTable.out, /is Frozen, but has no tickets table/);
  const owed = check(project((d) => {
    legacy(d);
    sub(d, "index.md", "| 04 | [Demo 04](04-demo.md) | none | two-way (inferred) | [x] |", "| 04 | [Demo 04](04-demo.md) | none | two-way (inferred) | [x] |\n| 01R | [AC1 screenshot review](01R-screenshot-review.md) | 01 | one-way | [x] |");
    writeFileSync(join(d, "01R-screenshot-review.md"), "# 01R - AC1 screenshot review\n\n## Acceptance checks\n- Manual check: one screenshot.\n\n## Record\n- Manual check (advisory): 2026-12-18 coordinator (delegated by alice, AGENTS.md): looks fine.\n");
  }));
  assert.equal(owed.code, 1, owed.out);
  assert.match(owed.out, /is Frozen, but one-way review row 01R has no `Manual check:` line from the Decision owner "alice"/);
  // A closed folder in an older format is reported and passes.
  const closed = check(project(legacy));
  assert.equal(closed.code, 0, closed.out);
  assert.match(closed.out, /^frozen, not checked: tasks\/demo \(Frozen: 2026-12-19; Record format: 2\)$/m);
});

test("MF3: a record whose Mode is missing or disagrees with its file name is an error, not skipped for an older pass", () => {
  const missing = check(project((d) => writeFileSync(join(d, "01-verify-abc1234-verification-2.md"), variant(record(d, "01-verify-abc1234-verification.md"), { verdict: "fail", overall: "back to the executor", mode: "missing", run: "2026-12-17 03:00", sq: "none" }))));
  assert.equal(missing.code, 1, missing.out);
  assert.match(missing.out, /01-verify-abc1234-verification-2\.md: Mode "missing" is not verification or self-check/);
  const swapped = check(project((d) => writeFileSync(join(d, "01-verify-abc1234-verification-2.md"), variant(record(d, "01-verify-abc1234-verification.md"), { mode: "self-check", overall: "self-check passed", run: "2026-12-17 03:00", sq: "none" }))));
  assert.equal(swapped.code, 1, swapped.out);
  assert.match(swapped.out, /01-verify-abc1234-verification-2\.md: its file name says verification, but its Mode is self-check/);
});

test("MF3: the same tie between reruns is ambiguous with and without --head", () => {
  const p = gitProject("mf3");
  const c = p.commit("a.js", "1\n", "code");
  cpSync(join(green, "tasks"), join(p.dir, "tasks"), { recursive: true });
  for (const t of ["01", "02", "03", "04"]) bind(p.d, t, c);
  // One candidate, one Run, one rerun number: a failing record under the short sha, a passing one under the full sha.
  const short = `01-verify-${c.slice(0, 7)}-verification.md`;
  const pass = variant(record(p.d, short), { sq: "none" });
  writeFileSync(join(p.d, `01-verify-${c}-verification.md`), pass);
  writeFileSync(join(p.d, short), variant(pass, { verdict: "fail", overall: "back to the executor" }));
  p.git("add", "."); p.git("commit", "-qm", "records");
  for (const args of [[], ["--rev", "HEAD", "--head", "HEAD"]]) {
    const r = run([p.dir, "--records", "tasks/demo", ...args]);
    assert.equal(r.code, 1, `${args.join(" ")}\n${r.out}`);
    assert.match(r.out, /row 01 is ticked, but its latest verify record is ambiguous/);
  }
});

test("MF4: a ship note's cited record must exist and match its file name; a missing one does not move the must-fix away", () => {
  const note = (cites) => (d) => writeFileSync(join(d, "41-ship-fffffff.md"), `## Merge risk\nHead: fffffff · Tickets: 01 · Verify records: ${cites}\n**Before merge:**\n- open must-fix: a stale save wins\n`);
  const missing = check(project(note("01-verify-fffffff-verification.md")));
  assert.equal(missing.code, 1, missing.out);
  assert.match(missing.out, /41-ship-fffffff\.md: cites 01-verify-fffffff-verification\.md, which is not a verify record in this folder/);
  assert.match(missing.out, /row 01 is ticked, but ship note 41-ship-fffffff\.md lists an open must-fix/);
  // A record whose Candidate is not the sha its file name gives is an error.
  const renamed = check(project((d) => sub(d, "01-verify-abc1234-verification.md", `Candidate: ${A}`, `Candidate: ${"d".repeat(40)}`)));
  assert.equal(renamed.code, 1, renamed.out);
  assert.match(renamed.out, /01-verify-abc1234-verification\.md: its file name gives candidate abc1234, but its Candidate is dddddddddddd/);
});

test("MF5: with --head, a ticket ticked after the folder's newest candidate has its own candidate's range checked", () => {
  const p = gitProject("mf5");
  const a = p.commit("a.js", "1\n", "A: ticket 01");
  const b = p.commit("a.js", "2\n", "B: tickets 02 to 04");
  cpSync(join(green, "tasks"), join(p.dir, "tasks"), { recursive: true });
  bind(p.d, "01", a);
  for (const t of ["02", "03", "04"]) bind(p.d, t, b);
  p.git("add", "."); p.git("commit", "-qm", "records");
  const r = run([p.dir, "--rev", "HEAD", "--records", "tasks/demo", "--head", "HEAD"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, new RegExp(`commit ${b.slice(0, 12)} after ticket 01's verified candidate ${a.slice(0, 12)} changes a\\.js`));
  // A ticket already ticked at the newer candidate was closed before that change: its range is not checked again.
  const q = gitProject("mf5-closed");
  const a2 = q.commit("a.js", "1\n", "A: ticket 01");
  cpSync(join(green, "tasks"), join(q.dir, "tasks"), { recursive: true });
  bind(q.d, "01", a2);
  const later = {};
  for (const t of ["02", "03", "04"]) { later[t] = record(q.d, `${t}-verify-abc1234-verification.md`); rmSync(join(q.d, `${t}-verify-abc1234-verification.md`)); }
  for (const row of ["| 02 | [Demo 02](02-demo.md) | none | one-way | DONE |", ROW03, "| 04 | [Demo 04](04-demo.md) | none | two-way (inferred) | DONE |"]) tick(q.d, row, false);
  sub(q.d, "index.md", "## Frontier\n\nnone", "## Frontier\n\n02, 03, 04");
  q.git("add", "."); q.git("commit", "-qm", "ticket 01 records");
  const b2 = q.commit("a.js", "2\n", "B: tickets 02 to 04");
  for (const t of ["02", "03", "04"]) { writeFileSync(join(q.d, `${t}-verify-abc1234-verification.md`), later[t]); bind(q.d, t, b2); }
  for (const row of ["| 02 | [Demo 02](02-demo.md) | none | one-way | DONE |", ROW03, "| 04 | [Demo 04](04-demo.md) | none | two-way (inferred) | DONE |"]) tick(q.d, row, true);
  sub(q.d, "index.md", "## Frontier\n\n02, 03, 04", "## Frontier\n\nnone");
  q.git("add", "."); q.git("commit", "-qm", "tickets 02 to 04 records");
  const ok = run([q.dir, "--rev", "HEAD", "--records", "tasks/demo", "--head", "HEAD"]);
  assert.equal(ok.code, 0, ok.out);
  // Code from a branch that left ticket 01's candidate before its tick, merged after it, does not reopen ticket 01.
  q.git("checkout", "-qb", "side", a2);
  q.commit("side.js", "x\n", "side work from ticket 01's candidate");
  q.git("checkout", "-q", "main");
  q.git("merge", "-q", "--no-ff", "-m", "merge side", "side");
  const merged = run([q.dir, "--rev", "HEAD", "--records", "tasks/demo", "--head", "HEAD"]);
  assert.equal(merged.code, 1, merged.out);
  assert.match(merged.out, new RegExp(`after ticket 02, 03, 04's verified candidate ${b2.slice(0, 12)} changes side\\.js`));
  assert.doesNotMatch(merged.out, /ticket 01's verified candidate/);
});

test("MF6: an earlier independent review's must-fix on the same candidate is not cleared by a waiver or a missing review", () => {
  const reviewed = (d) => {
    sub(d, "02-verify-abc1234-verification.md", "Must-fix: none", "Must-fix: code: a failed read lets a write overwrite the save");
    sub(d, "02-verify-abc1234-verification.md", "Overall: ready for ship", "Overall: back to the executor");
  };
  const REVIEW = /^Independent review: .*$/m;
  const rerun = (d, scope, overall) => writeFileSync(join(d, "02-verify-abc1234-verification-2.md"),
    variant(record(d, "02-verify-abc1234-verification.md"), { overall, run: "2026-12-17 02:00" }).replace(REVIEW, scope));
  const waived = check(project((d) => { reviewed(d); rerun(d, "", "independent review outstanding"); decide(d, "02-demo.md", "2026-12-18 alice: waive-review abc1234: prototype save slot."); }));
  assert.equal(waived.code, 1, waived.out);
  assert.match(waived.out, /row 02 is ticked, but its latest verify record 02-verify-abc1234-verification-2\.md is not ready for ship \(.*02-verify-abc1234-verification\.md's independent review of this candidate lists must-fix: code: a failed read lets a write overwrite the save\); it needs `accept-limitation abc1234` from the Decision owner/);
  const waiverLine = check(project((d) => { reviewed(d); rerun(d, "Independent review waived: 2026-12-18 alice: prototype save slot.", "ready for ship"); }));
  assert.equal(waiverLine.code, 1, waiverLine.out);
  assert.match(waiverLine.out, /02-verify-abc1234-verification-2\.md: Overall says ready for ship, but 02-verify-abc1234-verification\.md's independent review of this candidate lists must-fix/);
  // A new review of the same candidate with no must-fix retracts it, and so does the owner's accept-limitation.
  const rereviewed = check(project((d) => { reviewed(d); rerun(d, "Independent review: 2026-12-18 · Reviewer: gpt-5 (openai) · Implementer: claude · Verifier: claude · Candidate: abc1234 · Must-fix: none · Report: reviews/02.txt", "ready for ship"); }));
  assert.equal(rereviewed.code, 0, rereviewed.out);
  const accepted = check(project((d) => { reviewed(d); rerun(d, "", "independent review outstanding"); decide(d, "02-demo.md", "2026-12-18 alice: waive-review abc1234: prototype save slot."); decide(d, "02-demo.md", "2026-12-18 alice: accept-limitation abc1234: known limitation."); }));
  assert.equal(accepted.code, 0, accepted.out);
});

test("MF7: every decision line is checked whether or not its row is ticked, and answer-sq names no sha", () => {
  const late = check(project((d) => {
    tick(d, ROW03, false);
    sub(d, "index.md", "## Frontier\n\nnone", "## Frontier\n\n03");
    decide(d, "03-demo.md", "2027-01-01 coordinator (delegated by alice, AGENTS.md): answer-sq: spec OQ3: use blue.");
    sub(d, "index.md", "| Stuck can never happen | sent to grill |", "| Stuck can never happen | sent to grill |\n| spec OQ3 | Blue | decided (03 Record) |");
  }));
  assert.equal(late.code, 1, late.out);
  assert.match(late.out, /row 03: "coordinator" signs a decision dated 2027-01-01, after its delegation ended \(until 2026-12-31\)/);
  const withSha = check(project((d) => decide(d, "03-demo.md", "2026-12-18 alice: answer-sq abc1234: spec OQ9 yes.")));
  assert.equal(withSha.code, 1, withSha.out);
  assert.match(withSha.out, /row 03 is ticked, but its answer-sq decision names a candidate sha/);
});

test("MF8: a folder in an older Record format that is not frozen is not checked, and the run fails", () => {
  const active = (d) => { sub(d, "index.md", "Record format: 3", "Record format: 2"); tick(d, ROW01, false); rmSync(join(d, "04-verify-abc1234-verification.md")); };
  const selected = check(project(active));
  assert.equal(selected.code, 1, selected.out);
  assert.match(selected.out, /^error: tasks\/demo\/index\.md: Record format 2 is older than the 3 this check reads, so the folder is not checked/m);
  assert.doesNotMatch(selected.out, /records complete/);
  // Scanning the Task records folder, the legacy folder fails the run beside a current one that passes.
  const dir = project(active);
  cpSync(join(green, "tasks/demo"), join(dir, "tasks/live"), { recursive: true });
  const scan = run([dir]);
  assert.equal(scan.code, 1, scan.out);
  assert.match(scan.out, /^error: tasks\/demo\/index\.md: Record format 2 is older/m);
  assert.match(scan.out, /1 spec folder\(s\) checked, 1 legacy not checked/);
});

test("MF10: a Task records folder holding only light records passes; a spec folder without its index still fails", () => {
  const light = "# Light: fix a typo\nFiles: README.md · Door: two-way · Stakes: none\n";
  const only = project();
  rmSync(join(only, "tasks/demo"), { recursive: true });
  writeFileSync(join(only, "tasks/20261219-light-typo.md"), light);
  const r = run([only]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /^check-records: 0 spec folder\(s\) checked under tasks; 1 light record\(s\), which this check does not read\. OK$/m);
  const lost = project((d) => rmSync(join(d, "index.md")));
  writeFileSync(join(lost, "tasks/20261219-light-typo.md"), light);
  const l = run([lost]);
  assert.equal(l.code, 1, l.out);
  assert.match(l.out, /^error: tasks\/demo: has ticket or record files but no index\.md/m);
  const empty = project();
  rmSync(join(empty, "tasks/demo"), { recursive: true });
  assert.equal(run([empty]).code, 2);
});
