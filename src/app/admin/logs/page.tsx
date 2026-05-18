'use client';

import { useEffect, useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import { Activity, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import clsx from 'clsx';

const actionLabels: Record<string, { label: string; color: string }> = {
  candidate_created: { label: 'Created Candidate', color: 'badge-green' },
  candidate_updated: { label: 'Updated Candidate', color: 'badge-blue' },
  candidate_deleted: { label: 'Deleted Candidate', color: 'badge-red' },
  candidate_captured: { label: 'Captured via Extension', color: 'badge-purple' },
  resume_uploaded: { label: 'Uploaded Resume', color: 'badge-blue' },
  resume_deleted: { label: 'Deleted Resume', color: 'badge-red' },
  duplicate_merged: { label: 'Merged Duplicate', color: 'badge-amber' },
  duplicate_ignored: { label: 'Ignored Duplicate', color: 'badge-gray' },
  user_login: { label: 'Logged In', color: 'badge-gray' },
  user_created: { label: 'Created User', color: 'badge-green' },
  user_updated: { label: 'Updated User', color: 'badge-blue' },
  export_performed: { label: 'Exported Data', color: 'badge-amber' },
  search_performed: { label: 'Searched', color: 'badge-gray' },
};

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [filterAction, setFilterAction] = useState('');
  const limit = 50;

  useEffect(() => {
    fetchLogs();
  }, [page, filterAction]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (filterAction) params.set('action', filterAction);

      const res = await fetch(`/api/admin/activity-logs?${params}`);
      const data = await res.json();
      if (data.success) {
        setLogs(data.data);
        setTotal(data.total);
      }
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <AppShell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Activity Logs</h1>
          <p className="page-subtitle">{total} logged events</p>
        </div>
      </div>

      {/* Filter */}
      <div className="flex gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-ink-400" />
          <select
            value={filterAction}
            onChange={(e) => { setFilterAction(e.target.value); setPage(1); }}
            className="input-field text-sm py-2 w-auto"
          >
            <option value="">All actions</option>
            {Object.entries(actionLabels).map(([key, val]) => (
              <option key={key} value={key}>{val.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Logs table */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>User</th>
              <th>Action</th>
              <th>Entity</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(10)].map((_, i) => (
                <tr key={i}>
                  {[...Array(5)].map((_, j) => <td key={j}><div className="skeleton h-4 w-full" /></td>)}
                </tr>
              ))
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-ink-400">
                  No activity logs found
                </td>
              </tr>
            ) : logs.map((log, i) => {
              const actionInfo = actionLabels[log.action] || { label: log.action, color: 'badge-gray' };
              return (
                <tr key={log._id || i} className="!cursor-default">
                  <td className="text-xs text-ink-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td>
                    <span className="text-sm font-medium text-ink-700">
                      {log.userName || (log.userId as any)?.name || 'System'}
                    </span>
                  </td>
                  <td>
                    <span className={`badge text-[10px] ${actionInfo.color}`}>
                      {actionInfo.label}
                    </span>
                  </td>
                  <td className="text-sm text-ink-600 capitalize">{log.entityType}</td>
                  <td className="text-xs text-ink-400 max-w-xs truncate">
                    {log.metadata ? JSON.stringify(log.metadata).slice(0, 80) : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-ink-400">
            Page {page} of {totalPages} ({total} events)
          </p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} className="btn-ghost text-sm">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} className="btn-ghost text-sm">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
