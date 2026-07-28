import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lead, Message } from '../types';
import { insuranceTypeLabel } from '../constants';
import { TemperatureBadge } from './TemperatureBadge';
import { fetchMessages, subscribeToMessages } from '../lib/leads';
import { sendAgentMessage } from '../lib/agent';
import { isSupabaseConfigured } from '../lib/supabase';
import { aiAssist, AiAction } from '../lib/ai-assist';

interface AgentInboxProps {
  leads: Lead[];
  onSetBotPaused: (leadId: string, paused: boolean) => void;
}

const waLink = (phone: string) => `https://wa.me/${phone.replace(/[^\d]/g, '')}`;

// "לפני X" relative time, Hebrew.
const relativeTime = (iso?: string) => {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'עכשיו';
  if (min < 60) return `לפני ${min} דק׳`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `לפני ${hr} שע׳`;
  const days = Math.floor(hr / 24);
  return `לפני ${days} ימים`;
};

export const AgentInbox: React.FC<AgentInboxProps> = ({ leads, onSetBotPaused }) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Conversations = active leads, newest activity first.
  const convos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads
      .filter((l) => !l.deleted)
      .filter((l) =>
        q ? [l.name, l.phone, insuranceTypeLabel(l.insuranceType)].some((v) => (v ?? '').toLowerCase().includes(q)) : true
      )
      .sort((a, b) => new Date(b.updatedAt ?? b.createdAt).getTime() - new Date(a.updatedAt ?? a.createdAt).getTime());
  }, [leads, search]);

  const selected = useMemo(() => leads.find((l) => l.id === selectedId) ?? null, [leads, selectedId]);

  return (
    <div className="flex gap-4 h-[calc(100vh-8rem)]">
      {/* Conversation list */}
      <div className="w-80 shrink-0 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
        <div className="p-3 border-b border-slate-100">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="חיפוש שיחה…"
            className="w-full bg-slate-100 border-none rounded-full px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-slate-50">
          {convos.length === 0 && (
            <p className="text-center text-sm text-slate-400 py-10">אין שיחות להצגה</p>
          )}
          {convos.map((l) => (
            <button
              key={l.id}
              onClick={() => setSelectedId(l.id)}
              className={`w-full text-right px-4 py-3 flex items-start gap-3 transition-colors ${
                selectedId === l.id ? 'bg-blue-50' : 'hover:bg-slate-50'
              }`}
            >
              <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500 shrink-0">
                {l.name.charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-800 text-sm truncate">{l.name}</span>
                  <TemperatureBadge temperature={l.temperature} />
                </div>
                <p className="text-xs text-slate-400 truncate">
                  {insuranceTypeLabel(l.insuranceType) || l.phone}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] text-slate-400">{relativeTime(l.updatedAt)}</span>
                  {l.botPaused && (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 rounded-full">נציג מטפל</span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Conversation view */}
      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {selected ? (
          <Conversation key={selected.id} lead={selected} onSetBotPaused={onSetBotPaused} />
        ) : (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm">
            בחר שיחה מהרשימה כדי לפתוח אותה
          </div>
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------

const Conversation: React.FC<{ lead: Lead; onSetBotPaused: (id: string, paused: boolean) => void }> = ({
  lead,
  onSetBotPaused,
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  // AI assistant state.
  const [aiText, setAiText] = useState('');
  const [aiMode, setAiMode] = useState<'suggest' | 'summary' | 'insights'>('suggest');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  // Instant, client-side insight chips (no AI call).
  const insights = useMemo(() => {
    const chips: { label: string; tone: 'hot' | 'warn' | 'ok' }[] = [];
    if (lead.temperature === 'hot') chips.push({ label: 'ליד חם', tone: 'hot' });
    else if (lead.temperature === 'warm') chips.push({ label: 'ליד חמים', tone: 'warn' });
    const missing: string[] = [];
    if (lead.insuranceType === 'travel') {
      if (!lead.destination) missing.push('יעד');
      if (!lead.travelDates) missing.push('תאריכים');
      if (!lead.numTravelers) missing.push('מספר נוסעים');
    }
    if (!lead.insuranceType && !lead.needs) missing.push('סוג ביטוח');
    if (missing.length) chips.push({ label: `חסר: ${missing.join(', ')}`, tone: 'warn' });
    if (lead.proposeCall) chips.push({ label: 'מומלץ: לתאם שיחה', tone: 'ok' });
    return chips;
  }, [lead]);

  const generateAi = async (action: AiAction) => {
    if (!isSupabaseConfigured) return;
    setAiLoading(true);
    setAiError('');
    const input =
      action === 'rephrase' || action === 'shorten' ? draft.trim() || aiText : undefined;
    const res = await aiAssist(action, lead.phone, input);
    setAiLoading(false);
    if (!res.ok) {
      setAiError(
        res.error === 'not-configured'
          ? 'עוזר ה-AI זמין רק כשמחוברים ל-Supabase (הפעל את פונקציית ai-assist).'
          : 'שגיאה בעוזר ה-AI — נסה שוב.'
      );
      return;
    }
    setAiText(res.text ?? '');
    setAiMode(action === 'summarize' ? 'summary' : action === 'insights' ? 'insights' : 'suggest');
  };

  // Auto-suggest a reply when the conversation opens.
  useEffect(() => {
    setAiText('');
    setAiMode('suggest');
    setAiError('');
    if (isSupabaseConfigured) generateAi('suggest');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead.phone]);

  const load = () => {
    fetchMessages(lead.phone)
      .then((m) => setMessages(m))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setLoading(true);
    load();
    // Live: refresh when the customer replies or a new agent/bot message lands.
    const unsub = subscribeToMessages(lead.phone, load);
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lead.phone]);

  // Auto-scroll to the newest message.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError('');
    // Optimistic bubble.
    const optimistic: Message = {
      id: `local-${Date.now()}`,
      phone: lead.phone,
      role: 'assistant',
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setDraft('');

    const res = await sendAgentMessage(lead.phone, text);
    setSending(false);
    if (!res.ok) {
      setError(
        res.error === 'not-configured'
          ? 'שליחה זמינה רק כשמחוברים ל-Supabase (הפעל את פונקציית send-whatsapp).'
          : 'השליחה נכשלה — נסה שוב.'
      );
      // Roll back the optimistic bubble on failure.
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      setDraft(text);
    } else {
      load(); // pull the real row (replaces the optimistic one)
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-slate-800 truncate">{lead.name}</h3>
            <TemperatureBadge temperature={lead.temperature} />
            {lead.botPaused && (
              <span className="text-[10px] font-bold text-amber-700 bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-full">
                נציג מטפל
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400">
            {lead.phone}
            {insuranceTypeLabel(lead.insuranceType) ? ` · ${insuranceTypeLabel(lead.insuranceType)}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={waLink(lead.phone)}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-slate-500 hover:text-green-600 px-2 py-1.5"
          >
            WhatsApp ↗
          </a>
          <button
            onClick={() => onSetBotPaused(lead.id, !lead.botPaused)}
            className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-colors ${
              lead.botPaused
                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                : 'bg-amber-500 text-white hover:bg-amber-600'
            }`}
          >
            {lead.botPaused ? 'שחרר לבוט' : 'קח שליטה'}
          </button>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-2 bg-slate-50/30">
        {loading ? (
          <p className="text-xs text-slate-400 text-center py-6">טוען שיחה…</p>
        ) : messages.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-6">אין עדיין הודעות עם הליד הזה.</p>
        ) : (
          messages.map((m) => {
            const fromLead = m.role === 'user';
            return (
              <div key={m.id} className={`flex ${fromLead ? 'justify-start' : 'justify-end'}`}>
                <div
                  className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                    fromLead
                      ? 'bg-white border border-slate-200 text-slate-700 rounded-tr-2xl rounded-tl-md'
                      : 'bg-green-600 text-white rounded-tl-2xl rounded-tr-md'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                  <p className={`mt-1 text-[9px] ${fromLead ? 'text-slate-400' : 'text-green-100'}`}>
                    {new Date(m.createdAt).toLocaleString('he-IL', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* AI assistant */}
      <div className="border-t border-slate-100 px-3 pt-3">
        {insights.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {insights.map((c, i) => (
              <span
                key={i}
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  c.tone === 'hot'
                    ? 'bg-red-100 text-red-700'
                    : c.tone === 'ok'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {c.label}
              </span>
            ))}
          </div>
        )}
        <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-blue-700">
              ✨ {aiMode === 'summary' ? 'סיכום שיחה' : aiMode === 'insights' ? 'תובנות מכירה' : 'הצעת תשובה מה-AI'}
            </span>
            <button
              onClick={() => generateAi(aiMode === 'summary' ? 'summarize' : aiMode === 'insights' ? 'insights' : 'suggest')}
              disabled={aiLoading}
              className="text-[11px] text-blue-600 hover:underline disabled:opacity-50"
            >
              רענן
            </button>
          </div>
          {aiLoading ? (
            <p className="text-xs text-slate-400 py-2">חושב…</p>
          ) : aiError ? (
            <p className="text-xs text-red-500 py-1">{aiError}</p>
          ) : (
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {aiText || 'לחץ "רענן" כדי לקבל הצעת תשובה מה-AI.'}
            </p>
          )}
          <div className="flex flex-wrap gap-1.5 mt-2">
            {aiMode === 'suggest' && (
              <>
                <button
                  onClick={() => { if (aiText) setDraft(aiText); }}
                  disabled={!aiText || aiLoading}
                  className="text-[11px] font-bold bg-blue-600 text-white px-2.5 py-1 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  הכנס לתיבה
                </button>
                <button
                  onClick={() => generateAi('rephrase')}
                  disabled={aiLoading}
                  className="text-[11px] font-medium border border-slate-300 bg-white/70 px-2.5 py-1 rounded-lg hover:bg-white disabled:opacity-50"
                >
                  נסח מחדש
                </button>
                <button
                  onClick={() => generateAi('shorten')}
                  disabled={aiLoading}
                  className="text-[11px] font-medium border border-slate-300 bg-white/70 px-2.5 py-1 rounded-lg hover:bg-white disabled:opacity-50"
                >
                  קצר יותר
                </button>
              </>
            )}
            {aiMode !== 'suggest' && (
              <button
                onClick={() => generateAi('suggest')}
                disabled={aiLoading}
                className="text-[11px] font-medium border border-slate-300 bg-white/70 px-2.5 py-1 rounded-lg hover:bg-white disabled:opacity-50"
              >
                הצעת תשובה
              </button>
            )}
            {aiMode !== 'insights' && (
              <button
                onClick={() => generateAi('insights')}
                disabled={aiLoading}
                className="text-[11px] font-bold border border-blue-300 text-blue-700 bg-white/70 px-2.5 py-1 rounded-lg hover:bg-white disabled:opacity-50"
              >
                תובנות מכירה
              </button>
            )}
            {aiMode !== 'summary' && (
              <button
                onClick={() => generateAi('summarize')}
                disabled={aiLoading}
                className="text-[11px] font-medium border border-slate-300 bg-white/70 px-2.5 py-1 rounded-lg hover:bg-white disabled:opacity-50"
              >
                סכם שיחה
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Composer */}
      <div className="border-t border-slate-100 p-3">
        {!lead.botPaused && (
          <p className="text-[11px] text-amber-600 mb-2">
            💡 הבוט עדיין פעיל בשיחה הזו. לחץ "קח שליטה" כדי שהבוט ישתוק בזמן שאתה מטפל.
          </p>
        )}
        {error && <p className="text-[11px] text-red-500 mb-2">{error}</p>}
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            rows={2}
            placeholder="כתוב הודעה ללקוח… (Enter לשליחה)"
            className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 resize-none"
          />
          <button
            onClick={handleSend}
            disabled={sending || !draft.trim()}
            className="bg-green-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            {sending ? '...' : 'שלח'}
          </button>
        </div>
      </div>
    </div>
  );
};
