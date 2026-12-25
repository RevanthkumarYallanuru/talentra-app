import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { GraduationCap, Users, CheckCircle2, Briefcase, ShieldCheck, ArrowRight } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  PageHeader,
  KPIStatCard,
  StatusBadge,
  LoadingSkeleton,
  ErrorState,
  EmptyState,
} from '../../components/ui/primitives';

export function TpoDashboardPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['tpo-overview'],
    queryFn: () =>
      apiRequest<{
        data: {
          institution: {
            id: string;
            organisation_name: string;
            display_name: string;
            organisation_type: string;
            verification_status: string;
          };
          cohortReadiness: {
            eligible_cohort_size: number;
            profile_complete_count: number;
            placement_ready_count: number;
          };
          partnerCampusDrives: Array<{
            id: string;
            reference_code: string;
            title: string;
            employer_name: string;
            min_salary: string | null;
            max_salary: string | null;
            published_at: string | null;
          }>;
          topSkillsInDemand: Array<{ skill_name: string; demand_count: number }>;
          aggregateOutcomes: Array<{ status_code: string; status_name: string; count: number }>;
        };
      }>('/tpo/overview'),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;
  if (!data) return null;

  const { institution, cohortReadiness, partnerCampusDrives, topSkillsInDemand, aggregateOutcomes } = data.data;
  const completePct =
    cohortReadiness.eligible_cohort_size > 0
      ? Math.round((cohortReadiness.profile_complete_count / cohortReadiness.eligible_cohort_size) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${institution.display_name} — Placement Officer (TPO)`}
        description={`Institutional Scope #${institution.id} · Aggregate student readiness, campus placement drives, and skill-gap insights.`}
      />

      <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-[#315C75]/5 border border-[#315C75]/20 text-xs text-[#20252D]">
        <ShieldCheck className="w-4 h-4 text-[#315C75] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Privacy & Read-Only Boundary:</span> TPO views aggregate placement outcomes and cohort readiness only — individual student applications, private resumes, and blocked candidates are protected. Partner employer job requirements are strictly read-only.
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPIStatCard label="Eligible Cohort (Sample)" value={cohortReadiness.eligible_cohort_size.toLocaleString()} meta="0–2 yrs exp, discoverable" icon={<Users className="w-4 h-4" />} />
        <KPIStatCard label="Profile Completeness" value={`${completePct}%`} meta={`${cohortReadiness.profile_complete_count.toLocaleString()} complete`} icon={<CheckCircle2 className="w-4 h-4" />} />
        <KPIStatCard label="Placement Ready" value={cohortReadiness.placement_ready_count.toLocaleString()} meta="Open to work" icon={<GraduationCap className="w-4 h-4" />} />
        <KPIStatCard label="Active Campus Drives" value={partnerCampusDrives.length} meta="Verified partner employers" icon={<Briefcase className="w-4 h-4" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#20252D] mb-3">Aggregate Placement Outcomes</h2>
          {aggregateOutcomes.length === 0 ? (
            <EmptyState title="No outcome metrics yet" description="Aggregate outcome stats appear once campus drives receive activity." />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              {aggregateOutcomes.map((o) => (
                <div key={o.status_code} className="rounded-md bg-[#F7F8FA] border border-[#E5E7EB] p-3">
                  <div className="text-lg font-bold text-[#20252D]">{o.count.toLocaleString()}</div>
                  <div className="text-[#667085] mt-0.5">{o.status_name}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
          <h2 className="text-sm font-semibold text-[#20252D] mb-3">Top Skills in Demand (Skill-Gap View)</h2>
          {topSkillsInDemand.length === 0 ? (
            <p className="text-xs text-[#98A2B3]">No entry-level skill data available yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {topSkillsInDemand.map((s) => (
                <div key={s.skill_name} className="flex items-center justify-between py-1 border-b border-[#F1F3F5] last:border-0">
                  <span className="font-medium text-[#20252D]">{s.skill_name}</span>
                  <StatusBadge variant="info">{s.demand_count} roles</StatusBadge>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#20252D]">Partner Employer Campus & Fresher Drives (Read-Only)</h2>
          <Link to="/jobs" className="text-xs font-medium text-[#315C75] hover:underline">Browse all public jobs</Link>
        </div>
        {partnerCampusDrives.length === 0 ? (
          <div className="p-6"><EmptyState title="No campus drives published yet" description="Verified employer fresher openings will appear here." /></div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-[#F1F3F5] text-[#667085] border-b border-[#E5E7EB]">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Role</th>
                <th className="text-left px-4 py-2.5 font-medium">Employer</th>
                <th className="text-left px-4 py-2.5 font-medium">Compensation</th>
                <th className="text-right px-4 py-2.5 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {partnerCampusDrives.map((d) => (
                <tr key={d.id} className="hover:bg-[#F7F8FA]">
                  <td className="px-4 py-3 font-medium text-[#20252D]">
                    {d.title}
                    <div className="text-[11px] font-mono text-[#98A2B3]">{d.reference_code}</div>
                  </td>
                  <td className="px-4 py-3 text-[#667085]">{d.employer_name}</td>
                  <td className="px-4 py-3 text-[#667085]">
                    {d.min_salary || d.max_salary
                      ? `${d.min_salary ? Number(d.min_salary).toLocaleString() : '—'} – ${d.max_salary ? Number(d.max_salary).toLocaleString() : '—'}`
                      : 'Not disclosed'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/jobs/${d.id}`} className="inline-flex items-center gap-1 text-[#315C75] font-medium hover:underline">
                      View <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
