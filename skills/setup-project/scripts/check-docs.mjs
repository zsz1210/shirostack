#!/usr/bin/env node
// Day-one docs check shipped by setup-project. A project copies this file and adds it to its gate.
// It checks that the docs describing the gate match the gate:
//   1. The AGENTS.md Commands "gate" row names every gate step by its exact script name.
//   2. The quality baseline has a row whose Command runs each gate step (exact script name).
//   3. The baseline header is `Date: <YYYY-MM-DD> · Commit: <sha> · Working tree: <clean | dirty: what>`.
//   4. Every baseline Status follows the status grammar and stores no test count.
// Supported invocations ([flags] = --silent, -s, --if-present only): npm run [flags] <script> [args], npm test, pnpm|yarn [run] [flags] <script>,
// bun run <script>. Gate steps are joined with && or newlines; anything else is reported as unsupported.
// Fenced code blocks in AGENTS.md and the baseline are ignored.
// Dependency-free: node:* built-ins only. With --rev it reads one commit through git and writes nothing.
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const HELP = `Usage: node check-docs.mjs [repo] [--rev <git revision>]

repo   project root (default: current directory)
--rev  read AGENTS.md, package.json and the quality baseline at this git revision
       (resolved once to a commit; nothing is written)

Reads the gate command from the AGENTS.md Commands row whose Purpose is "gate",
resolves it to a package.json script, and splits that script on && (or newlines) into steps.
Supported: npm run [flags] <script>, npm test, pnpm|yarn [run] [flags] <script>, bun run <script>,
where [flags] is only --silent, -s or --if-present; any other flag before the script is unsupported.
Exit codes: 0 pass, 1 check failed, 2 usage or read error.`;

class UsageError extends Error {}
function parseArgs(argv) {
  const opts = { repo: ".", rev: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") { console.log(HELP); process.exit(0); }
    else if (a === "--rev") { opts.rev = argv[++i]; if (!opts.rev) throw new UsageError("--rev needs a value"); }
    else if (a.startsWith("-")) throw new UsageError(`unknown option ${a}`);
    else opts.repo = a;
  }
  return opts;
}

// read(path) -> text, or null when the file does not exist; other errors throw.
function makeReader(repo, rev) {
  if (rev) {
    const git = (args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26 });
    let sha;
    try { sha = git(["rev-parse", "--verify", "--quiet", `${rev}^{commit}`]).trim(); } catch { throw new UsageError(`revision ${rev} not found in ${repo}`); }
    const read = (path) => {
      const e = git(["ls-tree", "-z", sha, "--", path]).split("\0").filter(Boolean).find((l) => l.split("\t")[1] === path);
      if (!e || e.split(" ")[1] !== "blob") return null;
      return git(["show", `${sha}:${path}`]).replace(/\r\n?/g, "\n");
    };
    read.label = `${rev} (${sha.slice(0, 12)})`;
    return read;
  }
  const read = (path) => {
    try { if (!statSync(join(repo, path)).isFile()) return null; }
    catch (e) { if (e.code === "ENOENT" || e.code === "ENOTDIR") return null; throw e; }
    return readFileSync(join(repo, path), "utf8").replace(/\r\n?/g, "\n");
  };
  read.label = repo;
  return read;
}

