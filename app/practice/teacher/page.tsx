"use client";

import { useCallback, useEffect, useState } from "react";
import { feeStatus, needsAttention, feeSummary, whenText } from "@/lib/fees";
import { byType } from "@/lib/qtypes";
import SkillCards from "@/components/practice/SkillCards";
import { summarise } from "@/lib/skill-summary";
import AdmissionsPanel from "@/components/practice/AdmissionsPanel";
import {
  DEFAULT_SETTINGS, fill, suggestFor, courseName, courseSlug,
  type RenewalSettings, type Kind,
} from "@/lib/renewal";

type Student = {
  id: string; code: string; full_name: string;
  batch: string | null; track: string; active: boolean; created_at: string;
  email?: string | null; phone?: string | null;
};
type Att = {
  id: string; student_id: string; test_id: string; skill: string;
  raw_score: number; total: number; band: number; submitted_at: string;
  per_question?: { n: string; correct: boolean; given: string; expected: string; type?: string }[];
};
/* the modules a login can open — the same keys as lib/access.ts */
const AREAS = [
  { key: "academic", label: "IELTS Academic" },
  { key: "gt", label: "IELTS GT" },
  { key: "english", label: "English" },
  { key: "pte", label: "PTE" },
  { key: "german", label: "German" },
  { key: "french", label: "French" },
  { key: "italian", label: "Italian" },
  { key: "punjabi", label: "Punjabi" },
] as const;
const areaLabel = (k: string) => AREAS.find((a) => a.key === k)?.label ?? k;
/* Students by course, for the filter above both student lists. A student on
   two courses counts under both; "No modules set" is a login that opens
   everything (made before modules existed). */
const GROUPS = [
  { key: "ielts", label: "IELTS", areas: ["academic", "gt"] },
  { key: "pte", label: "PTE", areas: ["pte"] },
  { key: "english", label: "English", areas: ["english"] },
  { key: "german", label: "German", areas: ["german"] },
  { key: "french", label: "French", areas: ["french"] },
  { key: "italian", label: "Italian", areas: ["italian"] },
  { key: "punjabi", label: "Punjabi", areas: ["punjabi"] },
] as const;
type Group = "all" | "none" | (typeof GROUPS)[number]["key"];

/* Which month of their course a student is in, counted from the day their
   login was made, and the day the next month starts. Made 12 Oct: on 25 Nov
   that is month 2, next month from 12 Dec. */
function courseMonth(iso: string): { n: number; next: string } {
  const start = new Date(iso), now = new Date();
  let n = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
  if (now.getDate() < start.getDate()) n -= 1;
  n = Math.max(0, n);
  const next = new Date(start); next.setMonth(start.getMonth() + n + 1);
  return { n: n + 1, next: next.toISOString() };
}

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

const SKILL_NAME: Record<string, string> = {
  AL: "Academic Listening", AR: "Academic Reading", GL: "GT Listening", GR: "GT Reading",
};

