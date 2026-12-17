// Tests for skills/verify/scripts/preflight.mjs. Run: node --test test/preflight.test.mjs
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const script = fileURLToPath(new URL("../skills/verify/scripts/preflight.mjs", import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), "preflight-test-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
const run = (args) => { const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" }); return { code: r.status, out: r.stdout + r.stderr }; };
const lines = (out) => out.split("\n").filter((l) => /^[\w-]+: (allowed|refused: .+)$/.test(l));

const repo = join(tmp, "repo");
const scratch = join(tmp, "scratch");
mkdirSync(repo);
const git = (...a) => spawnSync("git", ["-C", repo, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...a], { encoding: "utf8" });
git("init", "-q");
writeFileSync(join(repo, "a.txt"), "a\n");
git("add", "."); git("commit", "-qm", "init");

test("every operation allowed in a git repository: one line each, exit 0, nothing left behind", () => {
  const r = run([repo, "--scratch", scratch]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(lines(r.out), ["scratch-write: allowed", "copy: allowed", "worktree: allowed", "git-status: allowed", "git-stage: allowed", "loopback: allowed"]);
  assert.match(r.out, /^preflight: 6 allowed, 0 refused\. OK$/m);
  assert.deepEqual(readdirSync(scratch), []);
  assert.equal(git("worktree", "list").stdout.trim().split("\n").length, 1);
  assert.equal(git("status", "--porcelain").stdout, "");
});

test("no git repository: worktree refused with its text, git-status and git-stage refused, exit 1", () => {
  const plain = join(tmp, "plain");
  mkdirSync(plain);
  const r = run([plain, "--scratch", scratch]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^worktree: refused: exit 128: .*not a git repository/m);
  assert.match(r.out, /^git-status: refused: needs the throwaway worktree, which was refused$/m);
  assert.match(r.out, /^preflight: 3 allowed, 3 refused \(worktree, git-status, git-stage\)\. FAIL$/m);
});

test("--read-only reports refusals and exits 0", () => {
  const r = run([join(tmp, "plain"), "--scratch", scratch, "--read-only"]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /3 refused .*\(read-only run: reported, not failed\)\. OK$/m);
});

test("--check: exit 0 is allowed, anything else refused with its output", () => {
  const r = run([repo, "--scratch", scratch, "--check", "node=node --version", "--check", "browser=echo no browser >&2; exit 3"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^node: allowed$/m);
  assert.match(r.out, /^browser: refused: exit 3: no browser$/m);
});

test("--server: allowed while it runs, refused when it exits early", () => {
  const up = run([repo, "--scratch", scratch, "--server", "node -e \"setInterval(() => {}, 1000)\"", "--server-wait", "500"]);
  assert.equal(up.code, 0, up.out);
  assert.match(up.out, /^server: allowed$/m);
  const down = run([repo, "--scratch", scratch, "--server", "node -e \"console.error('port in use'); process.exit(1)\"", "--server-wait", "3000"]);
  assert.equal(down.code, 1, down.out);
  assert.match(down.out, /^server: refused: exited before 3000 ms \(1\): port in use$/m);
});

test("--verbose prints each command; an unknown revision refuses the worktree", () => {
  const r = run([repo, "--scratch", scratch, "--rev", "no-such-rev", "--verbose"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^# worktree: git -C .* worktree add --detach .* no-such-rev$/m);
  assert.match(r.out, /^worktree: refused: exit \d+: /m);
});

test("usage errors exit 2", () => {
  assert.equal(run(["--nope"]).code, 2);
  assert.equal(run(["--check", "noequals"]).code, 2);
  assert.equal(run(["--server-wait", "soon"]).code, 2);
  assert.equal(run(["--help"]).code, 0);
});
