// Tests for skills/verify/scripts/preflight.mjs. Run: node --test test/preflight.test.mjs
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";

const script = fileURLToPath(new URL("../skills/verify/scripts/preflight.mjs", import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), "preflight-test-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
const run = (args, env) => { const r = spawnSync(process.execPath, [script, ...args], { encoding: "utf8", env: env ? { ...process.env, ...env } : process.env }); return { code: r.status, out: r.stdout + r.stderr }; };
const LINE = /^[\w-]+: (allowed|refused(?: \((session|environment|permission)\))?: .+|needs approval: .+)$/;
const lines = (out) => out.split("\n").filter((l) => LINE.test(l));

const repo = join(tmp, "repo");
const scratch = join(tmp, "scratch");
mkdirSync(repo);
const git = (...a) => spawnSync("git", ["-C", repo, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...a], { encoding: "utf8" });
git("init", "-q");
writeFileSync(join(repo, "a.txt"), "a\n");
git("add", "."); git("commit", "-qm", "init");

// The rules every base operation needs (worktree add/remove, git status, git add, cp -R, git cat-file).
const BASE = "Read,Bash(git cat-file:*),Bash(git worktree:*),Bash(git status:*),Bash(cp:*)";
const ALL = `${BASE},Bash(git add:*)`;

test("every operation allowed in a git repository: one line each, exit 0, nothing left behind", () => {
  const r = run([repo, "--scratch", scratch]);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(lines(r.out), ["git-read: allowed", "loopback: allowed", "scratch-write: allowed", "copy: allowed", "worktree: allowed", "git-status: allowed", "git-stage: allowed"]);
  assert.match(r.out, /^preflight: 7 allowed, 0 refused \(session allowlist not checked\)\. OK$/m);
  assert.deepEqual(readdirSync(scratch), []);
  assert.equal(git("worktree", "list").stdout.trim().split("\n").length, 1);
  assert.equal(git("status", "--porcelain").stdout, "");
});

test("no allowlist: says session allowlist not checked instead of pretending it passed", () => {
  const r = run([repo, "--scratch", scratch]);
  assert.match(r.out, /^note: session allowlist not checked/m);
  assert.doesNotMatch(r.out, /refused \(session\)/);
});

test("no git repository: worktree refused (environment) with its text, git-status and git-stage not tried, exit 1", () => {
  const plain = join(tmp, "plain");
  mkdirSync(plain);
  const r = run([plain, "--scratch", scratch]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^worktree: refused \(environment\): exit 128: .*not a git repository/m);
  assert.match(r.out, /^git-status: refused: needs the throwaway worktree, which was refused$/m);
  assert.match(r.out, /^preflight: 3 allowed, 4 refused \(git-read, worktree, git-status, git-stage\) \(session allowlist not checked\)\. FAIL$/m);
});

test("--read-only creates nothing, reports write operations as not tried, skips session checks, exits 0", () => {
  const ro = join(tmp, "ro-scratch");
  const r = run([repo, "--scratch", ro, "--read-only", "--check", "touch=touch x", "--allowed-tools", "Read", "--disallowed-tools", "Bash(git cat-file:*)"]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /^git-read: allowed$/m);
  assert.match(r.out, /^worktree: refused: read-only run \(not tried\)$/m);
  assert.match(r.out, /^touch: refused: read-only run \(not tried\)$/m);
  assert.match(r.out, /\(read-only run: reported, not failed\)\. OK$/m);
  assert.doesNotMatch(r.out, /session/);
  assert.equal(existsSync(ro), false);
  assert.equal(git("worktree", "list").stdout.trim().split("\n").length, 1);
});

test("a relative --scratch resolves against the current directory, not the repo; a refused scratch still reports every operation", () => {
  const r = spawnSync(process.execPath, [script, repo, "--scratch", "rel-scratch", "--check", "x=true"], { encoding: "utf8", cwd: tmp });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(existsSync(join(repo, "rel-scratch")), false);
  writeFileSync(join(tmp, "a-file"), "x\n");
  const bad = run([repo, "--scratch", join(tmp, "a-file", "sub"), "--check", "x=true", "--server", "true"]);
  assert.equal(bad.code, 1, bad.out);
  assert.match(bad.out, /^scratch-write: refused \(environment\): ENOTDIR/m);
  for (const op of ["copy", "worktree", "git-status", "git-stage", "server", "x"]) assert.match(bad.out, new RegExp(`^${op}: refused: `, "m"));
  assert.match(bad.out, /^loopback: allowed$/m);
});

test("--check: exit 0 is allowed, anything else refused (environment) with its output", () => {
  const r = run([repo, "--scratch", scratch, "--check", "node=node --version", "--check", "browser=echo no browser >&2; exit 3"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^node: allowed$/m);
  assert.match(r.out, /^browser: refused \(environment\): exit 3: no browser$/m);
});

test("refused (permission) for EACCES / permission denied, refused (environment) for a missing module", () => {
  const r = run([repo, "--scratch", scratch, "--check", "ro=mkdir ro && chmod 555 ro && touch ro/x; s=$?; chmod 755 ro; exit $s",
    "--check", "eperm=echo 'EPERM: operation not permitted, open x' >&2; exit 1",
    "--server", "node -e \"require('no-such-module-preflight')\""]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^ro: refused \(permission\): exit 1: .*[Pp]ermission denied/m);
  assert.match(r.out, /^eperm: refused \(permission\): exit 1: EPERM/m);
  assert.match(r.out, /^server: refused \(environment\): exited before 3000 ms \(1\): .*Cannot find module/m);
  assert.ok(lines(r.out).length >= 10, r.out);
});

test("--server: allowed while it runs, refused (environment) when it exits early", () => {
  const up = run([repo, "--scratch", scratch, "--server", "node -e \"setInterval(() => {}, 1000)\"", "--server-wait", "500"]);
  assert.equal(up.code, 0, up.out);
  assert.match(up.out, /^server: allowed$/m);
  const down = run([repo, "--scratch", scratch, "--server", "node -e \"console.error('port in use'); process.exit(1)\"", "--server-wait", "3000"]);
  assert.equal(down.code, 1, down.out);
  assert.match(down.out, /^server: refused \(environment\): exited before 3000 ms \(1\): port in use$/m);
});

test("--server with a taken --port is refused (environment) without starting it", async () => {
  const s = createServer();
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  const port = s.address().port;
  try {
    // The server would only print; a taken port must stop it before it starts.
    const r = run([repo, "--scratch", scratch, "--server", `node -e "console.log('started')" --port ${port}`]);
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, new RegExp(`^server: refused \\(environment\\): port ${port} in use`, "m"));
  } finally { s.close(); }
});

test("<free> is replaced by a free loopback port in --server, --setup and --check", () => {
  const listenOn = "node -e \"require('net').createServer().listen(Number(process.argv[1]), '127.0.0.1')\" <free>";
  const r = run([repo, "--scratch", scratch, "--server", listenOn, "--server-wait", "800", "--check", "port=test <free> -gt 0", "--verbose"]);
  assert.equal(r.code, 0, r.out);
  const port = (r.out.match(/^note: <free> is port (\d+)$/m) || [])[1];
  assert.ok(port, r.out);
  assert.match(r.out, new RegExp(`^# server: node .*" ${port}$`, "m"));
  assert.match(r.out, new RegExp(`^# port: test ${port} -gt 0$`, "m"));
  assert.match(r.out, /^server: allowed$/m);
  assert.doesNotMatch(r.out, /^# .*<free>/m);
});

test("--setup runs in the throwaway worktree before --server; a failed setup refuses setup and skips the server", () => {
  const ok = run([repo, "--scratch", scratch, "--setup", "test -f a.txt && echo s > marker",
    "--server", "node -e \"require('fs').statSync('marker'); setInterval(() => {}, 1000)\"", "--server-wait", "500"]);
  assert.equal(ok.code, 0, ok.out);
  assert.deepEqual(lines(ok.out).slice(-2), ["setup: allowed", "server: allowed"]);
  const bad = run([repo, "--scratch", scratch, "--setup", "ln -s /no/such/node_modules node_modules && test -d node_modules/.bin", "--server", "true"]);
  const check = run([repo, "--scratch", scratch, "--setup", "echo s > marker", "--check", "inwt=test -f a.txt && test -f marker && git add marker"]);
  assert.equal(check.code, 0, check.out);
  assert.match(check.out, /^inwt: allowed$/m);
  assert.equal(bad.code, 1, bad.out);
  assert.match(bad.out, /^setup: refused \(environment\): exit 1/m);
  assert.match(bad.out, /^server: refused: needs --setup, which was refused$/m);
  assert.equal(git("status", "--porcelain").stdout, "");
});

test("npx in --setup, --server and --check runs as npx --no-install, never twice, never as an argument", () => {
  const bin = join(tmp, "fakebin");
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, "npx"), "#!/bin/sh\necho \"npx args: $*\" >&2\nexit 3\n");
  chmodSync(join(bin, "npx"), 0o755);
  const env = { PATH: `${bin}:${process.env.PATH}` };
  const r = run([repo, "--scratch", scratch, "--check", "a=npx some-pkg --flag", "--check", "b=npx --no-install other", "--check", "c=echo npx is a word",
    "--check", "d=true && PORT=1 npx vite"], env);
  assert.match(r.out, /^a: refused \(environment\): exit 3: npx args: --no-install some-pkg --flag$/m);
  assert.match(r.out, /^b: refused \(environment\): exit 3: npx args: --no-install other$/m);
  assert.match(r.out, /^c: allowed$/m);
  assert.match(r.out, /^d: refused \(environment\): exit 3: npx args: --no-install vite$/m);
});

