import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersAPI, authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

function EditUserModal({ user, onClose, onSave }) {
  const [form, setForm] = useState({ name: user.name, role: user.role, status: user.status });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try { await onSave(form); onClose(); }
    catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center px-4">
      <div className="card w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-slate-100">Edit User</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 text-xl">×</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Name</label>
            <input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Role</label>
              <select className="select" value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
                <option value="viewer">Viewer</option>
                <option value="analyst">Analyst</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select className="select" value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? 'Saving…' : 'Save Changes'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function InviteModal({ onClose }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'viewer' });
  const [loading, setLoading] = useState(false);
  const qc = useQueryClient();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authAPI.register(form);
      toast.success('User created successfully!');
      qc.invalidateQueries({ queryKey: ['users'] });
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create user');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center px-4">
      <div className="card w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-slate-100">Invite User</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 text-xl">×</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Full Name</label>
            <input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input" type="password" minLength={6} value={form.password} onChange={e => setForm({...form, password: e.target.value})} required />
          </div>
          <div>
            <label className="label">Role</label>
            <select className="select" value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
              <option value="viewer">Viewer</option>
              <option value="analyst">Analyst</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? 'Creating…' : 'Create User'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const qc = useQueryClient();
  const [editUser, setEditUser] = useState(null);
  const [showInvite, setShowInvite] = useState(false);
  const [filters, setFilters] = useState({ role: '', status: '', page: 1, limit: 10 });

  const { data, isLoading } = useQuery({
    queryKey: ['users', filters],
    queryFn: () => usersAPI.getAll(filters).then(r => r.data),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, form }) => usersAPI.update(id, form),
    onSuccess: () => { toast.success('User updated!'); qc.invalidateQueries({ queryKey: ['users'] }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => usersAPI.delete(id),
    onSuccess: () => { toast.success('User deleted.'); qc.invalidateQueries({ queryKey: ['users'] }); },
  });

  const confirmDelete = (u) => {
    if (confirm(`Delete user "${u.name}"? This cannot be undone.`)) deleteMutation.mutate(u._id);
  };

  const badgeClass = { admin: 'badge-admin', analyst: 'badge-analyst', viewer: 'badge-viewer' };
  const { data: users = [], pagination } = data || {};

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {editUser && (
        <EditUserModal user={editUser} onClose={() => setEditUser(null)}
          onSave={(form) => updateMutation.mutateAsync({ id: editUser._id, form })} />
      )}
      {showInvite && <InviteModal onClose={() => setShowInvite(false)} />}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">User Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">{pagination?.total || 0} users</p>
        </div>
        <button onClick={() => setShowInvite(true)} className="btn-primary text-sm flex items-center gap-2">
          <span>+</span> Invite User
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 flex gap-3 flex-wrap">
        <select className="select w-32 text-sm" value={filters.role} onChange={e => setFilters({...filters, role: e.target.value, page: 1})}>
          <option value="">All roles</option>
          <option value="admin">Admin</option>
          <option value="analyst">Analyst</option>
          <option value="viewer">Viewer</option>
        </select>
        <select className="select w-32 text-sm" value={filters.status} onChange={e => setFilters({...filters, status: e.target.value, page: 1})}>
          <option value="">All status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-slate-500 text-sm">Loading users…</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-800">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">User</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Role</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Joined</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} className="border-b border-surface-800 hover:bg-surface-800/50 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-800 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                          {u.name?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-slate-200">{u.name} {u._id === currentUser?.id && <span className="text-xs text-slate-500">(you)</span>}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3"><span className={badgeClass[u.role]}>{u.role}</span></td>
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center gap-1 text-xs font-medium ${u.status === 'active' ? 'text-primary-400' : 'text-slate-500'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${u.status === 'active' ? 'bg-primary-400' : 'bg-slate-600'}`} />
                        {u.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500">{format(new Date(u.createdAt), 'dd MMM yyyy')}</td>
                    <td className="px-5 py-3">
                      {u._id !== currentUser?.id && (
                        <div className="flex gap-2 justify-end">
                          <button onClick={() => setEditUser(u)} className="text-xs text-slate-400 hover:text-primary-400 px-2 py-1 rounded hover:bg-primary-600/10 transition-colors">Edit</button>
                          <button onClick={() => confirmDelete(u)} className="text-xs text-slate-400 hover:text-red-400 px-2 py-1 rounded hover:bg-red-600/10 transition-colors">Delete</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-surface-800">
            <p className="text-xs text-slate-500">Page {pagination.page} of {pagination.pages}</p>
            <div className="flex gap-2">
              <button disabled={pagination.page <= 1} onClick={() => setFilters({...filters, page: filters.page - 1})} className="btn-secondary text-xs py-1 px-3 disabled:opacity-40">← Prev</button>
              <button disabled={pagination.page >= pagination.pages} onClick={() => setFilters({...filters, page: filters.page + 1})} className="btn-secondary text-xs py-1 px-3 disabled:opacity-40">Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
