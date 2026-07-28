// Supabase Edge Function: ai-assist
// AI helper for sales reps in the agent inbox — suggests replies, rephrases,
// shortens, and summarizes the WhatsApp conversation. Uses OpenAI (same provider
// and key as the bot). Keeps the key server-side; only logged-in CRM users can call it.
//
// Deploy:   supabase functions deploy ai-assist
// Secrets:  supabase secrets set OPENAI_API_KEY=sk-...  [OPENAI_MODEL=gpt-5.5]
//           (SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY are injected.)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import OpenAI from 'https://esm.sh/openai@4.104.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')!;

const openai = new OpenAI({ apiKey: OPENAI_API_KEY });

// Same model strategy as the bot: primary first, gpt-4o as a safety fallback.
const MODELS = [...new Set([Deno.env.get('OPENAI_MODEL') || 'gpt-5.5', 'gpt-5.5', 'gpt-4o'])];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const INSURANCE_LABELS: Record<string, string> = {
  travel: 'ביטוח נסיעות לחו״ל', health: 'ביטוח בריאות', life: 'ביטוח חיים',
  car: 'ביטוח רכב', home: 'ביטוח דירה', business: 'ביטוח עסק', pension: 'פנסיה',
  mortgage: 'ביטוח משכנתא', long_term_care: 'ביטוח סיעודי', accident: 'תאונות אישיות',
};

const SYSTEM = `אתה עוזר AI לנציגי שירות ומכירות בסוכנות הביטוח של שי מוריאל.
המטרה שלך: לעזור לנציג לענות ללקוחות בוואטסאפ בעברית — מקצועי, חם, ותמציתי.
הבוט/הנציג הוא "נציג פניות ראשוני": מזהה איזה ביטוח הלקוח צריך, אוסף פרטים בהדרגה,
לא נותן מחירים או הצעות מחיר, ומתאם שיחה חוזרת עם נציג אנושי (שואל אילו ימים ושעות נוחים).
לביטוח נסיעות לחו״ל אפשר להפנות את הלקוח לקישור ההפקה העצמית של הראל.
כללים: אל תמציא עובדות, מחירים או כיסויים. כתוב בעברית טבעית.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  try {
    // 1) Require a logged-in CRM user.
    const authHeader = req.headers.get('Authorization') ?? '';
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authErr } = await userClient.auth.getUser();
    if (authErr || !user) return json({ error: 'unauthorized' }, 401);

    // 2) Input.
    const { action, phone, draft } = await req.json();
    const to = String(phone ?? '').replace(/[^\d]/g, '');
    if (!to) return json({ error: 'phone is required' }, 400);

    // 3) Pull the lead + conversation (service role bypasses RLS).
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
    const [{ data: lead }, { data: messages }] = await Promise.all([
      admin.from('leads').select('*').eq('phone', to).maybeSingle(),
      admin.from('messages').select('role, content, created_at').eq('phone', to)
        .order('created_at', { ascending: true }).limit(60),
    ]);

    const line = lead?.insurance_type ? (INSURANCE_LABELS[lead.insurance_type] ?? lead.insurance_type) : '';
    const leadCtx = lead ? [
      lead.name && `שם: ${lead.name}`,
      line && `סוג ביטוח: ${line}`,
      lead.destination && `יעד: ${lead.destination}`,
      lead.travel_dates && `תאריכי נסיעה: ${lead.travel_dates}`,
      lead.num_travelers && `נוסעים: ${lead.num_travelers}`,
      lead.medical_conditions && `מצב רפואי: ${lead.medical_conditions}`,
      lead.current_insurer && `חברת ביטוח נוכחית: ${lead.current_insurer}`,
      lead.needs && `צורך: ${lead.needs}`,
      lead.urgency && `דחיפות: ${lead.urgency}`,
      lead.lead_status && `טמפרטורה: ${lead.lead_status}`,
    ].filter(Boolean).join('\n') : '(אין פרטי ליד)';

    const convo = (messages ?? [])
      .map((m: { role: string; content: string }) =>
        `${m.role === 'user' ? 'לקוח' : 'נציג'}: ${m.content}`)
      .join('\n') || '(אין הודעות עדיין)';

    // 4) Per-action instruction.
    let task = '';
    if (action === 'summarize') {
      task = 'סכם את השיחה ב-3 נקודות קצרות בעברית: מה הלקוח צריך, מה כבר ידוע לנו, ומה חסר או מה הצעד הבא. החזר רק את הסיכום.';
    } else if (action === 'insights') {
      task = `אתה מאמן מכירות מנוסה בתחום הביטוח. נתח את הלקוח ואת השיחה, ותן לנציג תובנות קצרות, חדות ומעשיות בעברית שיעזרו לו לסגור טוב יותר. החזר בנקודות (•):
• מה חשוב ללקוח והמניע האמיתי שלו
• רמת המוכנות והדחיפות לסגירה
• חששות או התנגדויות אפשריים — ואיך לענות עליהם
• הצעד הבא המומלץ שיקדם את הסגירה
תמציתי ומעשי, בלי הקדמות ובלי מחירים.`;
    } else if (action === 'rephrase') {
      task = `נסח מחדש את הטיוטה הבאה של הנציג — מקצועי, ברור וחם, שומר על אותה כוונה. החזר רק את הטקסט.\n\nטיוטה:\n${draft ?? ''}`;
    } else if (action === 'shorten') {
      task = `קצר את הטיוטה הבאה לגרסה תמציתית בעברית ששומרת על המסר. החזר רק את הטקסט.\n\nטיוטה:\n${draft ?? ''}`;
    } else {
      task = 'כתוב הצעת תשובה אחת ללקוח בעברית, קצרה (1–3 משפטים), שממשיכה את השיחה באופן טבעי — אוספת את הפרט החסר הבא, או מציעה לתאם שיחה עם נציג. החזר רק את טקסט התשובה, בלי הקדמות ובלי מרכאות.';
    }

    const userPrompt = `פרטי הליד:\n${leadCtx}\n\nהשיחה עד כה:\n${convo}\n\nמשימה: ${task}`;

    // 5) Ask OpenAI — try the primary model, fall back if it fails (like the bot).
    let text = '';
    let lastErr: unknown = null;
    for (const model of MODELS) {
      try {
        const r = await openai.chat.completions.create({
          model,
          messages: [
            { role: 'system', content: SYSTEM },
            { role: 'user', content: userPrompt },
          ],
        });
        text = (r.choices?.[0]?.message?.content ?? '').trim();
        break;
      } catch (e) {
        lastErr = e;
        console.warn(`[ai-assist] model "${model}" failed:`, (e as Error)?.message ?? e);
      }
    }
    if (!text && lastErr) throw lastErr;

    return json({ ok: true, text });
  } catch (e) {
    console.error('[ai-assist] threw:', e);
    return json({ error: String((e as Error)?.message ?? e) }, 500);
  }
});
