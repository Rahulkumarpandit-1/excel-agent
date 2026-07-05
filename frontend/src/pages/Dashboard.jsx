import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { FiUsers, FiSend, FiClock, FiXCircle, FiTrendingUp, FiMail, FiRefreshCw } from 'react-icons/fi';

const StatCard = ({ icon: Icon, label, value, sub, color }) => (
  <div className="bg-slate-900/30 border border-slate-800/60 rounded-2xl p-5 flex items-start gap-4">
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${color}`}>
      <Icon size={18} />
    </div>
    <div>
      <p className="text-xs text-slate-500 font-medium">{label}</p>
      <p className="text-2xl font-extrabold text-slate-100 mt-0.5">{value ?? '—'}</p>
      {sub && <p className="text-[10px] text-slate-600 mt-0.5">{sub}</p>}
    </div>
  </div>
);

/* Tiny in-browser bar chart for recent sends */
const BarChart = ({ data }) => {
  if (!data || data.length === 0) return (
    <div className="flex items-center justify-center h-24 text-xs text-slate-600">No data yet</div>
  );
  const max = Math.max(...data.map(d => d.count), 1);
  return (
    <div className="flex items-end gap-1.5 h-24">
      {data.map((d, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1">
          <div
            className="w-full rounded-t-sm bg-indigo-500/70 transition-all"
            style={{ height: `${(d.count / max) * 80}px` }}
            title={`${d.label}: ${d.count}`}
          />
          <span className="text-[9px] text-slate-600 truncate w-full text-center">{d.label}</span>
        </div>
      ))}
    </div>
  );
};

const getStatusBadge = (status) => {
  const s = {
    Sent: 'text-emerald-400 bg-emerald-950/60 border-emerald-800/60',
    Pending: 'text-indigo-400 bg-indigo-950/60 border-indigo-800/60',
    Sending: 'text-blue-400 bg-blue-950/60 border-blue-800/60',
    Failed: 'text-rose-400 bg-rose-950/60 border-rose-800/60'
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${s[status] || s.Pending}`}>
      {status}
    </span>
  );
};

const Dashboard = () => {
  const [leadStats, setLeadStats] = useState(null);
  const [campaignStats, setCampaignStats] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartData, setChartData] = useState([]);

  const fetchAll = async () => {
    try {
      const [leadsRes, campaignRes, logsRes] = await Promise.all([
        API.get('/leads/stats'),
        API.get('/emails/stats').catch(() => ({ data: {} })),
        API.get('/emails/logs', { params: { limit: 8 } }).catch(() => ({ data: { logs: [] } }))
      ]);

      setLeadStats(leadsRes.data);
      setCampaignStats(campaignRes.data);
      setLogs(logsRes.data?.logs || []);

      // Build chart: last 7 days sent count (placeholder bar data derived from logs)
      const sentLogs = (logsRes.data?.logs || []).filter(l => l.status === 'Sent');
      const dayMap = {};
      sentLogs.forEach(l => {
        const d = new Date(l.sentAt || l.createdAt);
        const key = d.toLocaleDateString('en', { weekday: 'short' });
        dayMap[key] = (dayMap[key] || 0) + 1;
      });
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      setChartData(days.map(d => ({ label: d, count: dayMap[d] || 0 })));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const total = leadStats?.total || 0;
  const sent = campaignStats?.sent || 0;
  const pending = campaignStats?.pending || 0;
  const failed = campaignStats?.failed || 0;
  const replyRate = sent > 0 ? Math.round((logs.filter(l => l.Lead?.status === 'Replied').length / sent) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-slate-100 to-slate-300 bg-clip-text text-transparent">
            Dashboard
          </h1>
          <p className="text-slate-400 mt-1.5 text-sm">Your campaign overview at a glance.</p>
        </div>
        <button
          onClick={fetchAll}
          className="flex items-center gap-2 px-4 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-xs font-semibold rounded-xl transition-all cursor-pointer"
        >
          <FiRefreshCw size={13} />
          Refresh
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={FiUsers}
          label="Total Leads"
          value={loading ? '...' : total}
          sub="Imported contacts"
          color="bg-indigo-600/10 border-indigo-600/30 text-indigo-400"
        />
        <StatCard
          icon={FiSend}
          label="Emails Sent"
          value={loading ? '...' : sent}
          sub="All campaigns"
          color="bg-emerald-600/10 border-emerald-600/30 text-emerald-400"
        />
        <StatCard
          icon={FiClock}
          label="Pending"
          value={loading ? '...' : pending}
          sub="In queue"
          color="bg-blue-600/10 border-blue-600/30 text-blue-400"
        />
        <StatCard
          icon={FiXCircle}
          label="Failed"
          value={loading ? '...' : failed}
          sub="Delivery errors"
          color="bg-rose-600/10 border-rose-600/30 text-rose-400"
        />
      </div>

      {/* Progress Bar */}
      {(sent + pending + failed) > 0 && (
        <div className="bg-slate-900/30 border border-slate-800/60 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-200">Campaign Progress</p>
            <span className="text-xs text-slate-500">{sent} / {sent + pending + failed} sent</span>
          </div>
          <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all"
              style={{ width: `${Math.round((sent / (sent + pending + failed)) * 100)}%` }}
            />
          </div>
          <div className="flex gap-4 text-[10px] text-slate-500">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Sent: {sent}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500 inline-block" /> Pending: {pending}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500 inline-block" /> Failed: {failed}</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Sends Chart */}
        <div className="bg-slate-900/30 border border-slate-800/60 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <FiTrendingUp size={16} className="text-indigo-400" />
            <p className="text-sm font-semibold text-slate-200">Sends by Day of Week</p>
          </div>
          <BarChart data={chartData} />
        </div>

        {/* Reply Rate Circle */}
        <div className="bg-slate-900/30 border border-slate-800/60 rounded-2xl p-5 space-y-4 flex flex-col items-center justify-center">
          <p className="text-sm font-semibold text-slate-200">Reply Rate</p>
          <div className="relative w-28 h-28">
            <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#1e293b" strokeWidth="3" />
              <circle
                cx="18" cy="18" r="15.9" fill="none"
                stroke="url(#grad)" strokeWidth="3"
                strokeDasharray={`${replyRate} 100`}
                strokeLinecap="round"
              />
              <defs>
                <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl font-extrabold text-slate-100">{replyRate}%</span>
            </div>
          </div>
          <p className="text-xs text-slate-500">Based on leads marked as Replied</p>
        </div>
      </div>

      {/* Activity Feed */}
      <div className="bg-slate-900/30 border border-slate-800/60 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center gap-2">
          <FiMail size={15} className="text-slate-400" />
          <p className="text-sm font-semibold text-slate-200">Recent Email Activity</p>
        </div>
        {logs.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate-600">
            No email activity yet. Use the AI Campaign Generator to start your first outreach.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {logs.map((log) => (
              <div key={log.id} className="px-6 py-3 flex items-center gap-4 text-xs hover:bg-slate-900/20 transition-colors">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-200 truncate">{log.Lead?.name || '—'}</p>
                  <p className="text-slate-500 truncate">{log.subject}</p>
                </div>
                <div className="shrink-0 flex flex-col items-end gap-1">
                  {getStatusBadge(log.status)}
                  <span className="text-[10px] text-slate-600">
                    {log.type !== 'Initial' ? `🔄 ${log.type}` : 'Initial'}
                  </span>
                </div>
                <div className="text-[10px] text-slate-600 shrink-0 w-20 text-right">
                  {new Date(log.scheduledAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
