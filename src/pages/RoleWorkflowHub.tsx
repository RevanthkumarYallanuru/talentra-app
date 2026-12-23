import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Trash2, Send, Briefcase, Award, CheckCircle2, XCircle, Sliders } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { PageHeader, StatusBadge, LoadingSkeleton, ErrorState, EmptyState } from '../components/ui/primitives';

// 1. ACCOUNT_ADMIN — Licence Seat Allocation (SELECT ... FOR UPDATE)
export function AccountSeatsPage() {
  const qc = useQueryClient();
  const [selectedLicenceId, setSelectedLicenceId] = useState<string>('');
  const [userEmail, setUserEmail] = useState('');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['organisation-seats'],
    queryFn: () =>
      apiRequest<{
        data: {
          licences: Array<{
            id: string;
            licence_code: string;
            max_seats: number;
            max_devices_per_user: number;
            active_seats: number;
          }>;
          seats: Array<{
            id: string;
            licence_id: string;
            licence_code: string;
            login_email: string;
            display_name: string | null;
            status_code: string;
            allocated_from: string;
            released_at: string | null;
            revoked_at: string | null;
          }>;
        };
      }>('/organisation/seats'),
  });

  useEffect(() => {
    if (!selectedLicenceId && data?.data.licences?.[0]?.id) {
      setSelectedLicenceId(String(data.data.licences[0].id));
    }
  }, [data, selectedLicenceId]);

  const allocate = useMutation({
    mutationFn: () =>
      apiRequest('/organisation/seats', {
        method: 'POST',
        body: JSON.stringify({ licenceId: Number(selectedLicenceId), userEmail: userEmail.trim() }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['organisation-seats'] });
      setUserEmail('');
      setNotice({ kind: 'ok', text: 'Seat allocated successfully.' });
    },
    onError: (e: Error) => setNotice({ kind: 'err', text: e.message }),
  });

  const release = useMutation({
    mutationFn: (id: string) => apiRequest(`/organisation/seats/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['organisation-seats'] });
      setNotice({ kind: 'ok', text: 'Seat released.' });
    },
    onError: (e: Error) => setNotice({ kind: 'err', text: e.message }),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  const licences = data?.data.licences ?? [];
  const seats = data?.data.seats ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Seats & Licences"
        description="Assign and release account seats within your licensed max_seats limit (enforced with row-level locking)."
      />

      {notice && (
        <div className={`px-4 py-2 rounded-md text-xs font-medium border ${notice.kind === 'ok' ? 'bg-[#23845B]/10 border-[#23845B]/30 text-[#23845B]' : 'bg-[#C24141]/10 border-[#C24141]/30 text-[#C24141]'}`}>
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {licences.map((lic) => (
          <div key={lic.id} className="bg-white border border-[#E5E7EB] rounded-lg p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-[#315C75]">{lic.licence_code}</span>
              <KeyRound className="w-4 h-4 text-[#667085]" />
            </div>
            <div className="text-2xl font-semibold text-[#20252D]">
              {lic.active_seats} <span className="text-sm font-normal text-[#667085]">/ {lic.max_seats} seats used</span>
            </div>
            <div className="text-[11px] text-[#667085]">Max {lic.max_devices_per_user} device(s) per user</div>
          </div>
        ))}
      </div>

      {licences.length > 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            allocate.mutate();
          }}
          className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-wrap items-end gap-3"
        >
          <div>
            <label className="block text-xs font-medium text-[#20252D] mb-1">Licence</label>
            <select
              value={selectedLicenceId}
              onChange={(e) => setSelectedLicenceId(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
            >
              {licences.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.licence_code} ({l.active_seats}/{l.max_seats})
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[220px]">
            <label className="block text-xs font-medium text-[#20252D] mb-1">User Email</label>
            <input
              type="email"
              required
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              placeholder="employer@talentra.dev"
              className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-md"
            />
          </div>
          <button
            type="submit"
            disabled={allocate.isPending}
            className="px-4 py-2 rounded-md bg-[#315C75] hover:bg-[#274B60] text-white text-xs font-medium disabled:opacity-60"
          >
            {allocate.isPending ? 'Allocating...' : 'Allocate Seat'}
          </button>
        </form>
      )}

      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5E7EB]">
          <h2 className="text-sm font-semibold text-[#20252D]">Seat Allocations</h2>
        </div>
        {seats.length === 0 ? (
          <EmptyState title="No seats allocated yet" description="Assign a seat above to grant licensed workspace access." icon={<KeyRound className="w-7 h-7" />} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F1F3F5] text-[#667085] border-b border-[#E5E7EB]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium">User</th>
                  <th className="text-left px-4 py-2.5 font-medium">Licence</th>
                  <th className="text-left px-4 py-2.5 font-medium">Status</th>
                  <th className="text-left px-4 py-2.5 font-medium">Allocated</th>
                  <th className="text-right px-4 py-2.5 font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {seats.map((s) => {
                  const isActive = !s.released_at && !s.revoked_at;
                  return (
                    <tr key={s.id} className="hover:bg-[#F7F8FA]">
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#20252D]">{s.display_name || s.login_email}</div>
                        <div className="text-[11px] text-[#667085]">{s.login_email}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[#667085]">{s.licence_code}</td>
                      <td className="px-4 py-3">
                        <StatusBadge variant={isActive ? 'success' : 'neutral'}>{s.status_code}</StatusBadge>
                      </td>
                      <td className="px-4 py-3 font-mono text-[#667085]">
                        {new Date(s.allocated_from).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isActive && (
                          <button
                            onClick={() => release.mutate(s.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#E5E7EB] text-[#C24141] hover:bg-[#C24141]/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Release
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// 2. EMPLOYER — Sourcing Requests & Consultant Invitations (Rule 3)
export function EmployerSourcingPage() {
  const qc = useQueryClient();
  const [jobId, setJobId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requiredCount, setRequiredCount] = useState('3');
  const [consultantEmail, setConsultantEmail] = useState('consultant@talentra.dev');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['employer-sourcing'],
    queryFn: () =>
      apiRequest<{
        data: {
          sourcingRequests: Array<{
            id: string;
            title: string;
            job_title: string;
            status_code: string;
            required_candidate_count: number;
            invitation_count: number;
            invitation_statuses: string | null;
            requested_at: string;
          }>;
          jobs: Array<{
            id: string;
            reference_code: string;
            title: string;
            is_open_to_consultants: boolean;
          }>;
        };
      }>('/employer/sourcing-requests'),
  });

  useEffect(() => {
    if (!jobId && data?.data.jobs?.length) {
      const openJob = data.data.jobs.find((j) => j.is_open_to_consultants) || data.data.jobs[0];
      setJobId(String(openJob.id));
    }
  }, [data, jobId]);

  const createSr = useMutation({
    mutationFn: () =>
      apiRequest('/employer/sourcing-requests', {
        method: 'POST',
        body: JSON.stringify({
          jobRequirementId: Number(jobId),
          title: title.trim(),
          description: description.trim() || undefined,
          requiredCandidateCount: Number(requiredCount) || 3,
          consultantEmail: consultantEmail.trim() || undefined,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employer-sourcing'] });
      setTitle('');
      setDescription('');
      setNotice({ kind: 'ok', text: 'Sourcing request created and consultant invitation dispatched.' });
    },
    onError: (e: Error) => setNotice({ kind: 'err', text: e.message }),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  const jobs = data?.data.jobs ?? [];
  const srs = data?.data.sourcingRequests ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sourcing & Consultants"
        description="Create sourcing briefs and invite external consultants strictly on jobs marked Open to Consultants (Rule 3)."
      />

      {notice && (
        <div className={`px-4 py-2 rounded-md text-xs font-medium border ${notice.kind === 'ok' ? 'bg-[#23845B]/10 border-[#23845B]/30 text-[#23845B]' : 'bg-[#C24141]/10 border-[#C24141]/30 text-[#C24141]'}`}>
          {notice.text}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createSr.mutate();
        }}
        className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-[#20252D]">New Sourcing Request & Consultant Invite</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#20252D] mb-1">Job Requirement</label>
            <select
              required
              value={jobId}
              onChange={(e) => setJobId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.is_open_to_consultants ? '✓ [OPEN] ' : '✗ [CLOSED] '}
                  {j.title} ({j.reference_code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#20252D] mb-1">Brief Title</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Senior Backend Engineers — Q1 Sprint"
              className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#20252D] mb-1">Invite Consultant (Email, optional)</label>
            <input
              type="email"
              value={consultantEmail}
              onChange={(e) => setConsultantEmail(e.target.value)}
              placeholder="consultant@talentra.dev"
              className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#20252D] mb-1">Target Candidates</label>
            <input
              type="number"
              min={1}
              max={100}
              value={requiredCount}
              onChange={(e) => setRequiredCount(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-md"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#20252D] mb-1">Notes / Criteria</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Must-have skills, fee expectations, deadline..."
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-md"
          />
        </div>
        <button
          type="submit"
          disabled={createSr.isPending || !jobId}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#315C75] hover:bg-[#274B60] text-white text-xs font-medium disabled:opacity-60"
        >
          <Send className="w-3.5 h-3.5" /> {createSr.isPending ? 'Creating...' : 'Create Sourcing Request'}
        </button>
      </form>

      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E5E7EB]">
          <h2 className="text-sm font-semibold text-[#20252D]">Active Sourcing Requests</h2>
        </div>
        {srs.length === 0 ? (
          <EmptyState title="No sourcing requests yet" description="Create a brief above on a job marked Open to Consultants." icon={<Briefcase className="w-7 h-7" />} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F1F3F5] text-[#667085] border-b border-[#E5E7EB]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium">Brief</th>
                  <th className="text-left px-4 py-2.5 font-medium">Job</th>
                  <th className="text-left px-4 py-2.5 font-medium">Status</th>
                  <th className="text-right px-4 py-2.5 font-medium">Invites</th>
                  <th className="text-left px-4 py-2.5 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {srs.map((sr) => (
                  <tr key={sr.id} className="hover:bg-[#F7F8FA]">
                    <td className="px-4 py-3 font-medium text-[#20252D]">{sr.title}</td>
                    <td className="px-4 py-3 text-[#667085]">{sr.job_title}</td>
                    <td className="px-4 py-3"><StatusBadge variant="info">{sr.status_code}</StatusBadge></td>
                    <td className="px-4 py-3 text-right font-mono text-[#20252D]">
                      {sr.invitation_count} {sr.invitation_statuses ? `(${sr.invitation_statuses})` : ''}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#667085]">
                      {new Date(sr.requested_at).toLocaleDateString()}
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

// 3. CANDIDATE — My Job Offers
export function CandidateOffersPage() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['candidate-offers'],
    queryFn: () =>
      apiRequest<{
        rows: Array<{
          id: string;
          job_application_id: string;
          offered_salary: string;
          offer_date: string;
          expiry_date: string;
          proposed_join_date: string | null;
          status_code: string;
          status_name: string;
          job_title: string;
          organisation_name: string;
        }>;
      }>('/candidate/offers'),
  });

  const respond = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'ACCEPTED' | 'DECLINED' }) =>
      apiRequest(`/candidate/offers/${id}/respond`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      }),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['candidate-offers'] });
      qc.invalidateQueries({ queryKey: ['applications'] });
      setNotice({ kind: 'ok', text: `Offer ${vars.decision.toLowerCase()}.` });
    },
    onError: (e: Error) => setNotice({ kind: 'err', text: e.message }),
  });

  if (isLoading) return <LoadingSkeleton rows={5} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  const rows = data?.rows ?? [];

  return (
    <div className="space-y-6">
      <PageHeader title="My Job Offers" description="Review formal employment offers and accept or decline directly." />

      {notice && (
        <div className={`px-4 py-2 rounded-md text-xs font-medium border ${notice.kind === 'ok' ? 'bg-[#23845B]/10 border-[#23845B]/30 text-[#23845B]' : 'bg-[#C24141]/10 border-[#C24141]/30 text-[#C24141]'}`}>
          {notice.text}
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState title="No job offers yet" description="When employers extend an offer on one of your applications, it will appear here." icon={<Award className="w-7 h-7" />} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rows.map((o) => (
            <div key={o.id} className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[#20252D]">{o.job_title}</div>
                  <div className="text-xs text-[#667085]">{o.organisation_name}</div>
                </div>
                <StatusBadge variant={o.status_code === 'ACCEPTED' ? 'success' : o.status_code === 'DECLINED' ? 'error' : 'info'}>
                  {o.status_name}
                </StatusBadge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-[#F1F3F5]">
                <div>
                  <span className="text-[#667085]">Offered Salary:</span>{' '}
                  <span className="font-mono font-semibold text-[#20252D]">${Number(o.offered_salary).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-[#667085]">Expires:</span>{' '}
                  <span className="font-mono text-[#20252D]">{new Date(o.expiry_date).toLocaleDateString()}</span>
                </div>
                {o.proposed_join_date && (
                  <div className="col-span-2">
                    <span className="text-[#667085]">Proposed Join Date:</span>{' '}
                    <span className="font-mono text-[#20252D]">{new Date(o.proposed_join_date).toLocaleDateString()}</span>
                  </div>
                )}
              </div>
              {o.status_code === 'EXTENDED' && (
                <div className="flex items-center gap-2 pt-2">
                  <button
                    disabled={respond.isPending}
                    onClick={() => respond.mutate({ id: o.id, decision: 'ACCEPTED' })}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#23845B] hover:bg-[#1E704D] text-white text-xs font-medium"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accept Offer
                  </button>
                  <button
                    disabled={respond.isPending}
                    onClick={() => respond.mutate({ id: o.id, decision: 'DECLINED' })}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#C24141]/30 text-[#C24141] hover:bg-[#C24141]/10 text-xs font-medium"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Decline
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// 4. CONSULTANT — Openness Profile (Rule 3)
export function ConsultantOpennessPage() {
  const qc = useQueryClient();
  const [statusId, setStatusId] = useState<string>('1');
  const [minimumFee, setMinimumFee] = useState<string>('');
  const [maxActive, setMaxActive] = useState<string>('10');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['consultant-openness'],
    queryFn: () =>
      apiRequest<{
        data: {
          openness: {
            consultant_openness_status_id: string;
            status_code: string;
            minimum_fee: string | null;
            max_active_requests: number | null;
          } | null;
          statuses: Array<{ id: string; code: string; name: string }>;
        };
      }>('/consultant/openness'),
  });

  useEffect(() => {
    const o = data?.data.openness;
    if (o) {
      setStatusId(String(o.consultant_openness_status_id));
      setMinimumFee(o.minimum_fee ? String(Number(o.minimum_fee)) : '');
      setMaxActive(o.max_active_requests ? String(o.max_active_requests) : '');
    }
  }, [data]);

  const save = useMutation({
    mutationFn: () =>
      apiRequest('/consultant/openness', {
        method: 'PUT',
        body: JSON.stringify({
          statusId: Number(statusId),
          minimumFee: minimumFee ? Number(minimumFee) : null,
          maxActiveRequests: maxActive ? Number(maxActive) : null,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['consultant-openness'] });
      setNotice({ kind: 'ok', text: 'Openness profile updated.' });
    },
    onError: (e: Error) => setNotice({ kind: 'err', text: e.message }),
  });

  if (isLoading) return <LoadingSkeleton rows={4} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Consultant Openness Profile"
        description="Control whether employers can invite you to new sourcing briefs, along with minimum fee and capacity (Rule 3)."
      />

      {notice && (
        <div className={`px-4 py-2 rounded-md text-xs font-medium border ${notice.kind === 'ok' ? 'bg-[#23845B]/10 border-[#23845B]/30 text-[#23845B]' : 'bg-[#C24141]/10 border-[#C24141]/30 text-[#C24141]'}`}>
          {notice.text}
        </div>
      )}

      <form
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault();
          save.mutate();
        }}
        className="bg-white border border-[#E5E7EB] rounded-lg p-6 max-w-lg space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-[#20252D]">
          <Sliders className="w-4 h-4 text-[#315C75]" /> Invitation Preferences
        </div>
        <div>
          <label className="block text-xs font-medium text-[#20252D] mb-1">Openness Status</label>
          <select
            value={statusId}
            onChange={(e) => setStatusId(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
          >
            {(data?.data.statuses || []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#20252D] mb-1">Minimum Fee (USD)</label>
          <input
            type="number"
            min={1}
            value={minimumFee}
            onChange={(e) => setMinimumFee(e.target.value)}
            placeholder="500"
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#20252D] mb-1">Max Active Requests</label>
          <input
            type="number"
            min={1}
            max={100}
            value={maxActive}
            onChange={(e) => setMaxActive(e.target.value)}
            placeholder="10"
            className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-md"
          />
        </div>
        <button
          type="submit"
          disabled={save.isPending}
          className="px-4 py-2 rounded-md bg-[#315C75] hover:bg-[#274B60] text-white text-xs font-medium disabled:opacity-60"
        >
          {save.isPending ? 'Saving...' : 'Save Preferences'}
        </button>
      </form>
    </div>
  );
}
