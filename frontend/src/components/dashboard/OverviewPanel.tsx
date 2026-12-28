import { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, RefreshCw } from 'lucide-react';
import type { AuditLogDoc, PlanDoc, SubscriptionDoc } from '../../../../shared/types.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiFetch } from '../../lib/api.ts';

interface DashboardData {
  kpis: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    onlineNow: number;
    pendingInvitations: number;
    totalRoles: number;
    customRoles: number;
    workspacesCount: number;
    unreadNotifications: number;
    auditEventsLast30d: number;
  };
  usage: {
    usersUsed: number;
    usersLimit: number;
    workspacesUsed: number;
    workspacesLimit: number;
    customRolesUsed: number;
    customRolesLimit: number;
  };
  subscription: SubscriptionDoc | null;
  plan: PlanDoc | null;
  activitySeries: Array<{ date: string; label: string; events: number; logins: number }>;
  roleDistribution: Array<{ role: string; count: number }>;
  recentActivity: AuditLogDoc[];
}

export function OverviewPanel({ onNavigateView }: { onNavigateView: (view: string) => void }) {
  const { tenant, onlineUserIds, subscribeRealtime } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const res = await apiFetch<DashboardData>('/api/tenants/dashboard');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workspace analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Live refresh when audit/employee/subscription events stream via Socket.IO
  useEffect(() => {
    const unsubAudit = subscribeRealtime('audit:new', (log: AuditLogDoc) => {
      setData((prev) => {
        if (!prev) return prev;
        if (prev.recentActivity.some((a) => a._id === log._id)) return prev;
        return {
          ...prev,
          kpis: { ...prev.kpis, auditEventsLast30d: prev.kpis.auditEventsLast30d + 1 },
          recentActivity: [log, ...prev.recentActivity].slice(0, 8),
        };
      });
    });
    const unsubEmp = subscribeRealtime('employee:updated', () => loadDashboard());
    const unsubSub = subscribeRealtime('subscription:updated', () => loadDashboard());
    return () => {
      unsubAudit();
      unsubEmp();
      unsubSub();
    };
  }, [subscribeRealtime, loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white border border-red-200 rounded-xl p-6 text-sm text-red-700 flex items-center justify-between">
        <span>{error || 'Dashboard data unavailable.'}</span>
        <button
          type="button"
          onClick={loadDashboard}
          className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-lg cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const quotaItems = [
    {
      label: 'User seats',
      used: data.usage.usersUsed,
      limit: data.usage.usersLimit,
    },
    {
      label: 'Workspaces',
      used: data.usage.workspacesUsed,
      limit: data.usage.workspacesLimit,
    },
    {
      label: 'Custom roles',
      used: data.usage.customRolesUsed,
      limit: data.usage.customRolesLimit,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">{tenant?.name || 'Workspace Overview'}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Tenant ID: <span className="font-mono text-slate-700">{tenant?._id}</span></span>
            <span aria-hidden="true">·</span>
            <span>{tenant?.industry}</span>
            <span aria-hidden="true">·</span>
            <span>{data.plan?.name || 'Free'} Plan</span>
          </div>
        </div>
        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg self-start cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Total Users</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#0F172A] tabular-nums">
            {data.kpis.totalUsers}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {data.kpis.activeUsers} active · {Math.max(data.kpis.onlineNow, onlineUserIds.length)} online now
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Pending Invitations</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#0F172A] tabular-nums">
            {data.kpis.pendingInvitations}
          </div>
          <button
            type="button"
            onClick={() => onNavigateView('employees')}
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
          >
            <span>Manage team</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Active Subscription</div>
          <div className="mt-2 font-display text-2xl font-bold text-[#0F172A]">
            {data.plan?.name || 'Free'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Status: <span className="text-emerald-700 font-medium capitalize">{data.subscription?.status || 'active'}</span> ·{' '}
            {data.subscription?.billingCycle || 'monthly'}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Audit Events Logged</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#0F172A] tabular-nums">
            {data.kpis.auditEventsLast30d}
          </div>
          <button
            type="button"
            onClick={() => onNavigateView('audit')}
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
          >
            <span>Inspect audit trail</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0F172A]">Workspace Activity (7 Days)</h2>
              <p className="text-xs text-slate-500">Audited mutations and sign-in events inside your tenant scope</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.activitySeries} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="events"
                  name="Total Events"
                  stroke="#1D4ED8"
                  fill="#1D4ED8"
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="logins"
                  name="Sign-ins"
                  stroke="#0F766E"
                  fill="#0F766E"
                  fillOpacity={0.08}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">Role Distribution</h2>
            <p className="text-xs text-slate-500">Assigned seats per RBAC role in this tenant</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.roleDistribution} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} />
                <YAxis
                  type="category"
                  dataKey="role"
                  width={108}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Members" fill="#0F172A" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Usage Quotas + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">Plan Quota Utilization</h2>
            <button
              type="button"
              onClick={() => onNavigateView('subscription')}
              className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Manage plan
            </button>
          </div>
          <div className="space-y-5">
            {quotaItems.map((q) => {
              const pct = q.limit === 0 ? (q.used > 0 ? 100 : 0) : Math.min(100, Math.round((q.used / q.limit) * 100));
              return (
                <div key={q.label}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-700">{q.label}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {q.used} / {q.limit}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${pct >= 90 ? 'bg-amber-600' : 'bg-[#1D4ED8]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">Recent Tenant Activity</h2>
            <button
              type="button"
              onClick={() => onNavigateView('audit')}
              className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
            >
              View full audit log
            </button>
          </div>

          {data.recentActivity.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No activity logged yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentActivity.map((log) => (
                <div key={log._id} className="py-3 flex items-start justify-between gap-4 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-[#0F172A]">
                      <span className="font-mono text-[#1D4ED8]">{log.action}</span>
                      <span className="mx-1.5 text-slate-300">/</span>
                      <span>{log.targetResource}</span>
                    </div>
                    <div className="mt-0.5 text-slate-500 truncate">
                      {log.userName} · {log.userEmail}
                    </div>
                  </div>
                  <div className="font-mono text-[11px] text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                    {new Date(log.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
