'use client';

import { useEffect, useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import { Users, UserPlus, Shield, UserCheck, UserX, Key, X } from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'recruiter' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (data.success) setUsers(data.data);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.name || !newUser.email || !newUser.password) {
      toast.error('All fields are required');
      return;
    }
    if (!newUser.email.endsWith('@posterity.in')) {
      toast.error('Only @posterity.in emails are allowed');
      return;
    }

    setCreating(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('User created');
        setShowAdd(false);
        setNewUser({ name: '', email: '', password: '', role: 'recruiter' });
        fetchUsers();
      } else {
        toast.error(data.error || 'Failed to create user');
      }
    } catch {
      toast.error('Network error');
    }
    setCreating(false);
  };

  const toggleActive = async (user: any) => {
    try {
      const res = await fetch(`/api/admin/users/${user._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(user.isActive ? 'User deactivated' : 'User activated');
        fetchUsers();
      }
    } catch {
      toast.error('Update failed');
    }
  };

  const changeRole = async (userId: string, role: string) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Role updated');
        fetchUsers();
      }
    } catch {
      toast.error('Update failed');
    }
  };

  return (
    <AppShell>
      <div className="page-header">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-subtitle">{users.length} team members</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)} className="btn-primary text-sm">
          <UserPlus className="w-4 h-4" />
          Add User
        </button>
      </div>

      {/* Add user form */}
      {showAdd && (
        <div className="card p-5 mb-6 animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-ink-700">Create New User</h3>
            <button onClick={() => setShowAdd(false)} className="btn-ghost p-1"><X className="w-4 h-4" /></button>
          </div>
          <form onSubmit={createUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-xs font-medium text-ink-600 mb-1 block">Full Name</label>
              <input
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                className="input-field text-sm"
                placeholder="Full name"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-ink-600 mb-1 block">Email</label>
              <input
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="input-field text-sm"
                placeholder="user@posterity.in"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-ink-600 mb-1 block">Password</label>
              <input
                type="password"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="input-field text-sm"
                placeholder="Minimum 8 characters"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-ink-600 mb-1 block">Role</label>
              <div className="flex gap-2">
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                  className="input-field text-sm flex-1"
                >
                  <option value="recruiter">Recruiter</option>
                  <option value="admin">Admin</option>
                </select>
                <button type="submit" disabled={creating} className="btn-primary text-sm whitespace-nowrap">
                  {creating ? '...' : 'Create'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Users table */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Last Login</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(3)].map((_, i) => (
                <tr key={i}>
                  {[...Array(7)].map((_, j) => <td key={j}><div className="skeleton h-4 w-full" /></td>)}
                </tr>
              ))
            ) : users.map((user) => (
              <tr key={user._id} className="!cursor-default">
                <td>
                  <div className="flex items-center gap-3">
                    <div className={clsx(
                      'w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold',
                      user.role === 'admin' ? 'bg-purple-50 text-accent-purple' : 'bg-brand-50 text-brand-600'
                    )}>
                      {user.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <span className="font-medium text-ink-800">{user.name}</span>
                  </div>
                </td>
                <td className="text-sm text-ink-600">{user.email}</td>
                <td>
                  <select
                    value={user.role}
                    onChange={(e) => changeRole(user._id, e.target.value)}
                    className="text-xs bg-transparent border border-surface-200 rounded-lg px-2 py-1 text-ink-600"
                  >
                    <option value="recruiter">Recruiter</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td>
                  <span className={`badge ${user.isActive ? 'badge-green' : 'badge-red'}`}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="text-sm text-ink-400">
                  {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}
                </td>
                <td className="text-sm text-ink-400">
                  {new Date(user.createdAt).toLocaleDateString()}
                </td>
                <td>
                  <button
                    onClick={() => toggleActive(user)}
                    className={clsx(
                      'btn-ghost text-xs',
                      user.isActive ? 'text-accent-red hover:bg-red-50' : 'text-accent-green hover:bg-green-50'
                    )}
                  >
                    {user.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                    {user.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
