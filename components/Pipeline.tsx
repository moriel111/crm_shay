
import React from 'react';
import { Lead, LeadStatus } from '../types';
import { SOURCE_ICONS } from '../constants';
import { TemperatureBadge } from './TemperatureBadge';

interface PipelineProps {
  leads: Lead[];
  onUpdateStatus: (id: string, status: LeadStatus) => void;
}

export const Pipeline: React.FC<PipelineProps> = ({ leads, onUpdateStatus }) => {
  const columns = Object.values(LeadStatus);

  return (
    <div className="flex gap-6 overflow-x-auto pb-6 h-full min-h-[600px]">
      {columns.map((status) => {
        const columnLeads = leads.filter(l => l.status === status);
        const columnValue = columnLeads.reduce((acc, curr) => acc + (curr.value || 0), 0);

        return (
          <div key={status} className="w-80 shrink-0 flex flex-col">
            <div className="mb-4 flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-700">{status}</h3>
                <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full text-[10px] font-bold">
                  {columnLeads.length}
                </span>
              </div>
              <span className="text-slate-400 text-xs font-medium">₪{columnValue.toLocaleString()}</span>
            </div>

            <div className="flex-1 bg-slate-100/50 rounded-2xl p-3 space-y-3 min-h-[400px]">
              {columnLeads.length === 0 && (
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center">
                  <p className="text-slate-300 text-xs font-medium italic">אין לידים בשלב זה</p>
                </div>
              )}
              {columnLeads.map((lead) => (
                <div 
                  key={lead.id} 
                  draggable
                  className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 hover:shadow-md hover:border-blue-200 transition-all cursor-grab active:cursor-grabbing"
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="text-xs font-bold text-slate-800 truncate max-w-[150px]">{lead.name}</span>
                    <div className="w-5 h-5 flex items-center justify-center grayscale opacity-60">
                        {SOURCE_ICONS[lead.source]}
                    </div>
                  </div>
                  <div className="space-y-1 mb-3">
                    {lead.temperature && <TemperatureBadge temperature={lead.temperature} />}
                    <p className="text-[10px] text-slate-400 font-medium">₪{lead.value?.toLocaleString() || 0}</p>
                    <p className="text-[10px] text-slate-500 truncate">{lead.businessName || lead.email}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-50">
                    <div className="flex -space-x-1 rtl:space-x-reverse">
                      <div className="w-5 h-5 rounded-full bg-slate-200 border border-white"></div>
                      <div className="w-5 h-5 rounded-full bg-slate-300 border border-white"></div>
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {new Date(lead.createdAt).toLocaleDateString('he-IL')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
