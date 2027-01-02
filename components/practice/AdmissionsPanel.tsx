"use client";

/* Teacher area → Admissions. Lists forms from /admission (lib/admissions.ts)
 * and turns one into a student login with one click.
 *
 * The server decides what each person may see: the owner gets the whole form,
 * other teachers only name, course, plan, timing, qualification and phone.
 * This component just shows whatever came back. */

import { useCallback, useEffect, useState } from "react";

type Adm = {
  id: string; created_at: string; status: "new" | "approved" | "rejected";
  full_name: string; phone: string; course: string | null; plan: string | null;
  timing: string | null; qualification: string | null; heard_from: string | null;
  is_minor: boolean; guardian_consent: boolean; guardian_checked: boolean;
  student_id: string | null; handled_at: string | null;
  guardian?: string | null; dob?: string | null; gender?: string | null;
  email?: string | null; address?: string | null; consent_at?: string | null; consent_version?: string | null;
};

const AREAS = [
  { key: "academic", label: "IELTS Academic" }, { key: "gt", label: "IELTS GT" },
  { key: "english", label: "English" }, { key: "pte", label: "PTE" },
  { key: "german", label: "German" }, { key: "french", label: "French" }, { key: "italian", label: "Italian" }, { key: "punjabi", label: "Punjabi" },
];

/* the same guess as lib/access.ts areasForCourse, for the ticks shown first */
function guessAreas(course: string | null): string[] {
  const c = course ?? "";
  if (/pte/i.test(c)) return ["pte"];
  if (/german|deutsch/i.test(c)) return ["german"];
  if (/french|fran[cç]ais/i.test(c)) return ["french"];
  if (/italian|italiano/i.test(c)) return ["italian"];
  if (/punjabi/i.test(c)) return ["punjabi"];
  if (/english|spoken/i.test(c)) return ["english"];
  if (/ielts/i.test(c)) return ["academic", "gt"];
  return [];
}
const rnd = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => String(b % 10)).join("");
const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

