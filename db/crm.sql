-- Run this in the Supabase SQL editor (same project the WhatsApp bot writes to).
-- Adds CRM-owned columns to the bot's `leads` table and locks access down so
-- ONLY logged-in CRM users (Supabase Auth) can read/write. The bot is unaffected
-- because it uses the service_role key, which bypasses RLS entirely.

-- 1) CRM-owned columns. Kept separate from the bot's columns so the bot's
--    per-turn upsert (which never sets these) can't overwrite manual edits.
alter table leads add column if not exists crm_status     text;
alter table leads add column if not exists crm_department text;
alter table leads add column if not exists crm_value      numeric;
alter table leads add column if not exists crm_note       text;
alter table leads add column if not exists crm_email      text;
alter table leads add column if not exists crm_deleted    boolean default false;

-- 2) Row Level Security — authenticated users only.
alter table leads enable row level security;

-- Clean up any older permissive policies (safe to run repeatedly).
drop policy if exists "crm anon read leads"   on leads;
drop policy if exists "crm anon update leads" on leads;
drop policy if exists "crm read leads"        on leads;
drop policy if exists "crm update leads"      on leads;

-- `to authenticated` = the public anon key alone gets NOTHING; a user must be
-- logged in. This is what makes the deployed CRM safe to expose.
create policy "crm read leads"   on leads for select to authenticated using (true);
create policy "crm update leads" on leads for update to authenticated using (true) with check (true);

-- 3) Conversation history (messages) — read-only, authenticated users only.
alter table messages enable row level security;

drop policy if exists "crm anon read messages" on messages;
drop policy if exists "crm read messages"      on messages;

create policy "crm read messages" on messages for select to authenticated using (true);

-- 4) Realtime: let the CRM receive live INSERT/UPDATE events from the bot.
alter publication supabase_realtime add table leads;
alter publication supabase_realtime add table messages;
