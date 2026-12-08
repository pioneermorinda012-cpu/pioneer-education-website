-- Admission forms — run this once in the Supabase SQL editor (after schema.sql).
-- Safe to run again.
--
-- The admission form on /admission saves here as well as to the Google Sheet,
-- so the Teacher area can list new forms and turn one into a student login
-- with one click.
--
-- Privacy (India's DPDP Act 2023 / DPDP Rules 2025):
--  * Row Level Security is ON with no policies, like every other table here:
--    the browser can read nothing; only the website's server (service-role
--    key) can. Students never see this table.
--  * consent_at / consent_version record when the person agreed to the
--    notice on the form, and which wording they saw.
--  * is_minor is worked out from the date of birth. An under-18 form must
--    carry the guardian's consent, and a teacher must tick "guardian
--    confirmed" before it can be approved.
--  * The owner can delete a form from the Teacher area when someone asks for
--    their data to be erased.

create table if not exists admissions (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  status           text not null default 'new' check (status in ('new','approved','rejected')),
  full_name        text not null,
  guardian         text,
  dob              date,
  gender           text,
  phone            text not null,
  email            text,
  address          text,
  course           text,
  plan             text,
  timing           text,
  qualification    text,
  heard_from       text,
  is_minor         boolean not null default false,
  guardian_consent boolean not null default false,
  guardian_checked boolean not null default false,  -- a teacher confirmed with the guardian
  consent_at       timestamptz,
  consent_version  text,
  student_id       uuid references students(id) on delete set null,
  handled_at       timestamptz
);
create index if not exists admissions_status_idx on admissions (status, created_at desc);
create index if not exists admissions_student_idx on admissions (student_id) where student_id is not null;

alter table admissions enable row level security;
-- No policies on purpose: only the server's service-role key can read or write.

notify pgrst, 'reload schema';
