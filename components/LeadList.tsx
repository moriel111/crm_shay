
import React, { useState } from 'react';
import { Lead, LeadStatus } from '../types';
import { STATUS_COLORS, SOURCE_ICONS, insuranceTypeLabel } from '../constants';
import { TemperatureBadge } from './TemperatureBadge';
import { ConversationPanel } from './ConversationPanel';

const TEMP_ORDER: Record<string, number> = { hot: 0, warm: 1, cold: 2 };

// wa.me deep link — opens a WhatsApp chat with the lead's number.
const waLink = (phone: string) => `https://wa.me/${phone.replace(/[^\d]/g, '')}`;

// Human-readable callback window from the bot's preferred days + time range.
const callbackWindow = (lead: Lead) =>
  [lead.preferredCallbackDays, lead.preferredCallbackTime].filter(Boolean).join(' ');

interface LeadListProps {
  leads: Lead[];
  departments: string[];
  onUpdateStatus: (id: string, status: LeadStatus) => void;
  onUpdateDepartment: (id: string, department: string) => void;
  onAddDepartment: (department: string) => void;
  onUpdateLeadDetails: (id: string, updates: Partial<Lead>) => void;
  onPermanentDelete: (id: string) => void;
}

export const LeadList: React.FC<LeadListProps> = ({
  leads,
  departments,
  onUpdateStatus,
  onUpdateDepartment,
  onAddDepartment,
  onUpdateLeadDetails,
  onPermanentDelete
}) => {
  const [newDepartment, setNewDepartment] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'new' | 'inProgress' | 'deleted'>('all');
  const [tempFilter, setTempFilter] = useState<'all' | 'hot' | 'warm' | 'cold'>('all');
  // Default to newest-on-top so the freshest leads are always at the top when an
  // agent opens the CRM. 'desc' = newest first; 'asc' = oldest first.
  const [dateSort, setDateSort] = useState<'desc' | 'asc' | null>('desc');
  const [departmentMessage, setDepartmentMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [leadForm, setLeadForm] = useState({
    name: '',
    email: '',
    phone: '',
    source: '',
    status: LeadStatus.NEW,
    department: '',
    value: '',
    note: ''
  });

  const handleAddDepartment = () => {
    const cleanDepartment = newDepartment.trim();
    if (!cleanDepartment) {
      setDepartmentMessage({ text: 'צריך להקליד שם סוג ביטוח לפני ההוספה', type: 'error' });
      return;
    }

    const alreadyExists = departments.some(
      (department) => department.toLowerCase() === cleanDepartment.toLowerCase()
    );

    if (alreadyExists) {
      setDepartmentMessage({ text: 'סוג הביטוח כבר קיים במערכת', type: 'error' });
      return;
    }

    onAddDepartment(cleanDepartment);
    setDepartmentMessage({ text: `סוג הביטוח "${cleanDepartment}" נוסף בהצלחה`, type: 'success' });
    setNewDepartment('');
  };

  const filteredLeads = leads
    .filter((lead) => {
      // The "deleted" tab shows only soft-deleted leads; every other tab hides them.
      if (activeFilter === 'deleted') return lead.deleted;
      if (lead.deleted) return false;
      if (activeFilter === 'new') return lead.status === LeadStatus.NEW;
      if (activeFilter === 'inProgress')
        return [LeadStatus.CONTACTED, LeadStatus.QUALIFIED, LeadStatus.PROPOSAL].includes(lead.status);
      return true;
    })
    .filter((lead) => (tempFilter === 'all' ? true : lead.temperature === tempFilter))
    .sort((a, b) => {
      // When the date column header is toggled, sort purely by date.
      if (dateSort) {
        const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        return dateSort === 'asc' ? diff : -diff;
      }
      // Default: hottest leads first, then by most recent.
      const t = (TEMP_ORDER[a.temperature ?? ''] ?? 9) - (TEMP_ORDER[b.temperature ?? ''] ?? 9);
      if (t !== 0) return t;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const activeLeads = leads.filter((l) => !l.deleted);
  const tempCounts = {
    hot: activeLeads.filter((l) => l.temperature === 'hot').length,
    warm: activeLeads.filter((l) => l.temperature === 'warm').length,
    cold: activeLeads.filter((l) => l.temperature === 'cold').length,
  };
  const deletedCount = leads.filter((l) => l.deleted).length;

  const handleDeleteLead = (lead: Lead) => {
    if (window.confirm(`למחוק את "${lead.name}"? תוכל לשחזר אותו מטאב "נמחקו".`)) {
      onUpdateLeadDetails(lead.id, { deleted: true });
    }
  };

  const handleRestoreLead = (lead: Lead) => onUpdateLeadDetails(lead.id, { deleted: false });

  const handlePermanentDelete = (lead: Lead) => {
    if (window.confirm(`למחוק לצמיתות את "${lead.name}"? פעולה זו בלתי הפיכה.`)) {
      onPermanentDelete(lead.id);
    }
  };

  const openLeadEditor = (lead: Lead) => {
    setEditingLead(lead);
    setLeadForm({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      source: lead.source,
      status: lead.status,
      department: lead.department,
      value: String(lead.value ?? ''),
      note: lead.note ?? ''
    });
  };

  const closeLeadEditor = () => {
    setEditingLead(null);
  };

  const handleSaveLead = () => {
    if (!editingLead) return;

    const trimmedName = leadForm.name.trim();
    if (!trimmedName) return;

    onUpdateLeadDetails(editingLead.id, {
      name: trimmedName,
      email: leadForm.email.trim(),
      phone: leadForm.phone.trim(),
      source: leadForm.source as Lead['source'],
      status: leadForm.status,
      department: leadForm.department.trim() || editingLead.department,
      value: leadForm.value.trim() ? Number(leadForm.value) : 0,
      note: leadForm.note.trim()
    });

    closeLeadEditor();
  };

  return (
    <>
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex gap-4">
          <button
            onClick={() => setActiveFilter('all')}
            className={`text-sm font-medium pb-1 border-b-2 transition-colors ${
              activeFilter === 'all'
                ? 'text-blue-600 border-blue-600'
                : 'text-slate-400 border-transparent hover:text-slate-600'
            }`}
          >
            כל הלידים
          </button>
          <button
            onClick={() => setActiveFilter('new')}
            className={`text-sm font-medium pb-1 border-b-2 transition-colors ${
              activeFilter === 'new'
                ? 'text-blue-600 border-blue-600'
                : 'text-slate-400 border-transparent hover:text-slate-600'
            }`}
          >
            חדשים
          </button>
          <button
            onClick={() => setActiveFilter('inProgress')}
            className={`text-sm font-medium pb-1 border-b-2 transition-colors ${
              activeFilter === 'inProgress'
                ? 'text-blue-600 border-blue-600'
                : 'text-slate-400 border-transparent hover:text-slate-600'
            }`}
          >
            בטיפול
          </button>
          <button
            onClick={() => setActiveFilter('deleted')}
            className={`text-sm font-medium pb-1 border-b-2 transition-colors flex items-center gap-1.5 ${
              activeFilter === 'deleted'
                ? 'text-red-600 border-red-600'
                : 'text-slate-400 border-transparent hover:text-slate-600'
            }`}
          >
            נמחקו
            {deletedCount > 0 && (
              <span className="text-[10px] font-bold bg-slate-200 text-slate-600 px-1.5 rounded-full">{deletedCount}</span>
            )}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newDepartment}
            onChange={(e) => setNewDepartment(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddDepartment();
              }
            }}
            placeholder="הוסף סוג ביטוח"
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
          />
          <button
            onClick={handleAddDepartment}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <span>+</span> הוסף סוג ביטוח
          </button>
        </div>
      </div>
      <div className="px-6 py-3 border-b border-slate-100 bg-white">
        <div className="flex flex-wrap items-center gap-2">
          {departments.map((department) => (
            <span
              key={department}
              className="text-xs font-semibold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full"
            >
              {department}
            </span>
          ))}
        </div>
        {departmentMessage && (
          <p
            className={`mt-2 text-xs ${
              departmentMessage.type === 'success' ? 'text-emerald-600' : 'text-red-500'
            }`}
          >
            {departmentMessage.text}
          </p>
        )}
      </div>

      <div className="px-6 py-3 border-b border-slate-100 bg-white flex items-center gap-2">
        <span className="text-xs font-semibold text-slate-400 ml-1">טמפרטורה:</span>
        {([
          { key: 'all', label: 'הכל', count: leads.length, dot: 'bg-slate-300' },
          { key: 'hot', label: 'חם', count: tempCounts.hot, dot: 'bg-red-500' },
          { key: 'warm', label: 'חמים', count: tempCounts.warm, dot: 'bg-orange-400' },
          { key: 'cold', label: 'קר', count: tempCounts.cold, dot: 'bg-sky-400' },
        ] as const).map((t) => (
          <button
            key={t.key}
            onClick={() => setTempFilter(t.key)}
            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border transition-colors ${
              tempFilter === t.key
                ? 'bg-slate-800 text-white border-slate-800'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${t.dot}`} />
            {t.label}
            <span className={tempFilter === t.key ? 'text-slate-300' : 'text-slate-400'}>{t.count}</span>
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="text-slate-400 text-sm uppercase tracking-wider border-b border-slate-100">
              <th className="px-6 py-4 font-semibold">שם מלא</th>
              <th className="px-6 py-4 font-semibold">פרטי קשר</th>
              <th className="px-6 py-4 font-semibold">סוג ביטוח</th>
              <th className="px-6 py-4 font-semibold">מקור</th>
              <th className="px-6 py-4 font-semibold">סטטוס</th>
              <th className="px-6 py-4 font-semibold">
                <button
                  onClick={() => setDateSort((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                  title="מיין לפי תאריך"
                  className={`inline-flex items-center gap-1 transition-colors ${
                    dateSort ? 'text-blue-600' : 'hover:text-slate-600'
                  }`}
                >
                  תאריך הצטרפות
                  <span className="flex flex-col leading-[0.6] text-[9px]">
                    <span className={dateSort === 'asc' ? 'text-blue-600' : 'text-slate-300'}>▲</span>
                    <span className={dateSort === 'desc' ? 'text-blue-600' : 'text-slate-300'}>▼</span>
                  </span>
                </button>
              </th>
              <th className="px-6 py-4 font-semibold">פעולות</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filteredLeads.map((lead) => (
              <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-500">
                      {lead.name.charAt(0)}
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">{lead.name}</span>
                        <TemperatureBadge temperature={lead.temperature} />
                      </div>
                      {insuranceTypeLabel(lead.insuranceType) && (
                        <span className="text-xs text-slate-400">{insuranceTypeLabel(lead.insuranceType)}</span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm">
                    <p className="text-slate-700">{lead.phone}</p>
                    <p className="text-slate-400 text-xs">{lead.email}</p>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <select
                    value={lead.department}
                    onChange={(e) => onUpdateDepartment(lead.id, e.target.value)}
                    className="text-xs font-bold px-3 py-1.5 rounded-full border border-slate-200 outline-none cursor-pointer transition-all bg-white text-slate-600"
                  >
                    {departments.map((department) => (
                      <option key={department} value={department}>{department}</option>
                    ))}
                  </select>
                </td>
                <td className="px-6 py-4">
                   <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                      <div className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center">
                        {SOURCE_ICONS[lead.source]}
                      </div>
                      <span>{lead.source}</span>
                   </div>
                </td>
                <td className="px-6 py-4">
                  <select
                    value={lead.status}
                    onChange={(e) => onUpdateStatus(lead.id, e.target.value as LeadStatus)}
                    className={`text-xs font-bold px-3 py-1.5 rounded-full border outline-none cursor-pointer transition-all ${STATUS_COLORS[lead.status]}`}
                  >
                    {Object.values(LeadStatus).map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
                <td className="px-6 py-4 text-sm text-slate-500">
                  {new Date(lead.createdAt).toLocaleDateString('he-IL')}
                </td>
                <td className="px-6 py-4">
                  {lead.deleted ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRestoreLead(lead)}
                        title="שחזר"
                        className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                      </button>
                      <button
                        onClick={() => handlePermanentDelete(lead)}
                        title="מחק לצמיתות"
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openLeadEditor(lead)}
                        title="עריכה"
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      </button>
                      <button
                        onClick={() => handleDeleteLead(lead)}
                        title="מחיקה"
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {filteredLeads.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-8 text-center text-sm text-slate-400">
                  אין לידים להצגה בפילטר הזה
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
    {editingLead && (
      <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
        <div className="bg-white w-full max-w-6xl max-h-[92vh] overflow-y-auto rounded-2xl shadow-xl border border-slate-200">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
            <div className="flex items-center gap-3 min-w-0">
              <h3 className="text-lg font-bold text-slate-800 truncate">{editingLead.name}</h3>
              <TemperatureBadge temperature={editingLead.temperature} />
              {insuranceTypeLabel(editingLead.insuranceType) && (
                <span className="text-sm text-slate-400 truncate">· {insuranceTypeLabel(editingLead.insuranceType)}</span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {editingLead.phone && (
                <a
                  href={waLink(editingLead.phone)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                >
                  פתח ב-WhatsApp
                </a>
              )}
              <button onClick={closeLeadEditor} className="text-slate-400 hover:text-slate-700 text-xl leading-none">
                x
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2">
          <div className="p-6 grid grid-cols-1 gap-4 lg:border-l border-slate-100">
            <input
              value={leadForm.name}
              onChange={(e) => setLeadForm(prev => ({ ...prev, name: e.target.value }))}
              placeholder="שם מלא"
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
            />
            <input
              value={leadForm.phone}
              onChange={(e) => setLeadForm(prev => ({ ...prev, phone: e.target.value }))}
              placeholder="טלפון"
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
            />
            <input
              value={leadForm.email}
              onChange={(e) => setLeadForm(prev => ({ ...prev, email: e.target.value }))}
              placeholder="אימייל"
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
            />
            <input
              value={leadForm.value}
              onChange={(e) => setLeadForm(prev => ({ ...prev, value: e.target.value }))}
              placeholder="שווי ליד"
              type="number"
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
            />
            <select
              value={leadForm.department}
              onChange={(e) => setLeadForm(prev => ({ ...prev, department: e.target.value }))}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
            >
              {departments.map((department) => (
                <option key={department} value={department}>{department}</option>
              ))}
            </select>
            <select
              value={leadForm.status}
              onChange={(e) => setLeadForm(prev => ({ ...prev, status: e.target.value as LeadStatus }))}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200"
            >
              {Object.values(LeadStatus).map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
            <select
              value={leadForm.source}
              onChange={(e) => setLeadForm(prev => ({ ...prev, source: e.target.value }))}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 md:col-span-2"
            >
              {Array.from(new Set(leads.map((lead) => lead.source))).map((source) => (
                <option key={source} value={source}>{source}</option>
              ))}
            </select>
            <textarea
              value={leadForm.note}
              onChange={(e) => setLeadForm(prev => ({ ...prev, note: e.target.value }))}
              placeholder="תיאור / הערות על הלקוח"
              rows={4}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-200 md:col-span-2 resize-none"
            />
          </div>
          <div className="p-6 bg-slate-50/50 space-y-5">
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">פרטים מהבוט</h4>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <BotField label="סוג ביטוח" value={insuranceTypeLabel(editingLead.insuranceType)} />
                <BotField label="צורך" value={editingLead.needs} />
                <BotField label="גיל" value={editingLead.age} />
                <BotField label="יעד" value={editingLead.destination} />
                <BotField label="תאריכי נסיעה" value={editingLead.travelDates} />
                <BotField label="מספר נוסעים" value={editingLead.numTravelers} />
                <BotField label="מצב רפואי" value={editingLead.medicalConditions} />
                <BotField label="חברת ביטוח נוכחית" value={editingLead.currentInsurer} />
                <BotField label="דחיפות" value={editingLead.urgency} />
                <BotField label="מדינה" value={editingLead.country} />
                <BotField label="ימים מועדפים לשיחה" value={editingLead.preferredCallbackDays} />
                <BotField label="שעות מועדפות לשיחה" value={editingLead.preferredCallbackTime} />
              </dl>
              {editingLead.sentHarelLink && (
                <div className="mt-3 inline-flex items-center gap-1.5 bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold px-3 py-1.5 rounded-full">
                  🔗 נשלח קישור הראל להפקה עצמית
                </div>
              )}
              {editingLead.proposeCall && (
                <div className="mt-3 inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold px-3 py-1.5 rounded-full">
                  ⭐ הבוט ממליץ לקבוע שיחה{callbackWindow(editingLead) ? ` · ${callbackWindow(editingLead)}` : ''}
                </div>
              )}
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">שיחת WhatsApp</h4>
              <ConversationPanel phone={editingLead.phone} />
            </div>
          </div>
          </div>
          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2 sticky bottom-0 bg-white">
            <button
              onClick={closeLeadEditor}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 border border-slate-300 hover:bg-slate-50"
            >
              ביטול
            </button>
            <button
              onClick={handleSaveLead}
              className="px-4 py-2 rounded-lg text-sm font-bold text-white bg-blue-600 hover:bg-blue-700"
            >
              שמור שינויים
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
};

const BotField: React.FC<{ label: string; value?: string }> = ({ label, value }) => {
  if (!value) return null;
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-slate-400 font-medium">{label}</dt>
      <dd className="text-slate-700 font-medium break-words">{value}</dd>
    </div>
  );
};
