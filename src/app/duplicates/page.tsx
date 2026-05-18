'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell';
import { Copy, Eye, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

export default function DuplicatesPage() {
  const router = useRouter();
  const [candidates, setCandidates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDuplicates();
  }, []);

  const fetchDuplicates = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: '50', sortBy: 'createdAt', sortOrder: 'desc' });
      // Fetch possible duplicates and exact duplicates
      const [possibleRes, exactRes] = await Promise.all([
        fetch(`/api/candidates?duplicateStatus=possible_duplicate&${params}`).then(r => r.json()),
        fetch(`/api/candidates?duplicateStatus=duplicate&${params}`).then(r => r.json()),
      ]);

      const all = [
        ...(possibleRes.success ? possibleRes.data.map((c: any) => ({ ...c, _dupeType: 'possible' })) : []),
        ...(exactRes.success ? exactRes.data.map((c: any) => ({ ...c, _dupeType: 'exact' })) : []),
      ];
      setCandidates(all);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const markAsUnique = async (id: string) => {
    try {
      const res = await fetch(`/api/candidates/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ duplicateStatus: 'unique' }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Marked as unique');
        setCandidates(prev => prev.filter(c => c._id !== id));
      }
    } catch {
      toast.error('Failed to update');
    }
  };

  return (
    <AppShell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Duplicate Review</h1>
          <p className="page-subtitle">
            {candidates.length} candidate{candidates.length !== 1 ? 's' : ''} flagged for review
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <div key={i} className="skeleton h-20" />)}
        </div>
      ) : candidates.length === 0 ? (
        <div className="card p-12 text-center">
          <CheckCircle2 className="w-12 h-12 text-accent-green mx-auto mb-4" />
          <h3 className="font-display text-lg font-bold text-ink-800 mb-1">All clear!</h3>
          <p className="text-sm text-ink-500">No duplicate candidates to review right now.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {candidates.map((c) => (
            <div key={c._id} className="card p-4 flex items-center justify-between hover:shadow-card-hover transition-shadow">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  c._dupeType === 'exact' ? 'bg-red-50 text-accent-red' : 'bg-amber-50 text-accent-amber'
                }`}>
                  {c._dupeType === 'exact' ? <Copy className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                </div>
                <div>
                  <p className="text-sm font-medium text-ink-800">{c.name}</p>
                  <p className="text-xs text-ink-400">
                    {[c.email, c.mobile, c.currentEmployer].filter(Boolean).join(' · ')}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`badge text-[10px] ${c._dupeType === 'exact' ? 'badge-red' : 'badge-amber'}`}>
                      {c._dupeType === 'exact' ? 'Exact duplicate' : 'Possible duplicate'}
                    </span>
                    <span className="badge badge-blue text-[10px]">{c.sourcePlatform || 'Unknown source'}</span>
                    <span className="text-[10px] text-ink-400">
                      Added {new Date(c.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => markAsUnique(c._id)}
                  className="btn-ghost text-sm text-accent-green hover:bg-green-50"
                  title="Mark as unique (not a duplicate)"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Not a dupe</span>
                </button>
                <Link
                  href={`/candidates/${c._id}`}
                  className="btn-ghost text-sm"
                >
                  <Eye className="w-4 h-4" />
                  <span className="hidden sm:inline">Review</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
