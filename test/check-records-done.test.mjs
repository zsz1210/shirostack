// Tests for the Done rule of skills/verify/scripts/check-records.mjs (C6): each ticked implementing row reads
// its applicable verify record (the newest candidate's), and only decisions of the right kind, signer and date
// for that same candidate cover what the record lacks. Also frozen folders.
// Run: node --test test/check-records-done.test.mjs. Each case copies test/fixtures/records/green and edits it.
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
const tmp = mkdtempSync(join(tmpdir(), "check-records-done-"));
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
const errors = (out) => out.split("\n").filter((l) => l.startsWith("error:"));
const sub = (d, f, a, b) => { const p = join(d, f); const t = readFileSync(p, "utf8"); assert.ok(t.includes(a), `${f} lacks ${a}`); writeFileSync(p, t.replace(a, b)); };
const A = "abc1234abc1234abc1234abc1234abc1234abc12";
const B = "def5678def5678def5678def5678def5678def56";
const OVERALL = { pass: "ready for ship", fail: "back to the executor", inconclusive: "the user decides" };
// Writes `name`: ticket 01's record for candidate `cand`, run at `time`, with `verdict` on the spec axis.
const rec01 = (d, name, { cand = A, time = "2026-12-17 02:00", verdict = "pass" } = {}) => writeFileSync(join(d, name),
  readFileSync(join(green, "tasks/demo/01-verify-abc1234-verification.md"), "utf8")
    .replace(`Candidate: ${A}`, `Candidate: ${cand}`).replace("Run: 2026-12-17 01:00", `Run: ${time}`)
    .replace("## Spec axis: pass", `## Spec axis: ${verdict}`).replace("Overall: ready for ship", `Overall: ${OVERALL[verdict]}`)
    .replace("- SQ1: rule 6 stuck can never be reached in play (exhaustive search).", "none"));
