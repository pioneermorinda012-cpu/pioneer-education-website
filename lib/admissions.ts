/* SERVER ONLY. Admission forms in Supabase (supabase/2026-12-admissions.sql).
 * Never import this from a file marked "use client".
 *
 * Who sees what (the Teacher area):
 *  - the owner (signed in with OWNER_CODE, or with TEACHER_CODE when no
 *    OWNER_CODE is set) sees the whole form;
 *  - other teachers see only what they need to place a student in a batch:
 *    name, course, plan, timing, qualification and phone. Date of birth,
 *    gender, guardian, address and email are never sent to their browser.
 */

const BASE = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/** Bump this whenever the notice on the admission form changes. */
export const CONSENT_VERSION = "2026-12-08";

export function admissionsReady(): boolean {
  return Boolean(BASE && KEY);
}

async function rest(path: string, init: RequestInit = {}) {
  if (!admissionsReady()) throw new Error("Supabase is not configured");
  const res = await fetch(`${BASE}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${KEY}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export type Admission = {
  id: string;
  created_at: string;
  status: "new" | "approved" | "rejected";
  full_name: string;
  phone: string;
  course: string | null;
  plan: string | null;
  timing: string | null;
  qualification: string | null;
  heard_from: string | null;
  is_minor: boolean;
  guardian_consent: boolean;
  guardian_checked: boolean;
  student_id: string | null;
  handled_at: string | null;
  /* owner only */
  guardian?: string | null;
  dob?: string | null;
  gender?: string | null;
  email?: string | null;
  address?: string | null;
  consent_at?: string | null;
  consent_version?: string | null;
};

const BASIC = "id,created_at,status,full_name,phone,course,plan,timing,qualification,heard_from,is_minor,guardian_consent,guardian_checked,student_id,handled_at";
const FULL = BASIC + ",guardian,dob,gender,email,address,consent_at,consent_version";
const cols = (owner: boolean) => (owner ? FULL : BASIC);

/** Age in whole years on the given day, or null for a missing/odd date. */
export function ageOn(dob: string, on = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob || "");
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < 1900 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  let age = on.getFullYear() - y;
  if (on.getMonth() + 1 < mo || (on.getMonth() + 1 === mo && on.getDate() < d)) age--;
  return age >= 0 && age < 120 ? age : null;
}

const s = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Saves one form from /admission. Throws if the table is missing. */
export async function saveAdmission(data: Record<string, unknown>): Promise<void> {
  const dob = s(data.dob, 10);
  const age = ageOn(dob);
  await rest("admissions", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      full_name: s(data.name),
      guardian: s(data.guardian) || null,
      dob: age === null ? null : dob,
      gender: s(data.gender, 30) || null,
      phone: s(data.phone, 20),
      email: s(data.email).toLowerCase() || null,
      address: s(data.address, 600) || null,
      course: s(data.course) || null,
      plan: s(data.plan) || null,
      timing: s(data.timing) || null,
      qualification: s(data.qualification) || null,
      heard_from: s(data.heardFrom) || null,
      is_minor: age !== null && age < 18,
      guardian_consent: data.guardianConsent === true,
      consent_at: new Date().toISOString(),
      consent_version: CONSENT_VERSION,
    }),
  });
}

export async function listAdmissions(owner: boolean, limit = 300): Promise<Admission[]> {
  const rows = await rest(`admissions?select=${cols(owner)}&order=created_at.desc&limit=${limit}`);
  return Array.isArray(rows) ? rows : [];
}

export async function admissionById(id: string, owner: boolean): Promise<Admission | null> {
  const rows = await rest(`admissions?id=eq.${encodeURIComponent(id)}&select=${cols(owner)}&limit=1`);
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

/** The form a student's login was made from, if any. */
export async function admissionForStudent(studentId: string, owner: boolean): Promise<Admission | null> {
  const rows = await rest(`admissions?student_id=eq.${encodeURIComponent(studentId)}&select=${cols(owner)}&order=created_at.desc&limit=1`);
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

export async function updateAdmission(id: string, patch: Partial<Pick<Admission,
  "status" | "student_id" | "guardian_checked" | "handled_at">>): Promise<void> {
  await rest(`admissions?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(patch),
  });
}

/** Erasure on request. Owner only — the route checks that. */
export async function deleteAdmission(id: string): Promise<void> {
  await rest(`admissions?id=eq.${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { Prefer: "return=minimal" },
  });
}

/** A readable message when the table has not been created yet. */
export function admissionsError(e: unknown): string {
  const msg = String((e as Error)?.message ?? e);
  return /admissions/.test(msg) && /exist|relation|schema|PGRST/i.test(msg)
    ? "The admissions table is missing — run supabase/2026-12-admissions.sql in the Supabase SQL editor."
    : msg.slice(0, 200);
}
