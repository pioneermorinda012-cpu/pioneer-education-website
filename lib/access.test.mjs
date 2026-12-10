/**
 * Who may open which paper.
 *
 *   node --experimental-strip-types lib/access.test.mjs
 *
 * This is a boundary, not a convenience: the whole point of LOCKED_SETS is
 * that a paper stays shut until the teacher opens it, so the cases that
 * matter most here are the ones that must FAIL.
 */
import { allowsPaper, isLockedSet, cleanPapers, LOCKED_SETS } from "./access.ts";

let pass = 0, fail = 0;
const ok = (cond, what) => { cond ? pass++ : (fail++, console.log("  FAIL: " + what)); };

const BC = { id: "bcr1", skill: "AR", set: "Pioneer BC" };
const BC2 = { id: "bcr2", skill: "AR", set: "Pioneer BC" };
const OPEN = { id: "ar-c1", skill: "AR", set: "Cambridge 17" };
const GT = { id: "gt1r1", skill: "GR", set: "Cambridge 17" };

const student = (extra) => ({ role: "student", ...extra });

/* ---- the set itself ---- */
ok(isLockedSet("Pioneer BC"), "Pioneer BC is locked");
ok(!isLockedSet("Cambridge 17"), "Cambridge 17 is not locked");
ok(LOCKED_SETS.includes("Pioneer BC"), "LOCKED_SETS names the BC set");

/* ---- an ordinary paper behaves exactly as before ---- */
ok(allowsPaper(student({ access: ["academic"] }), OPEN), "academic student opens an Academic paper");
ok(!allowsPaper(student({ access: ["gt"] }), OPEN), "GT student does not open an Academic paper");
ok(allowsPaper(student({ access: ["gt"] }), GT), "GT student opens a GT paper");
ok(allowsPaper(student({}), OPEN), "student with no settings row still opens ordinary papers");

/* ---- a locked paper is shut by default ---- */
ok(!allowsPaper(student({ access: ["academic"] }), BC),
   "academic student with no released papers CANNOT open a BC paper");
ok(!allowsPaper(student({ access: ["academic"], papers: [] }), BC),
   "an empty released list CANNOT open a BC paper");
ok(!allowsPaper(student({}), BC),
   "a student with NO settings row at all CANNOT open a BC paper (opposite default from modules)");
ok(!allowsPaper(student({ access: ["academic"], papers: ["bcr2"] }), BC),
   "being given bcr2 does not open bcr1");

/* ---- and opens for exactly the paper that was released ---- */
ok(allowsPaper(student({ access: ["academic"], papers: ["bcr1"] }), BC),
   "released bcr1 opens bcr1");
ok(allowsPaper(student({ access: ["academic"], papers: ["bcr1", "bcr2"] }), BC2),
   "released bcr2 opens bcr2");
ok(!allowsPaper(student({ access: ["gt"], papers: ["bcr1"] }), BC),
   "a released paper still needs the module: GT student cannot open an Academic BC paper");

/* ---- teachers and nobody ---- */
ok(allowsPaper({ role: "teacher" }, BC), "teacher opens a locked paper");
ok(allowsPaper({ role: "teacher", access: ["gt"] }, BC), "teacher is not held back by modules");
ok(!allowsPaper(null, OPEN), "no session opens nothing");
ok(!allowsPaper(undefined, BC), "no session opens no locked paper");

/* ---- what comes out of the database is not trusted ---- */
ok(cleanPapers(["bcr1", "bcr1", "bcr2"]).length === 2, "repeats dropped");
ok(cleanPapers(["bcr1", 7, null, {}, "BAD ID", "../x"]).join() === "bcr1",
   "only plain lowercase ids survive");
ok(cleanPapers(undefined).length === 0, "missing list reads as empty");
ok(cleanPapers("bcr1").length === 0, "a bare string is not a list");
ok(!allowsPaper(student({ access: ["academic"], papers: "bcr1" }), BC),
   "a papers field that is not an array cannot open a paper");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
