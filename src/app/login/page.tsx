'use client';
import { useState, useEffect } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Zap, Eye, EyeOff, ArrowRight, AlertCircle, Users, Shield, Search, TrendingUp } from 'lucide-react';
import dynamic from 'next/dynamic';

const ThreeBackground = dynamic(() => import('@/components/ThreeBackground'), { ssr: false });

function StatPill({ icon: Icon, text }: { icon: any; text: string }) {
  return (
    <div className="flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full border border-white/10">
      <Icon className="w-3.5 h-3.5 text-brand-300" /><span className="text-xs text-brand-100 font-medium">{text}</span>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    if (!email.endsWith('@posterity.in')) { setError('Only @posterity.in emails allowed'); return; }
    setLoading(true);
    try {
      const res = await signIn('credentials', { email, password, redirect: false });
      if (res?.error) setError('Invalid email or password');
      else router.push('/dashboard');
    } catch { setError('Something went wrong'); }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-[48%] bg-gradient-to-br from-brand-950 via-brand-900 to-[#0a1628] relative overflow-hidden flex-col justify-between p-12">
        <ThreeBackground />
        <div className={`relative z-10 transition-all duration-700 ${mounted?'opacity-100 translate-y-0':'opacity-0 translate-y-4'}`}>
          <div className="flex items-center gap-3 mb-20">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/30"><Zap className="w-6 h-6 text-white"/></div>
            <div><h1 className="font-display font-bold text-white text-2xl tracking-tight">UpSource</h1><p className="text-brand-400 text-[10px] uppercase tracking-[0.25em] font-medium">Candidate Vault</p></div>
          </div>
          <h2 className="font-display text-[42px] font-bold text-white leading-[1.1] mb-5 tracking-tight">
            Stop paying twice<br/><span className="bg-gradient-to-r from-brand-300 to-brand-400 bg-clip-text text-transparent">for the same resume.</span>
          </h2>
          <p className="text-brand-200/80 text-lg max-w-[420px] leading-relaxed">Save every opened CV into your internal vault. Search before you spend. One shared database for your entire team.</p>
          <div className="flex flex-wrap gap-3 mt-10">
            <StatPill icon={Shield} text="Auto deduplication"/><StatPill icon={Search} text="Instant search"/>
            <StatPill icon={TrendingUp} text="Recruiter leaderboard"/><StatPill icon={Users} text="Team-wide vault"/>
          </div>
        </div>
        <div className={`relative z-10 flex gap-10 transition-all duration-700 delay-300 ${mounted?'opacity-100 translate-y-0':'opacity-0 translate-y-4'}`}>
          <div><div className="text-3xl font-display font-bold text-white">100%</div><div className="text-brand-400 text-sm">Internal</div></div>
          <div><div className="text-3xl font-display font-bold text-white">0</div><div className="text-brand-400 text-sm">Wasted views</div></div>
          <div><div className="text-3xl font-display font-bold text-white">1-Click</div><div className="text-brand-400 text-sm">Capture</div></div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 bg-surface-50">
        <div className={`w-full max-w-[400px] transition-all duration-500 delay-200 ${mounted?'opacity-100 translate-y-0':'opacity-0 translate-y-4'}`}>
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center"><Zap className="w-5 h-5 text-white"/></div>
            <h1 className="font-display font-bold text-ink-900 text-xl">UpSource</h1>
          </div>
          <h2 className="font-display text-[28px] font-bold text-ink-900 tracking-tight mb-1">Welcome back</h2>
          <p className="text-ink-500 mb-8">Sign in with your Posterity email</p>
          {error&&(<div className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-100 flex items-center gap-2.5 text-sm text-red-700 animate-scale-in"><AlertCircle className="w-4 h-4 flex-shrink-0"/>{error}</div>)}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div><label className="block text-sm font-semibold text-ink-700 mb-2">Email</label>
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@posterity.in" required className="input-field py-3"/></div>
            <div><label className="block text-sm font-semibold text-ink-700 mb-2">Password</label>
              <div className="relative"><input type={showPw?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password" required className="input-field py-3 pr-11"/>
                <button type="button" onClick={()=>setShowPw(!showPw)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 transition-colors">{showPw?<EyeOff className="w-4 h-4"/>:<Eye className="w-4 h-4"/>}</button></div></div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base mt-1">
              {loading?<span className="flex items-center gap-2"><svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Signing in...</span>
              :<span className="flex items-center gap-2">Sign in<ArrowRight className="w-4 h-4"/></span>}
            </button>
          </form>
          <p className="mt-10 text-xs text-center text-ink-400">Only @posterity.in accounts. Contact admin for access.</p>
        </div>
      </div>
    </div>
  );
}
