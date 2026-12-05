/* Fail CI if a pull request changes, removes, renames or deletes an existing
 * test, unless Matt has approved it with the `test-edit-approved` label
 * .
 *
 *   node scripts/check-test-edits.mjs [base-ref]     (default origin/main)
 *   TEST_EDIT_APPROVED=true   Matt has just added the label (set by the workflow)
 *
 * New files and new lines in existing tests always pass: CLAUDE.md asks for
 * new tests, and only forbids editing, weakening or deleting old ones. This
 * runs on the diff, so it sees a change however it was written: by an
 * editor, a script, or a person.
 *
 * It reads git's machine output (--numstat and --name-status, NUL separated,
 * with diff drivers and binary detection off), so file names and file
 * contents can't be mistaken for diff structure.
 *
 * The rule itself is in checkTestEdits(), which the unit test drives without
 * git. */
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/** Protected files: everything under tests/, any *.test.* file, and the
    guard itself, so a PR can't switch the check off unnoticed. */
export function isTestFile(path) {
  return path.startsWith("tests/") || /\.test\.(ts|tsx|js|mjs|sh)$/.test(path) ||
    path === "scripts/check-test-edits.mjs" || path === ".github/workflows/test-guard.yml" ||
    path === ".gitattributes";
}

/* changes: [{ status: "A"|"M"|"D"|"R"|"C"|"T", path, from?, removed }], where
   removed is the number of lines taken out (from --numstat). Returns one
   problem per protected file. */
export function checkTestEdits(changes, approved = false) {
  if (approved) return [];
  const problems = [];
  for (const c of changes) {
    const old = c.from ?? c.path;
    if (c.path === ".gitattributes" && c.status !== "D") { problems.push(".gitattributes: changed, which can hide diffs from this check."); continue; }
    if (c.status === "A" || c.status === "C") continue;          // new files are fine
    if (!isTestFile(old) && !isTestFile(c.path)) continue;
    if (c.status === "D") problems.push(`${old}: deleted.`);
    else if (c.status === "R") problems.push(`${old}: renamed to ${c.path}, so the runner no longer finds it.`);
    else if (c.binary) problems.push(`${c.path}: changed, and git can't show the lines (binary, or diff turned off).`);
    else if (c.removed > 0) problems.push(`${c.path}: ${c.removed} existing line${c.removed === 1 ? "" : "s"} changed or removed.`);
    else if (c.status === "T" || c.modeOnly) problems.push(`${c.path}: file type or mode changed.`);
  }
  return problems.map((p) => p + " Existing tests aren't changed without Matt's sign-off: add a new check instead, or ask Matt to add the test-edit-approved label.");
}

/* Reads the PR's changes from git. Exported for the unit test of the parser. */
export function parseGit(nameStatusZ, numstatZ) {
  const removed = new Map();
  const n = numstatZ.split("\0");
  for (let i = 0; i < n.length; i++) {
    if (!n[i]) continue;
    const [add, del, path] = n[i].split("\t");
    let p = path;
    if (p === "") { i += 2; p = n[i]; }                             // rename: "\0old\0new"
    /* "-" means git won't count lines: a binary file, or one with diff
       turned off in .gitattributes. Either way it changed. */
    removed.set(p, { added: add === "-" ? 0 : +add, removed: del === "-" ? 0 : +del, binary: add === "-" });
  }
  const out = [];
  const s = nameStatusZ.split("\0");
  for (let i = 0; i < s.length; i++) {
    if (!s[i]) continue;
    const status = s[i][0];
    if (status === "R" || status === "C") {
      const from = s[++i], path = s[++i];
      out.push({ status, from, path, removed: removed.get(path)?.removed ?? 0, binary: !!removed.get(path)?.binary });
    } else {
      const path = s[++i];
      const st = removed.get(path) ?? { added: 0, removed: 0, binary: false };
      out.push({ status, path, removed: st.removed, binary: st.binary,
        modeOnly: status === "M" && !st.binary && st.added === 0 && st.removed === 0 });
    }
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const base = process.argv[2] ?? "origin/main";
  if (base.startsWith("-")) { console.error("Test edit check: bad base ref."); process.exit(2); }
  const approved = process.env.TEST_EDIT_APPROVED === "true";
  const git = (...args) => execFileSync("git", ["-c", "core.quotePath=false", "diff", "-z", "-M", "--text",
    "--no-ext-diff", "--no-textconv", ...args, `${base}...HEAD`], { encoding: "utf8", maxBuffer: 64 << 20 });
  const problems = checkTestEdits(parseGit(git("--name-status"), git("--numstat")));
  if (problems.length && approved) {
    console.log("Existing tests changed, approved by Matt's test-edit-approved label:\n" + problems.map((p) => "  - " + p).join("\n"));
  } else if (problems.length) {
    console.error("Test edit check failed:\n" + problems.map((p) => "  - " + p).join("\n"));
    process.exit(1);
  } else {
    console.log(`Test edit check passed: no existing test changed (compared with ${base}).`);
  }
}
