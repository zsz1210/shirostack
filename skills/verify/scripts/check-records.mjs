#!/usr/bin/env node
// Record check shipped by verify. Checks the task records of one or more specs (break-down's
// <spec-slug>/ folders: index.md, ticket files, verify records, ship notes):
//   C1 every verify record has a `## Spec questions` section (items SQ1, SQ2, ... or "none"),
//      and every item has a row in the index's "Open spec questions" table.
//   C2 every verify record has a `## Stored state:` section; unless it is "none", a row for each
//      required path; a one-way-door ticket that changes stored data is ready for ship only with an
//      `Independent review:` line (a model family other than the implementer's and the verifier's)
//      or an `Independent review waived:` line signed by the user.
//   C6 every ticked Done box has a latest verify record that is ready for ship and no ship note
//      listing an open must-fix, or a `User decision:` line in the ticket file.
// Dependency-free: node:* built-ins only. With --rev it reads files through `git show` and writes nothing.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, posix } from "node:path";

const HELP = `Usage: node check-records.mjs [repo] [--rev <git revision>] [--records <folder>]

repo       project root (default: current directory)
--rev      read every file at this git revision (via git show; nothing is written)
--records  a spec's task-record folder (holds index.md), or the Task records folder
           holding one such folder per spec. Default: the AGENTS.md Task records pointer.

Exit codes: 0 pass, 1 check failed, 2 usage error.`;

const STORED_PATHS = ["prior state survives", "fail then retry", "failed read then write", "second writer"];

function usage(msg) { console.error(`check-records: ${msg}\n\n${HELP}`); process.exit(2); }
function parseArgs(argv) {
  const o = { repo: ".", rev: null, records: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") { console.log(HELP); process.exit(0); }
    else if (a === "--rev" || a === "--records") { const v = argv[++i]; if (!v) usage(`${a} needs a value`); o[a.slice(2)] = v; }
    else if (a.startsWith("-")) usage(`unknown option ${a}`);
    else o.repo = a;
  }
  return o;
}

