'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell';
import {
  Search, Filter, Download, ChevronLeft, ChevronRight, X, SlidersHorizontal,
  Eye, UserPlus, ExternalLink,
} from 'lucide-react';
import clsx from 'clsx';
import Link from 'next/link';

interface CandidateRow {
  _id: string;
  name: string;
  email?: string;
  mobile?: string;
  currentLocation?: string;
  currentDesignation?: string;
  currentEmployer?: string;
  totalExperience?: string;
  expectedCtc?: string;
  noticePeriod?: string;
  sourcePlatform?: string;
  status: string;
  skills: string[];
  createdBy?: { name: string };
  createdAt: string;
}

const statusColors: Record<string, string> = {
  new: 'badge-blue',
  contacted: 'badge-purple',
  screening: 'badge-amber',
  shortlisted: 'badge-green',
  rejected: 'badge-red',
  hired: 'badge-green',
  on_hold: 'badge-gray',
};

export default function CandidatesPage() {
  const router = useRouter();
  const [candidates, setCandidates] = useState<CandidateRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const limit = 20;

  const fetchCandidates = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (keyword) params.set('keyword', keyword);
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });

    try {
      const res = await fetch(`/api/candidates?${params}`);
      const data = await res.json();
      if (data.success) {
        setCandidates(data.data);
        setTotal(data.total);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  }, [page, keyword, filters]);

  useEffect(() => {
    const timer = setTimeout(fetchCandidates, 300);
    return () => clearTimeout(timer);
  }, [fetchCandidates]);

  const totalPages = Math.ceil(total / limit);

  const handleExport = () => {
    const params = new URLSearchParams();
    if (keyword) params.set('keyword', keyword);
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    if (selected.size > 0) {
      params.set('ids', Array.from(selected).join(','));
    }
    window.open(`/api/candidates/export?${params}`, '_blank');
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === candidates.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(candidates.map((c) => c._id)));
    }
  };

  return (
    <AppShell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Candidate Search</h1>
          <p className="page-subtitle">{total} candidates in vault</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleExport} className="btn-secondary text-sm">
            <Download className="w-4 h-4" />
            Export{selected.size > 0 ? ` (${selected.size})` : ''}
          </button>
          <Link href="/candidates/add" className="btn-primary text-sm">
            <UserPlus className="w-4 h-4" />
            Add Candidate
          </Link>
        </div>
      </div>

      {/* Search bar */}
      <div className="flex gap-3 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => { setKeyword(e.target.value); setPage(1); }}
            placeholder="Search by name, email, mobile, skill, employer, location..."
            className="input-field pl-11"
          />
          {keyword && (
            <button
              onClick={() => { setKeyword(''); setPage(1); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={clsx('btn-secondary text-sm', showFilters && 'bg-brand-50 border-brand-200 text-brand-600')}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
        </button>
      </div>

      {/* Advanced filters */}
      {showFilters && (
        <div className="card p-5 mb-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 animate-slide-up">
          {[
            { key: 'currentLocation', label: 'Location' },
            { key: 'currentEmployer', label: 'Employer' },
            { key: 'currentDesignation', label: 'Designation' },
            { key: 'noticePeriod', label: 'Notice Period' },
            { key: 'skills', label: 'Skills (comma-separated)' },
            { key: 'source', label: 'Source' },
            { key: 'industryArea', label: 'Industry' },
            { key: 'status', label: 'Status' },
          ].map((f) => (
            <div key={f.key}>
              <label className="text-xs font-medium text-ink-500 mb-1 block">{f.label}</label>
              {f.key === 'status' ? (
                <select
                  value={filters[f.key] || ''}
                  onChange={(e) => {
                    setFilters({ ...filters, [f.key]: e.target.value });
                    setPage(1);
                  }}
                  className="input-field text-sm py-2"
                >
                  <option value="">All</option>
                  {['new', 'contacted', 'screening', 'shortlisted', 'rejected', 'hired', 'on_hold'].map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={filters[f.key] || ''}
                  onChange={(e) => {
                    setFilters({ ...filters, [f.key]: e.target.value });
                    setPage(1);
                  }}
                  className="input-field text-sm py-2"
                  placeholder={f.label}
                />
              )}
            </div>
          ))}
          <div className="col-span-full flex justify-end">
            <button
              onClick={() => { setFilters({}); setPage(1); }}
              className="btn-ghost text-sm text-ink-400"
            >
              Clear all filters
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th className="w-10">
                <input
                  type="checkbox"
                  checked={selected.size === candidates.length && candidates.length > 0}
                  onChange={toggleAll}
                  className="rounded"
                />
              </th>
              <th>Name</th>
              <th>Contact</th>
              <th>Location</th>
              <th>Designation</th>
              <th>Employer</th>
              <th>Exp</th>
              <th>Notice</th>
              <th>Source</th>
              <th>Status</th>
              <th>Added</th>
              <th className="w-10"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i}>
                  {[...Array(12)].map((_, j) => (
                    <td key={j}><div className="skeleton h-4 w-full" /></td>
                  ))}
                </tr>
              ))
            ) : candidates.length === 0 ? (
              <tr>
                <td colSpan={12} className="text-center py-12 text-ink-400">
                  No candidates found. Try adjusting your search.
                </td>
              </tr>
            ) : (
              candidates.map((c) => (
                <tr
                  key={c._id}
                  onClick={() => router.push(`/candidates/${c._id}`)}
                  className="group"
                >
                  <td onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selected.has(c._id)}
                      onChange={() => toggleSelect(c._id)}
                      className="rounded"
                    />
                  </td>
                  <td>
                    <div className="font-medium text-ink-800">{c.name}</div>
                    {c.skills?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {c.skills.slice(0, 3).map((s, i) => (
                          <span key={i} className="badge badge-gray text-[10px]">{s}</span>
                        ))}
                        {c.skills.length > 3 && (
                          <span className="text-[10px] text-ink-400">+{c.skills.length - 3}</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="text-xs">{c.email || '—'}</div>
                    <div className="text-xs text-ink-400">{c.mobile || ''}</div>
                  </td>
                  <td className="text-sm">{c.currentLocation || '—'}</td>
                  <td className="text-sm">{c.currentDesignation || '—'}</td>
                  <td className="text-sm">{c.currentEmployer || '—'}</td>
                  <td className="text-sm font-mono">{c.totalExperience || '—'}</td>
                  <td className="text-sm">{c.noticePeriod || '—'}</td>
                  <td>
                    <span className="badge badge-blue text-[10px]">{c.sourcePlatform || c.source || '—'}</span>
                  </td>
                  <td>
                    <span className={`badge text-[10px] ${statusColors[c.status] || 'badge-gray'}`}>
                      {c.status?.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="text-xs text-ink-400">
                    {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : ''}
                  </td>
                  <td>
                    <Eye className="w-4 h-4 text-ink-300 group-hover:text-brand-500 transition-colors" />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-ink-400">
            Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="btn-ghost text-sm"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {[...Array(Math.min(totalPages, 5))].map((_, i) => {
              const p = i + Math.max(1, Math.min(page - 2, totalPages - 4));
              return (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={clsx(
                    'w-8 h-8 rounded-lg text-sm font-medium transition-colors',
                    p === page ? 'bg-brand-600 text-white' : 'text-ink-500 hover:bg-surface-100'
                  )}
                >
                  {p}
                </button>
              );
            })}
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="btn-ghost text-sm"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
