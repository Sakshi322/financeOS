import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const NavItem = ({ to, icon, label, end }) => (
  <NavLink
    to={to}
    end={end}
    className={({ isActive }) =>
      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
        isActive
          ? 'bg-primary-600/20 text-primary-400 border border-primary-600/30'
          : 'text-slate-400 hover:text-slate-200 hover:bg-surface-800'
      }`
    }
  >
    <span className="text-lg">{icon}</span>
    {label}
  </NavLink>
);

export default function Layout() {
  const { user, logout, isAdmin, isAnalyst } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  const roleBadge = { admin: 'badge-admin', analyst: 'badge-analyst', viewer: 'badge-viewer' };

  return (
    <div className="flex h-screen overflow-hidden bg-surface-950">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-20 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static z-30 flex flex-col w-64 h-full bg-surface-900 border-r border-surface-800 transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        {/* Logo */}
        <div className="flex items-center gap-2 px-5 py-5 border-b border-surface-800">
          <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center text-white font-bold text-sm">F</div>
          <span className="text-slate-100 font-semibold text-base">FinanceOS</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          <p className="text-xs text-slate-600 uppercase font-semibold px-3 mb-3 tracking-wider">Main</p>
          <NavItem to="/" icon="📊" label="Dashboard" end />
          <NavItem to="/records" icon="📋" label="Records" />
          {isAdmin && <NavItem to="/users" icon="👥" label="Users" />}

          <p className="text-xs text-slate-600 uppercase font-semibold px-3 mt-6 mb-3 tracking-wider">Account</p>
          <NavItem to="/profile" icon="👤" label="Profile" />
        </nav>

        {/* User info */}
        <div className="p-4 border-t border-surface-800">
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-primary-700 flex items-center justify-center text-white text-sm font-semibold">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-200 truncate">{user?.name}</p>
              <span className={roleBadge[user?.role]}>{user?.role}</span>
            </div>
          </div>
          <button onClick={handleLogout} className="mt-2 w-full text-left px-3 py-2 text-sm text-slate-500 hover:text-red-400 hover:bg-surface-800 rounded-lg transition-colors">
            ↩ Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar (mobile) */}
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-surface-800 bg-surface-900">
          <button onClick={() => setSidebarOpen(true)} className="text-slate-400 hover:text-slate-200 text-xl">☰</button>
          <span className="font-semibold text-slate-100">FinanceOS</span>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