function makeFs(repo, rev) {
  const git = (args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  if (rev) {
    try { git(["rev-parse", "--verify", `${rev}^{commit}`]); } catch { usage(`revision ${rev} not found in ${repo}`); }
    return {
      read: (p) => { try { return git(["show", `${rev}:${p}`]); } catch { return null; } },
      list: (dir) => {
        let out = "";
        try { out = git(["ls-tree", rev, "--", `${dir.replace(/\/$/, "")}/`]); } catch { return []; }
        return out.split("\n").filter(Boolean).map((l) => {
          const [meta, path] = l.split("\t");
          return { name: posix.basename(path), dir: meta.split(" ")[1] === "tree" };
        });
      },
    };
  }
  return {
    read: (p) => (existsSync(join(repo, p)) && statSync(join(repo, p)).isFile() ? readFileSync(join(repo, p), "utf8") : null),
    list: (dir) => (existsSync(join(repo, dir)) ? readdirSync(join(repo, dir), { withFileTypes: true }).map((d) => ({ name: d.name, dir: d.isDirectory() })) : []),
  };
}

const cells = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const isRow = (l) => /^\s*\|.*\|\s*$/.test(l);
const isSep = (l) => /^\s*\|[\s:|-]+\|\s*$/.test(l);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Lines of the section under `## <name>` (heading may carry a value after a colon), until the next `## `.
function section(text, name) {
  const lines = text.split("\n");
  const re = new RegExp(`^##\\s+${esc(name)}\\b\\s*:?\\s*(.*)$`, "i");
  const i = lines.findIndex((l) => re.test(l.trim()));
  if (i < 0) return null;
  let j = i + 1;
  while (j < lines.length && !/^##\s/.test(lines[j])) j++;
  return { value: lines[i].trim().match(re)[1].trim(), line: i + 1, body: lines.slice(i + 1, j), start: i + 2 };
}
function firstTable(lines, start = 1) {
  for (let i = 0; i + 1 < lines.length; i++) {
    if (isRow(lines[i]) && isSep(lines[i + 1])) {
      const t = { header: cells(lines[i]).map((c) => c.toLowerCase()), rows: [] };
      for (let j = i + 2; j < lines.length && isRow(lines[j]); j++) t.rows.push({ cells: cells(lines[j]), line: start + j });
      return t;
    }
  }
  return null;
}

function parseVerify(name, text) {
  const head = (re) => (text.match(re) || [])[1];
  const axis = (n) => (section(text, `${n} axis`)?.value || "").toLowerCase().split(/\s/)[0] || null;
  return {
    name, text,
    num: name.slice(0, 2),
    mode: head(/^Mode:\s*(verification|self-check)\b/mi) ?? null,
    axes: head(/·\s*Axes:\s*(both|partial)\b/i) ?? null,
    run: head(/·\s*Run:\s*(\d{4}-\d{2}-\d{2} \d{2}:\d{2})/) ?? "",
    spec: axis("Spec"),
    standards: axis("Standards"),
    overall: head(/^Overall:\s*(.+)$/m) ?? null,
  };
}

function checkFolder(fs, folder, agents) {
  const P = [];
  const at = (file, line, msg) => P.push(`${folder}/${file}${line ? `:${line}` : ""}: ${msg}`);
  const index = fs.read(`${folder}/index.md`) ?? "";
  const files = fs.list(folder).filter((e) => !e.dir).map((e) => e.name).sort();

  // Index rows: | # | Ticket | ... | Door | Done |
  const rows = [];
  const lines = index.split("\n");
  for (let i = 0; i + 1 < lines.length; i++) {
    if (!(isRow(lines[i]) && isSep(lines[i + 1]))) continue;
    const h = cells(lines[i]).map((c) => c.toLowerCase());
    if (h[0] !== "#" || !h.includes("done")) continue;
    for (let j = i + 2; j < lines.length && isRow(lines[j]); j++) {
      const c = cells(lines[j]);
      rows.push({
        num: c[0].padStart(2, "0"), line: j + 1,
        file: (c[1].match(/\]\(([^)]+)\)/) || [])[1] ?? null,
        door: h.includes("door") ? c[h.indexOf("door")].toLowerCase() : "",
        done: /\[x\]/i.test(c[h.indexOf("done")] ?? ""),
      });
    }
  }
  const ticketText = (num) => {
    const r = rows.find((x) => x.num === num);
    const f = r?.file ?? files.find((n) => n.startsWith(`${num}-`) && !/-(verify|ship)-/.test(n));
    return f ? fs.read(`${folder}/${f}`) ?? "" : "";
  };
  const oneWay = (num) => {
    const r = rows.find((x) => x.num === num);
    if (r?.door) return r.door.startsWith("one-way");
    return /Door:\s*one-way/i.test(ticketText(num));
  };

  // C1 index table of open spec questions
  const sq = section(index, "Open spec questions");
  const sqTable = sq ? firstTable(sq.body, sq.start) : null;

  const verify = files.filter((n) => /^\d{2}-verify-.*\.md$/.test(n)).map((n) => parseVerify(n, fs.read(`${folder}/${n}`) ?? ""));
  const ready = new Map(); // record name -> null (ready) | reason
  for (const v of verify) {
    // C1
    const s = section(v.text, "Spec questions");
    if (!s) at(v.name, 0, "no `## Spec questions` section; add it with SQ1, SQ2, ... items or \"none\"");
    else {
      const content = s.body.map((l) => l.trim()).filter(Boolean);
      const items = content.filter((l) => /^[-*]\s/.test(l));
      if (!items.length && !/^none\b/i.test(content[0] ?? "")) at(v.name, s.line, "Spec questions has no items; write \"none\" or list items as `- SQ1: <question>`");
      else {
        items.forEach((l, k) => {
          const m = l.match(/^[-*]\s+(SQ\d+):/);
          if (!m) { at(v.name, s.start + s.body.findIndex((b) => b.trim() === l), `Spec questions item "${l.slice(0, 60)}" has no id; write \`- SQ${k + 1}: <question>\``); return; }
          const idRe = new RegExp(`\\b${m[1]}\\b`);
          const row = sqTable?.rows.find((r) => r.cells.join(" ").includes(v.name) && idRe.test(r.cells.join(" ")));
          if (!row) at("index.md", sq?.line ?? 0, `Open spec questions has no row for ${v.name} ${m[1]}; add it with status open`);
          else {
            const si = sqTable.header.indexOf("status");
            const st = si >= 0 ? row.cells[si] : "";
            if (!/^(open|sent to grill|decided)\b/i.test(st)) at("index.md", row.line, `Open spec questions row ${v.name} ${m[1]}: status "${st}" must be open, sent to grill or decided (<where>)`);
          }
        });
      }
    }
    // C2
    const st = section(v.text, "Stored state");
    const stored = !st || !/^none\b/i.test(st.value);
    if (!st) at(v.name, 0, "no `## Stored state:` section; write `## Stored state: none`, or what is stored with a row per required path");
    else if (stored) {
      const t = firstTable(st.body, st.start);
      for (const p of STORED_PATHS) {
        if (!t?.rows.some((r) => r.cells[0].toLowerCase().includes(p))) at(v.name, st.line, `Stored state has no row for required path "${p}"`);
      }
    }
    let reason = null;
    const claims = /^ready for ship\b/i.test(v.overall ?? "");
    if (v.mode !== "verification") reason = `Mode is ${v.mode ?? "missing"}`;
    else if (v.axes !== "both") reason = `Axes is ${v.axes ?? "missing"}`;
    else if (v.spec !== "pass" || v.standards !== "pass") reason = `spec axis ${v.spec ?? "missing"}, standards axis ${v.standards ?? "missing"}`;
    if (!reason && stored && oneWay(v.num)) {
      const rev = v.text.match(/^Independent review: (.+)$/m);
      const waiver = v.text.match(/^Independent review waived: (.+)$/m);
      if (waiver) {
        const w = waiver[1].match(/^(\d{4}-\d{2}-\d{2}) (.+?): (.+)$/);
        if (!w) reason = "the waiver line is not `Independent review waived: <YYYY-MM-DD> <user>: <reason>`";
        else if (/delegat/i.test(w[2])) reason = "only the user may waive the independent review; a delegate cannot";
      } else if (rev) {
        const f = Object.fromEntries(rev[1].split(" · ").slice(1).map((x) => x.split(/:\s*/)).map(([k, ...r]) => [k.toLowerCase(), r.join(": ").trim()]));
        const fam = (f.reviewer?.match(/\(([^)]+)\)/) || [])[1]?.toLowerCase();
        if (!/^\d{4}-\d{2}-\d{2}/.test(rev[1]) || !fam || !f.implementer || !f.verifier || !f["must-fix"]) reason = "the review line is not `Independent review: <YYYY-MM-DD> · Reviewer: <model> (<family>) · Implementer: <family> · Verifier: <family> · Must-fix: <none | list> · Report: <path>`";
        else if (fam === f.implementer.toLowerCase() || fam === f.verifier.toLowerCase()) reason = `the independent reviewer's family (${fam}) is the implementer's or the verifier's`;
        else if (!/^none\b/i.test(f["must-fix"])) reason = `the independent review lists must-fix: ${f["must-fix"]}`;
      } else reason = "one-way door that changes stored data, with no `Independent review:` or `Independent review waived:` line";
    }
    if (!v.overall) at(v.name, 0, "no `Overall:` line; end the record with `Overall: <ready for ship | back to the executor | ...>`");
    if (reason && claims) at(v.name, 0, `Overall says ready for ship, but ${reason}`);
    ready.set(v.name, reason);
  }

  // C6 ticked rows
  const ships = files.filter((n) => /^\d{2}-ship-.*\.md$/.test(n));
  for (const r of rows.filter((x) => x.done)) {
    const where = (msg) => at("index.md", r.line, `row ${r.num} is ticked, but ${msg}`);
    const text = ticketText(r.num);
    const dl = text.split("\n").find((l) => /^\s*(?:[-*]\s+)?User decision:/.test(l));
    if (dl) {
      const m = dl.replace(/^\s*(?:[-*]\s+)?User decision:\s*/, "").match(/^(\d{4}-\d{2}-\d{2}) (.+?): (.+)$/);
      if (!m) { where(`its User decision line is not \`User decision: <YYYY-MM-DD> <who>: <what>\``); continue; }
      const who = m[2];
      if (/delegat/i.test(who)) {
        const d = who.match(/^(.+?)\s*\(delegated by ([^,)]+),\s*AGENTS\.md\)$/);
        if (!d) where(`the delegated User decision must name it as \`<who> (delegated by <user>, AGENTS.md)\``);
        else if (!new RegExp(`^\\s*(?:[-*]\\s+)?Decision delegate:\\s*${esc(d[1])}\\b`, "mi").test(agents ?? "")) where(`AGENTS.md has no \`Decision delegate: ${d[1]}\` line authorizing the delegate`);
      }
      continue;
    }
    const recs = verify.filter((v) => v.num === r.num).sort((a, b) => (a.run === b.run ? a.name.localeCompare(b.name) : a.run.localeCompare(b.run)));
    const latest = recs.at(-1);
    if (!latest) { where("it has no verify record and the ticket has no `User decision:` line"); continue; }
    const why = ready.get(latest.name);
    if (why) where(`its latest verify record ${latest.name} is not ready for ship (${why}) and the ticket has no \`User decision:\` line`);
    for (const sn of ships.filter((n) => n.startsWith(`${r.num}-`))) {
      const m = (fs.read(`${folder}/${sn}`) ?? "").match(/^\s*-\s*open must-fix:\s*(.*)$/mi);
      if (m && !/^none\b/i.test(m[1].trim())) where(`ship note ${sn} lists an open must-fix and the ticket has no \`User decision:\` line`);
    }
  }
  return P;
}

