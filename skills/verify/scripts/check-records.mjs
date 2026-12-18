#!/usr/bin/env node
// Record check shipped by verify. Checks the task records of one or more specs (break-down's
// <spec-slug>/ folders: index.md, ticket files, verify records, ship notes):
//   C1 every verify record has a `## Spec questions` section (unique SQ1, SQ2, ... or "none"),
//      and every item has exactly one row in the index's "Open spec questions" table.
//   C2 every verify record has a `## Stored state:` section; unless it is "none", one row per
//      required path with a check and a result. A one-way-door ticket that changes stored data is
//      ready for ship only with a complete `Independent review:` line (another model family, the
//      record's own candidate, no must-fix) or an `Independent review waived:` line signed by the
//      Decision owner, never both.
//   C2m a named manual check is its own review row (NNR): no other ticket's acceptance names a
//      `Manual check:` line; every `Manual check:` line in a ticked review row's `## Record` is the Decision
//      owner's; a ticked two-way review row with none needs a delegate's `Manual check (advisory): <date> <who>:
//      <notes>` (advisory: the owner has not confirmed it), a one-way one the owner's line. An unticked review
//      row never fails; Frontier "none" while any row is unticked is an error.
//   C3 a ship note never calls a spec question missing from the index when index.md lists it; with
//      --head, the commits after each newest verified candidate change only files in the spec folder
//      (or a `<YYYYMMDD>-feedback[-N].md` record beside it).
//   O5 a status word a ship note's `open spec questions` line gives a listed row equals the row's status in
//      the index at the note's own commit; an item with no status word is not checked.
//   A1 with every implementing (non-review) row ticked, no Open spec questions row is still open, and a
//      `spec OQn` answered in a ticket Record has a row citing that ticket.
//   C4 spec close-out: (b) a row the spec's amendment answers (`answers: <record> SQn`, or an `Amendment
//      <date>` note citing the record and SQn) is not still sent to grill; (c) a .md path in decided (<where>)
//      exists; (a) with every implementing row ticked, sent to grill rows left are reported as advisory.
// Three levels: a hard block or a contradiction is an error (exit 1); an advisory line (`advisory:`) reports
// unfinished, reversible work and never changes the exit code.
//   Spec folders whose index.md has no `Record format: 3` line are legacy, and folders with a `Frozen:` line
//   are closed: both are reported, not checked.
//   C6 Done (references/record-rules.md, Decisions): a ticked implementing row needs its applicable verify record (the
//      newest candidate, with --head the newest in head's history; then that candidate's latest record)
//      ready for ship, or `User decision:` lines in its ticket's `## Record` whose kind covers what the record
//      lacks for that same candidate: accept-candidate <sha> (inconclusive), accept-limitation <sha> (a fail
//      or must-fix; owner only), waive-review <sha> (no independent review; owner only). answer-sq answers a
//      spec question and covers nothing. A ship note about the candidate with an open must-fix needs
//      accept-limitation. A delegate signs only kinds its AGENTS.md line grants, until its date.
// Lines inside code fences never count; CRLF reads as LF; each documented section appears once.
// Dependency-free: node:* built-ins only. With --rev it reads one commit through git and writes nothing.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, posix } from "node:path";

const RECORD_FORMAT = "3";
const HELP = `Usage: node check-records.mjs [repo] [--rev <git revision>] [--records <folder>] [--head <git revision>]

repo       project root (default: current directory)
--rev      read every file at this git revision (resolved once to a commit; nothing is written)
--records  a spec's task-record folder (holds index.md), or the Task records folder
           holding one such folder per spec. Default: the AGENTS.md Task records pointer.
--head     the commit about to be shipped or ticked: each ticket's newest verified candidate in its
           history is the one the Done rule reads, and every commit after it must change only files
           in the spec folder, or a feedback record beside it (needs git)

A spec folder is checked only when its index.md has the line \`Record format: ${RECORD_FORMAT}\`; a folder
without it is reported as "legacy, not checked", and one with \`Frozen: <YYYY-MM-DD>\` as "frozen, not checked".

AGENTS.md names the user with \`Decision owner: <name>\` and each delegate with
\`Decision delegate: <name>: <kinds> until <YYYY-MM-DD>\` (kinds: answer-sq, accept-candidate); names
are matched exactly. A ticket's \`User decision: <YYYY-MM-DD> <who>: <kind>[ <candidate sha>]: <what>\`
lines have one kind each: answer-sq, accept-candidate <sha>, accept-limitation <sha>, waive-review <sha>.
Lines starting \`advisory:\` report unfinished but reversible work (spec close-out due, a review row
the Decision owner has not confirmed, pending Owner review items); they never change the exit code.
Exit codes: 0 pass, 1 check failed, 2 usage or read error.`;

const PATHS = ["prior state survives", "fail then retry", "failed read then write", "second writer"];
const OVERALL = ["ready for ship", "back to the executor", "the user decides", "partial", "self-check passed", "independent review outstanding"];
const RESULT = /^(pass|fail|inconclusive|not run)\b/;
// Decision kinds, and the kind that covers each Overall a record can end with (null: only a new verify run).
const KINDS = ["answer-sq", "accept-candidate", "accept-limitation", "waive-review"];
const OWNER_ONLY = new Set(["accept-limitation", "waive-review"]);
const OVERALL_COVER = { "the user decides": "accept-candidate", "back to the executor": "accept-limitation", "independent review outstanding": "waive-review" };
const DECISION = /^\s*(?:[-*]\s+)?User decision:/;
const short = (sha) => (sha ?? "").slice(0, 7);

class UsageError extends Error {}
function parseArgs(argv) {
  const o = { repo: ".", rev: null, records: null, head: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") { console.log(HELP); process.exit(0); }
    else if (a === "--rev" || a === "--records" || a === "--head") { const v = argv[++i]; if (!v) throw new UsageError(`${a} needs a value`); o[a.slice(2)] = v; }
    else if (a.startsWith("-")) throw new UsageError(`unknown option ${a}`);
    else o.repo = a;
  }
  return o;
}

// File access at one snapshot: the working tree, or one commit resolved once to its sha.
// type(p) -> "file" | "dir" | null (missing). Other read errors throw.
function makeFs(repo, rev) {
  if (rev) {
    const git = (args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26 });
    let sha;
    try { sha = git(["rev-parse", "--verify", "--quiet", `${rev}^{commit}`]).trim(); } catch { throw new UsageError(`revision ${rev} not found in ${repo}`); }
    const entries = (p) => git(["ls-tree", "-z", sha, "--", p]).split("\0").filter(Boolean).map((l) => {
      const [meta, path] = l.split("\t");
      return { type: meta.split(" ")[1], path };
    });
    const type = (p) => {
      const clean = p.replace(/\/+$/, "");
      if (clean === "" || clean === ".") return "dir";
      const e = entries(clean).find((x) => x.path === clean);
      return !e ? null : e.type === "tree" ? "dir" : "file";
    };
    return {
      label: `${rev} (${sha.slice(0, 12)})`,
      type,
      read: (p) => (type(p) === "file" ? prep(git(["show", `${sha}:${p}`])) : null),
      list: (dir) => entries(`${dir.replace(/\/+$/, "")}/`).map((e) => ({ name: posix.basename(e.path), dir: e.type === "tree" })),
      // The last commit at or before this revision that changed p; null when there is none.
      lastCommit: (p) => { try { return git(["log", "-1", "--format=%H", sha, "--", p]).trim() || null; } catch { return null; } },
      readAt: (commit, p) => { try { return prep(git(["show", `${commit}:./${p}`])); } catch { return null; } },
    };
  }
  const type = (p) => {
    try { const s = statSync(join(repo, p)); return s.isDirectory() ? "dir" : s.isFile() ? "file" : null; }
    catch (e) { if (e.code === "ENOENT" || e.code === "ENOTDIR") return null; throw e; }
  };
  const git = (args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26 });
  return {
    label: null,
    type,
    read: (p) => (type(p) === "file" ? prep(readFileSync(join(repo, p), "utf8")) : null),
    list: (dir) => readdirSync(join(repo, dir), { withFileTypes: true }).map((d) => ({ name: d.name, dir: d.isDirectory() })),
    // The last commit that changed p, when p is committed and unchanged in the working tree; else null
    // (not in git, untracked or modified: the working tree is its revision).
    lastCommit: (p) => {
      try { return git(["status", "--porcelain", "--", p]).trim() ? null : git(["log", "-1", "--format=%H", "HEAD", "--", p]).trim() || null; }
      catch { return null; }
    },
    readAt: (commit, p) => { try { return prep(git(["show", `${commit}:./${p}`])); } catch { return null; } },
  };
}