export default function TeacherPage() {
  const [state, setState] = useState<"loading" | "setup" | "locked" | "in">("loading");
  const [missing, setMissing] = useState<string[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attempts, setAttempts] = useState<Att[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [access, setAccessMap] = useState<Record<string, string[]>>({});
  /* papers the teacher hands out one at a time, and which ones exist */
  const [papers, setPapersMap] = useState<Record<string, string[]>>({});
  const [locked, setLocked] = useState<{ id: string; set: string; label: string }[]>([]);
  type WBand = {
    student_id: string; kind: string; status: string; submitted_at: string;
    teacher_band: number | null; auto_band: number | null;
  };
  const [wbands, setWbands] = useState<WBand[]>([]);
  type Check = { missing: string[]; mail: boolean; mailFrom: string; owner: string; site: string; keyMode: string };
  const [check, setCheck] = useState<Check | null>(null);
  const [mailTo, setMailTo] = useState("");
  const [mailResult, setMailResult] = useState("");
  const [weakCode, setWeakCode] = useState(false);
  type PushInfo = { ready: boolean; missing: string[]; devices?: number; students?: number; byGroup?: Record<string, number>; error?: string };
  const [push, setPush] = useState<PushInfo | null>(null);
  const [pushForm, setPushForm] = useState({ group: "all", title: "", body: "", url: "" });
  const [pushResult, setPushResult] = useState("");
  const [group, setGroup] = useState<Group>("all");
  const [q, setQ] = useState("");
  const [until, setUntilMap] = useState<Record<string, Record<string, string>>>({});
  const [editing, setEditing] =
    useState<{ id: string; areas: string[]; clear: string[]; papers: string[] } | null>(null);
  const [tab, setTab] = useState<"results" | "sent" | "writing" | "people" | "fees" | "admissions">("results");
  const [payFor, setPayFor] = useState<{ id: string; areas: string[]; months: 1 | 3 } | null>(null);
  /* renewal reminders: the teacher's messages, and the one being written now */
  type LogEntry = { at: string; kind: string; title: string; via: string[]; by: string };
  type Renewal = {
    settings: RenewalSettings; tableMissing?: boolean; setupHint?: string;
    placeholders: { key: string; means: string }[]; sent: Record<string, { sent: string[]; log: LogEntry[] }>;
    mail: boolean; push: boolean; error?: string;
  };
  const [renewal, setRenewal] = useState<Renewal | null>(null);
  const [rDraft, setRDraft] = useState<RenewalSettings | null>(null);
  const [rSaved, setRSaved] = useState("");
  const [remind, setRemind] = useState<{
    id: string; kind: Kind | "custom"; areas: string[]; title: string; text: string; email: boolean; push: boolean;
  } | null>(null);
  const [remindResult, setRemindResult] = useState("");
  type Sent = { id: string; student_id: string; submitted_at: string; title: string; score: string; name: string; code: string; batch: string | null };
  const [sent, setSent] = useState<Sent[] | null>(null);
  type Wr = {
    id: string; student_id: string; kind: string; question: string; words: number;
    status: string; auto_band: number | null; teacher_band: number | null; submitted_at: string;
    students?: { full_name?: string; code?: string; batch?: string | null } | null;
  };
  const [writings, setWritings] = useState<Wr[] | null>(null);
  const [wFilter, setWFilter] = useState<"todo" | "all">("todo");
  type AdmInfo = {
    created_at: string; course: string | null; plan: string | null; timing: string | null; qualification: string | null;
    is_minor: boolean; guardian_checked: boolean; guardian?: string | null; dob?: string | null; email?: string | null; address?: string | null;
  };
  const [open, setOpen] = useState<{ student: Student | null; attempts: Att[]; writings: Wr[]; admission?: AdmInfo | null; owner?: boolean } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const [teacherCode, setTeacherCode] = useState("");
  const [form, setForm] = useState({ code: "", full_name: "", batch: "", pin: "", access: ["academic"] as string[] });
  const [justMade, setJustMade] = useState<{ code: string; pin: string; name: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/practice/teacher", { cache: "no-store" });
    const d = await res.json().catch(() => ({}));
    if (!d.configured) { setMissing(d.missing ?? []); setState("setup"); return; }
    if (!d.authed) { setState("locked"); return; }
    setStudents(d.students ?? []);
    setAttempts(d.attempts ?? []);
    setNames(d.names ?? {});
    setAccessMap(d.access ?? {});
    setPapersMap(d.papers ?? {});
    setLocked(d.locked ?? []);
    setUntilMap(d.until ?? {});
    setWbands(d.wbands ?? []);
    setWeakCode(Boolean(d.weakCode));
    if (d.error) setErr(d.error);
    setState("in");
  }, []);

  useEffect(() => { load(); }, [load]);

  const loadWritings = useCallback(async () => {
    const res = await fetch("/api/practice/teacher?writings=1", { cache: "no-store" });
    const d = await res.json().catch(() => ({}));
    setWritings(d.writings ?? []);
    if (d.error) setErr(d.error);
  }, []);
  useEffect(() => { if (tab === "writing" && state === "in") loadWritings(); }, [tab, state, loadWritings]);

  const loadSent = useCallback(async () => {
    const res = await fetch("/api/practice/teacher?shared=1", { cache: "no-store" });
    const d = await res.json().catch(() => ({}));
    setSent(d.shared ?? []);
    if (d.error) setErr(d.error);
  }, []);
  useEffect(() => { if (tab === "sent" && state === "in") loadSent(); }, [tab, state, loadSent]);

  const loadRenewal = useCallback(async () => {
    const res = await fetch("/api/practice/teacher?renewal=1", { cache: "no-store" });
    const d = await res.json().catch(() => ({}));
    if (d.error) { setErr(d.error); return; }
    setRenewal({
      settings: d.settings ?? DEFAULT_SETTINGS, tableMissing: d.tableMissing, setupHint: d.setupHint,
      placeholders: d.placeholders ?? [], sent: d.sent ?? {}, mail: Boolean(d.mail), push: Boolean(d.push),
    });
  }, []);
  useEffect(() => { if (tab === "fees" && state === "in") loadRenewal(); }, [tab, state, loadRenewal]);
  // the message box opens at the foot of the page; bring it into view
  const remindId = remind?.id;
  useEffect(() => {
    if (remindId) document.getElementById("remind-box")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [remindId]);

  async function post(payload: Record<string, unknown>) {
    setErr(""); setBusy(true);
    const res = await fetch("/api/practice/teacher", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setErr(d.error || "Something went wrong."); return null; }
    return d;
  }

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    if (await post({ action: "login", teacherCode })) { setTeacherCode(""); load(); }
  }

  async function addStudent(e: React.FormEvent) {
    e.preventDefault();
    const made = { code: form.code.toUpperCase(), pin: form.pin, name: form.full_name };
    const d = await post({ action: "create", ...form });
    if (d) {
      setJustMade(made);
      if (d.warning) setErr(d.warning);
      setForm({ code: "", full_name: "", batch: form.batch, pin: "", access: form.access });
      load();
    }
  }

  async function runCheck() {
    setMailResult("");
    const res = await fetch("/api/practice/teacher?check=1", { cache: "no-store" });
    const d = await res.json().catch(() => ({}));
    setCheck(d);
    if (!mailTo && d.owner) setMailTo(d.owner);
  }

  async function loadPush() {
    const res = await fetch("/api/practice/teacher?push=1", { cache: "no-store" });
    setPush(await res.json().catch(() => null));
  }

  async function sendPush(e: React.FormEvent) {
    e.preventDefault();
    const n = push?.byGroup?.[pushForm.group] ?? 0;
    if (!confirm(`Send this notification to ${n} student${n === 1 ? "" : "s"}?`)) return;
    setPushResult("Sending…");
    const d = await post({ action: "push", ...pushForm });
    if (!d) { setPushResult(""); return; }
    setPushResult(`Sent to ${d.students} student${d.students === 1 ? "" : "s"} (${d.sent} device${d.sent === 1 ? "" : "s"})` +
      (d.removed ? `; ${d.removed} switched-off device${d.removed === 1 ? "" : "s"} removed` : "") +
      (d.failed ? `; ${d.failed} failed` : "") + ".");
    setPushForm({ ...pushForm, title: "", body: "" });
  }
  useEffect(() => { if (tab === "people" && state === "in" && !push) loadPush(); }, [tab, state, push]);

  async function testMail() {
    setMailResult("Sending…");
    const d = await post({ action: "testMail", to: mailTo });
    if (!d) { setMailResult(""); return; }
    setMailResult(d.ok ? `Sent to ${d.to} — check that inbox (and spam).` : `Failed: ${d.error}`);
  }

  const flip = (list: string[], k: string) =>
    list.includes(k) ? list.filter((x) => x !== k) : [...list, k];

  async function saveAccess() {
    if (!editing) return;
    if (await post({ action: "access", id: editing.id, access: editing.areas,
                     clear: editing.clear, papers: editing.papers })) {
      setEditing(null);
      load();
    }
  }

  async function openStudent(s: Student) {
    setErr("");
    const res = await fetch(`/api/practice/teacher?student=${encodeURIComponent(s.id)}`, { cache: "no-store" });
    const d = await res.json().catch(() => ({}));
    setOpen({ student: d.student ?? s, attempts: d.attempts ?? [], writings: d.writings ?? [], admission: d.admission ?? null, owner: Boolean(d.owner) });
  }

  async function toggle(s: Student) {
    if (await post({ action: "active", id: s.id, active: !s.active })) load();
  }

  async function resetPin(s: Student) {
    const pin = window.prompt(`New PIN for ${s.full_name} (4–8 digits)`);
    if (!pin) return;
    if (await post({ action: "resetPin", id: s.id, pin })) {
      setJustMade({ code: s.code, pin, name: s.full_name });
      load();
    }
  }

  if (state === "loading") return <div className="wrap"><p className="lede">Loading…</p></div>;

  if (state === "setup") {
    return (
      <div className="wrap pr-signin">
        <h1>Teacher area</h1>
        <div className="pr-err">
          Not configured yet. Add {missing.join(", ")} to the environment variables in Vercel,
          then redeploy.
        </div>
      </div>
    );
  }

  if (state === "locked") {
    return (
      <div className="wrap pr-signin">
        <h1>Teacher area</h1>
        <p className="lede">Create and manage student accounts.</p>
        <form onSubmit={signIn}>
          <label htmlFor="tc">Teacher code</label>
          <input id="tc" type="password" value={teacherCode} autoFocus
                 onChange={(e) => setTeacherCode(e.target.value)} />
          {err && <div className="pr-err">{err}</div>}
          <button className="btn" type="submit" disabled={busy}>
            {busy ? "Checking…" : "Unlock"}
          </button>
        </form>
      </div>
    );
  }

  const live = students.filter((s) => s.active).length;

  /* ---- fees: who is about to run out, and who already has ----
     The end dates already exist: a paid module carries one, written by the
     Razorpay webhook. These two maps are what the page was already given, so
     nothing extra is fetched — they are only reshaped into the row that
     lib/fees.ts reads. */
  const feeRows = Object.fromEntries(students.map((st) => [st.id, {
    access: (access[st.id] ?? []) as never,
    until: (until[st.id] ?? {}) as never,
    payments: [] as string[],
    papers: [] as string[],
  }]));
  const chase = needsAttention(students, feeRows, Date.now());
  const feeCount = feeSummary(students, feeRows, Date.now());
  const nOver = chase.filter((c) => c.status.state === "overdue").length;
  const nDue = chase.length - nOver;

  async function recordPayment() {
    if (!payFor) return;
    if (await post({ action: "extendPaid", id: payFor.id, areas: payFor.areas, months: payFor.months })) {
      setPayFor(null);
      await load();
    }
  }

  /* ---- renewal reminders ---- */
  const rSettings = renewal?.settings ?? DEFAULT_SETTINGS;
  const lastSent = (id: string) => {
    const log = renewal?.sent[id]?.log ?? [];
    return log.length ? log[log.length - 1] : null;
  };
  function openRemind(st: Student) {
    const row = feeRows[st.id];
    const sug = suggestFor(row as never, Date.now());
    const kind: Kind | "custom" = sug ? sug.kind : "custom";
    const areas = (sug?.areas ?? access[st.id] ?? []) as string[];
    const t = kind === "custom" ? { title: "Message from Pioneer Education", text: `Hi ${st.full_name.split(" ")[0]}, ` }
      : fill(rSettings[kind], {
        name: st.full_name, course: courseName(areas as never) || "your", endIso: sug!.endIso,
        joinedIso: st.created_at, code: st.code, now: Date.now(),
        renewLink: `${location.origin}/courses/${courseSlug(areas as never)}#fees`,
      });
    setRemindResult("");
    setRemind({ id: st.id, kind, areas, title: t.title, text: t.text, email: Boolean(st.email), push: true });
  }
  async function sendRemind() {
    if (!remind) return;
    const d = await post({ action: "renewalSend", ...remind });
    if (d) {
      const via: string[] = d.via ?? [];
      setRemindResult(via.length
        ? `Sent by ${via.join(" and ")}.${d.problems?.length ? " " + d.problems.join("; ") : ""}`
        : `Not sent — ${d.problems?.length ? d.problems.join("; ") : "this student has no email and no notifications on"}. Use WhatsApp below.`);
      await loadRenewal();
    }
  }
  async function saveRenewal() {
    if (!rDraft) return;
    setRSaved("");
    if (await post({ action: "renewalSettings", settings: rDraft })) {
      setRSaved("Saved.");
      setRDraft(null);
      await loadRenewal();
    }
  }
  const waText = (phone: string, text: string) =>
    `https://wa.me/${(phone.replace(/\D/g, "").replace(/^0+/, "").length === 10 ? "91" : "") + phone.replace(/\D/g, "").replace(/^0+/, "")}?text=${encodeURIComponent(text)}`;
  const reminderLine = (st: Student) => {
    const l = lastSent(st.id);
    return (
      <div className="fx">
        <span>joined {shortDate(st.created_at)}</span>
        {l ? <span>last reminder {shortDate(l.at)} — {l.via.length ? `by ${l.via.join(" and ")}` : "not reached (no email / notifications)"}{l.by === "auto" ? " (automatic)" : ""}</span>
          : <span>no reminder sent yet</span>}
      </div>
    );
  };

  /* ---- course filter and search, shared by both student lists ---- */
  const areasOf = (g: Group) => GROUPS.find((x) => x.key === g)?.areas as readonly string[] | undefined;
  const inGroup = (id: string, g: Group) =>
    g === "all" ? true : g === "none" ? !access[id] : (access[id] ?? []).some((a) => areasOf(g)!.includes(a));
  // on the course, but every one of its modules has passed its end date
  const endedIn = (id: string, g: Group) => {
    const want = areasOf(g);
    if (!want) return false;
    const mine = (access[id] ?? []).filter((a) => want.includes(a));
    return mine.length > 0 && mine.every((a) => until[id]?.[a] && Date.parse(until[id][a]) <= Date.now());
  };
  const needle = q.trim().toLowerCase();
  const matches = (st: Student) =>
    inGroup(st.id, group) &&
    (!needle || [st.full_name, st.code, st.email ?? "", st.phone ?? "", st.batch ?? ""]
      .some((v) => v.toLowerCase().includes(needle)));
  const counts = [
    { key: "all" as Group, label: "All", n: students.length, ended: 0 },
    ...GROUPS.map((g) => ({
      key: g.key as Group, label: g.label,
      n: students.filter((s) => inGroup(s.id, g.key)).length,
      ended: students.filter((s) => endedIn(s.id, g.key)).length,
    })),
    { key: "none" as Group, label: "No modules set", n: students.filter((s) => !access[s.id]).length, ended: 0 },
  ];
  const filterBar = (
    <div className="pr-filter">
      <div className="pr-chips" role="tablist" aria-label="Course">
        {counts.filter((c) => c.key === "all" || c.n > 0).map((c) => (
          <button key={c.key} type="button" role="tab" aria-selected={group === c.key}
                  className={group === c.key ? "on" : undefined} onClick={() => setGroup(c.key)}
                  title={c.ended ? `${c.ended} whose access has ended` : undefined}>
            {c.label} <b>{c.n}</b>{c.ended > 0 && <span className="pr-chip-ended"> · {c.ended} ended</span>}
          </button>
        ))}
      </div>
      <input className="pr-search" type="search" value={q} onChange={(e) => setQ(e.target.value)}
             placeholder="Search name, code, email or phone" aria-label="Search students" />
    </div>
  );
  const byId: Record<string, Student> = {};
  for (const st of students) byId[st.id] = st;

  /* ---- per-student roll-up from the attempt rows ---- */
  const roll = students.map((st) => {
    const mine = attempts.filter((a) => a.student_id === st.id);
    return {
      st,
      areas: summarise(mine, wbands.filter((w) => w.student_id === st.id)),
      count: mine.length,
      when: mine.length ? mine[0].submitted_at : null,
    };
  }).sort((a, b) => (b.when ?? "").localeCompare(a.when ?? ""));

  const done = roll.filter((r) => r.count > 0);
  /* centre average per skill: each student's latest band in that skill */
  const centre = (["L", "RA", "RG", "W"] as const).map((k) => {
    const latest = roll.map((r) => r.areas.find((a) => a.key === k)?.latest).filter((b): b is number => b != null);
    return {
      k, n: latest.length,
      label: k === "L" ? "Listening" : k === "RA" ? "Academic Reading" : k === "RG" ? "GT Reading" : "Writing",
      avg: latest.length ? latest.reduce((x, y) => x + y, 0) / latest.length : 0,
    };
  }).filter((c) => c.n > 0);

  /* ---- what the whole centre gets wrong, by question type ----
     The list view only carries scores, not per-question detail, so this fills
     in as students are opened. Splitting reading from listening matters: the
     same named skill behaves differently under time pressure with audio. */
  const centreR: { correct: boolean; type?: string }[] = [];
  const centreL: { correct: boolean; type?: string }[] = [];
  for (const a of attempts) {
    const into = a.skill === "AR" || a.skill === "GR" ? centreR : centreL;
    for (const q of a.per_question ?? []) if (q.type) into.push(q);
  }
  const classReading = byType(centreR);
  const classListening = byType(centreL);

  /* ================= one student, opened ================= */
  if (open) {
    const st = open.student;
    const areas = summarise(open.attempts, open.writings);
    const rowsR: { correct: boolean; type?: string }[] = [];
    const rowsL: { correct: boolean; type?: string }[] = [];
    for (const a of open.attempts) {
      const into = a.skill === "AR" || a.skill === "GR" ? rowsR : rowsL;
      for (const q of a.per_question ?? []) if (q.type) into.push(q);
    }
    const weakR = byType(rowsR);
    const weakL = byType(rowsL);

    return (
      <div className="wrap">
        <button className="btn ghost" type="button" style={{ marginTop: 20 }} onClick={() => setOpen(null)}>
          &larr; All students
        </button>
        <div className="pr-head">
          <h1>{st?.full_name ?? "Student"}</h1>
          <span className="meta">{st?.code}{st?.batch ? " \u00b7 " + st.batch : ""} · {open.attempts.length} attempt{open.attempts.length === 1 ? "" : "s"}</span>
        </div>

        {open.admission && (
          <section className="pr-set">
            <h2>Admission form</h2>
            <div className="pr-note" style={{ marginTop: 0, lineHeight: 1.7 }}>
              Sent {shortDate(open.admission.created_at)}
              {open.admission.course && <> · <b>{open.admission.course}</b></>}
              {open.admission.plan && <> · {open.admission.plan}</>}
              {open.admission.timing && <> · {open.admission.timing}</>}
              {open.admission.qualification && <> · {open.admission.qualification}</>}
              {open.admission.is_minor && <> · <b>Under 18</b>{open.admission.guardian_checked ? " (guardian confirmed)" : ""}</>}
              {open.owner ? (
                <>
                  {open.admission.guardian && <><br />Parent / guardian: {open.admission.guardian}</>}
                  {open.admission.dob && <><br />Date of birth: {open.admission.dob}</>}
                  {open.admission.email && <><br />Email: {open.admission.email}</>}
                  {open.admission.address && <><br />Address: {open.admission.address}</>}
                </>
              ) : <><br /><span style={{ color: "var(--grey)" }}>Other details are visible to the owner only.</span></>}
            </div>
          </section>
        )}

        {areas.length > 0 && (
          <section className="pr-set">
            <h2>Bands by skill</h2>
            <SkillCards areas={areas} who="student" />
          </section>
        )}

        {open.attempts.length === 0 ? (
          <div className="pr-note">This student has not finished a test yet.</div>
        ) : (
          <>

            {!weakR.length && !weakL.length && (
              <div className="pr-note">
                Question-type detail appears from their next test onward.
              </div>
            )}
            {([["Reading", weakR], ["Listening", weakL]] as const).map(([title, rows]) =>
              rows.length ? (
                <section className="pr-set" key={title}>
                  <h2>{title} — accuracy by question type</h2>
                  <div className="pr-rows">
                    {rows.map((w) => (
                      <div className="pr-row" key={w.type}>
                        <div>
                          <div className="nm">{w.type}</div>
                          <div className="fx">
                            <span>{w.right} right of {w.total}</span>
                            {w.total < 5 && <span>small sample</span>}
                          </div>
                        </div>
                        <div className="pr-meter"><i style={{ width: `${Math.min(100, w.pctRight)}%` }} /></div>
                        <span className={"pr-band " + (w.pctRight >= 75 ? "hi" : w.pctRight >= 50 ? "mid" : "lo")}>
                          {w.pctRight.toFixed(0)}% correct
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null,
            )}

            <section className="pr-set">
              <h2>Every attempt</h2>
              <div className="pr-rows">
                {open.attempts.map((a) => (
                  <div className="pr-row" key={a.id}>
                    <div>
                      <div className="nm">{names[a.test_id] ?? a.test_id}</div>
                      <div className="fx">
                        <span>{SKILL_NAME[a.skill] ?? a.skill}</span>
                        <span>{new Date(a.submitted_at).toLocaleString()}</span>
                        <span>{a.raw_score}/{a.total} correct</span>
                      </div>
                    </div>
                    {/* Open what the student actually wrote, question by
                        question, beside the passage it came from. */}
                    <a className="btn btn-outline" href={`/practice/results/${a.id}`}
                      target="_blank" rel="noreferrer"
                      style={{ padding: "7px 13px", fontSize: "0.8rem", minHeight: 38 }}>
                      Review
                    </a>
                    <span className={"pr-band " + (Number(a.band) >= 7 ? "hi" : Number(a.band) >= 5.5 ? "mid" : "lo")}>
                      <span className="lb">band</span>{Number(a.band).toFixed(1)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {/* This student's writing, newest first — open one to check it with the pen. */}
        <section className="pr-set">
          <h2>Writing</h2>
          {open.writings.length === 0 ? (
            <div className="pr-note">No writing saved by this student yet.</div>
          ) : (
            <div className="pr-rows">
              {open.writings.map((x) => (
                <div className="pr-row" key={x.id}>
                  <div>
                    <div className="nm">
                      {x.kind === "task2" ? "Task 2" : x.kind === "gt1" ? "GT letter" : "Academic Task 1"} · {x.question.split("\n")[0].slice(0, 70)}{x.question.length > 70 ? "…" : ""}
                    </div>
                    <div className="fx">
                      <span>{new Date(x.submitted_at).toLocaleString()}</span>
                      <span>{x.words} words</span>
                      {x.auto_band != null && <span>auto {Number(x.auto_band).toFixed(1)}</span>}
                    </div>
                  </div>
                  <a className={x.status === "checked" ? "btn btn-outline" : "btn btn-coral"} href={`/practice/teacher/writing/${x.id}`}
                    style={{ padding: "7px 13px", fontSize: "0.8rem", minHeight: 38 }}>
                    {x.status === "checked" ? "Open" : "Check"}
                  </a>
                  {x.status === "checked" && x.teacher_band != null ? (
                    <span className={"pr-band " + (Number(x.teacher_band) >= 7 ? "hi" : Number(x.teacher_band) >= 5.5 ? "mid" : "lo")}>
                      <span className="lb">band</span>{Number(x.teacher_band).toFixed(1)}
                    </span>
                  ) : (
                    <span className="pr-band none">{x.status === "checked" ? "checked" : "new"}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  /* ================= overview ================= */
  return (
    <div className="wrap">
      <div className="pr-head">
        <h1>Teacher</h1>
        <span className="meta">{live} active · {attempts.length} attempt{attempts.length === 1 ? "" : "s"} recorded</span>
      </div>

      {/* Fees, first thing on the screen. Nothing shows when nobody is due,
          so this never becomes wallpaper the teacher learns to ignore. */}
      {chase.length > 0 && (
        <div className="pr-note" style={{
          borderColor: nOver ? "#dc2626" : "#d9780b",
          background: nOver ? "#fef2f2" : "#fff8ec",
        }}>
          <b>
            {nOver > 0 && `${nOver} student${nOver === 1 ? "" : "s"} overdue`}
            {nOver > 0 && nDue > 0 && " · "}
            {nDue > 0 && `${nDue} finishing within a week`}
          </b>
          {" — "}
          {chase.slice(0, 4).map((c, i) => (
            <span key={c.student.id}>
              {i > 0 && ", "}
              {c.student.full_name} ({whenText(c.status.days)})
            </span>
          ))}
          {chase.length > 4 && ` and ${chase.length - 4} more`}
          .{" "}
          <a onClick={() => setTab("fees")} style={{ cursor: "pointer", fontWeight: 700 }}>
            Open the fees list →
          </a>
        </div>
      )}

      {weakCode && (
        <div className="pr-note" style={{ borderColor: "#dc2626", background: "#fef2f2" }}>
          <b>Your teacher code is too short to be safe.</b> It opens every student&apos;s details. In Vercel → Settings →
          Environment Variables, change <b>TEACHER_CODE</b> to at least 12 characters mixing words and numbers
          (for example <i>Morinda-Pioneer-2026-Blue</i> — but make up your own), then redeploy.
        </div>
      )}

      <nav className="pr-skills" aria-label="View">
        <a onClick={() => setTab("results")} aria-current={tab === "results" ? "page" : undefined}
           style={{ cursor: "pointer" }}>Results</a>
        <a onClick={() => setTab("sent")} aria-current={tab === "sent" ? "page" : undefined}
           style={{ cursor: "pointer" }}>Sent results</a>
        <a onClick={() => setTab("writing")} aria-current={tab === "writing" ? "page" : undefined}
           style={{ cursor: "pointer" }}>Writing to check</a>
        <a onClick={() => setTab("admissions")} aria-current={tab === "admissions" ? "page" : undefined}
           style={{ cursor: "pointer" }}>Admissions</a>
        <a onClick={() => setTab("people")} aria-current={tab === "people" ? "page" : undefined}
           style={{ cursor: "pointer" }}>Students</a>
        <a onClick={() => setTab("fees")} aria-current={tab === "fees" ? "page" : undefined}
           style={{ cursor: "pointer" }}>Fees{chase.length ? ` (${chase.length})` : ""}</a>
      </nav>

      {justMade && (
        <div className="pr-note">
          <b>Give this to {justMade.name}:</b> code <b>{justMade.code}</b>, PIN <b>{justMade.pin}</b>.
          <br />Write it down now — the PIN is stored scrambled and cannot be read back later.
        </div>
      )}
      {err && <div className="pr-err">{err}</div>}

      {tab === "results" && (
        <>
          {attempts.length === 0 ? (
            <div className="pr-note">
              No tests have been completed yet. Once students start finishing papers,
              their bands, progress and weak areas appear here.
            </div>
          ) : (
            <>
              <div className="pr-stats">
                <div className="pr-stat"><span className="v">{done.length}</span><span className="k">Students active</span></div>
                <div className="pr-stat"><span className="v">{attempts.length}</span><span className="k">Tests done</span></div>
                <div className="pr-stat"><span className="v">{wbands.length}</span><span className="k">Writings saved</span></div>
              </div>
              {centre.length > 0 && (
                <section className="pr-set">
                  <h2>Centre average by skill</h2>
                  <p style={{ color: "var(--grey)", fontSize: "0.84rem", margin: "0 0 4px" }}>
                    Each student&apos;s latest band in that skill, averaged. The number after the skill is how many students.
                  </p>
                  <div className="pr-stats" style={{ gridTemplateColumns: `repeat(${centre.length}, 1fr)`, marginTop: 8 }}>
                    {centre.map((c) => (
                      <div className="pr-stat" key={c.k}>
                        <span className="v">{c.avg.toFixed(1)}</span>
                        <span className="k">{c.label} · {c.n}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {!classReading.length && !classListening.length ? (
                <div className="pr-note">
                  Open a student below to load their question-level detail, and this
                  fills in with what the centre as a whole finds hardest.
                </div>
              ) : (
                ([["Reading", classReading], ["Listening", classListening]] as const).map(([title, rows]) =>
                  rows.length ? (
                    <section className="pr-set" key={title}>
                      {/* The teacher's own view stays blunt: this list exists
                          to pick next week's lesson, and "hardest" is the
                          useful ordering. */}
                      <h2>{title} — hardest for the centre</h2>
                      <div className="pr-rows">
                        {rows.map((w) => (
                          <div className="pr-row" key={w.type}>
                            <div>
                              <div className="nm">{w.type}</div>
                              <div className="fx">
                                <span>{w.right} right of {w.total} across all students</span>
                              </div>
                            </div>
                            <div className="pr-meter"><i style={{ width: `${Math.min(100, w.pctRight)}%` }} /></div>
                            <span className={"pr-band " + (w.pctRight >= 75 ? "hi" : w.pctRight >= 50 ? "mid" : "lo")}>
                              {w.pctRight.toFixed(0)}% correct
                            </span>
                          </div>
                        ))}
                      </div>
                    </section>
                  ) : null,
                )
              )}
            </>
          )}

          <section className="pr-set">
            <h2>Students</h2>
            {filterBar}
            <div className="pr-rows">
              {roll.filter((r) => matches(r.st)).length === 0 && (
                <div className="pr-row"><div className="nm">No students match.</div></div>
              )}
              {roll.filter((r) => matches(r.st)).map((r) => (
                <div className="pr-row" key={r.st.id}>
                  <div>
                    <div className="nm">
                      {r.st.full_name} {!r.st.active && <span className="pr-off">off</span>}
                    </div>
                    <div className="fx">
                      <span>{r.st.code}</span>
                      {r.st.batch && <span>{r.st.batch}</span>}
                      {r.st.created_at && <span>since {shortDate(r.st.created_at)} · month {courseMonth(r.st.created_at).n}</span>}
                      <span>{r.count} test{r.count === 1 ? "" : "s"}</span>
                      {r.when && <span>last {new Date(r.when).toLocaleDateString()}</span>}
                    </div>
                  </div>
                  {/* latest band in each skill, side by side, so the weak one shows at a glance */}
                  {r.areas.length ? (
                    <div className="sk-chips">
                      {r.areas.map((a) => (
                        <span key={a.key} title={`${a.label}: latest ${a.latest.toFixed(1)}, best ${a.best.toFixed(1)}, average ${a.avg.toFixed(1)} over ${a.count}`}
                              className={"pr-band " + (a.latest >= 7 ? "hi" : a.latest >= 5.5 ? "mid" : "lo")}>
                          <span className="lb">{a.key === "L" ? "L" : a.key === "W" ? "W" : a.key === "RA" ? "R" : "R·GT"}</span>{a.latest.toFixed(1)}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="pr-band none">no tests</span>
                  )}
                  <div className="go">
                    <button className="btn ghost" type="button" onClick={() => openStudent(r.st)}>
                      Open
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {tab === "admissions" && <AdmissionsPanel onStudentMade={load} />}

      {tab === "sent" && (
        <section className="pr-set">
          <h2>Sent results</h2>
          <div className="pr-note" style={{ marginBottom: 12 }}>
            Exercises students sent with <b>Send my result</b>, newest first. Open one to see their page exactly as they left it.
          </div>
          {sent === null ? (
            <div className="pr-note">Loading…</div>
          ) : (
            <div className="pr-rows">
              {sent.filter((x) => !q || (x.name + " " + x.code + " " + x.title).toLowerCase().includes(q.toLowerCase())).length === 0 && (
                <div className="pr-row"><div className="nm">{sent.length ? "No results match." : "No student has sent a result yet."}</div></div>
              )}
              {sent.filter((x) => !q || (x.name + " " + x.code + " " + x.title).toLowerCase().includes(q.toLowerCase())).map((x) => (
                <div className="pr-row" key={x.id}>
                  <div>
                    <div className="nm">{x.name} · {x.title}</div>
                    <div className="fx">
                      {x.code && <span>{x.code}</span>}
                      {x.batch && <span>{x.batch}</span>}
                      {x.score && <span>{x.score}</span>}
                      <span>{new Date(x.submitted_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}</span>
                    </div>
                  </div>
                  <a className="btn btn-outline" href={`/practice/shared/${x.id}`} target="_blank" rel="noopener"
                     style={{ padding: "7px 13px", fontSize: "0.8rem", minHeight: 38 }}>
                    Open
                  </a>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "writing" && (
        <section className="pr-set">
          <h2>Students&apos; writing</h2>
          <nav className="wr-types" aria-label="Show" style={{ marginBottom: 12 }}>
            <a onClick={() => setWFilter("todo")} aria-current={wFilter === "todo" ? "page" : undefined} style={{ cursor: "pointer" }}>
              To check <span>{writings?.filter((x) => x.status !== "checked").length ?? 0}</span>
            </a>
            <a onClick={() => setWFilter("all")} aria-current={wFilter === "all" ? "page" : undefined} style={{ cursor: "pointer" }}>
              All <span>{writings?.length ?? 0}</span>
            </a>
          </nav>
          {writings === null ? (
            <div className="pr-note">Loading…</div>
          ) : (
            <div className="pr-rows">
              {writings.filter((x) => wFilter === "all" || x.status !== "checked").length === 0 && (
                <div className="pr-note">
                  {wFilter === "todo" ? "Nothing waiting — every piece of writing has been checked." : "No writing has been saved yet."}
                </div>
              )}
              {writings.filter((x) => wFilter === "all" || x.status !== "checked").map((x) => (
                <div className="pr-row" key={x.id}>
                  <div>
                    <div className="nm">
                      {x.students?.full_name ?? "Student"} · {x.kind === "task2" ? "Task 2" : x.kind === "gt1" ? "GT letter" : "Academic Task 1"}
                    </div>
                    <div className="fx">
                      <span>{x.question.split("\n")[0].slice(0, 70)}{x.question.length > 70 ? "…" : ""}</span>
                      <span>{x.words} words</span>
                      <span>{new Date(x.submitted_at).toLocaleString()}</span>
                      {x.auto_band != null && <span>auto {Number(x.auto_band).toFixed(1)}</span>}
                    </div>
                  </div>
                  <a className={x.status === "checked" ? "btn btn-outline" : "btn btn-coral"} href={`/practice/teacher/writing/${x.id}`}
                    style={{ padding: "7px 13px", fontSize: "0.8rem", minHeight: 38 }}>
                    {x.status === "checked" ? "Open" : "Check"}
                  </a>
                  {x.status === "checked" && x.teacher_band != null ? (
                    <span className={"pr-band " + (Number(x.teacher_band) >= 7 ? "hi" : Number(x.teacher_band) >= 5.5 ? "mid" : "lo")}>
                      <span className="lb">band</span>{Number(x.teacher_band).toFixed(1)}
                    </span>
                  ) : (
                    <span className="pr-band none">{x.status === "checked" ? "checked" : "new"}</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "people" && (
        <>
          {/* Why didn't a student get their login? The list below shows whether
              the login was made; this shows whether the site can take payments
              and send email at all. */}
          <section className="pr-set">
            <h2>Online payments</h2>
            {!check ? (
              <button className="btn ghost" type="button" onClick={runCheck}>Check online payment setup</button>
            ) : (
              <div className="pr-note" style={{ marginTop: 0 }}>
                {check.missing.length ? (
                  <><b>Not ready — Pay now is hidden.</b> Missing in Vercel: {check.missing.join(", ")}. Add them, then redeploy.</>
                ) : (
                  <><b>Ready.</b> Pay now is shown on the course pages{check.keyMode ? ` (Razorpay ${check.keyMode} keys)` : ""}.</>
                )}
                <div style={{ marginTop: 6 }}>
                  Emails are sent from <b>{check.mailFrom || "—"}</b>; enrolment copies go to <b>{check.owner || "nobody (OWNER_EMAIL not set)"}</b>.
                  Links in emails point to {check.site}.
                </div>
                {check.mail && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10, alignItems: "center" }}>
                    <input value={mailTo} onChange={(e) => setMailTo(e.target.value)} placeholder="your@email.com"
                           style={{ flex: "1 1 220px", padding: "9px 12px", borderRadius: 10, border: "1px solid var(--grey-light)", font: "inherit" }} />
                    <button className="btn" type="button" onClick={testMail} disabled={busy}>Send a test email</button>
                  </div>
                )}
                {mailResult && <div style={{ marginTop: 8, fontWeight: 600 }}>{mailResult}</div>}
              </div>
            )}
          </section>

          <section className="pr-set">
            <h2>Practice reminders</h2>
            {!push ? (
              <div className="pr-note" style={{ marginTop: 0 }}>Loading…</div>
            ) : !push.ready ? (
              <div className="pr-note" style={{ marginTop: 0 }}>
                <b>Not set up yet.</b> Add these in Vercel → Settings → Environment Variables, then redeploy: {push.missing.join(", ")}.
              </div>
            ) : (
              <>
                <div className="pr-note" style={{ marginTop: 0 }}>
                  <b>{push.students ?? 0} student{push.students === 1 ? "" : "s"}</b> {push.students === 1 ? "has" : "have"} reminders on ({push.devices ?? 0} device{push.devices === 1 ? "" : "s"}).
                  Automatic: a word of the day about 8 am, and about 7 pm a reminder to students who haven&apos;t practised that day.
                  {push.missing.includes("CRON_SECRET") && <> <b>CRON_SECRET is missing, so the automatic ones won&apos;t send.</b></>}
                  {push.error && <> Could not count: {push.error}</>}
                </div>
                <form className="pr-form" onSubmit={sendPush}>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label>Send to</label>
                    <div className="pr-chips">
                      {[["all", "All students"], ["ielts", "IELTS"], ["pte", "PTE"], ["english", "English"], ["german", "German"], ["french", "French"], ["italian", "Italian"], ["punjabi", "Punjabi"]].map(([k, l]) => (
                        <button key={k} type="button" className={pushForm.group === k ? "on" : undefined}
                                onClick={() => setPushForm({ ...pushForm, group: k })}>
                          {l} <b>{push.byGroup?.[k] ?? 0}</b>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label htmlFor="p-title">Title</label>
                    <input id="p-title" maxLength={80} value={pushForm.title} placeholder="Mock test this Saturday"
                           onChange={(e) => setPushForm({ ...pushForm, title: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label htmlFor="p-body">Message</label>
                    <input id="p-body" maxLength={240} value={pushForm.body} placeholder="Full IELTS mock at 10 am. Do Reading Test 3 before then."
                           onChange={(e) => setPushForm({ ...pushForm, body: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label htmlFor="p-url">Opens (optional)</label>
                    <input id="p-url" value={pushForm.url} placeholder="/practice/writing?task=2 — empty opens each student's own course"
                           onChange={(e) => setPushForm({ ...pushForm, url: e.target.value })} />
                  </div>
                  <div className="pr-form-go">
                    <button className="btn" type="submit" disabled={busy || !pushForm.title.trim() || !pushForm.body.trim()}>Send notification</button>
                  </div>
                </form>
                {pushResult && <div style={{ marginTop: 8, fontWeight: 600 }}>{pushResult}</div>}
              </>
            )}
          </section>

          <section className="pr-set">
            <h2>Add a student</h2>
            <form className="pr-form" onSubmit={addStudent}>
              <div>
                <label htmlFor="f-code">Student code</label>
                <input id="f-code" value={form.code} placeholder="PEC-0001" autoCapitalize="characters"
                       onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
              </div>
              <div>
                <label htmlFor="f-name">Full name</label>
                <input id="f-name" value={form.full_name}
                       onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div>
                <label htmlFor="f-batch">Batch</label>
                <input id="f-batch" value={form.batch} placeholder="Morning"
                       onChange={(e) => setForm({ ...form, batch: e.target.value })} />
              </div>
              <div>
                <label htmlFor="f-pin">PIN (4–8 digits)</label>
                <input id="f-pin" value={form.pin} inputMode="numeric" placeholder="1234"
                       onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, "") })} />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <label>This login opens</label>
                <div className="pr-access">
                  {AREAS.map((a) => (
                    <label key={a.key}>
                      <input type="checkbox" checked={form.access.includes(a.key)}
                             onChange={() => setForm({ ...form, access: flip(form.access, a.key) })} />
                      {a.label}
                    </label>
                  ))}
                </div>
              </div>
              <div className="pr-form-go">
                <button className="btn" type="submit" disabled={busy}>Add student</button>
              </div>
            </form>
          </section>

          <section className="pr-set">
            <h2>All students</h2>
            {filterBar}
            <div className="pr-rows">
              {students.filter(matches).length === 0 && (
                <div className="pr-row"><div className="nm">{students.length ? "No students match." : "Nobody yet."}</div></div>
              )}
              {students.filter(matches).map((s2) => (
                <div className="pr-row" key={s2.id}>
                  <div>
                    <div className="nm">{s2.full_name} {!s2.active && <span className="pr-off">off</span>}</div>
                    <div className="fx">
                      <span>{s2.code}</span>
                      {s2.created_at && (
                        <span title={`Login made ${shortDate(s2.created_at)}. Month ${courseMonth(s2.created_at).n + 1} starts ${shortDate(courseMonth(s2.created_at).next)}.`}>
                          login made {shortDate(s2.created_at)} · <b>month {courseMonth(s2.created_at).n}</b> · next month {shortDate(courseMonth(s2.created_at).next)}
                        </span>
                      )}
                      {s2.email && <span>{s2.email}</span>}
                      {s2.phone && <span>{s2.phone}</span>}
                      {s2.batch && <span>{s2.batch}</span>}
                      <span className="pr-opens">
                        {access[s2.id]
                          ? access[s2.id].map((k) => {
                              const end = until[s2.id]?.[k];
                              if (!end) return areaLabel(k);
                              const over = Date.parse(end) <= Date.now();
                              return `${areaLabel(k)} (${over ? "ended" : "until"} ${shortDate(end)})`;
                            }).join(" + ")
                          : "Opens everything"}
                        {(papers[s2.id] ?? []).length > 0 &&
                          ` · ${papers[s2.id].length} released test${papers[s2.id].length === 1 ? "" : "s"}`}
                      </span>
                    </div>
                    {editing?.id === s2.id && (
                      <div className="pr-access" style={{ marginTop: 8 }}>
                        {AREAS.map((a) => (
                          <label key={a.key}>
                            <input type="checkbox" checked={editing.areas.includes(a.key)}
                                   onChange={() => setEditing({ ...editing, areas: flip(editing.areas, a.key) })} />
                            {a.label}
                            {until[s2.id]?.[a.key] && editing.areas.includes(a.key) && (
                              editing.clear.includes(a.key) ? (
                                <em className="pr-until"> · no end date</em>
                              ) : (
                                <button type="button" className="pr-untilbtn" title="Remove the end date: open with no time limit"
                                        onClick={(e) => { e.preventDefault(); setEditing({ ...editing, clear: [...editing.clear, a.key] }); }}>
                                  {Date.parse(until[s2.id][a.key]) <= Date.now() ? "ended" : "until"} {shortDate(until[s2.id][a.key])} ✕
                                </button>
                              )
                            )}
                          </label>
                        ))}
                        {locked.length > 0 && (
                          /* Papers given out one test at a time. A student who
                             has the module still cannot open these until the
                             paper itself is ticked here. */
                          <div style={{ flexBasis: "100%", marginTop: 6 }}>
                            <div style={{ fontSize: "0.72rem", letterSpacing: "0.06em",
                              textTransform: "uppercase", color: "var(--grey)", marginBottom: 4 }}>
                              Tests released one at a time
                            </div>
                            {locked.map((lp) => (
                              <label key={lp.id} style={{ display: "block" }}>
                                <input type="checkbox" checked={editing.papers.includes(lp.id)}
                                       onChange={() => setEditing({ ...editing, papers: flip(editing.papers, lp.id) })} />
                                {lp.label}
                              </label>
                            ))}
                          </div>
                        )}
                        <button className="btn" type="button" onClick={saveAccess} disabled={busy || !editing.areas.length}>
                          Save
                        </button>
                        <button className="btn ghost" type="button" onClick={() => setEditing(null)}>Cancel</button>
                      </div>
                    )}
                  </div>
                  <div className="go go-many" style={{ display: "flex", gap: 8 }}>
                    <button className="btn ghost" type="button" disabled={busy}
                            onClick={() => setEditing({ id: s2.id, areas: access[s2.id] ?? AREAS.map((a) => a.key),
                                                        clear: [], papers: papers[s2.id] ?? [] })}>
                      Modules &amp; tests
                    </button>
                    <button className="btn ghost" type="button" onClick={() => resetPin(s2)} disabled={busy}>
                      Reset PIN
                    </button>
                    <button className="btn ghost" type="button" onClick={() => toggle(s2)} disabled={busy}>
                      {s2.active ? "Switch off" : "Switch on"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {tab === "fees" && (
        <>
          <div className="pr-stats">
            <div className="pr-stat"><span className="v" style={{ color: "#c92a2a" }}>{feeCount.overdue}</span>
              <span className="k">Overdue</span></div>
            <div className="pr-stat"><span className="v" style={{ color: "#b8860b" }}>{feeCount.due}</span>
              <span className="k">Due in 7 days</span></div>
            <div className="pr-stat"><span className="v" style={{ color: "#1f8a4c" }}>{feeCount.ok}</span>
              <span className="k">Paid up</span></div>
          </div>

          <div className="pr-note">
            A date comes from a paid plan — one month or three, set when the payment goes through and
            pushed forward when they renew. {feeCount.open > 0 && (
              <>{feeCount.open} student{feeCount.open === 1 ? " has a module" : "s have modules"} you
              opened by hand, with no end date; {feeCount.open === 1 ? "it is" : "they are"} not
              counted above. </>
            )}Recording a payment here adds the months on exactly as an online payment does.
          </div>

          <section className="pr-set">
            <h2>Renewal reminders</h2>
            {!renewal && <div className="pr-note">Loading…</div>}
            {renewal && !rDraft && (
              <div className="pr-note" style={{ marginTop: 0 }}>
                {rSettings.auto ? (
                  <>Automatic reminders are <b>on</b>. Every morning at about 8 am, a student whose course
                    ends in <b>{rSettings.daysBefore} day{rSettings.daysBefore === 1 ? "" : "s"}</b>{" "}gets your
                    &ldquo;ending soon&rdquo; message, and on the day it ends your &ldquo;ended&rdquo; message —
                    each once, by email{renewal.push ? " and phone notification" : ""}. You get an email listing who was reminded
                    and who could not be reached.</>
                ) : <>Automatic reminders are <b>off</b>. You can still send one by hand from the list below.</>}
                {!renewal.mail && <> <b>Email is not set up (RESEND_API_KEY / MAIL_FROM), so only notifications can go.</b></>}
                <div style={{ marginTop: 10 }}>
                  <button className="btn ghost" type="button" onClick={() => { setRSaved(""); setRDraft(rSettings); }}>
                    Change the messages
                  </button>
                  {rSaved && <span style={{ marginLeft: 10, fontWeight: 600 }}>{rSaved}</span>}
                </div>
              </div>
            )}
            {renewal && rDraft && (
              <div className="pr-form">
                {renewal.tableMissing && (
                  <div className="pr-err" style={{ gridColumn: "1 / -1", marginTop: 0 }}>{renewal.setupHint}</div>
                )}
                <div style={{ gridColumn: "1 / -1" }}>
                  <label className="pr-check" style={{ textTransform: "none", letterSpacing: 0, fontSize: ".95rem", color: "var(--navy)" }}>
                    <input type="checkbox" style={{ width: "auto", marginRight: 8 }} checked={rDraft.auto}
                      onChange={(e) => setRDraft({ ...rDraft, auto: e.target.checked })} />
                    Send reminders automatically every morning
                  </label>
                </div>
                <div>
                  <label htmlFor="r-days">First reminder, days before the end</label>
                  <select id="r-days" value={rDraft.daysBefore}
                    onChange={(e) => setRDraft({ ...rDraft, daysBefore: Number(e.target.value) })}>
                    {[1, 2, 3, 4, 5, 6, 7, 10, 14].map((n) => <option key={n} value={n}>{n} day{n === 1 ? "" : "s"}</option>)}
                  </select>
                </div>
                {(["before", "ended"] as const).map((k) => (
                  <div key={k} style={{ gridColumn: "1 / -1" }}>
                    <label htmlFor={`r-${k}-t`}>{k === "before" ? "“Ending soon” message — subject" : "“Has ended” message — subject"}</label>
                    <input id={`r-${k}-t`} maxLength={80} value={rDraft[k].title}
                      onChange={(e) => setRDraft({ ...rDraft, [k]: { ...rDraft[k], title: e.target.value } })} />
                    <label htmlFor={`r-${k}-x`}>Message</label>
                    <textarea id={`r-${k}-x`} rows={5} maxLength={600} className="pr-textarea" value={rDraft[k].text}
                      onChange={(e) => setRDraft({ ...rDraft, [k]: { ...rDraft[k], text: e.target.value } })} />
                  </div>
                ))}
                <div style={{ gridColumn: "1 / -1", fontSize: ".85rem", color: "var(--grey)", lineHeight: 1.6 }}>
                  These words are replaced for each student:{" "}
                  {renewal.placeholders.map((p) => <span key={p.key} style={{ marginRight: 10 }}><b>{p.key}</b> {p.means}</span>)}
                </div>
                <div className="pr-form-go">
                  <button className="btn btn-coral" type="button" disabled={busy} onClick={saveRenewal}>
                    {busy ? "Saving…" : "Save messages"}
                  </button>
                </div>
                <div className="pr-form-go">
                  <button className="btn ghost" type="button" onClick={() => setRDraft({ ...DEFAULT_SETTINGS, auto: rDraft.auto })}>
                    Use the standard words
                  </button>
                </div>
                <div className="pr-form-go">
                  <button className="btn ghost" type="button" onClick={() => setRDraft(null)}>Cancel</button>
                </div>
              </div>
            )}
          </section>

          <section className="pr-set">
            <h2>Needs chasing{chase.length ? ` — ${chase.length}` : ""}</h2>
            <div className="pr-rows">
              {chase.length === 0 && (
                <div className="pr-row"><div>
                  <div className="nm">Nobody is due this week.</div>
                  <div className="fx">Everyone on a paid plan has more than seven days left.</div>
                </div></div>
              )}
              {chase.map(({ student: st, status }) => (
                <div className="pr-row" key={st.id}>
                  <div>
                    <div className="nm">{st.full_name} <span style={{ color: "var(--grey)", fontWeight: 400 }}>
                      · {st.code}{st.batch ? ` · ${st.batch}` : ""}</span></div>
                    <div className="fx">
                      <span>{status.state === "overdue" ? "Ran out" : "Runs out"} {whenText(status.days)}</span>
                      <span>{status.date ? new Date(status.date).toLocaleDateString("en-GB",
                        { day: "numeric", month: "short", year: "numeric" }) : ""}</span>
                      {status.expired.length > 0 && <span>ended: {status.expired.join(", ")}</span>}
                      {status.running.length > 0 && <span>running: {status.running.join(", ")}</span>}
                    </div>
                    {st.phone && <div className="fx"><span>{st.phone}</span>
                      <span><a href={`https://wa.me/${st.phone.replace(/\D/g, "").replace(/^0+/, "")}`}
                        target="_blank" rel="noopener">WhatsApp</a></span></div>}
                    {reminderLine(st)}
                  </div>
                  <span className={"pr-band " + (status.state === "overdue" ? "lo" : "mid")}>
                    <span className="lb">{status.state === "overdue" ? "overdue" : "due"}</span>
                    {status.days !== null ? Math.abs(status.days) : ""}
                    <span className="lb">d</span>
                  </span>
                  <div className="go">
                    <button className="btn btn-coral" type="button" disabled={busy}
                      onClick={() => setPayFor({ id: st.id, areas: access[st.id] ?? [], months: 1 })}>
                      Record payment
                    </button>
                    <button className="btn ghost" type="button" disabled={busy} style={{ marginTop: 6 }}
                      onClick={() => openRemind(st)}>
                      Send reminder
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="pr-set">
            <h2>Everyone else</h2>
            <div className="pr-rows">
              {students.filter((st) => st.active)
                .map((st) => ({ st, status: feeStatus(feeRows[st.id], Date.now()) }))
                .filter((x) => x.status.state !== "overdue" && x.status.state !== "due")
                .sort((a, b) => (a.status.days ?? 1e9) - (b.status.days ?? 1e9))
                .map(({ st, status }) => (
                  <div className="pr-row" key={st.id}>
                    <div>
                      <div className="nm">{st.full_name} <span style={{ color: "var(--grey)", fontWeight: 400 }}>
                        · {st.code}</span></div>
                      <div className="fx">
                        {status.state === "ok" && <span>paid until {new Date(status.date!)
                          .toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>}
                        {status.state === "open" && <span>no end date — opened by you</span>}
                        {status.state === "none" && <span>no modules set</span>}
                        {status.open.length > 0 && status.state !== "open" &&
                          <span>also open: {status.open.join(", ")}</span>}
                      </div>
                      {reminderLine(st)}
                    </div>
                    <span className={"pr-band " + (status.state === "ok" ? "hi" : "none")}>
                      {status.state === "ok" ? `${status.days}d` : "—"}
                    </span>
                    <div className="go">
                      <button className="btn ghost" type="button" disabled={busy}
                        onClick={() => setPayFor({ id: st.id, areas: access[st.id] ?? [], months: 1 })}>
                        Record payment
                      </button>
                      <button className="btn ghost" type="button" disabled={busy} style={{ marginTop: 6 }}
                        onClick={() => openRemind(st)}>
                        Send message
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </section>
        </>
      )}

      {remind && (() => {
        const who = students.find((x) => x.id === remind.id);
        return (
          <div className="pr-form" style={{ marginTop: 18 }} id="remind-box">
            <div style={{ gridColumn: "1 / -1" }}>
              <h2 style={{ margin: "0 0 4px" }}>Message to {who?.full_name}</h2>
              <p style={{ color: "var(--grey)", fontSize: ".88rem", margin: "0 0 4px" }}>
                {remind.kind === "before" ? "Started from your “ending soon” message." :
                  remind.kind === "ended" ? "Started from your “has ended” message." :
                  "This student has no end date, so write your own message."} Change anything before sending.
                {who && <> Joined {shortDate(who.created_at)}.</>}
              </p>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label htmlFor="m-title">Subject</label>
              <input id="m-title" maxLength={80} value={remind.title}
                onChange={(e) => setRemind({ ...remind, title: e.target.value })} />
              <label htmlFor="m-text">Message</label>
              <textarea id="m-text" rows={6} maxLength={1000} className="pr-textarea" value={remind.text}
                onChange={(e) => setRemind({ ...remind, text: e.target.value })} />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label>Send by</label>
              <div className="pr-access">
                <label>
                  <input type="checkbox" checked={remind.email} disabled={!who?.email}
                    onChange={(e) => setRemind({ ...remind, email: e.target.checked })} />
                  Email {who?.email ? `(${who.email})` : "— no email saved"}
                </label>
                <label>
                  <input type="checkbox" checked={remind.push}
                    onChange={(e) => setRemind({ ...remind, push: e.target.checked })} />
                  Phone notification (if they turned reminders on)
                </label>
              </div>
            </div>
            <div className="pr-form-go">
              <button className="btn btn-coral" type="button" onClick={sendRemind}
                disabled={busy || !remind.title.trim() || !remind.text.trim() || (!remind.email && !remind.push)}>
                {busy ? "Sending…" : "Send now"}
              </button>
            </div>
            {who?.phone && (
              <div className="pr-form-go">
                <a className="btn ghost" href={waText(who.phone, remind.text)} target="_blank" rel="noopener">
                  Send on WhatsApp
                </a>
              </div>
            )}
            <div className="pr-form-go">
              <button className="btn ghost" type="button" onClick={() => setRemind(null)}>Close</button>
            </div>
            {remindResult && <div style={{ gridColumn: "1 / -1", marginTop: 10, fontWeight: 600 }}>{remindResult}</div>}
          </div>
        );
      })()}

      {payFor && (() => {
        const who = students.find((x) => x.id === payFor.id);
        return (
          <div className="pr-form" style={{ marginTop: 18 }}>
            <div style={{ gridColumn: "1 / -1" }}>
              <h2 style={{ margin: "0 0 4px" }}>Record a payment — {who?.full_name}</h2>
              <p style={{ color: "var(--grey)", fontSize: ".88rem", margin: "0 0 10px" }}>
                For cash or UPI taken at the centre. This adds the months to whatever time is left,
                so renewing early never loses days.
              </p>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label>Months paid for</label>
              <div className="pr-chips">
                {[1, 3].map((m) => (
                  <button key={m} type="button"
                    className={payFor.months === m ? "on" : ""}
                    onClick={() => setPayFor({ ...payFor, months: m as 1 | 3 })}>
                    {m} month{m === 1 ? "" : "s"}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <label>Which modules</label>
              <div className="pr-access">
                {AREAS.map((a) => (
                  <label key={a.key}>
                    <input type="checkbox" checked={payFor.areas.includes(a.key)}
                      onChange={(e) => setPayFor({
                        ...payFor,
                        areas: e.target.checked
                          ? [...payFor.areas, a.key]
                          : payFor.areas.filter((k) => k !== a.key),
                      })} />
                    {a.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="pr-form-go">
              <button className="btn btn-coral" type="button" disabled={busy || !payFor.areas.length}
                onClick={recordPayment}>
                {busy ? "Saving…" : `Add ${payFor.months} month${payFor.months === 1 ? "" : "s"}`}
              </button>
            </div>
            <div className="pr-form-go">
              <button className="btn ghost" type="button" onClick={() => setPayFor(null)}>Cancel</button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
