// Regression tests for the one regression the recheck of 4243ac8 found (stabilize-codex-recheck.md, MF10): the
// light-only pass let a folder with tickets but no index.md through, and skipped --head. Tests (a) and (b) fail on
// 4243ac8 and pass after the fix; (c) keeps the light-only pass. Run: node --test test/check-records-fix2.test.mjs.
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const repo = fileURLToPath(new URL("..", import.meta.url));
const script = join(repo, "skills/verify/scripts/check-records.mjs");
const green = join(repo, "test/fixtures/records/green");
const tmp = mkdtempSync(join(tmpdir(), "check-records-fix2-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
const run = (args) => { const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" }); return { code: r.status, out: r.stdout + r.stderr }; };
const light = "# Light: fix a typo\nFiles: README.md · Door: two-way · Stakes: none\n";
let n = 0;
// A copy of the green fixture with its Task records folder edited, committed so --rev and --head have a commit to read.
function project(edit) {
  const dir = join(tmp, `p${++n}`);
  cpSync(green, dir, { recursive: true });
  edit(join(dir, "tasks"));
  const git = (...a) => { const r = spawnSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...a], { encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); };
  git("init", "-q");
  git("add", ".");
  git("commit", "-qm", "records");
  return dir;
}
const lightOnly = () => project((t) => { rmSync(join(t, "demo"), { recursive: true }); writeFileSync(join(t, "20261219-light-typo.md"), light); });

test("MF10 (a): a folder with ticket files but no index.md fails, also when it holds a light record", () => {
  // The recheck's case: --records names the spec folder, whose index.md is gone, and a light record sits beside its tickets.
  const dir = project((t) => {
    rmSync(join(t, "demo/index.md"));
    rmSync(join(t, "demo/04-verify-abc1234-verification.md"));
    writeFileSync(join(t, "demo/20261219-light-doc.md"), light);
  });
  for (const args of [["--records", "tasks/demo"], ["--records", "tasks/demo", "--rev", "HEAD", "--head", "HEAD"]]) {
    const r = run([dir, ...args]);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /^error: tasks\/demo: has ticket or record files but no index\.md/m);
    assert.doesNotMatch(r.out, /\bOK$/m);
  }
  // The same through the AGENTS.md pointer: the Task records folder itself holds a ticket file and a light record.
  const flat = project((t) => {
    cpSync(join(t, "demo/01-demo.md"), join(t, "01-demo.md"));
    rmSync(join(t, "demo"), { recursive: true });
    writeFileSync(join(t, "20261219-light-typo.md"), light);
  });
  const f = run([flat]);
  assert.equal(f.code, 1, f.out);
  assert.match(f.out, /^error: tasks: has ticket or record files but no index\.md/m);
});

test("MF10 (b): an unknown --head fails before the light-only pass", () => {
  const dir = lightOnly();
  const head = run([dir, "--head", "no-such-branch"]);
  assert.equal(head.code, 2, head.out);
  assert.match(head.out, /--head revision no-such-branch not found/);
  // --rev was already resolved first (it picks the snapshot to read), so this part passes on 4243ac8 too.
  const rev = run([dir, "--rev", "no-such-branch"]);
  assert.equal(rev.code, 2, rev.out);
  assert.match(rev.out, /revision no-such-branch not found/);
});

test("MF10 (c): a Task records folder holding only light records still passes, with --head omitted or valid", () => {
  const dir = lightOnly();
  for (const args of [[], ["--head", "HEAD"], ["--rev", "HEAD", "--head", "HEAD"]]) {
    const r = run([dir, ...args]);
    assert.equal(r.code, 0, r.out);
    assert.match(r.out, /^check-records: 0 spec folder\(s\) checked under tasks.*; 1 light record\(s\), which this check does not read\. OK$/m);
  }
});
