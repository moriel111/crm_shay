import { supabase, isSupabaseConfigured } from './supabase';
import { Meeting } from '../types';

// --- Working-hours config (Israel week: Sun–Thu, 09:00–18:00, 1h slots) -------
export const BUSINESS_DAYS = [0, 1, 2, 3, 4]; // JS getDay(): Sun=0 … Sat=6
export const WORK_START_HOUR = 9;
export const WORK_END_HOUR = 18;
export const SLOT_MINUTES = 60;

interface MeetingRow {
  id: string;
  lead_id: string | null;
  lead_name: string;
  lead_phone: string | null;
  title: string;
  starts_at: string;
  ends_at: string;
  notes: string | null;
  status: 'scheduled' | 'done' | 'canceled';
  created_at: string;
}

function rowToMeeting(r: MeetingRow): Meeting {
  return {
    id: r.id,
    leadId: r.lead_id ?? undefined,
    leadName: r.lead_name,
    leadPhone: r.lead_phone ?? undefined,
    title: r.title,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    notes: r.notes ?? undefined,
    status: r.status,
    createdAt: r.created_at,
  };
}

export async function fetchMeetings(): Promise<Meeting[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('meetings')
    .select('*')
    .order('starts_at', { ascending: true });
  if (error) {
    console.error('[meetings] fetch error:', error.message);
    throw error;
  }
  return (data as MeetingRow[]).map(rowToMeeting);
}

export interface NewMeeting {
  leadId?: string;
  leadName: string;
  leadPhone?: string;
  title: string;
  startsAt: string;
  endsAt: string;
  notes?: string;
}

export async function createMeeting(m: NewMeeting): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('meetings').insert({
    lead_id: m.leadId ?? null,
    lead_name: m.leadName,
    lead_phone: m.leadPhone ?? null,
    title: m.title,
    starts_at: m.startsAt,
    ends_at: m.endsAt,
    notes: m.notes ?? null,
    status: 'scheduled',
  });
  if (error) console.error('[meetings] create error:', error.message);
}

export async function updateMeeting(id: string, updates: Partial<Meeting>): Promise<void> {
  if (!supabase) return;
  const row: Record<string, unknown> = {};
  if (updates.title !== undefined) row.title = updates.title;
  if (updates.startsAt !== undefined) row.starts_at = updates.startsAt;
  if (updates.endsAt !== undefined) row.ends_at = updates.endsAt;
  if (updates.notes !== undefined) row.notes = updates.notes;
  if (updates.status !== undefined) row.status = updates.status;
  const { error } = await supabase.from('meetings').update(row).eq('id', id);
  if (error) console.error('[meetings] update error:', error.message);
}

export async function deleteMeeting(id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('meetings').delete().eq('id', id);
  if (error) console.error('[meetings] delete error:', error.message);
}

export function subscribeToMeetings(onChange: () => void): () => void {
  if (!supabase || !isSupabaseConfigured) return () => {};
  const channel = supabase
    .channel('crm-meetings')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'meetings' }, () => onChange())
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}

// --- Availability -------------------------------------------------------------

export interface DaySlot {
  start: Date;
  end: Date;
  meeting: Meeting | null; // the booked meeting, if any
  isPast: boolean;
}

const overlaps = (aS: number, aE: number, bS: number, bE: number) => aS < bE && bS < aE;

export function isWorkingDay(date: Date): boolean {
  return BUSINESS_DAYS.includes(date.getDay());
}

// Builds the hourly schedule for a day: each working-hour slot marked free or
// booked (a slot is "booked" if any active meeting overlaps it).
export function getDaySlots(date: Date, meetings: Meeting[]): DaySlot[] {
  const slots: DaySlot[] = [];
  const now = Date.now();
  const active = meetings.filter((m) => m.status !== 'canceled');

  for (let h = WORK_START_HOUR; h < WORK_END_HOUR; h += SLOT_MINUTES / 60) {
    const start = new Date(date);
    start.setHours(Math.floor(h), (h % 1) * 60, 0, 0);
    const end = new Date(start.getTime() + SLOT_MINUTES * 60000);

    const meeting =
      active.find((m) =>
        overlaps(new Date(m.startsAt).getTime(), new Date(m.endsAt).getTime(), start.getTime(), end.getTime())
      ) ?? null;

    slots.push({ start, end, meeting, isPast: end.getTime() < now });
  }
  return slots;
}

// True if [start, end) doesn't collide with any active meeting.
export function isSlotFree(start: Date, end: Date, meetings: Meeting[]): boolean {
  return !meetings
    .filter((m) => m.status !== 'canceled')
    .some((m) =>
      overlaps(new Date(m.startsAt).getTime(), new Date(m.endsAt).getTime(), start.getTime(), end.getTime())
    );
}
