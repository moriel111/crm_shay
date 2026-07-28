import { supabase } from './supabase';

export type AiAction = 'suggest' | 'rephrase' | 'shorten' | 'summarize' | 'insights';

// Calls the `ai-assist` Edge Function (holds the Anthropic key server-side).
// The function reads the lead + conversation itself; the client only passes the
// action and phone (plus a draft for rephrase/shorten).
export async function aiAssist(
  action: AiAction,
  phone: string,
  draft?: string
): Promise<{ ok: boolean; text?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'not-configured' };
  const { data, error } = await supabase.functions.invoke('ai-assist', {
    body: { action, phone, draft },
  });
  if (error) {
    console.error('[ai-assist] error:', error.message);
    return { ok: false, error: error.message };
  }
  if (data && (data as { error?: string }).error) {
    return { ok: false, error: (data as { error: string }).error };
  }
  return { ok: true, text: (data as { text?: string }).text ?? '' };
}
