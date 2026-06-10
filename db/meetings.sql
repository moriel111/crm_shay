-- Run this in the Supabase SQL editor (same project as the bot + crm.sql).
-- Creates the in-CRM meetings calendar. Authenticated users only.

create table if not exists meetings (
  id          uuid primary key default gen_random_uuid(),
  lead_id     uuid references leads(id) on delete set null,
  lead_name   text not null,
  lead_phone  text,
  title       text not null,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  notes       text,
  status      text not null default 'scheduled', -- scheduled | done | canceled
  created_at  timestamptz default now()
);

create index if not exists meetings_starts_at_idx on meetings (starts_at);

-- Row Level Security — logged-in CRM users only (anon key alone gets nothing).
alter table meetings enable row level security;

-- Clean up any older permissive policies (safe to run repeatedly).
drop policy if exists "crm anon read meetings"   on meetings;
drop policy if exists "crm anon insert meetings" on meetings;
drop policy if exists "crm anon update meetings" on meetings;
drop policy if exists "crm anon delete meetings" on meetings;
drop policy if exists "crm read meetings"        on meetings;
drop policy if exists "crm insert meetings"      on meetings;
drop policy if exists "crm update meetings"      on meetings;
drop policy if exists "crm delete meetings"      on meetings;

create policy "crm read meetings"   on meetings for select to authenticated using (true);
create policy "crm insert meetings" on meetings for insert to authenticated with check (true);
create policy "crm update meetings" on meetings for update to authenticated using (true) with check (true);
create policy "crm delete meetings" on meetings for delete to authenticated using (true);

-- Live updates in the calendar.
alter publication supabase_realtime add table meetings;
