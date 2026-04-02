import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell,
} from 'recharts';
import { format } from 'date-fns';

const StatCard = ({ label, value, sub, color = 'text-slate-100', icon }) => (
  <div className="card p-5">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-slate-500 font-medium">{label}</p>
        <p className={`text-2xl font-bold mt-1 font-mono ${color}`}>
          ₹{Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
        </p>
        {sub && <p className="text-xs text-slate-600 mt-1">{sub}</p>}
      </div>
      <span className="text-2xl">{icon}</span>
    </div>
  </div>
);

const PIE_COLORS = ['#22c55e', '#ef4444', '#3b82f6', '#f59e0b', '#8b5cf6', '#06b6d4', '#f97316', '#84cc16'];

export default function DashboardPage() {
  const { isAnalyst } = useAuth();
  const [trendYear, setTrendYear] = useState(new Date().getFullYear());

  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => dashboardAPI.getSummary().then((r) => r.data.data),
  });

  const { data: trends } = useQuery({
    queryKey: ['dashboard-trends', trendYear],
    queryFn: () => dashboardAPI.getTrends({ period: 'monthly', year: trendYear }).then((r) => r.data.data),
    enabled: isAnalyst,
  });

  const { data: categories } = useQuery({
    queryKey: ['dashboard-categories'],
    queryFn: () => dashboardAPI.getCategories().then((r) => r.data.data),
    enabled: isAnalyst,
  });

  if (summaryLoading) return (
    <div className="animate-pulse space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1, 2, 3].map(i => <div key={i} className="card h-28" />)}
      </div>
    </div>
  );

  const netColor = (summary?.netBalance || 0) >= 0 ? 'text-primary-400' : 'text-red-400';
  const pieData = (categories || []).slice(0, 8).map(c => ({ name: c.category, value: c.total }));

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page header */}
      <div>
        <h1 className="text-xl font-bold text-slate-100">Dashboard</h1>
        <p className="text-sm text-slate-500 mt-0.5">Financial overview and analytics</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Income" value={summary?.totalIncome} sub={`${summary?.incomeCount} transactions`} color="text-primary-400" icon="💰" />
        <StatCard label="Total Expenses" value={summary?.totalExpense} sub={`${summary?.expenseCount} transactions`} color="text-red-400" icon="💸" />
        <StatCard label="Net Balance" value={summary?.netBalance} color={netColor} icon="📈" />
      </div>

      {/* Recent activity */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Recent Activity</h2>
        {(summary?.recentActivity || []).length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-6">No records yet.</p>
        ) : (
          <div className="space-y-2">
            {summary.recentActivity.map((r) => (
              <div key={r._id} className="flex items-center justify-between py-2 border-b border-surface-800 last:border-0">
                <div className="flex items-center gap-3">
                  <span className={r.type === 'income' ? 'badge-income' : 'badge-expense'}>{r.type}</span>
                  <div>
                    <p className="text-sm font-medium text-slate-200">{r.title}</p>
                    <p className="text-xs text-slate-500">{r.category} · {format(new Date(r.date), 'dd MMM yyyy')}</p>
                  </div>
                </div>
                <span className={`font-mono text-sm font-semibold ${r.type === 'income' ? 'text-primary-400' : 'text-red-400'}`}>
                  {r.type === 'income' ? '+' : '-'}₹{Number(r.amount).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Charts — analyst and admin only */}
      {isAnalyst && (
        <>
          {/* Monthly Trends */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-300">Monthly Trends</h2>
              <select className="select w-28 text-sm py-1" value={trendYear} onChange={(e) => setTrendYear(parseInt(e.target.value))}>
                {[2023, 2024, 2025].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            {trends?.trends?.length ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={trends.trends} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                  <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <p className="text-center text-slate-500 text-sm py-10">No data for {trendYear}</p>}
          </div>

          {/* Category Pie */}
          {pieData.length > 0 && (
            <div className="card p-5">
              <h2 className="text-sm font-semibold text-slate-300 mb-4">Spending by Category</h2>
              <div className="flex flex-col md:flex-row items-center gap-6">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" outerRadius={90} dataKey="value" nameKey="name">
                      {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-2 w-full md:w-auto">
                  {pieData.map((d, i) => (
                    <div key={d.name} className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="text-xs text-slate-400 capitalize">{d.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
