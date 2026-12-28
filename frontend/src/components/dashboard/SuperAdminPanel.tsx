import { useCallback, useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { RefreshCw } from 'lucide-react';
import type { AuditLogDoc, PlanCode } from '../../../../shared/types.ts';
import { apiFetch } from '../../lib/api.ts';
import { downloadGovernmentProof } from '../../lib/governmentProof.ts';

interface CompanyProofRow {
  _id: string;
  tenantId: string;
  companyName: string;
  ownerEmail: string;
  uploadedAt: string;
}

interface SuperAdminOverview {
  metrics: {
    totalTenants: number;
    activeTenants: number;
    suspendedTenants: number;
    totalUsers: number;
    activeUsers: number;
    pendingInvitations: number;
    estimatedMockMrr: number;
    dbMode: 'mongodb' | 'local_file';
  };
  planDistribution: Array<{ plan: string; count: number }>;
  tenants: Array<{
    _id: string;
    name: string;
    slug: string;
    industry: string;
    status: 'active' | 'suspended';
    planCode: PlanCode;
    userCount: number;
    activeUserCount: number;
    subscriptionStatus: string;
    billingCycle: string;
    createdAt: string;
  }>;
  recentPlatformAudit: AuditLogDoc[];
}

export function SuperAdminPanel() {
  const [data, setData] = useState<SuperAdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [proofs, setProofs] = useState<CompanyProofRow[]>([]);
  const [proofActionId, setProofActionId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [res, proofRes] = await Promise.all([
        apiFetch<SuperAdminOverview>('/api/superadmin/overview'),
        apiFetch<{ proofs: CompanyProofRow[] }>('/api/superadmin/government-proofs'),
      ]);
      setData(res);
      setProofs(proofRes.proofs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load platform overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleToggleTenant = async (tenantId: string, currentStatus: 'active' | 'suspended') => {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    setError('');
    setFeedback('');
    try {
      await apiFetch(`/api/superadmin/tenants/${tenantId}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      setFeedback(`Tenant workspace status updated to ${nextStatus}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update tenant status.');
    }
  };

  const handleCompanyProofReview = async (proofId: string, status: 'approved' | 'rejected') => {
    setError('');
    setFeedback('');
    setProofActionId(proofId);
    try {
      const result = await apiFetch<{ message: string }>(`/api/superadmin/government-proofs/${proofId}/review`, {
        method: 'PATCH',
        body: { status },
      });
      setFeedback(result.message);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not review business license.');
    } finally {
      setProofActionId(null);
    }
  };

  const handleCompanyProofDownload = async (proofId: string) => {
    setError('');
    try {
      await downloadGovernmentProof(`/api/superadmin/government-proofs/${proofId}/file`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not download business license.');
    }
  };

  if (loading) {
    return <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />;
  }

  if (error && !data) {
    return (
      <div className="p-6 bg-white border border-red-200 rounded-xl text-sm text-red-700">{error}</div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">Platform Super Admin Console</h1>
          <p className="mt-1 text-xs text-slate-500">
            Cross-tenant governance & telemetry · Storage engine:{' '}
            <span className="font-mono text-slate-700">
              {data.metrics.dbMode === 'mongodb' ? 'MongoDB Atlas (Mongoose)' : 'Persistent Local Store (MongoDB-compatible)'}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer self-start whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Platform Data</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
      )}
      {feedback && (
        <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {feedback}
        </div>
      )}

      {/* Platform KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs text-slate-500">Total Companies</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#0F172A] tabular-nums">
            {data.metrics.totalTenants}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {data.metrics.activeTenants} active · {data.metrics.suspendedTenants} suspended
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Platform Users</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#0F172A] tabular-nums">
            {data.metrics.totalUsers}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {data.metrics.activeUsers} verified active
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Pending Invitations</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#0F172A] tabular-nums">
            {data.metrics.pendingInvitations}
          </div>
          <div className="mt-1 text-xs text-slate-500">Across all tenants</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Mock MRR</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-[#0F172A] tabular-nums">
            ${data.metrics.estimatedMockMrr}
          </div>
          <div className="mt-1 text-xs text-slate-500">Simulated billing cadence</div>
        </div>
      </div>

      {/* Plan Distribution Chart + Tenants Registry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#0F172A] mb-4">Tenants by Plan</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.planDistribution} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="plan" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="count" name="Tenants" fill="#1D4ED8" radius={[4, 4, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">Registered Organizations</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4 text-right">Users</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Governance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {data.tenants.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500">
                      No companies registered yet.
                    </td>
                  </tr>
                ) : (
                  data.tenants.map((t) => (
                    <tr key={t._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#0F172A]">{t.name}</div>
                        <div className="font-mono text-[11px] text-slate-500">{t.slug}</div>
                      </td>
                      <td className="py-3 px-4 capitalize text-slate-700">
                        {t.planCode} · {t.billingCycle}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F172A]">
                        {t.activeUserCount}/{t.userCount}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-medium capitalize ${
                            t.status === 'active' ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleTenant(t._id, t.status)}
                          className="px-3 py-1 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                        >
                          {t.status === 'active' ? 'Suspend' : 'Reactivate'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-[#0F172A]">Business License Review</h2>
          <p className="mt-1 text-xs text-slate-500">Uploaded files are encrypted at rest and deleted after a decision.</p>
        </div>
        {proofs.length === 0 ? (
          <p className="px-5 py-6 text-xs text-slate-500">No business licenses are waiting for review.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {proofs.map((proof) => (
              <div key={proof._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-sm font-semibold text-[#0F172A]">{proof.companyName}</div>
                  <div className="mt-1 text-xs text-slate-500">{proof.ownerEmail}</div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    Submitted {new Date(proof.uploadedAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCompanyProofDownload(proof._id)}
                    className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Download
                  </button>
                  <button
                    type="button"
                    disabled={proofActionId !== null}
                    onClick={() => handleCompanyProofReview(proof._id, 'rejected')}
                    className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={proofActionId !== null}
                    onClick={() => handleCompanyProofReview(proof._id, 'approved')}
                    className="rounded-lg bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
                  >
                    {proofActionId === proof._id ? 'Saving...' : 'Approve'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Platform Audit Stream */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-[#0F172A]">Global Platform Audit Feed</h2>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {data.recentPlatformAudit.map((l) => (
            <div key={l._id} className="px-5 py-3 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <span className="font-mono text-[#1D4ED8]">{l.action}</span>
                <span className="mx-2 text-slate-300">/</span>
                <span className="text-[#0F172A] font-medium">{l.userEmail}</span>
                {l.tenantId && <span className="ml-2 font-mono text-[11px] text-slate-400">tenant:{l.tenantId.slice(0, 8)}</span>}
              </div>
              <div className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                {new Date(l.createdAt).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
