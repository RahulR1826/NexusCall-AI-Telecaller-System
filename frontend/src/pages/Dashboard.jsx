import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  PhoneCall, BarChart3, TrendingUp, CalendarCheck,
  ArrowUpRight, Clock, Circle, ChevronRight, AlertCircle,
} from 'lucide-react';
import { getAnalytics, getCampaigns, getHealth } from '../services/api';

const statusColors = {
  'Interested':        'badge-green',
  'Meeting Requested': 'badge-blue',
  'Callback Requested':'badge-yellow',
  'Not Interested':    'badge-red',
  'Unknown':           'badge-gray',
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = () => Promise.all([getAnalytics(), getCampaigns(), getHealth()])
      .then(([aRes, cRes, hRes]) => {
        if (!active) return;
        setAnalytics(aRes.data);
        setCampaigns(cRes.data);
        setHealth(hRes.data);
      })
      .catch(err => console.warn('Dashboard load error:', err))
      .finally(() => setLoading(false));
    load();
    const timer = setInterval(load, 5000);
    return () => { active = false; clearInterval(timer); };
  }, []);

  const totalCalls  = analytics?.totalCalls  ?? 0;
  const conversions = analytics?.interested   ?? 0;
  const convRate    = analytics?.conversionRate ?? 0;
  const posPercent  = analytics?.sentimentDistribution
    ? Math.round((analytics.sentimentDistribution.Positive / Math.max(analytics.completedCalls, 1)) * 100)
    : 0;

  const kpis = [
    { icon: PhoneCall,     label: 'Total Calls',       value: totalCalls.toLocaleString(), sub: `${analytics?.completedCalls ?? 0} completed`, color: 'text-blue-600',    bg: 'bg-blue-50'    },
    { icon: TrendingUp,    label: 'Conversion Rate',   value: `${convRate}%`,              sub: `${conversions} interested leads`,             color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { icon: BarChart3,     label: 'Positive Sentiment',value: `${posPercent}%`,            sub: 'Across completed calls',                       color: 'text-violet-600',  bg: 'bg-violet-50'  },
    { icon: CalendarCheck, label: 'Avg Duration',      value: analytics?.avgDuration ? `${Math.floor(analytics.avgDuration/60)}m ${analytics.avgDuration%60}s` : '—', sub: 'Per completed call', color: 'text-amber-600', bg: 'bg-amber-50' },
  ];

  const hasData = analytics && analytics.totalCalls > 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
          <p className="text-slate-500 text-sm mt-0.5">NexusCall AI Telecaller — real-time overview</p>
        </div>
        <button onClick={() => navigate('/campaign')} className="btn-primary">+ New Campaign</button>
      </div>

      {/* Config warnings */}
      {health && (!health.services.llm.configured || !health.services.tts.voiceConfigured) && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800 flex items-start gap-3">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold mb-1">Configuration Required</p>
            <ul className="space-y-0.5 text-xs">
              {!health.services.llm.configured && <li>• Set <code>LLM_API_KEY</code> in <code>backend/.env</code> for real AI responses (OpenAI or Groq)</li>}
              {!health.services.tts.voiceConfigured && <li>• Set <code>ELEVEN_VOICE_ID</code> in <code>backend/.env</code> for voice playback</li>}
            </ul>
          </div>
        </div>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(({ icon: Icon, label, value, sub, color, bg }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="stat-card"
          >
            <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center mb-3`}>
              <Icon size={18} className={color} />
            </div>
            <p className="text-2xl font-bold text-slate-900">{loading ? '—' : value}</p>
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="text-xs text-slate-400 mt-1">{sub}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent calls */}
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h3 className="font-semibold text-slate-900">Recent Calls</h3>
            <button onClick={() => navigate('/live')} className="text-xs text-primary-600 font-medium flex items-center gap-1 hover:gap-2 transition-all">
              Start Call <ChevronRight size={14} />
            </button>
          </div>
          {loading ? (
            <div className="p-8 text-center text-slate-400 text-sm">Loading…</div>
          ) : !hasData ? (
            <div className="p-8 text-center">
              <p className="text-slate-400 text-sm mb-2">No calls yet</p>
              <button onClick={() => navigate('/live')} className="btn-primary text-sm">Start First Call →</button>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {(analytics.recentCalls || []).map((call, i) => (
                <div key={call.id || i} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50 transition-colors">
                  <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-xs shrink-0">
                    {(call.customerName || 'U').split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-900 text-sm truncate">{call.customerName || 'Unknown'}</p>
                    <p className="text-xs text-slate-400 truncate">{call.customerCompany || '—'}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`badge ${statusColors[call.intent] || 'badge-gray'}`}>{call.intent || 'Unknown'}</span>
                    {call.duration > 0 && (
                      <div className="flex items-center gap-1 text-xs text-slate-400">
                        <Clock size={11} /> {Math.floor(call.duration/60)}:{String(call.duration%60).padStart(2,'0')}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Quick actions */}
          <div className="card p-5">
            <h3 className="font-semibold text-slate-900 mb-4">Quick Actions</h3>
            <div className="space-y-2">
              {[
                { label: 'Start New Call',    icon: PhoneCall,     path: '/live' },
                { label: 'Call a Phone',      icon: PhoneCall,     path: '/phone' },
                { label: 'New Campaign',      icon: CalendarCheck, path: '/campaign' },
                { label: 'View Analytics',    icon: BarChart3,     path: '/analytics' },
                { label: 'Customer Feedback', icon: TrendingUp,    path: '/feedback' },
              ].map(({ label, icon: Icon, path }) => (
                <button key={label} onClick={() => navigate(path)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-700 hover:bg-slate-50 hover:text-primary-600 transition-colors text-left">
                  <Icon size={15} className="text-slate-400" /> {label}
                  <ChevronRight size={13} className="ml-auto text-slate-300" />
                </button>
              ))}
            </div>
          </div>

          {/* Active campaigns */}
          <div className="card p-5">
            <h3 className="font-semibold text-slate-900 mb-3">Campaigns</h3>
            {loading ? (
              <p className="text-slate-400 text-sm">Loading…</p>
            ) : campaigns.length === 0 ? (
              <div className="text-center py-4">
                <p className="text-slate-400 text-sm">No campaigns yet.</p>
                <button onClick={() => navigate('/campaign')} className="text-primary-600 text-xs mt-1 font-medium hover:underline">Create one →</button>
              </div>
            ) : (
              <ul className="space-y-2">
                {campaigns.slice(0, 4).map((c, i) => (
                  <li key={i} className="text-sm text-slate-700 flex items-center gap-2">
                    <Circle size={8} className={c.status === 'active' ? 'text-emerald-500 fill-emerald-500' : 'text-slate-300 fill-slate-300'} />
                    <span className="truncate">{c.name || 'Untitled'}</span>
                    <span className="text-xs text-slate-400 ml-auto">{c.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* System status */}
          {health && (
            <div className="card p-5">
              <h3 className="font-semibold text-slate-900 mb-3 text-sm">System Status</h3>
              <div className="space-y-2">
                {[
                  { label: 'Backend', ok: true },
                  { label: 'Database', ok: health.services.database.mode !== 'memory' },
                  { label: 'LLM', ok: health.services.llm.configured, note: health.services.llm.model },
                  { label: 'Phone calls', ok: health.services.twilio.ready },
                  { label: 'HTTPS tunnel', ok: Boolean(health.services.twilio.publicUrl) },
                  { label: 'Browser voice', ok: health.services.browserVoice?.engine==='browser', note: 'browser speech; no ElevenLabs' },
                ].map(({ label, ok, note }) => (
                  <div key={label} className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">{label}{note ? ` (${note})` : ''}</span>
                    <span className={`font-semibold ${ok ? 'text-emerald-600' : 'text-amber-500'}`}>
                      {ok ? '✓ Ready' : '⚠ Config needed'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