// Blank every line inside a fenced code block, keeping line numbers, so examples never count as tables or rows.
function unfence(text) {
  let fence = null;
  return text.split("\n").map((l) => {
    const m = l.match(/^\s*(`{3,}|~{3,})/);
    if (fence) { if (m && m[1][0] === fence[0] && m[1].length >= fence.length) fence = null; return ""; }
    if (m) { fence = m[1]; return ""; }
    return l;
  }).join("\n");
}

const cells = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
// A table row is any non-blank line with a pipe; leading and trailing pipes are optional (GFM).
const isRow = (line) => line.trim() !== "" && line.includes("|");
const isSeparator = (line) => /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(line);
const codeOrText = (cell) => ((cell.match(/`([^`]+)`/) || [])[1] ?? cell).trim();

function tables(text) {
  const lines = text.split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (isRow(lines[i]) && lines[i].trim().startsWith("|") && i + 1 < lines.length && isSeparator(lines[i + 1])) {
      const t = { header: cells(lines[i]).map((c) => c.toLowerCase()), line: i + 1, rows: [] };
      let j = i + 2;
      for (; j < lines.length && isRow(lines[j]); j++) t.rows.push({ cells: cells(lines[j]), line: j + 1 });
      out.push(t);
      i = j - 1;
    }
  }
  return out;
}

// Flags allowed before the script name: known flags that take no value. Any other flag is unsupported,
// because its arity decides which token is the script (`npm run --tag test build` runs build).
const NO_VALUE_FLAGS = new Set(["--silent", "-s", "--if-present"]);
const BUILTINS = {
  pnpm: new Set(["install", "i", "add", "remove", "exec", "dlx", "update", "up", "link", "publish", "create"]),
  yarn: new Set(["install", "add", "remove", "exec", "dlx", "up", "upgrade", "link", "publish", "create", "workspace", "workspaces"]),
};
// One package-manager invocation -> { script } or { error }.
function parseInvocation(raw) {
  const cmd = raw.trim();
  if (!cmd) return { error: "is empty" };
  if (/[|;&<>$`'"(){}\\]/.test(cmd)) return { error: "uses shell syntax (pipes, ;, ||, quotes, redirects or substitution)" };
  const t = cmd.split(/\s+/);
  const pm = t[0];
  if (!["npm", "pnpm", "yarn", "bun"].includes(pm)) return { error: "is not an npm, pnpm, yarn or bun script invocation" };
  let i = 1;
  const flags = () => {
    for (; i < t.length && t[i].startsWith("-") && t[i] !== "--"; i++) if (!NO_VALUE_FLAGS.has(t[i])) return `uses the flag ${t[i]} before the script name; only --silent, -s and --if-present are supported there`;
    return null;
  };
  let e = flags();
  if (e) return { error: e };
  const sub = t[i];
  if (!sub) return { error: "names no script" };
  let script = null;
  if (pm === "npm" && ["test", "t", "tst", "start"].includes(sub)) script = sub === "start" ? "start" : "test";
  else if (pm === "npm") {
    if (sub !== "run" && sub !== "run-script") return { error: `runs \`npm ${sub}\`, not a script` };
    i++;
  } else if (pm === "bun") {
    if (sub !== "run") return { error: "is not `bun run <script>`" };
    i++;
  } else if (sub === "run" || sub === "run-script") i++;
  else if (BUILTINS[pm].has(sub)) return { error: `runs the built-in \`${pm} ${sub}\`, not a script` };
  if (!script) {
    e = flags();
    if (e) return { error: e };
    if (!t[i] || t[i] === "--") return { error: "names no script" };
    script = t[i];
  }
  // After the script (also after `npm test`), a flag is read by the package manager (`npm test --help` prints usage); only args after `--` are safe.
  for (let j = i + 1; j < t.length && t[j] !== "--"; j++) {
    if (t[j].startsWith("-")) return { error: `uses the flag ${t[j]} after the script name; pass script arguments after \`--\`` };
  }
  return { script };
}

function pointer(agents, heading) {
  const lines = agents.split("\n");
  const i = lines.findIndex((l) => l.trim().toLowerCase() === `### ${heading}`.toLowerCase());
  if (i < 0) return null;
  for (let j = i + 1; j < lines.length && !lines[j].startsWith("#"); j++) {
    const m = lines[j].match(/`([^`]+)`/) || lines[j].match(/^\s*([^\s,]+)/);
    if (m && m[1]) return m[1];
  }
  return null;
}

const STATUS = /^(pass|fail|skip|not run|missing|planned)(?:\s+\((.+)\)|:\s+(\S.*))?$/;
// A count: N/M, a number next to a count word in either order ("162 tests", "Tests run: 162", "Failures: 0"),
// or a note that is only a number ("pass (162)"). Dates and exit codes are removed first; they are not counts.
const COUNT_WORDS = "tests?|specs?|cases?|files?|suites?|assertions?|passed|failed|passing|failing|skipped|pending|todo|checks?|failures?|errors?";
const COUNT = new RegExp(`\\d+\\s*\\/\\s*\\d+|\\b\\d+\\s+(?:${COUNT_WORDS})\\b|\\b(?:${COUNT_WORDS})(?:\\s+(?:run|ran|total|executed))?\\s*[:=]?\\s*\\d+`, "i");
const ONLY_NUMBER = /^\w+(?: \w+)?(?:\s*\(\s*\d+\s*\)|:\s*\d+)$/;
const hasCount = (status) => {
  const s = status.replace(/\b\d{4}[-/]\d{1,2}[-/]\d{1,2}\b/g, "").replace(/\bexit(?:\s+(?:code|status))?\s*[:=]?\s*\d+/gi, "");
  return COUNT.test(s) || ONLY_NUMBER.test(status);
};

function checkDocs(read) {
  const problems = [];
  const agentsRaw = read("AGENTS.md");
  const agents = agentsRaw === null ? null : unfence(agentsRaw);
  if (agents === null) return ["AGENTS.md: file not found; the gate row lives in its Commands table"];
  const pkgText = read("package.json");
  if (pkgText === null) return ["package.json: file not found; this check reads the gate steps from its scripts"];
  let scripts;
  try { scripts = JSON.parse(pkgText).scripts ?? {}; } catch { return ["package.json: not valid JSON"]; }

  // 1. Gate row in AGENTS.md
  let gateRow = null;
  for (const t of tables(agents)) {
    if (t.header[0] !== "purpose") continue;
    const r = t.rows.find((row) => row.cells[0].toLowerCase() === "gate");
    if (r) { gateRow = r; break; }
  }
  if (!gateRow) return ["AGENTS.md: Commands table has no row whose Purpose is \"gate\"; add one naming the gate command and every step it runs"];
  if (gateRow.cells.length < 3) return [`AGENTS.md:${gateRow.line}: Commands row "gate" needs Purpose | Command | What it proves`];
  const gate = parseInvocation(codeOrText(gateRow.cells[1]));
  if (gate.error) return [`AGENTS.md:${gateRow.line}: Commands row "gate": command \`${codeOrText(gateRow.cells[1])}\` ${gate.error}; unsupported, so the gate steps cannot be read`];
  const gateScript = scripts[gate.script];
  if (typeof gateScript !== "string") {
    return [`AGENTS.md:${gateRow.line}: Commands row "gate": package.json scripts.${gate.script} is ${gateScript === undefined ? "missing" : `a ${typeof gateScript}, not a string`}`];
  }
  const steps = [];
  for (const part of gateScript.split(/&&|\r?\n/).map((s) => s.trim()).filter(Boolean)) {
    const p = parseInvocation(part);
    if (p.error) problems.push(`package.json: scripts.${gate.script} step \`${part.slice(0, 60)}\` ${p.error}; unsupported: make it a script and call it with \`npm run <script>\``);
    else steps.push(p.script);
  }
  const rowTokens = new Set(gateRow.cells.slice(1).join(" ").split(/[\s,;`|()、，；。]+/).map((x) => x.replace(/\.+$/, "")).filter(Boolean));
  for (const step of steps) {
    if (!rowTokens.has(step)) problems.push(`AGENTS.md:${gateRow.line}: Commands row "gate" does not name gate step \`${step}\` (package.json scripts.${gate.script}); name every step by its exact script name`);
  }

  // 2-4. Quality baseline
  const basePath = pointer(agents, "Quality baseline") ?? "docs/quality-baseline.md";
  const baseRaw = read(basePath);
  const base = baseRaw === null ? null : unfence(baseRaw);
  if (base === null) return [...problems, `${basePath}: file not found (AGENTS.md Quality baseline pointer)`];
  const lines = base.split("\n");
  const h = lines.findIndex((l) => /^Date:/.test(l.trim()));
  const headerRe = /^Date: \d{4}-\d{2}-\d{2} · Commit: [0-9a-f]{7,40} · Working tree: (clean|dirty: [^·\s][^·]*?)( · .+)?$/;
  if (h < 0) problems.push(`${basePath}: header line missing; write \`Date: <YYYY-MM-DD> · Commit: <sha> · Working tree: <clean | dirty: what>\` under the title`);
  else if (!headerRe.test(lines[h].trim())) problems.push(`${basePath}:${h + 1}: header is "${lines[h].trim().slice(0, 100)}"; write \`Date: <YYYY-MM-DD> · Commit: <sha> · Working tree: <clean | dirty: what>\` (for uncommitted changes: the base sha and \`Working tree: dirty: <what>\`)`);
  const table = tables(base).find((t) => t.header.includes("command") && t.header.includes("status"));
  if (!table) return [...problems, `${basePath}: no checks table with Command and Status columns`];
  const ci = table.header.indexOf("command");
  const si = table.header.indexOf("status");
  const runs = new Set();
  for (const r of table.rows) {
    if (r.cells.length !== table.header.length) { problems.push(`${basePath}:${r.line}: row has ${r.cells.length} cells, the table header has ${table.header.length}`); continue; }
    const p = parseInvocation(codeOrText(r.cells[ci]));
    if (p.script) runs.add(p.script);
    const status = r.cells[si];
    const m = status.match(STATUS);
    if (!m) problems.push(`${basePath}:${r.line}: row "${r.cells[0]}": Status "${status}" must be pass, fail, skip, not run, missing or planned, optionally followed by " (<note>)" or ": <reason>"`);
    else if ((m[1] === "skip" || m[1] === "not run") && !(m[2] || m[3])) problems.push(`${basePath}:${r.line}: row "${r.cells[0]}": Status "${status}" needs its reason, as "${m[1]}: <reason>"`);
    if (hasCount(status)) problems.push(`${basePath}:${r.line}: row "${r.cells[0]}": Status "${status}" stores a test count; write only the status word (counts drift with every change and belong in verify records)`);
  }
  for (const step of steps) {
    if (!runs.has(step)) problems.push(`${basePath}: no row whose Command runs gate step \`${step}\` (exact script name); add a row for it`);
  }
  return problems;
}

try {
  const opts = parseArgs(process.argv.slice(2));
  const read = makeReader(opts.repo, opts.rev);
  const problems = checkDocs(read);
  if (problems.length) {
    for (const p of problems) console.log(`error: ${p}`);
    console.log(`\ncheck-docs: ${problems.length} problem(s) in ${read.label}. FAIL`);
    process.exitCode = 1;
  } else console.log(`check-docs: gate row, baseline rows and header match the gate in ${read.label}. OK`);
} catch (e) {
  if (e instanceof UsageError) console.error(`check-docs: ${e.message}\n\n${HELP}`);
  else console.error(`check-docs: read error: ${e.message}`);
  process.exitCode = 2;
}
