#!/usr/bin/env node
// Permission preflight shipped by verify (references/preflight.md). Tries, in a throwaway folder,
// each operation a verify or feedback run uses, undoes it, and prints one line per operation:
//   <operation>: allowed
//   <operation>: refused: <text>
// Exit 1 when a required operation is refused. --read-only creates nothing: it tries only git-read and
// loopback, reports the write operations as refused (not tried) and exits 0.
// It sees refusals of the process it runs in (sandbox, file system, network); a runner that approves
// each command separately must also allow the commands it prints with --verbose.
// Dependency-free: node:* built-ins only. It never writes in the repo's working tree.
import { spawnSync, spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const HELP = `Usage: node preflight.mjs [repo] [--rev <candidate>] [--scratch <folder>] [--server <command>]
                         [--check <name>=<command>]... [--read-only] [--verbose]

repo        project root, a git repository (default: current directory)
--rev       commit for the throwaway worktree (default: HEAD)
--scratch   folder to work in; a fresh subfolder is made and removed (default: the system temp folder)
--server    the project's local server or test runner command; started in the throwaway worktree
            (or scratch), allowed when it is still running after --server-wait ms (default 3000)
--check     another operation the run needs, as name=command, run in the scratch folder; allowed on exit 0
--read-only try only git-read and loopback, report every write operation as refused (not tried), exit 0
--verbose   print each command before its result line

Operations: git-read (the candidate through git), loopback (listen on 127.0.0.1), scratch-write, copy (cp -R),
worktree (git worktree add/remove), git-status and git-stage (inside the throwaway worktree), then server and each --check.
Exit codes: 0 every operation allowed (or --read-only), 1 an operation refused, 2 usage error.`;

class UsageError extends Error {}
function parseArgs(argv) {
  const o = { repo: ".", rev: "HEAD", scratch: tmpdir(), server: null, serverWait: 3000, checks: [], readOnly: false, verbose: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => { const v = argv[++i]; if (v === undefined) throw new UsageError(`${a} needs a value`); return v; };
    if (a === "-h" || a === "--help") { console.log(HELP); process.exit(0); }
    else if (a === "--rev") o.rev = val();
    else if (a === "--scratch") o.scratch = val();
    else if (a === "--server") o.server = val();
    else if (a === "--server-wait") { o.serverWait = Number(val()); if (!Number.isInteger(o.serverWait) || o.serverWait < 0) throw new UsageError("--server-wait needs a whole number of milliseconds"); }
    else if (a === "--check") {
      const v = val();
      const k = v.indexOf("=");
      if (k < 1 || k === v.length - 1) throw new UsageError(`--check "${v}" is not name=command`);
      o.checks.push({ name: v.slice(0, k), command: v.slice(k + 1) });
    }
    else if (a === "--read-only") o.readOnly = true;
    else if (a === "--verbose") o.verbose = true;
    else if (a.startsWith("-")) throw new UsageError(`unknown option ${a}`);
    else o.repo = a;
  }
  return o;
}

const oneLine = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 200) || "no output";
function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", timeout: 60000, ...opts });
  if (r.error) return { ok: false, text: r.error.message };
  return r.status === 0 ? { ok: true } : { ok: false, text: `exit ${r.status ?? r.signal}: ${oneLine(r.stderr || r.stdout)}` };
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const results = [];
  const record = (name, cmd, r) => {
    if (o.verbose && cmd) console.log(`# ${name}: ${cmd}`);
    results.push({ name, ok: r.ok });
    console.log(r.ok ? `${name}: allowed` : `${name}: refused: ${oneLine(r.text)}`);
  };
  const repo = resolve(o.repo);
  const scratch = resolve(o.scratch);
  // Reading the candidate through git is all a read-only run does.
  record("git-read", `git -C ${repo} cat-file -e ${o.rev}^{commit}`, run("git", ["-C", repo, "cat-file", "-e", `${o.rev}^{commit}`]));
  record("loopback", "listen on 127.0.0.1:0", await listen());
  if (o.readOnly) {
    // A read-only run creates nothing: the write operations are reported as not tried.
    for (const name of ["scratch-write", "copy", "worktree", "git-status", "git-stage", ...(o.server ? ["server"] : []), ...o.checks.map((c) => c.name)]) {
      record(name, null, { ok: false, text: "read-only run (not tried)" });
    }
    return finish(o, results);
  }
  let box = null;
  try { mkdirSync(scratch, { recursive: true }); box = mkdtempSync(join(scratch, "preflight-")); }
  catch (e) { record("scratch-write", `mkdir ${scratch}`, { ok: false, text: e.message }); }
  const wt = box && join(box, "worktree");
  let added = false;
  try {
    if (box) {
      try { writeFileSync(join(box, "probe.txt"), "probe\n"); rmSync(join(box, "probe.txt")); record("scratch-write", `write and delete ${box}/probe.txt`, { ok: true }); }
      catch (e) { record("scratch-write", `write ${box}/probe.txt`, { ok: false, text: e.message }); }
      try { mkdirSync(join(box, "tree/sub"), { recursive: true }); writeFileSync(join(box, "tree/sub/f.txt"), "f\n"); } catch { /* reported by copy */ }
      record("copy", `cp -R ${box}/tree ${box}/tree-copy`, run("cp", ["-R", join(box, "tree"), join(box, "tree-copy")]));
      const add = run("git", ["-C", repo, "worktree", "add", "--detach", wt, o.rev]);
      added = add.ok;
      record("worktree", `git -C ${repo} worktree add --detach ${wt} ${o.rev}`, add);
    } else {
      for (const name of ["copy", "worktree"]) record(name, null, { ok: false, text: "needs the scratch folder, which was refused" });
    }
    if (added) {
      record("git-status", `git -C ${wt} status --porcelain`, run("git", ["-C", wt, "status", "--porcelain"]));
      let stage;
      try { writeFileSync(join(wt, ".preflight-probe"), "probe\n"); stage = run("git", ["-C", wt, "add", ".preflight-probe"]); }
      catch (e) { stage = { ok: false, text: e.message }; }
      record("git-stage", `git -C ${wt} add .preflight-probe`, stage);
    } else {
      for (const name of ["git-status", "git-stage"]) record(name, null, { ok: false, text: "needs the throwaway worktree, which was refused" });
    }
    if (o.server) record("server", o.server, box ? await server(o.server, added ? wt : box, o.serverWait) : { ok: false, text: "needs the scratch folder, which was refused" });
    for (const c of o.checks) record(c.name, c.command, box ? run(c.command, [], { cwd: box, shell: true }) : { ok: false, text: "needs the scratch folder, which was refused" });
  } finally {
    if (added) {
      const rm = run("git", ["-C", repo, "worktree", "remove", "--force", wt]);
      if (!rm.ok) record("worktree-remove", `git -C ${repo} worktree remove --force ${wt}`, rm);
    }
    if (box) {
      try { rmSync(box, { recursive: true, force: true }); } catch { /* named below */ }
      if (existsSync(box)) console.log(`note: could not remove ${box}`);
    }
  }
  return finish(o, results);
}

