import { supabase } from './supabase';

// Send a message to a lead AS A HUMAN AGENT.
// The Meta access token must never touch the browser, so the actual send happens
// in the `send-whatsapp` Supabase Edge Function (see supabase/functions/). It:
//   1) verifies the caller is a logged-in CRM user,
//   2) sends the text via the Meta WhatsApp Cloud API using the secret token,
//   3) logs it to `messages` (role='assistant') so it shows in the chat and the
//      bot's history stays consistent when it resumes.
// invoke() automatically attaches the user's session JWT for the auth check.
export async function sendAgentMessage(
  phone: string,
  message: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) {
    // Local/mock mode: no backend to send through.
    return { ok: false, error: 'not-configured' };
  }
  const { data, error } = await supabase.functions.invoke('send-whatsapp', {
    body: { phone, message },
  });
  if (error) {
    console.error('[agent] send error:', error.message);
    return { ok: false, error: error.message };
  }
  if (data && (data as { error?: string }).error) {
    return { ok: false, error: (data as { error: string }).error };
  }
  return { ok: true };
}