// Normalize line endings, and blank every line inside a fenced code block (keeping line numbers),
// so examples in fences never count as fields, sections or table rows.
function prep(text) {
  let fence = null;
  return text.replace(/\r\n?/g, "\n").split("\n").map((l) => {
    const m = l.match(/^\s*(`{3,}|~{3,})/);
    if (fence) { if (m && m[1][0] === fence[0] && m[1].length >= fence.length) fence = null; return ""; }
    if (m) { fence = m[1]; return ""; }
    return l;
  }).join("\n");
}

const cells = (line) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
// A table row is any non-blank line with a pipe; leading and trailing pipes are optional (GFM).
const isRow = (l) => l.trim() !== "" && l.includes("|");
const isSep = (l) => /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(l);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const unquote = (s) => s.replace(/`/g, "").trim();

// Tables in `lines` (offset = line number of lines[0] minus 1): { header, line, rows: [{ cells, line }] }.
function tables(lines, offset = 0) {
  const out = [];
  for (let i = 0; i + 1 < lines.length; i++) {
    if (!(isRow(lines[i]) && lines[i].trim().startsWith("|") && isSep(lines[i + 1]))) continue;
    const t = { header: cells(lines[i]).map((c) => c.toLowerCase()), line: offset + i + 1, rows: [] };
    let j = i + 2;
    for (; j < lines.length && isRow(lines[j]); j++) t.rows.push({ cells: cells(lines[j]), line: offset + j + 1 });
    out.push(t);
    i = j - 1;
  }
  return out;
}
// Section under `## <name>` (the heading may carry a value after a colon), until the next `## `.
function section(text, name) {
  const lines = text.split("\n");
  const re = new RegExp(`^##\\s+${esc(name)}(?!\\w)\\s*:?\\s*(.*)$`, "i");
  const i = lines.findIndex((l) => re.test(l.trim()));
  if (i < 0) return null;
  let j = i + 1;
  while (j < lines.length && !/^##\s/.test(lines[j])) j++;
  return { value: lines[i].trim().match(re)[1].trim(), line: i + 1, body: lines.slice(i + 1, j), offset: i + 1 };
}
function checkWidths(t, file, at) {
  let ok = true;
  for (const r of t.rows) {
    if (r.cells.length !== t.header.length) { at(file, r.line, `row has ${r.cells.length} cells, its table header has ${t.header.length}`); ok = false; }
  }
  return ok;
}
function validTime(s) {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] && d.getUTCHours() === +m[4] && d.getUTCMinutes() === +m[5];
}

// Ticket numbers a cell cites: "NN Record", or "ticket(s) NN, NN and NN" (parenthetical notes after a number allowed).
function citedTickets(text) {
  const out = new Set();
  for (const m of text.matchAll(/\b(\d{2}R?) Records?\b/g)) out.add(m[1]);
  for (const m of text.matchAll(/\btickets?\s+((?:\d{2}R?(?![\d-])(?:'s)?(?:\s*\([^)]*\))?(?:\s*(?:,|and)\s*)?)+)/gi)) {
    for (const n of m[1].replace(/\([^)]*\)/g, " ").matchAll(/\b(\d{2}R?)(?![\d-])/g)) out.add(n[1]);
  }
  return out;
}

// Open spec questions Status cell: open, sent to grill [(owner: <why>)], decided (<where>);
// decided (advisory: …) must be exactly decided (advisory: owner review, <YYYY-MM-DD>).
const STATUS = /^(open|sent to grill|sent to grill \(owner:\s*\S[^)]*\)|decided \(\s*\S.*\))$/;
const ADVISORY_STATUS = /^decided \(advisory: owner review, (\d{4}-\d{2}-\d{2})\)$/;
const bareGrill = (st) => st === "sent to grill";
const ownerGrill = (st) => /^sent to grill \(owner:/.test(st);
// The Open spec questions table of an index text: { table, rows } or null.
function sqTableOf(text) {
  const s = section(text ?? "", "Open spec questions");
  const t = s ? tables(s.body, s.offset)[0] : null;
  return t && ["question", "status"].every((c) => t.header.includes(c)) ? t : null;
}

// Spec-question references in `text`, in order: a record (an exact `NN-verify-<sha>-<mode>.md` name, or a
// `NN-verify-<sha>` prefix meaning every record it starts) sets the context for the SQn after it;
// `spec OQn` (and a bare OQn) names the spec's own question. Also returns status words and delimiters,
// so a caller can tell which items a status word belongs to.
const TOKEN = /(?<exact>\b\d{2}-verify-[0-9a-f]{7,40}-(?:verification|self-check)(?:-\d+)?\.md)|(?<prefix>\b\d{2}-verify-[0-9a-f]{7,40}\b)|\bSQ(?<sq>\d{1,3})(?:\s*[–-]\s*(?:SQ)?(?<sqhi>\d{1,3}))?\b|\b(?:spec\s+)?OQ(?<oq>\d{1,3})\b|\b(?<status>open|sent to grill|decided|missing from the index)\b|(?<delim>[(),;:"“”]|\.(?=\s|$))/gi;
function* sqTokens(text, verify, defaults) {
  let recs = defaults;
  for (const m of text.matchAll(TOKEN)) {
    const g = m.groups;
    if (g.exact) recs = verify.filter((v) => v.name === g.exact).length ? verify.filter((v) => v.name === g.exact) : [{ name: g.exact }];
    else if (g.prefix) recs = verify.filter((v) => v.name.startsWith(`${g.prefix}-`));
    else if (g.sq) {
      const hi = Math.min(Number(g.sqhi ?? g.sq), Number(g.sq) + 50);
      const keys = [];
      for (let k = Number(g.sq); k <= hi; k++) for (const v of recs) keys.push(`${v.name} SQ${k}`);
      yield { kind: "item", keys, at: m.index, end: m.index + m[0].length };
    } else if (g.oq) yield { kind: "item", keys: [`spec OQ${g.oq}`], at: m.index, end: m.index + m[0].length };
    else if (g.status) yield { kind: "status", word: g.status.toLowerCase(), at: m.index, end: m.index + m[0].length };
    else yield { kind: "delim", ch: g.delim, at: m.index, end: m.index + m[0].length };
  }
}
const FILLER = /\b(?:both|all|still|also|are|is|was|were|now|row|rows|each|the|and|marked|left|remains?|stays?)\b/gi;

// O5: the status words a ship note's `open spec questions` text gives its items, as [{ key, word }].
// A status word counts only as its own phrase: between delimiters ( ) , ; : " and sentence ends, with only
// items and filler words (both, still, are, …) before it, and for open / sent to grill nothing but a delimiter
// after it. "<items> (open)", "<items>, both sent to grill" and "<items> are decided in …" give the word to the
// items since the last status word in the clause (for a word inside parentheses, only those since the last
// closed parenthesis); "also open: <items>" gives it to the items after it, up to
// the next status word. Clauses end at ; and sentence ends outside parentheses. "missing from the index" is
// left to the C3 check.
function shipStatuses(text, verify, defaults) {
  const out = [];
  let depth = 0;
  let segStart = 0;
  // pending: items with no status yet; older: those of them before the last closed parenthesis, which a
  // status inside a later parenthesis does not reach ("SQ1 (stuck), SQ2 (open)" gives open to SQ2 only).
  let pending = [];
  let older = [];
  let forward = null;
  const items = [];
  for (const t of sqTokens(text, verify, defaults)) {
    if (t.kind === "delim") {
      if (t.ch === "(") depth++;
      else if (t.ch === ")") { depth = Math.max(0, depth - 1); if (depth === 0) { older.push(...pending); pending = []; } }
      else if ((t.ch === ";" || t.ch === ".") && depth === 0) { pending = []; older = []; forward = null; }
      segStart = t.end;
    } else if (t.kind === "item") {
      items.push(t);
      if (forward) for (const key of t.keys) out.push({ key, word: forward });
      else pending.push(...t.keys);
    } else {
      // Text before the word in its segment, with items and filler words removed, must be empty.
      let before = text.slice(segStart, t.at);
      for (const it of items.filter((x) => x.at >= segStart && x.end <= t.at).reverse()) before = before.slice(0, it.at - segStart) + before.slice(it.end - segStart);
      before = before.replace(/\b\d{2}-verify-[0-9a-f]{7,40}(?:-(?:verification|self-check)(?:-\d+)?\.md)?/gi, " ").replace(FILLER, " ");
      const after = text.slice(t.end);
      const alone = /^[\s&+]*$/.test(before) && (t.word === "decided" || t.word === "missing from the index" || /^\s*(?:$|[(),;:"“”]|\.(?:\s|$))/.test(after));
      if (!alone) continue;
      if (t.word === "missing from the index") { pending = []; older = []; forward = null; continue; }
      if (/^\s*:/.test(after)) { forward = t.word; pending = []; older = []; continue; }
      for (const key of depth > 0 ? pending : [...older, ...pending]) out.push({ key, word: t.word });
      pending = [];
      if (depth === 0) older = [];
      forward = null;
    }
  }
  return out;
}

// The spec an index names on its `Spec:` line (a Markdown link is read from the folder, a bare path from the
// repo root, each falling back to the other): { path, text } or null when it cannot be read.
function specOf(fs, folder, index) {
  const raw = (index.split("\n").map((l) => l.match(/^Spec:\s*(.+?)\s*$/)).find(Boolean) || [])[1];
  if (!raw) return null;
  const link = raw.match(/\]\(([^)\s]+)\)/);
  const target = unquote(link ? link[1] : raw).replace(/#.*$/, "");
  if (!target || target.includes("://")) return null;
  const fromFolder = posix.normalize(posix.join(folder, target));
  const fromRoot = posix.normalize(target);
  for (const p of link ? [fromFolder, fromRoot] : [fromRoot, fromFolder]) {
    if (p.startsWith("../") || fs.type(p) !== "file") continue;
    return { path: p, text: fs.read(p) };
  }
  return null;
}

// C4 (b): the `<record> SQn` keys (lowercase) a spec answers, each with the line that answers it.
// An `answers: <record> SQn[, SQm]` clause anywhere in the spec answers those items. An amendment note (a
// paragraph or heading starting `Amendment <YYYY-MM-DD>`, bold allowed, with the list under it) that has no
// `answers:` clause answers every record SQn it cites (the older form); one that has `answers:` clauses
// answers only those, so it may cite other items as background.
function amendmentAnswers(text, verify) {
  const lines = text.split("\n");
  const out = new Map();
  const add = (s, line) => { for (const t of sqTokens(s, verify, [])) if (t.kind === "item") for (const k of t.keys) if (!out.has(k.toLowerCase())) out.set(k.toLowerCase(), line); };
  const answersIn = (l) => [...l.matchAll(/\banswers:\s*([^;\n]*?)(?=;|\.(?:\s|$)|$)/gi)].map((m) => m[1]);
  lines.forEach((l, i) => { for (const a of answersIn(l)) add(a, i + 1); });
  const start = /^\s*(?:(#{1,6})\s+)?(?:\*\*|__)?Amendment\b[^\n]*?\d{4}-\d{2}-\d{2}/i;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(start);
    if (!m) continue;
    let j = i + 1;
    if (m[1]) { while (j < lines.length && !/^#{1,6}\s/.test(lines[j])) j++; }
    else {
      for (; j < lines.length; j++) {
        if (/^#{1,6}\s/.test(lines[j])) break;
        if (lines[j].trim() === "") {
          const next = lines.slice(j + 1).find((x) => x.trim() !== "");
          if (!next || !/^\s*(?:[-*+]|\d+[.)])\s|^\s{2,}\S/.test(next)) break;
        }
      }
    }
    const block = lines.slice(i, j);
    if (!block.some((l) => answersIn(l).length)) add(block.join("\n"), i + 1);
  }
  return out;
}

// The Candidate field of the header (before the first section): exactly one, a full 40-character sha; else null.
function candidateOf(text) {
  const head = text.split(/^##\s/m)[0];
  const all = [...head.matchAll(/(?:^|·)[ \t]*Candidate:[ \t]*`?([^\s·`]*)`?/gm)].map((m) => m[1]);
  return all.length === 1 && /^[0-9a-f]{40}$/.test(all[0]) ? all[0] : null;
}

// AGENTS.md identities. A delegate's scope is `<kinds> until <YYYY-MM-DD>`; any other scope grants no kind.
function identities(agents) {
  const owners = [];
  const delegates = new Map();
  for (const l of (agents ?? "").split("\n")) {
    const o = l.match(/^\s*(?:[-*]\s+)?Decision owner:\s*(.+?)\s*$/);
    if (o) owners.push(o[1]);
    const d = l.match(/^\s*(?:[-*]\s+)?Decision delegate:\s*(.+?):\s+(\S.*?)\s*$/);
    if (!d) continue;
    const g = d[2].match(/^([a-z-]+(?:\s*,\s*[a-z-]+)*)\s+until\s+(\d{4}-\d{2}-\d{2})\b/);
    const kinds = g ? g[1].split(/\s*,\s*/) : [];
    const ok = g && validTime(`${g[2]} 00:00`) && kinds.every((k) => KINDS.includes(k));
    delegates.set(d[1], ok ? { kinds: new Set(kinds), until: g[2] } : { kinds: null });
  }
  return { owners, delegates };
}
// Returns null when `who` may sign this kind of line, else the reason.
function signerProblem(who, ids, kind) {
  if (ids.owners.length !== 1) {
    return ids.owners.length ? "AGENTS.md has more than one `Decision owner:` line; keep exactly one"
      : "AGENTS.md has no `Decision owner: <name>` line; add it to the managed block so signatures can be checked";
  }
  const owner = ids.owners[0];
  const marked = who.match(/^(.+?) \(delegated by (.+?), AGENTS\.md\)$/);
  if (kind === "waiver") {
    return !marked && who === owner ? null : `the waiver is signed by "${who}", not by the Decision owner "${owner}"; only the user may waive the independent review`;
  }
  if (marked) {
    if (!ids.delegates.has(marked[1])) return `"${marked[1]}" has no \`Decision delegate: ${marked[1]}: <scope>\` line in AGENTS.md`;
    if (marked[2] !== owner) return `the line says delegated by "${marked[2]}", but the Decision owner is "${owner}"`;
    return null;
  }
  if (who === owner) return null;
  if (ids.delegates.has(who)) return `"${who}" is a delegate and must sign as \`${who} (delegated by ${owner}, AGENTS.md)\``;
  return `"${who}" is neither the Decision owner nor a listed delegate in AGENTS.md`;
}

// One `User decision: <YYYY-MM-DD> <who>: <kind>[ <candidate sha>]: <what>` line of a ticket whose door is `door`:
// { kind, sha } when it is well formed and `who` may sign that kind on that date, else the reason (a string).
function decisionOf(line, ids, door) {
  const m = line.replace(DECISION, "").trim().match(/^(\d{4}-\d{2}-\d{2}) (.+?): (\S.*)$/);
  if (!m) return "its User decision line is not `User decision: <YYYY-MM-DD> <who>: <kind>: <what>`";
  const signer = signerProblem(m[2], ids, "decision");
  if (signer) return signer;
  const k = m[3].match(/^([a-z-]+)(?:\s+([0-9a-f]{7,40}))?\s*:\s*\S/);
  if (!k || !KINDS.includes(k[1])) {
    return `its User decision line "${m[3].slice(0, 50)}" names no decision kind; write \`<who>: answer-sq | accept-candidate <sha> | accept-limitation <sha> | waive-review <sha>: <what>\``;
  }
  const [, kind, sha] = k;
  if (kind !== "answer-sq" && !sha) return `its ${kind} decision names no candidate sha; write \`${kind} <sha>: <what>\` for the candidate it accepts`;
  if (!validTime(`${m[1]} 00:00`)) return `its User decision line has the impossible date ${m[1]}`;
  const delegate = (m[2].match(/^(.+?) \(delegated by /) || [])[1];
  if (delegate) {
    const d = ids.delegates.get(delegate);
    if (OWNER_ONLY.has(kind)) return `"${delegate}" signs ${kind}; only the Decision owner signs ${kind}, never a delegate`;
    if (!d.kinds) return `"${delegate}"'s \`Decision delegate:\` line grants no decision kind; write \`Decision delegate: ${delegate}: <answer-sq, accept-candidate> until <YYYY-MM-DD>\``;
    if (!d.kinds.has(kind)) return `"${delegate}" signs ${kind}, but AGENTS.md grants it only ${[...d.kinds].join(", ")}`;
    if (m[1] > d.until) return `"${delegate}" signs a decision dated ${m[1]}, after its delegation ended (until ${d.until})`;
    if (kind === "accept-candidate" && door === "one-way") return `"${delegate}" accepts a one-way-door candidate; only the Decision owner accepts one`;
  }
  return { kind, sha: sha ?? null };
}

function checkFolder(fs, folder, ids, range) {
  const P = [];
  const A = [];
  const at = (file, line, msg) => P.push(`${folder}/${file}${line ? `:${line}` : ""}: ${msg}`);
  // Advisory: the process is not finished but it is reversible; reported, never a failure.
  const advise = (file, line, msg) => A.push(`${folder}/${file}${line ? `:${line}` : ""}: ${msg}`);
  const index = fs.read(`${folder}/index.md`) ?? "";
  const files = fs.list(folder).filter((e) => !e.dir).map((e) => e.name).sort();

  // Tickets table
  const ixTables = tables(index.split("\n"));
  const tts = ixTables.filter((t) => t.header.includes("done"));
  const tt = tts[0];
  const rows = [];
  if (!tt) at("index.md", 0, "no tickets table with columns # | Ticket | Blocked by | Door | Done");
  else if (tts.length > 1) at("index.md", tts[1].line, `has ${tts.length} tickets tables (with a Done column); keep exactly one`);
  else {
    const missing = ["#", "ticket", "door", "done"].filter((c) => !tt.header.includes(c));
    if (missing.length) at("index.md", tt.line, `tickets table lacks column(s) ${missing.join(", ")}; use # | Ticket | Blocked by | Door | Done`);
    else if (checkWidths(tt, "index.md", at)) {
      const col = (r, c) => r.cells[tt.header.indexOf(c)];
      for (const r of tt.rows) {
        const num = col(r, "#");
        if (!/^\d{2}R?$/.test(num)) { at("index.md", r.line, `ticket number "${num}" is not two digits, or two digits and R for a review row`); continue; }
        const doneCell = col(r, "done");
        if (doneCell !== "[ ]" && doneCell !== "[x]") at("index.md", r.line, `row ${num}: Done cell "${doneCell}" must be exactly [ ] or [x]`);
        // The link must be this row's own ticket file: NN-<slug>.md in this folder, NN = the row number.
        let file = (col(r, "ticket").match(/\]\(([^)]+)\)/) || [])[1] ?? null;
        if (!file || !new RegExp(`^${num}-[^/\\\\]+\\.md$`).test(file) || /^\d+-(verify|ship)-/.test(file)) {
          at("index.md", r.line, `row ${num}: Ticket link "${file ?? "(none)"}" is not this row's own ticket file \`${num}-<slug>.md\` in this folder`);
          file = null;
        }
        // Door: the index cell, else the `Door:` field in the ticket's Risk section; unknown counts as one-way.
        const doorRe = /^(one-way|two-way)(?:\s*\([^)]*\))?$/;
        let door = (col(r, "door").trim().toLowerCase().match(doorRe) || [])[1];
        if (!door) {
          const risk = section((file ? fs.read(`${folder}/${file}`) : null) ?? "", "Risk");
          const fromTicket = risk?.body.map((l) => l.match(/^Door:[ \t]*(one-way|two-way)(?:[ \t]*\([^)]*\))?(?=[ \t]*(?:·|$))/)).find(Boolean);
          if (fromTicket) door = fromTicket[1];
          else { at("index.md", r.line, `row ${num}: Door "${col(r, "door")}" is not one-way or two-way, and the ticket file has no \`Door: one-way | two-way\` line; treated as one-way`); door = "one-way"; }
        }
        rows.push({ num, line: r.line, file, door, done: doneCell === "[x]", review: num.endsWith("R") });
      }
    }
  }
  for (const num of new Set(rows.map((x) => x.num))) {
    const dup = rows.filter((x) => x.num === num);
    if (dup.length > 1) at("index.md", dup[1].line, `ticket number ${num} is used by ${dup.length} rows; each ticket has exactly one row`);
  }
  // Ticket files (NN-<slug>.md, not records or notes): one file per number.
  const ticketFiles = files.filter((n) => /^\d{2}R?-.+\.md$/.test(n) && !/^\d+-(verify|ship)-/.test(n));
  const fileNum = (n) => n.match(/^(\d{2}R?)-/)[1];
  for (const num of new Set(ticketFiles.map(fileNum))) {
    const same = ticketFiles.filter((n) => fileNum(n) === num);
    if (same.length > 1) at("index.md", 0, `ticket number ${num} has ${same.length} ticket files (${same.join(", ")}); keep one, so rows and records name the same ticket`);
  }
  const oneWay = (num) => (rows.find((x) => x.num === num)?.door ?? "one-way") === "one-way";

  // Open spec questions table
  const sq = section(index, "Open spec questions");
  const sqTable = sq ? tables(sq.body, sq.offset)[0] : null;
  let sqRows = null;
  if (sqTable) {
    const missing = ["question", "text", "status"].filter((c) => !sqTable.header.includes(c));
    if (missing.length) at("index.md", sqTable.line, `Open spec questions table lacks column(s) ${missing.join(", ")}`);
    else if (checkWidths(sqTable, "index.md", at)) sqRows = sqTable.rows;
  }

  // Verify records
  const verify = [];
  // Any NN-verify-* file must be a well-formed record name; other files (02-check-verify-flow.md) are not records.
  for (const name of files.filter((n) => /^\d+-verify-/.test(n))) {
    const m = name.match(/^(\d{2})-verify-([0-9a-f]{7,40})-(verification|self-check)(?:-(\d+))?\.md$/);
    if (!m) { at(name, 0, "file name is not `NN-verify-<short sha>-<verification|self-check>[-N].md`"); continue; }
    if (m[4] && (Number(m[4]) < 2 || m[4].startsWith("0"))) { at(name, 0, `rerun number -${m[4]} is invalid; reruns are numbered -2, -3, … (the first run has no suffix)`); continue; }
    const text = fs.read(`${folder}/${name}`) ?? "";
    for (const h of ["Spec axis", "Standards axis", "Stored state", "Scope", "Spec questions"]) {
      const n = (text.match(new RegExp(`^##\\s+${h}\\b`, "gim")) ?? []).length;
      if (n > 1) at(name, 0, `has ${n} \`## ${h}\` sections; keep exactly one`);
    }
    const runRaw = (text.match(/·\s*Run:\s*([^·\n]*?)(?:\s+[A-Z]{2,5})?\s*(?:·|$)/m) || [])[1];
    const v = {
      name, text, num: m[1], suffix: m[4] ? Number(m[4]) : 1,
      mode: (text.match(/^Mode:\s*(verification|self-check)\b/m) || [])[1] ?? null,
      axes: (text.match(/·\s*Axes:\s*(both|partial)\b/) || [])[1] ?? null,
      run: runRaw && validTime(runRaw.trim()) ? runRaw.trim() : null,
      spec: (section(text, "Spec axis")?.value.split(/\s/)[0] || null),
      standards: (section(text, "Standards axis")?.value.split(/\s/)[0] || null),
      overall: (text.match(/^Overall:[ \t]*(.*?)[ \t]*$/m) || [])[1] ?? null,
      candidate: candidateOf(text),
      ticketPath: ((text.match(/^Ticket:[ \t]*([^·\n]*?)[ \t]*(?:·|$)/m) || [])[1] ?? "").replace(/`/g, "").trim(),
    };
    // A Ticket path with folders must be this folder's file; a bare file name is read in this folder.
    const tp = v.ticketPath && posix.normalize(v.ticketPath).replace(/^\.\//, "");
    v.ticket = !tp ? null : !tp.includes("/") ? tp
      : posix.dirname(tp) === posix.normalize(folder).replace(/\/+$/, "") ? posix.basename(tp) : v.ticketPath;
    verify.push(v);
    if (!v.run) at(name, 0, "no valid `Run: <YYYY-MM-DD HH:MM>` in the header; reruns cannot be ordered without it");
    const overallCount = (text.match(/^Overall:/gm) ?? []).length;
    if (overallCount > 1) { at(name, 0, `has ${overallCount} \`Overall:\` lines; keep exactly one`); v.overall = `(${overallCount} Overall lines)`; }
    else if (v.overall === null) at(name, 0, `no \`Overall:\` line; end the record with \`Overall: <${OVERALL.join(" | ")}>\``);
    else if (!OVERALL.includes(v.overall)) at(name, 0, `Overall "${v.overall.slice(0, 60)}" is not exactly one of: ${OVERALL.join(", ")}; put any comment on the next line`);

    // C1
    const s = section(text, "Spec questions");
    if (!s) at(name, 0, "no `## Spec questions` section; add it with SQ1, SQ2, ... items or \"none\"");
    else {
      const content = s.body.map((l) => l.trim()).filter(Boolean);
      const items = s.body.map((l, k) => ({ l: l.trim(), line: s.offset + k + 1 })).filter((x) => /^[-*]\s/.test(x.l));
      if (!items.length && !/^none$/i.test(content[0] ?? "")) at(name, s.line, "Spec questions has no items; write \"none\" or list items as `- SQ1: <question>`");
      const seen = new Set();
      for (const it of items) {
        const im = it.l.match(/^[-*]\s+(SQ\d+):\s*(\S.*)$/);
        if (!im) { at(name, it.line, `Spec questions item "${it.l.slice(0, 60)}" is not \`- SQn: <question>\``); continue; }
        if (seen.has(im[1])) { at(name, it.line, `Spec questions id ${im[1]} is used twice; number items uniquely`); continue; }
        seen.add(im[1]);
        const key = `${name} ${im[1]}`;
        if (!sqTable) { at("index.md", 0, `has no Open spec questions table, but ${key} needs a row in it`); continue; }
        if (!sqRows) continue;
        const qi = sqTable.header.indexOf("question");
        const hits = sqRows.filter((r) => unquote(r.cells[qi]) === key);
        if (hits.length !== 1) { at("index.md", sq.line, hits.length ? `Open spec questions has ${hits.length} rows for ${key}; keep one` : `Open spec questions has no row for ${key}; add it with its text and status open`); continue; }
        const row = hits[0];
        if (!row.cells[sqTable.header.indexOf("text")]) at("index.md", row.line, `Open spec questions row ${key} has an empty Text cell`);
        const st = row.cells[sqTable.header.indexOf("status")];
        if (!STATUS.test(st)) at("index.md", row.line, `Open spec questions row ${key}: status "${st}" must be open, sent to grill, sent to grill (owner: <why>) or decided (<where>)`);
      }
    }

    // C2: stored-state rows. Each reason a record is not ready for ship names the decision kind that may cover it
    // for this candidate (null: none does; only a new verify run).
    const needs = [];
    const need = (why, cover = null) => needs.push({ why, cover });
    const st = section(text, "Stored state");
    // "none" holds only with no table rows or list items under it; otherwise the section contradicts itself and is read as stored.
    const noneContent = Boolean(st && /^none$/i.test(st.value) && st.body.some((l) => isRow(l) || /^\s*[-*]\s+\S/.test(l)));
    if (noneContent) { at(name, st.line, "Stored state says none but has a table or probes under it; name what is stored, or remove the content"); need("stored state says none but lists stored-state checks"); }
    const stored = !st || !/^none$/i.test(st.value) || noneContent;
    if (!st) at(name, 0, "no `## Stored state:` section; write `## Stored state: none`, or what is stored with a row per required path");
    else if (stored) {
      const t = tables(st.body, st.offset)[0];
      if (!t || t.header.join("|") !== "path|check|result") at(name, st.line, "Stored state needs a table with columns Path | Check | Result");
      else if (checkWidths(t, name, at)) {
        for (const p of PATHS) {
          const hits = t.rows.filter((r) => r.cells[0].toLowerCase() === p);
          if (hits.length !== 1) { at(name, st.line, hits.length ? `Stored state has ${hits.length} rows for "${p}"; keep one` : `Stored state has no row named exactly "${p}"`); need(`stored-state path "${p}" not recorded`); continue; }
          const [, check, result] = hits[0].cells;
          if (!check || !result) { at(name, hits[0].line, `Stored state row "${p}" needs a check and a result`); need(`stored-state path "${p}" incomplete`); continue; }
          const rm = result.match(RESULT);
          if (!rm) at(name, hits[0].line, `Stored state row "${p}": result "${result}" must start with pass, fail, inconclusive or not run`);
          if (!rm || rm[1] !== "pass") need(`stored-state path "${p}" is ${rm ? rm[1] : "unrecorded"}`, !rm ? null : rm[1] === "fail" ? "accept-limitation" : "accept-candidate");
        }
      }
    }
    // C2: review and waiver lines
    // Only lines in the Scope section count (fenced examples are already blanked).
    const scope = (section(text, "Scope")?.body ?? []).join("\n");
    const reviews = scope.match(/^Independent review: .*$/gm) ?? [];
    const waivers = scope.match(/^Independent review waived: .*$/gm) ?? [];
    let reviewOk = false;
    let waiverOk = false;
    let reviewIssue = false;
    const reviewNeed = (why, cover = "waive-review") => { need(why, cover); reviewIssue = true; };
    if (reviews.length > 1 || waivers.length > 1) at(name, 0, "more than one independent review or waiver line; keep one");
    if (reviews.length && waivers.length) { at(name, 0, "has both an `Independent review:` and an `Independent review waived:` line; keep only the one that applies"); reviewNeed("review and waiver conflict", null); }
    if (reviews.length === 1) {
      const parts = reviews[0].replace(/^Independent review:\s*/, "").split(" · ");
      const pairs = parts.slice(1).map((x) => { const k = x.indexOf(":"); return k < 0 ? [x, ""] : [x.slice(0, k).trim().toLowerCase(), x.slice(k + 1).trim()]; });
      const f = Object.fromEntries(pairs);
      const dup = [...new Set(pairs.map(([k]) => k).filter((k, i, a) => a.indexOf(k) !== i))];
      const fam = (f.reviewer?.match(/^[^\s(][^(]*\(([^)]+)\)\s*$/) || [])[1]?.trim().toLowerCase();
      const read = unquote(f.candidate ?? "");
      const missing = ["reviewer", "implementer", "verifier", "candidate", "must-fix", "report"].filter((k) => !f[k] || (k === "candidate" && !/^[0-9a-f]{7,40}$/.test(read)));
      if (dup.length) {
        at(name, 0, `review line repeats field(s) ${dup.join(", ")}; write each field once`);
        reviewNeed("review line with repeated fields");
      } else if (!/^\d{4}-\d{2}-\d{2}$/.test(parts[0]) || missing.length || !fam) {
        at(name, 0, `review line is incomplete${missing.length ? ` (missing ${missing.join(", ")})` : ""}; write \`Independent review: <YYYY-MM-DD> · Reviewer: <model> (<family>) · Implementer: <family> · Verifier: <family> · Candidate: <sha the review read> · Must-fix: <none | list> · Report: <path>\``);
        reviewNeed("incomplete independent review line");
      } else if (fam === f.implementer.toLowerCase() || fam === f.verifier.toLowerCase()) {
        at(name, 0, `the independent reviewer's family (${fam}) is the implementer's or the verifier's`);
        reviewNeed("reviewer not independent");
      } else if (v.candidate && !v.candidate.startsWith(read)) {
        reviewNeed(`the independent review read ${read}, not this record's candidate ${short(v.candidate)}`);
      } else if (!/^none$/i.test(f["must-fix"])) reviewNeed(`the independent review lists must-fix: ${f["must-fix"]}`, "accept-limitation");
      else reviewOk = true;
    }
    if (waivers.length === 1) {
      const w = waivers[0].match(/^Independent review waived: (\d{4}-\d{2}-\d{2}) (.+?): (\S.*)$/);
      const why = w ? signerProblem(w[2], ids, "waiver") : "the waiver line is not `Independent review waived: <YYYY-MM-DD> <user>: <reason>`";
      if (why) { at(name, 0, why); reviewNeed("invalid waiver"); } else waiverOk = true;
    }

    // Ready for ship
    const worst = (a) => (a === "fail" ? "accept-limitation" : a === "inconclusive" ? "accept-candidate" : null);
    if (v.spec !== "pass" || v.standards !== "pass") {
      const covers = [worst(v.spec === "pass" ? "inconclusive" : v.spec), worst(v.standards === "pass" ? "inconclusive" : v.standards)];
      needs.unshift({ why: `spec axis ${v.spec ?? "missing"}, standards axis ${v.standards ?? "missing"}`, cover: covers.includes(null) ? null : covers.includes("accept-limitation") ? "accept-limitation" : "accept-candidate" });
    }
    if (v.axes !== "both") needs.unshift({ why: `Axes is ${v.axes ?? "missing"}`, cover: null });
    if (v.mode !== "verification") needs.unshift({ why: `Mode is ${v.mode ?? "missing"}`, cover: null });
    if (stored && oneWay(v.num) && !reviewOk && !waiverOk && !reviewIssue) need("one-way door that changes stored data, with no `Independent review:` or `Independent review waived:` line", "waive-review");
    const reasons = needs.map((x) => x.why);
    if (reasons.length && /^ready for ship\b/i.test(v.overall ?? "")) at(name, 0, `Overall says ready for ship, but ${reasons.join("; ")}`);
    v.notReady = reasons.length ? reasons.join("; ") : v.overall !== "ready for ship" ? `Overall is "${(v.overall ?? "missing").slice(0, 40)}"` : null;
    // The Overall word itself also needs its cover; a partial run or a self-check needs a new verify run.
    if (v.overall !== "ready for ship") needs.push({ why: `Overall is "${(v.overall ?? "missing").slice(0, 40)}"`, cover: OVERALL_COVER[v.overall] ?? null });
    v.needs = needs;
  }

  // Ship notes (NN-ship-<sha>.md), associated only by their declared `Tickets: NN, NN` field
  const shipFiles = files.filter((n) => /^\d+-ship-/.test(n));
  for (const n of shipFiles.filter((x) => !/^\d+-ship-[0-9a-f]{7,40}\.md$/.test(x))) at(n, 0, "file name is not `NN-ship-<short sha>.md` (sha: 7 to 40 hex characters)");
  const ships = shipFiles.filter((n) => /^\d+-ship-[0-9a-f]{7,40}\.md$/.test(n)).map((n) => {
    const text = fs.read(`${folder}/${n}`) ?? "";
    const heads = text.match(/^Head:.*$/gm) ?? [];
    const tf = heads.length === 1 ? [...heads[0].matchAll(/(?:^|·)[ \t]*Tickets:([^·\n]*)/g)] : [];
    // A Tickets field is `Tickets:` at the start of a line or after a ` · ` separator; prose mentions do not count.
    const everywhere = (text.match(/(?:^|·)[ \t]*Tickets:/gm) ?? []).length;
    let tickets = [];
    if (heads.length !== 1) at(n, 0, `has ${heads.length} \`Head:\` lines; the note needs exactly one, carrying \`Tickets: NN, NN\``);
    else if (tf.length !== 1) at(n, 0, tf.length ? "has more than one `Tickets:` field on its Head line; keep one" : "declares no `Tickets: NN, NN` field on its Head line; the record check cannot tell which tickets it covers");
    if (everywhere > tf.length) at(n, 0, "has a `Tickets:` field outside its Head line; only the Head line's field counts");
    if (tf.length === 1) {
      const raw = tf[0][1].trim();
      if (!/^\d{2}(?:\s*,\s*\d{2})*$/.test(raw)) at(n, 0, `Tickets field "${raw}" is not a list of two-digit ticket numbers (\`Tickets: 01, 03\`)`);
      else {
        tickets = raw.split(/\s*,\s*/);
        for (const t of tickets) if (!rows.some((r) => r.num === t)) at(n, 0, `Tickets field names ${t}, which is not a row of the index`);
      }
    }
    // Open must-fix: every `- open must-fix:` value must be exactly "none", with no indented items under it.
    const lines = text.split("\n");
    let open = false;
    lines.forEach((l, k) => {
      const m = l.match(/^\s*[-*]\s*open must-fix:\s*(.*?)\s*$/i);
      if (!m) return;
      if (m[1] !== "none") open = true;
      for (let j = k + 1; j < lines.length && /^\s{2,}[-*]\s+\S/.test(lines[j]); j++) open = true;
    });
    const sqLine = lines.map((l, k) => ({ m: l.match(/^\s*[-*]\s*open spec questions:\s*(.*)$/i), line: k + 1 })).find((x) => x.m);
    // The verify records its Head line cites (`Verify records: NN <record file>`) bind the note to their candidates.
    const cited = heads.length === 1 ? [...heads[0].matchAll(/\b(\d{2})-verify-([0-9a-f]{7,40})-(?:verification|self-check)(?:-\d+)?\.md\b/g)].map((m) => ({ num: m[1], sha: m[2], name: m[0] })) : [];
    return { name: n, tickets, open, cited, sqLine: sqLine ? { text: sqLine.m[1], line: sqLine.line } : null };
  });

  // The applicable record of each implementing row, which both the Done rule (C6) and --head (C3) read:
  // the ticket's newest candidate, then that candidate's latest Mode verification record (else its latest
  // record). Without --head the newest candidate is the latest record's, and verifying an older candidate
  // again after another one is stale; with --head it is the newest verified candidate in head's history.
  const byRun = (a, b) => a.run.localeCompare(b.run) || a.suffix - b.suffix;
  const latestOf = (recs, cand) => {
    const same = recs.filter((v) => v.candidate === cand).sort(byRun);
    return same.filter((v) => v.mode === "verification").at(-1) ?? same.at(-1);
  };
  const anc = range ? (a, b) => { try { range.git(["merge-base", "--is-ancestor", a, b]); return true; } catch { return false; } } : null;
  const applicable = new Map();
  for (const r of rows.filter((x) => !x.review)) {
    const all = verify.filter((v) => v.num === r.num);
    const foreign = all.filter((v) => v.ticket !== r.file);
    const recs = all.filter((v) => v.ticket === r.file);
    let pick;
    if (foreign.length) pick = { problem: `verify record(s) ${foreign.map((v) => v.name).join(", ")} name ticket ${foreign[0].ticket ?? "(none)"} in their \`Ticket:\` field, not ${r.file}` };
    else if (!recs.length) pick = { problem: "it has no verify record; no decision replaces one" };
    else if (recs.some((v) => !v.run)) pick = { problem: `its verify records cannot be ordered (${recs.filter((v) => !v.run).map((v) => v.name).join(", ")} has no valid Run time)` };
    else if (range) {
      // A malformed Candidate header is always an error; a commit missing from this clone only when no record is usable.
      const shas = [];
      const unusable = [];
      for (const rec of recs.filter((v) => v.mode === "verification")) {
        if (!rec.candidate) { at(rec.name, 0, "--head: the header needs exactly one `Candidate: <full 40-character sha>`"); continue; }
        let sha;
        try { sha = range.git(["rev-parse", "--verify", "--quiet", `${rec.candidate}^{commit}`]).trim(); }
        catch { unusable.push(`--head: ticket ${r.num}'s verified candidate ${rec.candidate} is not a commit in this repository`); continue; }
        if (anc(sha, range.head)) shas.push(sha);
      }
      // The newest candidate in head's history counts (a later run on an older commit does not replace it).
      const top = shas.find((x) => !shas.some((y) => y !== x && anc(x, y)));
      if (top) pick = { rec: latestOf(recs, top), candidate: top };
      else {
        for (const u of unusable) at("index.md", r.line, u);
        pick = { problem: `none of its verification records is for a candidate in --head ${range.label}'s history`, quiet: unusable.length > 0 };
      }
    } else {
      const sorted = recs.slice().sort(byRun);
      const latest = sorted.at(-1);
      const tie = sorted.filter((v) => v !== latest && v.run === latest.run && v.suffix === latest.suffix);
      const first = sorted.findIndex((v) => v.candidate === latest.candidate);
      const between = sorted.slice(first).find((v) => v.candidate !== latest.candidate);
      if (tie.length) pick = { problem: `its latest verify record is ambiguous (${[latest, ...tie].map((v) => v.name).join(", ")} share Run time and rerun number)` };
      else if (!latest.candidate) pick = { problem: `its latest verify record ${latest.name} has no \`Candidate: <full 40-character sha>\`, so no candidate can be bound` };
      else if (between) pick = { problem: `its latest verify record ${latest.name} verifies candidate ${short(latest.candidate)} again after ${between.name} verified ${between.candidate ? `candidate ${short(between.candidate)}` : "another candidate"}; verify the newest candidate, or pass --head so the newest candidate in its history counts` };
      else pick = { rec: latestOf(recs, latest.candidate), candidate: latest.candidate };
    }
    applicable.set(r.num, { ...pick, records: recs.length });
  }

  // C6 Done: a ticked implementing row needs its applicable record ready for ship, or decisions for that same
  // candidate whose kinds cover what it lacks; a ship note about the candidate with an open must-fix needs the
  // owner's accept-limitation. answer-sq never covers anything, and a decision never replaces the record.
  for (const r of rows.filter((x) => x.done && !x.review)) {
    const where = (msg) => at("index.md", r.line, `row ${r.num} is ticked, but ${msg}`);
    const text = r.file ? fs.read(`${folder}/${r.file}`) : null;
    if (text === null) { where(r.file ? `its ticket file ${r.file} is missing` : "it has no link to its own ticket file, so no decision can count"); continue; }
    // Only User decision lines in this ticket's own `## Record` section count.
    const dls = (section(text, "Record")?.body ?? []).filter((l) => DECISION.test(l));
    const stray = text.split("\n").filter((l) => DECISION.test(l)).length - dls.length;
    if (stray > 0) at(r.file, 0, `has ${stray} \`User decision:\` line(s) outside its \`## Record\` section; they do not count`);
    const decisions = [];
    let invalid = false;
    for (const dl of dls) {
      const d = decisionOf(dl, ids, r.door);
      if (typeof d === "string") { where(d); invalid = true; } else decisions.push(d);
    }
    const pick = applicable.get(r.num);
    if (pick.problem) { if (!pick.quiet) where(pick.problem); continue; }
    if (invalid) continue; // fix the decision line first
    const { rec, candidate } = pick;
    // accept-limitation also covers what accept-candidate would; a decision for another sha covers nothing.
    const covered = (kind) => decisions.some((d) => d.sha && candidate.startsWith(d.sha) && (d.kind === kind || (kind === "accept-candidate" && d.kind === "accept-limitation")));
    const open = rec.needs.filter((x) => !x.cover || !covered(x.cover));
    if (open.length) {
      const kinds = [...new Set(open.map((x) => x.cover))];
      const hint = kinds.includes(null) ? "no decision covers that; rerun verify"
        : `it needs ${kinds.map((k) => `\`${k} ${short(candidate)}\``).join(" and ")} from ${kinds.some((k) => OWNER_ONLY.has(k)) ? "the Decision owner" : "the Decision owner or a delegate granted it"}`;
      where(`its latest verify record ${rec.name} is not ready for ship (${rec.notReady}); ${hint}`);
    }
    // A ship note counts against the candidate unless every record it cites for this ticket is another candidate's.
    const about = (s) => {
      const cites = s.cited.filter((c) => c.num === r.num);
      return !cites.length || cites.some((c) => { const v = verify.find((x) => x.name === c.name); return v?.candidate ? v.candidate === candidate : candidate.startsWith(c.sha); });
    };
    for (const s of ships.filter((x) => x.open && x.tickets.includes(r.num) && about(x))) {
      if (!covered("accept-limitation")) where(`ship note ${s.name} lists an open must-fix; only the Decision owner's \`accept-limitation ${short(candidate)}\` decision accepts it`);
    }
  }

  // C2m: named manual checks are review rows
  const ownerName = ids.owners.length === 1 ? ids.owners[0] : null;
  const MC = /^\s*(?:[-*]\s+)?Manual check:/;
  const MCA = /^\s*(?:[-*]\s+)?Manual check \(advisory\):/;
  for (const r of rows) {
    const text = r.file ? fs.read(`${folder}/${r.file}`) : null;
    if (text === null) { if (r.review && r.done) at("index.md", r.line, `review row ${r.num} is ticked, but ${r.file ? `its ticket file ${r.file} is missing` : "it has no link to its own ticket file"}`); continue; }
    const acc = section(text, "Acceptance checks");
    const named = (acc?.body ?? []).map((l, k) => ({ l, line: acc.offset + k + 1 })).filter((x) => MC.test(x.l));
    if (!r.review && named.length) {
      at(r.file, named[0].line, `${r.done ? "is ticked and " : ""}its acceptance names a manual check ("${named[0].l.trim().slice(0, 60)}"); give each manual check its own review row (\`${r.num}R\`, Blocked by ${r.num}, owner Decision owner) and keep only scripted checks here`);
    }
    if (!r.review || !r.done) continue;
    // Every dated Manual check line must be the Decision owner's, on a real date; "pending" notes are not signatures.
    // A `Manual check (advisory):` line is a delegate's observation: it never counts as the owner's signature, and a
    // row ticked with only such lines is reported as advisory (the owner reviews it later), not as an error.
    const recBody = section(text, "Record")?.body ?? [];
    const dated = (re) => recBody.filter((l) => re.test(l)).map((l) => l.replace(re, "").trim().match(/^(\d{4}-\d{2}-\d{2}) (.+?): (\S.*)$/)).filter(Boolean);
    const signed = dated(MC);
    const notes = dated(MCA);
    const where = (msg) => at("index.md", r.line, `review row ${r.num} is ticked, but ${msg}`);
    const badDate = signed.find((m) => !validTime(`${m[1]} 00:00`));
    const other = signed.find((m) => m[2] !== ownerName);
    if (!ownerName) where(signerProblem("", ids, "waiver"));
    else if (other) where(`a \`Manual check:\` line is signed by "${other[2]}"; only the Decision owner "${ownerName}" signs a manual check, never a delegate (a delegate writes \`Manual check (advisory):\`)`);
    else if (badDate) where(`its \`Manual check:\` line has the impossible date ${badDate[1]}`);
    else if (!signed.length && !notes.length) where(`${r.file} has no \`Manual check: <YYYY-MM-DD> ${ownerName}: <result>\` line in its \`## Record\``);
    else if (!signed.length) {
      const noteDate = notes.find((m) => !validTime(`${m[1]} 00:00`));
      const stranger = notes.find((m) => m[2] !== ownerName && !ids.delegates.has(m[2]) && signerProblem(m[2], ids, "decision"));
      if (noteDate) where(`its \`Manual check (advisory):\` line has the impossible date ${noteDate[1]}`);
      else if (stranger) where(`a \`Manual check (advisory):\` line is written by "${stranger[2]}", who is neither the Decision owner nor a listed delegate in AGENTS.md`);
      else if (r.door === "one-way") where(`it is a one-way door, so only the Decision owner's \`Manual check:\` line closes it; a \`Manual check (advisory):\` line does not`);
      else advise("index.md", r.line, `review row ${r.num} is ticked with only ${[...new Set(notes.map((m) => m[2]))].map((w) => `"${w}"`).join(", ")}'s \`Manual check (advisory):\` line(s); the Decision owner "${ownerName}" has not confirmed it, so keep it on the Owner review (advisory) list`);
    }
  }
  const frontier = section(index, "Frontier");
  const frontierFirst = (frontier?.body ?? []).map((l) => l.trim()).find(Boolean) ?? frontier?.value ?? "";
  const unticked = rows.filter((x) => !x.done);
  if (frontier && /^none\b/i.test(frontierFirst) && unticked.length) {
    const owed = unticked.filter((x) => x.review).map((x) => x.num);
    at("index.md", frontier.line, `Frontier says none, but ${unticked.length} row(s) are unticked (${unticked.map((x) => x.num).join(", ")})${owed.length ? `, including review row(s) ${owed.join(", ")} still owed a manual check` : ""}; list them`);
  }

  // A ship note's default records for prose claims: each listed ticket's latest record by Run time and rerun number.
  const lastRunOf = (num) => verify.filter((v) => v.num === num && v.run).sort(byRun).at(-1) ?? null;
  const qCol = sqTable ? sqTable.header.indexOf("question") : -1;
  const listed = (key) => Boolean(sqRows && sqRows.some((row) => unquote(row.cells[qCol]) === key));

  // C3: a ship note never calls a listed spec question missing
  for (const s of ships) {
    if (!s.sqLine || !sqRows) continue;
    // A claim is "<items> is|are missing from the index"; its items follow the last status word before it. With "is",
    // only the last item is claimed. Each item belongs to the record named in it or in an earlier item (an exact file
    // name, or a NN-verify-<sha> prefix meaning every record it starts), else to the note's tickets' latest records.
    for (const claim of s.sqLine.text.matchAll(/([^;]*?)\b(is|are)\s+missing\s+from\s+the\s+index/gi)) {
      const items = claim[1].split(/\b(?:open|sent to grill|decided|missing from the index)\b/i).at(-1).replace(/\([^)]*\)/g, " ").split(/,|\band\b/);
      let recs = s.tickets.map(lastRunOf).filter(Boolean);
      const pairs = [];
      for (const seg of items) {
        const exact = seg.match(/\b(\d{2}-verify-[0-9a-f]{7,40}-(?:verification|self-check)(?:-\d+)?\.md)/);
        const prefix = seg.match(/\b(\d{2}-verify-[0-9a-f]{7,40})\b/);
        if (exact) recs = verify.filter((v) => v.name === exact[1]);
        else if (prefix) recs = verify.filter((v) => v.name.startsWith(`${prefix[1]}-`));
        const sqs = [];
        for (const m of seg.matchAll(/\bSQ(\d{1,3})(?:\s*[–-]\s*(?:SQ)?(\d{1,3}))?\b/g)) {
          const hi = Math.min(Number(m[2] ?? m[1]), Number(m[1]) + 50);
          for (let k = Number(m[1]); k <= hi; k++) sqs.push(`SQ${k}`);
        }
        if (sqs.length) pairs.push({ recs, sqs });
      }
      if (/^is$/i.test(claim[2])) pairs.splice(0, pairs.length - 1);
      const hits = pairs.flatMap(({ recs: rs, sqs }) => rs.flatMap((v) => sqs.filter((q) => listed(`${v.name} ${q}`)).map((q) => `${v.name} ${q}`)));
      if (hits.length) at(s.name, s.sqLine.line, `says spec questions are missing from the index, but index.md has rows for ${hits.join(", ")}; ship reads the index at its head`);
    }
  }

  // O5: a status word the ship note gives a listed row equals that row's status in the index at the note's
  // own revision (the last commit that changed the note; the working tree when the note is uncommitted or
  // modified, or git is unavailable). An item with no status word is not checked.
  for (const s of ships) {
    if (!s.sqLine) continue;
    const given = shipStatuses(s.sqLine.text, verify, s.tickets.map(lastRunOf).filter(Boolean));
    if (!given.length) continue;
    const commit = fs.lastCommit?.(`${folder}/${s.name}`) ?? null;
    const t = commit ? sqTableOf(fs.readAt(commit, `${folder}/index.md`)) : sqTable;
    if (!t) continue;
    const q = t.header.indexOf("question");
    const stc = t.header.indexOf("status");
    const bad = new Map();
    for (const { key, word } of given) {
      const row = t.rows.find((x) => unquote(x.cells[q] ?? "").toLowerCase() === key.toLowerCase());
      const st = row?.cells[stc];
      if (!st) continue;
      const same = word === "open" ? st === "open" : word === "decided" ? /^decided\b/.test(st) : /^sent to grill\b/.test(st);
      if (same) continue;
      const k = `${word}\0${st}`;
      bad.set(k, [...new Set([...(bad.get(k) ?? []), key])]);
    }
    for (const [k, keys] of bad) {
      const [word, st] = k.split("\0");
      at(s.name, s.sqLine.line, `calls ${keys.join(", ")} "${word}", but index.md${commit ? ` at the note's commit ${commit.slice(0, 12)}` : ""} has "${st}"; copy the index's status word`);
    }
  }

  // A1: no open spec question once every implementing row is ticked (review rows do not hold the spec open);
  // a spec OQn answered in a ticket Record is cited
  const impl = rows.filter((x) => !x.review);
  const implDone = impl.length > 0 && impl.every((x) => x.done);
  const stCol = sqTable ? sqTable.header.indexOf("status") : -1;
  if (implDone && sqRows) {
    for (const row of sqRows.filter((x) => x.cells[stCol] === "open")) {
      at("index.md", row.line, `every ticket row is ticked, but Open spec questions row "${unquote(row.cells[qCol]).slice(0, 60)}" is still open; set it to sent to grill or decided (<where>)`);
    }
  }

  if (sqRows) {
    const status = (row) => row.cells[stCol] ?? "";
    const key = (row) => unquote(row.cells[qCol]);
    // C4 (c): a .md path inside decided (<where>) names a file that exists (from the repo root or this folder).
    for (const row of sqRows) {
      const m = status(row).match(/^decided \((.*)\)$/);
      if (!m) continue;
      for (const p of m[1].match(/[^\s()[\]`'",;<>]+\.md\b/g) ?? []) {
        if (p.includes("://")) continue;
        const found = [posix.normalize(p), posix.normalize(posix.join(folder, p))].some((x) => !x.startsWith("../") && fs.type(x) === "file");
        if (!found) at("index.md", row.line, `Open spec questions row ${key(row).slice(0, 60)}: decided (…) names ${p}, which does not exist from the repo root or ${folder}/`);
      }
    }
    // C4 (b): the spec's amendment answers a row (`answers: <record> SQn`, or an `Amendment <date>` note citing the record and SQn) that is still sent to grill.
    const grill = sqRows.filter((x) => bareGrill(status(x)) || ownerGrill(status(x)));
    if (grill.length) {
      const spec = specOf(fs, folder, index);
      if (!spec) advise("index.md", 0, `rule (b) skipped: the spec named on the index's \`Spec:\` line cannot be read, so amendment answers to sent to grill rows are not checked`);
      else {
        const answered = amendmentAnswers(spec.text, verify);
        for (const row of grill) {
          const hit = answered.get(key(row).toLowerCase());
          if (hit) at("index.md", row.line, `Open spec questions row ${key(row)} is still "${status(row)}", but ${spec.path}:${hit} answers it in a spec amendment; write decided (spec amendment <date> Qn) in the same change as the amendment`);
        }
      }
    }
    // C4 (a): every implementing row ticked with sent to grill rows left: the spec close-out is due (advisory).
    if (implDone) {
      const bare = sqRows.filter((x) => bareGrill(status(x))).length;
      const owner = sqRows.filter((x) => ownerGrill(status(x))).length;
      if (bare) advise("index.md", sq.line, `${bare} sent to grill row(s) await spec close-out: one grill amendment answers them, a delegate by each row's Recommended answer (break-down's spec-close-out.md)`);
      if (owner) advise("index.md", sq.line, `${owner} sent to grill (owner: …) row(s) wait for the Decision owner`);
    }
    // Owner review (advisory): rows decided as advisory owner reviews are listed there; pending items are reported.
    const or = section(index, "Owner review (advisory)");
    const orKeys = new Set();
    const orItems = (or?.body ?? []).map((l, k) => ({ l: l.trim(), line: or.offset + k + 1 })).filter((x) => /^[-*]\s/.test(x.l));
    for (const it of orItems) for (const t of sqTokens(it.l.split(/:\s/)[0], verify, [])) if (t.kind === "item") t.keys.forEach((x) => orKeys.add(x.toLowerCase()));
    for (const row of sqRows.filter((x) => ADVISORY_STATUS.test(status(x)) && !orKeys.has(key(x).toLowerCase()))) {
      advise("index.md", row.line, `Open spec questions row ${key(row)} is decided as an advisory owner review, but \`## Owner review (advisory)\` has no item for it`);
    }
    for (const row of sqRows.filter((x) => /^decided \(advisory\b/.test(status(x)) && !ADVISORY_STATUS.test(status(x)))) {
      at("index.md", row.line, `Open spec questions row ${key(row)}: status "${status(row)}" must be exactly decided (advisory: owner review, <YYYY-MM-DD>)`);
    }
    const pending = orItems.filter((x) => /status:\s*pending\b/i.test(x.l)).length;
    if (pending) advise("index.md", or.line, `Owner review (advisory) has ${pending} pending item(s) for the Decision owner`);
  }
  for (const r of rows) {
    const text = r.file ? fs.read(`${folder}/${r.file}`) : null;
    if (text === null) continue;
    const oqs = new Set();
    // An answer is a "Spec OQn ... decided" marker (up to the next . or ;, not "not decided"), or a User decision line naming spec OQn.
    for (const l of section(text, "Record")?.body ?? []) {
      const decision = /^\s*(?:[-*]\s+)?User decision:/.test(l);
      // Each marker's text runs to the next marker or sentence end; a marker followed only by "and" or "," shares the next one's.
      const marks = [...l.matchAll(/\bspec\s+OQ(\d+)\b([^.;]*?)(?=\bspec\s+OQ\d|[.;]|$)/gi)].map((m) => ({ id: m[1], said: m[2] }));
      let next = false;
      for (let k = marks.length - 1; k >= 0; k--) {
        const said = marks[k].said;
        const answered = decision || (/^[\s,&]*(?:and)?[\s,&]*$/i.test(said) ? next : /\bdecided\b/i.test(said) && !/\bnot\s+(?:yet\s+)?decided\b/i.test(said));
        if (answered) oqs.add(`spec OQ${marks[k].id}`);
        next = answered;
      }
    }
    for (const key of oqs) {
      const row = sqRows?.find((x) => unquote(x.cells[qCol]).toLowerCase() === key.toLowerCase());
      const cites = row && citedTickets(row.cells.join(" | ")).has(r.num) || row?.cells.some((x) => x.includes(r.file));
      if (!row) at("index.md", sq?.line ?? 0, `${r.file} answers ${key} in its Record, but Open spec questions has no \`${key}\` row; add it citing ticket ${r.num}`);
      else if (!cites) at("index.md", row.line, `${r.file} answers ${key} in its Record, but the \`${key}\` row does not cite ticket ${r.num}`);
    }
  }

  // C3 --head: only record commits may follow the newest verified candidate(s) in head's history
  if (range) {
    const full = new Map();
    let withRecords = 0;
    for (const r of rows.filter((x) => !x.review)) {
      if (verify.some((v) => v.num === r.num && v.ticket === r.file && v.mode === "verification")) withRecords++;
      const c = applicable.get(r.num)?.candidate;
      if (c) full.set(c, [...(full.get(c) ?? []), r.num]);
    }
    if (withRecords && !full.size) at("index.md", 0, `--head ${range.label}: no verified candidate of this folder is in its history, so nothing after a candidate can be checked`);
    const inHead = [...full.keys()];
    const newest = inHead.filter((x) => !inHead.some((y) => y !== x && anc(x, y)));
    const prefix = `${posix.normalize(folder).replace(/\/+$/, "")}/`;
    // A feedback record beside the spec folder may get its Fixed: line in the record commit (feedback skill).
    const feedbackRecord = (p) => posix.dirname(p) === posix.dirname(prefix.slice(0, -1)) && /^\d{8}-feedback(?:-\d+)?\.md$/.test(posix.basename(p));
    for (const c of newest) {
      const bad = new Map();
      for (const line of range.git(["rev-list", "--parents", `${c}..${range.head}`]).split("\n").filter(Boolean)) {
        const [commit, ...parents] = line.split(" ");
        // A merge is compared with its candidate-side parent, so code from the other side or a conflict resolution shows.
        const base = parents.length > 1 ? (parents.find((p) => p === c || anc(c, p)) ?? parents[0]) : parents[0];
        const names = range.git(["diff-tree", "-r", "-z", "--no-renames", "--name-only", "--no-commit-id", ...(base ? [base, commit] : ["--root", commit])]).split("\0").filter(Boolean);
        const fl = names.filter((p) => !p.startsWith(prefix) && !feedbackRecord(p));
        if (fl.length) bad.set(commit, fl);
      }
      for (const [k, fl] of bad) at("index.md", 0, `--head ${range.label}: commit ${k.slice(0, 12)} after ticket ${full.get(c).join(", ")}'s verified candidate ${c.slice(0, 12)} changes ${fl.slice(0, 3).join(", ")}${fl.length > 3 ? ` and ${fl.length - 3} more` : ""}, outside ${prefix}; only record commits (this folder, or a feedback record beside it) may follow the candidate, so rerun verify on the new candidate`);
    }
  }
  return { problems: P, advisories: A };
}

// A closed folder carries one `Frozen: <YYYY-MM-DD>` line in its index, added after its last implementing row
// is ticked; the check then reports it and never reads it again, so later check upgrades cannot break it.
function frozenOf(index) {
  const lines = [...index.matchAll(/^Frozen:[ \t]*(.*?)[ \t]*$/gm)].map((m) => m[1]);
  if (!lines.length) return null;
  if (lines.length > 1) return { problem: `has ${lines.length} \`Frozen:\` lines; keep exactly one` };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lines[0]) || !validTime(`${lines[0]} 00:00`)) return { problem: `\`Frozen: ${lines[0]}\` is not \`Frozen: <YYYY-MM-DD>\`` };
  const rows = [...index.matchAll(/^\|\s*(\d{2})\s*\|.*\|\s*\[ \]\s*\|?\s*$/gm)].map((m) => m[1]);
  if (rows.length) return { problem: `is Frozen, but implementing row(s) ${rows.join(", ")} are unticked; freeze a folder only once its last implementing row is ticked` };
  return { date: lines[0] };
}

function taskRecordsPointer(agents) {
  const lines = (agents ?? "").split("\n");
  const i = lines.findIndex((l) => /^###\s+Task records\s*$/i.test(l.trim()));
  if (i < 0) return null;
  for (let j = i + 1; j < lines.length && !lines[j].startsWith("#"); j++) {
    const m = lines[j].match(/`([^`]+)`/) || lines[j].match(/^\s*([^\s,]+)/);
    if (!m) continue;
    const keep = [];
    for (const p of m[1].replace(/[:;,.]+$/, "").split("/")) { if (/[<>]|YYYY|slug|NN|\.md$/.test(p)) break; keep.push(p); }
    return keep.length ? keep.join("/") : null;
  }
  return null;
}

function main() {
  const o = parseArgs(process.argv.slice(2));
  const fs = makeFs(o.repo, o.rev);
  const agents = fs.read("AGENTS.md");
  const raw = o.records ?? taskRecordsPointer(agents) ?? "";
  const root = raw && posix.normalize(raw).replace(/\/+$/, "");
  if (!root || /^none$/i.test(root)) throw new UsageError("no task-record folder: pass --records, or set the AGENTS.md Task records pointer");
  if (fs.type(root) !== "dir") throw new UsageError(`${root} is not a folder${o.rev ? ` at ${o.rev}` : ""}`);
  const folders = fs.type(`${root}/index.md`) === "file" ? [root]
    : fs.list(root).filter((e) => e.dir && fs.type(`${root}/${e.name}/index.md`) === "file").map((e) => `${root}/${e.name}`);
  if (!folders.length) throw new UsageError(`no index.md in ${root} or its subfolders`);
  const ids = identities(agents);
  let range = null;
  if (o.head) {
    const git = (args) => execFileSync("git", ["-C", o.repo, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26 });
    let head;
    try { head = git(["rev-parse", "--verify", "--quiet", `${o.head}^{commit}`]).trim(); } catch { throw new UsageError(`--head revision ${o.head} not found in ${o.repo}`); }
    range = { git, head, label: `${o.head} (${head.slice(0, 12)})` };
  }
  // Only folders written in the current record format are checked; older ones are reported as legacy.
  const current = [];
  const problems = [];
  let frozen = 0;
  for (const f of folders) {
    const index = fs.read(`${f}/index.md`) ?? "";
    const formats = [...index.matchAll(/^Record format:[ \t]*(\S*)[ \t]*$/gm)].map((m) => m[1]);
    const fz = frozenOf(index);
    if (formats.length > 1) problems.push(`${f}/index.md: has ${formats.length} \`Record format:\` lines; keep exactly one`);
    else if (fz?.problem) problems.push(`${f}/index.md: ${fz.problem}`);
    else if (fz) { frozen++; console.log(`frozen, not checked: ${f} (Frozen: ${fz.date})`); }
    else if (formats[0] === RECORD_FORMAT) current.push(f);
    else if (formats.length && !(/^\d+$/.test(formats[0]) && Number(formats[0]) < Number(RECORD_FORMAT))) problems.push(`${f}/index.md: Record format "${formats[0]}" is not one this check knows; write \`Record format: ${RECORD_FORMAT}\``);
    else console.log(`legacy, not checked: ${f} (${formats.length ? `Record format: ${formats[0]}` : "no \`Record format:\` line"}; this check reads Record format ${RECORD_FORMAT})`);
  }
  const advisories = [];
  for (const f of current) { const r = checkFolder(fs, f, ids, range); problems.push(...r.problems); advisories.push(...r.advisories); }
  const legacy = folders.length - current.length - frozen;
  const where = `${current.length} spec folder(s) checked${legacy ? `, ${legacy} legacy not checked` : ""}${frozen ? `, ${frozen} frozen not checked` : ""}, under ${root}${fs.label ? ` at ${fs.label}` : ""}${range ? `, head ${range.label}` : ""}`;
  const advised = advisories.length ? ` (${advisories.length} advisory line(s) above; they do not fail the check)` : "";
  // Advisory lines never change the exit code.
  for (const a of advisories) console.log(`advisory: ${a}`);
  if (problems.length) {
    for (const p of problems) console.log(`error: ${p}`);
    console.log(`\ncheck-records: ${problems.length} problem(s) in ${where}${advised}. FAIL`);
    return 1;
  }
  console.log(`check-records: ${where}: records complete, every ticked row has a ready verify record or decisions covering its candidate${advised}. OK`);
  return 0;
}

try { process.exitCode = main(); }
catch (e) {
  if (e instanceof UsageError) console.error(`check-records: ${e.message}\n\n${HELP}`);
  else console.error(`check-records: read error: ${e.message}`);
  process.exitCode = 2;
}
