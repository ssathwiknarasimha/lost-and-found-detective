import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Search, ShieldCheck, Bell, Bot, LayoutDashboard, PlusCircle, PackageSearch,
  Sparkles, History, MapPin, BarChart3, User as UserIcon, Settings, LogOut,
  ShieldAlert, FileCheck2, Menu, X, Radar
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { cn } from '../../lib/utils';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    apiFetch<{ unreadCount: number }>('/notifications')
      .then((res) => setUnread(res.unreadCount))
      .catch(() => {});
  }, [user, location.pathname]);

  const studentLinks = [
    { to: '/dashboard', label: 'Investigation Hub', icon: LayoutDashboard },
    { to: '/report-lost', label: 'Report Lost Item', icon: PlusCircle },
    { to: '/report-found', label: 'Report Found Item', icon: PackageSearch },
    { to: '/my-reports', label: 'My Reports', icon: FileCheck2 },
    { to: '/matches', label: 'Potential Matches', icon: Sparkles },
    { to: '/assistant', label: 'AI Detective Assistant', icon: Bot },
    { to: '/history', label: 'Investigation History', icon: History },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unread },
    { to: '/analytics', label: 'Recovery Analytics', icon: BarChart3 },
  ];

  const adminLinks = [
    { to: '/admin', label: 'Admin Dashboard', icon: ShieldAlert },
    { to: '/admin/reports', label: 'Manage Reports', icon: Search },
    { to: '/admin/claims', label: 'Manage Claims', icon: ShieldCheck },
    { to: '/admin/locations', label: 'Campus Locations', icon: MapPin },
  ];

  const accountLinks = [
    { to: '/profile', label: 'User Profile', icon: UserIcon },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const isAdmin = user?.role === 'admin' || user?.role === 'coordinator';

  const NavList = () => (
    <div className="flex flex-col h-full justify-between py-4 px-3 space-y-6">
      <div className="space-y-6">
        <Link to="/" className="flex items-center gap-2.5 px-2">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Radar className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white leading-none">LOST &amp; FOUND</div>
            <div className="text-[11px] font-semibold text-cyan-400 tracking-wider">DETECTIVE AI</div>
          </div>
        </Link>

        <div className="space-y-1">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Workspace</p>
          {studentLinks.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition',
                  active
                    ? 'bg-blue-600/20 text-cyan-300 border border-blue-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.badge ? (
                  <span className="rounded-full bg-blue-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>

        {isAdmin && (
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-purple-400">Administration</p>
            {adminLinks.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition',
                    active
                      ? 'bg-purple-600/20 text-purple-300 border border-purple-500/30'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-1 border-t border-slate-800 pt-3">
        {accountLinks.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition',
                active
                  ? 'bg-blue-600/20 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
        <button
          onClick={() => {
            logout();
            navigate('/login');
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#060A17] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-800/80 bg-[#080E21]/90 sticky top-0 h-screen overflow-y-auto">
        <NavList />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#080E21] border-r border-slate-800 h-full overflow-y-auto">
            <div className="flex justify-end p-2">
              <button onClick={() => setMobileOpen(false)} className="p-2 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavList />
          </div>
          <div className="flex-1 bg-black/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#060A17]/85 backdrop-blur-md px-4 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-slate-800/70 text-slate-300"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Multi-Agent Investigation Network Online</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/?demo=true"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600/20 to-cyan-500/20 border border-cyan-400/30 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-blue-600/30 transition"
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Demo Mode
            </Link>
            <Link
              to="/notifications"
              className="relative p-2 rounded-xl bg-slate-800/70 hover:bg-slate-800 text-slate-300 transition"
            >
              <Bell className="h-4 w-4" />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] rounded-full bg-blue-500 text-[10px] font-bold text-white flex items-center justify-center px-1">
                  {unread}
                </span>
              )}
            </Link>
            {user && (
              <Link to="/profile" className="flex items-center gap-2.5 pl-2 border-l border-slate-800">
                <div className="h-8 w-8 rounded-full bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-xs font-bold text-cyan-300">
                  {user.full_name?.slice(0, 2).toUpperCase() || 'ST'}
                </div>
                <div className="hidden md:block text-left">
                  <div className="text-xs font-semibold text-slate-200 leading-tight">{user.full_name}</div>
                  <div className="text-[10px] uppercase tracking-wider text-cyan-400">{user.role}</div>
                </div>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 cyber-grid">{children}</main>
      </div>
    </div>
  );
}
