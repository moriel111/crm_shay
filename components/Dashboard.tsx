
import React, { useMemo } from 'react';
import { Lead } from '../types';
import { insuranceTypeLabel } from '../constants';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface DashboardProps {
  leads: Lead[];
}

const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

export const Dashboard: React.FC<DashboardProps> = ({ leads }) => {
  const active = useMemo(() => leads.filter((l) => !l.deleted), [leads]);

  const todayKey = new Date().toISOString().split('T')[0];
  const stats = {
    total: active.length,
    today: active.filter((l) => l.createdAt.startsWith(todayKey)).length,
    hot: active.filter((l) => l.temperature === 'hot').length,
    awaitingCall: active.filter((l) => l.proposeCall).length,
  };

  // Lead intake over the last 7 days, derived from real createdAt timestamps.
  const chartData = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => startOfDay(new Date(Date.now() - (6 - i) * 86400000)));
    return days.map((d) => {
      const key = d.toISOString().split('T')[0];
      return {
        name: d.toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit' }),
        leads: active.filter((l) => l.createdAt.startsWith(key)).length,
      };
    });
  }, [active]);

  // Top insurance lines, by the line the lead is tagged with (or the bot's type).
  const topLines = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of active) {
      const label = l.department || insuranceTypeLabel(l.insuranceType) || 'לא מסווג';
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
    const total = active.length || 1;
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, count]) => ({ label, percent: Math.round((count / total) * 100) }));
  }, [active]);

  return (
    <div className="space-y-8">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="סה״כ לידים" value={stats.total} icon="📈" color="blue" />
        <StatCard title="לידים חדשים היום" value={stats.today} icon="🔥" color="orange" />
        <StatCard title="לידים חמים" value={stats.hot} icon="🌡️" color="red" />
        <StatCard title="ממתינים לתיאום שיחה" value={stats.awaitingCall} icon="📞" color="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800">קצב כניסת לידים</h3>
            <span className="text-xs text-slate-400">7 ימים אחרונים</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="leads" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorLeads)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top insurance lines */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-800 mb-6">סוגי ביטוח מובילים</h3>
          <div className="space-y-4">
            {topLines.length === 0 && (
              <p className="text-sm text-slate-400">אין עדיין לידים להצגה.</p>
            )}
            {topLines.map((line) => (
              <LineItem key={line.label} label={line.label} percent={line.percent} />
            ))}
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

const LineItem = ({ label, percent }: any) => (
  <div>
    <div className="flex justify-between text-sm mb-1">
      <span className="font-medium text-slate-700">{label}</span>
      <span className="text-slate-400">{percent}%</span>
    </div>
    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${percent}%` }}></div>
    </div>
  </div>
);
