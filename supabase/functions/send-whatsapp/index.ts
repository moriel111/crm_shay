// Supabase Edge Function: send-whatsapp
// Sends a WhatsApp message AS A HUMAN AGENT, keeping the Meta access token secret.
//
// Deploy:   supabase functions deploy send-whatsapp
// Secrets:  supabase secrets set META_ACCESS_TOKEN=... [META_PHONE_NUMBER_ID=...]
//           (SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY are
//            injected automatically by Supabase.)
//
// The CRM calls this via supabase.functions.invoke('send-whatsapp', { body }),
// which attaches the logged-in user's JWT — so only authenticated staff can send.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const META_TOKEN = Deno.env.get('META_ACCESS_TOKEN')!;
const META_PHONE_NUMBER_ID = Deno.env.get('META_PHONE_NUMBER_ID') ?? '1167318596467072';
const META_API_VERSION = Deno.env.get('META_API_VERSION') ?? 'v22.0';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  try {
    // 1) Require a logged-in CRM user (staff only).
    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authErr,
    } = await userClient.auth.getUser();
    if (authErr || !user) return json({ error: 'unauthorized' }, 401);

    // 2) Validate input.
    const { phone, message } = await req.json();
    const to = String(phone ?? '').replace(/[^\d]/g, '');
    const body = String(message ?? '').trim();
    if (!to || !body) return json({ error: 'phone and message are required' }, 400);

    // 3) Send via Meta WhatsApp Cloud API — token stays server-side.
    const metaRes = await fetch(
      `https://graph.facebook.com/${META_API_VERSION}/${META_PHONE_NUMBER_ID}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${META_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { body },
        }),
      }
    );
    const metaJson = await metaRes.json();
    if (!metaRes.ok) {
      console.error('[send-whatsapp] meta error:', JSON.stringify(metaJson));
      return json({ error: 'meta_send_failed', detail: metaJson }, 502);
    }

    // 4) Log the agent message (role='assistant') so it shows in the conversation
    //    and the bot's history stays consistent when it resumes. service_role
    //    bypasses RLS. Also bump the lead's updated_at so the inbox re-sorts.
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { error: insErr } = await admin
      .from('messages')
      .insert({ phone: to, role: 'assistant', content: body });
    if (insErr) console.error('[send-whatsapp] insert error:', insErr.message);
    await admin.from('leads').update({ updated_at: new Date().toISOString() }).eq('phone', to);

    return json({ ok: true });
  } catch (e) {
    console.error('[send-whatsapp] threw:', e);
    return json({ error: String((e as Error)?.message ?? e) }, 500);
  }
});
