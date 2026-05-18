'use client';
import { useSession, signOut } from 'next-auth/react';
import { LogOut, HelpCircle } from 'lucide-react';
import { useState } from 'react';
import Link from 'next/link';

export default function Header() {
  const { data: session } = useSession();
  const [showTip, setShowTip] = useState(false);
  return (
    <header className="h-16 glass border-b border-surface-200/60 flex items-center justify-between px-6 sticky top-0 z-30">
      <div />
      <div className="flex items-center gap-3">
        <div className="relative">
          <button onClick={()=>setShowTip(!showTip)} className="p-2 rounded-xl text-ink-400 hover:bg-surface-100 hover:text-ink-600 transition-colors"><HelpCircle className="w-[18px] h-[18px]"/></button>
          {showTip&&(<div className="absolute right-0 top-12 w-72 card p-4 shadow-elevated animate-scale-in z-50">
            <p className="text-sm font-semibold text-ink-800 mb-2">Quick Tips</p>
            <div className="space-y-2 text-xs text-ink-600">
              <p>→ <b>Save from Naukri:</b> Open profile → click extension</p>
              <p>→ <b>Search first:</b> Check the vault before spending credits</p>
              <p>→ <b>Export:</b> Filter → download CSV</p>
            </div>
            <button onClick={()=>setShowTip(false)} className="mt-3 text-xs text-brand-600 hover:underline">Got it</button>
          </div>)}
        </div>
        <div className="flex items-center gap-3 pl-3 border-l border-surface-200">
          <Link href="/profile" className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-100 to-brand-200 flex items-center justify-center hover:ring-2 hover:ring-brand-300 transition-all cursor-pointer">
            <span className="text-xs font-bold text-brand-700">{session?.user?.name?.charAt(0)?.toUpperCase()||'U'}</span>
          </Link>
          <Link href="/profile" className="hidden sm:block hover:opacity-80 transition-opacity">
            <p className="text-sm font-semibold text-ink-800 leading-tight">{session?.user?.name||'User'}</p>
            <p className="text-[11px] text-ink-400 capitalize">{(session?.user as any)?.role||'recruiter'}</p>
          </Link>
          <button onClick={()=>signOut({callbackUrl:'/login'})} className="p-2 rounded-lg text-ink-400 hover:text-accent-red hover:bg-red-50 transition-colors" title="Sign out"><LogOut className="w-4 h-4"/></button>
        </div>
      </div>
    </header>
  );
}