// Adds a User decision line to a ticket's `## Record` section.
const decide = (d, file, line) => {
  const p = join(d, file);
  if (!/^## Record$/m.test(readFileSync(p, "utf8"))) appendFileSync(p, "\n## Record\n");
  appendFileSync(p, `- User decision: ${line}\n`);
};
const openMustFix = (d) => sub(d, "42-ship-abc1234.md", "- open must-fix: none", "- open must-fix: two tabs lose a clear");
// Points ticket t's green record at a real commit: it is renamed for the sha (a record is named after its
// candidate), and its header, its review line, the index's spec-question row and the ticket's decision name it.
const bind = (d, t, sha) => {
  const f = `${t}-verify-abc1234-verification.md`;
  const to = `${t}-verify-${sha.slice(0, 7)}-verification.md`;
  writeFileSync(join(d, to), readFileSync(join(d, f), "utf8").replace(`Candidate: ${A}`, `Candidate: ${sha}`).replace("Candidate: abc1234 ·", `Candidate: ${sha.slice(0, 7)} ·`));
  rmSync(join(d, f));
  if (readFileSync(join(d, "index.md"), "utf8").includes(f)) sub(d, "index.md", f, to);
  if (t === "03" || t === "04") sub(d, `${t}-demo.md`, "accept-candidate abc1234", `accept-candidate ${sha.slice(0, 7)}`);
};

test("Done (1): an older candidate's pass after a newer candidate failed is stale", () => {
  const newer = (d) => rec01(d, "01-verify-def5678-verification.md", { cand: B, verdict: "fail" });
  const fail = check(project(newer));
  assert.equal(fail.code, 1, fail.out);
  assert.equal(errors(fail.out).length, 1, fail.out);
  assert.match(fail.out, /row 01 is ticked, but its latest verify record 01-verify-def5678-verification\.md is not ready for ship \(spec axis fail, standards axis pass\); it needs `accept-limitation def5678` from the Decision owner/);
  // Verifying the older candidate again (A, then B, then A) does not bring its pass back.
  const again = check(project((d) => { newer(d); rec01(d, "01-verify-abc1234-verification-2.md", { time: "2026-12-17 03:00" }); }));
  assert.equal(again.code, 1, again.out);
  assert.equal(errors(again.out).length, 1, again.out);
  assert.match(again.out, /row 01 is ticked, but its latest verify record 01-verify-abc1234-verification-2\.md verifies candidate abc1234 again after 01-verify-def5678-verification\.md verified candidate def5678; verify the newest candidate, or pass --head/);
  // A passing rerun of the newest candidate is what counts.
  const fixed = check(project((d) => { newer(d); rec01(d, "01-verify-def5678-verification-2.md", { cand: B, time: "2026-12-17 03:00" }); }));
  assert.equal(fixed.code, 0, fixed.out);
});

test("Done (1) with --head: the newest candidate in head's history counts, not a later run on an older commit", () => {
  const dir = join(tmp, "stale-git");
  mkdirSync(dir);
  const git = (...a) => { const r = spawnSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...a], { encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  git("init", "-q");
  cpSync(join(green, "AGENTS.md"), join(dir, "AGENTS.md"));
  writeFileSync(join(dir, "a.js"), "1\n");
  git("add", "."); git("commit", "-qm", "first candidate");
  const x = git("rev-parse", "HEAD");
  writeFileSync(join(dir, "a.js"), "2\n");
  git("commit", "-qam", "second candidate");
  const y = git("rev-parse", "HEAD");
  cpSync(join(green, "tasks"), join(dir, "tasks"), { recursive: true });
  const d = join(dir, "tasks/demo");
  bind(d, "01", x);
  for (const t of ["02", "03", "04"]) bind(d, t, y);
  rec01(d, `01-verify-${y.slice(0, 7)}-verification.md`, { cand: y, verdict: "fail" });
  rec01(d, `01-verify-${x.slice(0, 7)}-verification-2.md`, { cand: x, time: "2026-12-17 03:00" });
  git("add", "."); git("commit", "-qm", "records");
  const r = run([dir, "--records", "tasks/demo", "--head", "HEAD"]);
  assert.equal(r.code, 1, r.out);
  assert.equal(errors(r.out).length, 1, r.out);
  assert.match(r.out, new RegExp(`row 01 is ticked, but its latest verify record 01-verify-${y.slice(0, 7)}-verification\\.md is not ready for ship \\(spec axis fail`));
});

test("Done (2): an open must-fix blocks until the Decision owner accepts the limitation for that candidate", () => {
  const red = check(project(openMustFix));
  assert.equal(red.code, 1, red.out);
  assert.equal(errors(red.out).length, 2, red.out);
  assert.match(red.out, /row 01 is ticked, but ship note 42-ship-abc1234\.md lists an open must-fix; only the Decision owner's `accept-limitation abc1234` decision accepts it/);
  assert.match(red.out, /row 02 is ticked, but ship note 42-ship-abc1234\.md lists an open must-fix/);
  const both = (line) => (d) => { openMustFix(d); decide(d, "01-demo.md", line); decide(d, "02-demo.md", line); };
  const accepted = check(project(both("2026-12-18 alice: accept-candidate abc1234: ship it.")));
  assert.equal(accepted.code, 1, "accepting the candidate is not accepting a must-fix");
  assert.equal(errors(accepted.out).length, 2, accepted.out);
  const limited = check(project(both("2026-12-18 alice: accept-limitation abc1234: two tabs may lose a clear; feedback record filed.")));
  assert.equal(limited.code, 0, limited.out);
  // A must-fix in the record's own independent review needs the same decision.
  const review = (d) => {
    sub(d, "02-verify-abc1234-verification.md", "Must-fix: none", "Must-fix: a failed read lets a write overwrite the save");
    sub(d, "02-verify-abc1234-verification.md", "Overall: ready for ship", "Overall: back to the executor");
  };
  const reviewed = check(project(review));
  assert.equal(reviewed.code, 1, reviewed.out);
  assert.equal(errors(reviewed.out).length, 1, reviewed.out);
  assert.match(reviewed.out, /row 02 is ticked, but its latest verify record 02-verify-abc1234-verification\.md is not ready for ship \(the independent review lists must-fix: a failed read lets a write overwrite the save\); it needs `accept-limitation abc1234` from the Decision owner/);
  assert.equal(check(project((d) => { review(d); decide(d, "02-demo.md", "2026-12-18 alice: accept-limitation abc1234: known limitation."); })).code, 0);
});

test("Done (3): an answer to a spec question covers nothing", () => {
  const inconclusive = (d) => rec01(d, "01-verify-abc1234-verification-2.md", { verdict: "inconclusive" });
  const answered = check(project((d) => { inconclusive(d); decide(d, "01-demo.md", "2026-12-18 alice: answer-sq: SQ1: stuck stays unreachable."); }));
  assert.equal(answered.code, 1, answered.out);
  assert.equal(errors(answered.out).length, 1, answered.out);
  assert.match(answered.out, /row 01 is ticked, but its latest verify record 01-verify-abc1234-verification-2\.md is not ready for ship \(spec axis inconclusive, standards axis pass\); it needs `accept-candidate abc1234` from the Decision owner or a delegate granted it/);
  // Beside an accept-candidate decision for the candidate the answer is simply recorded.
  const accepted = check(project((d) => { inconclusive(d); decide(d, "01-demo.md", "2026-12-18 alice: answer-sq: SQ1: stuck stays unreachable."); decide(d, "01-demo.md", "2026-12-18 alice: accept-candidate abc1234: accepted."); }));
  assert.equal(accepted.code, 0, accepted.out);
  // It answers no open must-fix either.
  const mustFix = check(project((d) => { openMustFix(d); decide(d, "01-demo.md", "2026-12-18 alice: answer-sq: SQ1: stuck stays unreachable."); }));
  assert.match(mustFix.out, /row 01 is ticked, but ship note 42-ship-abc1234\.md lists an open must-fix/);
  // No decision stands in for a missing verify record.
  const none = check(project((d) => { rmSync(join(d, "04-verify-abc1234-verification.md")); }));
  assert.equal(none.code, 1, none.out);
  assert.match(none.out, /row 04 is ticked, but it has no verify record; no decision replaces one/);
  // A decision line without a kind (the older format) is an error, never a bypass.
  const kindless = check(project((d) => { inconclusive(d); decide(d, "01-demo.md", "2026-12-18 alice: accept as known limitation."); }));
  assert.equal(kindless.code, 1, kindless.out);
  assert.equal(errors(kindless.out).length, 1, kindless.out);
  assert.match(kindless.out, /row 01 is ticked, but its User decision line "accept as known limitation\." names no decision kind/);
});

test("Done (4): a delegate signs only the kinds AGENTS.md grants it, until its date, and never for a one-way door", () => {
  const signed = (line, agents) => check(project((d) => {
    sub(d, "03-demo.md", "2026-12-17 coordinator (delegated by alice, AGENTS.md): accept-candidate abc1234:", line);
    if (agents) sub(join(d, "../.."), "AGENTS.md", "coordinator: answer-sq, accept-candidate until 2026-12-31", agents);
  }));
  const expired = signed("2027-01-04 coordinator (delegated by alice, AGENTS.md): accept-candidate abc1234:");
  assert.equal(expired.code, 1, expired.out);
  assert.match(expired.out, /row 03 is ticked, but "coordinator" signs a decision dated 2027-01-04, after its delegation ended \(until 2026-12-31\)/);
  for (const kind of ["accept-limitation", "waive-review"]) {
    const r = signed(`2026-12-17 coordinator (delegated by alice, AGENTS.md): ${kind} abc1234:`);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, new RegExp(`"coordinator" signs ${kind}; only the Decision owner signs ${kind}, never a delegate`));
  }
  const narrow = signed("2026-12-17 coordinator (delegated by alice, AGENTS.md): accept-candidate abc1234:", "coordinator: answer-sq until 2026-12-31");
  assert.equal(narrow.code, 1, narrow.out);
  assert.match(narrow.out, /"coordinator" signs accept-candidate, but AGENTS\.md grants it only answer-sq/);
  for (const scope of ["close inconclusive checks with its own recorded runs", "answer-sq, accept-candidate until 2026-02-30", "anything until 2026-12-31"]) {
    const r = signed("2026-12-17 coordinator (delegated by alice, AGENTS.md): accept-candidate abc1234:", `coordinator: ${scope}`);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /"coordinator"'s `Decision delegate:` line grants no decision kind/);
  }
  // Ticket 02 is a one-way door: only the owner accepts its inconclusive candidate.
  const oneWay = (who) => check(project((d) => {
    sub(d, "02-verify-abc1234-verification.md", "## Spec axis: pass", "## Spec axis: inconclusive");
    sub(d, "02-verify-abc1234-verification.md", "Overall: ready for ship", "Overall: the user decides");
    decide(d, "02-demo.md", `2026-12-18 ${who}: accept-candidate abc1234: accepted.`);
  }));
  const delegated = oneWay("coordinator (delegated by alice, AGENTS.md)");
  assert.equal(delegated.code, 1, delegated.out);
  assert.match(delegated.out, /row 02 is ticked, but "coordinator" accepts a one-way-door candidate; only the Decision owner accepts one/);
  assert.equal(oneWay("alice").code, 0);
});

test("Done (5): verify records, reviews, decisions and ship notes bind to one candidate sha", () => {
  // A decision for another sha covers nothing; one with no sha is malformed.
  const other = check(project((d) => sub(d, "03-demo.md", "accept-candidate abc1234", "accept-candidate def5678")));
  assert.equal(other.code, 1, other.out);
  assert.match(other.out, /row 03 is ticked, but its latest verify record 03-verify-abc1234-verification\.md is not ready for ship \(spec axis inconclusive, standards axis pass\); it needs `accept-candidate abc1234`/);
  const bare = check(project((d) => sub(d, "03-demo.md", "accept-candidate abc1234:", "accept-candidate:")));
  assert.match(bare.out, /its accept-candidate decision names no candidate sha/);
  // An independent review of another sha is no review of this candidate.
  const reviewOther = (d) => sub(d, "02-verify-abc1234-verification.md", "Candidate: abc1234 ·", "Candidate: def5678 ·");
  const misread = check(project(reviewOther));
  assert.equal(misread.code, 1, misread.out);
  assert.match(misread.out, /02-verify-abc1234-verification\.md: Overall says ready for ship, but the independent review read def5678, not this record's candidate abc1234/);
  const outstanding = (d) => { reviewOther(d); sub(d, "02-verify-abc1234-verification.md", "Overall: ready for ship", "Overall: independent review outstanding"); };
  const owed = check(project(outstanding));
  assert.equal(owed.code, 1, owed.out);
  assert.match(owed.out, /row 02 is ticked, but its latest verify record 02-verify-abc1234-verification\.md is not ready for ship \(the independent review read def5678, not this record's candidate abc1234\); it needs `waive-review abc1234` from the Decision owner/);
  assert.equal(check(project((d) => { outstanding(d); decide(d, "02-demo.md", "2026-12-18 alice: waive-review abc1234: prototype save slot."); })).code, 0);
  // A ship note that cites only another candidate's record for the ticket is not about this candidate.
  const older = (d, cites) => {
    rec01(d, "01-verify-def5678-verification.md", { cand: B, time: "2026-12-17 00:30" });
    writeFileSync(join(d, "41-ship-def5678.md"), `## Merge risk\nHead: def5678 · Tickets: 01 · Verify records: ${cites}\n**Before merge:**\n- open must-fix: a stale save wins\n`);
  };
  const stale = check(project((d) => older(d, "01-verify-def5678-verification.md")));
  assert.equal(stale.code, 0, stale.out);
  const current = check(project((d) => older(d, "01-verify-abc1234-verification.md")));
  assert.equal(current.code, 1, current.out);
  assert.match(current.out, /row 01 is ticked, but ship note 41-ship-def5678\.md lists an open must-fix/);
});

test("Done (5) with --head: a verified candidate outside head's history is no candidate for the row", () => {
  const dir = join(tmp, "sha-git");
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
  for (const t of ["02", "03", "04"]) bind(d, t, cand);
  bind(d, "01", off);
  git("add", "."); git("commit", "-qm", "records");
  const r = run([dir, "--records", "tasks/demo", "--head", "HEAD"]);
  assert.equal(r.code, 1, r.out);
  assert.equal(errors(r.out).length, 1, r.out);
  assert.match(r.out, /row 01 is ticked, but none of its verification records is for a candidate in --head HEAD \([0-9a-f]{12}\)'s history/);
});

test("Done (6): a reversible manual check still pending is advisory; a one-way one blocks", () => {
  const review = (d, door, record) => {
    sub(d, "index.md", "| 04 | [Demo 04](04-demo.md) | none | two-way (inferred) | [x] |", `| 04 | [Demo 04](04-demo.md) | none | two-way (inferred) | [x] |\n| 01R | [AC1 screenshot review](01R-screenshot-review.md) | 01 | ${door} | [x] |`);
    writeFileSync(join(d, "01R-screenshot-review.md"), `# 01R - AC1 screenshot review\n\n## Acceptance checks\n- Manual check: one screenshot of a selection, reviewed by the Decision owner.\n\n## Record\n${record}\n`);
  };
  const noted = "- Manual check (advisory): 2026-12-18 coordinator (delegated by alice, AGENTS.md): the outline reads at arm's length.";
  const reversible = check(project((d) => review(d, "two-way", noted)));
  assert.equal(reversible.code, 0, reversible.out);
  assert.match(reversible.out, /^advisory: .*review row 01R is ticked with only "coordinator \(delegated by alice, AGENTS\.md\)"'s `Manual check \(advisory\):` line\(s\); the Decision owner "alice" has not confirmed it/m);
  const oneWay = check(project((d) => review(d, "one-way", noted)));
  assert.equal(oneWay.code, 1, oneWay.out);
  assert.equal(errors(oneWay.out).length, 1, oneWay.out);
  assert.match(oneWay.out, /review row 01R is ticked, but it is a one-way door, so only the Decision owner's `Manual check:` line closes it/);
  assert.equal(check(project((d) => review(d, "one-way", `${noted}\n- Manual check: 2026-12-19 alice: agreed.`))).code, 0);
  // A decision is no manual check, whatever its kind.
  const decided = check(project((d) => review(d, "two-way", "- User decision: 2026-12-18 alice: accept-candidate abc1234: skip the screenshot.")));
  assert.equal(decided.code, 1, decided.out);
  assert.match(decided.out, /review row 01R is ticked, but 01R-screenshot-review\.md has no `Manual check: <YYYY-MM-DD> alice: <result>` line/);
});

test("Frozen: a folder in the current format is still checked in full; in an older one only its closure is read", () => {
  const freeze = (d, line = "Frozen: 2026-12-18") => sub(d, "index.md", "Record format: 3", `Record format: 3\n${line}`);
  const broken = (d) => { freeze(d); sub(d, "index.md", "| Stuck can never happen | sent to grill |", "| Stuck can never happen | bogus |"); rmSync(join(d, "04-verify-abc1234-verification.md")); };
  const r = check(project(broken));
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /row 04 is ticked, but it has no verify record/);
  assert.match(r.out, /status "bogus" must be open/);
  assert.match(r.out, /1 spec folder\(s\) checked, under/);
  // Once the folder is in an older format, the check reads only its closure, and says so.
  const old = check(project((d) => { broken(d); sub(d, "index.md", "Record format: 3", "Record format: 2"); }));
  assert.equal(old.code, 0, old.out);
  assert.match(old.out, /^frozen, not checked: tasks\/demo \(Frozen: 2026-12-18; Record format: 2\)$/m);
  assert.match(old.out, /0 spec folder\(s\) checked, 1 frozen not checked, under tasks\/demo: no folder in Record format 3; only each frozen folder's closure .* was read\. OK/);
  // Freezing is only for a closed folder, with one real date.
  const open = check(project((d) => { freeze(d); sub(d, "index.md", "| 03 | [Demo 03](03-demo.md) | none | two-way | [x] |", "| 03 | [Demo 03](03-demo.md) | none | two-way | [ ] |"); }));
  assert.equal(open.code, 1, open.out);
  assert.match(open.out, /tasks\/demo\/index\.md: is Frozen, but row\(s\) 03 are unticked; freeze a folder only once every row is ticked/);
  const badDate = check(project((d) => freeze(d, "Frozen: 2026-13-01")));
  assert.equal(badDate.code, 1, badDate.out);
  assert.match(badDate.out, /`Frozen: 2026-13-01` is not `Frozen: <YYYY-MM-DD>`/);
  const twice = check(project((d) => freeze(d, "Frozen: 2026-12-18\nFrozen: 2026-12-19")));
  assert.equal(twice.code, 1, twice.out);
  assert.match(twice.out, /has 2 `Frozen:` lines; keep exactly one/);
  // Beside a frozen folder in an older format, an open one is still checked.
  const dir = project((d) => { broken(d); sub(d, "index.md", "Record format: 3", "Record format: 2"); });
  cpSync(join(green, "tasks/demo"), join(dir, "tasks/live"), { recursive: true });
  sub(join(dir, "tasks/live"), "index.md", "| Stuck can never happen | sent to grill |", "| Stuck can never happen | open |");
  const mixed = run([dir]);
  assert.equal(mixed.code, 1, mixed.out);
  assert.equal(errors(mixed.out).length, 1, mixed.out);
  assert.match(mixed.out, /tasks\/live\/index\.md:\d+: every ticket row is ticked/);
  assert.match(mixed.out, /1 spec folder\(s\) checked, 1 frozen not checked/);
});
