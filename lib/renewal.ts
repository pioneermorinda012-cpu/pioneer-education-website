/* Renewal reminders: the words, and who is due one today.
 *
 * A paid module carries an end date (lib/access.ts `until`), written when a
 * student pays online or when the teacher records a cash/UPI payment. This
 * file decides, from those dates, which students should be told today that
 * their course is ending (or has ended), and fills in the message.
 *
 * Two messages, both written by the teacher in the Teacher area (Fees tab):
 *   before  sent once, a few days before the end date (default 3 days)
 *   ended   sent once, on or after the end date (up to 7 days after, so a
 *           student whose course ended months ago is not suddenly messaged)
 * A module the teacher opened by hand has no end date and is never reminded.
 *
 * Each reminder is remembered by a key such as "before:2026-12-20", so a
 * student gets each message once per end date. Renewing gives a new end date,
 * and so a fresh pair of reminders next time.
 *
 * Pure functions, no database and no clock of their own (`now` is passed in),
 * so they can be tested: lib/renewal.test.mjs.
 */
import type { Area, AccessRow } from "@/lib/access";

export type Kind = "before" | "ended";

export type Template = { title: string; text: string };

export type RenewalSettings = {
  /** Send the reminders automatically every morning. */
  auto: boolean;
  /** How many days before the end date the first reminder goes. */
  daysBefore: number;
  before: Template;
  ended: Template;
};

/** Days after the end date during which the "ended" message may still go. */
export const ENDED_GRACE_DAYS = 7;

export const DEFAULT_SETTINGS: RenewalSettings = {
  auto: true,
  daysBefore: 3,
  before: {
    title: "Your {course} course ends {when}",
    text:
      "Hi {name}, your {course} course at Pioneer Education ends on {end_date} ({when}). " +
      "You joined us on {joined_date}. Renew now so your practice is not interrupted: {renew_link}\n" +
      "Questions? WhatsApp us on 73802 61308.",
  },
  ended: {
    title: "Your {course} course has ended",
    text:
      "Hi {name}, your {course} course at Pioneer Education ended on {end_date}. " +
      "Your results and saved writing are all kept. Renew to carry on: {renew_link}\n" +
      "Questions? WhatsApp us on 73802 61308.",
  },
};

/** The words a teacher can put in a message, and what each becomes. */
export const PLACEHOLDERS: { key: string; means: string }[] = [
  { key: "{name}", means: "student's first name" },
  { key: "{course}", means: "course that is ending, e.g. IELTS" },
  { key: "{end_date}", means: "end date, e.g. 20 December 2026" },
  { key: "{when}", means: "\"in 3 days\", \"today\", \"2 days ago\"" },
  { key: "{joined_date}", means: "date the student joined (login made)" },
  { key: "{code}", means: "student's login code" },
  { key: "{renew_link}", means: "link to the course's fee page" },
];

const DAY = 86_400_000;
const clampText = (s: unknown, max: number) => String(s ?? "").replace(/\r/g, "").slice(0, max);

/** Whatever was saved, made safe: missing parts take the default. */
export function cleanSettings(x: unknown): RenewalSettings {
  const v = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
  const t = (k: Kind): Template => {
    const g = (v[k] && typeof v[k] === "object" ? v[k] : {}) as Record<string, unknown>;
    const title = clampText(g.title, 80).trim();
    const text = clampText(g.text, 600).trim();
    return { title: title || DEFAULT_SETTINGS[k].title, text: text || DEFAULT_SETTINGS[k].text };
  };
  const d = Math.round(Number(v.daysBefore));
  return {
    auto: typeof v.auto === "boolean" ? v.auto : DEFAULT_SETTINGS.auto,
    daysBefore: Number.isFinite(d) && d >= 1 && d <= 14 ? d : DEFAULT_SETTINGS.daysBefore,
    before: t("before"),
    ended: t("ended"),
  };
}

/** Course names a student would recognise: IELTS rather than "IELTS Academic, IELTS GT". */
const COURSE: Record<Area, string> = {
  academic: "IELTS", gt: "IELTS", english: "Spoken English", pte: "PTE", german: "German", french: "French", italian: "Italian", punjabi: "Punjabi",
};
const SLUG: Record<Area, string> = {
  academic: "ielts", gt: "ielts", english: "spoken-english", pte: "pte", german: "german", french: "french", italian: "italian", punjabi: "punjabi",
};
export const courseName = (areas: Area[]) => [...new Set(areas.map((a) => COURSE[a]))].join(" and ");
export const courseSlug = (areas: Area[]) => (areas[0] ? SLUG[areas[0]] : "ielts");

