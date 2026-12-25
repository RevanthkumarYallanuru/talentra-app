import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  CreditCard,
  Wallet,
  Users,
  GitBranch,
  ShieldCheck,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  Plus,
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

interface AccountOrgSummary {
  id: string;
  organisation_name: string;
  display_name: string;
  organisation_type: string;
  organisation_status: string;
  verification_status: string;
  website_url: string | null;
  verified_at: string | null;
  identifier_masked: string | null;
  total_jobs: number;
  open_jobs: number;
  active_employers: number;
  active_recruiters: number;
}

interface LicenceRow {
  id: string;
  licence_code: string;
  licence_type: string;
  status_code: string;
  max_seats: number;
  max_devices_per_user: number;
  allocated_seats: number;
  valid_from: string;
  valid_to: string | null;
}

interface AccountOverviewData {
  account: {
    id: string;
    account_name: string;
    account_code: string;
    primary_contact_name: string | null;
    primary_contact_email: string | null;
    lifecycle_status: string;
    created_at: string;
  };
  organisations: AccountOrgSummary[];
  activeLicence: LicenceRow | null;
  activeSubscription: {
    id: string;
    plan_code: string;
    plan_name: string;
    status_code: string;
    starts_at: string;
    ends_at: string | null;
    purchased_price_amount: string;
    purchased_billing_cycle_code: string;
  } | null;
  wallet: {
    id: string;
    wallet_code: string;
    status_code: string;
    available_balance: string;
    reserved_balance: string;
  } | null;
  jobSummary: {
    total_jobs: number;
    open_jobs: number;
    consultant_open_jobs: number;
  };
}

function verificationVariant(status: string) {
  if (status === 'VERIFIED') return 'success';
  if (status === 'REJECTED') return 'error';
  return 'warning';
}

