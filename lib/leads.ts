import { supabase, isSupabaseConfigured } from './supabase';
import { Lead, LeadSource, LeadStatus, Message } from '../types';
import { insuranceTypeLabel } from '../constants';

// Shape of a row in the shared `leads` table. The first block is written by the
// Shay Moriel WhatsApp insurance bot (see the bot's db/schema.sql); the `crm_*`
// block is owned by this CRM (see db/crm.sql) so the bot's per-turn upsert never
// clobbers our manual edits.
interface LeadRow {
  id: string;
  phone: string;
  lang: string | null;
  lead_status: string | null;          // cold | warm | hot
  insurance_type: string | null;       // travel | health | life | car | ...
  name: string | null;
  age: string | null;
  destination: string | null;          // travel: trip destination
  travel_dates: string | null;         // travel: trip dates
  num_travelers: string | null;        // travel: number of travelers + ages
  medical_conditions: string | null;   // travel/health: pre-existing conditions / pregnancy
  current_insurer: string | null;
  needs: string | null;                // what the lead wants to cover
  urgency: string | null;
  country: string | null;
  sent_harel_link: boolean | null;     // whether the Harel travel self-service link was sent
  propose_call: boolean | null;
  preferred_callback_days: string | null;
  preferred_callback_time: string | null;
  bot_paused: boolean | null;      // human handoff: bot stays silent for this phone
  created_at: string;
  updated_at: string | null;       // last activity — used to sort the agent inbox
  // CRM-owned columns:
  crm_status: string | null;
  crm_department: string | null;
  crm_value: number | null;
  crm_note: string | null;
  crm_email: string | null;
  crm_deleted: boolean | null;
}

// The bot tracks lead *temperature*; the CRM tracks a sales *pipeline stage*.
// Map temperature to a sensible initial stage until a human moves the card.
const TEMP_TO_STATUS: Record<string, LeadStatus> = {
  cold: LeadStatus.NEW,
  warm: LeadStatus.CONTACTED,
  hot: LeadStatus.QUALIFIED,
};

// Build a short human summary of the bot's findings, shown as the default note
// when a CRM user hasn't written their own.
function composeNote(row: LeadRow): string {
  const parts: string[] = [];
  const line = insuranceTypeLabel(row.insurance_type ?? undefined);
  if (line) parts.push(`סוג ביטוח: ${line}`);
  if (row.destination) parts.push(`יעד: ${row.destination}`);
  if (row.travel_dates) parts.push(`תאריכים: ${row.travel_dates}`);
  if (row.needs) parts.push(`צורך: ${row.needs}`);
  if (row.urgency) parts.push(`דחיפות: ${row.urgency}`);
  return parts.join(' · ');
}

export function rowToLead(row: LeadRow): Lead {
  const temperature = (row.lead_status as Lead['temperature']) ?? undefined;
  return {
    id: row.id,
    name: row.name || `ליד WhatsApp ${row.phone.slice(-4)}`,
    email: row.crm_email ?? '',
    phone: row.phone,
    source: LeadSource.WHATSAPP,
    status:
      (row.crm_status as LeadStatus) ||
      (row.lead_status ? TEMP_TO_STATUS[row.lead_status] : undefined) ||
      LeadStatus.NEW,
    // Default the insurance line from what the bot detected until a human edits it.
    department: row.crm_department ?? insuranceTypeLabel(row.insurance_type ?? undefined),
    deleted: row.crm_deleted ?? false,
    createdAt: row.created_at,
    note: row.crm_note ?? composeNote(row),
    value: row.crm_value ?? undefined,
    insuranceType: row.insurance_type ?? undefined,
    age: row.age ?? undefined,
    destination: row.destination ?? undefined,
    travelDates: row.travel_dates ?? undefined,
    numTravelers: row.num_travelers ?? undefined,
    medicalConditions: row.medical_conditions ?? undefined,
    currentInsurer: row.current_insurer ?? undefined,
    needs: row.needs ?? undefined,
    urgency: row.urgency ?? undefined,
    sentHarelLink: row.sent_harel_link ?? undefined,
    proposeCall: row.propose_call ?? undefined,
    preferredCallbackDays: row.preferred_callback_days ?? undefined,
    preferredCallbackTime: row.preferred_callback_time ?? undefined,
    temperature,
    country: row.country ?? undefined,
    lang: row.lang ?? undefined,
    botPaused: row.bot_paused ?? false,
    updatedAt: row.updated_at ?? row.created_at,
  };
}

// Pull the full WhatsApp conversation for a lead (by phone), oldest first.
export async function fetchMessages(phone: string): Promise<Message[]> {
  if (!supabase) {
    // Preview mode: fall back to sample conversations so the card isn't empty.
    const { MOCK_MESSAGES } = await import('./mockData');
    return MOCK_MESSAGES[phone] ?? [];
  }
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('phone', phone)
    .order('created_at', { ascending: true });
  if (error) {
    console.error('[messages] fetch error:', error.message);
    return [];
  }
  return (data as Array<{ id: string; phone: string; role: 'user' | 'assistant'; content: string; created_at: string }>).map(
    (m) => ({ id: m.id, phone: m.phone, role: m.role, content: m.content, createdAt: m.created_at })
  );
}

export async function fetchLeads(): Promise<Lead[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('leads')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[leads] fetch error:', error.message);
    throw error;
  }
  return (data as LeadRow[]).map(rowToLead);
}

// Persist a CRM-side edit. Only writes the `crm_*` / `name` columns so bot data
// stays intact. No-ops when Supabase isn't configured (local mock mode).
export async function persistLeadUpdate(
  id: string,
  updates: Partial<Lead>
): Promise<void> {
  if (!supabase) return;
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (updates.status !== undefined) row.crm_status = updates.status;
  if (updates.department !== undefined) row.crm_department = updates.department;
  if (updates.value !== undefined) row.crm_value = updates.value;
  if (updates.note !== undefined) row.crm_note = updates.note;
  if (updates.email !== undefined) row.crm_email = updates.email;
  if (updates.name !== undefined) row.name = updates.name;
  if (updates.deleted !== undefined) row.crm_deleted = updates.deleted;

  const { error } = await supabase.from('leads').update(row).eq('id', id);
  if (error) console.error('[leads] update error:', error.message);
}

// Permanently remove a lead row from the database (used from the "deleted" tab).
export async function hardDeleteLead(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('leads').delete().eq('id', id);
  if (error) console.error('[leads] hard delete error:', error.message);
}

// Live updates: re-runs `onChange` whenever the bot writes a new/updated lead.
export function subscribeToLeads(onChange: () => void): () => void {
  if (!supabase || !isSupabaseConfigured) return () => {};
  const channel = supabase
    .channel('crm-leads')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'leads' },
      () => onChange()
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

// Human handoff: pause/resume the bot for a single lead. When paused the bot
// stays silent for this phone while a live agent handles the conversation.
export async function setBotPaused(id: string, paused: boolean): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('leads')
    .update({ bot_paused: paused, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) console.error('[leads] setBotPaused error:', error.message);
}

// Live conversation: re-runs `onChange` whenever a new message arrives for `phone`
// (either from the customer via the bot's webhook, or an agent reply we insert).
export function subscribeToMessages(phone: string, onChange: () => void): () => void {
  if (!supabase || !isSupabaseConfigured) return () => {};
  const channel = supabase
    .channel(`crm-messages-${phone}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `phone=eq.${phone}` },
      () => onChange()
    )
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}
