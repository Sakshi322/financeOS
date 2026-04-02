import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { recordsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const CATEGORIES = ['salary','freelance','investment','rental','food','transport','utilities','healthcare','entertainment','education','shopping','other'];

const initialForm = { title: '', amount: '', type: 'expense', category: 'other', date: '', notes: '' };

function RecordModal({ record, onClose, onSave }) {
  const [form, setForm] = useState(record ? {
    title: record.title, amount: record.amount, type: record.type,
    category: record.category, date: record.date?.split('T')[0] || '', notes: record.notes || '',
  } : initialForm);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setErrors([]);
    try {
      await onSave(form);
      onClose();
    } catch (err) {
      setErrors(err.response?.data?.errors || [{ message: err.response?.data?.message || 'Failed' }]);
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center px-4">
      <div className="card w-full max-w-lg p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-slate-100">{record ? 'Edit Record' : 'New Record'}</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 text-xl leading-none">×</button>
        </div>
        {errors.length > 0 && (
          <div className="bg-red-900/30 border border-red-800 rounded-lg p-3 mb-4">
            {errors.map((e, i) => <p key={i} className="text-red-400 text-xs">{e.field ? `${e.field}: ` : ''}{e.message}</p>)}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Title</label>
            <input className="input" value={form.title} onChange={e => setForm({...form, title: e.target.value})} required maxLength={100} placeholder="e.g. Monthly Salary" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Amount (₹)</label>
              <input className="input font-mono" type="number" step="0.01" min="0.01" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} required />
            </div>
            <div>
              <label className="label">Date</label>
              <input className="input" type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Type</label>
              <select className="select" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>
            <div>
              <label className="label">Category</label>
              <select className="select capitalize" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Notes (optional)</label>
            <textarea className="input resize-none" rows={2} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} maxLength={500} />
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? 'Saving…' : 'Save Record'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function RecordsPage() {
  const { isAdmin } = useAuth();
  const qc = useQueryClient();
  const [filters, setFilters] = useState({ type: '', category: '', search: '', page: 1, limit: 10 });
  const [modal, setModal] = useState(null); // null | 'create' | { record }

  const { data, isLoading } = useQuery({
    queryKey: ['records', filters],
    queryFn: () => recordsAPI.getAll({ ...filters, page: filters.page }).then(r => r.data),
    keepPreviousData: true,
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['records'] });

  const createMutation = useMutation({
    mutationFn: (form) => recordsAPI.create(form),
    onSuccess: () => { toast.success('Record created!'); invalidate(); qc.invalidateQueries({ queryKey: ['dashboard-summary'] }); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, form }) => recordsAPI.update(id, form),
    onSuccess: () => { toast.success('Record updated!'); invalidate(); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => recordsAPI.delete(id),
    onSuccess: () => { toast.success('Record deleted.'); invalidate(); qc.invalidateQueries({ queryKey: ['dashboard-summary'] }); },
  });

  const confirmDelete = (record) => {
    if (confirm(`Delete "${record.title}"? This action cannot be undone.`)) {
      deleteMutation.mutate(record._id);
    }
  };

  const { data: records = [], pagination } = data || {};

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {modal && (
        <RecordModal
          record={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSave={modal === 'create'
            ? (form) => createMutation.mutateAsync(form)
            : (form) => updateMutation.mutateAsync({ id: modal._id, form })}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Financial Records</h1>
          <p className="text-sm text-slate-500 mt-0.5">{pagination?.total || 0} total records</p>
        </div>
        {isAdmin && (
          <button onClick={() => setModal('create')} className="btn-primary flex items-center gap-2 text-sm">
            <span>+</span> Add Record
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3">
        <input className="input w-48 text-sm" placeholder="Search…" value={filters.search}
          onChange={e => setFilters({...filters, search: e.target.value, page: 1})} />
        <select className="select w-32 text-sm" value={filters.type} onChange={e => setFilters({...filters, type: e.target.value, page: 1})}>
          <option value="">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <select className="select w-36 text-sm capitalize" value={filters.category} onChange={e => setFilters({...filters, category: e.target.value, page: 1})}>
          <option value="">All categories</option>
          {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
        </select>
        {(filters.type || filters.category || filters.search) && (
          <button className="btn-secondary text-sm" onClick={() => setFilters({ type: '', category: '', search: '', page: 1, limit: 10 })}>
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-slate-500 text-sm">Loading records…</div>
        ) : records.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">No records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-800">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Title</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Type</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Amount</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date</th>
                  {isAdmin && <th className="px-5 py-3" />}
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r._id} className="border-b border-surface-800 hover:bg-surface-800/50 transition-colors">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-200">{r.title}</p>
                      {r.notes && <p className="text-xs text-slate-500 mt-0.5 truncate max-w-xs">{r.notes}</p>}
                    </td>
                    <td className="px-5 py-3">
                      <span className={r.type === 'income' ? 'badge-income' : 'badge-expense'}>{r.type}</span>
                    </td>
                    <td className="px-5 py-3 text-slate-400 capitalize">{r.category}</td>
                    <td className={`px-5 py-3 text-right font-mono font-semibold ${r.type === 'income' ? 'text-primary-400' : 'text-red-400'}`}>
                      {r.type === 'income' ? '+' : '-'}₹{Number(r.amount).toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3 text-slate-500 text-xs">{format(new Date(r.date), 'dd MMM yyyy')}</td>
                    {isAdmin && (
                      <td className="px-5 py-3">
                        <div className="flex gap-2 justify-end">
                          <button onClick={() => setModal(r)} className="text-xs text-slate-400 hover:text-primary-400 transition-colors px-2 py-1 rounded hover:bg-primary-600/10">Edit</button>
                          <button onClick={() => confirmDelete(r)} className="text-xs text-slate-400 hover:text-red-400 transition-colors px-2 py-1 rounded hover:bg-red-600/10">Delete</button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-surface-800">
            <p className="text-xs text-slate-500">
              Page {pagination.page} of {pagination.pages}
            </p>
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
