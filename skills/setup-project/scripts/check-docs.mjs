#!/usr/bin/env node
// Day-one docs check shipped by setup-project. A project copies this file and adds it to its gate.
// It checks that the docs describing the gate match the gate:
//   1. The AGENTS.md Commands "gate" row names every gate step (package.json script names).
//   2. The quality baseline has a row whose Command runs each gate step.
//   3. The quality baseline header is `Date: <YYYY-MM-DD> · Commit: <sha> · Working tree: <clean | dirty: what>`.
//   4. No baseline Status cell stores a test count.
// Dependency-free: node:* built-ins only. With --rev it reads files through `git show <rev>:<path>` and writes nothing.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const HELP = `Usage: node check-docs.mjs [repo] [--rev <git revision>]

repo   project root (default: current directory)
--rev  read AGENTS.md, package.json and the quality baseline at this git revision
       (via git show; nothing is written)

Reads the gate command from the AGENTS.md Commands row whose Purpose is "gate",
resolves it to a package.json script, and splits that script on && || ; into steps.
Exit codes: 0 pass, 1 check failed, 2 usage error.`;

function parseArgs(argv) {
  const opts = { repo: ".", rev: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") { console.log(HELP); process.exit(0); }
    else if (a === "--rev") { opts.rev = argv[++i]; if (!opts.rev) usage("--rev needs a value"); }
    else if (a.startsWith("-")) usage(`unknown option ${a}`);
    else opts.repo = a;
  }
  return opts;
}
function usage(msg) { console.error(`check-docs: ${msg}\n\n${HELP}`); process.exit(2); }

function makeReader(repo, rev) {
  if (rev) {
    try { execFileSync("git", ["-C", repo, "rev-parse", "--verify", `${rev}^{commit}`], { stdio: "pipe" }); }
    catch { usage(`revision ${rev} not found in ${repo}`); }
    return (path) => {
      try { return execFileSync("git", ["-C", repo, "show", `${rev}:${path}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); }
      catch { return null; }
    };
  }
  return (path) => (existsSync(join(repo, path)) ? readFileSync(join(repo, path), "utf8") : null);
}

const cells = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const isRow = (line) => /^\s*\|.*\|\s*$/.test(line);
const isSeparator = (line) => /^\s*\|[\s:|-]+\|\s*$/.test(line);
const unquote = (s) => s.replace(/`/g, "").trim();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const names = (text, name) => new RegExp(`(?<![\\w:/-])${esc(name)}(?![\\w:-])`).test(text);

// Tables: list of { header: [..], rows: [{ cells, line }] }
function tables(text) {
  const lines = text.split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (isRow(lines[i]) && i + 1 < lines.length && isSeparator(lines[i + 1])) {
      const t = { header: cells(lines[i]).map((c) => c.toLowerCase()), rows: [] };
      let j = i + 2;
      for (; j < lines.length && isRow(lines[j]); j++) t.rows.push({ cells: cells(lines[j]), line: j + 1 });
      out.push(t);
      i = j - 1;
    }
  }
  return out;
}

// "npm run check" -> "check"; "npm test" -> "test"; "pnpm lint" -> "lint"; else null.
function scriptName(cmd) {
  const m = unquote(cmd).match(/^(?:npm|pnpm|yarn|bun)\s+(?:run(?:-script)?\s+)?([^\s]+)/);
  if (!m) return null;
  return m[1];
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

function checkDocs(read) {
  const problems = [];
  const agents = read("AGENTS.md");
  if (agents === null) return ["AGENTS.md: file not found; the gate row lives in its Commands table"];
  const pkgText = read("package.json");
  let scripts = {};
  try { scripts = JSON.parse(pkgText ?? "{}").scripts ?? {}; }
  catch { problems.push("package.json: not valid JSON"); }

  // 1. Gate row in AGENTS.md
  let gateRow = null;
  for (const t of tables(agents)) {
    if (t.header[0] !== "purpose") continue;
    const r = t.rows.find((row) => row.cells[0].toLowerCase() === "gate");
    if (r) { gateRow = r; break; }
  }
  if (!gateRow) return [...problems, "AGENTS.md: Commands table has no row whose Purpose is \"gate\"; add one naming the gate command and every step it runs"];
  const gateName = scriptName(gateRow.cells[1] ?? "");
  const gateScript = gateName ? scripts[gateName] : undefined;
  if (!gateScript) {
    return [...problems, `AGENTS.md:${gateRow.line}: Commands row "gate": command ${gateRow.cells[1]} is not a package.json script; this check reads the gate steps from package.json scripts`];
  }
  const steps = gateScript.split(/&&|\|\||;/).map((s) => s.trim()).filter(Boolean).map((s) => scriptName(s) ?? s);
  const rowText = gateRow.cells.slice(1).join(" | ");
  for (const step of steps) {
    if (!names(rowText, step)) {
      problems.push(`AGENTS.md:${gateRow.line}: Commands row "gate" does not name gate step \`${step}\` (package.json scripts.${gateName}); name every step by its script name`);
    }
  }

  // 2-4. Quality baseline
  const basePath = pointer(agents, "Quality baseline") ?? "docs/quality-baseline.md";
  const base = read(basePath);
  if (base === null) return [...problems, `${basePath}: file not found (AGENTS.md Quality baseline pointer)`];
  const lines = base.split("\n");
  const h = lines.findIndex((l) => /^Date:/.test(l.trim()));
  const headerRe = /^Date: \d{4}-\d{2}-\d{2} · Commit: [0-9a-f]{7,40} · Working tree: (clean|dirty: [^·]+?)( · .+)?$/;
  if (h < 0) {
    problems.push(`${basePath}: header line missing; write \`Date: <YYYY-MM-DD> · Commit: <sha> · Working tree: <clean | dirty: what>\` under the title`);
  } else if (!headerRe.test(lines[h].trim())) {
    problems.push(`${basePath}:${h + 1}: header is "${lines[h].trim().slice(0, 100)}"; write \`Date: <YYYY-MM-DD> · Commit: <sha> · Working tree: <clean | dirty: what>\` (for uncommitted changes: the base sha and \`Working tree: dirty: <what>\`)`);
  }
  const table = tables(base).find((t) => t.header.includes("command") && t.header.includes("status"));
  if (!table) return [...problems, `${basePath}: no checks table with Command and Status columns`];
  const ci = table.header.indexOf("command");
  const si = table.header.indexOf("status");
  for (const step of steps) {
    if (!table.rows.some((r) => names(r.cells[ci] ?? "", step))) {
      problems.push(`${basePath}: no row whose Command runs gate step \`${step}\`; add a row for it`);
    }
  }
  const countRe = /\b\d+\s+(tests?|specs?|cases?|files?|suites?|assertions?)\b/i;
  for (const r of table.rows) {
    const status = r.cells[si] ?? "";
    if (countRe.test(status)) {
      problems.push(`${basePath}:${r.line}: row "${r.cells[0]}": Status "${status}" stores a test count; write only the status word (counts drift with every change and belong in verify records)`);
    }
  }
  return problems;
}

const opts = parseArgs(process.argv.slice(2));
const problems = checkDocs(makeReader(opts.repo, opts.rev));
const where = opts.rev ? `${opts.repo} at ${opts.rev}` : opts.repo;
if (problems.length) {
  for (const p of problems) console.log(`error: ${p}`);
  console.log(`\ncheck-docs: ${problems.length} problem(s) in ${where}. FAIL`);
  process.exit(1);
}
console.log(`check-docs: gate row, baseline rows and header match the gate in ${where}. OK`);
