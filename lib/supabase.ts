import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// The CRM is a browser app, so it connects with the PUBLIC anon key — never the
// service-role key (that one lives only in the WhatsApp bot's server env).
// Row Level Security on the `leads` table is what gates access; see db/crm.sql.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

if (!isSupabaseConfigured) {
  // Mirrors the bot's behaviour: degrade gracefully to local mock data in dev.
  console.warn(
    '⚠️ Supabase not configured (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY). ' +
      'CRM is running on local mock data — bot leads will not appear.'
  );
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string)
  : null;
