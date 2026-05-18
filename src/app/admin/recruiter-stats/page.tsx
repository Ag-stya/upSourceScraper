'use client';
import { useEffect, useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import { Users, TrendingUp } from 'lucide-react';
import clsx from 'clsx';

export default function RecruiterStatsPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(7);
  useEffect(() => { setLoading(true); fetch(`/api/admin/recruiter-stats?days=${days}`).then(r=>r.json()).then(res=>{if(res.success)setStats(res.data)}).finally(()=>setLoading(false)); }, [days]);

  return (
    <AppShell>
      <div className="page-header">
        <div><h1 className="page-title">Recruiter Performance</h1><p className="page-subtitle">Who added how many candidates and when</p></div>
        <div className="flex bg-surface-100 rounded-xl p-1 gap-0.5">
          {[7,14,30,90].map(d=>(<button key={d} onClick={()=>setDays(d)} className={clsx('px-3 py-1.5 text-xs font-medium rounded-lg transition-all',days===d?'bg-white text-ink-800 shadow-sm':'text-ink-400 hover:text-ink-600')}>{d}d</button>))}
        </div>
      </div>
      {loading?(<div className="space-y-4">{[...Array(3)].map((_,i)=><div key={i} className="skeleton h-24"/>)}</div>
      ):!stats?.recruiters?.length?(
        <div className="card p-12 text-center"><Users className="w-10 h-10 text-ink-300 mx-auto mb-3"/><p className="text-ink-500">No data for this period</p></div>
      ):(
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="card p-5 text-center"><div className="text-2xl font-display font-bold text-ink-900">{stats.totalCandidates}</div><div className="text-sm text-ink-500">Total in {days} days</div></div>
            <div className="card p-5 text-center"><div className="text-2xl font-display font-bold text-ink-900">{stats.recruiters.length}</div><div className="text-sm text-ink-500">Active recruiters</div></div>
            <div className="card p-5 text-center"><div className="text-2xl font-display font-bold text-ink-900">{Math.round(stats.totalCandidates/stats.recruiters.length)}</div><div className="text-sm text-ink-500">Avg per recruiter</div></div>
          </div>
          <div className="space-y-4">
            {stats.recruiters.map((rec:any,idx:number)=>(
              <div key={idx} className="card p-5 animate-slide-up" style={{animationDelay:`${idx*50}ms`}}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={clsx('w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm',idx===0?'bg-amber-100 text-amber-700':idx===1?'bg-zinc-100 text-zinc-600':idx===2?'bg-orange-100 text-orange-700':'bg-surface-100 text-ink-500')}>
                      {rec.avatar?<img src={rec.avatar} className="w-10 h-10 rounded-full object-cover"/>:`#${idx+1}`}
                    </div>
                    <div><p className="font-semibold text-ink-800">{rec.name}</p><p className="text-xs text-ink-400">{rec.email}</p></div>
                  </div>
                  <div className="text-right"><div className="text-2xl font-display font-bold text-ink-900">{rec.total}</div><div className="text-xs text-ink-400">candidates</div></div>
                </div>
                {rec.daily?.length>0&&(
                  <div><p className="text-[10px] text-ink-400 mb-2 uppercase tracking-wider font-medium">Daily activity</p>
                    <div className="flex items-end gap-[3px] h-14">
                      {rec.daily.map((d:any,i:number)=>{const max=Math.max(...rec.daily.map((x:any)=>x.count),1);const h=Math.max(3,(d.count/max)*100);return(
                        <div key={i} className="flex-1 group relative">
                          <div className="w-full rounded-t-sm bg-gradient-to-t from-brand-400 to-brand-500 hover:from-brand-500 hover:to-brand-600 cursor-pointer transition-all" style={{height:`${h}%`,minHeight:d.count>0?'3px':'2px',opacity:d.count>0?1:0.15}}/>
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block bg-ink-900 text-white text-[10px] px-2 py-1 rounded-md whitespace-nowrap z-10">{new Date(d.date).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}: {d.count}</div>
                        </div>)})}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </AppShell>
  );
}
