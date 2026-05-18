'use client';

import { useEffect, useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import {
  Users, UserPlus, Shield, TrendingUp, Briefcase, MapPin, Tag, Clock, Trophy, Medal, Award, Flame, Calendar, Zap,
} from 'lucide-react';
import clsx from 'clsx';

const statIcons = [
  { icon: Users, label: 'Total Candidates', key: 'totalCandidates', gradient: 'from-brand-500 to-brand-600', iconBg: 'bg-brand-50 text-brand-600' },
  { icon: UserPlus, label: 'Added This Week', key: 'addedThisWeek', gradient: 'from-emerald-500 to-emerald-600', iconBg: 'bg-emerald-50 text-emerald-600' },
  { icon: TrendingUp, label: 'From Naukri', key: 'naukriCandidates', gradient: 'from-violet-500 to-purple-600', iconBg: 'bg-purple-50 text-purple-600' },
  { icon: Shield, label: 'Duplicates Prevented', key: 'duplicatesPrevented', gradient: 'from-amber-500 to-orange-500', iconBg: 'bg-amber-50 text-amber-600' },
];

function StatCard({ icon: Icon, label, value, iconBg, gradient, delay }: any) {
  return (
    <div className="card card-interactive p-5 animate-slide-up relative overflow-hidden group" style={{ animationDelay: `${delay}ms` }}>
      <div className={`absolute top-0 right-0 w-24 h-24 bg-gradient-to-br ${gradient} opacity-[0.04] rounded-full -translate-y-6 translate-x-6 group-hover:opacity-[0.08] transition-opacity`} />
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBg}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="text-[28px] font-bold font-display text-ink-900 mt-3 tracking-tight">{value}</div>
      <div className="text-sm text-ink-500">{label}</div>
    </div>
  );
}

