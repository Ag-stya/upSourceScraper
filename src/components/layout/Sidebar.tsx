'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  LayoutDashboard, Search, UserPlus, Users, Copy, Download,
  Shield, Activity, ChevronLeft, ChevronRight, Zap,
  TrendingUp, Mail, ClipboardList,
} from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';

const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Search Candidates', href: '/candidates', icon: Search },
  { label: 'Add Candidate', href: '/candidates/add', icon: UserPlus },
  { label: 'Duplicate Review', href: '/duplicates', icon: Copy },
  { label: 'Export', href: '/export', icon: Download },
  { label: 'My Captures', href: '/my-captures', icon: ClipboardList },
];

const adminItems = [
  { label: 'Manage Users', href: '/admin/users', icon: Users },
  { label: 'Activity Logs', href: '/admin/logs', icon: Activity },
  { label: 'Email Reports', href: '/admin/reports', icon: Mail },
    { label: 'Recruiter Stats', href: '/admin/recruiter-stats', icon: TrendingUp, Mail },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const isAdmin = (session?.user as any)?.role === 'admin';

  return (
    <aside className={clsx(
      'fixed left-0 top-0 h-screen bg-white border-r border-surface-200/60 z-40 flex flex-col transition-all duration-300',
      collapsed ? 'w-[68px]' : 'w-[240px]'
    )}>
      {/* Logo */}
      <div className="px-4 h-16 flex items-center gap-3 border-b border-surface-200/60">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center flex-shrink-0 shadow-sm shadow-brand-500/20">
          <Zap className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="font-display font-bold text-ink-900 text-[17px] leading-tight tracking-tight">UpSource</h1>
            <p className="text-[9px] text-ink-400 uppercase tracking-[0.2em] font-medium">Candidate Vault</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {!collapsed && (
          <p className="px-3 mb-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-ink-400">Main</p>
        )}
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href}
              className={clsx('nav-item group', isActive && 'active')}
              title={collapsed ? item.label : undefined}>
              <item.icon className={clsx('w-[18px] h-[18px] flex-shrink-0 transition-colors', isActive ? 'text-brand-600' : 'text-ink-400 group-hover:text-ink-600')} />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}

        {isAdmin && (
          <>
            {!collapsed ? (
              <p className="px-3 mt-6 mb-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-ink-400">Admin</p>
            ) : (
              <div className="my-3 mx-2 h-px bg-surface-200/60" />
            )}
            {adminItems.map((item) => {
              const isActive = pathname.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href}
                  className={clsx('nav-item group', isActive && 'active')}
                  title={collapsed ? item.label : undefined}>
                  <item.icon className={clsx('w-[18px] h-[18px] flex-shrink-0 transition-colors', isActive ? 'text-brand-600' : 'text-ink-400 group-hover:text-ink-600')} />
                  {!collapsed && <span>{item.label}</span>}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* Collapse */}
      <button onClick={() => setCollapsed(!collapsed)}
        className="mx-3 mb-4 p-2.5 rounded-xl text-ink-400 hover:bg-surface-100 hover:text-ink-600 transition-all">
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </aside>
  );
}
