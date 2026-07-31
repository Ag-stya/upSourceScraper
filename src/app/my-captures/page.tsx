'use client';
import { useEffect, useState, useCallback } from 'react';
import AppShell from '@/components/layout/AppShell';
import { Calendar, Download, ChevronLeft, ChevronRight, ExternalLink, Clock, Users } from 'lucide-react';
import clsx from 'clsx';
import Link from 'next/link';

const PRESETS = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'thisWeek', label: 'This Week' },
  { key: 'thisMonth', label: 'This Month' },
  { key: 'last7', label: 'Last 7 Days' },
  { key: 'last30', label: 'Last 30 Days' },
  { key: 'custom', label: 'Custom Range' },
];

export default function MyCapturesPage() {
  const [preset, setPreset] = useState('today');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const fetchData = useCallback(async () => {
    setLoading(true);
    let url = `/api/my-captures?page=${page}&limit=50`;
    if (preset === 'custom') {
      if (dateFrom) url += `&from=${dateFrom}`;
      if (dateTo) url += `&to=${dateTo}`;
    } else {
      url += `&preset=${preset}`;
    }
    try {
      const r = await fetch(url);
      const res = await r.json();
      if (res.success) setData(res.data);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [preset, dateFrom, dateTo, page]);

  useEffect(() => { setPage(1); }, [preset, dateFrom, dateTo]);
  useEffect(() => { fetchData(); }, [fetchData]);

  const exportCsv = () => {
    let url = `/api/my-captures?format=csv`;
    if (preset === 'custom') {
      if (dateFrom) url += `&from=${dateFrom}`;
      if (dateTo) url += `&to=${dateTo}`;
    } else {
      url += `&preset=${preset}`;
    }
    window.open(url, '_blank');
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
  const formatTime = (d: string) => new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });

  return (
    <AppShell>
      <div className="page-header mb-5">
        <div>
          <h1 className="page-title">My Captures</h1>
          <p className="page-subtitle">Candidates you have added to the vault</p>
        </div>
        <button onClick={exportCsv} disabled={!data?.total} className="btn-primary text-sm">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Date filters */}
      <div className="card p-4 mb-5">
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map(p => (
            <button key={p.key} onClick={() => setPreset(p.key)}
              className={clsx('px-3 py-1.5 text-xs font-medium rounded-lg transition-all',
                preset === p.key ? 'bg-brand-600 text-white shadow-sm' : 'bg-surface-100 text-ink-500 hover:bg-surface-200 hover:text-ink-700')}>
              {p.label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="flex items-center gap-3 mt-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-ink-400" />
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="input-field text-sm py-1.5 w-40" />
            </div>
            <span className="text-ink-400 text-sm">to</span>
            <div>
              <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="input-field text-sm py-1.5 w-40" />
            </div>
          </div>
        )}
      </div>

      {/* Summary strip */}
      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          <div className="card p-4 text-center">
            <div className="text-2xl font-display font-bold text-brand-600">{data.total}</div>
            <div className="text-xs text-ink-500">Total Captures</div>
          </div>
          <div className="card p-4 text-center">
            <div className="text-2xl font-display font-bold text-ink-900">{data.dailySummary?.length || 0}</div>
            <div className="text-xs text-ink-500">Active Days</div>
          </div>
          <div className="card p-4 text-center">
            <div className="text-2xl font-display font-bold text-ink-900">
              {data.dailySummary?.length ? Math.max(...data.dailySummary.map((d: any) => d.count)) : 0}
            </div>
            <div className="text-xs text-ink-500">Best Day</div>
          </div>
          <div className="card p-4 text-center">
            <div className="text-2xl font-display font-bold text-ink-900">
              {data.dailySummary?.length ? Math.round(data.total / data.dailySummary.length) : 0}
            </div>
            <div className="text-xs text-ink-500">Avg / Day</div>
          </div>
        </div>
      )}

      {/* Daily breakdown pills */}
      {data?.dailySummary && data.dailySummary.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-5">
          {data.dailySummary.slice(0, 14).map((d: any) => (
            <div key={d._id} className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-50 rounded-lg border border-surface-200 text-xs">
              <span className="text-ink-500">{formatDate(d._id)}</span>
              <span className="font-bold text-brand-600">{d.count}</span>
            </div>
          ))}
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-12" />)}</div>
      ) : !data?.candidates?.length ? (
        <div className="card p-12 text-center">
          <Clock className="w-10 h-10 text-ink-300 mx-auto mb-3" />
          <p className="text-ink-500 font-medium">No captures found for this period</p>
          <p className="text-sm text-ink-400 mt-1">Try selecting a different date range</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-200 bg-surface-50">
                  <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500 w-10">#</th>
                  <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500 min-w-[150px]">Candidate</th>
                  <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500">Email</th>
                  <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500">Mobile</th>
                  <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500">Employer</th>
                  <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500">Experience</th>
                  <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500">CTC</th>
                  <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500">Source</th>
                  <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500">Added</th>
                  <th className="px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-ink-500 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {data.candidates.map((c: any, i: number) => (
                  <tr key={c._id} className="border-b border-surface-100 hover:bg-surface-50/50 transition-colors">
                    <td className="px-3 py-3 text-ink-400 text-xs">{(page - 1) * 50 + i + 1}</td>
                    <td className="px-3 py-3">
                      <Link href={`/candidates/${c._id}`} className="font-semibold text-ink-800 hover:text-brand-600 transition-colors">{c.name || 'Unknown'}</Link>
                      {c.currentDesignation && <div className="text-[11px] text-ink-400 mt-0.5">{c.currentDesignation}</div>}
                    </td>
                    <td className="px-3 py-3 text-ink-600 text-xs">{c.email || '—'}</td>
                    <td className="px-3 py-3 text-ink-600 text-xs">{c.mobile || '—'}</td>
                    <td className="px-3 py-3 text-ink-600 text-xs max-w-[140px] truncate">{c.currentEmployer || '—'}</td>
                    <td className="px-3 py-3 text-ink-600 text-xs">{c.totalExperience || '—'}</td>
                    <td className="px-3 py-3 text-ink-600 text-xs">{c.currentCtc || '—'}</td>
                    <td className="px-3 py-3">
                      <span className={clsx('badge text-[10px]', c.sourcePlatform === 'apna' ? 'badge-green' : 'badge-blue')}>
                        {c.sourcePlatform || 'manual'}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-ink-400 text-[11px] whitespace-nowrap">
                      {formatDate(c.createdAt)}<br />{formatTime(c.createdAt)}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <Link href={`/candidates/${c._id}`} className="text-ink-400 hover:text-brand-600"><ExternalLink className="w-3.5 h-3.5" /></Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {data.totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-surface-200 bg-surface-50">
              <span className="text-xs text-ink-500">
                Showing {(page - 1) * 50 + 1}–{Math.min(page * 50, data.total)} of {data.total}
              </span>
              <div className="flex items-center gap-1">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="p-1.5 rounded-lg hover:bg-surface-200 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
                <span className="text-xs text-ink-600 px-2">Page {page} of {data.totalPages}</span>
                <button onClick={() => setPage(p => Math.min(data.totalPages, p + 1))} disabled={page === data.totalPages}
                  className="p-1.5 rounded-lg hover:bg-surface-200 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