export default function AdmissionsPanel({ onStudentMade }: { onStudentMade?: () => void }) {
  const [rows, setRows] = useState<Adm[] | null>(null);
  const [owner, setOwner] = useState(false);
  const [ownerCodeSet, setOwnerCodeSet] = useState(false);
  const [filter, setFilter] = useState<"new" | "approved" | "rejected" | "all">("new");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [approving, setApproving] = useState<{ id: string; code: string; pin: string; batch: string; access: string[]; guardian: boolean } | null>(null);
  const [made, setMade] = useState<{ name: string; code: string; pin: string } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/practice/teacher?admissions=1", { cache: "no-store" });
    const d = await res.json().catch(() => ({}));
    setRows(d.admissions ?? []);
    setOwner(Boolean(d.owner)); setOwnerCodeSet(Boolean(d.ownerCodeSet));
    setErr(d.error ?? "");
  }, []);
  useEffect(() => { load(); }, [load]);

  async function post(payload: Record<string, unknown>): Promise<Record<string, unknown> | null> {
    setErr(""); setBusy(true);
    try {
      const res = await fetch("/api/practice/teacher", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || d.error) { setErr(d.error ?? "Something went wrong."); return null; }
      return d;
    } finally { setBusy(false); }
  }

  function startApprove(a: Adm) {
    setMade(null);
    setApproving({ id: a.id, code: "PEC-" + rnd(4), pin: rnd(6), batch: a.timing ?? "", access: guessAreas(a.course), guardian: a.guardian_checked });
  }

  async function approve(a: Adm) {
    if (!approving) return;
    const d = await post({ action: "admissionApprove", id: a.id, code: approving.code, pin: approving.pin, batch: approving.batch, access: approving.access, guardianChecked: approving.guardian });
    if (!d) return;
    setMade({ name: a.full_name, code: approving.code, pin: approving.pin });
    if (d.warning) setErr(String(d.warning));
    setApproving(null); load(); onStudentMade?.();
  }

  async function setStatus(a: Adm, status: "new" | "rejected") {
    if (await post({ action: "admissionStatus", id: a.id, status })) load();
  }
  async function erase(a: Adm) {
    if (!window.confirm(`Delete ${a.full_name}'s admission form permanently? Use this when someone asks for their details to be erased. It cannot be undone. (Their student login, if any, is not touched.)`)) return;
    if (await post({ action: "admissionDelete", id: a.id })) load();
  }

  const list = (rows ?? []).filter((a) => filter === "all" || a.status === filter);
  const count = (s: string) => (rows ?? []).filter((a) => a.status === s).length;

  return (
    <section className="pr-set">
      <h2>Admission forms</h2>
      <div className="pr-note" style={{ marginBottom: 12 }}>
        Forms sent from <b>pioneermorinda.com/admission</b>, newest first. <b>Approve</b> makes the student&apos;s login
        from the form. Give them the code and PIN shown.
        {owner
          ? ownerCodeSet
            ? <> You are signed in as the <b>owner</b> and see the full forms. Other teachers see name, course, plan, timing and phone only.</>
            : <> Everyone signed in with the teacher code sees the full forms. To keep date of birth, guardian, address and email for yourself only, add <b>OWNER_CODE</b> (a different code, 12+ characters) in Vercel → Settings → Environment Variables and redeploy, then sign in with it.</>
          : <> Date of birth, guardian, address and email are visible to the owner only.</>}
      </div>

      <div className="pr-chips" style={{ marginBottom: 12 }}>
        {([["new", "New"], ["approved", "Approved"], ["rejected", "Rejected"], ["all", "All"]] as const).map(([k, l]) => (
          <button key={k} type="button" className={filter === k ? "on" : undefined} onClick={() => setFilter(k)}>
            {l} {k !== "all" && <b>{count(k)}</b>}
          </button>
        ))}
      </div>

      {made && (
        <div className="pr-note">
          <b>Give this to {made.name}:</b> code <b>{made.code}</b>, PIN <b>{made.pin}</b>.
          <br />Write it down now. The PIN is stored scrambled and cannot be read back later.
        </div>
      )}
      {err && <div className="pr-err">{err}</div>}

      {rows === null ? (
        <div className="pr-note">Loading…</div>
      ) : (
        <div className="pr-rows">
          {list.length === 0 && <div className="pr-row"><div className="nm">{rows.length ? "No forms here." : "No admission forms yet."}</div></div>}
          {list.map((a) => (
            <div className="pr-row" key={a.id} style={{ display: "block" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "flex-start" }}>
                <div>
                  <div className="nm">{a.full_name}{a.course ? ` · ${a.course}` : ""}</div>
                  <div className="fx">
                    <span>{when(a.created_at)}</span>
                    {a.plan && <span>{a.plan}</span>}
                    {a.timing && <span>{a.timing}</span>}
                    <span><a href={`tel:+91${a.phone}`}>{a.phone}</a></span>
                    {a.is_minor && <span style={{ background: "#fff8ec", color: "#8a4b00", fontWeight: 700 }}>Under 18{a.guardian_checked ? " · guardian confirmed" : " · confirm with guardian"}</span>}
                    {a.status !== "new" && <span style={{ fontWeight: 700 }}>{a.status === "approved" ? "✓ Approved" : "Rejected"}</span>}
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button className="btn btn-outline" type="button" style={{ padding: "7px 13px", fontSize: "0.8rem", minHeight: 38 }}
                          onClick={() => setOpenId(openId === a.id ? null : a.id)}>{openId === a.id ? "Hide" : "Details"}</button>
                  {a.status === "new" && (
                    <>
                      <button className="btn" type="button" style={{ padding: "7px 13px", fontSize: "0.8rem", minHeight: 38 }} disabled={busy} onClick={() => startApprove(a)}>Approve</button>
                      <button className="btn btn-outline" type="button" style={{ padding: "7px 13px", fontSize: "0.8rem", minHeight: 38 }} disabled={busy} onClick={() => setStatus(a, "rejected")}>Reject</button>
                    </>
                  )}
                  {a.status === "rejected" && (
                    <button className="btn btn-outline" type="button" style={{ padding: "7px 13px", fontSize: "0.8rem", minHeight: 38 }} disabled={busy} onClick={() => setStatus(a, "new")}>Move back to New</button>
                  )}
                  {owner && (
                    <button className="btn btn-outline" type="button" style={{ padding: "7px 13px", fontSize: "0.8rem", minHeight: 38, color: "#b91c1c", borderColor: "#b91c1c" }} disabled={busy} onClick={() => erase(a)}>Delete</button>
                  )}
                </div>
              </div>

              {openId === a.id && (
                <div style={{ marginTop: 10, fontSize: "0.88rem", lineHeight: 1.7 }}>
                  {a.qualification && <div><b>Qualification:</b> {a.qualification}</div>}
                  {a.heard_from && <div><b>Heard about us:</b> {a.heard_from}</div>}
                  {owner && <>
                    {a.guardian && <div><b>Parent / guardian:</b> {a.guardian}</div>}
                    {a.dob && <div><b>Date of birth:</b> {a.dob}</div>}
                    {a.gender && <div><b>Gender:</b> {a.gender}</div>}
                    {a.email && <div><b>Email:</b> {a.email}</div>}
                    {a.address && <div><b>Address:</b> {a.address}</div>}
                    {a.consent_at && <div style={{ color: "var(--grey)" }}>Agreed to the privacy notice {when(a.consent_at)} (version {a.consent_version}){a.is_minor ? `; guardian consent ticked: ${a.guardian_consent ? "yes" : "no"}` : ""}.</div>}
                  </>}
                  {!owner && <div style={{ color: "var(--grey)" }}>Other details are visible to the owner only.</div>}
                </div>
              )}

              {approving?.id === a.id && (
                <div className="pr-form" style={{ marginTop: 12 }}>
                  <div>
                    <label>Student code</label>
                    <input value={approving.code} onChange={(e) => setApproving({ ...approving, code: e.target.value.toUpperCase() })} />
                  </div>
                  <div>
                    <label>PIN (4–8 digits)</label>
                    <input value={approving.pin} inputMode="numeric" onChange={(e) => setApproving({ ...approving, pin: e.target.value.replace(/\D/g, "").slice(0, 8) })} />
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label>Batch</label>
                    <input value={approving.batch} placeholder="Morning, Evening…" onChange={(e) => setApproving({ ...approving, batch: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <label>Modules this login opens</label>
                    <div className="pr-chips">
                      {AREAS.map((m) => (
                        <button key={m.key} type="button" className={approving.access.includes(m.key) ? "on" : undefined}
                                onClick={() => setApproving({ ...approving, access: approving.access.includes(m.key) ? approving.access.filter((x) => x !== m.key) : [...approving.access, m.key] })}>
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  {a.is_minor && (
                    <label style={{ gridColumn: "1 / -1", display: "flex", gap: 10, alignItems: "flex-start", textTransform: "none", fontWeight: 600, background: "#fff8ec", border: "1.5px solid #d9780b", borderRadius: 10, padding: "10px 12px" }}>
                      <input type="checkbox" checked={approving.guardian} style={{ width: "auto", marginTop: 3 }}
                             onChange={(e) => setApproving({ ...approving, guardian: e.target.checked })} />
                      Guardian confirmed: I called the parent or guardian{owner && a.guardian ? ` (${a.guardian})` : ""} and they agreed to this admission and to their child&apos;s details being used.
                    </label>
                  )}
                  <div className="pr-form-go">
                    <button className="btn" type="button" disabled={busy || !approving.access.length || (a.is_minor && !approving.guardian)} onClick={() => approve(a)}>Make login &amp; approve</button>
                    <button className="btn btn-outline" type="button" onClick={() => setApproving(null)}>Cancel</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
