'use client';
import { useEffect, useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import { Mail, Send, UserPlus, CheckCircle2, XCircle, Users, BarChart3 } from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const REPORT_TYPES = [
  { key: 'individual_daily', label: 'Individual Daily', desc: 'Personalized report to each recruiter with their rank, stats, and top 3 leaderboard', schedule: 'Mon–Fri 6:30 PM IST', color: 'badge-blue', icon: '📧' },
  { key: 'director_weekly', label: 'Director Weekly', desc: 'Org performance overview with top/bottom 3, averages, and trends', schedule: 'Monday 3:00 PM IST', color: 'badge-purple', icon: '📊' },
  { key: 'director_monthly', label: 'Director Monthly', desc: 'Full month breakdown with team rankings, source analysis, and MoM comparison', schedule: '1st of month 3:00 PM IST', color: 'badge-amber', icon: '📊' },
];

export default function ReportsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState<string | null>(null);
  const [newEmail, setNewEmail] = useState('');
  const [newType, setNewType] = useState('director_weekly');

  const load = () => {
    fetch('/api/admin/reports').then(r => r.json()).then(r => { if (r.success) setData(r.data); }).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const trigger = async (type: string) => {
    setSending(type);
    try {
      const r = await fetch('/api/admin/reports', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'trigger', type }) });
      const d = await r.json();
      if (d.success) toast.success(`Sent to ${d.sent || 0} recipients`);
      else toast.error(d.error || 'Failed');
      load();
    } catch { toast.error('Network error'); }
    setSending(null);
  };

  const subscribe = async () => {
    if (!newEmail) return;
    const r = await fetch('/api/admin/reports', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'subscribe', email: newEmail, reportType: newType }) });
    const d = await r.json();
    if (d.success) { toast.success(d.message); setNewEmail(''); load(); }
    else toast.error(d.error);
  };

  const unsubscribe = async (id: string) => {
    await fetch('/api/admin/reports', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'unsubscribe', id }) });
    toast.success('Removed'); load();
  };

  if (loading) return <AppShell><div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="skeleton h-32" />)}</div></AppShell>;

  const directorSubs = (data?.subscriptions || []).filter((s: any) => s.reportType.startsWith('director'));
  const typeBadgeColor: Record<string, string> = { individual_daily: 'badge-blue', director_weekly: 'badge-purple', director_monthly: 'badge-amber', daily: 'badge-blue', weekly: 'badge-purple', monthly: 'badge-amber' };

  return (
    <AppShell>
      <div className="page-header">
        <div><h1 className="page-title">Email Reports</h1><p className="page-subtitle">Automated performance reports for recruiters and directors</p></div>
      </div>

      {/* Schedule overview */}
      <div className="card p-5 mb-6 bg-gradient-to-r from-brand-50/50 to-purple-50/30">
        <h3 className="text-sm font-semibold text-ink-800 mb-3">Report Schedule (IST)</h3>
        <div className="space-y-2">
          {REPORT_TYPES.map(rt => (
            <div key={rt.key} className="flex items-start gap-3">
              <span className="text-lg">{rt.icon}</span>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-ink-800">{rt.label}</span>
                  <span className={`badge text-[10px] ${rt.color}`}>{rt.schedule}</span>
                </div>
                <p className="text-xs text-ink-500 mt-0.5">{rt.desc}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-ink-400 mt-3">Individual reports go to all active users automatically. Director reports go only to subscribed emails below.</p>
      </div>

      {/* Manual triggers */}
      <div className="card p-5 mb-6">
        <h3 className="text-sm font-semibold text-ink-800 mb-1">Generate Report Now</h3>
        <p className="text-xs text-ink-400 mb-4">Manually trigger any report type — sends immediately.</p>
        <div className="flex flex-wrap gap-3">
          {REPORT_TYPES.map(rt => (
            <button key={rt.key} onClick={() => trigger(rt.key)} disabled={!!sending}
              className={clsx('btn-primary text-sm', sending === rt.key && 'opacity-50')}>
              <Send className="w-3.5 h-3.5" />
              {sending === rt.key ? 'Sending...' : `Run ${rt.label}`}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Report History */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-ink-800 mb-1 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-ink-400" /> Report History</h3>
          <p className="text-xs text-ink-400 mb-4">Recent report deliveries</p>
          {data?.history?.length > 0 ? (
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {data.history.map((h: any, i: number) => (
                <div key={i} className="flex items-center justify-between py-2.5 border-b border-surface-100 last:border-0">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-ink-800">{h.reportType.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}</span>
                      <span className={`badge text-[10px] ${h.status === 'success' ? 'badge-green' : h.status === 'partial' ? 'badge-amber' : 'badge-red'}`}>{h.status}</span>
                    </div>
                    <p className="text-[11px] text-ink-400 mt-0.5">
                      {new Date(h.sentAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}, {new Date(h.sentAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })} IST
                      {' · '}{h.recipientCount} recipient{h.recipientCount !== 1 ? 's' : ''}
                      {h.triggeredBy !== 'scheduler' ? ` · by ${h.triggeredBy}` : ' · auto'}
                    </p>
                  </div>
                  {h.status === 'success' ? <CheckCircle2 className="w-4 h-4 text-accent-green flex-shrink-0" /> : <XCircle className="w-4 h-4 text-accent-red flex-shrink-0" />}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-400 text-center py-8">No reports sent yet. Trigger one above to test.</p>
          )}
        </div>

        {/* Director Subscriptions */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-ink-800 mb-1 flex items-center gap-2"><Users className="w-4 h-4 text-ink-400" /> Director Subscriptions</h3>
          <p className="text-xs text-ink-400 mb-4">Add director/management emails to receive weekly and monthly org reports</p>

          <div className="flex gap-2 mb-4">
            <select value={newType} onChange={e => setNewType(e.target.value)} className="input-field text-sm py-2 w-44">
              <option value="director_weekly">Director Weekly</option>
              <option value="director_monthly">Director Monthly</option>
            </select>
            <input value={newEmail} onChange={e => setNewEmail(e.target.value)} placeholder="director@company.com" className="input-field text-sm py-2 flex-1"
              onKeyDown={e => { if (e.key === 'Enter') subscribe(); }} />
            <button onClick={subscribe} className="btn-primary text-sm whitespace-nowrap"><UserPlus className="w-3.5 h-3.5" /> Add</button>
          </div>

          {directorSubs.length > 0 ? (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {directorSubs.map((s: any) => (
                <div key={s._id} className="flex items-center justify-between py-2 px-3 rounded-xl bg-surface-50">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-ink-400" />
                    <span className="text-sm text-ink-700">{s.email}</span>
                    <span className={`badge text-[10px] ${typeBadgeColor[s.reportType] || 'badge-gray'}`}>
                      {s.reportType === 'director_weekly' ? 'WEEKLY' : 'MONTHLY'}
                    </span>
                  </div>
                  <button onClick={() => unsubscribe(s._id)} className="text-xs text-accent-red hover:underline">Remove</button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <p className="text-sm text-ink-400 mb-2">No director subscriptions yet</p>
              <p className="text-xs text-ink-300">Add director emails above to start receiving org-wide performance reports</p>
            </div>
          )}

          <div className="mt-4 p-3 rounded-lg bg-blue-50/50 border border-blue-100">
            <p className="text-xs text-blue-700">
              <strong>Note:</strong> Individual daily reports are sent automatically to all active UpSource users. Only add director/management emails here for the org-wide weekly and monthly reports.
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
