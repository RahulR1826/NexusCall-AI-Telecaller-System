import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
} from 'recharts';
import { getAnalytics, getCallLogs } from '../services/api';
import { TrendingUp, Clock, ThumbsUp, Calendar, Download, CheckCircle, AlertTriangle, Info, Loader2 } from 'lucide-react';

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = () => getAnalytics()
      .then(r => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
    load(); const timer = setInterval(load,5000); return () => clearInterval(timer);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-primary-600" size={32} />
      </div>
    );
  }

  const d = data || {};
  const total = d.completedCalls || 0;
  const interested = d.interested || 0;
  const convRate = d.conversionRate || 0;
  const avgDuration = d.avgDuration || 0;
  const sent = d.sentimentDistribution || { Positive: 0, Neutral: 0, Negative: 0 };
  const sentTotal = (sent.Positive + sent.Neutral + sent.Negative) || 1;

  const sentimentData = [
    { name: 'Positive', value: Math.round((sent.Positive / sentTotal) * 100), color: '#10b981' },
    { name: 'Neutral',  value: Math.round((sent.Neutral  / sentTotal) * 100), color: '#f59e0b' },
    { name: 'Negative', value: Math.round((sent.Negative / sentTotal) * 100), color: '#ef4444' },
  ];

  const hasData = total > 0;
  const exportCSV = async () => {
    try {
      const {data:logs} = await getCallLogs();
      const safe = value => { let s=String(value??''); if(/^[=+@\-\t\r]/.test(s))s="'"+s; return '"'+s.replaceAll('"','""')+'"'; };
      const columns=['customerName','customerPhone','customerCompany','status','intent','sentiment','duration','startTime','endTime'];
      const csv=[columns.join(','),...logs.map(row=>columns.map(c=>safe(row[c])).join(','))].join('\r\n');
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='nexuscall-call-results.csv';a.click();URL.revokeObjectURL(url);
    } catch(e) { alert('Export failed: '+e.message); }
  };

  const funnel = [
    { label: 'Total Calls',    value: d.totalCalls || 0 },
    { label: 'Completed',      value: total },
    { label: 'Interested',     value: interested },
    { label: 'Meeting Booked', value: d.meetingRequested || 0 },
  ].filter(f => f.value > 0);

  const funnelMax = funnel[0]?.value || 1;

  const kpis = [
    { icon: Calendar,  label: 'Total Calls',      value: (d.totalCalls || 0).toLocaleString() },
    { icon: Clock,     label: 'Avg Duration',      value: avgDuration ? `${Math.floor(avgDuration/60)}m ${avgDuration%60}s` : '—' },
    { icon: ThumbsUp,  label: 'Interested Leads',  value: interested.toLocaleString(), sub: `${convRate}% conversion` },
    { icon: TrendingUp,label: 'Callbacks',         value: (d.callbackRequested || 0).toString(), blue: true },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Call Analytics</h2>
          <p className="text-slate-400 text-sm mt-0.5">Real data from completed call sessions</p>
        </div>
        <button onClick={exportCSV} className="btn-ghost border border-slate-200 text-sm">
          <Download size={15} /> Export CSV
        </button>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ icon: Icon, label, value, sub, blue }, i) => (
          <motion.div key={label}
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className={`card p-5 ${blue ? 'border-primary-200 bg-primary-50' : ''}`}
          >
            <p className="text-xs font-medium text-slate-500 mb-1">{label}</p>
            <p className={`text-3xl font-extrabold ${blue ? 'text-primary-700' : 'text-slate-900'}`}>{value}</p>
            {sub && <p className="text-xs text-emerald-600 mt-1">{sub}</p>}
          </motion.div>
        ))}
      </div>

      {!hasData ? (
        <div className="card p-16 text-center">
          <TrendingUp size={40} className="mx-auto text-slate-200 mb-4" />
          <p className="text-slate-500 font-medium">No completed calls yet</p>
          <p className="text-slate-400 text-sm mt-1">Start a call from the Live Call page to see analytics here.</p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-5 gap-5">
          <div className="lg:col-span-3 space-y-5">
            {/* Conversion funnel */}
            <div className="card p-5">
              <h3 className="font-semibold text-slate-900 mb-4">Conversion Funnel</h3>
              <div className="space-y-3">
                {funnel.map(({ label, value }) => {
                  const pct = ((value / funnelMax) * 100).toFixed(1);
                  return (
                    <div key={label}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-slate-600">{label}</span>
                        <span className="font-semibold text-slate-900">{value.toLocaleString()} <span className="text-slate-400 font-normal text-xs">{pct}%</span></span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                          transition={{ delay: 0.2, duration: 0.8, ease: 'easeOut' }}
                          className="h-full bg-primary-500 rounded-full"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Intent breakdown */}
            <div className="card p-5">
              <h3 className="font-semibold text-slate-900 mb-4">Intent Breakdown</h3>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Interested',         value: d.interested || 0,        color: 'text-emerald-600', bg: 'bg-emerald-50' },
                  { label: 'Not Interested',      value: d.notInterested || 0,     color: 'text-red-600',     bg: 'bg-red-50' },
                  { label: 'Callback Requested',  value: d.callbackRequested || 0, color: 'text-amber-600',   bg: 'bg-amber-50' },
                  { label: 'Meeting Requested',   value: d.meetingRequested || 0,  color: 'text-blue-600',    bg: 'bg-blue-50' },
                ].map(({ label, value, color, bg }) => (
                  <div key={label} className={`${bg} rounded-xl p-4`}>
                    <p className={`text-2xl font-bold ${color}`}>{value}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sentiment chart */}
          <div className="lg:col-span-2 card p-5">
            <h3 className="font-semibold text-slate-900 mb-4">Sentiment Distribution</h3>
            <div className="flex items-center gap-6">
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={sentimentData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                    {sentimentData.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => `${v}%`} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3">
                {sentimentData.map(({ name, value, color }) => (
                  <div key={name} className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ background: color }} />
                    <span className="text-sm text-slate-700">{name}</span>
                    <span className="font-bold text-slate-900 ml-auto">{value}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">More Stats</h4>
              {[
                { label: 'Active Calls',    value: d.activeCalls || 0 },
                { label: 'Avg Duration',    value: avgDuration ? `${Math.floor(avgDuration/60)}m ${avgDuration%60}s` : '—' },
                { label: 'DB Mode',         value: d.dbMode || '—' },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between text-xs">
                  <span className="text-slate-500">{label}</span>
                  <span className="font-semibold text-slate-700">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
