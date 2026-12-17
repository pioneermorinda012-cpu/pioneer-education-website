/* SERVER ONLY. Renewal reminders: saving the teacher's messages, remembering
 * what was sent, and sending (email + phone notification).
 *
 * The teacher's messages live in a small `site_settings` table
 * (supabase/2026-12-renewal-reminders.sql). Until that has been run, the
 * default messages in lib/renewal.ts are used and saving shows how to set it
 * up.
 *
 * What was sent to each student is kept in the `attempts` table like the
 * other per-student settings: skill "X-remind", test_id "remind", and in
 * `answers` the keys already sent plus a short log for the Teacher area.
 */
import { listStudents, type Student } from "@/lib/students";
import { allAccess, type Area } from "@/lib/access";
import { esc, letter, mailReady, sendMail, siteUrl } from "@/lib/mail";
import { allSubs, pushReady, sendEach } from "@/lib/push";
import {
  cleanSettings, courseName, courseSlug, DEFAULT_SETTINGS, dueFor, fill,
  type Kind, type RenewalSettings, type Template,
} from "@/lib/renewal";

const BASE = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const SKILL = "X-remind";

async function rest(path: string, init: RequestInit = {}) {
  if (!BASE || !KEY) throw new Error("Supabase is not configured");
  const res = await fetch(`${BASE}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const missingTable = (e: unknown) => /site_settings/.test(String((e as Error).message)) &&
  /exist|relation|schema|42P01|PGRST205/i.test(String((e as Error).message));

export const SETUP_HINT =
  "To save your own messages, run supabase/2026-12-renewal-reminders.sql once in Supabase → SQL editor. " +
  "Until then the standard messages are used.";

/* ---------- the teacher's messages ---------- */

export async function getSettings(): Promise<{ settings: RenewalSettings; tableMissing: boolean }> {
  try {
    const rows = (await rest("site_settings?select=value&key=eq.renewal&limit=1")) as { value: unknown }[] | null;
    return { settings: cleanSettings(Array.isArray(rows) && rows[0] ? rows[0].value : null), tableMissing: false };
  } catch (e) {
    if (missingTable(e)) return { settings: DEFAULT_SETTINGS, tableMissing: true };
    throw e;
  }
}

export async function saveSettings(s: RenewalSettings): Promise<void> {
  try {
    await rest("site_settings?on_conflict=key", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ key: "renewal", value: cleanSettings(s), updated_at: new Date().toISOString() }),
    });
  } catch (e) {
    if (missingTable(e)) throw new Error(SETUP_HINT);
    throw e;
  }
}

/* ---------- what each student was sent ---------- */

export type LogEntry = { at: string; kind: Kind | "custom"; title: string; via: string[]; by: "auto" | "teacher" };
export type SentRow = { sent: string[]; log: LogEntry[] };

function parseSent(x: unknown): SentRow {
  const a = (x && typeof x === "object" ? x : {}) as { sent?: unknown; log?: unknown };
  const sent = Array.isArray(a.sent) ? a.sent.filter((k): k is string => typeof k === "string").slice(-40) : [];
  const log = Array.isArray(a.log) ? (a.log as LogEntry[]).filter((l) => l && typeof l.at === "string").slice(-20) : [];
  return { sent, log };
}

export async function allSent(): Promise<Record<string, SentRow>> {
  const rows = (await rest(`attempts?select=student_id,answers&skill=eq.${SKILL}&limit=5000`)) as
    { student_id: string; answers: unknown }[] | null;
  const out: Record<string, SentRow> = {};
  for (const r of Array.isArray(rows) ? rows : []) out[r.student_id] = parseSent(r.answers);
  return out;
}

async function remember(studentId: string, before: SentRow | undefined, key: string | null, entry: LogEntry) {
  const now = before ?? { sent: [], log: [] };
  const answers = {
    sent: key && !now.sent.includes(key) ? [...now.sent, key].slice(-40) : now.sent,
    log: [...now.log, entry].slice(-20),
  };
  if (before) {
    await rest(`attempts?student_id=eq.${encodeURIComponent(studentId)}&skill=eq.${SKILL}`, {
      method: "PATCH", body: JSON.stringify({ answers, submitted_at: entry.at }),
    });
    return;
  }
  await rest("attempts", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      student_id: studentId, test_id: "remind", skill: SKILL,
      raw_score: 0, total: 0, band: 0, answers, per_question: [], seconds_used: null,
    }),
  });
}

/* ---------- sending ---------- */

/** The teacher's words with this student's details put in. */
export function messageFor(
  st: Pick<Student, "full_name" | "code" | "created_at">, t: Template, endIso: string,
  areas: Area[], now = Date.now(),
): Template {
  return fill(t, {
    name: st.full_name, course: courseName(areas) || "your", endIso, joinedIso: st.created_at,
    code: st.code, renewLink: `${siteUrl()}/courses/${courseSlug(areas)}#fees`, now,
  });
}

