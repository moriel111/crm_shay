import React, { useEffect, useMemo, useState } from 'react';
import { Lead, Meeting } from '../types';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  fetchMeetings,
  subscribeToMeetings,
  createMeeting,
  updateMeeting,
  getDaySlots,
  isSlotFree,
  isWorkingDay,
  WORK_START_HOUR,
} from '../lib/meetings';

const DAY_NAMES = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const fmtDate = (d: Date) => d.toLocaleDateString('he-IL', { day: 'numeric', month: 'long', weekday: 'long' });
const fmtTime = (d: Date) => d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

// Date → "YYYY-MM-DDTHH:mm" for <input type="datetime-local"> in local time.
function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface BookingState {
  start: Date;
  lead?: Lead;
}

export const Calendar: React.FC<{ leads: Lead[] }> = ({ leads }) => {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date>(startOfDay(new Date()));
  const [booking, setBooking] = useState<BookingState | null>(null);

  const loadMeetings = () => {
    if (!isSupabaseConfigured) return;
    fetchMeetings().then(setMeetings).catch(() => {});
  };

  useEffect(() => {
    loadMeetings();
    return subscribeToMeetings(loadMeetings);
  }, []);

  const weekDays = useMemo(() => {
    // 7-day strip starting today.
    const base = startOfDay(new Date());
    return Array.from({ length: 7 }, (_, i) => addDays(base, i));
  }, []);

  const slots = useMemo(() => getDaySlots(selectedDate, meetings), [selectedDate, meetings]);

  // Leads the bot flagged for a call that don't have a scheduled meeting yet.
  const awaitingCall = useMemo(
    () =>
      leads.filter(
        (l) =>
          l.proposeCall &&
          !meetings.some((m) => m.status === 'scheduled' && m.leadId === l.id)
      ),
    [leads, meetings]
  );

  const meetingCountFor = (d: Date) =>
    meetings.filter((m) => m.status === 'scheduled' && sameDay(new Date(m.startsAt), d)).length;

  const openBookingForSlot = (start: Date) => setBooking({ start });
  const openBookingForLead = (lead: Lead) => {
    // Default to the first free slot on the selected day, else 09:00.
    const free = getDaySlots(selectedDate, meetings).find((s) => !s.meeting && !s.isPast);
    const start = free?.start ?? (() => { const x = new Date(selectedDate); x.setHours(WORK_START_HOUR, 0, 0, 0); return x; })();
    setBooking({ start, lead });
  };

  return (
    <div className="space-y-6">
      {!isSupabaseConfigured && (
        <div className="bg-amber-50 border border-amber-200 text-amber-700 text-sm rounded-xl px-4 py-3">
          היומן יתחבר לפגישות האמיתיות ברגע שתחבר את המערכת ל-Supabase ותריץ את <code>db/meetings.sql</code>.
        </div>
      )}

      {/* Leads the bot wants you to call */}
      {awaitingCall.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">
          <h3 className="font-bold text-emerald-800 mb-3 flex items-center gap-2">
            ⭐ ממתינים לתיאום שיחה <span className="text-xs font-medium text-emerald-600">({awaitingCall.length})</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {awaitingCall.map((l) => (
              <button
                key={l.id}
                onClick={() => openBookingForLead(l)}
                className="flex items-center gap-2 bg-white border border-emerald-200 hover:border-emerald-400 rounded-xl px-3 py-2 text-sm transition-colors"
              >
                <span className="font-bold text-slate-800">{l.name}</span>
                {[l.preferredCallbackDays, l.preferredCallbackTime].filter(Boolean).length > 0 && (
                  <span className="text-xs text-slate-400">{[l.preferredCallbackDays, l.preferredCallbackTime].filter(Boolean).join(' ')}</span>
                )}
                <span className="text-emerald-600 font-bold">קבע +</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Week strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {weekDays.map((d) => {
          const selected = sameDay(d, selectedDate);
          const count = meetingCountFor(d);
          return (
            <button
              key={d.toISOString()}
              onClick={() => setSelectedDate(startOfDay(d))}
              className={`shrink-0 w-20 rounded-2xl border p-3 text-center transition-all ${
                selected ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-white border-slate-200 hover:border-blue-300'
              }`}
            >
              <p className={`text-[11px] font-medium ${selected ? 'text-blue-100' : 'text-slate-400'}`}>{DAY_NAMES[d.getDay()]}</p>
              <p className="text-xl font-bold">{d.getDate()}</p>
              {count > 0 && (
                <span className={`inline-block mt-1 text-[10px] font-bold px-1.5 rounded-full ${selected ? 'bg-white/20' : 'bg-blue-50 text-blue-600'}`}>
                  {count} פגישות
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Day schedule */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <h3 className="font-bold text-slate-800">{fmtDate(selectedDate)}</h3>
        </div>

        {!isWorkingDay(selectedDate) ? (
          <p className="text-center text-slate-400 text-sm py-12">יום זה מחוץ לשעות העבודה (א׳–ה׳).</p>
        ) : (
          <div className="divide-y divide-slate-50">
            {slots.map((slot) => (
              <div key={slot.start.toISOString()} className={`flex items-stretch gap-4 px-6 py-3 ${slot.isPast ? 'opacity-50' : ''}`}>
                <div className="w-16 shrink-0 text-sm font-bold text-slate-400 pt-1">{fmtTime(slot.start)}</div>
                {slot.meeting ? (
                  <div className="flex-1 bg-blue-50 border border-blue-200 rounded-xl px-4 py-2 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-slate-800 text-sm">{slot.meeting.title}</p>
                      <p className="text-xs text-slate-500">{slot.meeting.leadName} · {fmtTime(new Date(slot.meeting.startsAt))}–{fmtTime(new Date(slot.meeting.endsAt))}</p>
                    </div>
                    <button
                      onClick={() => updateMeeting(slot.meeting!.id, { status: 'canceled' })}
                      className="text-xs text-slate-400 hover:text-red-600 font-medium"
                    >
                      ביטול
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => openBookingForSlot(slot.start)}
                    disabled={slot.isPast}
                    className="flex-1 text-right border border-dashed border-slate-200 rounded-xl px-4 py-2 text-sm text-slate-400 hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50/50 transition-colors disabled:cursor-not-allowed"
                  >
                    פנוי — קבע פגישה +
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {booking && (
        <BookingModal
          booking={booking}
          leads={leads}
          meetings={meetings}
          onClose={() => setBooking(null)}
          onSaved={() => { setBooking(null); loadMeetings(); }}
        />
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------

const DURATIONS = [30, 60, 90, 120];

const BookingModal: React.FC<{
  booking: BookingState;
  leads: Lead[];
  meetings: Meeting[];
  onClose: () => void;
  onSaved: () => void;
}> = ({ booking, leads, meetings, onClose, onSaved }) => {
  const [leadId, setLeadId] = useState<string>(booking.lead?.id ?? '');
  const [manualName, setManualName] = useState('');
  const [title, setTitle] = useState('שיחת ייעוץ');
  const [startInput, setStartInput] = useState(toLocalInput(booking.start));
  const [duration, setDuration] = useState(60);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const selectedLead = leads.find((l) => l.id === leadId);

  const handleSave = async () => {
    const start = new Date(startInput);
    if (isNaN(start.getTime())) { setError('בחר תאריך ושעה תקינים'); return; }
    const end = new Date(start.getTime() + duration * 60000);
    const name = selectedLead?.name || manualName.trim();
    if (!name) { setError('בחר ליד או הקלד שם'); return; }
    if (!isSlotFree(start, end, meetings)) { setError('יש כבר פגישה בזמן הזה — בחר שעה אחרת'); return; }

    await createMeeting({
      leadId: selectedLead?.id,
      leadName: name,
      leadPhone: selectedLead?.phone,
      title: title.trim() || 'פגישה',
      startsAt: start.toISOString(),
      endsAt: end.toISOString(),
      notes: notes.trim() || undefined,
    });
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-800">קביעת פגישה</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 text-xl leading-none">x</button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1 block">ליד</label>
            <select
              value={leadId}
              onChange={(e) => setLeadId(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="">— ידני / ללא ליד —</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>{l.name}{l.department ? ` (${l.department})` : ''}</option>
              ))}
            </select>
          </div>

          {!leadId && (
            <input
              value={manualName}
              onChange={(e) => setManualName(e.target.value)}
              placeholder="שם איש הקשר"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
            />
          )}

          <div>
            <label className="text-xs font-medium text-slate-500 mb-1 block">נושא</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">מתי</label>
              <input
                type="datetime-local"
                value={startInput}
                onChange={(e) => setStartInput(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-500 mb-1 block">משך (דק׳)</label>
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
              >
                {DURATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="הערות לפגישה"
            rows={2}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 resize-none"
          />

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 border border-slate-300 hover:bg-slate-50">ביטול</button>
          <button onClick={handleSave} className="px-4 py-2 rounded-lg text-sm font-bold text-white bg-blue-600 hover:bg-blue-700">שמור פגישה</button>
        </div>
      </div>
    </div>
  );
};