/** "20 December 2026", in India time. */
export function longDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata",
  });
}

/** The calendar day in India time, as YYYY-MM-DD, for keys and day counts. */
export function istDate(t: number): string {
  return new Date(t + 5.5 * 3600_000).toISOString().slice(0, 10);
}

/** Whole calendar days (India time) from `now` to `iso`: today 0, tomorrow 1, yesterday -1. */
export function daysTo(iso: string, now: number): number {
  return Math.round((Date.parse(istDate(Date.parse(iso))) - Date.parse(istDate(now))) / DAY);
}

export function whenWords(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days > 1) return `in ${days} days`;
  if (days === -1) return "yesterday";
  return `${-days} days ago`;
}

export type Vars = {
  name: string; course: string; endIso: string; joinedIso: string; code: string; renewLink: string; now: number;
};

/** Put the student's details into the teacher's words. Unknown {words} are left as typed. */
export function fill(t: Template, v: Vars): Template {
  const first = v.name.trim().split(/\s+/)[0] || v.name;
  const map: Record<string, string> = {
    "{name}": first,
    "{course}": v.course,
    "{end_date}": v.endIso ? longDate(v.endIso) : "",
    "{when}": v.endIso ? whenWords(daysTo(v.endIso, v.now)) : "",
    "{joined_date}": v.joinedIso ? longDate(v.joinedIso) : "",
    "{code}": v.code,
    "{renew_link}": v.renewLink,
  };
  const put = (s: string) => s.replace(/\{[a-z_]+\}/g, (m) => (m in map ? map[m] : m));
  return { title: put(t.title), text: put(t.text) };
}

export type Due = {
  kind: Kind;
  /** The end date this reminder is about. */
  endIso: string;
  /** The modules that end on that date. */
  areas: Area[];
  /** What is remembered once it has been sent. */
  key: string;
};

/**
 * The reminder this student should get today, or null. At most one a day:
 * an "ended" message for a module that has run out comes first, then a
 * "before" message for the next module to run out. A key already in `sent`
 * is never sent again.
 */
export function dueFor(
  row: AccessRow | undefined, sent: string[], settings: RenewalSettings, now: number,
): Due | null {
  if (!row || !row.access.length) return null;
  const byDate = new Map<string, Area[]>();
  for (const a of row.access) {
    const iso = row.until[a];
    if (!iso || Number.isNaN(Date.parse(iso))) continue;   // opened by hand: no clock
    const day = istDate(Date.parse(iso));
    byDate.set(day, [...(byDate.get(day) ?? []), a]);
  }
  const dates = [...byDate.entries()].map(([day, areas]) => {
    // the exact instant, for the message: the earliest end on that day
    const iso = areas.map((a) => row.until[a]!).sort()[0];
    return { day, areas, iso, d: daysTo(iso, now) };
  });

  const ended = dates
    .filter((x) => x.d <= 0 && Date.parse(x.iso) <= now && x.d >= -ENDED_GRACE_DAYS)
    .sort((a, b) => b.d - a.d);
  for (const x of ended) {
    const key = `ended:${x.day}`;
    if (!sent.includes(key)) return { kind: "ended", endIso: x.iso, areas: x.areas, key };
  }

  const soon = dates
    .filter((x) => Date.parse(x.iso) > now && x.d <= settings.daysBefore)
    .sort((a, b) => a.d - b.d);
  for (const x of soon) {
    const key = `before:${x.day}`;
    if (!sent.includes(key)) return { kind: "before", endIso: x.iso, areas: x.areas, key };
  }
  return null;
}

/** For the Teacher area: which message a hand-sent reminder should start from. */
export function suggestFor(row: AccessRow | undefined, now: number): { kind: Kind; endIso: string; areas: Area[] } | null {
  if (!row) return null;
  const dated = row.access
    .filter((a) => row.until[a] && !Number.isNaN(Date.parse(row.until[a]!)))
    .map((a) => ({ a, t: Date.parse(row.until[a]!), iso: row.until[a]! }));
  if (!dated.length) return null;
  const running = dated.filter((x) => x.t > now).sort((x, y) => x.t - y.t);
  if (running.length) {
    const first = running[0];
    return { kind: "before", endIso: first.iso, areas: running.filter((x) => istDate(x.t) === istDate(first.t)).map((x) => x.a) };
  }
  const last = dated.sort((x, y) => y.t - x.t)[0];
  return { kind: "ended", endIso: last.iso, areas: dated.filter((x) => istDate(x.t) === istDate(last.t)).map((x) => x.a) };
}
