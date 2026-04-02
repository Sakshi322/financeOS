import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';

const ROLE_PERMISSIONS = {
  admin: ['View dashboard', 'View records', 'Create & edit records', 'Delete records', 'Manage users', 'Access analytics'],
  analyst: ['View dashboard', 'View records', 'Access analytics & trends'],
  viewer: ['View dashboard', 'View records'],
};

export default function ProfilePage() {
  const { user } = useAuth();
  const permissions = ROLE_PERMISSIONS[user?.role] || [];
  const roleBadge = { admin: 'badge-admin', analyst: 'badge-analyst', viewer: 'badge-viewer' };

  return (
    <div className="max-w-xl mx-auto space-y-5">
      <h1 className="text-xl font-bold text-slate-100">Profile</h1>

      <div className="card p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-14 h-14 rounded-2xl bg-primary-800 flex items-center justify-center text-white text-xl font-bold">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div>
            <p className="text-lg font-semibold text-slate-100">{user?.name}</p>
            <p className="text-sm text-slate-400">{user?.email}</p>
            <span className={`mt-1 ${roleBadge[user?.role]}`}>{user?.role}</span>
          </div>
        </div>

        <div className="space-y-3 border-t border-surface-800 pt-4">
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Account ID</span>
            <span className="font-mono text-xs text-slate-400">{user?.id}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-slate-500">Status</span>
            <span className="text-primary-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-primary-400 inline-block" /> Active</span>
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="text-sm font-semibold text-slate-300 mb-4">Your Permissions</h2>
        <ul className="space-y-2">
          {permissions.map((p) => (
            <li key={p} className="flex items-center gap-2 text-sm text-slate-400">
              <span className="text-primary-500">✓</span> {p}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