export function AccountOverviewPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['account-overview'],
    queryFn: () => apiRequest<{ data: AccountOverviewData }>('/account/overview'),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;
  if (!data) return null;

  const { account, organisations, activeLicence, activeSubscription, wallet, jobSummary } = data.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${account.account_name} — Account Console`}
        description={`Account #${account.id} · ${account.account_code} · Commercial & user-capacity scope (billing, licences, seats, child organisations).`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              to="/account/organisations"
              className="px-3 py-1.5 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#20252D] hover:bg-[#F7F8FA]"
            >
              Manage Child Orgs
            </Link>
            <Link
              to="/account/seats"
              className="px-3 py-1.5 rounded-md bg-[#315C75] text-white text-xs font-medium hover:bg-[#274B60]"
            >
              Assign Seats
            </Link>
          </div>
        }
      />

      <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-[#315C75]/5 border border-[#315C75]/20 text-xs text-[#20252D]">
        <ShieldCheck className="w-4 h-4 text-[#315C75] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Scope Boundary:</span> Account Admin controls commercial capacity (subscription, wallet, licence seats, and child-organisation structure). Organisation-level candidate pipelines, interviews, and offer decisions are strictly scoped to Employer and assigned Recruiter roles.
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPIStatCard
          label="Child Organisations"
          value={organisations.length}
          meta={`${organisations.filter((o) => o.verification_status === 'VERIFIED').length} verified`}
          icon={<Building2 className="w-4 h-4" />}
        />
        <KPIStatCard
          label="Licence Seats"
          value={activeLicence ? `${activeLicence.allocated_seats} / ${activeLicence.max_seats}` : 'No Licence'}
          meta={activeLicence ? `Max ${activeLicence.max_devices_per_user} devices/user` : 'Purchase a plan to allocate seats'}
          icon={<Users className="w-4 h-4" />}
        />
        <KPIStatCard
          label="Wallet Credits"
          value={wallet ? Number(wallet.available_balance).toLocaleString() : '0'}
          meta={wallet ? `Reserved: ${Number(wallet.reserved_balance).toLocaleString()}` : 'Top up in Billing'}
          icon={<Wallet className="w-4 h-4" />}
        />
        <KPIStatCard
          label="Account Jobs (Summary)"
          value={jobSummary.open_jobs}
          meta={`${jobSummary.total_jobs} total · ${jobSummary.consultant_open_jobs} open to consultants`}
          icon={<Briefcase className="w-4 h-4" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-[#E5E7EB] rounded-lg overflow-x-auto">
          <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#20252D]">Child Organisations</h2>
            <Link to="/account/organisations" className="text-xs font-medium text-[#315C75] hover:underline">
              + Add Organisation
            </Link>
          </div>
          {organisations.length === 0 ? (
            <div className="p-6">
              <EmptyState title="No organisations under this account" description="Register an Employer or Institutional organisation to get started." />
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead className="bg-[#F1F3F5] text-[#667085] border-b border-[#E5E7EB]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium">Organisation</th>
                  <th className="text-left px-4 py-2.5 font-medium">Type</th>
                  <th className="text-left px-4 py-2.5 font-medium">Verification</th>
                  <th className="text-left px-4 py-2.5 font-medium">Reg ID (Masked)</th>
                  <th className="text-right px-4 py-2.5 font-medium">Open Jobs</th>
                  <th className="text-right px-4 py-2.5 font-medium">Team</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {organisations.map((org) => (
                  <tr key={org.id} className="hover:bg-[#F7F8FA]">
                    <td className="px-4 py-3 font-medium text-[#20252D]">
                      {org.display_name}
                      <div className="text-[11px] text-[#98A2B3] font-normal">ID #{org.id} · {org.organisation_status}</div>
                    </td>
                    <td className="px-4 py-3 text-[#667085]">
                      {org.organisation_type === 'PUBLIC_SECTOR' ? 'Institution (TPO)' : org.organisation_type}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge variant={verificationVariant(org.verification_status)}>
                        {org.verification_status}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 font-mono text-[#667085]">{org.identifier_masked || '—'}</td>
                    <td className="px-4 py-3 text-right font-mono text-[#20252D]">{org.open_jobs}</td>
                    <td className="px-4 py-3 text-right text-[#667085]">
                      {org.active_employers}E · {org.active_recruiters}R
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#20252D]">Subscription & Licence</h2>
            <Link to="/account/billing" className="text-[#315C75] font-medium hover:underline">Manage</Link>
          </div>
          {activeSubscription ? (
            <div className="p-3.5 rounded-md bg-[#F7F8FA] border border-[#E5E7EB] space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#20252D]">{activeSubscription.plan_name}</span>
                <StatusBadge variant="success">{activeSubscription.status_code}</StatusBadge>
              </div>
              <div className="text-[#667085]">
                {activeSubscription.purchased_billing_cycle_code} · {Number(activeSubscription.purchased_price_amount).toLocaleString()}
              </div>
              {activeSubscription.ends_at && (
                <div className="text-[11px] text-[#98A2B3]">
                  Valid until {new Date(activeSubscription.ends_at).toLocaleDateString()}
                </div>
              )}
            </div>
          ) : (
            <p className="text-[#667085]">No active subscription period found.</p>
          )}

          <div className="pt-2 border-t border-[#E5E7EB] space-y-1.5">
            <div className="text-[#667085] flex justify-between">
              <span>Account Status</span>
              <StatusBadge variant="success">{account.lifecycle_status}</StatusBadge>
            </div>
            <div className="text-[#667085] flex justify-between">
              <span>Primary Contact</span>
              <span className="text-[#20252D] truncate max-w-[160px]">{account.primary_contact_email || '—'}</span>
            </div>
            {activeLicence && (
              <div className="text-[#667085] flex justify-between">
                <span>Licence Code</span>
                <span className="font-mono text-[#20252D]">{activeLicence.licence_code}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AccountOrganisationsPage() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [orgForm, setOrgForm] = useState({
    organisationName: '',
    displayName: '',
    organisationType: 'EMPLOYER' as 'EMPLOYER' | 'CONSULTANCY' | 'AGENCY' | 'PUBLIC_SECTOR',
    websiteUrl: '',
    description: '',
    registrationTypeCode: 'COMPANY_NO' as 'TAX_ID' | 'COMPANY_NO' | 'VAT',
    registrationIdentifier: '',
    parentOrganisationId: '',
  });
  const [edgeForm, setEdgeForm] = useState({ parentOrganisationId: '', childOrganisationId: '' });

  const { data: overview, isLoading, error, refetch } = useQuery({
    queryKey: ['account-overview'],
    queryFn: () => apiRequest<{ data: AccountOverviewData }>('/account/overview'),
  });

  const { data: hierarchy } = useQuery({
    queryKey: ['account-hierarchy'],
    queryFn: () =>
      apiRequest<{
        data: Array<{
          id: string;
          parent_organisation_id: string;
          parent_name: string;
          child_organisation_id: string;
          child_name: string;
          valid_from: string;
        }>;
      }>('/account/hierarchy'),
  });

  const show = (type: 'ok' | 'err', msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 5000);
  };

  const createOrg = useMutation({
    mutationFn: () =>
      apiRequest('/account/organisations', {
        method: 'POST',
        body: JSON.stringify({
          organisationName: orgForm.organisationName,
          displayName: orgForm.displayName || undefined,
          organisationType: orgForm.organisationType,
          websiteUrl: orgForm.websiteUrl || undefined,
          description: orgForm.description || undefined,
          registrationTypeCode: orgForm.registrationTypeCode,
          registrationIdentifier: orgForm.registrationIdentifier || undefined,
          parentOrganisationId: orgForm.parentOrganisationId ? Number(orgForm.parentOrganisationId) : null,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['account-overview'] });
      qc.invalidateQueries({ queryKey: ['account-hierarchy'] });
      setOrgForm({
        organisationName: '',
        displayName: '',
        organisationType: 'EMPLOYER',
        websiteUrl: '',
        description: '',
        registrationTypeCode: 'COMPANY_NO',
        registrationIdentifier: '',
        parentOrganisationId: '',
      });
      show('ok', 'Child organisation registered and submitted for Admin verification.');
    },
    onError: (e: Error) => show('err', e.message),
  });

  const linkEdge = useMutation({
    mutationFn: () =>
      apiRequest('/account/hierarchy', {
        method: 'POST',
        body: JSON.stringify({
          parentOrganisationId: Number(edgeForm.parentOrganisationId),
          childOrganisationId: Number(edgeForm.childOrganisationId),
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['account-hierarchy'] });
      setEdgeForm({ parentOrganisationId: '', childOrganisationId: '' });
      show('ok', 'Parent–child link added (validated cycle-free by PostgreSQL).');
    },
    onError: (e: Error) => show('err', e.message),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  const orgs = overview?.data.organisations ?? [];
  const edges = hierarchy?.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Child Organisations & Hierarchy"
        description="Register legal entities or institutions under this account and maintain a cycle-free parent–child hierarchy (max depth 5, enforced by PostgreSQL fn_set_organisation_parent)."
      />

      {notice && (
        <div
          className={`flex items-center gap-2 px-4 py-2.5 rounded-md text-xs font-medium border ${
            notice.type === 'ok'
              ? 'bg-[#23845B]/10 border-[#23845B]/30 text-[#23845B]'
              : 'bg-[#C24141]/10 border-[#C24141]/30 text-[#C24141]'
          }`}
        >
          {notice.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {notice.msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createOrg.mutate();
          }}
          className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3 text-xs"
        >
          <div className="flex items-center gap-2 font-semibold text-sm text-[#20252D]">
            <Plus className="w-4 h-4 text-[#315C75]" /> Register Child Organisation
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              required
              value={orgForm.organisationName}
              onChange={(e) => setOrgForm({ ...orgForm, organisationName: e.target.value })}
              placeholder="Legal organisation name *"
              className="px-3 py-2 border border-[#E5E7EB] rounded-md"
            />
            <input
              value={orgForm.displayName}
              onChange={(e) => setOrgForm({ ...orgForm, displayName: e.target.value })}
              placeholder="Display name (optional)"
              className="px-3 py-2 border border-[#E5E7EB] rounded-md"
            />
            <select
              value={orgForm.organisationType}
              onChange={(e) =>
                setOrgForm({
                  ...orgForm,
                  organisationType: e.target.value as 'EMPLOYER' | 'CONSULTANCY' | 'AGENCY' | 'PUBLIC_SECTOR',
                })
              }
              className="px-3 py-2 border border-[#E5E7EB] rounded-md bg-white"
            >
              <option value="EMPLOYER">Employer Organisation</option>
              <option value="CONSULTANCY">Consultancy</option>
              <option value="AGENCY">Recruitment Agency</option>
              <option value="PUBLIC_SECTOR">Institution (TPO / Campus)</option>
            </select>
            <input
              value={orgForm.websiteUrl}
              onChange={(e) => setOrgForm({ ...orgForm, websiteUrl: e.target.value })}
              placeholder="Website URL (https://...)"
              className="px-3 py-2 border border-[#E5E7EB] rounded-md"
            />
            <select
              value={orgForm.registrationTypeCode}
              onChange={(e) =>
                setOrgForm({ ...orgForm, registrationTypeCode: e.target.value as 'TAX_ID' | 'COMPANY_NO' | 'VAT' })
              }
              className="px-3 py-2 border border-[#E5E7EB] rounded-md bg-white"
            >
              <option value="COMPANY_NO">Company Number</option>
              <option value="TAX_ID">Tax ID</option>
              <option value="VAT">VAT</option>
            </select>
            <input
              value={orgForm.registrationIdentifier}
              onChange={(e) => setOrgForm({ ...orgForm, registrationIdentifier: e.target.value })}
              placeholder="Registration ID (masked on review)"
              className="px-3 py-2 border border-[#E5E7EB] rounded-md"
            />
          </div>
          {orgs.length > 0 && (
            <select
              value={orgForm.parentOrganisationId}
              onChange={(e) => setOrgForm({ ...orgForm, parentOrganisationId: e.target.value })}
              className="w-full px-3 py-2 border border-[#E5E7EB] rounded-md bg-white"
            >
              <option value="">No parent (top-level under account)</option>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  Parent: {o.display_name} (#{o.id})
                </option>
              ))}
            </select>
          )}
          <textarea
            rows={2}
            value={orgForm.description}
            onChange={(e) => setOrgForm({ ...orgForm, description: e.target.value })}
            placeholder="Brief description..."
            className="w-full px-3 py-2 border border-[#E5E7EB] rounded-md"
          />
          <button
            type="submit"
            disabled={createOrg.isPending || orgForm.organisationName.trim().length < 2}
            className="px-4 py-2 rounded-md bg-[#315C75] text-white font-medium hover:bg-[#274B60] disabled:opacity-50"
          >
            {createOrg.isPending ? 'Creating...' : 'Create Child Organisation'}
          </button>
        </form>

        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2 font-semibold text-sm text-[#20252D]">
            <GitBranch className="w-4 h-4 text-[#315C75]" /> Link Parent → Child Hierarchy
          </div>
          <p className="text-[#667085]">
            PostgreSQL blocks self-loops, cross-account links, cycles, and depths exceeding 5 levels.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              linkEdge.mutate();
            }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
          >
            <select
              required
              value={edgeForm.parentOrganisationId}
              onChange={(e) => setEdgeForm({ ...edgeForm, parentOrganisationId: e.target.value })}
              className="px-3 py-2 border border-[#E5E7EB] rounded-md bg-white"
            >
              <option value="">Select parent organisation</option>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>{o.display_name} (#{o.id})</option>
              ))}
            </select>
            <select
              required
              value={edgeForm.childOrganisationId}
              onChange={(e) => setEdgeForm({ ...edgeForm, childOrganisationId: e.target.value })}
              className="px-3 py-2 border border-[#E5E7EB] rounded-md bg-white"
            >
              <option value="">Select child organisation</option>
              {orgs.map((o) => (
                <option key={o.id} value={o.id}>{o.display_name} (#{o.id})</option>
              ))}
            </select>
            <button
              type="submit"
              disabled={linkEdge.isPending || !edgeForm.parentOrganisationId || !edgeForm.childOrganisationId}
              className="sm:col-span-2 px-4 py-2 rounded-md border border-[#315C75] text-[#315C75] font-medium hover:bg-[#315C75]/5 disabled:opacity-50"
            >
              {linkEdge.isPending ? 'Linking...' : 'Link Hierarchy Relationship'}
            </button>
          </form>

          <div className="pt-3 border-t border-[#E5E7EB]">
            <h3 className="font-semibold text-[#20252D] mb-2">Active Hierarchy Links ({edges.length})</h3>
            {edges.length === 0 ? (
              <p className="text-[#98A2B3]">No parent–child links configured yet.</p>
            ) : (
              <ul className="divide-y divide-[#E5E7EB]">
                {edges.map((ed) => (
                  <li key={ed.id} className="py-2 flex items-center justify-between">
                    <span>
                      <strong className="text-[#20252D]">{ed.parent_name}</strong>
                      <span className="mx-2 text-[#98A2B3]">→</span>
                      <span className="text-[#315C75] font-medium">{ed.child_name}</span>
                    </span>
                    <span className="text-[11px] font-mono text-[#98A2B3]">
                      {new Date(ed.valid_from).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#F1F3F5] text-[#667085] border-b border-[#E5E7EB]">
            <tr>
              <th className="text-left px-4 py-2.5 font-medium">ID</th>
              <th className="text-left px-4 py-2.5 font-medium">Organisation</th>
              <th className="text-left px-4 py-2.5 font-medium">Type</th>
              <th className="text-left px-4 py-2.5 font-medium">Verification</th>
              <th className="text-left px-4 py-2.5 font-medium">Status</th>
              <th className="text-left px-4 py-2.5 font-medium">Masked Reg ID</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {orgs.map((o) => (
              <tr key={o.id} className="hover:bg-[#F7F8FA]">
                <td className="px-4 py-3 font-mono text-[#98A2B3]">#{o.id}</td>
                <td className="px-4 py-3 font-medium text-[#20252D]">{o.display_name}</td>
                <td className="px-4 py-3 text-[#667085]">
                  {o.organisation_type === 'PUBLIC_SECTOR' ? 'Institution (TPO)' : o.organisation_type}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge variant={verificationVariant(o.verification_status)}>
                    {o.verification_status}
                  </StatusBadge>
                </td>
                <td className="px-4 py-3 text-[#667085]">{o.organisation_status}</td>
                <td className="px-4 py-3 font-mono text-[#667085]">{o.identifier_masked || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AccountBillingPage() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [topupCredits, setTopupCredits] = useState('500');
  const [planId, setPlanId] = useState('');
  const [maxSeats, setMaxSeats] = useState('15');
  const [maxDevices, setMaxDevices] = useState('3');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['account-billing'],
    queryFn: () =>
      apiRequest<{
        data: {
          licences: LicenceRow[];
          subscriptions: Array<{
            id: string;
            plan_code: string;
            plan_name: string;
            status_code: string;
            starts_at: string;
            ends_at: string | null;
            purchased_price_amount: string;
            purchased_billing_cycle_code: string;
          }>;
          plans: Array<{
            id: string;
            plan_code: string;
            plan_name: string;
            plan_description: string | null;
            billing_cycle_code: string;
            price_amount: string;
          }>;
          wallet: { id: string; wallet_code: string; status_code: string; available_balance: string; reserved_balance: string } | null;
          walletLedger: Array<{
            id: string;
            transaction_type_code: string;
            transaction_direction: string;
            credit_amount: string;
            balance_after: string;
            description: string | null;
            created_at: string;
          }>;
          invoices: Array<{
            id: string;
            invoice_number: string;
            invoice_type_code: string;
            status_code: string;
            total_amount: string;
            issued_at: string;
            paid_at: string | null;
          }>;
          paymentOrders: Array<{
            id: string;
            payment_purpose_code: string;
            status_code: string;
            amount: string;
            provider_order_reference: string;
            initiated_at: string;
          }>;
        };
      }>('/account/billing'),
  });

  const show = (type: 'ok' | 'err', msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 5000);
  };

  const purchase = useMutation({
    mutationFn: () =>
      apiRequest<{ data: { invoiceNumber: string } }>('/account/subscriptions/purchase', {
        method: 'POST',
        body: JSON.stringify({
          planId: Number(planId || data?.data.plans[0]?.id),
          maxSeats: Number(maxSeats),
          maxDevicesPerUser: Number(maxDevices),
        }),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['account-billing'] });
      qc.invalidateQueries({ queryKey: ['account-overview'] });
      qc.invalidateQueries({ queryKey: ['account-seats'] });
      show('ok', `Subscription activated. Invoice ${res.data.invoiceNumber} issued.`);
    },
    onError: (e: Error) => show('err', e.message),
  });

  const topup = useMutation({
    mutationFn: () =>
      apiRequest<{ data: { availableBalance: string } }>('/account/wallet/topup', {
        method: 'POST',
        body: JSON.stringify({ credits: Number(topupCredits) }),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['account-billing'] });
      qc.invalidateQueries({ queryKey: ['account-overview'] });
      show('ok', `Wallet topped up. New balance: ${Number(res.data.availableBalance).toLocaleString()} credits.`);
    },
    onError: (e: Error) => show('err', e.message),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;
  if (!data) return null;

  const { licences, subscriptions, plans, wallet, walletLedger, invoices, paymentOrders } = data.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing, Subscriptions & Wallet"
        description="Account-scoped commercial controls: plans, licence capacity, immutable invoices, payment orders, and wallet credit ledger."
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-sm text-[#20252D]">
            <CreditCard className="w-4 h-4 text-[#315C75]" /> Purchase or Renew Subscription
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={planId || plans[0]?.id || ''}
              onChange={(e) => setPlanId(e.target.value)}
              className="sm:col-span-3 px-3 py-2 border border-[#E5E7EB] rounded-md bg-white"
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.plan_name} ({p.billing_cycle_code}) — {Number(p.price_amount).toLocaleString()}
                </option>
              ))}
            </select>
            <div>
              <label className="text-[11px] text-[#667085] block mb-1">Max Seats</label>
              <input
                type="number"
                min={1}
                max={500}
                value={maxSeats}
                onChange={(e) => setMaxSeats(e.target.value)}
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-md"
              />
            </div>
            <div>
              <label className="text-[11px] text-[#667085] block mb-1">Max Devices / User</label>
              <input
                type="number"
                min={1}
                max={10}
                value={maxDevices}
                onChange={(e) => setMaxDevices(e.target.value)}
                className="w-full px-3 py-2 border border-[#E5E7EB] rounded-md"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={() => purchase.mutate()}
                disabled={purchase.isPending || plans.length === 0}
                className="w-full px-4 py-2 rounded-md bg-[#315C75] text-white font-medium hover:bg-[#274B60] disabled:opacity-50"
              >
                {purchase.isPending ? 'Processing...' : 'Activate Plan'}
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5E7EB]">
            <h3 className="font-semibold text-[#20252D] mb-2">Active Licences</h3>
            {licences.length === 0 ? (
              <p className="text-[#98A2B3]">No licences yet.</p>
            ) : (
              <ul className="divide-y divide-[#E5E7EB]">
                {licences.map((l) => (
                  <li key={l.id} className="py-2 flex items-center justify-between">
                    <div>
                      <span className="font-mono font-medium text-[#20252D]">{l.licence_code}</span>
                      <div className="text-[11px] text-[#667085]">
                        {l.allocated_seats}/{l.max_seats} seats · {l.max_devices_per_user} devices/user
                      </div>
                    </div>
                    <StatusBadge variant={l.status_code === 'ACTIVE' ? 'success' : 'warning'}>{l.status_code}</StatusBadge>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-sm text-[#20252D]">
              <Wallet className="w-4 h-4 text-[#315C75]" /> Account Wallet
            </div>
            {wallet && <StatusBadge variant="success">{wallet.status_code}</StatusBadge>}
          </div>
          <div className="grid grid-cols-2 gap-3 bg-[#F7F8FA] border border-[#E5E7EB] rounded-md p-3.5">
            <div>
              <div className="text-[11px] text-[#667085]">Available Credits</div>
              <div className="text-xl font-bold text-[#20252D]">
                {wallet ? Number(wallet.available_balance).toLocaleString() : '0'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#667085]">Reserved Credits</div>
              <div className="text-xl font-bold text-[#667085]">
                {wallet ? Number(wallet.reserved_balance).toLocaleString() : '0'}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min={10}
              max={100000}
              value={topupCredits}
              onChange={(e) => setTopupCredits(e.target.value)}
              placeholder="Credits to add"
              className="flex-1 px-3 py-2 border border-[#E5E7EB] rounded-md"
            />
            <button
              onClick={() => topup.mutate()}
              disabled={topup.isPending}
              className="px-4 py-2 rounded-md bg-[#23845B] text-white font-medium hover:bg-[#1d6e4c] disabled:opacity-50"
            >
              {topup.isPending ? 'Adding...' : 'Top Up Credits'}
            </button>
          </div>
          <div className="pt-2 border-t border-[#E5E7EB]">
            <h3 className="font-semibold text-[#20252D] mb-2">Recent Wallet Ledger</h3>
            {walletLedger.length === 0 ? (
              <p className="text-[#98A2B3]">No ledger entries recorded yet.</p>
            ) : (
              <ul className="divide-y divide-[#E5E7EB] max-h-48 overflow-y-auto">
                {walletLedger.map((entry) => (
                  <li key={entry.id} className="py-1.5 flex items-center justify-between">
                    <div>
                      <span className="font-medium text-[#20252D]">{entry.transaction_type_code}</span>
                      <div className="text-[11px] text-[#98A2B3]">{entry.description || new Date(entry.created_at).toLocaleString()}</div>
                    </div>
                    <div className="text-right font-mono">
                      <span className={entry.transaction_direction === 'CREDIT' ? 'text-[#23845B]' : 'text-[#C24141]'}>
                        {entry.transaction_direction === 'CREDIT' ? '+' : '-'}{Number(entry.credit_amount).toLocaleString()}
                      </span>
                      <div className="text-[10px] text-[#98A2B3]">bal {Number(entry.balance_after).toLocaleString()}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 text-xs">
          <h2 className="text-sm font-semibold text-[#20252D] mb-3">Subscription Periods</h2>
          {subscriptions.length === 0 ? (
            <p className="text-[#98A2B3]">None yet.</p>
          ) : (
            <ul className="divide-y divide-[#E5E7EB]">
              {subscriptions.map((s) => (
                <li key={s.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-[#20252D]">{s.plan_name}</div>
                    <div className="text-[11px] text-[#98A2B3]">{new Date(s.starts_at).toLocaleDateString()}</div>
                  </div>
                  <StatusBadge variant={s.status_code === 'ACTIVE' ? 'success' : 'neutral'}>{s.status_code}</StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 text-xs">
          <h2 className="text-sm font-semibold text-[#20252D] mb-3">Payment Orders</h2>
          {paymentOrders.length === 0 ? (
            <p className="text-[#98A2B3]">None yet.</p>
          ) : (
            <ul className="divide-y divide-[#E5E7EB]">
              {paymentOrders.map((po) => (
                <li key={po.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-mono text-[#20252D]">{po.provider_order_reference}</div>
                    <div className="text-[11px] text-[#98A2B3]">{po.payment_purpose_code}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-[#20252D]">{Number(po.amount).toLocaleString()}</div>
                    <StatusBadge variant={po.status_code === 'SETTLED' ? 'success' : 'warning'}>{po.status_code}</StatusBadge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 text-xs">
          <h2 className="text-sm font-semibold text-[#20252D] mb-3">Invoices (Immutable)</h2>
          {invoices.length === 0 ? (
            <p className="text-[#98A2B3]">None yet.</p>
          ) : (
            <ul className="divide-y divide-[#E5E7EB]">
              {invoices.map((inv) => (
                <li key={inv.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-mono text-[#20252D]">{inv.invoice_number}</div>
                    <div className="text-[11px] text-[#98A2B3]">{new Date(inv.issued_at).toLocaleDateString()}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-[#20252D]">{Number(inv.total_amount).toLocaleString()}</div>
                    <StatusBadge variant={inv.paid_at ? 'success' : 'warning'}>{inv.status_code}</StatusBadge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export function AccountSeatsPage() {
  const qc = useQueryClient();
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [email, setEmail] = useState('');
  const [organisationId, setOrganisationId] = useState('');
  const [persona, setPersona] = useState<'EMPLOYER' | 'RECRUITER' | 'TPO'>('EMPLOYER');
  const [validTo, setValidTo] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['account-seats'],
    queryFn: () =>
      apiRequest<{
        data: {
          licence: LicenceRow | null;
          members: Array<{
            user_role_id: string;
            user_id: string;
            display_name: string | null;
            login_email: string;
            role_code: string;
            account_id: string | null;
            organisation_id: string | null;
            organisation_name: string | null;
            organisation_type: string | null;
            valid_from: string;
            valid_to: string | null;
            active_devices: number;
            has_seat_allocated: boolean;
          }>;
        };
      }>('/account/seats'),
  });

  const { data: overview } = useQuery({
    queryKey: ['account-overview'],
    queryFn: () => apiRequest<{ data: AccountOverviewData }>('/account/overview'),
  });

  const show = (type: 'ok' | 'err', msg: string) => {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 5000);
  };

  const assignSeat = useMutation({
    mutationFn: () =>
      apiRequest<{ data: { deviceWarning: string | null } }>('/account/seats/assign', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          organisationId: Number(organisationId || overview?.data.organisations[0]?.id),
          persona,
          validTo: validTo ? new Date(validTo).toISOString() : null,
        }),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['account-seats'] });
      qc.invalidateQueries({ queryKey: ['account-overview'] });
      setEmail('');
      setValidTo('');
      show(
        'ok',
        res.data.deviceWarning
          ? `Seat & ${persona} role assigned. Warning: ${res.data.deviceWarning}`
          : `Seat & ${persona} role assigned cleanly.`
      );
    },
    onError: (e: Error) => show('err', e.message),
  });

  const revokeSeat = useMutation({
    mutationFn: (userRoleId: string) => apiRequest(`/account/seats/${userRoleId}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['account-seats'] });
      qc.invalidateQueries({ queryKey: ['account-overview'] });
      show('ok', 'Role revoked and licence seat released if no other account roles remain.');
    },
    onError: (e: Error) => show('err', e.message),
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;
  if (!data) return null;

  const { licence, members } = data.data;
  const orgs = overview?.data.organisations ?? [];
  const pct = licence && licence.max_seats > 0 ? Math.min(100, Math.round((licence.allocated_seats / licence.max_seats) * 100)) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Licence Seats & Role Assignments"
        description="Assign Employer, Recruiter, and Institutional TPO seats to specific child organisations while enforcing licence max_seats and max_devices_per_user."
      />

      {licence && (
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#20252D]">
              Active Licence <span className="font-mono text-[#315C75]">{licence.licence_code}</span>
            </span>
            <span className="font-mono text-[#20252D]">
              {licence.allocated_seats} / {licence.max_seats} seats used ({pct}%) · Max {licence.max_devices_per_user} devices/user
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#F1F3F5] overflow-hidden">
            <div className={`h-full rounded-full ${pct >= 90 ? 'bg-[#C24141]' : 'bg-[#315C75]'}`} style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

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
          assignSeat.mutate();
        }}
        className="bg-white border border-[#E5E7EB] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs"
      >
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Registered user email *"
          className="px-3 py-2 border border-[#E5E7EB] rounded-md"
        />
        <select
          required
          value={organisationId || orgs[0]?.id || ''}
          onChange={(e) => setOrganisationId(e.target.value)}
          className="px-3 py-2 border border-[#E5E7EB] rounded-md bg-white"
        >
          {orgs.length === 0 && <option value="">No child orgs</option>}
          {orgs.map((o) => (
            <option key={o.id} value={o.id}>
              {o.display_name} ({o.organisation_type === 'PUBLIC_SECTOR' ? 'TPO Inst.' : o.organisation_type})
            </option>
          ))}
        </select>
        <select
          value={persona}
          onChange={(e) => setPersona(e.target.value as 'EMPLOYER' | 'RECRUITER' | 'TPO')}
          className="px-3 py-2 border border-[#E5E7EB] rounded-md bg-white"
        >
          <option value="EMPLOYER">Employer (Org Admin)</option>
          <option value="RECRUITER">Recruiter (Effective-dated)</option>
          <option value="TPO">Placement Officer (TPO)</option>
        </select>
        <input
          type="date"
          value={validTo}
          onChange={(e) => setValidTo(e.target.value)}
          title="Optional assignment expiry date"
          className="px-3 py-2 border border-[#E5E7EB] rounded-md"
        />
        <button
          type="submit"
          disabled={assignSeat.isPending || orgs.length === 0}
          className="px-4 py-2 rounded-md bg-[#315C75] text-white font-medium hover:bg-[#274B60] disabled:opacity-50"
        >
          {assignSeat.isPending ? 'Assigning...' : 'Assign Seat & Role'}
        </button>
      </form>

      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-[#F1F3F5] text-[#667085] border-b border-[#E5E7EB]">
            <tr>
              <th className="text-left px-4 py-2.5 font-medium">User</th>
              <th className="text-left px-4 py-2.5 font-medium">Role / Persona</th>
              <th className="text-left px-4 py-2.5 font-medium">Scope</th>
              <th className="text-left px-4 py-2.5 font-medium">Seat</th>
              <th className="text-left px-4 py-2.5 font-medium">Devices</th>
              <th className="text-right px-4 py-2.5 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {members.map((m) => {
              const displayRole =
                m.role_code === 'HIRING_MANAGER'
                  ? m.organisation_type === 'PUBLIC_SECTOR'
                    ? 'TPO'
                    : 'EMPLOYER'
                  : m.role_code;
              const overLimit = licence && m.active_devices > licence.max_devices_per_user;
              return (
                <tr key={m.user_role_id} className="hover:bg-[#F7F8FA]">
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#20252D]">{m.display_name || m.login_email}</div>
                    <div className="text-[11px] text-[#98A2B3]">{m.login_email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge variant="info">{displayRole}</StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-[#667085]">
                    {m.organisation_name ? `${m.organisation_name} (Org #${m.organisation_id})` : `Account #${m.account_id}`}
                    {m.valid_to && (
                      <div className="text-[10px] text-[#98A2B3]">until {new Date(m.valid_to).toLocaleDateString()}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge variant={m.has_seat_allocated ? 'success' : 'neutral'}>
                      {m.has_seat_allocated ? 'Seated' : 'No Seat'}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 font-mono">
                    <span className={overLimit ? 'text-[#C24141] font-semibold' : 'text-[#20252D]'}>
                      {m.active_devices}{licence ? ` / ${licence.max_devices_per_user}` : ''}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => revokeSeat.mutate(m.user_role_id)}
                      className="text-[#C24141] hover:underline font-medium"
                    >
                      Revoke
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
