'use client';
import { useEffect, useState, useRef } from 'react';
import AppShell from '@/components/layout/AppShell';
import { User, Camera, Save, Mail, Phone, Building2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', department: '', avatar: '' });
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch('/api/profile').then(r=>r.json()).then(res=>{
      if(res.success){setProfile(res.data);setForm({name:res.data.name||'',phone:res.data.phone||'',department:res.data.department||'',avatar:res.data.avatar||''});}
    }).finally(()=>setLoading(false));
  }, []);

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('Photo must be under 2MB'); return; }
    const reader = new FileReader();
    reader.onload = () => setForm({...form, avatar: reader.result as string});
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/profile', { method: 'PUT', headers: {'Content-Type':'application/json'}, body: JSON.stringify(form) });
      const data = await res.json();
      if (data.success) { setProfile(data.data); toast.success('Profile updated!'); }
      else toast.error('Update failed');
    } catch { toast.error('Network error'); }
    setSaving(false);
  };

  if (loading) return <AppShell><div className="skeleton h-64 max-w-lg mx-auto" /></AppShell>;

  return (
    <AppShell>
      <div className="max-w-lg mx-auto">
        <h1 className="page-title mb-6">Your Profile</h1>

        <div className="card p-8 text-center mb-6">
          <div className="relative inline-block mb-4">
            {form.avatar ? (
              <img src={form.avatar} className="w-24 h-24 rounded-full object-cover ring-4 ring-surface-100" />
            ) : (
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-brand-100 to-brand-200 flex items-center justify-center ring-4 ring-surface-100">
                <span className="text-3xl font-bold text-brand-700">{form.name?.charAt(0)?.toUpperCase() || 'U'}</span>
              </div>
            )}
            <button onClick={() => fileRef.current?.click()}
              className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-md hover:bg-brand-700 transition-colors">
              <Camera className="w-4 h-4" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} className="hidden" />
          </div>
          <p className="font-display font-bold text-lg text-ink-900">{profile?.name}</p>
          <p className="text-sm text-ink-400">{profile?.email}</p>
          <span className="badge badge-blue mt-2 capitalize">{profile?.role}</span>
        </div>

        <div className="card p-6 space-y-4">
          <div>
            <label className="text-xs font-semibold text-ink-600 mb-1.5 flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> Display Name</label>
            <input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="input-field" />
          </div>
          <div>
            <label className="text-xs font-semibold text-ink-600 mb-1.5 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> Phone Number</label>
            <input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} className="input-field" placeholder="+91 98765 43210" />
          </div>
          <div>
            <label className="text-xs font-semibold text-ink-600 mb-1.5 flex items-center gap-1.5"><Building2 className="w-3.5 h-3.5" /> Department</label>
            <input value={form.department} onChange={e=>setForm({...form,department:e.target.value})} className="input-field" placeholder="e.g. IT Recruitment" />
          </div>
          <div>
            <label className="text-xs font-semibold text-ink-600 mb-1.5 flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" /> Email</label>
            <input value={profile?.email || ''} disabled className="input-field opacity-50 cursor-not-allowed" />
          </div>

          <button onClick={handleSave} disabled={saving} className="btn-primary w-full mt-2">
            {saving ? 'Saving...' : <><Save className="w-4 h-4" /> Save Profile</>}
          </button>
        </div>
      </div>
    </AppShell>
  );
}