function finish(o, results) {
  const refused = results.filter((r) => !r.ok).map((r) => r.name);
  const mode = o.readOnly ? " (read-only run: reported, not failed)" : "";
  console.log(`preflight: ${results.length - refused.length} allowed, ${refused.length} refused${refused.length ? ` (${refused.join(", ")})` : ""}${mode}. ${refused.length && !o.readOnly ? "FAIL" : "OK"}`);
  return refused.length && !o.readOnly ? 1 : 0;
}

function listen() {
  return new Promise((done) => {
    const s = createServer();
    s.once("error", (e) => done({ ok: false, text: e.message }));
    s.listen(0, "127.0.0.1", () => s.close(() => done({ ok: true })));
  });
}

function server(command, cwd, wait) {
  return new Promise((done) => {
    let out = "";
    let settled = false;
    const p = spawn(command, { cwd, shell: true, detached: process.platform !== "win32", stdio: ["ignore", "pipe", "pipe"] });
    const stop = () => { try { process.kill(-p.pid, "SIGTERM"); } catch { try { p.kill("SIGTERM"); } catch { /* gone */ } } };
    p.stdout.on("data", (d) => { out += d; });
    p.stderr.on("data", (d) => { out += d; });
    p.once("error", (e) => { if (!settled) { settled = true; done({ ok: false, text: e.message }); } });
    p.once("exit", (code, sig) => { if (!settled) { settled = true; done({ ok: false, text: `exited before ${wait} ms (${code ?? sig}): ${oneLine(out)}` }); } });
    setTimeout(() => { if (!settled) { settled = true; stop(); done({ ok: true }); } }, wait);
  });
}

main().then((code) => { process.exitCode = code; }).catch((e) => {
  if (e instanceof UsageError) console.error(`preflight: ${e.message}\n\n${HELP}`);
  else console.error(`preflight: ${e.message}`);
  process.exitCode = 2;
});
