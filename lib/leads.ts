import { supabase, isSupabaseConfigured } from './supabase';
import { Lead, LeadSource, LeadStatus, Message } from '../types';

// Shape of a row in the shared `leads` table. The first block is written by the
// WhatsApp bot (see ctr-whatsapp-bot/db/schema.sql); the `crm_*` block is owned
// by this CRM (see db/crm.sql) so the bot's per-turn upsert never clobbers our
// manual edits.
interface LeadRow {
  id: string;
  phone: string;
  lang: string | null;
  lead_status: string | null; // cold | warm | hot
  service_interest: string | null; // campaigns | ai_bot | both | unknown
  name: string | null;
  business_name: string | null;
  niche: string | null;
  country: string | null;
  website: string | null;
  goal: string | null;
  kpi: string | null;
  monthly_budget: string | null;
  current_platforms: string | null;
  deadline: string | null;
  decision_maker: string | null;
  obstacles: string | null;
  propose_call: boolean | null;
  suggested_call_window: string | null;
  created_at: string;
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

// monthly_budget is free text from the conversation ("5000", "₪2k/month"...).
// Pull the first number out so the pipeline value totals mean something.
function parseBudget(raw: string | null): number {
  if (!raw) return 0;
  const digits = raw.replace(/[,\s]/g, '').match(/\d+(\.\d+)?/);
  if (!digits) return 0;
  let n = Number(digits[0]);
  if (/k/i.test(raw)) n *= 1000;
  return Number.isFinite(n) ? n : 0;
}

function composeNote(row: LeadRow): string {
  const parts: string[] = [];
  if (row.service_interest) parts.push(`מתעניין ב: ${row.service_interest}`);
  if (row.niche) parts.push(`תחום: ${row.niche}`);
  if (row.goal) parts.push(`מטרה: ${row.goal}`);
  if (row.monthly_budget) parts.push(`תקציב: ${row.monthly_budget}`);
  return parts.join(' · ');
}

export function rowToLead(row: LeadRow): Lead {
  const temperature = (row.lead_status as Lead['temperature']) ?? undefined;
  return {
    id: row.id,
    name: row.name || row.business_name || `ליד WhatsApp ${row.phone.slice(-4)}`,
    email: row.crm_email ?? '',
    phone: row.phone,
    source: LeadSource.WHATSAPP,
    status:
      (row.crm_status as LeadStatus) ||
      (row.lead_status ? TEMP_TO_STATUS[row.lead_status] : undefined) ||
      LeadStatus.NEW,
    department: row.crm_department ?? '',
    deleted: row.crm_deleted ?? false,
    createdAt: row.created_at,
    note: row.crm_note ?? composeNote(row),
    value: row.crm_value ?? parseBudget(row.monthly_budget),
    businessName: row.business_name ?? undefined,
    niche: row.niche ?? undefined,
    serviceInterest: row.service_interest ?? undefined,
    monthlyBudget: row.monthly_budget ?? undefined,
    temperature,
    website: row.website ?? undefined,
    goal: row.goal ?? undefined,
    kpi: row.kpi ?? undefined,
    currentPlatforms: row.current_platforms ?? undefined,
    deadline: row.deadline ?? undefined,
    decisionMaker: row.decision_maker ?? undefined,
    obstacles: row.obstacles ?? undefined,
    proposeCall: row.propose_call ?? undefined,
    suggestedCallWindow: row.suggested_call_window ?? undefined,
    country: row.country ?? undefined,
    lang: row.lang ?? undefined,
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
