#!/usr/bin/env node
// Permission preflight shipped by verify (references/preflight.md). Tries, in a throwaway folder,
// each operation a verify or feedback run uses, undoes it, and prints one line per operation:
//   <operation>: allowed
//   <operation>: refused (session): no allow rule for <command> | denied by <rule>
//   <operation>: refused (permission): <text>    EACCES, EPERM, sandbox, permission denied
//   <operation>: refused (environment): <text>   started but failed: missing module, port in use, bad repo
//   <operation>: refused: <text>                 not tried (read-only run, or a needed operation was refused)
//   <operation>: needs approval: <command>       --human-present: the session would ask, someone can answer
// The session rules are judged before an operation runs (deny, then ask, then allow): one the session would
// refuse or ask about is reported and never executed, so a disallowed --setup, --server or --check has no side
// effect here. Each operation runs exactly the command that was judged, in its own folder (never git -C).
// Exit 1 when a required operation is refused. --read-only creates nothing: it tries only git-read and
// loopback, reports the write operations as refused (not tried), skips the session checks and exits 0.
// --only names the base operations one role needs (a reviewer: git-read); the others are not tried.
// Two layers are checked. The process layer: refusals of the process this script runs in (sandbox, file
// system, network). The session layer: the runner's per-command tool rules (--allowed-tools,
// --disallowed-tools, --settings), matched against each command the agent itself types, split at
// && || ; | &. A rule like Bash(node:*) allows `node x.mjs`, not the commands x.mjs runs; the agent types
// those itself only when they are in a --check. Without rules the summary says "session allowlist not checked".
// Dependency-free: node:* built-ins only. It never writes in the repo's working tree.
import { spawnSync, spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const HELP = `Usage: node preflight.mjs [repo] [--rev <candidate>] [--scratch <folder>] [--setup <command>] [--server <command>]
                         [--check <name>=<command>]... [--also clone,archive,sed-i] [--only <operations>]
                         [--read-only] [--verbose]
                         [--allowed-tools "<rules>"] [--disallowed-tools "<rules>"] [--settings <file>]...
                         [--permission-mode <mode>] [--human-present]

repo        project root, a git repository (default: current directory)
--rev       commit for the throwaway worktree (default: HEAD)
--scratch   folder to work in; a fresh subfolder is made and removed (default: the system temp folder)
--setup     command run in the throwaway worktree (or scratch) before --server, e.g.
            "ln -s <repo>/node_modules node_modules"; allowed on exit 0
--server    the project's local server or test runner command; started in the throwaway worktree
            (or scratch), allowed when it is still running after --server-wait ms (default 3000).
            <free> is replaced by a free loopback port; a port given as --port N or PORT=N that is
            already taken is refused (environment) without starting the server
--check     another operation the run needs, as name=command, run after --setup in the throwaway worktree
            (or scratch); allowed on exit 0
--also      extra ways the run copies or edits: clone (git clone), archive (git archive), sed-i (sed -i)
--only      the base operations this role needs, comma-separated (default: all); git-status and git-stage
            bring the worktree. --setup, --server, --check and --also are tried whenever given
--read-only try only git-read and loopback, report every write operation as refused (not tried), exit 0
--verbose   print each command before its result line
Every npx in --setup, --server and --check runs as npx --no-install: a missing package fails, no registry.

Session rules (Claude Code syntax: Bash, Bash(git add:*), Bash(npm run *), Bash(npm test); others ignored):
--allowed-tools     the runner's allow rules, separated by commas or spaces
--disallowed-tools  the runner's deny rules; a deny rule wins over every allow rule
--settings          a Claude Code settings file; reads permissions.allow, deny, ask and defaultMode; an ask
                    rule wins over every allow rule and mode, and ask rules alone are checked too
--permission-mode   default | acceptEdits (also allows mkdir, touch, cp, mv, rm, rmdir, sed, assuming the
                    paths are inside the session's directories) | bypassPermissions (allows all but deny)
--human-present     someone answers approval prompts: print "needs approval" instead of refusing
An operation the session would refuse or ask about is reported without running it.

Each operation runs the command its --verbose line shows, in the repo, the worktree or scratch: the command judged.
Operations: git-read (the candidate through git), loopback (listen on 127.0.0.1), scratch-write, copy (cp -R),
worktree (git worktree add/remove), git-status and git-stage (inside the throwaway worktree), then each --also,
setup, server and each --check.
Exit codes: 0 every operation allowed (or --read-only; needs approval does not fail), 1 an operation refused, 2 usage error.`;

const MODES = ["default", "acceptEdits", "bypassPermissions", "plan", "dontAsk"];
const ALSO = ["clone", "archive", "sed-i"];
const BASE_OPS = ["git-read", "loopback", "scratch-write", "copy", "worktree", "git-status", "git-stage"];
class UsageError extends Error {}

// Split a rule list at commas and spaces outside parentheses.
function splitRules(s) {
  const out = [];
  let cur = "", depth = 0;
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth = Math.max(0, depth - 1);
    if (depth === 0 && (ch === "," || /\s/.test(ch))) { if (cur) out.push(cur); cur = ""; }
    else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}

function parseArgs(argv) {
  const o = { repo: ".", rev: "HEAD", scratch: tmpdir(), setup: null, server: null, serverWait: 3000, checks: [], also: [],
    readOnly: false, verbose: false, allow: null, deny: [], ask: [], mode: null, humanPresent: false, only: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => { const v = argv[++i]; if (v === undefined) throw new UsageError(`${a} needs a value`); return v; };
    if (a === "-h" || a === "--help") { console.log(HELP); process.exit(0); }
    else if (a === "--rev") o.rev = val();
    else if (a === "--scratch") o.scratch = val();
    else if (a === "--setup") o.setup = val();
    else if (a === "--server") o.server = val();
    else if (a === "--server-wait") { o.serverWait = Number(val()); if (!Number.isInteger(o.serverWait) || o.serverWait < 0) throw new UsageError("--server-wait needs a whole number of milliseconds"); }
    else if (a === "--check") {
      const v = val();
      const k = v.indexOf("=");
      if (k < 1 || k === v.length - 1) throw new UsageError(`--check "${v}" is not name=command`);
      o.checks.push({ name: v.slice(0, k), command: v.slice(k + 1) });
    }
    else if (a === "--also") {
      for (const x of val().split(",").map((s) => s.trim()).filter(Boolean)) {
        if (!ALSO.includes(x)) throw new UsageError(`--also takes ${ALSO.join(", ")}, not ${x}`);
        if (!o.also.includes(x)) o.also.push(x);
      }
    }
    else if (a === "--only") {
      o.only = val().split(",").map((x) => x.trim()).filter(Boolean);
      const bad = o.only.filter((x) => !BASE_OPS.includes(x));
      if (bad.length || !o.only.length) throw new UsageError(`--only takes ${BASE_OPS.join(", ")}${bad.length ? `, not ${bad.join(", ")}` : ""}`);
    }
    else if (a === "--allowed-tools" || a === "--allowedTools") o.allow = [...(o.allow ?? []), ...splitRules(val())];
    else if (a === "--disallowed-tools" || a === "--disallowedTools") o.deny.push(...splitRules(val()));
    else if (a === "--settings") readSettings(val(), o);
    else if (a === "--permission-mode") { o.mode = val(); if (!MODES.includes(o.mode)) throw new UsageError(`--permission-mode takes ${MODES.join(", ")}`); }
    else if (a === "--human-present") o.humanPresent = true;
    else if (a === "--read-only") o.readOnly = true;
    else if (a === "--verbose") o.verbose = true;
    else if (a.startsWith("-")) throw new UsageError(`unknown option ${a}`);
    else o.repo = a;
  }
  return o;
}

function readSettings(file, o) {
  let p;
  try { p = JSON.parse(readFileSync(file, "utf8")).permissions ?? {}; }
  catch (e) { throw new UsageError(`--settings ${file}: ${e.message}`); }
  const list = (k) => { if (p[k] !== undefined && !Array.isArray(p[k])) throw new UsageError(`--settings ${file}: permissions.${k} is not a list`); return p[k] ?? []; };
  if (p.allow !== undefined) o.allow = [...(o.allow ?? []), ...list("allow")];
  o.deny.push(...list("deny"));
  o.ask.push(...list("ask"));
  if (p.defaultMode && !o.mode && MODES.includes(p.defaultMode)) o.mode = p.defaultMode;
}

// ---- session rules ----

// Split a typed command into the simple commands the session approves one by one.
function subcommands(command) {
  const parts = [];
  let cur = "", q = null;
  const s = String(command);
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { cur += ch; if (ch === q) q = null; else if (ch === "\\" && q === '"' && i + 1 < s.length) cur += s[++i]; continue; }
    if (ch === "'" || ch === '"') { q = ch; cur += ch; continue; }
    if (ch === "\\" && i + 1 < s.length) { cur += ch + s[++i]; continue; }
    const two = s.slice(i, i + 2);
    if (two === "&&" || two === "||") { parts.push(cur); cur = ""; i++; continue; }
    if (ch === ";" || ch === "\n" || ch === "|") { parts.push(cur); cur = ""; continue; }
    if (ch === "&" && s[i - 1] !== ">" && s[i - 1] !== "<" && s[i + 1] !== ">") { parts.push(cur); cur = ""; continue; }
    cur += ch;
  }
  parts.push(cur);
  return parts.map((p) => {
    let t = p.replace(/\s+/g, " ").trim();
    for (let prev = null; prev !== t;) {
      prev = t;
      t = t.replace(/^[!({]\s*/, "").replace(/\s*[)}]$/, "").replace(/^[A-Za-z_][A-Za-z0-9_]*=(?:'[^']*'|"[^"]*"|\S*)\s+/, "").trim();
    }
    return t;
  }).filter(Boolean);
}

function ruleMatches(rule, cmd) {
  const m = /^Bash(?:\((.*)\))?$/s.exec(rule.trim());
  if (!m) return false;
  const spec = (m[1] ?? "*").replace(/\s+/g, " ").trim();
  if (spec === "*" || spec === "") return true;
  if (spec.endsWith(":*")) { const pre = spec.slice(0, -2); return cmd === pre || cmd.startsWith(pre + " "); }
  if (spec.includes("*")) return new RegExp(`^${spec.split("*").map((x) => x.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`, "s").test(cmd);
  return cmd === spec;
}

const BUILTIN = new Set(["true", "false", "echo", "pwd", "cd"]);
const EDIT_COMMANDS = new Set(["mkdir", "touch", "cp", "mv", "rm", "rmdir", "sed"]);

// Session verdict for the commands of one operation: null when allowed, else { kind, text }.
function sessionVerdict(o, commands) {
  const missing = [], asked = [];
  for (const c of commands) for (const sub of subcommands(c)) {
    const denied = o.deny.find((r) => ruleMatches(r, sub));
    if (denied) return { kind: "refused", text: `denied by ${denied}` };
    // An ask rule wins over every allow rule, the permission mode and the built-ins.
    const ask = o.ask.find((r) => ruleMatches(r, sub));
    if (ask) { if (!asked.some((a) => a.sub === sub)) asked.push({ sub, ask }); continue; }
    if (o.allow === null && o.mode !== "bypassPermissions") continue; // deny and ask rules only: allow side not checked
    const word = sub.split(" ")[0];
    if (BUILTIN.has(word) || o.mode === "bypassPermissions" || (o.mode === "acceptEdits" && EDIT_COMMANDS.has(word))) continue;
    if ((o.allow ?? []).some((r) => ruleMatches(r, sub))) continue;
    if (!missing.includes(sub)) missing.push(sub);
  }
  if (!missing.length && !asked.length) return null;
  const all = [...missing, ...asked.map((a) => a.sub)];
  if (o.humanPresent) return { kind: "approval", text: all.join(", ") };
  if (missing.length) return { kind: "refused", text: `no allow rule for ${missing.join(", ")}` };
  return { kind: "refused", text: `approval asked by ${asked[0].ask} for ${asked.map((a) => a.sub).join(", ")}` };
}

// ---- process layer ----

const oneLine = (s) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 200) || "no output";
const PERMISSION = /\b(EACCES|EPERM)\b|permission denied|operation not permitted|not permitted|sandbox|access denied/i;
const fail = (text, kind) => ({ ok: false, kind: kind ?? (PERMISSION.test(text) ? "permission" : "environment"), text });
const notTried = (text) => ({ ok: false, kind: "not-tried", text });

