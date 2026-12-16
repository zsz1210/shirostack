#!/usr/bin/env node
// Checks skill folders (a folder holding SKILL.md). Node built-ins only.
// Errors fail the run; warnings fail it only with --strict. Run with --help.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HELP = `Usage: node check-skill.mjs [options] [path ...]

Each path is a skill folder (holds SKILL.md), a SKILL.md file, or a folder of
skill folders. With no path, checks the skills/ folder this script lives in.

Errors (exit 1):
  - no frontmatter, or missing/empty name or description
  - name differs from the folder name
  - a relative markdown link or a references/... path to a file that does not exist
  - a link into a sibling skill folder that does not exist

Warnings (exit 0, or exit 1 with --strict):
  - description over the byte budget
  - a denylisted tool name in SKILL.md, root-level .md files, or references/
  - body (after frontmatter) over the line threshold
  - a .md file under references/ over the reference line threshold

Options (flag, then environment variable, then default):
  --strict                         treat warnings as failures
  --max-description-bytes N        SKILL_CHECK_MAX_DESCRIPTION_BYTES       300
  --max-user-description-bytes N   SKILL_CHECK_MAX_USER_DESCRIPTION_BYTES  none
        budget for skills with disable-model-invocation: true (none = exempt)
  --max-body-lines N               SKILL_CHECK_MAX_BODY_LINES              60
  --max-reference-lines N          SKILL_CHECK_MAX_REFERENCE_LINES         40
        line limit for each .md file under references/
  --deny a,b,c                     SKILL_CHECK_DENY                        workkeel
        case-insensitive whole-word tool names; replaces the default list
  -h, --help                       show this help

