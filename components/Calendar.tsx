import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Lead, Meeting } from '../types';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  createMeeting,
  fetchMeetings,
  isSlotFree,
  subscribeToMeetings,
  updateMeeting,
  WORK_END_HOUR,
  WORK_START_HOUR,
} from '../lib/meetings';

type CalendarView = 'month' | 'week' | 'day';

interface BookingState {
  start: Date;
  lead?: Lead;
  meeting?: Meeting;
}

const DAY_NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const DAY_NAMES_SHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const HOURS = Array.from({ length: WORK_END_HOUR - WORK_START_HOUR }, (_, index) => WORK_START_HOUR + index);
const EVENT_STYLES = [
  'bg-blue-50 border-blue-500 text-blue-900',
  'bg-violet-50 border-violet-500 text-violet-900',
  'bg-emerald-50 border-emerald-500 text-emerald-900',
  'bg-amber-50 border-amber-500 text-amber-900',
  'bg-rose-50 border-rose-500 text-rose-900',
];

const startOfDay = (date: Date) => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
};

const addDays = (date: Date, amount: number) => {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
};

const addMonths = (date: Date, amount: number) => {
  const result = new Date(date);
  result.setDate(1);
  result.setMonth(result.getMonth() + amount);
  return result;
};

const sameDay = (first: Date, second: Date) =>
  first.getFullYear() === second.getFullYear() &&
  first.getMonth() === second.getMonth() &&
  first.getDate() === second.getDate();

const startOfWeek = (date: Date) => addDays(startOfDay(date), -date.getDay());

const toLocalInput = (date: Date) => {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const formatTime = (date: Date) =>
  date.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });

const eventStyle = (meeting: Meeting) => {
  const seed = [...(meeting.leadId || meeting.leadName || meeting.id)].reduce(
    (total, character) => total + character.charCodeAt(0),
    0
  );
  return EVENT_STYLES[seed % EVENT_STYLES.length];
};

const activeMeetings = (meetings: Meeting[]) =>
  meetings.filter((meeting) => meeting.status !== 'canceled');