function taskRecordsPointer(agents) {
  const lines = (agents ?? "").split("\n");
  const i = lines.findIndex((l) => /^###\s+Task records\s*$/i.test(l.trim()));
  if (i < 0) return null;
  for (let j = i + 1; j < lines.length && !lines[j].startsWith("#"); j++) {
    const m = lines[j].match(/`([^`]+)`/) || lines[j].match(/^\s*([^\s,]+)/);
    if (!m) continue;
    // Keep the leading folder part of a pattern such as docs/tasks/YYYY-MM-DD-slug.md
    const parts = m[1].replace(/[:;,.]+$/, "").split("/");
    const keep = [];
    for (const p of parts) { if (/[<>]|YYYY|slug|NN|\.md$/.test(p)) break; keep.push(p); }
    return keep.length ? keep.join("/") : null;
  }
  return null;
}

const o = parseArgs(process.argv.slice(2));
const fs = makeFs(o.repo, o.rev);
const agents = fs.read("AGENTS.md");
const root = (o.records ?? taskRecordsPointer(agents) ?? "").replace(/\/$/, "");
if (!root || /^none$/i.test(root)) usage("no task-record folder: pass --records, or set the AGENTS.md Task records pointer");
const folders = fs.read(`${root}/index.md`) !== null ? [root]
  : fs.list(root).filter((e) => e.dir && fs.read(`${root}/${e.name}/index.md`) !== null).map((e) => `${root}/${e.name}`);
if (!folders.length) usage(`no index.md in ${root} or its subfolders`);
const problems = folders.flatMap((f) => checkFolder(fs, f, agents));
const where = `${folders.length} spec folder(s) under ${root}${o.rev ? ` at ${o.rev}` : ""}`;
if (problems.length) {
  for (const p of problems) console.log(`error: ${p}`);
  console.log(`\ncheck-records: ${problems.length} problem(s) in ${where}. FAIL`);
  process.exit(1);
}
console.log(`check-records: ${where}: records complete, every ticked row has a verdict or a user decision. OK`);