Exit codes: 0 pass, 1 check failed, 2 usage error.`;

class UsageError extends Error {}

function parseArgs(argv, env) {
  const opts = {
    strict: false,
    maxDescriptionBytes: env.SKILL_CHECK_MAX_DESCRIPTION_BYTES ?? "300",
    maxUserDescriptionBytes: env.SKILL_CHECK_MAX_USER_DESCRIPTION_BYTES ?? "none",
    maxBodyLines: env.SKILL_CHECK_MAX_BODY_LINES ?? "60",
    maxReferenceLines: env.SKILL_CHECK_MAX_REFERENCE_LINES ?? "40",
    deny: env.SKILL_CHECK_DENY ?? "workkeel",
    paths: [],
    help: false,
  };
  const valued = {
    "--max-description-bytes": "maxDescriptionBytes",
    "--max-user-description-bytes": "maxUserDescriptionBytes",
    "--max-body-lines": "maxBodyLines",
    "--max-reference-lines": "maxReferenceLines",
    "--deny": "deny",
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const [flag, inline] = arg.startsWith("--") && arg.includes("=") ? [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)] : [arg, undefined];
    if (flag === "--strict") opts.strict = true;
    else if (flag === "-h" || flag === "--help") opts.help = true;
    else if (flag in valued) {
      const value = inline ?? argv[++i];
      if (value === undefined) throw new UsageError(`${flag} needs a value`);
      opts[valued[flag]] = value;
    } else if (flag.startsWith("-")) throw new UsageError(`unknown option ${flag}`);
    else opts.paths.push(arg);
  }
  const toInt = (name, value, allowNone) => {
    if (allowNone && value === "none") return Infinity;
    if (!/^\d+$/.test(String(value))) throw new UsageError(`${name} must be a whole number${allowNone ? ' or "none"' : ""}, got "${value}"`);
    const n = Number(value);
    if (!Number.isSafeInteger(n)) throw new UsageError(`${name} is too large, got "${value}"`);
    return n;
  };
  opts.maxDescriptionBytes = toInt("max description bytes", opts.maxDescriptionBytes, false);
  opts.maxUserDescriptionBytes = toInt("max user description bytes", opts.maxUserDescriptionBytes, true);
  opts.maxBodyLines = toInt("max body lines", opts.maxBodyLines, false);
  opts.maxReferenceLines = toInt("max reference lines", opts.maxReferenceLines, false);
  opts.deny = String(opts.deny).split(",").map((s) => s.trim()).filter(Boolean);
  return opts;
}

// Minimal YAML frontmatter reader: top-level `key: value` pairs with plain,
// single-quoted, double-quoted, or block (| >) scalars, with `#` comments
// outside quotes. Nested keys are ignored. A value this reader cannot parse
// is left out of data and listed in problems[key] instead of being guessed at.
const COMMENT = /^\s*(?:#.*)?$/;

// Reads a quoted scalar starting at text[0]; returns { value, rest } or null.
function readQuoted(text) {
  const q = text[0];
  for (let i = 1; i < text.length; i++) {
    if (q === '"' && text[i] === "\\") {
      i++;
      continue;
    }
    if (text[i] !== q) continue;
    if (q === "'" && text[i + 1] === "'") {
      i++;
      continue;
    }
    const inner = text.slice(1, i);
    let value;
    if (q === "'") value = inner.replace(/''/g, "'");
    else {
      try {
        value = JSON.parse(`"${inner}"`);
      } catch {
        value = inner.replace(/\\(.)/g, (_, c) => ({ n: "\n", t: "\t", "0": "\0" })[c] ?? c);
      }
    }
    return { value, rest: text.slice(i + 1) };
  }
  return null;
}

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  if (!match) return null;
  const data = {};
  const problems = {};
  const lines = match[1].split(/\r?\n/);
  const isContinuation = (line) => line !== undefined && (/^\s+\S/.test(line) || line.trim() === "");
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^([A-Za-z0-9_-]+):(?:\s+(.*))?$/);
    if (!kv) continue;
    const key = kv[1];
    delete problems[key];
    const raw = (kv[2] ?? "").trim();
    const cont = [];
    while (isContinuation(lines[i + 1])) cont.push(lines[++i].trim());
    while (cont.length && cont[cont.length - 1] === "") cont.pop();
    let value;
    const block = raw.match(/^([|>])[1-9]?[+-]?[1-9]?(\s.*)?$/);
    if (block && COMMENT.test(block[2] ?? "")) {
      // Block scalar: the header may carry a comment; the content is literal.
      value = block[1] === "|" ? cont.join("\n") : cont.join(" ").replace(/\s+/g, " ").trim();
    } else if (raw.startsWith('"') || raw.startsWith("'")) {
      const q = readQuoted([raw, ...cont].join(" "));
      if (!q) problems[key] = "unterminated quoted value";
      else if (!COMMENT.test(q.rest)) problems[key] = `text after the closing quote: ${q.rest.trim()}`;
      else value = q.value;
    } else if (/^[[{&*!%@`]/.test(raw)) {
      problems[key] = `YAML syntax this checker does not read (${raw[0]}); use a plain or quoted string`;
    } else {
      // Plain scalar: a comment starts at "#" that begins the value or follows whitespace.
      value = [raw, ...cont]
        .map((part) => part.replace(/(?:^|\s+)#.*$/, "").trim())
        .filter(Boolean)
        .join(" ");
    }
    data[key] = value;
  }
  const frontmatterLines = match[0].split(/\r?\n/).length - (match[0].endsWith("\n") ? 1 : 0);
  return { data, problems, body: text.slice(match[0].length), bodyStartLine: frontmatterLines + 1 };
}

// Markdown files whose links and wording belong to the skill: SKILL.md,
// other .md files at the skill root, and everything under references/.
function skillMarkdownFiles(skillDir) {
  const files = [];
  for (const entry of readdirSync(skillDir, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith(".md")) files.push(join(skillDir, entry.name));
  }
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".md")) files.push(path);
    }
  };
  const refs = join(skillDir, "references");
  if (existsSync(refs) && statSync(refs).isDirectory()) walk(refs);
  return files.sort((a, b) => (basename(a) === "SKILL.md" ? -1 : basename(b) === "SKILL.md" ? 1 : a.localeCompare(b)));
}

// Blank out fenced code blocks so example links inside them are not checked.
// A fence closes only on the same marker character, at least as long as the
// opening run, with nothing after it (so ~~~ inside ``` is content).
function stripFences(text) {
  let fence = null;
  return text
    .split("\n")
    .map((line) => {
      if (fence) {
        const close = line.match(/^\s*(`{3,}|~{3,})\s*$/);
        if (close && close[1][0] === fence[0] && close[1].length >= fence.length) fence = null;
        return "";
      }
      const open = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
      if (open && !(open[1][0] === "`" && open[2].includes("`"))) {
        fence = open[1];
        return "";
      }
      return line;
    })
    .join("\n");
}

function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

// Reads a link destination starting at text[start]: <...> or a run with
// balanced parentheses and backslash escapes. Returns { dest, end } or null.
function readDestination(text, start) {
  let i = start;
  if (text[i] === "<") {
    let dest = "";
    for (i++; i < text.length && text[i] !== "\n"; i++) {
      if (text[i] === "\\" && i + 1 < text.length) dest += text[++i];
      else if (text[i] === "<") return null;
      else if (text[i] === ">") return { dest, end: i + 1 };
      else dest += text[i];
    }
    return null;
  }
  let dest = "";
  let depth = 0;
  for (; i < text.length; i++) {
    const c = text[i];
    if (c === "\\" && i + 1 < text.length && /[!-/:-@[-`{-~]/.test(text[i + 1])) dest += text[++i];
    else if (/\s/.test(c)) break;
    else if (c === "(") {
      depth++;
      dest += c;
    } else if (c === ")") {
      if (depth === 0) break;
      depth--;
      dest += c;
    } else dest += c;
  }
  return dest && depth === 0 ? { dest, end: i } : null;
}

// Turns a link target into a local file path, or null for URLs, anchors and
// absolute paths. The query and fragment are cut off before percent-decoding,
// so %23 and %3F stay part of the file name.
function localPath(target) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("#") || target.startsWith("/")) return null;
  const path = target.split(/[?#]/)[0];
  if (!path) return null;
  return path
    .split("/")
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    })
    .join("/");
}

// Markdown links and reference definitions resolve against the file they are
// in. A bare references/... path in prose resolves against the skill folder;
// text inside a link (label or destination) is not rescanned as a bare path.
function findReferences(text) {
  const found = [];
  const scan = stripFences(text);
  const linkSpans = [];
  const add = (target, base, index) => {
    const path = localPath(target);
    if (path) found.push({ target: path, base, line: lineOf(scan, index) });
  };
  for (const m of scan.matchAll(/!?\[[^\]\n]*\]\(/g)) {
    let i = m.index + m[0].length;
    while (scan[i] === " " || scan[i] === "\t") i++;
    const d = readDestination(scan, i);
    if (!d) continue;
    const close = scan.slice(d.end).match(/^(?:\s+(?:"[^"\n]*"|'[^'\n]*'|\([^)\n]*\)))?\s*\)/);
    if (!close) continue;
    linkSpans.push([m.index, d.end + close[0].length]);
    add(d.dest, "file", m.index);
  }
  for (const m of scan.matchAll(/^[ \t]*\[[^\]\n]+\]:[ \t]*/gm)) {
    const d = readDestination(scan, m.index + m[0].length);
    if (!d) continue;
    linkSpans.push([m.index, d.end]);
    add(d.dest, "file", m.index);
  }
  const inLink = (index) => linkSpans.some(([from, to]) => index >= from && index < to);
  for (const m of scan.matchAll(/(?<![\p{L}\p{N}_./-])references\/[\p{L}\p{N}_./-]*[\p{L}\p{N}_-]/gu)) {
    if (!inLink(m.index)) add(m[0], "skill", m.index);
  }
  return found;
}

function checkSkill(skillDir, opts) {
  const errors = [];
  const warnings = [];
  const skillFile = join(skillDir, "SKILL.md");
  const text = readFileSync(skillFile, "utf8");
  const folder = basename(skillDir);
  const skillsRoot = dirname(skillDir);

  const fm = parseFrontmatter(text);
  if (!fm) {
    errors.push({ file: skillFile, msg: "no frontmatter block (--- ... --- at the top of SKILL.md)" });
  } else {
    const { data } = fm;
    for (const key of ["name", "description", "disable-model-invocation"]) {
      if (fm.problems[key]) errors.push({ file: skillFile, msg: `cannot read \`${key}\` in frontmatter: ${fm.problems[key]}` });
    }
    for (const key of ["name", "description"]) {
      if (fm.problems[key]) continue;
      if (typeof data[key] !== "string" || data[key].trim() === "") errors.push({ file: skillFile, msg: `missing or empty \`${key}\` in frontmatter` });
    }
    if (typeof data.name === "string" && data.name.trim() && data.name.trim() !== folder) {
      errors.push({ file: skillFile, msg: `name "${data.name.trim()}" differs from folder name "${folder}"` });
    }
    if (typeof data.description === "string" && data.description.trim()) {
      const userInvoked = String(data["disable-model-invocation"]).trim() === "true";
      const budget = userInvoked ? opts.maxUserDescriptionBytes : opts.maxDescriptionBytes;
      const bytes = Buffer.byteLength(data.description, "utf8");
      if (bytes > budget) {
        warnings.push({ file: skillFile, msg: `description is ${bytes} bytes, over the ${budget}-byte budget for ${userInvoked ? "user" : "model"}-invoked skills` });
      }
    }
    const bodyLines = fm.body.replace(/^(\s*\n)+/, "").replace(/\s+$/, "");
    const count = bodyLines ? bodyLines.split("\n").length : 0;
    if (count > opts.maxBodyLines) warnings.push({ file: skillFile, msg: `body is ${count} lines, over the ${opts.maxBodyLines}-line threshold` });
  }

  const refsDir = join(skillDir, "references") + sep;
  for (const file of skillMarkdownFiles(skillDir)) {
    const content = file === skillFile ? text : readFileSync(file, "utf8");
    if (file.startsWith(refsDir)) {
      // Physical lines: wc -l, plus a last line that has no newline.
      const count = content === "" ? 0 : content.split("\n").length - (content.endsWith("\n") ? 1 : 0);
      if (count > opts.maxReferenceLines) warnings.push({ file, msg: `reference file is ${count} lines, over the ${opts.maxReferenceLines}-line threshold` });
    }
    const seen = new Set();
    for (const ref of findReferences(content)) {
      const resolved = resolve(ref.base === "skill" ? skillDir : dirname(file), ref.target);
      if (seen.has(resolved)) continue;
      seen.add(resolved);
      const relToRoot = relative(skillsRoot, resolved);
      const inSkillsRoot = relToRoot && !relToRoot.startsWith("..") && !relToRoot.startsWith(sep);
      const otherSkill = inSkillsRoot ? relToRoot.split(sep)[0] : null;
      if (otherSkill && otherSkill !== folder && relToRoot.includes(sep) && !existsSync(join(skillsRoot, otherSkill, "SKILL.md"))) {
        errors.push({ file, line: ref.line, msg: `links to skill "${otherSkill}" (${ref.target}), which does not exist` });
      } else if (!existsSync(resolved)) {
        errors.push({ file, line: ref.line, msg: `referenced file does not exist: ${ref.target}` });
      }
    }
    for (const term of opts.deny) {
      const re = new RegExp(`(?<![\\w-])${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`, "gi");
      const hits = [...content.matchAll(re)];
      if (hits.length) {
        warnings.push({ file, line: lineOf(content, hits[0].index), msg: `hardcoded tool name "${term}" (${hits.length} occurrence${hits.length > 1 ? "s" : ""}); point to project config instead` });
      }
    }
  }
  return { errors, warnings };
}

function collectSkillDirs(path) {
  const abs = resolve(path);
  if (!existsSync(abs)) throw new UsageError(`no such path: ${path}`);
  if (statSync(abs).isFile()) {
    if (basename(abs) !== "SKILL.md") throw new UsageError(`not a SKILL.md file: ${path}`);
    return [dirname(abs)];
  }
  if (existsSync(join(abs, "SKILL.md"))) return [abs];
  const dirs = readdirSync(abs, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(abs, e.name, "SKILL.md")))
    .map((e) => join(abs, e.name))
    .sort();
  if (!dirs.length) throw new UsageError(`no skill folders (with SKILL.md) in ${path}`);
  return dirs;
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2), process.env);
  } catch (err) {
    if (!(err instanceof UsageError)) throw err;
    console.error(`check-skill: ${err.message}\nRun with --help for usage.`);
    return 2;
  }
  if (opts.help) {
    console.log(HELP);
    return 0;
  }
  const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
  let dirs;
  try {
    dirs = [...new Set((opts.paths.length ? opts.paths : [defaultRoot]).flatMap(collectSkillDirs))];
  } catch (err) {
    if (!(err instanceof UsageError)) throw err;
    console.error(`check-skill: ${err.message}`);
    return 2;
  }
  const show = (p) => relative(process.cwd(), p) || ".";
  let errorCount = 0;
  let warningCount = 0;
  for (const dir of dirs) {
    const { errors, warnings } = checkSkill(dir, opts);
    errorCount += errors.length;
    warningCount += warnings.length;
    const status = errors.length ? "FAIL" : warnings.length ? "WARN" : "PASS";
    console.log(`${status} ${show(dir)} (${errors.length} error${errors.length === 1 ? "" : "s"}, ${warnings.length} warning${warnings.length === 1 ? "" : "s"})`);
    for (const [level, list] of [["error", errors], ["warning", warnings]]) {
      for (const item of list) console.log(`  ${level}: ${show(item.file)}${item.line ? `:${item.line}` : ""}: ${item.msg}`);
    }
  }
  const failed = errorCount > 0 || (opts.strict && warningCount > 0);
  console.log(`\n${dirs.length} skill${dirs.length === 1 ? "" : "s"} checked: ${errorCount} error${errorCount === 1 ? "" : "s"}, ${warningCount} warning${warningCount === 1 ? "" : "s"}${opts.strict ? " (strict)" : ""}. ${failed ? "FAILED" : "OK"}`);
  return failed ? 1 : 0;
}

process.exitCode = main();