function TopList({ title, items, icon: Icon }: { title: string; items: { label: string; count: number }[]; icon: any }) {
  if (!items.length) return null;
  const maxCount = Math.max(...items.map(i => i.count), 1);
  return (
    <div className="card p-5 animate-slide-up">
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4 text-ink-400" />
        <h3 className="text-sm font-semibold text-ink-700">{title}</h3>
      </div>
      <div className="space-y-3">
        {items.slice(0, 6).map((item, i) => (
          <div key={i}>
            <div className="flex items-center justify-between text-sm mb-1">
              <span className="text-ink-700 truncate">{item.label}</span>
              <span className="text-ink-400 font-mono text-xs ml-2">{item.count}</span>
            </div>
            <div className="h-1.5 bg-surface-100 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-brand-400 to-brand-500 rounded-full transition-all duration-1000 ease-out"
                style={{ width: `${(item.count / maxCount) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const rankMeta = [
  { icon: Trophy, color: 'text-amber-500', bg: 'bg-gradient-to-br from-amber-50 to-amber-100/50', border: 'border-amber-200/60', numBg: 'bg-amber-100 text-amber-700' },
  { icon: Medal, color: 'text-zinc-400', bg: 'bg-gradient-to-br from-zinc-50 to-zinc-100/50', border: 'border-zinc-200/60', numBg: 'bg-zinc-100 text-zinc-600' },
  { icon: Award, color: 'text-orange-600', bg: 'bg-gradient-to-br from-orange-50 to-orange-100/50', border: 'border-orange-200/60', numBg: 'bg-orange-100 text-orange-700' },
];

function Leaderboard({ leaderboard }: { leaderboard: any }) {
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'total'>('week');
  const data: { name: string; count: number }[] = leaderboard?.[period] || [];

  return (
    <div className="card p-6 lg:col-span-3 animate-slide-up" style={{ animationDelay: '100ms' }}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-100 to-amber-200/50 flex items-center justify-center">
            <Trophy className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <h3 className="text-base font-display font-bold text-ink-800 tracking-tight">Recruiter Leaderboard</h3>
            <p className="text-xs text-ink-400">Who's adding the most candidates?</p>
          </div>
        </div>
        <div className="flex bg-surface-100/80 rounded-xl p-1 gap-0.5">
          {(['today', 'week', 'month', 'total'] as const).map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              className={clsx('px-3 py-1.5 text-xs font-medium rounded-lg transition-all',
                period === p ? 'bg-white text-ink-800 shadow-sm' : 'text-ink-400 hover:text-ink-600')}>
              {p === 'total' ? 'All Time' : p === 'week' ? 'This Week' : p === 'month' ? 'This Month' : 'Today'}
            </button>
          ))}
        </div>
      </div>

      {data.length === 0 ? (
        <div className="text-center py-10">
          <Flame className="w-8 h-8 text-ink-300 mx-auto mb-3" />
          <p className="text-sm text-ink-400">No candidates added in this period yet.</p>
          <p className="text-xs text-ink-300 mt-1">Start capturing from Naukri to see the leaderboard!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {data.slice(0, 3).map((entry, i) => {
            const meta = rankMeta[i];
            return (
              <div key={i} className={clsx('rounded-2xl border p-5 flex items-center gap-4 transition-all hover:shadow-card-hover', meta.bg, meta.border)}>
                <div className={clsx('w-12 h-12 rounded-full flex items-center justify-center font-display font-bold text-lg', meta.numBg)}>
                  #{i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-ink-800 truncate">{entry.name}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <meta.icon className={clsx('w-3.5 h-3.5', meta.color)} />
                    <span className="text-2xl font-display font-bold text-ink-900">{entry.count}</span>
                    <span className="text-xs text-ink-400 ml-0.5">candidates</span>
                  </div>
                </div>
              </div>
            );
          })}
          {data.length > 3 && (
            <div className="sm:col-span-2 lg:col-span-3 mt-1 space-y-1.5">
              {data.slice(3).map((entry, i) => (
                <div key={i+3} className="flex items-center justify-between py-2.5 px-4 rounded-xl bg-surface-50/80 hover:bg-surface-100/80 transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-ink-400 w-6">#{i + 4}</span>
                    <span className="text-sm font-medium text-ink-700">{entry.name}</span>
                  </div>
                  <span className="text-sm font-display font-bold text-ink-700">{entry.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard/stats')
      .then(r => r.json())
      .then(res => { if (res.success) setStats(res.data); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <AppShell>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[...Array(4)].map((_, i) => <div key={i} className="skeleton h-32" />)}
      </div>
      <div className="skeleton h-52 mb-8" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-64" />)}
      </div>
    </AppShell>
  );

  return (
    <AppShell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Your candidate vault at a glance</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-ink-400">
          <Calendar className="w-3.5 h-3.5" />
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statIcons.map((s, i) => (
          <StatCard key={s.key} icon={s.icon} label={s.label} value={(stats as any)?.[s.key] || 0}
            iconBg={s.iconBg} gradient={s.gradient} delay={i * 60} />
        ))}
      </div>

      {/* Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        <Leaderboard leaderboard={stats?.leaderboard} />
      </div>

      {/* Mini stats row */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Added Today', value: stats?.addedToday || 0, icon: Zap },
          { label: 'This Week', value: stats?.addedThisWeek || 0, icon: Flame },
          { label: 'This Month', value: stats?.addedThisMonth || 0, icon: Calendar },
        ].map((s, i) => (
          <div key={i} className="card p-4 text-center animate-slide-up" style={{ animationDelay: `${200 + i * 60}ms` }}>
            <s.icon className="w-4 h-4 text-ink-400 mx-auto mb-2" />
            <div className="text-xl font-display font-bold text-ink-900">{s.value}</div>
            <div className="text-xs text-ink-500">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        <TopList title="Top Skills" items={(stats?.topSkills || []).map((s: any) => ({ label: s.skill, count: s.count }))} icon={Tag} />
        <TopList title="Top Locations" items={(stats?.topLocations || []).map((l: any) => ({ label: l.location, count: l.count }))} icon={MapPin} />
        <TopList title="Top Sources" items={(stats?.topSources || []).map((s: any) => ({ label: s.source, count: s.count }))} icon={Briefcase} />
      </div>

      {/* Recent captures */}
      <div className="card p-5 animate-slide-up" style={{ animationDelay: '300ms' }}>
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-4 h-4 text-ink-400" />
          <h3 className="text-sm font-semibold text-ink-700">Recent Captures</h3>
        </div>
        {stats?.recentCaptures?.length ? (
          <div className="space-y-2">
            {stats.recentCaptures.map((c: any, i: number) => (
              <div key={i} className="flex items-center justify-between py-2.5 px-3 rounded-xl hover:bg-surface-50 transition-colors border-b border-surface-100/60 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-brand-50 flex items-center justify-center">
                    <span className="text-xs font-bold text-brand-600">{(c.candidateId?.name || 'U')[0]}</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ink-800">{c.candidateId?.name || 'Unknown'}</p>
                    <p className="text-[11px] text-ink-400">by {c.capturedBy?.name || 'Unknown'} via {c.captureMethod}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`badge text-[10px] ${c.dedupeResult === 'new' ? 'badge-green' : 'badge-amber'}`}>
                    {c.dedupeResult === 'new' ? 'New' : 'Duplicate'}
                  </span>
                  <p className="text-[10px] text-ink-400 mt-1">{c.capturedAt ? new Date(c.capturedAt).toLocaleDateString() : ''}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10">
            <Zap className="w-8 h-8 text-ink-300 mx-auto mb-3" />
            <p className="text-sm text-ink-400">No captures yet. Start saving candidates!</p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