// A shell word: kept as is when plain, else single-quoted.
const q = (s) => (/^[A-Za-z0-9_/.:@%+=,-]+$/.test(s) ? s : `'${String(s).replace(/'/g, "'\\''")}'`);

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", timeout: 60000, ...opts });
  if (r.error) return fail(r.error.message);
  return r.status === 0 ? { ok: true } : fail(`exit ${r.status ?? r.signal}: ${oneLine(r.stderr || r.stdout)}`);
}

// npx never installs during a probe: a missing package fails fast instead of reaching the registry.
// Only npx in command position: at the start or after ; & | ( ! or a newline, plus spaces and VAR=value words.
const noInstall = (cmd) => cmd.replace(/(^|[;&|(!\n])((?:\s*[A-Za-z_][A-Za-z0-9_]*=\S*)*\s*)npx(?=\s)(?!\s+(?:--no-install|--no)\b)/g, "$1$2npx --no-install");

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const sessionOn = !o.readOnly && (o.allow !== null || o.mode === "bypassPermissions");
  const sessionRules = !o.readOnly && (o.deny.length > 0 || o.ask.length > 0);
  const results = [];
  const label = (r) => r.kind === "not-tried" ? `refused: ${oneLine(r.text)}` : `refused (${r.kind}): ${oneLine(r.text)}`;
  const report = (name, status, line) => { results.push({ name, status }); console.log(`${name}: ${line}`); };
  // One operation: its typed commands are judged against the session rules first, and it runs only when the
  // session would let it (a refusal or an approval prompt is reported, never executed); `held` is a needed
  // operation that did not run, as { status, text }.
  const attempt = async (name, cmd, session, exec, held = null) => {
    if (o.verbose && cmd) console.log(`# ${name}: ${cmd}`);
    const sv = (sessionOn || sessionRules) && session.length ? sessionVerdict(o, session) : null;
    if (sv?.kind === "refused") { report(name, "refused", `refused (session): ${sv.text}`); return { ok: false, held: "refused" }; }
    if (held) { report(name, held.status, held.status === "approval" ? `needs approval: ${held.text}` : `refused: ${held.text}`); return { ok: false, held: held.status }; }
    if (sv) { report(name, "approval", `needs approval: ${sv.text}`); return { ok: false, held: "approval" }; }
    const r = await exec();
    report(name, r.ok ? "allowed" : "refused", r.ok ? "allowed" : label(r));
    return r;
  };
  // What a dependent operation says when the operation it needs did not run.
  const needs = (what, r) => r.ok ? null : r.held === "approval" ? { status: "approval", text: `needs ${what}, which needs approval` } : { status: "refused", text: `needs ${what}, which was refused` };
  const repo = resolve(o.repo);
  const scratch = resolve(o.scratch);
  const want = (op) => !o.only || o.only.includes(op) || (op === "worktree" && ["git-status", "git-stage"].some((x) => o.only.includes(x)));
  if (!o.readOnly && !sessionOn) console.log("note: session allowlist not checked (pass the runner's --allowed-tools and --disallowed-tools, or --settings)");

  // <free>, then npx --no-install, in every command this run starts.
  const port = [o.setup, o.server, ...o.checks.map((c) => c.command)].some((c) => c?.includes("<free>")) ? await freePort() : null;
  const fill = (c) => c == null ? c : noInstall(port === null ? c : c.replaceAll("<free>", String(port)));
  o.setup = fill(o.setup); o.server = fill(o.server);
  for (const c of o.checks) c.command = fill(c.command);
  if (port !== null) console.log(`note: <free> is port ${port}`);

  // The command an operation types: judged by the session rules, then run as is in its folder.
  const typed = (name, cmd, cwd, held = null) => attempt(name, cmd, [cmd], () => run(cmd, [], { cwd, shell: true }), held);
  // Reading the candidate through git is all a read-only run does.
  if (want("git-read")) await typed("git-read", `git cat-file -e ${q(`${o.rev}^{commit}`)}`, repo);
  if (want("loopback")) await attempt("loopback", "listen on 127.0.0.1:0", [], () => listen(0));
  const writeOps = [...BASE_OPS.slice(2).filter(want), ...o.also, ...(o.setup ? ["setup"] : []), ...(o.server ? ["server"] : []), ...o.checks.map((c) => c.name)];
  if (o.readOnly) {
    // A read-only run creates nothing: the write operations are reported as not tried.
    for (const name of writeOps) report(name, "refused", label(notTried("read-only run (not tried)")));
    return finish(o, results, sessionOn);
  }
  let box = null;
  if (writeOps.length) {
    try { mkdirSync(scratch, { recursive: true }); box = mkdtempSync(join(scratch, "preflight-")); }
    catch (e) { report("scratch-write", "refused", label(fail(e.message))); }
  }
  // Before the scratch folder exists (or when it was refused), commands name it as <scratch>.
  const dir = box ?? join(scratch, "<scratch>");
  const wt = join(dir, "worktree");
  // The worktree is removed with the command judged with it.
  const wtRemove = `git worktree remove --force ${q(wt)}`;
  const noBox = box ? null : { status: "refused", text: "needs the scratch folder, which was refused" };
  let wtRun = { ok: false, held: "refused" };
  try {
    if (box && want("scratch-write")) {
      await attempt("scratch-write", `write and delete ${box}/probe.txt`, [], () => {
        try { writeFileSync(join(box, "probe.txt"), "probe\n"); rmSync(join(box, "probe.txt")); return { ok: true }; } catch (e) { return fail(e.message); }
      });
    }
    if (want("copy")) {
      const cp = `cp -R ${q(join(dir, "tree"))} ${q(join(dir, "tree-copy"))}`;
      await attempt("copy", cp, [cp], () => {
        try { mkdirSync(join(box, "tree/sub"), { recursive: true }); writeFileSync(join(box, "tree/sub/f.txt"), "f\n"); } catch { /* reported by cp */ }
        return run(cp, [], { cwd: box, shell: true });
      }, noBox);
    }
    if (want("worktree")) {
      const add = `git worktree add --detach ${q(wt)} ${q(o.rev)}`;
      wtRun = await attempt("worktree", add, [add, wtRemove], () => run(add, [], { cwd: repo, shell: true }), noBox);
    }
    const noWt = needs("the throwaway worktree", wtRun);
    if (want("git-status")) await typed("git-status", "git status --porcelain", wt, noWt);
    if (want("git-stage")) {
      await attempt("git-stage", "git add .preflight-probe", ["git add .preflight-probe"], () => {
        try { writeFileSync(join(wt, ".preflight-probe"), "probe\n"); return run("git add .preflight-probe", [], { cwd: wt, shell: true }); } catch (e) { return fail(e.message); }
      }, noWt);
    }
    for (const x of o.also) {
      if (x === "clone") await typed(x, `git clone --no-checkout --shared ${q(repo)} ${q(join(dir, "clone"))}`, box, noBox);
      else if (x === "archive") await typed(x, `git archive -o ${q(join(dir, "candidate.tar"))} ${q(o.rev)}`, repo, noBox);
      else {
        const f = join(dir, "tree/sub/f.txt");
        const sed = `sed -i.bak s/f/g/ ${q(f)}`;
        await attempt(x, sed, [sed], () => {
          try { mkdirSync(join(box, "tree/sub"), { recursive: true }); writeFileSync(f, "f\n"); } catch { /* reported by sed */ }
          return run(sed, [], { cwd: box, shell: true });
        }, noBox);
      }
    }
    // The setup, the server and each check run in the throwaway worktree (else scratch), the setup first.
    const cwd = wtRun.ok ? wt : box;
    const setup = o.setup ? await attempt("setup", o.setup, [o.setup], () => run(o.setup, [], { cwd, shell: true, timeout: 300000 }), noBox) : { ok: true };
    const held = noBox ?? needs("--setup", setup);
    if (o.server) await attempt("server", o.server, [o.server], () => server(o.server, cwd, o.serverWait), held);
    for (const c of o.checks) await attempt(c.name, c.command, [c.command], () => run(c.command, [], { cwd, shell: true }), held);
  } finally {
    if (wtRun.ok) {
      const rm = run(wtRemove, [], { cwd: repo, shell: true });
      if (!rm.ok) report("worktree-remove", "refused", label(rm));
    }
    if (box) {
      try { rmSync(box, { recursive: true, force: true }); } catch { /* named below */ }
      if (existsSync(box)) console.log(`note: could not remove ${box}`);
    }
  }
  return finish(o, results, sessionOn);
}

