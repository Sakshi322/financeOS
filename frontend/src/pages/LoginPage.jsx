import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const demoAccounts = [
    { label: 'Admin', email: 'admin@demo.com', password: 'admin123' },
    { label: 'Analyst', email: 'analyst@demo.com', password: 'analyst123' },
    { label: 'Viewer', email: 'viewer@demo.com', password: 'viewer123' },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (acc) => setForm({ email: acc.email, password: acc.password });

  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-600/20 border border-primary-600/30 mb-4">
            <span className="text-2xl">💹</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-100">FinanceOS</h1>
          <p className="text-slate-500 mt-1 text-sm">Sign in to your dashboard</p>
        </div>

        {/* Demo accounts */}
        <div className="card p-4 mb-5">
          <p className="text-xs text-slate-500 mb-3 font-medium uppercase tracking-wider">Quick Demo Login</p>
          <div className="flex gap-2">
            {demoAccounts.map((acc) => (
              <button key={acc.label} onClick={() => fillDemo(acc)}
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-surface-700 text-slate-400 hover:text-slate-200 hover:border-primary-600/50 hover:bg-primary-600/10 transition-all">
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        {/* Form */}
        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-900/30 border border-red-800 text-red-400 text-sm px-4 py-3 rounded-lg">
                {error}
              </div>
            )}
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" placeholder="you@example.com"
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>
            <div>
              <label className="label">Password</label>
              <input type="password" className="input" placeholder="••••••••"
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
