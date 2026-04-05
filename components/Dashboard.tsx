
import React from 'react';
import { Lead, LeadStatus } from '../types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

interface DashboardProps {
  leads: Lead[];
}

const data = [
  { name: '10/10', leads: 4 },
  { name: '11/10', leads: 7 },
  { name: '12/10', leads: 5 },
  { name: '13/10', leads: 8 },
  { name: '14/10', leads: 12 },
  { name: '15/10', leads: 9 },
  { name: '16/10', leads: 15 },
];

export const Dashboard: React.FC<DashboardProps> = ({ leads }) => {
  const stats = {
    total: leads.length,
    today: leads.filter(l => l.createdAt.startsWith(new Date().toISOString().split('T')[0])).length || 2, // Mocking some today
    converted: leads.filter(l => l.status === LeadStatus.WON).length,
    value: leads.reduce((acc, curr) => acc + (curr.value || 0), 0),
  };

  return (
    <div className="space-y-8">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="סה״כ לידים" value={stats.total} icon="📈" color="blue" />
        <StatCard title="לידים חדשים היום" value={stats.today} icon="🔥" color="orange" />
        <StatCard title="סגירות" value={stats.converted} icon="🏆" color="green" />
        <StatCard title="שווי פייפליין" value={`₪${stats.value.toLocaleString()}`} icon="💰" color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800">קצב כניסת לידים</h3>
            <select className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1 text-sm outline-none">
              <option>7 ימים אחרונים</option>
              <option>30 ימים אחרונים</option>
            </select>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="leads" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorLeads)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Sources */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-800 mb-6">מקורות מובילים</h3>
          <div className="space-y-4">
            <SourceItem label="Facebook Ads" percent={45} color="blue" />
            <SourceItem label="WordPress Site" percent={25} color="indigo" />
            <SourceItem label="TikTok Organic" percent={15} color="black" />
            <SourceItem label="Wix Store" percent={10} color="purple" />
            <SourceItem label="אחר" percent={5} color="slate" />
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, color }: any) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center justify-between hover:scale-[1.02] transition-transform duration-200 cursor-default">
    <div>
      <p className="text-slate-500 text-sm font-medium">{title}</p>
      <h4 className="text-2xl font-bold mt-1 text-slate-800">{value}</h4>
    </div>
    <div className={`text-2xl p-3 rounded-xl bg-${color}-50`}>{icon}</div>
  </div>
);

const SourceItem = ({ label, percent, color }: any) => (
  <div>
    <div className="flex justify-between text-sm mb-1">
      <span className="font-medium text-slate-700">{label}</span>
      <span className="text-slate-400">{percent}%</span>
    </div>
    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
      <div 
        className={`h-full bg-${color === 'black' ? 'slate-900' : color + '-500'} rounded-full`}
        style={{ width: `${percent}%` }}
      ></div>
    </div>
  </div>
);
