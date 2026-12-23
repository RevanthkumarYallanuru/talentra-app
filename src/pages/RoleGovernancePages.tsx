import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShieldOff, Trash2, Building2, Briefcase, Users, Calendar, Award, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { PageHeader, KPIStatCard, StatusBadge, LoadingSkeleton, ErrorState, EmptyState } from '../components/ui/primitives';

export function EmployerDashboardPage() {
  const qc = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['employer-dashboard'],
    queryFn: () =>
      apiRequest<{
        data: {
          organisation: { id: string; name: string } | null;
          kpis: {
            open_jobs: number;
            consultant_open_jobs: number;
            total_applications: number;
            shortlisted: number;
            interviews: number;
            active_recruiters: number;
          };
          jobs: Array<{
            id: string;
            reference_code: string;
            title: string;
            job_status: string;
            is_open_to_consultants: boolean;
            published_at: string | null;
            applications_count: number;
          }>;
        };
      }>('/dashboards/employer'),
  });

  const toggleConsultant = useMutation({
    mutationFn: ({ id, next }: { id: string; next: boolean }) =>
      apiRequest(`/jobs/${id}/consultants-toggle`, {
        method: 'PATCH',
        body: JSON.stringify({ isOpenToConsultants: next }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employer-dashboard'] }),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  const d = data?.data;
  const k = d?.kpis;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Employer Hiring Hub${d?.organisation ? ` — ${d.organisation.name}` : ''}`}
        description="Manage organisation-scoped requisitions, consultant openness, pipelines, and interviews."
      />

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <KPIStatCard label="Open Jobs" value={String(k?.open_jobs ?? 0)} />
        <KPIStatCard label="Open to Consultants" value={String(k?.consultant_open_jobs ?? 0)} />
        <KPIStatCard label="Applications" value={String(k?.total_applications ?? 0)} />
        <KPIStatCard label="Shortlisted" value={String(k?.shortlisted ?? 0)} />
        <KPIStatCard label="Interviews" value={String(k?.interviews ?? 0)} />
        <KPIStatCard label="Active Recruiters" value={String(k?.active_recruiters ?? 0)} />
      </div>

      <div className="flex flex-wrap gap-3 text-xs">
        <Link to="/employer/jobs" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#315C75] text-white font-medium hover:bg-[#274B60]">
          <Briefcase className="w-3.5 h-3.5" /> Manage Jobs
        </Link>
        <Link to="/employer/applications" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white border border-[#E5E7EB] text-[#20252D] font-medium hover:border-[#315C75]">
          <Users className="w-3.5 h-3.5" /> Applications Pipeline
        </Link>
        <Link to="/employer/interviews" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white border border-[#E5E7EB] text-[#20252D] font-medium hover:border-[#315C75]">
          <Calendar className="w-3.5 h-3.5" /> Interviews
        </Link>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#20252D]">Organisation Requisitions & Consultant Access</h2>
            <p className="text-xs text-[#667085]">Toggle whether external consultants can see and source for each job requirement (Rule 3).</p>
          </div>
        </div>
        {!d?.jobs?.length ? (
          <EmptyState title="No jobs yet" description="Create a job requirement to begin hiring." icon={<Briefcase className="w-7 h-7" />} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F1F3F5] text-[#667085] border-b border-[#E5E7EB]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium">Reference</th>
                  <th className="text-left px-4 py-2.5 font-medium">Job Title</th>
                  <th className="text-left px-4 py-2.5 font-medium">Status</th>
                  <th className="text-right px-4 py-2.5 font-medium">Applications</th>
                  <th className="text-right px-4 py-2.5 font-medium">Open to Consultants</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {d.jobs.map((j) => (
                  <tr key={j.id} className="hover:bg-[#F7F8FA]">
                    <td className="px-4 py-3 font-mono text-[#667085]">{j.reference_code}</td>
                    <td className="px-4 py-3 font-medium text-[#20252D]">{j.title}</td>
                    <td className="px-4 py-3">
                      <StatusBadge variant={j.job_status === 'OPEN' ? 'success' : 'neutral'}>{j.job_status}</StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right font-mono">{j.applications_count}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        disabled={toggleConsultant.isPending}
                        onClick={() => toggleConsultant.mutate({ id: j.id, next: !j.is_open_to_consultants })}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors ${
                          j.is_open_to_consultants
                            ? 'bg-[#2E7D32]/10 border-[#2E7D32]/30 text-[#2E7D32] hover:bg-[#2E7D32]/20'
                            : 'bg-white border-[#E5E7EB] text-[#667085] hover:border-[#315C75]'
                        }`}
                      >
                        {j.is_open_to_consultants ? 'Open (Click to Close)' : 'Closed (Click to Open)'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function PlacementOfficerDashboardPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['tpo-dashboard'],
    queryFn: () =>
      apiRequest<{
        data: {
          institution: { id: string | number | null; name: string };
          kpis: {
            active_drives: number;
            partner_organisations: number;
            open_to_work_candidates: number;
            total_offers: number;
          };
          campusDrives: Array<{
            id: string;
            reference_code: string;
            title: string;
            org_name: string;
            min_salary: string | null;
            max_salary: string | null;
            published_at: string | null;
            job_status: string;
          }>;
          topSkills: Array<{ skill_name: string; demand_count: number }>;
        };
      }>('/dashboards/tpo'),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  const d = data?.data;
  const k = d?.kpis;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Placement Cell (TPO) — ${d?.institution?.name || 'Campus'}`}
        description="Read-only campus cohort readiness, partner employer placement drives, and in-demand skills."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPIStatCard label="Active Campus Drives" value={String(k?.active_drives ?? 0)} />
        <KPIStatCard label="Verified Partner Orgs" value={String(k?.partner_organisations ?? 0)} />
        <KPIStatCard label="Open-to-Work Cohort" value={String(k?.open_to_work_candidates ?? 0)} />
        <KPIStatCard label="Recorded Offers" value={String(k?.total_offers ?? 0)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E5E7EB]">
            <h2 className="text-sm font-semibold text-[#20252D]">Partner Employer Drives (Read-Only)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F1F3F5] text-[#667085] border-b border-[#E5E7EB]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium">Role</th>
                  <th className="text-left px-4 py-2.5 font-medium">Organisation</th>
                  <th className="text-left px-4 py-2.5 font-medium">Status</th>
                  <th className="text-right px-4 py-2.5 font-medium">Published</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {(d?.campusDrives || []).map((drv) => (
                  <tr key={drv.id} className="hover:bg-[#F7F8FA]">
                    <td className="px-4 py-3 font-medium text-[#20252D]">{drv.title}</td>
                    <td className="px-4 py-3 text-[#667085]">{drv.org_name}</td>
                    <td className="px-4 py-3"><StatusBadge variant="success">{drv.job_status}</StatusBadge></td>
                    <td className="px-4 py-3 text-right font-mono text-[#667085]">
                      {drv.published_at ? new Date(drv.published_at).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#20252D]">
            <Award className="w-4 h-4 text-[#315C75]" /> Top In-Demand Skills
          </div>
          <div className="space-y-2">
            {(d?.topSkills || []).map((s) => (
              <div key={s.skill_name} className="flex items-center justify-between text-xs py-1.5 border-b border-[#F1F3F5] last:border-0">
                <span className="text-[#20252D] font-medium">{s.skill_name}</span>
                <span className="font-mono text-[#667085]">{s.demand_count} jobs</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CandidatePrivacyPage() {
  const qc = useQueryClient();
  const [orgSearch, setOrgSearch] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const { data: blocksData, isLoading, error, refetch } = useQuery({
    queryKey: ['candidate-blocks'],
    queryFn: () =>
      apiRequest<{
        rows: Array<{
          id: string;
          blocked_organisation_id: string | null;
          blocked_organisation_name: string | null;
          blocked_user_account_id: string | null;
          blocked_user_name: string | null;
          blocked_at: string;
        }>;
      }>('/candidate/blocks'),
  });

  const { data: orgsData } = useQuery({
    queryKey: ['public-orgs-block-search', orgSearch],
    queryFn: () =>
      apiRequest<{ rows: Array<{ id: string; organisation_name: string }> }>(
        `/public/companies?limit=8&search=${encodeURIComponent(orgSearch)}`
      ),
    enabled: orgSearch.trim().length >= 2,
  });

  const blockOrg = useMutation({
    mutationFn: (organisationId: number) =>
      apiRequest('/candidate/blocks', {
        method: 'POST',
        body: JSON.stringify({ organisationId }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['candidate-blocks'] });
      setOrgSearch('');
      setMsg({ kind: 'ok', text: 'Organisation blocked. Your profile is now hidden from their recruiters and outreach.' });
    },
    onError: (e: Error) => setMsg({ kind: 'err', text: e.message }),
  });

  const unblock = useMutation({
    mutationFn: (id: string) => apiRequest(`/candidate/blocks/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['candidate-blocks'] });
      setMsg({ kind: 'ok', text: 'Block removed.' });
    },
    onError: (e: Error) => setMsg({ kind: 'err', text: e.message }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Privacy & Blocked Organisations"
        description="Control who can view your profile or contact you. Blocked employers, recruiters, and consultants are globally excluded from seeing your profile (Rule 4)."
      />

      {msg && (
        <div className={`p-3 rounded-md text-xs flex items-center gap-2 border ${msg.kind === 'ok' ? 'bg-[#2E7D32]/10 border-[#2E7D32]/30 text-[#2E7D32]' : 'bg-[#C24141]/10 border-[#C24141]/30 text-[#C24141]'}`}>
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg.text}</span>
        </div>
      )}

      <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[#20252D]">Block an Employer / Organisation</h2>
        <input
          value={orgSearch}
          onChange={(e) => setOrgSearch(e.target.value)}
          placeholder="Search company name (min 2 chars)..."
          className="w-full max-w-md px-3 py-2 text-xs border border-[#E5E7EB] rounded-md"
        />
        {orgsData?.rows && orgsData.rows.length > 0 && (
          <div className="divide-y divide-[#E5E7EB] border border-[#E5E7EB] rounded-md max-w-md">
            {orgsData.rows.map((o) => (
              <div key={o.id} className="px-3 py-2 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#20252D]">
                  <Building2 className="w-3.5 h-3.5 text-[#667085]" /> {o.organisation_name}
                </span>
                <button
                  onClick={() => blockOrg.mutate(Number(o.id))}
                  className="px-2 py-1 rounded bg-[#C24141]/10 text-[#C24141] hover:bg-[#C24141]/20 font-medium"
                >
                  Block
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5E7EB]">
          <h2 className="text-sm font-semibold text-[#20252D]">Active Blocks</h2>
        </div>
        {isLoading && <div className="p-4"><LoadingSkeleton rows={3} /></div>}
        {error && <div className="p-4"><ErrorState message={(error as Error).message} onRetry={() => refetch()} /></div>}
        {blocksData && blocksData.rows.length === 0 && (
          <EmptyState
            title="No active blocks"
            description="You haven't blocked any organisations or users."
            icon={<ShieldOff className="w-7 h-7" />}
          />
        )}
        {blocksData && blocksData.rows.length > 0 && (
          <div className="divide-y divide-[#E5E7EB]">
            {blocksData.rows.map((b) => (
              <div key={b.id} className="px-4 py-3 flex items-center justify-between text-xs">
                <div>
                  <div className="font-medium text-[#20252D]">
                    {b.blocked_organisation_name || b.blocked_user_name}
                  </div>
                  <div className="text-[#667085]">
                    Blocked on {new Date(b.blocked_at).toLocaleDateString()}
                  </div>
                </div>
                <button
                  onClick={() => unblock.mutate(b.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E5E7EB] text-[#667085] hover:text-[#20252D] hover:bg-[#F7F8FA]"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Unblock
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
