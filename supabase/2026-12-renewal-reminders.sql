-- Renewal reminders — run this once in the Supabase SQL editor. Safe to run again.
--
-- Keeps the teacher's own reminder messages (Teacher area → Fees →
-- "Renewal reminders"). Until this has been run, the website uses the
-- standard messages and still sends them; only saving your own wording needs
-- this table.
--
-- Row Level Security is ON with no policies, like every other table here:
-- only the website's server (service-role key) can read or write it.

create table if not exists site_settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);

alter table site_settings enable row level security;