const titleForDate = (date: Date, view: CalendarView) => {
  if (view === 'month') {
    return date.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' });
  }
  if (view === 'day') {
    return date.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  const first = startOfWeek(date);
  const last = addDays(first, 6);
  if (first.getMonth() === last.getMonth()) {
    return `${first.getDate()}–${last.getDate()} ${last.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' })}`;
  }
  return `${first.toLocaleDateString('he-IL', { day: 'numeric', month: 'short' })} – ${last.toLocaleDateString('he-IL', { day: 'numeric', month: 'short', year: 'numeric' })}`;
};

export const Calendar: React.FC<{ leads: Lead[] }> = ({ leads }) => {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [view, setView] = useState<CalendarView>('month');
  const [cursorDate, setCursorDate] = useState(startOfDay(new Date()));
  const [booking, setBooking] = useState<BookingState | null>(null);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  const loadMeetings = useCallback(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    fetchMeetings()
      .then(setMeetings)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadMeetings();
    return subscribeToMeetings(loadMeetings);
  }, [loadMeetings]);

  const scheduledMeetings = useMemo(() => activeMeetings(meetings), [meetings]);
  const awaitingCall = useMemo(
    () =>
      leads.filter(
        (lead) =>
          lead.proposeCall &&
          !scheduledMeetings.some((meeting) => meeting.leadId === lead.id)
      ),
    [leads, scheduledMeetings]
  );

  const upcoming = useMemo(
    () =>
      scheduledMeetings
        .filter((meeting) => new Date(meeting.endsAt).getTime() >= Date.now())
        .slice()
        .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()),
    [scheduledMeetings]
  );

  const navigate = (direction: number) => {
    if (view === 'month') setCursorDate((date) => addMonths(date, direction));
    if (view === 'week') setCursorDate((date) => addDays(date, direction * 7));
    if (view === 'day') setCursorDate((date) => addDays(date, direction));
  };

  const openAt = (date: Date) => {
    const start = new Date(date);
    if (start.getHours() < WORK_START_HOUR || start.getHours() >= WORK_END_HOUR) {
      start.setHours(WORK_START_HOUR, 0, 0, 0);
    }
    setBooking({ start });
  };

  const openForLead = (lead: Lead) => {
    const base = startOfDay(cursorDate);
    if (base.getTime() < startOfDay(new Date()).getTime()) {
      base.setTime(startOfDay(new Date()).getTime());
    }
    base.setHours(Math.max(WORK_START_HOUR, new Date().getHours() + 1), 0, 0, 0);
    if (base.getHours() >= WORK_END_HOUR) {
      base.setDate(base.getDate() + 1);
      base.setHours(WORK_START_HOUR, 0, 0, 0);
    }
    setBooking({ start: base, lead });
  };

  const showDay = (date: Date) => {
    setCursorDate(startOfDay(date));
    setView('day');
  };

  const handleMeetingAction = async (meeting: Meeting, status: Meeting['status']) => {
    await updateMeeting(meeting.id, { status });
    setSelectedMeeting(null);
    loadMeetings();
  };

  return (
    <div className="space-y-5" dir="rtl">
      {!isSupabaseConfigured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <InfoIcon />
          <span>
            היומן מוכן לעבודה. כדי לשמור פגישות ולסנכרן אותן בזמן אמת, חבר את Supabase והרץ את <code className="font-semibold">db/meetings.sql</code>.
          </span>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-200 px-4 py-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setBooking({ start: nextRoundedHour() })}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
            >
              <PlusIcon />
              פגישה חדשה
            </button>
            <button
              onClick={() => setCursorDate(startOfDay(new Date()))}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              היום
            </button>
            <div className="flex overflow-hidden rounded-xl border border-slate-200">
              <button aria-label="התקופה הקודמת" onClick={() => navigate(-1)} className="p-2.5 text-slate-500 hover:bg-slate-50">
                <ChevronRight />
              </button>
              <button aria-label="התקופה הבאה" onClick={() => navigate(1)} className="border-r border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50">
                <ChevronLeft />
              </button>
            </div>
            <h2 className="min-w-[190px] px-2 text-xl font-extrabold text-slate-900">
              {titleForDate(cursorDate, view)}
            </h2>
          </div>

          <div className="flex w-fit rounded-xl bg-slate-100 p-1">
            {([
              ['month', 'חודש'],
              ['week', 'שבוע'],
              ['day', 'יום'],
            ] as [CalendarView, string][]).map(([value, label]) => (
              <button
                key={value}
                onClick={() => setView(value)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  view === value ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex min-h-[650px]">
          <aside className="hidden w-64 shrink-0 border-l border-slate-200 bg-slate-50/60 p-5 xl:block">
            <MiniMonth date={cursorDate} selectedDate={cursorDate} onSelect={setCursorDate} />

            <div className="mt-7">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800">ממתינים לתיאום</h3>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">{awaitingCall.length}</span>
              </div>
              <div className="space-y-2">
                {awaitingCall.slice(0, 5).map((lead) => (
                  <button
                    key={lead.id}
                    onClick={() => openForLead(lead)}
                    className="group flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-right transition hover:border-blue-300 hover:shadow-sm"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-extrabold text-blue-700">
                      {lead.name.trim().charAt(0)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-slate-800">{lead.name}</span>
                      <span className="block truncate text-[11px] text-slate-400">{lead.preferredCallbackTime || 'טרם נקבע מועד'}</span>
                    </span>
                    <span className="text-lg text-blue-500 opacity-0 transition group-hover:opacity-100">+</span>
                  </button>
                ))}
                {awaitingCall.length === 0 && (
                  <p className="rounded-xl border border-dashed border-slate-200 px-3 py-5 text-center text-xs text-slate-400">
                    אין לידים שממתינים לתיאום
                  </p>
                )}
              </div>
            </div>

            <div className="mt-7 border-t border-slate-200 pt-5">
              <p className="text-xs font-semibold text-slate-500">סיכום קרוב</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{upcoming.length}</p>
              <p className="text-xs text-slate-400">פגישות עתידיות ביומן</p>
            </div>
          </aside>

          <main className="min-w-0 flex-1 overflow-x-auto">
            {loading ? (
              <CalendarSkeleton />
            ) : view === 'month' ? (
              <MonthView
                date={cursorDate}
                meetings={scheduledMeetings}
                onCreate={openAt}
                onDayClick={showDay}
                onMeetingClick={setSelectedMeeting}
              />
            ) : (
              <TimeGrid
                date={cursorDate}
                days={view === 'week' ? 7 : 1}
                meetings={scheduledMeetings}
                onCreate={openAt}
                onMeetingClick={setSelectedMeeting}
              />
            )}
          </main>
        </div>
      </div>

      {booking && (
        <BookingModal
          booking={booking}
          leads={leads}
          meetings={meetings}
          onClose={() => setBooking(null)}
          onSaved={() => {
            setBooking(null);
            loadMeetings();
          }}
        />
      )}

      {selectedMeeting && (
        <MeetingDetails
          meeting={selectedMeeting}
          onClose={() => setSelectedMeeting(null)}
          onEdit={() => {
            setBooking({ start: new Date(selectedMeeting.startsAt), meeting: selectedMeeting });
            setSelectedMeeting(null);
          }}
          onStatus={(status) => handleMeetingAction(selectedMeeting, status)}
        />
      )}
    </div>
  );
};

const MonthView: React.FC<{
  date: Date;
  meetings: Meeting[];
  onCreate: (date: Date) => void;
  onDayClick: (date: Date) => void;
  onMeetingClick: (meeting: Meeting) => void;
}> = ({ date, meetings, onCreate, onDayClick, onMeetingClick }) => {
  const days = useMemo(() => {
    const firstOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    const gridStart = startOfWeek(firstOfMonth);
    return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
  }, [date]);

  return (
    <div className="min-w-[760px]">
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/60">
        {DAY_NAMES.map((name, index) => (
          <div key={name} className={`px-3 py-3 text-center text-xs font-bold ${index > 4 ? 'text-slate-400' : 'text-slate-600'}`}>
            {name}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {days.map((day, index) => {
          const dayMeetings = meetings
            .filter((meeting) => sameDay(new Date(meeting.startsAt), day))
            .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
          const outsideMonth = day.getMonth() !== date.getMonth();
          const isToday = sameDay(day, new Date());
          return (
            <div
              key={day.toISOString()}
              onDoubleClick={() => onCreate(day)}
              className={`group min-h-[108px] border-b border-l border-slate-100 p-2 transition hover:bg-blue-50/30 ${
                outsideMonth ? 'bg-slate-50/60' : 'bg-white'
              } ${index % 7 === 6 ? 'border-l-0' : ''}`}
            >
              <div className="mb-1 flex items-center justify-between">
                <button
                  onClick={() => onDayClick(day)}
                  className={`flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-xs font-bold transition hover:bg-slate-100 ${
                    isToday ? 'bg-blue-600 text-white hover:bg-blue-700' : outsideMonth ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {day.getDate()}
                </button>
                <button
                  aria-label="הוסף פגישה"
                  onClick={() => onCreate(day)}
                  className="rounded p-1 text-slate-300 opacity-0 transition hover:bg-white hover:text-blue-600 group-hover:opacity-100"
                >
                  <PlusIcon small />
                </button>
              </div>
              <div className="space-y-1">
                {dayMeetings.slice(0, 3).map((meeting) => (
                  <button
                    key={meeting.id}
                    onClick={() => onMeetingClick(meeting)}
                    className={`block w-full truncate rounded-md border-r-2 px-1.5 py-1 text-right text-[11px] font-semibold transition hover:brightness-95 ${eventStyle(meeting)}`}
                    title={`${formatTime(new Date(meeting.startsAt))} · ${meeting.title}`}
                  >
                    <span className="ml-1 font-extrabold">{formatTime(new Date(meeting.startsAt))}</span>
                    {meeting.title}
                  </button>
                ))}
                {dayMeetings.length > 3 && (
                  <button onClick={() => onDayClick(day)} className="px-1 text-[11px] font-bold text-blue-600 hover:underline">
                    עוד {dayMeetings.length - 3} פגישות
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const TimeGrid: React.FC<{
  date: Date;
  days: number;
  meetings: Meeting[];
  onCreate: (date: Date) => void;
  onMeetingClick: (meeting: Meeting) => void;
}> = ({ date, days, meetings, onCreate, onMeetingClick }) => {
  const firstDay = days === 7 ? startOfWeek(date) : startOfDay(date);
  const visibleDays = Array.from({ length: days }, (_, index) => addDays(firstDay, index));
  const columnWidth = days === 7 ? 'minmax(112px, 1fr)' : 'minmax(520px, 1fr)';

  return (
    <div className={days === 7 ? 'min-w-[900px]' : 'min-w-[640px]'}>
      <div className="sticky top-0 z-20 grid border-b border-slate-200 bg-white" style={{ gridTemplateColumns: `64px repeat(${days}, ${columnWidth})` }}>
        <div className="border-l border-slate-100" />
        {visibleDays.map((day) => {
          const isToday = sameDay(day, new Date());
          return (
            <div key={day.toISOString()} className="border-l border-slate-100 px-2 py-3 text-center last:border-l-0">
              <p className="text-[11px] font-bold text-slate-400">{DAY_NAMES[day.getDay()]}</p>
              <p className={`mx-auto mt-1 flex h-9 w-9 items-center justify-center rounded-full text-lg font-extrabold ${
                isToday ? 'bg-blue-600 text-white' : 'text-slate-800'
              }`}>
                {day.getDate()}
              </p>
            </div>
          );
        })}
      </div>

      <div className="relative grid" style={{ gridTemplateColumns: `64px repeat(${days}, ${columnWidth})` }}>
        <div>
          {HOURS.map((hour) => (
            <div key={hour} className="relative h-20 border-l border-slate-100">
              <span className="absolute -top-2.5 left-3 text-[11px] font-medium text-slate-400">{String(hour).padStart(2, '0')}:00</span>
            </div>
          ))}
        </div>

        {visibleDays.map((day) => {
          const dayMeetings = meetings.filter((meeting) => sameDay(new Date(meeting.startsAt), day));
          return (
            <div key={day.toISOString()} className="relative border-l border-slate-100 last:border-l-0">
              {HOURS.map((hour) => {
                const slot = new Date(day);
                slot.setHours(hour, 0, 0, 0);
                return (
                  <button
                    key={hour}
                    onClick={() => onCreate(slot)}
                    aria-label={`קבע פגישה ב-${formatTime(slot)}`}
                    className="block h-20 w-full border-b border-slate-100 text-right transition hover:bg-blue-50/50"
                  />
                );
              })}
              {dayMeetings.map((meeting) => {
                const startsAt = new Date(meeting.startsAt);
                const endsAt = new Date(meeting.endsAt);
                const startMinutes = startsAt.getHours() * 60 + startsAt.getMinutes() - WORK_START_HOUR * 60;
                const duration = Math.max(30, (endsAt.getTime() - startsAt.getTime()) / 60000);
                const top = Math.max(0, (startMinutes / 60) * 80);
                const height = Math.max(38, (duration / 60) * 80 - 3);
                return (
                  <button
                    key={meeting.id}
                    onClick={(event) => {
                      event.stopPropagation();
                      onMeetingClick(meeting);
                    }}
                    className={`absolute right-1 left-1 z-10 overflow-hidden rounded-lg border-r-4 p-2 text-right shadow-sm transition hover:z-20 hover:shadow-md ${eventStyle(meeting)}`}
                    style={{ top, height }}
                  >
                    <p className="truncate text-xs font-extrabold">{meeting.title}</p>
                    <p className="truncate text-[10px] opacity-70">{formatTime(startsAt)}–{formatTime(endsAt)} · {meeting.leadName}</p>
                  </button>
                );
              })}
              {sameDay(day, new Date()) && <CurrentTimeLine />}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const CurrentTimeLine = () => {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes() - WORK_START_HOUR * 60;
  if (minutes < 0 || minutes > (WORK_END_HOUR - WORK_START_HOUR) * 60) return null;
  return (
    <div className="pointer-events-none absolute right-0 left-0 z-30 flex items-center" style={{ top: (minutes / 60) * 80 }}>
      <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
      <span className="h-0.5 flex-1 bg-red-500" />
    </div>
  );
};

const MiniMonth: React.FC<{ date: Date; selectedDate: Date; onSelect: (date: Date) => void }> = ({ date, selectedDate, onSelect }) => {
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const start = startOfWeek(first);
  const days = Array.from({ length: 42 }, (_, index) => addDays(start, index));

  return (
    <div>
      <p className="mb-3 text-sm font-extrabold text-slate-800">
        {date.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' })}
      </p>
      <div className="grid grid-cols-7 gap-y-1 text-center">
        {DAY_NAMES_SHORT.map((name) => (
          <span key={name} className="pb-1 text-[10px] font-bold text-slate-400">{name}</span>
        ))}
        {days.map((day) => (
          <button
            key={day.toISOString()}
            onClick={() => onSelect(startOfDay(day))}
            className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold transition hover:bg-blue-100 ${
              sameDay(day, selectedDate)
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : day.getMonth() === date.getMonth()
                  ? 'text-slate-700'
                  : 'text-slate-300'
            }`}
          >
            {day.getDate()}
          </button>
        ))}
      </div>
    </div>
  );
};

const DURATIONS = [30, 60, 90, 120];

const BookingModal: React.FC<{
  booking: BookingState;
  leads: Lead[];
  meetings: Meeting[];
  onClose: () => void;
  onSaved: () => void;
}> = ({ booking, leads, meetings, onClose, onSaved }) => {
  const editing = booking.meeting;
  const matchingLead = editing?.leadId ? leads.find((lead) => lead.id === editing.leadId) : booking.lead;
  const initialDuration = editing
    ? Math.round((new Date(editing.endsAt).getTime() - new Date(editing.startsAt).getTime()) / 60000)
    : 60;
  const [leadId, setLeadId] = useState(matchingLead?.id ?? '');
  const [manualName, setManualName] = useState(editing?.leadName ?? '');
  const [title, setTitle] = useState(editing?.title ?? 'שיחת ייעוץ');
  const [startInput, setStartInput] = useState(toLocalInput(booking.start));
  const [duration, setDuration] = useState(DURATIONS.includes(initialDuration) ? initialDuration : 60);
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const selectedLead = leads.find((lead) => lead.id === leadId);

  const handleSave = async () => {
    const start = new Date(startInput);
    if (Number.isNaN(start.getTime())) {
      setError('בחר תאריך ושעה תקינים');
      return;
    }
    const end = new Date(start.getTime() + duration * 60000);
    const name = selectedLead?.name || manualName.trim();
    if (!name) {
      setError('בחר ליד או הקלד שם איש קשר');
      return;
    }
    const otherMeetings = editing ? meetings.filter((meeting) => meeting.id !== editing.id) : meetings;
    if (!isSlotFree(start, end, otherMeetings)) {
      setError('כבר קיימת פגישה בזמן הזה. בחר שעה אחרת.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await updateMeeting(editing.id, {
          title: title.trim() || 'פגישה',
          startsAt: start.toISOString(),
          endsAt: end.toISOString(),
          notes: notes.trim() || undefined,
        });
      } else {
        await createMeeting({
          leadId: selectedLead?.id,
          leadName: name,
          leadPhone: selectedLead?.phone,
          title: title.trim() || 'פגישה',
          startsAt: start.toISOString(),
          endsAt: end.toISOString(),
          notes: notes.trim() || undefined,
        });
      }
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title={editing ? 'עריכת פגישה' : 'פגישה חדשה'} onClose={onClose}>
      <div className="space-y-4 p-6">
        <div>
          <FieldLabel>ליד / איש קשר</FieldLabel>
          <select
            aria-label="ליד / איש קשר"
            value={leadId}
            onChange={(event) => setLeadId(event.target.value)}
            disabled={Boolean(editing)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
          >
            <option value="">הזנה ידנית / ללא ליד</option>
            {leads.map((lead) => (
              <option key={lead.id} value={lead.id}>{lead.name}{lead.department ? ` · ${lead.department}` : ''}</option>
            ))}
          </select>
        </div>

        {!leadId && (
          <div>
            <FieldLabel>שם איש הקשר</FieldLabel>
            <input
              aria-label="שם איש הקשר"
              value={manualName}
              onChange={(event) => setManualName(event.target.value)}
              disabled={Boolean(editing)}
              placeholder="לדוגמה: ישראל ישראלי"
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
            />
          </div>
        )}

        <div>
          <FieldLabel>נושא הפגישה</FieldLabel>
          <input
            aria-label="נושא הפגישה"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <FieldLabel>תאריך ושעה</FieldLabel>
            <input
              aria-label="תאריך ושעה"
              type="datetime-local"
              value={startInput}
              onChange={(event) => setStartInput(event.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <div>
            <FieldLabel>משך הפגישה</FieldLabel>
            <select
              aria-label="משך הפגישה"
              value={duration}
              onChange={(event) => setDuration(Number(event.target.value))}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {DURATIONS.map((value) => <option key={value} value={value}>{value} דקות</option>)}
            </select>
          </div>
        </div>

        <div>
          <FieldLabel>הערות</FieldLabel>
          <textarea
            aria-label="הערות"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="פרטים חשובים לקראת הפגישה..."
            rows={3}
            className="w-full resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">{error}</p>}
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-4">
        <button onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">ביטול</button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
        >
          {saving ? 'שומר...' : editing ? 'שמור שינויים' : 'קבע פגישה'}
        </button>
      </div>
    </ModalShell>
  );
};

const MeetingDetails: React.FC<{
  meeting: Meeting;
  onClose: () => void;
  onEdit: () => void;
  onStatus: (status: Meeting['status']) => void;
}> = ({ meeting, onClose, onEdit, onStatus }) => {
  const start = new Date(meeting.startsAt);
  const end = new Date(meeting.endsAt);
  return (
    <ModalShell title="פרטי פגישה" onClose={onClose}>
      <div className="p-6">
        <div className="flex items-start gap-4">
          <span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${eventDotStyle(meeting)}`} />
          <div>
            <h3 className="text-xl font-extrabold text-slate-900">{meeting.title}</h3>
            <p className="mt-1 text-sm font-semibold text-slate-600">{meeting.leadName}</p>
          </div>
        </div>
        <div className="mt-6 space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
          <DetailRow label="מועד">
            {start.toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' })}
          </DetailRow>
          <DetailRow label="שעה">{formatTime(start)}–{formatTime(end)}</DetailRow>
          {meeting.leadPhone && <DetailRow label="טלפון">{meeting.leadPhone}</DetailRow>}
          {meeting.notes && <DetailRow label="הערות">{meeting.notes}</DetailRow>}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-6 py-4">
        <button onClick={() => onStatus('canceled')} className="rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">בטל פגישה</button>
        <div className="flex gap-2">
          <button onClick={onEdit} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">עריכה</button>
          <button onClick={() => onStatus('done')} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">סמן כהושלמה</button>
        </div>
      </div>
    </ModalShell>
  );
};

const ModalShell: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]" onMouseDown={onClose}>
    <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
        <button onClick={onClose} aria-label="סגור" className="flex h-8 w-8 items-center justify-center rounded-lg text-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700">×</button>
      </div>
      {children}
    </div>
  </div>
);

const FieldLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="mb-1.5 block text-xs font-bold text-slate-600">{children}</label>
);

const DetailRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="grid grid-cols-[64px_1fr] gap-3">
    <span className="font-semibold text-slate-400">{label}</span>
    <span className="font-semibold text-slate-700">{children}</span>
  </div>
);

const CalendarSkeleton = () => (
  <div className="animate-pulse p-6">
    <div className="grid grid-cols-7 gap-3">
      {Array.from({ length: 35 }, (_, index) => (
        <div key={index} className="h-24 rounded-lg bg-slate-100" />
      ))}
    </div>
  </div>
);

const nextRoundedHour = () => {
  const date = new Date();
  date.setMinutes(0, 0, 0);
  date.setHours(date.getHours() + 1);
  if (date.getHours() < WORK_START_HOUR || date.getHours() >= WORK_END_HOUR) {
    if (date.getHours() >= WORK_END_HOUR) date.setDate(date.getDate() + 1);
    date.setHours(WORK_START_HOUR, 0, 0, 0);
  }
  while (date.getDay() === 5 || date.getDay() === 6) date.setDate(date.getDate() + 1);
  return date;
};

const eventDotStyle = (meeting: Meeting) => {
  const style = eventStyle(meeting);
  if (style.includes('violet')) return 'bg-violet-500';
  if (style.includes('emerald')) return 'bg-emerald-500';
  if (style.includes('amber')) return 'bg-amber-500';
  if (style.includes('rose')) return 'bg-rose-500';
  return 'bg-blue-500';
};

const PlusIcon = ({ small = false }: { small?: boolean }) => (
  <svg className={small ? 'h-3.5 w-3.5' : 'h-4 w-4'} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 5v14M5 12h14" />
  </svg>
);

const ChevronRight = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
  </svg>
);

const ChevronLeft = () => (
  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
  </svg>
);

const InfoIcon = () => (
  <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);