function finish(o, results, sessionOn) {
  const names = (s) => results.filter((r) => r.status === s).map((r) => r.name);
  const refused = names("refused"), approval = names("approval");
  const allowed = results.length - refused.length - approval.length;
  const mode = (o.readOnly ? " (read-only run: reported, not failed)" : sessionOn ? "" : " (session allowlist not checked)") + (o.only ? ` (only ${o.only.join(", ")})` : "");
  const ask = approval.length ? `, ${approval.length} needs approval (${approval.join(", ")})` : "";
  console.log(`preflight: ${allowed} allowed, ${refused.length} refused${refused.length ? ` (${refused.join(", ")})` : ""}${ask}${mode}. ${refused.length && !o.readOnly ? "FAIL" : "OK"}`);
  return refused.length && !o.readOnly ? 1 : 0;
}

function listen(port) {
  return new Promise((done) => {
    const s = createServer();
    s.once("error", (e) => done(fail(e.code === "EADDRINUSE" ? `port ${port} in use` : e.message)));
    s.listen(port, "127.0.0.1", () => { const p = s.address().port; s.close(() => done({ ok: true, port: p })); });
  });
}

async function freePort() {
  const r = await listen(0);
  if (!r.ok) throw new Error(`no free loopback port for <free>: ${r.text}`);
  return r.port;
}