const paragraphs = (text: string) =>
  text.split(/\n+/).map((p) => `<p>${esc(p).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>')}</p>`).join("");

/**
 * Email (if the student gave one) and a phone notification (if they turned
 * reminders on). Returns how it reached them: [], ["email"], ["phone"] or both.
 */
export async function deliver(
  st: Pick<Student, "id" | "email">, msg: Template, opts: { email: boolean; push: boolean; url?: string },
  subs?: Awaited<ReturnType<typeof allSubs>>,
): Promise<{ via: string[]; problems: string[] }> {
  const via: string[] = [], problems: string[] = [];
  if (opts.email && st.email) {
    if (!mailReady()) problems.push("email is not set up");
    else {
      try {
        await sendMail(st.email, msg.title, letter(esc(msg.title), paragraphs(msg.text)), msg.text);
        via.push("email");
      } catch (e) { problems.push("email: " + String((e as Error).message).slice(0, 120)); }
    }
  }
  if (opts.push && pushReady()) {
    try {
      const mine = (subs ?? (await allSubs())).filter((s) => s.student_id === st.id);
      if (mine.length) {
        const r = await sendEach(mine, () => ({
          title: msg.title.slice(0, 80), body: msg.text.replace(/\s*https?:\/\/\S+/g, "").slice(0, 180),
          url: opts.url || "/practice", tag: "pioneer-renewal",
        }));
        if (r.sent) via.push("phone");
      }
    } catch (e) { problems.push("notification: " + String((e as Error).message).slice(0, 120)); }
  }
  return { via, problems };
}

/** The teacher pressed "Send" on one student's reminder. */
export async function sendByTeacher(
  studentId: string, msg: Template, kind: Kind | "custom", opts: { email: boolean; push: boolean; url?: string },
): Promise<{ via: string[]; problems: string[] }> {
  const st = (await listStudents()).find((s) => s.id === studentId);
  if (!st) throw new Error("That student no longer exists.");
  const r = await deliver(st, msg, opts);
  const before = (await allSent())[studentId];
  await remember(studentId, before, null, {
    at: new Date().toISOString(), kind, title: msg.title.slice(0, 80), via: r.via, by: "teacher",
  });
  return r;
}

export type DailyResult = {
  checked: number; reminded: { name: string; code: string; kind: Kind; via: string[]; phone?: string | null }[];
  off?: boolean; tableMissing?: boolean;
};

/**
 * The morning run (app/api/cron/reminders): everyone whose course ends within
 * the teacher's "days before", or ended in the last week, gets the matching
 * message once. A student with no email and no notifications cannot be
 * reached automatically; they are still remembered, so they appear in the
 * owner's summary each time rather than being retried every morning.
 */
export async function runDaily(now = Date.now()): Promise<DailyResult> {
  const { settings, tableMissing } = await getSettings();
  if (!settings.auto) return { checked: 0, reminded: [], off: true, tableMissing };
  const [students, access, sent, subs] = await Promise.all([
    listStudents(), allAccess(), allSent(), pushReady() ? allSubs() : Promise.resolve([]),
  ]);
  const out: DailyResult = { checked: 0, reminded: [], tableMissing };
  for (const st of students) {
    if (!st.active) continue;
    out.checked++;
    const due = dueFor(access[st.id], sent[st.id]?.sent ?? [], settings, now);
    if (!due) continue;
    const msg = messageFor(st, settings[due.kind], due.endIso, due.areas, now);
    const r = await deliver(st, msg, { email: true, push: true, url: `/courses/${courseSlug(due.areas)}#fees` }, subs);
    await remember(st.id, sent[st.id], due.key, {
      at: new Date(now).toISOString(), kind: due.kind, title: msg.title.slice(0, 80), via: r.via, by: "auto",
    });
    out.reminded.push({ name: st.full_name, code: st.code, kind: due.kind, via: r.via, phone: st.phone });
  }
  return out;
}
