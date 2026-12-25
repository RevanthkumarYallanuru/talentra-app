import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Briefcase,
  Users,
  FileText,
  Calendar,
  Share2,
  Search,
  AlertTriangle,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  PageHeader,
  KPIStatCard,
  StatusBadge,
  LoadingSkeleton,
  ErrorState,
  EmptyState,
} from '../../components/ui/primitives';

export function EmployerDashboardPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['employer-dashboard'],
    queryFn: () =>
      apiRequest<{
        data: {
          organisation: {
            id: string;
            account_id: string;
            organisation_name: string;
            display_name: string;
            organisation_type: string;
            organisation_status: string;
            verification_status: string;
          };
          kpis: {
            open_jobs: number;
            closed_or_paused_jobs: number;
            active_recruiters: number;
            open_sourcing_requests: number;
            total_applications: number;
            upcoming_interviews: number;
          };
          pipeline: Array<{ status_code: string; status_name: string; count: number }>;
          recentJobs: Array<{
            id: string;
            reference_code: string;
            title: string;
            job_status: string;
            is_open_to_consultants: boolean;
            application_count: number;
            assigned_recruiters: number;
          }>;
          recentApplications: Array<{
            id: string;
            candidate_name: string;
            job_title: string;
            status_code: string;
            status_name: string;
            applied_at: string;
          }>;
        };
      }>('/employer/dashboard'),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;
  if (!data) return null;

  const { organisation, kpis, pipeline, recentJobs, recentApplications } = data.data;
  const needsVerification = organisation.verification_status !== 'VERIFIED';

  return (
    <div className="space-y-6">
      <PageHeader
        title={organisation.display_name}
        description={`Employer Workspace · Organisation #${organisation.id} · Strictly scoped to your organisation's jobs, recruiters, and hiring decisions.`}
        actions={
          <Link
            to="/employer/jobs"
            className="px-3.5 py-2 rounded-md bg-[#315C75] text-white text-xs font-medium hover:bg-[#274B60]"
          >
            Manage Jobs
          </Link>
        }
      />

      {needsVerification && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-[#B7791F]/10 border border-[#B7791F]/30 text-xs text-[#20252D]">
          <AlertTriangle className="w-4 h-4 text-[#B7791F] shrink-0 mt-0.5" />
          <div>
            Verification status is <strong>{organisation.verification_status}</strong>. You may draft job requirements, but live publishing and consultant sourcing require Admin verification approval.
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KPIStatCard label="Open Jobs" value={kpis.open_jobs} meta={`${kpis.closed_or_paused_jobs} closed/paused`} icon={<Briefcase className="w-4 h-4" />} />
        <KPIStatCard label="Applications" value={kpis.total_applications} icon={<FileText className="w-4 h-4" />} />
        <KPIStatCard label="Active Recruiters" value={kpis.active_recruiters} icon={<Users className="w-4 h-4" />} />
        <KPIStatCard label="Consultant Requests" value={kpis.open_sourcing_requests} icon={<Share2 className="w-4 h-4" />} />
        <KPIStatCard label="Interviews" value={kpis.upcoming_interviews} icon={<Calendar className="w-4 h-4" />} />
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
        <h2 className="text-sm font-semibold text-[#20252D] mb-3">Hiring Pipeline Stages</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {pipeline.map((st) => (
            <div key={st.status_code} className="rounded-md bg-[#F7F8FA] border border-[#E5E7EB] p-3 text-center">
              <div className="text-lg font-bold text-[#20252D]">{st.count}</div>
              <div className="text-[11px] text-[#667085] mt-0.5">{st.status_name}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#20252D]">Recent Job Requirements</h2>
            <Link to="/employer/jobs" className="text-xs font-medium text-[#315C75] hover:underline">View all</Link>
          </div>
          {recentJobs.length === 0 ? (
            <div className="p-6"><EmptyState title="No jobs yet" description="Create your first job requirement." /></div>
          ) : (
            <ul className="divide-y divide-[#E5E7EB] text-xs">
              {recentJobs.map((j) => (
                <li key={j.id} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-[#20252D]">{j.title}</div>
                    <div className="text-[11px] text-[#98A2B3]">
                      {j.reference_code} · {j.application_count} apps · {j.assigned_recruiters} recruiters
                      {j.is_open_to_consultants ? ' · Consultants Open' : ''}
                    </div>
                  </div>
                  <StatusBadge variant={j.job_status === 'OPEN' ? 'success' : 'neutral'}>{j.job_status}</StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#20252D]">Recent Applications (Non-Blocked)</h2>
            <Link to="/employer/applications" className="text-xs font-medium text-[#315C75] hover:underline">Review pipeline</Link>
          </div>
          {recentApplications.length === 0 ? (
            <div className="p-6"><EmptyState title="No applications yet" description="Incoming applications for your organisation appear here." /></div>
          ) : (
            <ul className="divide-y divide-[#E5E7EB] text-xs">
              {recentApplications.map((a) => (
                <li key={a.id} className="px-5 py-3 flex items-center justify-between">
                  <div>
                    <Link to={`/employer/applications/${a.id}`} className="font-medium text-[#315C75] hover:underline">
                      {a.candidate_name}
                    </Link>
                    <div className="text-[11px] text-[#98A2B3]">{a.job_title}</div>
                  </div>
                  <StatusBadge variant="info">{a.status_name}</StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export function EmployerRecruitersPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['employer-recruiters'],
    queryFn: () =>
      apiRequest<{
        data: Array<{
          id: string;
          organisation_id: string;
          recruiter_user_account_id: string;
          display_name: string | null;
          login_email: string;
          valid_from: string;
          valid_to: string | null;
          assigned_jobs_count: number;
          assigned_jobs: Array<{ jobId: string; title: string; referenceCode: string }>;
        }>;
      }>('/employer/recruiters'),
  });

  if (isLoading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;
  const rows = data?.data ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Assigned Recruiters"
        description="Recruiters holding an active effective-dated assignment to your organisation (provisioned by Account Admin)."
      />
      {rows.length === 0 ? (
        <EmptyState
          title="No active recruiters mapped"
          description="Ask your Account Admin to assign a Recruiter seat to this organisation in Account Console → Licence Seats."
          icon={<Users className="w-6 h-6" />}
        />
      ) : (
        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F1F3F5] text-[#667085] border-b border-[#E5E7EB]">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Recruiter</th>
                <th className="text-left px-4 py-2.5 font-medium">Effective Window</th>
                <th className="text-left px-4 py-2.5 font-medium">Assigned Jobs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#20252D]">{r.display_name || r.login_email}</div>
                    <div className="text-[11px] text-[#98A2B3]">{r.login_email}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[#667085]">
                    {new Date(r.valid_from).toLocaleDateString()} → {r.valid_to ? new Date(r.valid_to).toLocaleDateString() : 'Ongoing'}
                  </td>
                  <td className="px-4 py-3">
                    {r.assigned_jobs.length === 0 ? (
                      <span className="text-[#98A2B3]">No jobs assigned yet</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {r.assigned_jobs.map((j) => (
                          <span key={j.jobId} className="px-2 py-0.5 rounded bg-[#315C75]/10 text-[#315C75] text-[11px]">
                            {j.referenceCode} · {j.title}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function EmployerSourcingPage() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [form, setForm] = useState({ jobRequirementId: '', title: '', requestDescription: '', requiredCandidateCount: '3' });
  const [inviteChoice, setInviteChoice] = useState<Record<string, string>>({});

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['employer-sourcing'],
    queryFn: () =>
      apiRequest<{
        data: {
          requests: Array<{
            id: string;
            job_requirement_id: string;
            job_title: string;
            reference_code: string;
            title: string;
            request_description: string | null;
            required_candidate_count: number;
            status_code: string;
            invitations: Array<{ id: string; consultantEmail: string; consultantName: string | null; statusCode: string }>;
          }>;
          eligibleJobs: Array<{ id: string; reference_code: string; title: string }>;
          availableConsultants: Array<{ id: string; display_name: string | null; login_email: string }>;
        };
      }>('/employer/sourcing-requests'),
  });

  const show = (type: 'ok' | 'err', msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 5000);
  };

  const createReq = useMutation({
    mutationFn: () =>
      apiRequest('/employer/sourcing-requests', {
        method: 'POST',
        body: JSON.stringify({
          jobRequirementId: Number(form.jobRequirementId || data?.data.eligibleJobs[0]?.id),
          title: form.title,
          requestDescription: form.requestDescription || undefined,
          requiredCandidateCount: Number(form.requiredCandidateCount || 3),
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employer-sourcing'] });
      setForm({ jobRequirementId: '', title: '', requestDescription: '', requiredCandidateCount: '3' });
      show('ok', 'Consultant sourcing request created.');
    },
    onError: (e: Error) => show('err', e.message),
  });

  const invite = useMutation({
    mutationFn: ({ reqId, consultantUserId }: { reqId: string; consultantUserId: number }) =>
      apiRequest(`/employer/sourcing-requests/${reqId}/invite`, {
        method: 'POST',
        body: JSON.stringify({ consultantUserId }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employer-sourcing'] });
      show('ok', 'Consultant invitation sent (validated openness & block rules).');
    },
    onError: (e: Error) => show('err', e.message),
  });

  if (isLoading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;
  if (!data) return null;

  const { requests, eligibleJobs, availableConsultants } = data.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Consultant Sourcing Requests"
        description="Open sourcing requests strictly for verified OPEN jobs flagged is_open_to_consultants = true, and invite eligible external consultants."
      />

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-md text-xs font-medium border ${
            notice.type === 'ok'
              ? 'bg-[#23845B]/10 border-[#23845B]/30 text-[#23845B]'
              : 'bg-[#C24141]/10 border-[#C24141]/30 text-[#C24141]'
          }`}
        >
          {notice.msg}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createReq.mutate();
        }}
        className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3 text-xs"
      >
        <div className="font-semibold text-sm text-[#20252D]">Create Sourcing Request</div>
        {eligibleJobs.length === 0 ? (
          <p className="text-[#667085]">
            No open jobs with <code className="bg-[#F1F3F5] px-1 rounded">Open to Consultants</code> enabled. Create or update a job first.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={form.jobRequirementId || eligibleJobs[0]?.id || ''}
                onChange={(e) => setForm({ ...form, jobRequirementId: e.target.value })}
                className="px-3 py-2 border border-[#E5E7EB] rounded-md bg-white"
              >
                {eligibleJobs.map((j) => (
                  <option key={j.id} value={j.id}>{j.reference_code} · {j.title}</option>
                ))}
              </select>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Request title (e.g., 3 Senior Backend Engineers)"
                className="px-3 py-2 border border-[#E5E7EB] rounded-md"
              />
              <input
                type="number"
                min={1}
                max={100}
                value={form.requiredCandidateCount}
                onChange={(e) => setForm({ ...form, requiredCandidateCount: e.target.value })}
                placeholder="Candidates needed"
                className="px-3 py-2 border border-[#E5E7EB] rounded-md"
              />
            </div>
            <textarea
              rows={2}
              value={form.requestDescription}
              onChange={(e) => setForm({ ...form, requestDescription: e.target.value })}
              placeholder="Sourcing brief for invited consultants..."
              className="w-full px-3 py-2 border border-[#E5E7EB] rounded-md"
            />
            <button
              type="submit"
              disabled={createReq.isPending}
              className="px-4 py-2 rounded-md bg-[#315C75] text-white font-medium hover:bg-[#274B60] disabled:opacity-50"
            >
              {createReq.isPending ? 'Creating...' : 'Create Sourcing Request'}
            </button>
          </>
        )}
      </form>

      {requests.length === 0 ? (
        <EmptyState title="No sourcing requests yet" description="Create one above to invite external consultants." />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div key={req.id} className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-[#20252D]">{req.title}</div>
                  <div className="text-[#667085]">
                    {req.reference_code} · {req.job_title} · Need {req.required_candidate_count} candidates
                  </div>
                </div>
                <StatusBadge variant={req.status_code === 'OPEN' ? 'success' : 'neutral'}>{req.status_code}</StatusBadge>
              </div>
              {req.request_description && <p className="text-[#667085]">{req.request_description}</p>}

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E5E7EB]">
                <select
                  value={inviteChoice[req.id] || availableConsultants[0]?.id || ''}
                  onChange={(e) => setInviteChoice({ ...inviteChoice, [req.id]: e.target.value })}
                  className="px-3 py-1.5 border border-[#E5E7EB] rounded-md bg-white"
                >
                  {availableConsultants.map((c) => (
                    <option key={c.id} value={c.id}>{c.display_name || c.login_email} ({c.login_email})</option>
                  ))}
                </select>
                <button
                  onClick={() =>
                    invite.mutate({
                      reqId: req.id,
                      consultantUserId: Number(inviteChoice[req.id] || availableConsultants[0]?.id),
                    })
                  }
                  disabled={invite.isPending || availableConsultants.length === 0}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#315C75] text-white font-medium hover:bg-[#274B60] disabled:opacity-50"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Invite Consultant
                </button>
              </div>

              {req.invitations.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <div className="font-medium text-[#667085]">Invitations ({req.invitations.length})</div>
                  <div className="flex flex-wrap gap-2">
                    {req.invitations.map((inv) => (
                      <div key={inv.id} className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-[#E5E7EB] bg-[#F7F8FA]">
                        <span className="text-[#20252D]">{inv.consultantName || inv.consultantEmail}</span>
                        <StatusBadge variant={inv.statusCode === 'ACCEPTED' ? 'success' : inv.statusCode === 'DECLINED' ? 'error' : 'warning'}>
                          {inv.statusCode}
                        </StatusBadge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function EmployerTalentSearchPage() {
  const [searchInput, setSearchInput] = useState('');
  const [appliedQ, setAppliedQ] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['employer-talent-search', appliedQ],
    queryFn: () =>
      apiRequest<{
        data: Array<{
          id: string;
          full_name: string;
          headline: string | null;
          total_experience_yrs: string | null;
          is_open_to_work: boolean;
        }>;
      }>(`/employer/talent-search?q=${encodeURIComponent(appliedQ)}`),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Authorised Candidate Search"
        description="Discover existing registered candidates who are open to work and have not blocked you or your organisation."
      />

      <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-[#315C75]/5 border border-[#315C75]/20 text-xs text-[#20252D]">
        <ShieldCheck className="w-4 h-4 text-[#315C75] shrink-0 mt-0.5" />
        <span>
          <strong>Privacy Policy:</strong> Blocked and non-discoverable candidates are excluded at the database layer via <code className="bg-white px-1 rounded">fn_is_blocked_by_user</code>. Recruiters and Employers cannot register candidate accounts or profiles on a candidate’s behalf.
        </span>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setAppliedQ(searchInput.trim());
        }}
        className="flex gap-2 max-w-md"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#98A2B3] absolute left-3 top-2.5" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name or headline..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
          />
        </div>
        <button type="submit" className="px-4 py-2 rounded-md bg-[#315C75] text-white text-xs font-medium">
          Search
        </button>
      </form>

      {isLoading && <LoadingSkeleton rows={5} />}
      {error && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}
      {data && data.data.length === 0 && (
        <EmptyState title="No discoverable candidates match" description="Try broadening your search keyword." />
      )}
      {data && data.data.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.data.map((c) => (
            <div key={c.id} className="bg-white border border-[#E5E7EB] rounded-lg p-4 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-[#20252D]">{c.full_name}</span>
                <StatusBadge variant="success">Open to Work</StatusBadge>
              </div>
              <div className="text-[#667085]">{c.headline || 'Registered Talentra Candidate'}</div>
              <div className="text-[11px] text-[#98A2B3]">
                Profile #{c.id} · {c.total_experience_yrs ?? 0} yrs experience
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