// A port the server command names, when it is fixed: --port N, --port=N or PORT=N.
const namedPort = (cmd) => { const m = /(?:--port[= ]|\bPORT=)(\d{1,5})\b/.exec(cmd); return m ? Number(m[1]) : null; };

async function portInUse(port) {
  const pid = spawnSync("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"], { encoding: "utf8", timeout: 10000 });
  const pids = pid.status === 0 ? pid.stdout.trim().split(/\s+/).filter(Boolean) : [];
  if (pids.length) return fail(`port ${port} in use (pid ${pids.join(", ")})`, "environment");
  const r = await listen(port);
  return r.ok ? null : r;
}

async function server(command, cwd, wait) {
  const p0 = namedPort(command);
  if (p0 !== null) { const busy = await portInUse(p0); if (busy) return busy; }
  return new Promise((done) => {
    let out = "";
    let settled = false;
    const p = spawn(command, { cwd, shell: true, detached: process.platform !== "win32", stdio: ["ignore", "pipe", "pipe"] });
    const stop = () => { try { process.kill(-p.pid, "SIGTERM"); } catch { try { p.kill("SIGTERM"); } catch { /* gone */ } } };
    p.stdout.on("data", (d) => { out += d; });
    p.stderr.on("data", (d) => { out += d; });
    p.once("error", (e) => { if (!settled) { settled = true; done(fail(e.message)); } });
    p.once("exit", (code, sig) => { if (!settled) { settled = true; done(fail(`exited before ${wait} ms (${code ?? sig}): ${oneLine(out)}`)); } });
    setTimeout(() => { if (!settled) { settled = true; stop(); done({ ok: true }); } }, wait);
  });
}

main().then((code) => { process.exitCode = code; }).catch((e) => {
  if (e instanceof UsageError) console.error(`preflight: ${e.message}\n\n${HELP}`);
  else console.error(`preflight: ${e.message}`);
  process.exitCode = 2;
});
