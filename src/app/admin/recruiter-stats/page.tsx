'use client';
import { useEffect, useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import { TrendingUp, Flame, Trophy, Users, ArrowUpDown } from 'lucide-react';
import clsx from 'clsx';

type SortKey = 'period' | 'today' | 'thisWeek' | 'thisMonth' | 'allTime' | 'avgPerDay' | 'streak' | 'bestDay';

export default function RecruiterStatsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);
  const [sortKey, setSortKey] = useState<SortKey>('period');
  const [sortAsc, setSortAsc] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/recruiter-stats?days=${days}`).then(r => r.json()).then(res => {
      if (res.success) setData(res.data);
    }).finally(() => setLoading(false));
  }, [days]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(false); }
  };

  const sorted = data?.recruiters?.slice().sort((a: any, b: any) => {
    const diff = (a[sortKey] || 0) - (b[sortKey] || 0);
    return sortAsc ? diff : -diff;
  }) || [];

  const medal = (i: number) => i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
  const streakFire = (s: number) => s >= 10 ? '🔥🔥🔥' : s >= 5 ? '🔥🔥' : s >= 2 ? '🔥' : s === 1 ? '✓' : '—';

  const SortHeader = ({ label, k, className = '' }: { label: string; k: SortKey; className?: string }) => (
    <th onClick={() => handleSort(k)}
      className={clsx('px-3 py-3 text-[11px] font-semibold uppercase tracking-wider cursor-pointer hover:bg-surface-100 transition-colors select-none', sortKey === k ? 'text-brand-600 bg-brand-50/50' : 'text-ink-500', className)}>
      <div className="flex items-center gap-1 justify-center">
        {label}
        {sortKey === k && <ArrowUpDown className="w-3 h-3" />}
      </div>
    </th>
  );

  return (
    <AppShell>
      <div className="page-header mb-6">
        <div>
          <h1 className="page-title">Recruiter Performance</h1>
          <p className="page-subtitle">Detailed metrics for every active recruiter</p>
        </div>
        <div className="flex bg-surface-100 rounded-xl p-1 gap-0.5">
          {[7, 14, 30, 90].map(d => (
            <button key={d} onClick={() => setDays(d)}
              className={clsx('px-3 py-1.5 text-xs font-medium rounded-lg transition-all', days === d ? 'bg-white text-ink-800 shadow-sm' : 'text-ink-400 hover:text-ink-600')}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-12" />)}</div>
      ) : !data ? (
        <div className="card p-12 text-center"><p className="text-ink-400">Failed to load data</p></div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <div className="card p-4 text-center">
              <div className="text-2xl font-display font-bold text-ink-900">{data.totals.period}</div>
              <div className="text-xs text-ink-500">Total ({days}d)</div>
            </div>
            <div className="card p-4 text-center">
              <div className="text-2xl font-display font-bold text-ink-900">{data.totals.today}</div>
              <div className="text-xs text-ink-500">Today</div>
            </div>
            <div className="card p-4 text-center">
              <div className="text-2xl font-display font-bold text-ink-900">{data.totals.active}/{data.totals.total}</div>
              <div className="text-xs text-ink-500">Active Recruiters</div>
            </div>
            <div className="card p-4 text-center">
              <div className="text-2xl font-display font-bold text-brand-600">{data.totals.avgPerDay}</div>
              <div className="text-xs text-ink-500">Team Avg/Day</div>
            </div>
          </div>

          {/* Main table */}
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-surface-200 bg-surface-50">
                    <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500 w-10">#</th>
                    <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-500 min-w-[160px]">Recruiter</th>
                    <SortHeader label="Today" k="today" />
                    <SortHeader label="Week" k="thisWeek" />
                    <SortHeader label="Month" k="thisMonth" />
                    <SortHeader label={`${days}d Total`} k="period" />
                    <SortHeader label="All Time" k="allTime" />
                    <SortHeader label="Avg/Day" k="avgPerDay" />
                    <SortHeader label="Best Day" k="bestDay" />
                    <SortHeader label="Streak" k="streak" />
                    <th className="px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-ink-500 text-center min-w-[180px]">Trend ({days}d)</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((r: any, i: number) => {
                    const maxPeriod = sorted[0]?.period || 1;
                    const pct = Math.round((r.period / maxPeriod) * 100);
                    return (
                      <tr key={r.email} className={clsx('border-b border-surface-100 hover:bg-surface-50/50 transition-colors', i < 3 && 'bg-amber-50/20')}>
                        <td className="px-3 py-3 text-center font-semibold text-ink-400">{medal(i)}</td>
                        <td className="px-3 py-3">
                          <div className="font-semibold text-ink-800 text-sm">{r.name}</div>
                          <div className="text-[11px] text-ink-400">{r.email}</div>
                        </td>
                        <td className={clsx('px-3 py-3 text-center font-semibold', r.today > 0 ? 'text-green-600' : 'text-ink-300')}>{r.today || '—'}</td>
                        <td className="px-3 py-3 text-center font-semibold text-ink-700">{r.thisWeek || '—'}</td>
                        <td className="px-3 py-3 text-center font-semibold text-ink-700">{r.thisMonth || '—'}</td>
                        <td className="px-3 py-3 text-center font-bold text-brand-600">{r.period || '—'}</td>
                        <td className="px-3 py-3 text-center text-ink-500">{r.allTime}</td>
                        <td className={clsx('px-3 py-3 text-center font-semibold', r.avgPerDay >= 5 ? 'text-green-600' : r.avgPerDay >= 2 ? 'text-ink-700' : 'text-red-500')}>
                          {r.avgPerDay}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className="font-semibold text-amber-600">{r.bestDay}</span>
                          {r.bestDate && <div className="text-[10px] text-ink-400">{new Date(r.bestDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div>}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span title={`${r.streak} consecutive working days`}>{streakFire(r.streak)}</span>
                          {r.streak > 0 && <span className="ml-1 text-xs font-semibold text-ink-600">{r.streak}d</span>}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-end gap-[2px] h-6">
                            {r.daily?.slice(-Math.min(days, 30)).map((d: any, di: number) => {
                              const max = Math.max(...r.daily.slice(-Math.min(days, 30)).map((x: any) => x.count), 1);
                              const h = Math.max(2, (d.count / max) * 100);
                              return (
                                <div key={di} className="flex-1 group relative">
                                  <div className={clsx('w-full rounded-t-sm transition-all', d.count > 0 ? 'bg-brand-500 hover:bg-brand-600' : 'bg-surface-200')}
                                    style={{ height: `${h}%`, minHeight: d.count > 0 ? '3px' : '1px' }} />
                                  <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block bg-ink-900 text-white text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap z-20">
                                    {new Date(d.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}: {d.count}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-surface-50 border-t-2 border-surface-300">
                    <td className="px-3 py-3" colSpan={2}><span className="font-bold text-ink-700">TEAM TOTAL</span></td>
                    <td className="px-3 py-3 text-center font-bold text-ink-800">{data.totals.today}</td>
                    <td className="px-3 py-3 text-center font-bold text-ink-800">{sorted.reduce((s: number, r: any) => s + r.thisWeek, 0)}</td>
                    <td className="px-3 py-3 text-center font-bold text-ink-800">{sorted.reduce((s: number, r: any) => s + r.thisMonth, 0)}</td>
                    <td className="px-3 py-3 text-center font-bold text-brand-700">{data.totals.period}</td>
                    <td className="px-3 py-3 text-center font-bold text-ink-800">{sorted.reduce((s: number, r: any) => s + r.allTime, 0)}</td>
                    <td className="px-3 py-3 text-center font-bold text-ink-800">{data.totals.avgPerDay}</td>
                    <td className="px-3 py-3" colSpan={3}></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
