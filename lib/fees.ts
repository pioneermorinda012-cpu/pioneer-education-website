/* Who is about to run out, and who already has.
 *
 * No new column was needed for this. A paid module already carries an end date
 * in the student's access row (lib/access.ts `until`), written by the Razorpay
 * webhook and pushed forward by `addPaidTime` when they renew. This file only
 * reads those dates and says what they mean.
 *
 * A module with no end date is one the teacher ticked by hand. That is not a
 * missing payment and must never appear as one, so it is reported separately
 * as "open".
 *
 * Pure functions, no database and no clock of their own: `now` is passed in,
 * so the same input always gives the same answer and this can be tested.
 */
import { AREAS, type Area, type AccessRow } from "@/lib/access";

/** How close to the end date counts as "due soon". */
export const DUE_SOON_DAYS = 7;

export type FeeState = "overdue" | "due" | "ok" | "open" | "none";

export type FeeStatus = {
  state: FeeState;
  /** The end date that matters: the soonest one still to come, or the most
   *  recent one that has passed when everything dated has run out. */
  date: string | null;
  /** Whole days from `now` to that date. Negative once it has passed. */
  days: number | null;
  /** Modules that have run out, and modules still running, by label. */
  expired: string[];
  running: string[];
  /** Modules the teacher opened with no end date. */
  open: string[];
};

const DAY = 86400000;
const label = (a: Area) => AREAS.find((x) => x.key === a)?.label ?? a;

/** Whole days between two instants, rounded towards the end of the day the
 *  date falls on, so a date later today reads as 0 and tomorrow as 1. */
export function daysUntil(iso: string, now: number): number {
  const end = Date.parse(iso);
  if (Number.isNaN(end)) return 0;
  return Math.floor((end - now) / DAY);
}

export function feeStatus(row: AccessRow | undefined, now = Date.now()): FeeStatus {
  const empty: FeeStatus = { state: "none", date: null, days: null, expired: [], running: [], open: [] };
  if (!row || !row.access.length) return empty;

  const dated: { a: Area; t: number; iso: string }[] = [];
  const open: string[] = [];
  for (const a of row.access) {
    const iso = row.until[a];
    const t = iso ? Date.parse(iso) : NaN;
    // No date, or a date that will not parse, is treated the same way: the
    // module is open with no clock on it. Dropping an unreadable date would
    // hide the student from every list, and guessing it had expired would
    // chase someone who has paid.
    if (!iso || Number.isNaN(t)) { open.push(label(a)); continue; }
    dated.push({ a, t, iso });
  }

  if (!dated.length) {
    // nothing is on a paid clock: either hand-opened modules, or no modules
    return { ...empty, state: open.length ? "open" : "none", open };
  }

  const expired = dated.filter((d) => d.t <= now).sort((x, y) => y.t - x.t);
  const running = dated.filter((d) => d.t > now).sort((x, y) => x.t - y.t);

  // The soonest date still to come is what the teacher needs to act on. Only
  // when nothing is running does the most recent expiry become the headline.
  const head = running[0] ?? expired[0];
  const days = daysUntil(head.iso, now);

  let state: FeeState;
  if (!running.length) state = "overdue";
  else if (days <= DUE_SOON_DAYS) state = "due";
  else state = "ok";

  return {
    state,
    date: head.iso,
    days,
    expired: expired.map((d) => label(d.a)),
    running: running.map((d) => label(d.a)),
    open,
  };
}

export type FeeLine<S> = { student: S; status: FeeStatus };

/** Everyone who needs chasing, most urgent first: longest overdue at the top,
 *  then whoever runs out soonest. Students who are fine are left out. */
export function needsAttention<S extends { id: string; active: boolean }>(
  students: S[], rows: Record<string, AccessRow | undefined>, now = Date.now(),
): FeeLine<S>[] {
  return students
    .filter((s) => s.active)
    .map((s) => ({ student: s, status: feeStatus(rows[s.id], now) }))
    .filter((l) => l.status.state === "overdue" || l.status.state === "due")
    .sort((a, b) => (a.status.days ?? 0) - (b.status.days ?? 0));
}

export function feeSummary<S extends { id: string; active: boolean }>(
  students: S[], rows: Record<string, AccessRow | undefined>, now = Date.now(),
): { overdue: number; due: number; ok: number; open: number; none: number } {
  const out = { overdue: 0, due: 0, ok: 0, open: 0, none: 0 };
  for (const s of students) {
    if (!s.active) continue;
    out[feeStatus(rows[s.id], now).state]++;
  }
  return out;
}

/** "in 3 days" / "today" / "5 days ago" — what a teacher reads at a glance. */
export function whenText(days: number | null): string {
  if (days === null) return "";
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days > 1) return `in ${days} days`;
  if (days === -1) return "yesterday";
  return `${-days} days ago`;
}
