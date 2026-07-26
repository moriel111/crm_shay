-- Run this in the Supabase SQL editor (same project the WhatsApp bot writes to).
-- Adds the "human handoff" support columns to the bot's `leads` table.
-- Run AFTER db/crm.sql (which enables RLS + realtime on leads/messages).

-- 1) Handoff columns on `leads`.
--    bot_paused: when true, the bot stays silent for THIS phone (a human agent is
--    handling the conversation). The bot already honours this flag per-lead.
--    emailed_at: set once a "new lead" notification email has been sent, so we
--    never email the same lead twice.
alter table leads add column if not exists bot_paused boolean default false;
alter table leads add column if not exists emailed_at timestamptz;

-- 2) The agent's outgoing messages are written to `messages` by the Edge Function
--    using the service_role key (which bypasses RLS), so no extra INSERT policy is
--    needed for the browser. The CRM only READS messages (policy from db/crm.sql)
--    and toggles leads.bot_paused via the existing "crm update leads" policy.

-- 3) Realtime on leads + messages is already enabled in db/crm.sql. If you skipped
--    it, uncomment:
-- alter publication supabase_realtime add table leads;
-- alter publication supabase_realtime add table messages;
