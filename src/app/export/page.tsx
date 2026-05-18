'use client';

import { useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import { Download, FileSpreadsheet, Calendar, Filter } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ExportPage() {
  const [filters, setFilters] = useState({
    keyword: '',
    status: '',
    source: '',
    location: '',
    createdFrom: '',
    createdTo: '',
  });
  const [exporting, setExporting] = useState(false);

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFilters({ ...filters, [field]: e.target.value });
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params.set(k, v);
      });

      const res = await fetch(`/api/candidates/export?${params}`);
      if (!res.ok) throw new Error('Export failed');

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `upsource-export-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Export downloaded!');
    } catch {
      toast.error('Export failed. Please try again.');
    }
    setExporting(false);
  };

  return (
    <AppShell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Export Candidates</h1>
          <p className="page-subtitle">Download candidate data as CSV</p>
        </div>
      </div>

      <div className="max-w-2xl">
        <div className="card p-6 mb-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
              <Filter className="w-5 h-5 text-brand-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink-800">Filter before exporting</h3>
              <p className="text-xs text-ink-400">Leave blank to export all candidates</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-ink-600 mb-1.5 block">Search keyword</label>
              <input value={filters.keyword} onChange={set('keyword')} className="input-field text-sm" placeholder="Name, skill, employer..." />
            </div>
            <div>
              <label className="text-xs font-medium text-ink-600 mb-1.5 block">Status</label>
              <select value={filters.status} onChange={set('status')} className="input-field text-sm">
                <option value="">All statuses</option>
                {['new', 'contacted', 'screening', 'shortlisted', 'rejected', 'hired', 'on_hold'].map((s) => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-ink-600 mb-1.5 block">Source platform</label>
              <input value={filters.source} onChange={set('source')} className="input-field text-sm" placeholder="naukri, linkedin..." />
            </div>
            <div>
              <label className="text-xs font-medium text-ink-600 mb-1.5 block">Location</label>
              <input value={filters.location} onChange={set('location')} className="input-field text-sm" placeholder="City name" />
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="w-4 h-4 text-ink-400" />
              <span className="text-xs font-medium text-ink-600">Date range</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-ink-400 mb-1 block">From</label>
                <input type="date" value={filters.createdFrom} onChange={set('createdFrom')} className="input-field text-sm" />
              </div>
              <div>
                <label className="text-xs text-ink-400 mb-1 block">To</label>
                <input type="date" value={filters.createdTo} onChange={set('createdTo')} className="input-field text-sm" />
              </div>
            </div>
          </div>
        </div>

        <div className="card p-6 bg-surface-50 border-dashed flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="w-8 h-8 text-accent-green" />
            <div>
              <p className="text-sm font-medium text-ink-800">CSV Export</p>
              <p className="text-xs text-ink-400">Includes all candidate fields, comma-separated</p>
            </div>
          </div>
          <button onClick={handleExport} disabled={exporting} className="btn-primary">
            <Download className="w-4 h-4" />
            {exporting ? 'Exporting...' : 'Download CSV'}
          </button>
        </div>
      </div>
    </AppShell>
  );
}
