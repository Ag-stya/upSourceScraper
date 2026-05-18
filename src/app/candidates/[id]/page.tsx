'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import AppShell from '@/components/layout/AppShell';
import {
  ArrowLeft, Edit3, Trash2, Upload, Download, ExternalLink,
  Mail, Phone, MapPin, Briefcase, GraduationCap, Clock, Tag,
  FileText, History, User, AlertCircle, Save, X,
} from 'lucide-react';
import Link from 'next/link';
import WorkExperienceSection from '@/components/candidates/WorkExperience';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const statusColors: Record<string, string> = {
  new: 'badge-blue', contacted: 'badge-purple', screening: 'badge-amber',
  shortlisted: 'badge-green', rejected: 'badge-red', hired: 'badge-green', on_hold: 'badge-gray',
};

function InfoRow({ icon: Icon, label, value }: { icon: any; label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-2">
      <Icon className="w-4 h-4 text-ink-400 mt-0.5 flex-shrink-0" />
      <div>
        <p className="text-xs text-ink-400">{label}</p>
        <p className="text-sm text-ink-800">{value}</p>
      </div>
    </div>
  );
}

export default function CandidateDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const [candidate, setCandidate] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [uploading, setUploading] = useState(false);
  const [tab, setTab] = useState<'profile' | 'resumes' | 'activity'>('profile');

  useEffect(() => {
    fetch(`/api/candidates/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setCandidate(data.data);
          setEditForm(data.data);
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleUpdate = async () => {
    try {
      const res = await fetch(`/api/candidates/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      const data = await res.json();
      if (data.success) {
        setCandidate({ ...candidate, ...data.data });
        setEditing(false);
        toast.success('Candidate updated');
      } else {
        toast.error(data.error || 'Update failed');
      }
    } catch {
      toast.error('Network error');
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this candidate? This cannot be undone.')) return;
    try {
      const res = await fetch(`/api/candidates/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        toast.success('Candidate deleted');
        router.push('/candidates');
      } else {
        toast.error(data.error || 'Delete failed');
      }
    } catch {
      toast.error('Network error');
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('candidateId', id as string);

    try {
      const res = await fetch('/api/resumes/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success) {
        toast.success('Resume uploaded!');
        // Refresh
        const refresh = await fetch(`/api/candidates/${id}`);
        const refreshData = await refresh.json();
        if (refreshData.success) setCandidate(refreshData.data);
      } else {
        toast.error(data.error || 'Upload failed');
      }
    } catch {
      toast.error('Upload failed');
    }
    setUploading(false);
    e.target.value = '';
  };

  if (loading) {
    return (
      <AppShell>
        <div className="space-y-4">
          <div className="skeleton h-10 w-48" />
          <div className="skeleton h-64" />
        </div>
      </AppShell>
    );
  }

  if (!candidate) {
    return (
      <AppShell>
        <div className="text-center py-20">
          <AlertCircle className="w-12 h-12 text-ink-300 mx-auto mb-4" />
          <p className="text-ink-500">Candidate not found</p>
          <Link href="/candidates" className="btn-primary mt-4 inline-flex">Back to Search</Link>
        </div>
      </AppShell>
    );
  }

  const isAdmin = session?.user?.role === 'admin';

  return (
    <AppShell>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/candidates" className="btn-ghost p-2">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="page-title">{candidate.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className={`badge ${statusColors[candidate.status] || 'badge-gray'}`}>
                {candidate.status?.replace('_', ' ')}
              </span>
              {candidate.sourcePlatform && (
                <span className="badge badge-blue">{candidate.sourcePlatform}</span>
              )}
              {candidate.duplicateStatus === 'possible_duplicate' && (
                <span className="badge badge-amber">Possible Duplicate</span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {editing ? (
            <>
              <button onClick={() => setEditing(false)} className="btn-secondary text-sm"><X className="w-4 h-4" /> Cancel</button>
              <button onClick={handleUpdate} className="btn-primary text-sm"><Save className="w-4 h-4" /> Save</button>
            </>
          ) : (
            <>
              <button onClick={() => setEditing(true)} className="btn-secondary text-sm"><Edit3 className="w-4 h-4" /> Edit</button>
              {isAdmin && (
                <button onClick={handleDelete} className="btn-danger text-sm"><Trash2 className="w-4 h-4" /> Delete</button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-surface-200">
        {(['profile', 'resumes', 'activity'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={clsx(
              'px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors capitalize',
              tab === t
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-ink-400 hover:text-ink-600'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left: main info */}
          <div className="lg:col-span-2 space-y-4">
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-ink-700 mb-3">Contact & Basic Info</h3>
              {editing ? (
                <div className="grid grid-cols-2 gap-3">
                  <input value={editForm.name || ''} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="input-field text-sm" placeholder="Name" />
                  <input value={editForm.email || ''} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="input-field text-sm" placeholder="Email" />
                  <input value={editForm.mobile || ''} onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })} className="input-field text-sm" placeholder="Mobile" />
                  <input value={editForm.currentLocation || ''} onChange={(e) => setEditForm({ ...editForm, currentLocation: e.target.value })} className="input-field text-sm" placeholder="Location" />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-8">
                  <InfoRow icon={User} label="Name" value={candidate.name} />
                  <InfoRow icon={Mail} label="Email" value={candidate.email} />
                  <InfoRow icon={Phone} label="Mobile" value={candidate.mobile} />
                  <InfoRow icon={MapPin} label="Location" value={candidate.currentLocation} />
                  <InfoRow icon={GraduationCap} label="Degree" value={candidate.highestDegree} />
                  <InfoRow icon={User} label="Gender" value={candidate.gender !== 'not_specified' ? candidate.gender : undefined} />
                </div>
              )}
            </div>

            <div className="card p-5">
              <h3 className="text-sm font-semibold text-ink-700 mb-3">Employment & Experience</h3>
              {editing ? (
                <div className="grid grid-cols-2 gap-3">
                  <input value={editForm.currentEmployer || ''} onChange={(e) => setEditForm({ ...editForm, currentEmployer: e.target.value })} className="input-field text-sm" placeholder="Employer" />
                  <input value={editForm.currentDesignation || ''} onChange={(e) => setEditForm({ ...editForm, currentDesignation: e.target.value })} className="input-field text-sm" placeholder="Designation" />
                  <input value={editForm.totalExperience || ''} onChange={(e) => setEditForm({ ...editForm, totalExperience: e.target.value })} className="input-field text-sm" placeholder="Experience" />
                  <input value={editForm.noticePeriod || ''} onChange={(e) => setEditForm({ ...editForm, noticePeriod: e.target.value })} className="input-field text-sm" placeholder="Notice Period" />
                  <input value={editForm.currentCtc || ''} onChange={(e) => setEditForm({ ...editForm, currentCtc: e.target.value })} className="input-field text-sm" placeholder="Current CTC" />
                  <input value={editForm.expectedCtc || ''} onChange={(e) => setEditForm({ ...editForm, expectedCtc: e.target.value })} className="input-field text-sm" placeholder="Expected CTC" />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-8">
                  <InfoRow icon={Briefcase} label="Employer" value={candidate.currentEmployer} />
                  <InfoRow icon={Briefcase} label="Designation" value={candidate.currentDesignation} />
                  <InfoRow icon={Clock} label="Experience" value={candidate.totalExperience} />
                  <InfoRow icon={Clock} label="Notice Period" value={candidate.noticePeriod} />
                  <InfoRow icon={Tag} label="Current CTC" value={candidate.currentCtc} />
                  <InfoRow icon={Tag} label="Expected CTC" value={candidate.expectedCtc} />
                </div>
              )}
            </div>

            <WorkExperienceSection candidate={candidate} editing={editing} editForm={editForm} setEditForm={setEditForm} />

            <div className="card p-5">
              <h3 className="text-sm font-semibold text-ink-700 mb-3">Skills & Tags</h3>
              {editing ? (
                <input
                  value={Array.isArray(editForm.skills) ? editForm.skills.join(', ') : editForm.skills || ''}
                  onChange={(e) => setEditForm({ ...editForm, skills: e.target.value })}
                  className="input-field text-sm"
                  placeholder="Comma-separated skills"
                />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {candidate.skills?.length > 0 ? (
                    candidate.skills.map((s: string, i: number) => (
                      <span key={i} className="badge badge-blue">{s}</span>
                    ))
                  ) : (
                    <p className="text-sm text-ink-400">No skills listed</p>
                  )}
                </div>
              )}
            </div>

            {(candidate.comments || editing) && (
              <div className="card p-5">
                <h3 className="text-sm font-semibold text-ink-700 mb-3">Notes</h3>
                {editing ? (
                  <textarea
                    value={editForm.comments || ''}
                    onChange={(e) => setEditForm({ ...editForm, comments: e.target.value })}
                    rows={4}
                    className="input-field text-sm resize-none"
                  />
                ) : (
                  <p className="text-sm text-ink-700 whitespace-pre-wrap">{candidate.comments}</p>
                )}
              </div>
            )}
          </div>

          {/* Right: sidebar info */}
          <div className="space-y-4">
            {editing && (
              <div className="card p-5">
                <h3 className="text-sm font-semibold text-ink-700 mb-3">Status</h3>
                <select
                  value={editForm.status || 'new'}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="input-field text-sm"
                >
                  {['new', 'contacted', 'screening', 'shortlisted', 'rejected', 'hired', 'on_hold'].map((s) => (
                    <option key={s} value={s}>{s.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="card p-5">
              <h3 className="text-sm font-semibold text-ink-700 mb-3">Source Info</h3>
              <InfoRow icon={ExternalLink} label="Platform" value={candidate.sourcePlatform || candidate.source} />
              {candidate.sourceUrl && (
                <a href={candidate.sourceUrl} target="_blank" rel="noopener" className="text-xs text-brand-600 hover:underline break-all">
                  View original profile →
                </a>
              )}
              <div className="mt-3 pt-3 border-t border-surface-100">
                <p className="text-xs text-ink-400">Created by {candidate.createdBy?.name || 'Unknown'}</p>
                <p className="text-xs text-ink-400">{candidate.createdAt ? new Date(candidate.createdAt).toLocaleString() : ''}</p>
              </div>
            </div>

            {candidate.preferredLocations?.length > 0 && (
              <div className="card p-5">
                <h3 className="text-sm font-semibold text-ink-700 mb-3">Preferred Locations</h3>
                <div className="flex flex-wrap gap-1">
                  {candidate.preferredLocations.map((loc: string, i: number) => (
                    <span key={i} className="badge badge-gray">{loc}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'resumes' && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-ink-700">Resumes</h3>
            <label className={clsx('btn-primary text-sm cursor-pointer', uploading && 'opacity-50')}>
              <Upload className="w-4 h-4" />
              {uploading ? 'Uploading...' : 'Upload Resume'}
              <input type="file" accept=".pdf,.doc,.docx" onChange={handleResumeUpload} className="hidden" disabled={uploading} />
            </label>
          </div>
          {candidate.resumes?.length > 0 ? (
            <div className="space-y-3">
              {candidate.resumes.map((r: any) => (
                <div key={r._id} className="flex items-center justify-between py-3 border-b border-surface-100 last:border-0">
                  <div className="flex items-center gap-3">
                    <FileText className="w-5 h-5 text-ink-400" />
                    <div>
                      <p className="text-sm font-medium text-ink-800">{r.fileName}</p>
                      <p className="text-xs text-ink-400">
                        {(r.fileSize / 1024).toFixed(1)} KB · Uploaded by {r.uploadedBy?.name || 'Unknown'} · {new Date(r.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <a href={`/api/resumes/${r._id}`} className="btn-ghost text-sm"><Download className="w-4 h-4" /></a>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-400 text-center py-8">No resumes uploaded yet</p>
          )}
        </div>
      )}

      {tab === 'activity' && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-ink-700 mb-4">Activity Timeline</h3>
          {candidate.activityLogs?.length > 0 ? (
            <div className="space-y-4">
              {candidate.activityLogs.map((log: any, i: number) => (
                <div key={i} className="flex gap-3">
                  <div className="w-2 h-2 rounded-full bg-brand-400 mt-2 flex-shrink-0" />
                  <div>
                    <p className="text-sm text-ink-700">
                      <span className="font-medium">{log.userName || 'System'}</span>
                      {' '}
                      {log.action?.replace(/_/g, ' ')}
                    </p>
                    <p className="text-xs text-ink-400">{new Date(log.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-400 text-center py-8">No activity yet</p>
          )}

          {/* Import events */}
          {candidate.importEvents?.length > 0 && (
            <>
              <h3 className="text-sm font-semibold text-ink-700 mt-6 mb-4">Capture History</h3>
              <div className="space-y-3">
                {candidate.importEvents.map((evt: any, i: number) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-surface-100 last:border-0">
                    <div>
                      <p className="text-sm text-ink-700">
                        Captured via <span className="font-medium">{evt.captureMethod}</span> from {evt.sourcePlatform}
                      </p>
                      <p className="text-xs text-ink-400">by {evt.capturedBy?.name || 'Unknown'}</p>
                    </div>
                    <div className="text-right">
                      <span className={`badge ${evt.dedupeResult === 'new' ? 'badge-green' : 'badge-amber'}`}>
                        {evt.dedupeResult}
                      </span>
                      <p className="text-xs text-ink-400 mt-1">{new Date(evt.capturedAt).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}

