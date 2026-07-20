import React, { useEffect, useState } from 'react';
import { Message } from '../types';
import { fetchMessages } from '../lib/leads';

export const ConversationPanel: React.FC<{ phone: string }> = ({ phone }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchMessages(phone)
      .then((msgs) => { if (active) setMessages(msgs); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [phone]);

  if (loading) {
    return <p className="text-xs text-slate-400 text-center py-6">טוען שיחה…</p>;
  }

  if (messages.length === 0) {
    return <p className="text-xs text-slate-400 text-center py-6">אין עדיין הודעות עם הליד הזה.</p>;
  }

  return (
    <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
      {messages.map((m) => {
        const fromLead = m.role === 'user';
        return (
          <div key={m.id} className={`flex ${fromLead ? 'justify-start' : 'justify-end'}`}>
            <div
              className={`max-w-[78%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                fromLead
                  ? 'bg-white border border-slate-200 text-slate-700 rounded-tr-2xl rounded-tl-md'
                  : 'bg-green-600 text-white rounded-tl-2xl rounded-tr-md'
              }`}
            >
              <p className="whitespace-pre-wrap">{m.content}</p>
              <p className={`mt-1 text-[9px] ${fromLead ? 'text-slate-400' : 'text-green-100'}`}>
                {new Date(m.createdAt).toLocaleString('he-IL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
