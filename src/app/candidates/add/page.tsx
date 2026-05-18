'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell';
import { UserPlus, ArrowLeft, Save, AlertCircle, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';

const INITIAL = {
  name: '', email: '', mobile: '', currentLocation: '', preferredLocations: '',
  currentEmployer: '', currentDesignation: '', currentCtc: '', expectedCtc: '',
  totalExperience: '', totalRelevantExperience: '', highestDegree: '',
  gender: 'not_specified', noticePeriod: '', skills: '',
  industryArea: '', functionalArea: '', source: '', sourcePlatform: '',
  sourceUrl: '', comments: '',
};

function FieldGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card p-5 mb-4">
      <h3 className="text-sm font-semibold text-ink-700 mb-4 pb-2 border-b border-surface-100">{title}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {children}
      </div>
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-ink-600 mb-1.5">
        {label} {required && <span className="text-accent-red">*</span>}
      </label>
      {children}
    </div>
  );
}

export default function AddCandidatePage() {
  const router = useRouter();
  const [form, setForm] = useState(INITIAL);
  const [loading, setLoading] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<any>(null);

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm({ ...form, [field]: e.target.value });
    setDuplicateWarning(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Candidate name is required');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (data.success) {
        toast.success('Candidate saved successfully!');
        router.push(`/candidates/${data.data._id}`);
      } else if (res.status === 409 && data.data?.duplicate) {
        setDuplicateWarning(data.data);
        toast.error(data.error);
      } else {
        toast.error(data.error || 'Failed to save candidate');
      }
    } catch {
      toast.error('Network error. Please try again.');
    }
    setLoading(false);
  };

  return (
    <AppShell>
      <div className="page-header">
        <div className="flex items-center gap-3">
          <Link href="/candidates" className="btn-ghost p-2">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="page-title">Add Candidate</h1>
            <p className="page-subtitle">Manually add a candidate to the vault</p>
          </div>
        </div>
      </div>

      {duplicateWarning && (
        <div className="card p-4 mb-4 border-amber-200 bg-amber-50 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-accent-amber flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-amber-800">Duplicate candidate detected</p>
            <p className="text-sm text-amber-700 mt-1">
              Matched by: {duplicateWarning.existingCandidate?.name} ({duplicateWarning.matchType})
            </p>
            <Link
              href={`/candidates/${duplicateWarning.existingCandidate?._id}`}
              className="text-sm text-brand-600 hover:underline mt-1 inline-block"
            >
              View existing candidate →
            </Link>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <FieldGroup title="Basic Information">
          <Field label="Full Name" required>
            <input value={form.name} onChange={set('name')} className="input-field text-sm" placeholder="Candidate name" required />
          </Field>
          <Field label="Email">
            <input type="email" value={form.email} onChange={set('email')} className="input-field text-sm" placeholder="email@example.com" />
          </Field>
          <Field label="Mobile Number">
            <input value={form.mobile} onChange={set('mobile')} className="input-field text-sm" placeholder="+91 98765 43210" />
          </Field>
          <Field label="Gender">
            <select value={form.gender} onChange={set('gender')} className="input-field text-sm">
              <option value="not_specified">Not Specified</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </Field>
          <Field label="Highest Degree">
            <input value={form.highestDegree} onChange={set('highestDegree')} className="input-field text-sm" placeholder="B.Tech, MBA, etc." />
          </Field>
        </FieldGroup>

        <FieldGroup title="Current Employment">
          <Field label="Current Employer">
            <input value={form.currentEmployer} onChange={set('currentEmployer')} className="input-field text-sm" placeholder="Company name" />
          </Field>
          <Field label="Current Designation">
            <input value={form.currentDesignation} onChange={set('currentDesignation')} className="input-field text-sm" placeholder="Job title" />
          </Field>
          <Field label="Notice Period">
            <input value={form.noticePeriod} onChange={set('noticePeriod')} className="input-field text-sm" placeholder="e.g. 30 days, Immediate" />
          </Field>
        </FieldGroup>

        <FieldGroup title="Experience & CTC">
          <Field label="Total Experience">
            <input value={form.totalExperience} onChange={set('totalExperience')} className="input-field text-sm" placeholder="e.g. 5 years" />
          </Field>
          <Field label="Relevant Experience">
            <input value={form.totalRelevantExperience} onChange={set('totalRelevantExperience')} className="input-field text-sm" placeholder="e.g. 3 years" />
          </Field>
          <Field label="Current CTC">
            <input value={form.currentCtc} onChange={set('currentCtc')} className="input-field text-sm" placeholder="e.g. 8 LPA" />
          </Field>
          <Field label="Expected CTC">
            <input value={form.expectedCtc} onChange={set('expectedCtc')} className="input-field text-sm" placeholder="e.g. 12 LPA" />
          </Field>
        </FieldGroup>

        <FieldGroup title="Skills & Classification">
          <Field label="Skills / Tags">
            <input value={form.skills} onChange={set('skills')} className="input-field text-sm" placeholder="Java, Python, React (comma-separated)" />
          </Field>
          <Field label="Industry Area">
            <input value={form.industryArea} onChange={set('industryArea')} className="input-field text-sm" placeholder="IT, BFSI, Healthcare, etc." />
          </Field>
          <Field label="Functional Area">
            <input value={form.functionalArea} onChange={set('functionalArea')} className="input-field text-sm" placeholder="Engineering, HR, Sales, etc." />
          </Field>
        </FieldGroup>

        <FieldGroup title="Location Preferences">
          <Field label="Current Location">
            <input value={form.currentLocation} onChange={set('currentLocation')} className="input-field text-sm" placeholder="City name" />
          </Field>
          <Field label="Preferred Locations">
            <input value={form.preferredLocations} onChange={set('preferredLocations')} className="input-field text-sm" placeholder="Delhi, Mumbai, Pune (comma-separated)" />
          </Field>
        </FieldGroup>

        <FieldGroup title="Source & Notes">
          <Field label="Source">
            <input value={form.source} onChange={set('source')} className="input-field text-sm" placeholder="Naukri, LinkedIn, Referral, etc." />
          </Field>
          <Field label="Source Platform">
            <input value={form.sourcePlatform} onChange={set('sourcePlatform')} className="input-field text-sm" placeholder="naukri" />
          </Field>
          <Field label="Source URL">
            <input value={form.sourceUrl} onChange={set('sourceUrl')} className="input-field text-sm" placeholder="https://..." />
          </Field>
          <div className="sm:col-span-2 lg:col-span-3">
            <Field label="Comments / Notes">
              <textarea
                value={form.comments}
                onChange={set('comments')}
                rows={3}
                className="input-field text-sm resize-none"
                placeholder="Any additional notes about this candidate..."
              />
            </Field>
          </div>
        </FieldGroup>

        <div className="flex justify-end gap-3 mt-2">
          <Link href="/candidates" className="btn-secondary">Cancel</Link>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Saving...' : (
              <><Save className="w-4 h-4" /> Save Candidate</>
            )}
          </button>
        </div>
      </form>
    </AppShell>
  );
}