test("--allowed-tools: every command allowed passes the session check and drops the 'not checked' note", () => {
  const r = run([repo, "--scratch", scratch, "--allowed-tools", ALL, "--check", "n=node --version", "--allowed-tools", "Bash(node:*)"]);
  assert.equal(r.code, 0, r.out);
  assert.doesNotMatch(r.out, /not checked/);
  assert.match(r.out, /^preflight: 8 allowed, 0 refused\. OK$/m);
});

test("--allowed-tools: a command with no allow rule is refused (session) and named, exit 1", () => {
  const r = run([repo, "--scratch", scratch, "--allowed-tools", `${BASE},Bash(npm run:*)`,
    "--check", "images-red=touch cue.wav && git add cue.wav && ! npm run check:images"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^git-stage: refused \(session\): no allow rule for git add \.preflight-probe$/m);
  assert.match(r.out, /^images-red: refused \(session\): no allow rule for touch cue\.wav, git add cue\.wav$/m);
  assert.match(r.out, /^preflight: 6 allowed, 2 refused \(git-stage, images-red\)\. FAIL$/m);
  const green = run([repo, "--scratch", scratch, "--allowed-tools", `${ALL},Bash(npm run:*),Bash(touch:*)`, "--check", "s=touch cue.wav && git add cue.wav; true"]);
  assert.equal(green.code, 0, green.out);
  assert.match(green.out, /^s: allowed$/m);
});

test("rule syntax: prefix :*, glob *, exact, bare Bash; compound commands split outside quotes; typed commands only", () => {
  const r = run([repo, "--scratch", scratch, "--allowed-tools", `${ALL} Bash(npm run *) Bash(node:*) Bash(printf a)`,
    "--check", "glob=npm run x || true", "--check", "exact=printf a", "--check", "inexact=printf ab",
    "--check", "quoted=node -e \"console.log('a && b; c | d')\"", "--check", "env=FOO=1 node --version",
    "--check", "inside=node -e \"require('child_process').execSync('git --version')\""]);
  assert.match(r.out, /^glob: (allowed|refused \(environment\).*)$/m);
  assert.match(r.out, /^exact: allowed$/m);
  assert.match(r.out, /^inexact: refused \(session\): no allow rule for printf ab$/m);
  assert.match(r.out, /^quoted: allowed$/m);
  assert.match(r.out, /^env: allowed$/m);
  assert.match(r.out, /^inside: allowed$/m);
  assert.doesNotMatch(r.out, /^glob: refused \(session\)/m);
  const bare = run([repo, "--scratch", scratch, "--allowed-tools", "Bash", "--check", "x=echo hi | cat"]);
  assert.equal(bare.code, 0, bare.out);
});

test("--disallowed-tools: a deny rule wins over an allow rule and is named", () => {
  const r = run([repo, "--scratch", scratch, "--allowed-tools", ALL, "--disallowed-tools", "Bash(git checkout:*),Bash(git worktree remove:*)",
    "--check", "co=true && git checkout -b x"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^worktree: refused \(session\): denied by Bash\(git worktree remove:\*\)$/m);
  assert.match(r.out, /^co: refused \(session\): denied by Bash\(git checkout:\*\)/m);
  const denyOnly = run([repo, "--scratch", scratch, "--disallowed-tools", "Bash(git add:*)"]);
  assert.equal(denyOnly.code, 1, denyOnly.out);
  assert.match(denyOnly.out, /^git-stage: refused \(session\): denied by Bash\(git add:\*\)$/m);
  assert.match(denyOnly.out, /\(session allowlist not checked\)\. FAIL$/m);
});

test("--settings reads permissions.allow, deny, ask and defaultMode", () => {
  const f = join(tmp, "settings.json");
  writeFileSync(f, JSON.stringify({ permissions: { allow: ALL.split(","), deny: ["Bash(rm:*)"], ask: ["Bash(git push:*)"], defaultMode: "acceptEdits" } }));
  const r = run([repo, "--scratch", scratch, "--settings", f, "--check", "t=touch y", "--check", "p=git push --dry-run nowhere; true", "--check", "rm=rm -f y"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^t: allowed$/m);
  assert.match(r.out, /^p: refused \(session\): approval asked by Bash\(git push:\*\) for git push --dry-run nowhere$/m);
  assert.match(r.out, /^rm: refused \(session\): denied by Bash\(rm:\*\)$/m);
  const hp = run([repo, "--scratch", scratch, "--settings", f, "--human-present", "--check", "p=git push --dry-run nowhere; true"]);
  assert.equal(hp.code, 0, hp.out);
  assert.match(hp.out, /^p: needs approval: git push --dry-run nowhere$/m);
  writeFileSync(join(tmp, "bad.json"), "{ not json");
  assert.equal(run([repo, "--settings", join(tmp, "bad.json")]).code, 2);
});

test("--human-present: a missing rule prints needs approval, not refused, and does not fail; deny still refuses", () => {
  const r = run([repo, "--scratch", scratch, "--allowed-tools", BASE, "--human-present"]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /^git-stage: needs approval: git add \.preflight-probe$/m);
  assert.match(r.out, /^preflight: 6 allowed, 0 refused, 1 needs approval \(git-stage\)\. OK$/m);
  const d = run([repo, "--scratch", scratch, "--allowed-tools", BASE, "--disallowed-tools", "Bash(git add:*)", "--human-present"]);
  assert.equal(d.code, 1, d.out);
  assert.match(d.out, /^git-stage: refused \(session\): denied by Bash\(git add:\*\)$/m);
});

test("--permission-mode: acceptEdits allows file commands, bypassPermissions allows all but deny", () => {
  const noCp = BASE.replace(",Bash(cp:*)", "") + ",Bash(git add:*)";
  const def = run([repo, "--scratch", scratch, "--allowed-tools", noCp]);
  assert.match(def.out, /^copy: refused \(session\): no allow rule for cp -R /m);
  const ae = run([repo, "--scratch", scratch, "--allowed-tools", noCp, "--permission-mode", "acceptEdits", "--check", "t=touch z && sed -i.bak s/a/b/ z"]);
  assert.equal(ae.code, 0, ae.out);
  const by = run([repo, "--scratch", scratch, "--permission-mode", "bypassPermissions", "--disallowed-tools", "Bash(git add:*)"]);
  assert.equal(by.code, 1, by.out);
  assert.match(by.out, /^git-stage: refused \(session\): denied by/m);
  assert.match(by.out, /^copy: allowed$/m);
  assert.doesNotMatch(by.out, /not checked/);
});

test("--also clone, archive, sed-i: tried in scratch and session-checked", () => {
  const r = run([repo, "--scratch", scratch, "--also", "clone,archive,sed-i", "--allowed-tools", `${ALL},Bash(git clone:*)`]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^clone: allowed$/m);
  assert.match(r.out, /^archive: refused \(session\): no allow rule for git archive -o /m);
  assert.match(r.out, /^sed-i: refused \(session\): no allow rule for sed -i\.bak /m);
  const free = run([repo, "--scratch", scratch, "--also", "clone,archive,sed-i"]);
  assert.equal(free.code, 0, free.out);
  assert.deepEqual(lines(free.out).slice(-3), ["clone: allowed", "archive: allowed", "sed-i: allowed"]);
  assert.deepEqual(readdirSync(scratch), []);
});

test("--verbose prints each command; an unknown revision refuses the worktree", () => {
  const r = run([repo, "--scratch", scratch, "--rev", "no-such-rev", "--verbose"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^# worktree: git worktree add --detach .* no-such-rev$/m);
  assert.match(r.out, /^worktree: refused \(environment\): exit \d+: /m);
});

test("usage errors exit 2", () => {
  assert.equal(run(["--nope"]).code, 2);
  assert.equal(run(["--check", "noequals"]).code, 2);
  assert.equal(run(["--server-wait", "soon"]).code, 2);
  assert.equal(run(["--also", "rsync"]).code, 2);
  assert.equal(run(["--permission-mode", "yolo"]).code, 2);
  assert.equal(run(["--settings", join(tmp, "missing.json")]).code, 2);
  assert.equal(run(["--help"]).code, 0);
});

// The session rules are judged before anything runs: a command the session refuses or asks about never runs here.
test("a --check, --setup or --server the session refuses is reported and never run", () => {
  const mark = (name) => join(tmp, `ran-${name}`);
  const touch = (name) => `node -e "require('fs').writeFileSync(process.argv[1], 'x')" ${mark(name)}`;
  const r = run([repo, "--scratch", scratch, "--allowed-tools", ALL, "--check", `c=${touch("check")}`, "--server", `${touch("server")} && sleep 5`, "--server-wait", "500"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^c: refused \(session\): no allow rule for node -e /m);
  assert.match(r.out, /^server: refused \(session\): no allow rule for node -e .*, sleep 5$/m);
  const denied = run([repo, "--scratch", scratch, "--disallowed-tools", "Bash(node:*)", "--setup", touch("setup"), "--check", `after=${touch("after")}`]);
  assert.equal(denied.code, 1, denied.out);
  assert.match(denied.out, /^setup: refused \(session\): denied by Bash\(node:\*\)$/m);
  assert.match(denied.out, /^after: refused \(session\): denied by Bash\(node:\*\)$/m);
  for (const m of ["check", "server", "setup", "after"]) assert.equal(existsSync(mark(m)), false, `${m} ran: ${r.out}${denied.out}`);
});
test("a refused --setup holds back the server and checks it prepares; an approval prompt runs nothing", () => {
  const mark = join(tmp, "ran-held");
  const r = run([repo, "--scratch", scratch, "--allowed-tools", `${ALL},Bash(node:*)`, "--setup", "touch nm", "--server", `node -e "require('fs').writeFileSync('${mark}', 's')"`, "--check", `t=node -e "require('fs').writeFileSync('${mark}', 'c')"`]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^setup: refused \(session\): no allow rule for touch nm$/m);
  assert.match(r.out, /^server: refused: needs --setup, which was refused$/m);
  assert.match(r.out, /^t: refused: needs --setup, which was refused$/m);
  const hp = run([repo, "--scratch", scratch, "--allowed-tools", ALL, "--human-present", "--setup", `node -e "require('fs').writeFileSync('${mark}', 'a')"`, "--check", "t=true"]);
  assert.equal(hp.code, 0, hp.out);
  assert.match(hp.out, /^setup: needs approval: node -e /m);
  assert.match(hp.out, /^t: needs approval: needs --setup, which needs approval$/m);
  assert.equal(existsSync(mark), false, r.out + hp.out);
});
test("a worktree the session refuses is never created", () => {
  const hooked = join(tmp, "hooked");
  const mark = join(tmp, "ran-worktree");
  mkdirSync(hooked);
  const g = (...a) => spawnSync("git", ["-C", hooked, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...a], { encoding: "utf8" });
  g("init", "-q"); writeFileSync(join(hooked, "a.txt"), "a\n"); g("add", "."); g("commit", "-qm", "init");
  // git worktree add runs post-checkout, so the marker shows whether it ran.
  writeFileSync(join(hooked, ".git/hooks/post-checkout"), `#!/bin/sh\ntouch '${mark}'\n`);
  chmodSync(join(hooked, ".git/hooks/post-checkout"), 0o755);
  const r = run([hooked, "--scratch", scratch, "--disallowed-tools", "Bash(git worktree:*)"]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^worktree: refused \(session\): denied by Bash\(git worktree:\*\)$/m);
  assert.match(r.out, /^git-stage: refused: needs the throwaway worktree, which was refused$/m);
  assert.equal(existsSync(mark), false, r.out);
  assert.equal(run([hooked, "--scratch", scratch]).code, 0);
  assert.equal(existsSync(mark), true, "the hook marks a worktree that was added");
});
test("--only tries one role's base operations and nothing else", () => {
  const fresh = join(tmp, "only-scratch");
  const reviewer = run([repo, "--scratch", fresh, "--only", "git-read"]);
  assert.equal(reviewer.code, 0, reviewer.out);
  assert.deepEqual(lines(reviewer.out), ["git-read: allowed"]);
  assert.match(reviewer.out, /^preflight: 1 allowed, 0 refused \(session allowlist not checked\) \(only git-read\)\. OK$/m);
  assert.equal(existsSync(fresh), false, "nothing written for a read-only role");
  const stage = run([repo, "--scratch", scratch, "--only", "git-stage", "--check", "x=test -f a.txt"]);
  assert.equal(stage.code, 0, stage.out);
  assert.deepEqual(lines(stage.out), ["worktree: allowed", "git-stage: allowed", "x: allowed"]);
  assert.equal(run([repo, "--only", "git-read,server"]).code, 2);
});

// Fix round 1 (stabilize-codex-review.md, MUST-FIX 1): an ask rule is judged like the runner judges it, and the
// command judged is the command run.
test("an ask rule needs no allow list and wins over a broad allow; the asked command never runs", () => {
  const mark = join(tmp, "ran-asked");
  let k = 0;
  const settings = (permissions) => { const f = join(tmp, `ask-${++k}.json`); writeFileSync(f, JSON.stringify({ permissions })); return f; };
  for (const permissions of [{ ask: ["Bash(touch:*)"] }, { allow: ["Bash"], ask: ["Bash(touch:*)"] }]) {
    const f = settings(permissions);
    const present = run([repo, "--scratch", scratch, "--only", "git-read", "--human-present", "--settings", f, "--check", `dummy=touch ${mark}`]);
    assert.equal(existsSync(mark), false, `${JSON.stringify(permissions)}: the asked command ran\n${present.out}`);
    assert.equal(present.code, 0, present.out);
    assert.match(present.out, new RegExp(`^dummy: needs approval: touch ${mark}$`, "m"));
    const unattended = run([repo, "--scratch", scratch, "--only", "git-read", "--settings", f, "--check", `dummy=touch ${mark}`]);
    assert.equal(existsSync(mark), false, `${JSON.stringify(permissions)}: the asked command ran\n${unattended.out}`);
    assert.equal(unattended.code, 1, unattended.out);
    assert.match(unattended.out, /^dummy: refused \(session\): approval asked by Bash\(touch:\*\) for touch /m);
  }
});

test("every git command the preflight runs is the command the session rules judged: no git -C", () => {
  // A git first on PATH that logs each call before running the real one.
  const real = spawnSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).stdout.trim();
  const bin = join(tmp, "logging-git");
  const log = join(tmp, "git-calls.log");
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, "git"), `#!/bin/sh\nprintf '%s\\n' "git $*" >> '${log}'\nexec '${real}' "$@"\n`);
  chmodSync(join(bin, "git"), 0o755);
  const env = { PATH: `${bin}:${process.env.PATH}` };
  const calls = () => (existsSync(log) ? readFileSync(log, "utf8").trim().split("\n").filter(Boolean) : []);
  // A deny rule for a spelling the agent never types changes nothing, because nothing runs under that spelling.
  const r = run([repo, "--scratch", scratch, "--only", "git-read,git-status,git-stage", "--disallowed-tools", "Bash(git -C:*)"], env);
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(calls().filter((c) => c.startsWith("git -C")), [], r.out);
  assert.ok(calls().some((c) => c.startsWith("git cat-file -e ")), calls().join("\n"));
  // A deny rule for the command as typed stops it before it runs.
  rmSync(log, { force: true });
  const denied = run([repo, "--scratch", scratch, "--only", "git-read", "--disallowed-tools", "Bash(git cat-file:*)"], env);
  assert.equal(denied.code, 1, denied.out);
  assert.match(denied.out, /^git-read: refused \(session\): denied by Bash\(git cat-file:\*\)$/m);
  assert.deepEqual(calls(), [], denied.out);
});
