import React, { useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  Building2,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  ShieldAlert,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import type { PermissionKey } from '../../../shared/types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { CompanySettingsPanel } from '../components/dashboard/CompanySettingsPanel.tsx';
import { EmployeesPanel } from '../components/dashboard/EmployeesPanel.tsx';
import { AuditLogsPanel, NotificationsPanel } from '../components/dashboard/ObservabilityPanel.tsx';
import { OverviewPanel } from '../components/dashboard/OverviewPanel.tsx';
import { ProfilePanel } from '../components/dashboard/ProfilePanel.tsx';
import { RolesPanel } from '../components/dashboard/RolesPanel.tsx';
import { SubscriptionPanel } from '../components/dashboard/SubscriptionPanel.tsx';
import { SuperAdminPanel } from '../components/dashboard/SuperAdminPanel.tsx';
import { ThemeToggle } from '../components/ThemeToggle.tsx';

type NavItem = {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: PermissionKey;
  tenantOnly?: boolean;
  superAdminOnly?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { id: 'superadmin', label: 'Super Admin', icon: ShieldAlert, superAdminOnly: true },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard:view', tenantOnly: true },
  { id: 'employees', label: 'Employees', icon: Users, permission: 'employees:read', tenantOnly: true },
  { id: 'roles', label: 'Roles & RBAC', icon: Shield, permission: 'roles:read', tenantOnly: true },
  { id: 'subscription', label: 'Subscription', icon: CreditCard, permission: 'subscription:read', tenantOnly: true },
  { id: 'company', label: 'Company Settings', icon: Building2, permission: 'company:read', tenantOnly: true },
  { id: 'audit', label: 'Audit Logs', icon: Activity, permission: 'audit:read', tenantOnly: true },
  { id: 'notifications', label: 'Notifications', icon: Bell, permission: 'notifications:read' },
  { id: 'profile', label: 'Profile & Sessions', icon: UserCircle },
];

export function WorkspaceApp() {
  const { user, tenant, plan, socketConnected, unreadNotifications, liveToast, dismissToast, hasPermission, logout } =
    useAuth();

  const visibleNav = useMemo(() => {
    return NAV_ITEMS.filter((item) => {
      if (item.superAdminOnly) return Boolean(user?.isSuperAdmin);
      if (item.tenantOnly && !tenant) return false;
      if (item.permission && !hasPermission(item.permission)) return false;
      return true;
    });
  }, [user, tenant, hasPermission]);

  const defaultView = user?.isSuperAdmin && !tenant ? 'superadmin' : 'dashboard';
  const [activeView, setActiveView] = useState<string>(defaultView);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = visibleNav.find((n) => n.id === activeView) || visibleNav[0];
  const resolvedView = currentNav?.id || 'profile';

  const handleSelectView = (id: string) => {
    setActiveView(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f7f8ff] text-[#111827] flex">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-white/90 backdrop-blur-xl border-r border-indigo-100/80 shrink-0">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
          <span className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#111827]">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 text-sm text-white shadow-lg shadow-indigo-500/20">T</span>
            TenantOS
          </span>
        </div>

        {/* Active Organization Summary */}
        <div className="px-5 py-4 border-b border-slate-200">
          <div className="text-xs font-semibold text-[#0F172A] truncate">
            {tenant ? tenant.name : 'Platform Administration'}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 truncate">
            {tenant ? `${plan?.name || 'Free'} Plan · ${user?.roleName}` : 'Super Admin Governance'}
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = resolvedView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectView(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  active ? 'bg-[#0F172A] text-white' : 'text-slate-600 hover:text-[#0F172A] hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'notifications' && unreadNotifications > 0 && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-blue-200' : 'text-[#1D4ED8] font-semibold'
                    }`}
                  >
                    {unreadNotifications}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${socketConnected ? 'bg-emerald-600' : 'bg-slate-300'}`}
            />
            <span>{socketConnected ? 'Real-time Socket.IO active' : 'Reconnecting live channel...'}</span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-64 max-w-[82vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
              <span className="font-display text-lg font-bold text-[#0F172A]">TenantOS</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1.5 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = resolvedView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectView(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-medium rounded-lg ${
                      active ? 'bg-[#0F172A] text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'notifications' && unreadNotifications > 0 && (
                      <span className="font-mono text-[11px]">{unreadNotifications}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="h-16 bg-white/75 backdrop-blur-xl border-b border-indigo-100/80 px-5 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-[#0F172A]"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
              <span className="font-medium text-slate-700 truncate">
                {tenant ? tenant.name : 'TenantOS Platform'}
              </span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-[#0F172A] truncate">{currentNav?.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => handleSelectView('notifications')}
              className="relative p-2 text-slate-600 hover:text-[#0F172A] rounded-lg hover:bg-slate-100 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-[#1D4ED8] text-white font-mono text-[10px] rounded-full flex items-center justify-center tabular-nums">
                  {unreadNotifications}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSelectView('profile')}
              className="flex items-center gap-2.5 pl-2 pr-1 py-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <div className="w-7 h-7 rounded-md bg-[#0F172A] text-white text-[11px] font-semibold flex items-center justify-center">
                {user?.avatarInitials}
              </div>
              <div className="hidden sm:block text-left">
                <div className="text-xs font-semibold text-[#0F172A] leading-tight">{user?.fullName}</div>
                <div className="text-[11px] text-slate-500 leading-tight">{user?.roleName}</div>
              </div>
            </button>
          </div>
        </header>

        {/* Live Real-Time Socket.IO Notification Toast */}
        {liveToast && (
          <div className="fixed bottom-5 right-5 z-40 max-w-sm bg-[#0F172A] text-white rounded-xl p-4 shadow-lg border border-slate-700 flex items-start justify-between gap-3">
            <div className="text-xs">
              <div className="font-semibold">{liveToast.title}</div>
              <div className="mt-1 text-slate-300">{liveToast.message}</div>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              className="text-slate-400 hover:text-white cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 p-5 lg:p-8 max-w-[1320px] w-full mx-auto">
          {resolvedView === 'superadmin' && <SuperAdminPanel />}
          {resolvedView === 'dashboard' && <OverviewPanel onNavigateView={handleSelectView} />}
          {resolvedView === 'employees' && <EmployeesPanel />}
          {resolvedView === 'roles' && <RolesPanel />}
          {resolvedView === 'subscription' && <SubscriptionPanel />}
          {resolvedView === 'company' && <CompanySettingsPanel />}
          {resolvedView === 'audit' && <AuditLogsPanel />}
          {resolvedView === 'notifications' && <NotificationsPanel onNavigateView={handleSelectView} />}
          {resolvedView === 'profile' && <ProfilePanel />}
        </main>
      </div>
    </div>
  );
}
