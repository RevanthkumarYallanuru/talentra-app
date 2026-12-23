import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Briefcase, FileText, Calendar, Search, CheckCircle2, XCircle, Plus, UserPlus, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import { useAuth } from '../context/AuthContext';
import { PageHeader, StatusBadge, LoadingSkeleton, ErrorState, EmptyState, PaginationBar, FormField } from '../components/ui/primitives';

interface AssignedRecruiter {
  id: number | string;
  name: string;
  email: string;
}

interface OrgRecruiterOption {
  recruiter_user_account_id: number | string;
  login_email: string;
  display_name: string | null;
  assigned_jobs_count: number;
}

interface JobRow {
  id: string;
  reference_code: string;
  title: string;
  organisation_name: string;
  job_status: string;
  min_salary: string | null;
  max_salary: string | null;
  is_open_to_consultants?: boolean;
  published_at: string | null;
  assigned_recruiters?: AssignedRecruiter[];
}

export function JobsListPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const canCreate = user?.roleCode === 'EMPLOYER' || user?.roleCode === 'ACCOUNT_ADMIN' || user?.roleCode === 'SYSTEM_ADMIN';
  const canManageStatus = canCreate || user?.roleCode === 'RECRUITER';

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [consultantFilter, setConsultantFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [assignJob, setAssignJob] = useState<JobRow | null>(null);
  const [recEmail, setRecEmail] = useState('');
  const [assignError, setAssignError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    minSalary: '',
    maxSalary: '',
    minExperienceYears: '0',
    maxExperienceYears: '5',
    isOpenToConsultants: true,
    publishNow: true,
  });

  const showNotice = (type: 'ok' | 'err', msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 5000);
  };

  const hasFilters = Boolean(search.trim() || statusFilter || consultantFilter || sortBy !== 'newest');
  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setConsultantFilter('');
    setSortBy('newest');
    setPage(1);
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['jobs', debouncedSearch, statusFilter, consultantFilter, sortBy, page],
    queryFn: () => {
      const qs = new URLSearchParams({ limit: '25', page: String(page), sort: sortBy });
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim());
      if (statusFilter) qs.set('status', statusFilter);
      if (consultantFilter) qs.set('openToConsultants', consultantFilter);
      return apiRequest<{
        data: JobRow[];
        pagination: { page: number; totalCount: number; totalPages: number; hasPrev: boolean; hasMore: boolean };
      }>(`/jobs?${qs.toString()}`);
    },
  });

  const { data: orgRecruitersData } = useQuery({
    queryKey: ['org-recruiters-picker'],
    queryFn: () => apiRequest<{ data: OrgRecruiterOption[] }>('/organisation/recruiters'),
    enabled: canCreate && Boolean(assignJob),
  });

  const createJob = useMutation({
    mutationFn: () =>
      apiRequest('/jobs', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          minSalary: form.minSalary ? Number(form.minSalary) : null,
          maxSalary: form.maxSalary ? Number(form.maxSalary) : null,
          minExperienceYears: form.minExperienceYears ? Number(form.minExperienceYears) : null,
          maxExperienceYears: form.maxExperienceYears ? Number(form.maxExperienceYears) : null,
          isOpenToConsultants: form.isOpenToConsultants,
          publishNow: form.publishNow,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['jobs'] });
      setShowModal(false);
      setForm({ title: '', description: '', minSalary: '', maxSalary: '', minExperienceYears: '0', maxExperienceYears: '5', isOpenToConsultants: true, publishNow: true });
      showNotice('ok', 'Job posted successfully.');
    },
  });

  const setJobStatus = useMutation({
    mutationFn: ({ id, statusCode }: { id: string; statusCode: 'OPEN' | 'PAUSED' | 'CLOSED' }) =>
      apiRequest(`/jobs/${id}/status`, { method: 'PATCH', body: JSON.stringify({ statusCode }) }),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['jobs'] });
      showNotice('ok', `Job status updated to ${vars.statusCode}.`);
    },
    onError: (e: Error) => showNotice('err', e.message || 'Unable to update job status.'),
  });

  const assignRecruiter = useMutation({
    mutationFn: ({ id, email }: { id: string; email: string }) =>
      apiRequest<{ ok: boolean; data?: { recruiterEmail: string; recruiterName: string } }>(`/jobs/${id}/recruiters`, {
        method: 'POST',
        body: JSON.stringify({ recruiterEmail: email }),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['jobs'] });
      qc.invalidateQueries({ queryKey: ['org-recruiters-picker'] });
      const who = res?.data?.recruiterEmail || recEmail.trim();
      const jobTitle = assignJob?.title || 'job';
      setAssignJob(null);
      setRecEmail('');
      setAssignError(null);
      showNotice('ok', `Assigned ${who} to "${jobTitle}".`);
    },
    onError: (e: Error) => {
      setAssignError(e.message || 'Failed to assign recruiter.');
    },
  });

  const unassignRecruiter = useMutation({
    mutationFn: ({ jobId, recruiterUserId }: { jobId: string; recruiterUserId: string | number }) =>
      apiRequest(`/jobs/${jobId}/recruiters/${recruiterUserId}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['jobs'] });
      qc.invalidateQueries({ queryKey: ['org-recruiters-picker'] });
      showNotice('ok', 'Recruiter unassigned from job.');
    },
    onError: (e: Error) => showNotice('err', e.message || 'Unable to remove recruiter.'),
  });

  const openAssignModal = (job: JobRow) => {
    setAssignJob(job);
    setRecEmail('');
    setAssignError(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Job Requirements"
        description="Manage and publish job openings for your organisation."
        actions={
          canCreate ? (
            <button
              onClick={() => setShowModal((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#315C75] text-white text-xs font-medium hover:bg-[#274B60]"
            >
              <Plus className="w-3.5 h-3.5" /> Post New Job
            </button>
          ) : undefined
        }
      />

      {notice && (
        <div
          className={`flex items-center justify-between px-4 py-2.5 rounded-md text-xs font-medium border ${
            notice.type === 'ok'
              ? 'bg-[#23845B]/10 border-[#23845B]/25 text-[#23845B]'
              : 'bg-[#C24141]/10 border-[#C24141]/25 text-[#C24141]'
          }`}
        >
          <span>{notice.msg}</span>
          <button onClick={() => setNotice(null)} aria-label="Dismiss notice" className="opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {showModal && (() => {
        const titleTrimmed = form.title.trim();
        const descLen = form.description.trim().length;
        const minSal = form.minSalary === '' ? null : Number(form.minSalary);
        const maxSal = form.maxSalary === '' ? null : Number(form.maxSalary);
        const minExp = form.minExperienceYears === '' ? null : Number(form.minExperienceYears);
        const maxExp = form.maxExperienceYears === '' ? null : Number(form.maxExperienceYears);
        const invalidSalaryRange = minSal !== null && maxSal !== null && maxSal < minSal;
        const invalidExpRange = minExp !== null && maxExp !== null && maxExp < minExp;
        const negativeVal =
          (minSal !== null && minSal < 0) ||
          (maxSal !== null && maxSal < 0) ||
          (minExp !== null && minExp < 0) ||
          (maxExp !== null && maxExp < 0);
        const canSubmit = titleTrimmed.length > 0 && descLen >= 10 && !invalidSalaryRange && !invalidExpRange && !negativeVal && !createJob.isPending;

        let validationHint = '';
        if (!titleTrimmed && descLen < 10) validationHint = 'Enter a job title and at least 10 characters in the description to continue.';
        else if (!titleTrimmed) validationHint = 'Enter a job title to continue.';
        else if (descLen < 10) validationHint = `Add ${10 - descLen} more character${10 - descLen === 1 ? '' : 's'} to the job description.`;
        else if (negativeVal) validationHint = 'Salary and experience values cannot be negative.';
        else if (invalidSalaryRange) validationHint = 'Maximum salary cannot be less than minimum salary.';
        else if (invalidExpRange) validationHint = 'Maximum experience cannot be less than minimum experience.';

        return (
          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4 text-xs">
            <div className="border-b border-[#F1F3F5] pb-3">
              <div className="font-semibold text-sm text-[#20252D]">Post a New Job</div>
              <p className="text-[11px] text-[#667085] mt-0.5">Fill in the required fields marked with <span className="text-[#C24141]">*</span> to create a job opening.</p>
            </div>
            {createJob.isError && <div className="px-3 py-2 rounded-md bg-[#C24141]/10 text-[#C24141] border border-[#C24141]/20">{(createJob.error as Error).message}</div>}

            <FormField label="Job Title" htmlFor="job-title" required>
              <input
                id="job-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Senior React Developer"
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-md text-[#20252D] focus:outline-none focus:border-[#315C75]"
              />
            </FormField>

            <FormField
              label="Job Description"
              htmlFor="job-description"
              required
              hint="Describe key responsibilities, required skills, and team context."
              rightLabel={
                <span className={`text-[11px] font-medium tabular-nums ${descLen >= 10 ? 'text-[#23845B]' : 'text-[#B7791F]'}`}>
                  {descLen} / 10 min characters
                </span>
              }
            >
              <textarea
                id="job-description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={4}
                placeholder="Job description, responsibilities, and requirements..."
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-md text-[#20252D] focus:outline-none focus:border-[#315C75]"
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <FormField label="Minimum Salary (USD / year)" htmlFor="job-min-salary" hint="Optional">
                <input
                  id="job-min-salary"
                  type="number"
                  min={0}
                  value={form.minSalary}
                  onChange={(e) => setForm({ ...form, minSalary: e.target.value })}
                  placeholder="e.g., 80000"
                  className="w-full px-3 py-2 border border-[#E5E7EB] rounded-md text-[#20252D] focus:outline-none focus:border-[#315C75]"
                />
              </FormField>
              <FormField
                label="Maximum Salary (USD / year)"
                htmlFor="job-max-salary"
                hint="Optional"
                error={invalidSalaryRange ? 'Must be ≥ min salary' : undefined}
              >
                <input
                  id="job-max-salary"
                  type="number"
                  min={0}
                  value={form.maxSalary}
                  onChange={(e) => setForm({ ...form, maxSalary: e.target.value })}
                  placeholder="e.g., 120000"
                  className="w-full px-3 py-2 border border-[#E5E7EB] rounded-md text-[#20252D] focus:outline-none focus:border-[#315C75]"
                />
              </FormField>
              <FormField label="Min Experience (Years)" htmlFor="job-min-exp" hint="Enter 0 for freshers">
                <input
                  id="job-min-exp"
                  type="number"
                  min={0}
                  value={form.minExperienceYears}
                  onChange={(e) => setForm({ ...form, minExperienceYears: e.target.value })}
                  placeholder="0"
                  className="w-full px-3 py-2 border border-[#E5E7EB] rounded-md text-[#20252D] focus:outline-none focus:border-[#315C75]"
                />
              </FormField>
              <FormField
                label="Max Experience (Years)"
                htmlFor="job-max-exp"
                hint="Upper experience range"
                error={invalidExpRange ? 'Must be ≥ min years' : undefined}
              >
                <input
                  id="job-max-exp"
                  type="number"
                  min={0}
                  value={form.maxExperienceYears}
                  onChange={(e) => setForm({ ...form, maxExperienceYears: e.target.value })}
                  placeholder="5"
                  className="w-full px-3 py-2 border border-[#E5E7EB] rounded-md text-[#20252D] focus:outline-none focus:border-[#315C75]"
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="flex items-start gap-2.5 p-3 rounded-md border border-[#E5E7EB] bg-[#F7F8FA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isOpenToConsultants}
                  onChange={(e) => setForm({ ...form, isOpenToConsultants: e.target.checked })}
                  className="mt-0.5"
                />
                <span>
                  <span className="block font-medium text-[#20252D]">Open to Consultants</span>
                  <span className="block text-[11px] text-[#667085]">Allow external consultants to source candidates for this role.</span>
                </span>
              </label>
              <label className="flex items-start gap-2.5 p-3 rounded-md border border-[#E5E7EB] bg-[#F7F8FA] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.publishNow}
                  onChange={(e) => setForm({ ...form, publishNow: e.target.checked })}
                  className="mt-0.5"
                />
                <span>
                  <span className="block font-medium text-[#20252D]">Publish immediately</span>
                  <span className="block text-[11px] text-[#667085]">List this job on the public portal right away (uncheck to save as Draft).</span>
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => createJob.mutate()}
                disabled={!canSubmit}
                className="px-4 py-2 rounded-md bg-[#315C75] text-white font-medium hover:bg-[#274B60] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {createJob.isPending ? 'Posting...' : form.publishNow ? 'Publish Job' : 'Save Draft'}
              </button>
              <button onClick={() => setShowModal(false)} className="px-4 py-2 rounded-md border border-[#E5E7EB] hover:bg-[#F7F8FA]">
                Cancel
              </button>
              {validationHint && <span className="text-[11px] text-[#B7791F]">{validationHint}</span>}
            </div>
          </div>
        );
      })()}

      {/* Polished Assign Recruiter Modal */}
      {assignJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="assign-rec-title">
          <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-xl w-full max-w-md p-5 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-2 border-b border-[#F1F3F5] pb-3">
              <div>
                <h2 id="assign-rec-title" className="text-sm font-semibold text-[#20252D] flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4 text-[#315C75]" /> Assign Recruiter
                </h2>
                <p className="text-[11px] text-[#667085] mt-0.5">
                  <span className="font-medium text-[#20252D]">{assignJob.title}</span>{' '}
                  <span className="font-mono text-[#98A2B3]">({assignJob.reference_code})</span>
                </p>
              </div>
              <button onClick={() => setAssignJob(null)} aria-label="Close modal" className="p-1 rounded hover:bg-[#F1F3F5] text-[#667085]">
                <X className="w-4 h-4" />
              </button>
            </div>

            {assignError && (
              <div className="px-3 py-2 rounded-md bg-[#C24141]/10 border border-[#C24141]/25 text-[#C24141]">
                {assignError}
              </div>
            )}

            {(orgRecruitersData?.data || []).length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-[#344054]">Active Recruiters in Your Organisation</div>
                <div className="flex flex-wrap gap-1.5">
                  {(orgRecruitersData?.data || []).map((r) => {
                    const alreadyAssigned = (assignJob.assigned_recruiters || []).some(
                      (ar) => ar.email.toLowerCase() === r.login_email.toLowerCase()
                    );
                    const selected = recEmail.trim().toLowerCase() === r.login_email.toLowerCase();
                    return (
                      <button
                        key={String(r.recruiter_user_account_id)}
                        type="button"
                        disabled={alreadyAssigned}
                        onClick={() => {
                          setRecEmail(r.login_email);
                          setAssignError(null);
                        }}
                        className={`px-2.5 py-1.5 rounded-md border text-left transition-colors ${
                          alreadyAssigned
                            ? 'bg-[#F7F8FA] border-[#E5E7EB] text-[#98A2B3] cursor-not-allowed'
                            : selected
                              ? 'bg-[#315C75]/10 border-[#315C75] text-[#315C75]'
                              : 'bg-white border-[#E5E7EB] text-[#20252D] hover:border-[#315C75]'
                        }`}
                      >
                        <div className="font-medium leading-tight">
                          {r.display_name || r.login_email}
                          {alreadyAssigned && <span className="ml-1 text-[10px]">(Assigned)</span>}
                        </div>
                        <div className="text-[10px] text-[#667085]">{r.login_email} · {r.assigned_jobs_count} jobs</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!recEmail.trim().includes('@')) {
                  setAssignError('Please enter a valid recruiter email address.');
                  return;
                }
                setAssignError(null);
                assignRecruiter.mutate({ id: assignJob.id, email: recEmail.trim() });
              }}
              className="space-y-3"
            >
              <FormField label="Recruiter Email" htmlFor="modal-rec-email" required hint="Must be an active recruiter in your organisation.">
                <input
                  id="modal-rec-email"
                  type="email"
                  autoFocus
                  value={recEmail}
                  onChange={(e) => {
                    setRecEmail(e.target.value);
                    if (assignError) setAssignError(null);
                  }}
                  placeholder="recruiter@company.com"
                  className="w-full px-3 py-2 border border-[#E5E7EB] rounded-md text-[#20252D] focus:outline-none focus:border-[#315C75]"
                />
              </FormField>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1F3F5]">
                <button type="button" onClick={() => setAssignJob(null)} className="px-3.5 py-2 rounded-md border border-[#E5E7EB] hover:bg-[#F7F8FA]">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!recEmail.trim().includes('@') || assignRecruiter.isPending}
                  className="px-4 py-2 rounded-md bg-[#315C75] text-white font-medium hover:bg-[#274B60] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {assignRecruiter.isPending ? 'Assigning...' : 'Assign Recruiter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Search, Filter & Sort Bar */}
      <div className="flex flex-wrap items-end gap-3 bg-white border border-[#E5E7EB] rounded-lg p-3.5">
        <FormField label="Search" htmlFor="jobs-search" className="flex-1 min-w-[220px]">
          <div className="relative">
            <Search className="w-4 h-4 text-[#98A2B3] absolute left-3 top-2.5" />
            <input
              id="jobs-search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, reference code, or organisation..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md focus:outline-none focus:border-[#315C75]"
            />
          </div>
        </FormField>
        <FormField label="Status" htmlFor="jobs-status">
          <select
            id="jobs-status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
          >
            <option value="">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="PAUSED">Paused</option>
            <option value="CLOSED">Closed</option>
            <option value="FILLED">Filled</option>
          </select>
        </FormField>
        <FormField label="Consultants" htmlFor="jobs-consultants">
          <select
            id="jobs-consultants"
            value={consultantFilter}
            onChange={(e) => {
              setConsultantFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
          >
            <option value="">All jobs</option>
            <option value="true">Open to Consultants</option>
            <option value="false">Internal Only</option>
          </select>
        </FormField>
        <FormField label="Sort By" htmlFor="jobs-sort">
          <select
            id="jobs-sort"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="salary_desc">Highest Salary</option>
            <option value="salary_asc">Lowest Salary</option>
            <option value="title_asc">Title A–Z</option>
          </select>
        </FormField>
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="px-3 py-2 text-xs font-medium text-[#667085] border border-[#E5E7EB] rounded-md hover:bg-[#F7F8FA]"
          >
            Clear Filters
          </button>
        )}
      </div>

      {isLoading && <LoadingSkeleton rows={5} />}
      {error && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}
      {data && data.data.length === 0 && (
        <EmptyState title="No jobs found" description="No authorized job requisitions match your current filter." icon={<Briefcase className="w-7 h-7" />} />
      )}
      {data && data.data.length > 0 && (
        <>
        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F1F3F5] text-[#667085] border-b border-[#E5E7EB]">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Reference</th>
                <th className="text-left px-4 py-2.5 font-medium">Title</th>
                <th className="text-left px-4 py-2.5 font-medium">Organisation</th>
                <th className="text-left px-4 py-2.5 font-medium">Salary Range</th>
                <th className="text-left px-4 py-2.5 font-medium">Assigned Recruiters</th>
                <th className="text-left px-4 py-2.5 font-medium">Status</th>
                {canManageStatus && <th className="text-right px-4 py-2.5 font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {data.data.map((j) => {
                const salaryLabel =
                  j.min_salary || j.max_salary
                    ? `${j.min_salary ? `$${Number(j.min_salary).toLocaleString()}` : '—'} – ${j.max_salary ? `$${Number(j.max_salary).toLocaleString()}` : '—'}`
                    : '—';
                const recruiters = j.assigned_recruiters || [];
                return (
                <tr key={j.id} className="hover:bg-[#F7F8FA]">
                  <td className="px-4 py-3 font-mono text-[#667085] whitespace-nowrap">{j.reference_code}</td>
                  <td className="px-4 py-3 font-medium text-[#20252D]">
                    <Link to={`/jobs/${j.id}`} className="hover:text-[#315C75] hover:underline">{j.title}</Link>
                    {j.is_open_to_consultants && (
                      <div className="text-[10px] text-[#527F83] font-normal mt-0.5">Open to consultants</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[#667085]">{j.organisation_name}</td>
                  <td className="px-4 py-3 text-[#667085] tabular-nums whitespace-nowrap">{salaryLabel}</td>
                  <td className="px-4 py-3">
                    {recruiters.length === 0 ? (
                      <span className="text-[#98A2B3] italic">Unassigned</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {recruiters.map((r) => (
                          <span
                            key={String(r.id)}
                            title={r.email}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#315C75]/10 text-[#315C75] text-[11px] font-medium"
                          >
                            {r.name}
                            {canCreate && (
                              <button
                                onClick={() => unassignRecruiter.mutate({ jobId: j.id, recruiterUserId: r.id })}
                                aria-label={`Unassign ${r.name}`}
                                className="hover:text-[#C24141]"
                              >
                                ×
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge variant={j.job_status === 'OPEN' ? 'success' : j.job_status === 'PAUSED' ? 'warning' : 'neutral'}>{j.job_status}</StatusBadge>
                  </td>
                  {canManageStatus && (
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2.5">
                        {canCreate && (
                          <button
                            onClick={() => openAssignModal(j)}
                            className="inline-flex items-center gap-1 text-[#315C75] hover:underline font-medium"
                          >
                            <UserPlus className="w-3.5 h-3.5" /> Assign
                          </button>
                        )}
                        {j.job_status === 'OPEN' ? (
                          <button onClick={() => setJobStatus.mutate({ id: j.id, statusCode: 'CLOSED' })} className="text-[#C24141] hover:underline font-medium">Close</button>
                        ) : (
                          <button onClick={() => setJobStatus.mutate({ id: j.id, statusCode: 'OPEN' })} className="text-[#23845B] hover:underline font-medium">Reopen</button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <PaginationBar
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          totalCount={data.pagination.totalCount}
          hasPrev={data.pagination.hasPrev}
          hasMore={data.pagination.hasMore}
          onPrev={() => setPage((p) => Math.max(1, p - 1))}
          onNext={() => setPage((p) => p + 1)}
        />
        </>
      )}
    </div>
  );
}

interface AppRow {
  id: string;
  job_requirement_id?: string;
  job_reference?: string | null;
  job_title: string;
  organisation_name: string;
  candidate_name: string;
  candidate_email?: string | null;
  assigned_recruiter?: string | null;
  status_code: string;
  status_name: string;
  applied_at: string;
  updated_at?: string;
}

export function ApplicationsPipelinePage({ canTransition = false }: { canTransition?: boolean }) {
  const qc = useQueryClient();
  const [cursorStack, setCursorStack] = useState<Array<number | null>>([null]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [trackingAppId, setTrackingAppId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const page = cursorStack.length;
  const cursorId = cursorStack[cursorStack.length - 1];
  const hasFilters = Boolean(search.trim() || statusFilter || dateFrom || dateTo);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setDateFrom('');
    setDateTo('');
    setCursorStack([null]);
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['applications', canTransition ? 'org' : 'cand', page, cursorId, statusFilter, debouncedSearch, dateFrom, dateTo],
    queryFn: () => {
      const qs = new URLSearchParams({ limit: '25', page: String(page) });
      if (!canTransition) qs.set('view', 'candidate');
      if (cursorId) qs.set('cursorId', String(cursorId));
      if (statusFilter) qs.set('status', statusFilter);
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim());
      if (dateFrom) qs.set('dateFrom', dateFrom);
      if (dateTo) qs.set('dateTo', dateTo);
      return apiRequest<{
        data: AppRow[];
        pagination: { page: number; totalCount: number; totalPages: number; nextCursorId: number | null; hasMore: boolean };
      }>(`/applications?${qs.toString()}`);
    },
  });

  const { data: timelineData } = useQuery({
    queryKey: ['candidate-app-timeline', trackingAppId],
    queryFn: () => apiRequest<{ data: { application: any; timeline: Array<{ id: string; changed_at: string; remarks: string | null; new_status: string; new_status_code: string }> } }>(`/candidate/applications/${trackingAppId}/timeline`),
    enabled: Boolean(!canTransition && trackingAppId),
  });

  const transitionMutation = useMutation({
    mutationFn: ({ id, statusCode }: { id: string; statusCode: string }) =>
      apiRequest(`/applications/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ statusCode }),
      }),
    onSuccess: () => {
      setActionError(null);
      qc.invalidateQueries({ queryKey: ['applications'] });
    },
    onError: (e: Error) => setActionError(e.message || 'Unable to update application stage.'),
  });

  const withdrawMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/candidate/applications/${id}/withdraw`, { method: 'POST' }),
    onSuccess: () => {
      setActionError(null);
      qc.invalidateQueries({ queryKey: ['applications'] });
      qc.invalidateQueries({ queryKey: ['candidate-app-timeline', trackingAppId] });
    },
    onError: (e: Error) => setActionError(e.message || 'Unable to withdraw application.'),
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title={canTransition ? 'Applications & Pipeline' : 'My Applications'}
        description={canTransition ? 'Review applicants, search & filter submissions, transition stages, and schedule interviews.' : 'Track every submitted application and its live status timeline.'}
      />

      {actionError && (
        <div className="flex items-center justify-between px-4 py-2.5 rounded-md bg-[#C24141]/10 border border-[#C24141]/25 text-[#C24141] text-xs font-medium">
          <span>{actionError}</span>
          <button onClick={() => setActionError(null)} aria-label="Dismiss error"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3 bg-white border border-[#E5E7EB] rounded-lg p-3.5">
        <FormField label="Search" htmlFor="apps-search" className="flex-1 min-w-[220px] max-w-sm">
          <div className="relative">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="apps-search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCursorStack([null]);
              }}
              placeholder={canTransition ? 'Search candidate name, email, or job title...' : 'Search job title or company...'}
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
            />
          </div>
        </FormField>
        <FormField label="Stage" htmlFor="apps-stage">
          <select
            id="apps-stage"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCursorStack([null]);
            }}
            className="px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
          >
            <option value="">All stages</option>
            <option value="APPLIED">Applied</option>
            <option value="SHORTLISTED">Shortlisted</option>
            <option value="INTERVIEWED">Interviewed</option>
            <option value="OFFERED">Offered</option>
            <option value="HIRED">Hired</option>
            <option value="REJECTED">Rejected</option>
            <option value="WITHDRAWN">Withdrawn</option>
          </select>
        </FormField>
        {canTransition && (
          <>
            <FormField label="Submitted From" htmlFor="apps-date-from">
              <input
                id="apps-date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setCursorStack([null]);
                }}
                className="px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
              />
            </FormField>
            <FormField label="Submitted To" htmlFor="apps-date-to">
              <input
                id="apps-date-to"
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setCursorStack([null]);
                }}
                className="px-2.5 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
              />
            </FormField>
          </>
        )}
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="px-3 py-2 text-xs font-medium text-[#667085] border border-[#E5E7EB] rounded-md hover:bg-[#F7F8FA]"
          >
            Clear Filters
          </button>
        )}
      </div>

      {isLoading && <LoadingSkeleton rows={6} />}
      {error && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}
      {data && data.data.length === 0 && (
        <EmptyState title="No applications found" description="No applications match your current scope and filters." icon={<FileText className="w-7 h-7" />} />
      )}
      {data && data.data.length > 0 && (
        <>
          <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F1F3F5] text-[#667085] border-b border-[#E5E7EB]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium">ID</th>
                  <th className="text-left px-4 py-2.5 font-medium">{canTransition ? 'Applicant' : 'Job & Company'}</th>
                  {canTransition && <th className="text-left px-4 py-2.5 font-medium">Job Title</th>}
                  {canTransition && <th className="text-left px-4 py-2.5 font-medium">Recruiter</th>}
                  <th className="text-left px-4 py-2.5 font-medium">Applied</th>
                  <th className="text-left px-4 py-2.5 font-medium">Stage</th>
                  <th className="text-right px-4 py-2.5 font-medium">{canTransition ? 'Move Stage' : 'Tracker'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {data.data.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F7F8FA]">
                    <td className="px-4 py-3 font-mono text-[#98A2B3]">#{a.id}</td>
                    <td className="px-4 py-3 font-medium text-[#20252D]">
                      {canTransition ? (
                        <div>
                          <Link to={`/recruiter/applications/${a.id}`} className="text-[#315C75] hover:underline">
                            {a.candidate_name}
                          </Link>
                          {a.candidate_email && <div className="text-[11px] text-[#667085] font-normal">{a.candidate_email}</div>}
                        </div>
                      ) : (
                        <div>
                          {a.job_requirement_id ? (
                            <Link to={`/jobs/${a.job_requirement_id}`} className="text-[#20252D] hover:text-[#315C75] hover:underline">{a.job_title}</Link>
                          ) : a.job_title}
                          <div className="text-[11px] text-[#667085]">{a.organisation_name}</div>
                        </div>
                      )}
                    </td>
                    {canTransition && (
                      <td className="px-4 py-3 text-[#20252D]">
                        <div>{a.job_title}</div>
                        {a.job_reference && <div className="text-[11px] font-mono text-[#98A2B3]">{a.job_reference}</div>}
                      </td>
                    )}
                    {canTransition && (
                      <td className="px-4 py-3 text-[#667085]">{a.assigned_recruiter || 'Unassigned'}</td>
                    )}
                    <td className="px-4 py-3 text-[#667085] font-mono text-[11px]">
                      {a.applied_at ? new Date(a.applied_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge variant={a.status_code === 'HIRED' || a.status_code === 'SHORTLISTED' ? 'success' : a.status_code === 'REJECTED' || a.status_code === 'WITHDRAWN' ? 'error' : 'info'}>
                        {a.status_name}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canTransition ? (
                        <div className="inline-flex items-center gap-2">
                          <Link to={`/recruiter/applications/${a.id}`} className="text-[#315C75] hover:underline font-medium">Review</Link>
                          <select
                            defaultValue={a.status_code}
                            aria-label={`Change stage for ${a.candidate_name}`}
                            onChange={(e) => transitionMutation.mutate({ id: a.id, statusCode: e.target.value })}
                            className="px-2 py-1 text-[11px] bg-white border border-[#E5E7EB] rounded"
                          >
                            <option value="APPLIED">Applied</option>
                            <option value="SHORTLISTED">Shortlisted</option>
                            <option value="INTERVIEWED">Interviewed</option>
                            <option value="OFFERED">Offered</option>
                            <option value="HIRED">Hired</option>
                            <option value="REJECTED">Rejected</option>
                          </select>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button onClick={() => setTrackingAppId(trackingAppId === a.id ? null : a.id)} className="text-[#315C75] hover:underline font-medium">
                            {trackingAppId === a.id ? 'Hide Timeline' : 'Track Status'}
                          </button>
                          {a.status_code !== 'WITHDRAWN' && a.status_code !== 'HIRED' && a.status_code !== 'REJECTED' && (
                            <button onClick={() => withdrawMutation.mutate(a.id)} className="text-[#C24141] hover:underline font-medium">
                              Withdraw
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!canTransition && trackingAppId && timelineData?.data && (
            <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[#20252D]">
                    Status Tracker — {timelineData.data.application.job_title}
                  </h3>
                  <p className="text-xs text-[#667085]">{timelineData.data.application.org_name}</p>
                </div>
                <StatusBadge variant="info">{timelineData.data.application.status_name}</StatusBadge>
              </div>
              <ol className="space-y-2.5 text-xs pt-2 border-t border-[#E5E7EB]">
                {timelineData.data.timeline.map((step) => (
                  <li key={step.id} className="border-l-2 border-[#315C75] pl-3">
                    <div className="font-semibold text-[#20252D]">{step.new_status}</div>
                    {step.remarks && <div className="text-[#667085]">{step.remarks}</div>}
                    <div className="text-[10px] text-[#98A2B3]">{new Date(step.changed_at).toLocaleString()}</div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <PaginationBar
            page={page}
            totalPages={data.pagination.totalPages}
            totalCount={data.pagination.totalCount}
            hasPrev={page > 1}
            hasMore={data.pagination.hasMore}
            onPrev={() => setCursorStack((s) => (s.length > 1 ? s.slice(0, -1) : s))}
            onNext={() => {
              if (data.pagination.nextCursorId !== null) {
                setCursorStack((s) => [...s, data.pagination.nextCursorId]);
              }
            }}
          />
        </>
      )}
    </div>
  );
}

interface InterviewRow {
  id: string;
  job_title: string;
  candidate_name: string;
  round_name: string;
  mode_name: string;
  status_name: string;
  scheduled_at: string;
  duration_minutes: number;
}

export function InterviewsPage() {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 300);
  const [statusFilter, setStatusFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const hasFilters = Boolean(search.trim() || statusFilter || modeFilter);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setModeFilter('');
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['interviews', debouncedSearch, statusFilter, modeFilter],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim());
      if (statusFilter) qs.set('status', statusFilter);
      if (modeFilter) qs.set('mode', modeFilter);
      const q = qs.toString();
      return apiRequest<{ data: InterviewRow[] }>(`/interviews${q ? `?${q}` : ''}`);
    },
  });

  return (
    <div className="space-y-5">
      <PageHeader title="Interviews" description="Scheduled interviews inside your authorized scope." />

      <div className="flex flex-wrap items-end gap-3 bg-white border border-[#E5E7EB] rounded-lg p-3.5">
        <FormField label="Search" htmlFor="iv-search" className="flex-1 min-w-[220px] max-w-sm">
          <div className="relative">
            <Search className="w-4 h-4 text-[#98A2B3] absolute left-3 top-2.5" />
            <input
              id="iv-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate, job title, or organisation..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
            />
          </div>
        </FormField>
        <FormField label="Status" htmlFor="iv-status">
          <select
            id="iv-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
          >
            <option value="">All statuses</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </FormField>
        <FormField label="Mode" htmlFor="iv-mode">
          <select
            id="iv-mode"
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-md"
          >
            <option value="">All modes</option>
            <option value="VIDEO">Video</option>
            <option value="IN_PERSON">In Person</option>
            <option value="PHONE">Phone</option>
          </select>
        </FormField>
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="px-3 py-2 text-xs font-medium text-[#667085] border border-[#E5E7EB] rounded-md hover:bg-[#F7F8FA]"
          >
            Clear Filters
          </button>
        )}
      </div>

      {isLoading && <LoadingSkeleton rows={4} />}
      {error && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}
      {data && data.data.length === 0 && (
        <EmptyState title="No interviews scheduled" description="No interviews match your current filters." icon={<Calendar className="w-7 h-7" />} />
      )}
      {data && data.data.length > 0 && (
        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F1F3F5] text-[#667085] border-b border-[#E5E7EB]">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Candidate</th>
                <th className="text-left px-4 py-2.5 font-medium">Job</th>
                <th className="text-left px-4 py-2.5 font-medium">Round / Mode</th>
                <th className="text-left px-4 py-2.5 font-medium">Scheduled</th>
                <th className="text-left px-4 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {data.data.map((i) => (
                <tr key={i.id}>
                  <td className="px-4 py-3 font-medium text-[#20252D]">{i.candidate_name}</td>
                  <td className="px-4 py-3 text-[#667085]">{i.job_title}</td>
                  <td className="px-4 py-3 text-[#667085]">{i.round_name} · {i.mode_name}</td>
                  <td className="px-4 py-3 font-mono text-[#667085]">{new Date(i.scheduled_at).toLocaleString()}</td>
                  <td className="px-4 py-3"><StatusBadge variant="info">{i.status_name}</StatusBadge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface ConsultantReqRow {
  id: string;
  sourcing_title: string;
  job_title: string;
  client_name: string;
  status_code: string;
  offered_at: string;
}

export function ConsultantRequestsPage() {
  const qc = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['consultant-requests'],
    queryFn: () => apiRequest<{ data: ConsultantReqRow[] }>('/consultant/requests'),
  });

  const decisionMutation = useMutation({
    mutationFn: ({ id, decisionCode }: { id: string; decisionCode: 'ACCEPTED' | 'DECLINED' }) =>
      apiRequest(`/consultant/requests/${id}/decision`, {
        method: 'POST',
        body: JSON.stringify({ decisionCode }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['consultant-requests'] }),
  });

  return (
    <div className="space-y-5">
      <PageHeader title="Sourcing Requests & Submissions" description="Review and accept/decline client sourcing requests via fn_record_consultant_decision." />
      {isLoading && <LoadingSkeleton rows={4} />}
      {error && <ErrorState message={(error as Error).message} onRetry={() => refetch()} />}
      {data && data.data.length === 0 && (
        <EmptyState title="No sourcing requests assigned" description="Client sourcing requests assigned to you will appear here." />
      )}
      {data && data.data.length > 0 && (
        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F1F3F5] text-[#667085] border-b border-[#E5E7EB]">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Request</th>
                <th className="text-left px-4 py-2.5 font-medium">Client</th>
                <th className="text-left px-4 py-2.5 font-medium">Status</th>
                <th className="text-right px-4 py-2.5 font-medium">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {data.data.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-medium text-[#20252D]">
                    {r.sourcing_title}
                    <div className="text-[11px] text-[#98A2B3]">{r.job_title}</div>
                  </td>
                  <td className="px-4 py-3 text-[#667085]">{r.client_name}</td>
                  <td className="px-4 py-3"><StatusBadge variant={r.status_code === 'ACCEPTED' ? 'success' : 'warning'}>{r.status_code}</StatusBadge></td>
                  <td className="px-4 py-3 text-right">
                    {r.status_code === 'PENDING' && (
                      <div className="inline-flex gap-1.5">
                        <button
                          onClick={() => decisionMutation.mutate({ id: r.id, decisionCode: 'ACCEPTED' })}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium bg-[#23845B]/10 text-[#23845B]"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button
                          onClick={() => decisionMutation.mutate({ id: r.id, decisionCode: 'DECLINED' })}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium bg-[#C24141]/10 text-[#C24141]"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Decline
                        </button>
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
