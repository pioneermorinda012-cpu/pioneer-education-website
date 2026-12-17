/**
 * Who gets a renewal reminder today, and what it says.
 *
 *   node --experimental-strip-types lib/renewal.test.mjs
 *
 * The cases that matter most: a student must get each message once, never
 * when they have no end date, and never months after their course ended.
 */
import { dueFor, fill, cleanSettings, DEFAULT_SETTINGS, daysTo, suggestFor } from "./renewal.ts";

let pass = 0, fail = 0;
const ok = (cond, what) => { cond ? pass++ : (fail++, console.log("  FAIL: " + what)); };

const S = DEFAULT_SETTINGS; // 3 days before
// 17 Dec 2026, 08:00 India time
const NOW = Date.parse("2026-12-17T02:30:00Z");
// an end date at 10:00 India time on the given day
const end = (day) => new Date(Date.parse(`${day}T04:30:00Z`)).toISOString();
const row = (until, access = Object.keys(until)) => ({ access, until, payments: [], papers: [] });

/* ---- day counting in India time ---- */
ok(daysTo(end("2026-12-17"), NOW) === 0, "same day is 0");
ok(daysTo(end("2026-12-20"), NOW) === 3, "three days ahead is 3");
ok(daysTo(end("2026-12-16"), NOW) === -1, "yesterday is -1");
// 23:30 India time on the 17th is still the 17th
ok(daysTo("2026-12-17T18:00:00Z", NOW) === 0, "late evening India time is still today");

/* ---- nothing to say ---- */
ok(dueFor(undefined, [], S, NOW) === null, "no row: nothing");
ok(dueFor(row({}, ["academic"]), [], S, NOW) === null, "opened by hand (no date): nothing");
ok(dueFor(row({ pte: end("2027-01-30") }), [], S, NOW) === null, "ends in 44 days: nothing yet");
ok(dueFor(row({ pte: end("2026-12-21") }), [], S, NOW) === null, "ends in 4 days: not yet (3-day setting)");
ok(dueFor(row({ pte: end("2026-11-01") }), [], S, NOW) === null, "ended 46 days ago: too old to message");
ok(dueFor(row({ pte: "not a date" }), [], S, NOW) === null, "unreadable date: nothing");

/* ---- ending soon ---- */
const soon = dueFor(row({ pte: end("2026-12-20") }), [], S, NOW);
ok(soon && soon.kind === "before" && soon.key === "before:2026-12-20", "ends in 3 days: 'before'");
ok(dueFor(row({ pte: end("2026-12-20") }), ["before:2026-12-20"], S, NOW) === null, "already sent: not again");
ok(dueFor(row({ pte: end("2026-12-21") }), [], { ...S, daysBefore: 7 }, NOW)?.kind === "before", "7-day setting reaches 4 days out");
const today = dueFor(row({ pte: end("2026-12-17") }), [], S, NOW);
ok(today && today.kind === "before", "ends later today: still 'before'");

/* ---- ended ---- */
const ended = dueFor(row({ pte: end("2026-12-15") }), ["before:2026-12-15"], S, NOW);
ok(ended && ended.kind === "ended" && ended.key === "ended:2026-12-15", "ended 2 days ago: 'ended'");
ok(dueFor(row({ pte: end("2026-12-15") }), ["before:2026-12-15", "ended:2026-12-15"], S, NOW) === null,
  "both sent: nothing more");
ok(dueFor(row({ pte: end("2026-12-10") }), [], S, NOW)?.kind === "ended", "ended 7 days ago: still told");

/* ---- renewing gives a fresh pair ---- */
ok(dueFor(row({ pte: end("2027-01-17") }), ["before:2026-12-17", "ended:2026-12-17"], S, Date.parse("2027-01-15T02:30:00Z"))?.key
  === "before:2027-01-17", "after renewal the new end date is reminded");

/* ---- two courses ---- */
const two = dueFor(row({ academic: end("2026-12-19"), gt: end("2026-12-19"), german: end("2027-03-01") }), [], S, NOW);
ok(two && two.areas.length === 2 && two.areas.includes("academic") && two.areas.includes("gt"),
  "modules ending the same day go in one message");
const mixed = dueFor(row({ pte: end("2026-12-16"), german: end("2026-12-19") }), [], S, NOW);
ok(mixed && mixed.kind === "ended", "an ended module is said before an ending-soon one");
ok(dueFor(row({ pte: end("2026-12-16"), german: end("2026-12-19") }), ["ended:2026-12-16"], S, NOW)?.kind === "before",
  "next day: the ending-soon one");

/* ---- the words ---- */
const msg = fill(S.before, {
  name: "Gurpreet Kaur", course: "IELTS", endIso: end("2026-12-20"), joinedIso: "2026-09-20T05:00:00Z",
  code: "PEC-101", renewLink: "https://pioneermorinda.com/courses/ielts#fees", now: NOW,
});
ok(msg.title === "Your IELTS course ends in 3 days", "title filled: " + msg.title);
ok(msg.text.startsWith("Hi Gurpreet,"), "first name only");
ok(msg.text.includes("20 December 2026"), "end date written out");
ok(msg.text.includes("20 September 2026"), "joined date written out");
ok(msg.text.includes("https://pioneermorinda.com/courses/ielts#fees"), "renew link");
ok(!/\{[a-z_]+\}/.test(msg.title + msg.text), "no {word} left over");
ok(fill({ title: "{nonsense}", text: "x" }, { name: "A", course: "", endIso: "", joinedIso: "", code: "", renewLink: "", now: NOW }).title === "{nonsense}",
  "an unknown {word} is left as typed");

/* ---- what the teacher saves ---- */
const c = cleanSettings({ auto: false, daysBefore: 99, before: { title: "", text: "Mine" } });
ok(c.auto === false, "auto off kept");
ok(c.daysBefore === 3, "silly days-before falls back to 3");
ok(c.before.text === "Mine" && c.before.title === DEFAULT_SETTINGS.before.title, "empty title falls back, text kept");
ok(c.ended.text === DEFAULT_SETTINGS.ended.text, "missing message falls back");
ok(cleanSettings(null).auto === true, "nothing saved: defaults");
ok(cleanSettings({ before: { text: "x".repeat(5000) } }).before.text.length === 600, "long text is cut");

/* ---- the teacher's hand-sent box ---- */
ok(suggestFor(row({ pte: end("2026-12-20") }), NOW)?.kind === "before", "suggest: running → before");
ok(suggestFor(row({ pte: end("2026-12-01") }), NOW)?.kind === "ended", "suggest: all ended → ended");
ok(suggestFor(row({}, ["pte"]), NOW) === null, "suggest: no date → own message");

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
