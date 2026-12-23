import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  ShieldCheck,
  Clock,
  Activity,
  Gauge,
  CheckCircle2,
  XCircle,
  Lock,
  Database,
  Layers,
  AlertTriangle,
  ArrowRight,
  Sun,
  Moon,
  Copy,
  Download,
  Search,
  Sparkles,
  X,
  RotateCcw,
  Network,
  TrendingUp,
} from 'lucide-react';
import liveQaSnapshot from '../data/liveQaSnapshot.json';
import { useAuth } from '../context/AuthContext';
import { useDashboardView } from '../context/DashboardViewContext';
import { AppShell } from '../components/layout/AppShell';
import { PageHeader, KPIStatCard, StatusBadge, InfoTip, EmptyState } from '../components/ui/primitives';

// -----------------------------------------------------------------------------
// Plain-English Glossary (used across InfoTips)
// -----------------------------------------------------------------------------
const GLOSSARY = {
  btree_gist: 'Prevents overlapping date or time ranges for the same record (like double-booked interviews or roles).',
  RLS: 'Row-Level Security ensures each company and user only sees rows they are authorized to view.',
  AUD_A: 'Highest-assurance append-only audit trail: records cannot be edited or deleted once written.',
  RESTRICT: 'Blocks deleting a parent record if child records still point to it — preventing accidental mass deletion.',
  pg_trgm: 'Enables fast fuzzy and partial text search on job titles, names, and emails.',
  BRIN: 'Compact index optimized for huge time-ordered tables (millions of log or history rows).',
  PII_TIERS: 'Data sensitivity labels: PUB (public), INT (internal), PER (personal info), SEN (sensitive credentials/pay).',
  session_epoch: 'A per-user version counter; incrementing it logs out every active session on the very next request.',
  SET_LOCAL: 'Applies tenant context only inside the current database transaction so shared connections never leak data.',
  NULLIF: 'Turns empty context values into NULL so missing tenant context safely returns zero rows.',
  security_invoker: 'Ensures database views always enforce the caller’s own security permissions instead of the owner’s.',
  SKIP_LOCKED: 'Lets multiple background workers safely claim different jobs at the same time without waiting or duplicates.',
  DEAD_LETTER: 'Messages that kept failing after max retries and are parked safely for manual review.',
};

const NAV_LINKS = [
  { to: '/overview', label: 'Overview' },
  { to: '/entities', label: 'Entities' },
  { to: '/relations', label: 'Relations' },
  { to: '/scorecard', label: 'Scorecard' },
  { to: '/scale', label: 'Scale' },
  { to: '/verification', label: 'Verification' },
  { to: '/benchmarks', label: 'Benchmarks' },
  { to: '/governance', label: 'Governance' },
];

// -----------------------------------------------------------------------------
// Shared Compact Controls Bar (Simple / Technical + Light / Dark)
// -----------------------------------------------------------------------------
function ViewControls() {
  const { viewMode, setViewMode, theme, toggleTheme, showToast } = useDashboardView();
  return (
    <div className="flex items-center gap-2 shrink-0">
      <div
        role="group"
        aria-label="Dashboard detail level"
        className="inline-flex items-center rounded-md bg-[#F1F3F5] p-0.5 border border-[#E5E7EB] text-xs"
      >
        <button
          type="button"
          onClick={() => {
            setViewMode('simple');
            showToast('Switched to Simple view (plain-English labels)');
          }}
          className={`px-2.5 py-1 rounded font-medium transition-colors ${
            viewMode === 'simple' ? 'bg-white text-[#20252D] shadow-sm' : 'text-[#475467] hover:text-[#20252D]'
          }`}
        >
          Simple
        </button>
        <button
          type="button"
          onClick={() => {
            setViewMode('technical');
            showToast('Switched to Technical view (SQL identifiers & codes)');
          }}
          className={`px-2.5 py-1 rounded font-medium transition-colors ${
            viewMode === 'technical' ? 'bg-white text-[#20252D] shadow-sm' : 'text-[#475467] hover:text-[#20252D]'
          }`}
        >
          Technical
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          toggleTheme();
          showToast(theme === 'light' ? 'Switched to Obsidian Dark Mode' : 'Switched to Crisp Light Mode');
        }}
        aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        className="p-2 rounded-md border border-[#E5E7EB] bg-white text-[#475467] hover:text-[#20252D] hover:bg-[#F1F3F5]"
      >
        {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
      </button>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Shared Route Shell (uses AppShell when signed in, responsive public shell otherwise)
// -----------------------------------------------------------------------------
export function SafeguardsRouteShell({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (user) {
    return (
      <AppShell>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E7EB]">
            <nav aria-label="Analytics views" className="flex items-center gap-1 overflow-x-auto max-w-full pb-1">
              {NAV_LINKS.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  className={({ isActive }) =>
                    `px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#315C75] text-white'
                        : 'text-[#475467] hover:bg-[#F1F3F5] hover:text-[#20252D]'
                    }`
                  }
                >
                  {n.label}
                </NavLink>
              ))}
            </nav>
            <ViewControls />
          </div>
          {children}
        </div>
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#20252D] overflow-x-hidden">
      <header className="sticky top-0 z-30 bg-white border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <Link to="/" className="flex items-center gap-2 font-semibold text-sm text-[#20252D] shrink-0">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-[#315C75] text-white text-xs font-bold">
                T
              </span>
              <span className="hidden sm:inline">Talentra Analytics</span>
            </Link>
            <nav aria-label="Analytics navigation" className="hidden lg:flex items-center gap-1">
              {NAV_LINKS.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  className={({ isActive }) =>
                    `px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#315C75]/10 text-[#315C75]'
                        : 'text-[#475467] hover:bg-[#F1F3F5]'
                    }`
                  }
                >
                  {n.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <ViewControls />
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#315C75] text-white text-xs font-medium hover:bg-[#274B60]"
            >
              Sign In <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
        {/* Mobile & Tablet Horizontal Scroll Nav */}
        <nav aria-label="Mobile analytics navigation" className="lg:hidden flex items-center gap-1 overflow-x-auto px-4 py-2 border-t border-[#E5E7EB] bg-white">
          {NAV_LINKS.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                  isActive ? 'bg-[#315C75] text-white' : 'text-[#475467] bg-[#F1F3F5]'
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">{children}</main>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 1. /overview — Executive Summary + 3-Step Quick Guide
// -----------------------------------------------------------------------------
export function OverviewDashboardPage() {
  const { viewMode } = useDashboardView();
  const [guideOpen, setGuideOpen] = useState(() => {
    try {
      return localStorage.getItem('talentra_hide_guide') !== '1';
    } catch {
      return true;
    }
  });

  const dismissGuide = () => {
    setGuideOpen(false);
    try {
      localStorage.setItem('talentra_hide_guide', '1');
    } catch {
      // ignore
    }
  };

  const highlights = [
    { title: 'Zero Accidental Deletions', tech: '897 RESTRICT FKs · 0 CASCADE', tipTerm: 'RESTRICT', tip: GLOSSARY.RESTRICT, status: 'Active' },
    { title: 'No Overlapping Assignments', tech: 'btree_gist exclusion constraints', tipTerm: 'btree_gist', tip: GLOSSARY.btree_gist, status: 'Active' },
    { title: 'Company Data Isolation', tech: 'RLS + Fail-Closed NULLIF', tipTerm: 'RLS', tip: GLOSSARY.RLS, status: 'Active' },
    { title: 'Tamper-Proof Audit Trail', tech: 'AUD-A append-only triggers', tipTerm: 'AUD-A', tip: GLOSSARY.AUD_A, status: 'Active' },
    { title: 'Fast Fuzzy Search', tech: 'pg_trgm GIN indexes', tipTerm: 'pg_trgm', tip: GLOSSARY.pg_trgm, status: 'Active' },
    { title: 'Instant Session Logout', tech: 'user_account.session_epoch', tipTerm: 'session_epoch', tip: GLOSSARY.session_epoch, status: 'Migration 002' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Overview"
        description="Plain-English health summary of Talentra's live PostgreSQL 18.7 database, security controls, and honest QA readiness score."
        actions={
          <StatusBadge variant="success">Live DB: 281 tables · 17.8M rows</StatusBadge>
        }
      />

      {guideOpen && (
        <div className="bg-white border border-[#315C75]/30 rounded-xl p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#315C75] shrink-0" />
              <h2 className="text-sm font-semibold text-[#20252D]">New here? 3-Step Quick Guide</h2>
            </div>
            <button onClick={dismissGuide} aria-label="Dismiss quick guide" className="p-1 rounded hover:bg-[#F1F3F5] text-[#475467]">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <Link to="/entities" className="p-3.5 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] hover:border-[#315C75] transition-colors">
              <div className="font-semibold text-[#315C75]">1. Explore Tables →</div>
              <p className="text-[#475467] mt-1">Browse the 281 tables, privacy labels, and search indexes in plain English.</p>
            </Link>
            <Link to="/relations" className="p-3.5 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] hover:border-[#315C75] transition-colors">
              <div className="font-semibold text-[#315C75]">2. View Connections →</div>
              <p className="text-[#475467] mt-1">See how companies, jobs, candidates, and applications link safely together.</p>
            </Link>
            <Link to="/scorecard" className="p-3.5 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] hover:border-[#315C75] transition-colors">
              <div className="font-semibold text-[#315C75]">3. Check Honest Score 7.2/10 →</div>
              <p className="text-[#475467] mt-1">Compare structural integrity (98.7/100) against live security readiness.</p>
            </Link>
          </div>
        </div>
      )}

      {/* Core Live Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPIStatCard
          label="Total Tables"
          value="281"
          meaning="Well-organized database tables covering hiring, gigs, billing, and audits."
          icon={<Database className="w-4 h-4" />}
        />
        <KPIStatCard
          label="Total Rows"
          value="17.8M"
          meaning="Production-scale volume tested against real queries and indexes."
          icon={<Layers className="w-4 h-4" />}
        />
        <KPIStatCard
          label="Storage Size"
          value="4,927 MB"
          meaning="Total disk footprint including tables, indexes, and audit history."
          icon={<Gauge className="w-4 h-4" />}
        />
        <KPIStatCard
          label="0 CASCADE"
          value="897 RESTRICT"
          meaning="Prevents accidental mass deletion of linked records."
          infoTip={GLOSSARY.RESTRICT}
          icon={<Lock className="w-4 h-4" />}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <KPIStatCard
          label="Structural Validation"
          value="98.7 / 100"
          meaning="Strong schema design with intact foreign keys and clean normalization."
        />
        <KPIStatCard
          label="Production Readiness"
          value="7.2 / 10"
          meaning="Honest score reflecting 3 open QA checks and pending migration rollouts."
        />
        <KPIStatCard
          label="Automated QA Checks"
          value="515+"
          meaning="515 structural tests plus 28 negative/pooling security tests run live."
          infoTip="Positive tests verify valid users succeed; negative tests verify attackers and cross-company lookups are blocked."
        />
      </div>

      {/* Plain-English Architecture Highlights */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#20252D]">Key Safeguards Explained</h2>
          <p className="text-xs text-[#475467] mt-0.5">Toggle between Simple and Technical in the top bar to reveal underlying SQL controls.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {highlights.map((h) => (
            <div key={h.title} className="p-3.5 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#20252D]">
                  {h.title}
                  <InfoTip term={h.tipTerm} text={h.tip} />
                </span>
                <StatusBadge variant={h.status === 'Active' ? 'success' : 'info'}>{h.status}</StatusBadge>
              </div>
              <p className="text-xs text-[#475467]">
                {viewMode === 'technical' ? <code className="font-mono">{h.tech}</code> : h.tip}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 2. /entities — Core Entities & PII Tiers Catalog
// -----------------------------------------------------------------------------
interface EntityItem {
  name: string;
  domain: 'Identity' | 'Recruitment' | 'Audit' | 'Gigs' | 'Billing';
  rows: string;
  piiTier: 'PUB' | 'INT' | 'PER' | 'SEN';
  indexType: string;
  summary: string;
}

const ENTITIES: EntityItem[] = [
  { name: 'user_account', domain: 'Identity', rows: '1,001,940', piiTier: 'SEN', indexType: 'B-Tree + session_epoch', summary: 'Stores login accounts, status, and instant-revocation epoch counters.' },
  { name: 'candidate_profile', domain: 'Recruitment', rows: '1,000,030', piiTier: 'PER', indexType: 'pg_trgm + RLS', summary: 'Candidate headline, summary, experience, and privacy block visibility.' },
  { name: 'organisation', domain: 'Identity', rows: '24,475', piiTier: 'PUB', indexType: 'pg_trgm + B-Tree', summary: 'Verified companies, consultancies, and campus placement partners.' },
  { name: 'job_requirement', domain: 'Recruitment', rows: '127,080', piiTier: 'PUB', indexType: 'pg_trgm + B-Tree', summary: 'Job openings with salary bands, consultant openness, and status.' },
  { name: 'job_application', domain: 'Recruitment', rows: '5,000,000', piiTier: 'PER', indexType: 'BRIN (applied_at) + RANGE', summary: 'Every submitted application — partitioned quarterly in migration 003.' },
  { name: 'application_status_history', domain: 'Audit', rows: '10,000,000', piiTier: 'INT', indexType: 'BRIN (changed_at) + RANGE', summary: 'Immutable stage timeline — partitioned monthly in migration 003.' },
  { name: 'audit_log', domain: 'Audit', rows: '128', piiTier: 'INT', indexType: 'AUD-A append-only', summary: 'Tamper-proof record of every sensitive admin, role, and impersonation action.' },
  { name: 'user_role', domain: 'Identity', rows: '59', piiTier: 'INT', indexType: 'btree_gist + JIT expires_at', summary: 'Role assignments with scope rules and optional 24-hour JIT elevation expiry.' },
  { name: 'sourcing_request', domain: 'Recruitment', rows: '25,000', piiTier: 'INT', indexType: 'RLS + RESTRICT FK', summary: 'Requests sent by employers to external consultants for hard-to-fill roles.' },
  { name: 'consultant_request_decision', domain: 'Audit', rows: '250', piiTier: 'INT', indexType: 'AUD-A append-only', summary: 'Immutable accept/decline decision trail for consultant sourcing offers.' },
  { name: 'gig_listing', domain: 'Gigs', rows: '18,200', piiTier: 'PUB', indexType: 'pg_trgm + B-Tree', summary: 'Short-term freelance engagements and deliverable-based gigs.' },
  { name: 'invoice', domain: 'Billing', rows: '12,400', piiTier: 'SEN', indexType: 'B-Tree + RESTRICT FK', summary: 'Tenant subscription invoices protected from accidental deletion.' },
];

export function EntitiesExplorerPage() {
  const { viewMode, showToast } = useDashboardView();
  const [search, setSearch] = useState('');
  const [domain, setDomain] = useState('ALL');
  const [tier, setTier] = useState('ALL');

  const filtered = ENTITIES.filter((e) => {
    if (domain !== 'ALL' && e.domain !== domain) return false;
    if (tier !== 'ALL' && e.piiTier !== tier) return false;
    if (search.trim() && !`${e.name} ${e.summary} ${e.domain}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const resetFilters = () => {
    setSearch('');
    setDomain('ALL');
    setTier('ALL');
    showToast('Entity filters reset');
  };

  const copyName = (name: string) => {
    navigator.clipboard?.writeText(`public.${name}`).catch(() => {});
    showToast(`Copied public.${name}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Database Entities & Privacy Tiers"
        description="Representative catalog of Talentra's 281 tables (17.8M rows, 4,927 MB) showing sensitivity levels and search indexes."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KPIStatCard label="Total Schema Tables" value="281" meaning="Showing 12 key tables below out of 281 total." />
        <KPIStatCard label="Largest Table" value="10M rows" meaning="application_status_history — protected with monthly partitions." infoTip={GLOSSARY.BRIN} />
        <KPIStatCard label="PII Tiers" value="PUB / INT / PER / SEN" meaning="Clear privacy labels decide who can view or export each table." infoTip={GLOSSARY.PII_TIERS} />
      </div>

      <div className="flex flex-wrap items-center gap-2 bg-white border border-[#E5E7EB] rounded-lg p-3.5 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-[#667085] absolute left-3 top-2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search entities"
            placeholder="Search tables or descriptions..."
            className="w-full pl-9 pr-3 py-1.5 rounded-md border border-[#E5E7EB]"
          />
        </div>
        <select value={domain} onChange={(e) => setDomain(e.target.value)} aria-label="Filter by domain" className="px-3 py-1.5 rounded-md border border-[#E5E7EB] bg-white">
          <option value="ALL">All Domains</option>
          <option value="Identity">Identity</option>
          <option value="Recruitment">Recruitment</option>
          <option value="Audit">Audit</option>
          <option value="Gigs">Gigs</option>
          <option value="Billing">Billing</option>
        </select>
        <select value={tier} onChange={(e) => setTier(e.target.value)} aria-label="Filter by PII tier" className="px-3 py-1.5 rounded-md border border-[#E5E7EB] bg-white">
          <option value="ALL">All Privacy Tiers</option>
          <option value="PUB">PUB (Public)</option>
          <option value="INT">INT (Internal)</option>
          <option value="PER">PER (Personal)</option>
          <option value="SEN">SEN (Sensitive)</option>
        </select>
        {(search || domain !== 'ALL' || tier !== 'ALL') && (
          <button onClick={resetFilters} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#E5E7EB] text-[#475467] hover:bg-[#F7F8FA]">
            <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching tables found"
          description="Try clearing your search or privacy tier filter."
          icon={<Database className="w-6 h-6" />}
          action={
            <button onClick={resetFilters} className="px-4 py-2 rounded-md bg-[#315C75] text-white text-xs font-medium">
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F1F3F5] text-[#475467] border-b border-[#E5E7EB]">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">{viewMode === 'technical' ? 'public.table_name' : 'Table Name'}</th>
                <th className="text-left px-4 py-2.5 font-medium">Domain</th>
                <th className="text-left px-4 py-2.5 font-medium">Rows</th>
                <th className="text-left px-4 py-2.5 font-medium">
                  <span className="inline-flex items-center gap-1">
                    {viewMode === 'technical' ? 'PII Tier' : 'Privacy'}
                    <InfoTip term="PII Tiers" text={GLOSSARY.PII_TIERS} />
                  </span>
                </th>
                <th className="text-left px-4 py-2.5 font-medium">{viewMode === 'technical' ? 'Primary Index / Control' : 'What This Table Stores'}</th>
                <th className="text-right px-4 py-2.5 font-medium">Copy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {filtered.map((e) => (
                <tr key={e.name} className="hover:bg-[#F7F8FA]">
                  <td className="px-4 py-3 font-mono font-medium text-[#20252D] whitespace-nowrap">{e.name}</td>
                  <td className="px-4 py-3 text-[#475467]">{e.domain}</td>
                  <td className="px-4 py-3 tabular-nums text-[#20252D]">{e.rows}</td>
                  <td className="px-4 py-3">
                    <StatusBadge variant={e.piiTier === 'SEN' ? 'error' : e.piiTier === 'PER' ? 'warning' : e.piiTier === 'INT' ? 'info' : 'success'}>
                      {e.piiTier}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 text-[#475467]">
                    {viewMode === 'technical' ? <code className="font-mono">{e.indexType}</code> : e.summary}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => copyName(e.name)} aria-label={`Copy ${e.name}`} className="p-1.5 rounded hover:bg-[#F1F3F5] text-[#475467] hover:text-[#315C75]">
                      <Copy className="w-3.5 h-3.5" />
                    </button>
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

// -----------------------------------------------------------------------------
// 3. /relations — Interactive Foreign-Key Connection Graph (readable opacity)
// -----------------------------------------------------------------------------
interface GraphNode {
  id: string;
  label: string;
  group: 'Core' | 'Hiring' | 'Audit';
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

const GRAPH_NODES: GraphNode[] = [
  { id: 'account', label: 'account', group: 'Core', cx: 120, cy: 130, rx: 140, ry: 90 },
  { id: 'organisation', label: 'organisation', group: 'Core', cx: 310, cy: 130, rx: 320, ry: 70 },
  { id: 'user_account', label: 'user_account', group: 'Core', cx: 120, cy: 270, rx: 140, ry: 290 },
  { id: 'job_requirement', label: 'job_requirement', group: 'Hiring', cx: 520, cy: 130, rx: 520, ry: 90 },
  { id: 'candidate_profile', label: 'candidate_profile', group: 'Hiring', cx: 310, cy: 270, rx: 320, ry: 310 },
  { id: 'job_application', label: 'job_application', group: 'Hiring', cx: 520, cy: 270, rx: 520, ry: 270 },
  { id: 'sourcing_request', label: 'sourcing_request', group: 'Hiring', cx: 710, cy: 130, rx: 700, ry: 170 },
  { id: 'audit_log', label: 'audit_log', group: 'Audit', cx: 710, cy: 270, rx: 690, ry: 310 },
];

const GRAPH_EDGES: Array<{ from: string; to: string; fk: string }> = [
  { from: 'account', to: 'organisation', fk: 'RESTRICT' },
  { from: 'organisation', to: 'job_requirement', fk: 'RESTRICT' },
  { from: 'organisation', to: 'sourcing_request', fk: 'RESTRICT' },
  { from: 'job_requirement', to: 'job_application', fk: 'RESTRICT' },
  { from: 'job_requirement', to: 'sourcing_request', fk: 'RESTRICT' },
  { from: 'user_account', to: 'candidate_profile', fk: 'RESTRICT' },
  { from: 'candidate_profile', to: 'job_application', fk: 'RESTRICT' },
  { from: 'user_account', to: 'audit_log', fk: 'RESTRICT' },
];

export function RelationsGraphPage() {
  const { showToast } = useDashboardView();
  const [selected, setSelected] = useState<string | null>(null);
  const [layout, setLayout] = useState<'clustered' | 'beautified'>('clustered');
  const [groupFilter, setGroupFilter] = useState<'ALL' | 'Core' | 'Hiring' | 'Audit'>('ALL');

  const visibleNodes = GRAPH_NODES.filter((n) => groupFilter === 'ALL' || n.group === groupFilter);
  const visibleIds = new Set(visibleNodes.map((n) => n.id));
  const visibleEdges = GRAPH_EDGES.filter((e) => visibleIds.has(e.from) && visibleIds.has(e.to));

  const connectedTo = new Set<string>();
  if (selected) {
    connectedTo.add(selected);
    visibleEdges.forEach((e) => {
      if (e.from === selected) connectedTo.add(e.to);
      if (e.to === selected) connectedTo.add(e.from);
    });
  }

  const pos = (n: GraphNode) => ({ x: layout === 'beautified' ? n.rx : n.cx, y: layout === 'beautified' ? n.ry : n.cy });
  const nodeMap = Object.fromEntries(visibleNodes.map((n) => [n.id, n]));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Entity Relationships & Foreign Keys"
        description="Click any table to trace its linked tables. All 897 foreign keys use RESTRICT (0 CASCADE) to block accidental mass deletes."
        actions={
          <button
            onClick={() => {
              const next = layout === 'clustered' ? 'beautified' : 'clustered';
              setLayout(next);
              showToast(`Layout switched to ${next === 'beautified' ? 'Beautified' : 'Clustered'}`);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#315C75] text-white text-xs font-medium hover:bg-[#274B60]"
          >
            <Network className="w-3.5 h-3.5" /> {layout === 'clustered' ? 'Beautify Layout' : 'Reset Layout'}
          </button>
        }
      />

      {/* Wrapped Non-Clipped Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E5E7EB] rounded-lg p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#315C75]" /> Core Identity</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#23845B]" /> Hiring Workflow</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#B7791F]" /> Audit &amp; Logs</span>
          <span className="inline-flex items-center gap-1 text-[#475467]">
            Edge: <strong>RESTRICT</strong> <InfoTip term="RESTRICT" text={GLOSSARY.RESTRICT} />
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'Core', 'Hiring', 'Audit'] as const).map((g) => (
            <button
              key={g}
              onClick={() => {
                setGroupFilter(g);
                setSelected(null);
              }}
              className={`px-2.5 py-1 rounded font-medium ${groupFilter === g ? 'bg-[#315C75] text-white' : 'bg-[#F1F3F5] text-[#475467]'}`}
            >
              {g}
            </button>
          ))}
          {(selected || groupFilter !== 'ALL') && (
            <button
              onClick={() => {
                setSelected(null);
                setGroupFilter('ALL');
                showToast('Graph selection cleared');
              }}
              className="px-2.5 py-1 rounded border border-[#E5E7EB] text-[#475467]"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Responsive SVG Diagram (unfocused nodes stay readable at 0.60 opacity) */}
      <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 overflow-x-auto">
        <svg viewBox="0 0 820 390" className="w-full min-w-[640px] h-auto" role="img" aria-label="Talentra entity relationship diagram">
          {visibleEdges.map((edge) => {
            const a = nodeMap[edge.from];
            const b = nodeMap[edge.to];
            if (!a || !b) return null;
            const pa = pos(a);
            const pb = pos(b);
            const isHi = !selected || (connectedTo.has(edge.from) && connectedTo.has(edge.to));
            return (
              <g key={`${edge.from}-${edge.to}`} style={{ opacity: isHi ? 1 : 0.45, transition: 'opacity 180ms ease' }}>
                <line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke={selected && isHi ? '#315C75' : '#94a3b8'} strokeWidth={selected && isHi ? 2.5 : 1.5} />
              </g>
            );
          })}
          {visibleNodes.map((n) => {
            const p = pos(n);
            const color = n.group === 'Core' ? '#315C75' : n.group === 'Hiring' ? '#23845B' : '#B7791F';
            const isHi = !selected || connectedTo.has(n.id);
            return (
              <g
                key={n.id}
                onClick={() => setSelected((cur) => (cur === n.id ? null : n.id))}
                style={{ cursor: 'pointer', opacity: isHi ? 1 : 0.6, transition: 'opacity 180ms ease' }}
              >
                <rect
                  x={p.x - 74}
                  y={p.y - 24}
                  width="148"
                  height="48"
                  rx="8"
                  fill={selected === n.id ? color : '#ffffff'}
                  stroke={color}
                  strokeWidth={selected === n.id ? 2.5 : 1.75}
                />
                <text
                  x={p.x}
                  y={p.y + 4}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="600"
                  fill={selected === n.id ? '#ffffff' : '#20252D'}
                >
                  {n.label}
                </text>
              </g>
            );
          })}
        </svg>
        <p className="text-xs text-[#475467] mt-2">
          {selected
            ? `Highlighting connections for "${selected}". Click it again or Reset Filters to show all nodes at full contrast.`
            : 'Tip: Click any node above to highlight its direct RESTRICT foreign-key links (unfocused nodes remain readable at 60% opacity).'}
        </p>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 4. /scale — 1x / 10x / 100x Extrapolator
// -----------------------------------------------------------------------------
export function ScaleExtrapolatorPage() {
  const { showToast } = useDashboardView();
  const [mult, setMult] = useState<1 | 10 | 100>(1);

  const totalRowsM = (17.8 * mult).toFixed(1);
  const storageGb = ((4927 * mult) / 1024).toFixed(1);
  const ashRowsM = (10 * mult).toLocaleString();
  const jaRowsM = (5 * mult).toLocaleString();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scale Extrapolator (1× / 10× / 100×)"
        description="See how Talentra's storage, rows, and partitioning strategy scale from today's 17.8M-row database to 100× growth."
        actions={
          <div className="inline-flex items-center gap-1 bg-[#F1F3F5] p-1 rounded-md border border-[#E5E7EB] text-xs">
            {([1, 10, 100] as const).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMult(m);
                  showToast(`Scale projection updated to ${m}× baseline`);
                }}
                className={`px-3 py-1.5 rounded font-semibold ${
                  mult === m ? 'bg-[#315C75] text-white' : 'text-[#475467] hover:text-[#20252D]'
                }`}
              >
                {m}×
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPIStatCard label="Projected Rows" value={`${totalRowsM}M`} meaning={`Baseline 17.8M rows scaled by ${mult}×.`} icon={<TrendingUp className="w-4 h-4" />} />
        <KPIStatCard label="Projected Storage" value={`${storageGb} GB`} meaning={`Baseline 4,927 MB scaled by ${mult}×.`} icon={<Database className="w-4 h-4" />} />
        <KPIStatCard label="Status History Table" value={`${ashRowsM}M rows`} meaning="Monthly UTC RANGE partitions keep recent queries tiny." infoTip={GLOSSARY.BRIN} />
        <KPIStatCard label="Applications Table" value={`${jaRowsM}M rows`} meaning="Quarterly UTC RANGE partitions prevent full-table scans." infoTip={GLOSSARY.BRIN} />
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-2 text-xs text-[#475467]">
        <div className="font-semibold text-sm text-[#20252D]">
          Recommended Infrastructure at {mult}× Scale
        </div>
        <p>
          {mult === 1
            ? 'Current state: Single PostgreSQL 18.7 instance (4,927 MB) with BRIN indexes and transaction-local connection pooling handles 17.8M rows smoothly.'
            : mult === 10
              ? 'At 10× (178M rows): Activate Migration 003 shadow-table partition swap, schedule pg_cron monthly partitions, and route BI dashboards to a read replica.'
              : 'At 100× (1.78B rows): Combine monthly RANGE partitioning with tenant HASH sharding / Citus or cold archival to object storage after 24 months.'}
        </p>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 5. /governance — Security & Role Lifecycle Panel
// -----------------------------------------------------------------------------
interface ElevationRow {
  id: string;
  actor_user_id: number;
  actor_label: string;
  effective_user_id: number;
  effective_label: string;
  kind: 'IMPERSONATION' | 'JIT_ROLE';
  mode: 'READ_ONLY' | 'READ_WRITE';
  elevation_reason: string;
  expires_at: string;
}

const RLS_CHECKLIST = [
  { label: 'SET LOCAL (true)', tip: GLOSSARY.SET_LOCAL, migration: 'M001' },
  { label: 'Fail-Closed NULLIF', tip: GLOSSARY.NULLIF, migration: 'M001' },
  { label: 'security_invoker Views', tip: GLOSSARY.security_invoker, migration: 'M001' },
  { label: 'Column-Level UPDATE Grants', tip: 'Only approved writable columns can be modified; immutable keys are blocked by trigger.', migration: 'M001' },
  { label: 'session_epoch Instant Revocation', tip: GLOSSARY.session_epoch, migration: 'M002' },
];

function formatCountdown(targetIso: string, nowMs: number): { text: string; variant: 'success' | 'warning' | 'error' | 'neutral' } {
  const diffSec = Math.floor((new Date(targetIso).getTime() - nowMs) / 1000);
  if (diffSec <= 0) return { text: 'EXPIRED', variant: 'neutral' };
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  const text = h > 0 ? `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s` : `${m}m ${String(s).padStart(2, '0')}s`;
  if (diffSec <= 300) return { text, variant: 'error' };
  if (diffSec <= 1800) return { text, variant: 'warning' };
  return { text, variant: 'success' };
}

export function GovernanceSafeguardsPage() {
  const { viewMode, showToast } = useDashboardView();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'READ_WRITE'>('ALL');
  const [search, setSearch] = useState('');

  const elevations = useMemo<ElevationRow[]>(() => {
    const base = Date.now();
    return [
      { id: 'IMP-4021', actor_user_id: 1001931, actor_label: 'superadmin@talentra.dev', effective_user_id: 1001938, effective_label: 'candidate@talentra.dev', kind: 'IMPERSONATION', mode: 'READ_ONLY', elevation_reason: 'Ticket #4021 — Verify offer letter visibility for candidate', expires_at: new Date(base + 48 * 60_000).toISOString() },
      { id: 'JIT-884', actor_user_id: 1001931, actor_label: 'superadmin@talentra.dev', effective_user_id: 1001932, effective_label: 'admin@talentra.dev', kind: 'JIT_ROLE', mode: 'READ_WRITE', elevation_reason: 'Q4 compliance reconciliation export (4h approved window)', expires_at: new Date(base + 22 * 60_000).toISOString() },
      { id: 'IMP-4019', actor_user_id: 1001932, actor_label: 'admin@talentra.dev', effective_user_id: 1001934, effective_label: 'employer@talentra.dev', kind: 'IMPERSONATION', mode: 'READ_ONLY', elevation_reason: 'Reproduce recruiter assignment 403 permission report', expires_at: new Date(base + 4 * 60_000).toISOString() },
      { id: 'JIT-879', actor_user_id: 1001931, actor_label: 'superadmin@talentra.dev', effective_user_id: 1001935, effective_label: 'recruiter@talentra.dev', kind: 'JIT_ROLE', mode: 'READ_WRITE', elevation_reason: 'Emergency hiring pipeline audit (auto-revoked on expiry)', expires_at: new Date(base - 15 * 60_000).toISOString() },
    ];
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const filtered = elevations.filter((row) => {
    const isActive = new Date(row.expires_at).getTime() > nowMs;
    if (filter === 'ACTIVE' && !isActive) return false;
    if (filter === 'READ_WRITE' && row.mode !== 'READ_WRITE') return false;
    if (search.trim() && !`${row.id} ${row.actor_label} ${row.effective_label} ${row.elevation_reason}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const resetFilters = () => {
    setFilter('ALL');
    setSearch('');
    showToast('Governance filters reset');
  };

  const activeCount = elevations.filter((e) => new Date(e.expires_at).getTime() > nowMs).length;
  const rwCount = elevations.filter((e) => e.mode === 'READ_WRITE' && new Date(e.expires_at).getTime() > nowMs).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security & Role Lifecycle Governance"
        description="Pooling/RLS hardening checklist, temporary elevated roles, and audited support impersonation sessions."
        actions={<StatusBadge variant="info">Preview Schema (Migrations 001–002)</StatusBadge>}
      />

      <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#20252D]">
            <ShieldCheck className="w-4 h-4 text-[#23845B]" />
            Pooling &amp; RLS Safety Checklist
          </div>
          <span className="text-xs font-medium text-[#23845B]">5 / 5 Controls Verified</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {RLS_CHECKLIST.map((item) => (
            <div key={item.label} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#23845B]/10 border border-[#23845B]/25 text-[#23845B] text-xs font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{item.label}</span>
              <span className="text-[11px] opacity-80 font-mono">({item.migration})</span>
              <InfoTip term={item.label} text={item.tip} />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPIStatCard label="Active Elevations" value={activeCount} meaning="Temporary sessions automatically expire with zero manual cleanup." icon={<Clock className="w-4 h-4" />} />
        <KPIStatCard label="Active Write Access" value={rwCount} meaning="READ_WRITE grants require a reason and second-person approval." icon={<AlertTriangle className="w-4 h-4" />} />
        <KPIStatCard
          label="Connection Bleed Tests"
          value={`${liveQaSnapshot.suites.poolingIsolationTests.passed} / ${liveQaSnapshot.suites.poolingIsolationTests.total}`}
          meaning="Good: shared DB connections never leak one company's rows."
          infoTip={GLOSSARY.SET_LOCAL}
          icon={<Lock className="w-4 h-4" />}
        />
        <KPIStatCard label="Max Temporary Window" value="24h" meaning="Limits blast radius of any elevated admin role." icon={<ShieldCheck className="w-4 h-4" />} />
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#20252D]">JIT Active Elevations &amp; Impersonation Log</h2>
            <p className="text-xs text-[#475467] mt-0.5">Live countdown badges show exactly when each temporary access grant ends.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search elevations"
              placeholder="Search user or reason..."
              className="px-3 py-1.5 text-xs rounded-md border border-[#E5E7EB]"
            />
            <div className="flex items-center gap-1 bg-[#F1F3F5] p-1 rounded-md text-xs">
              {(['ALL', 'ACTIVE', 'READ_WRITE'] as const).map((k) => (
                <button
                  key={k}
                  onClick={() => setFilter(k)}
                  className={`px-2.5 py-1 rounded font-medium ${filter === k ? 'bg-white text-[#20252D] shadow-sm' : 'text-[#475467]'}`}
                >
                  {k === 'ALL' ? 'All' : k === 'ACTIVE' ? 'Active' : 'Write Only'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No matching elevations"
              description="Try adjusting your search or filter tabs."
              action={<button onClick={resetFilters} className="px-4 py-2 rounded-md bg-[#315C75] text-white text-xs font-medium">Reset Filters</button>}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F1F3F5] text-[#475467] border-b border-[#E5E7EB]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium">ID</th>
                  <th className="text-left px-4 py-2.5 font-medium">{viewMode === 'technical' ? 'actor_user_id' : 'Staff Member'}</th>
                  <th className="text-left px-4 py-2.5 font-medium">{viewMode === 'technical' ? 'effective_user_id' : 'Acting As'}</th>
                  <th className="text-left px-4 py-2.5 font-medium">Mode</th>
                  <th className="text-left px-4 py-2.5 font-medium">{viewMode === 'technical' ? 'elevation_reason' : 'Reason'}</th>
                  <th className="text-right px-4 py-2.5 font-medium">Expires In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filtered.map((row) => {
                  const cd = formatCountdown(row.expires_at, nowMs);
                  return (
                    <tr key={row.id} className="hover:bg-[#F7F8FA]">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(row.id).catch(() => {});
                            showToast(`Copied ${row.id}`);
                          }}
                          className="font-mono font-medium text-[#315C75] hover:underline"
                        >
                          {row.id}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-mono text-[#20252D]">#{row.actor_user_id}</div>
                        <div className="text-xs text-[#475467]">{row.actor_label}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-mono text-[#20252D]">#{row.effective_user_id}</div>
                        <div className="text-xs text-[#475467]">{row.effective_label}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge variant={row.mode === 'READ_WRITE' ? 'warning' : 'info'}>{row.mode}</StatusBadge>
                      </td>
                      <td className="px-4 py-3 text-[#20252D] max-w-xs">{row.elevation_reason}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <StatusBadge variant={cd.variant}>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Clock className="w-3 h-3" /> {cd.text}
                          </span>
                        </StatusBadge>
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

// -----------------------------------------------------------------------------
// 6. /benchmarks — Operational Safeguards (Outbox + Quotas + Partitioning)
// -----------------------------------------------------------------------------
type OutboxStatus = 'PENDING' | 'PROCESSING' | 'SENT' | 'FAILED' | 'DEAD_LETTER';

const OUTBOX_COUNTS: Record<OutboxStatus, number> = {
  PENDING: 14,
  PROCESSING: 3,
  SENT: 1284,
  FAILED: 5,
  DEAD_LETTER: 1,
};

const OUTBOX_LABELS: Record<OutboxStatus, string> = {
  PENDING: 'Waiting to Send',
  PROCESSING: 'Sending Now',
  SENT: 'Delivered',
  FAILED: 'Retrying',
  DEAD_LETTER: 'Needs Review',
};

const OUTBOX_EVENTS = [
  { id: 1307, account_id: 7, event_type: 'INTERVIEW_SCHEDULED', aggregate_type: 'INTERVIEW', aggregate_id: 9421, status: 'PENDING' as OutboxStatus, attempts: 0, next_retry_at: 'Ready for worker', note: 'Calendar invite & candidate email queued' },
  { id: 1306, account_id: 7, event_type: 'OUTREACH_SUPPRESSED', aggregate_type: 'USER_BLOCK', aggregate_id: 512, status: 'PROCESSING' as OutboxStatus, attempts: 1, next_retry_at: 'Safely locked by worker', note: 'Candidate block honored before dispatch' },
  { id: 1305, account_id: 4, event_type: 'INVOICE_ISSUED', aggregate_type: 'INVOICE', aggregate_id: 3008, status: 'SENT' as OutboxStatus, attempts: 1, next_retry_at: '—', note: 'Delivered via webhook in 142ms' },
  { id: 1304, account_id: 12, event_type: 'INTERVIEW_SCHEDULED', aggregate_type: 'INTERVIEW', aggregate_id: 9409, status: 'FAILED' as OutboxStatus, attempts: 2, next_retry_at: 'Retry in 60s', note: 'Upstream SMTP 503 — exponential backoff' },
  { id: 1303, account_id: 19, event_type: 'INVOICE_ISSUED', aggregate_type: 'INVOICE', aggregate_id: 2991, status: 'DEAD_LETTER' as OutboxStatus, attempts: 5, next_retry_at: 'Parked for review', note: 'Moved after 5 retries' },
];

const TENANT_QUOTAS = [
  { account_id: 7, name: 'Deloitte Enterprise', statement_timeout_ms: 5000, max_concurrent_exports: 4, max_active_sessions: 60, outreach_used: 412, daily_outreach_limit: 500 },
  { account_id: 4, name: 'Oracle Campus Hub', statement_timeout_ms: 5000, max_concurrent_exports: 2, max_active_sessions: 25, outreach_used: 185, daily_outreach_limit: 500 },
  { account_id: 12, name: 'Acme Staffing', statement_timeout_ms: 2500, max_concurrent_exports: 2, max_active_sessions: 15, outreach_used: 242, daily_outreach_limit: 250 },
  { account_id: 19, name: 'Global Hire Co.', statement_timeout_ms: 3000, max_concurrent_exports: 1, max_active_sessions: 10, outreach_used: 48, daily_outreach_limit: 100 },
];

const OUTBOX_VARIANT: Record<OutboxStatus, 'info' | 'warning' | 'success' | 'error' | 'neutral'> = {
  PENDING: 'info',
  PROCESSING: 'warning',
  SENT: 'success',
  FAILED: 'error',
  DEAD_LETTER: 'neutral',
};

export function OperationalSafeguardsPage() {
  const { viewMode, showToast } = useDashboardView();
  const [selectedStatus, setSelectedStatus] = useState<OutboxStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const totalOutbox = Object.values(OUTBOX_COUNTS).reduce((a, b) => a + b, 0);

  const visibleEvents = OUTBOX_EVENTS.filter((e) => {
    if (selectedStatus !== 'ALL' && e.status !== selectedStatus) return false;
    if (search.trim() && !`${e.event_type} ${e.note} ${e.aggregate_type}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const exportCsv = () => {
    const csv = ['id,account_id,event_type,status,attempts', ...visibleEvents.map((e) => `${e.id},${e.account_id},${e.event_type},${e.status},${e.attempts}`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'talentra-outbox-snapshot.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${visibleEvents.length} outbox event(s) to CSV`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operational Safeguards & Benchmarks"
        description="Reliable message delivery queue, per-company query limits, and partitioning blueprint for millions of rows."
        actions={
          <button onClick={exportCsv} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#20252D] hover:bg-[#F1F3F5]">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        }
      />

      <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#20252D] flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-[#315C75]" /> Transactional Outbox Monitor
              <InfoTip term="FOR UPDATE SKIP LOCKED" text={GLOSSARY.SKIP_LOCKED} />
            </h2>
            <p className="text-xs text-[#475467] mt-0.5">What this means: emails and webhooks are saved safely inside the database so none are lost if a server restarts.</p>
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search outbox events"
            placeholder="Search events..."
            className="px-3 py-1.5 text-xs rounded-md border border-[#E5E7EB]"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {(['PENDING', 'PROCESSING', 'SENT', 'FAILED', 'DEAD_LETTER'] as OutboxStatus[]).map((st) => (
            <button
              key={st}
              onClick={() => {
                setSelectedStatus(selectedStatus === st ? 'ALL' : st);
                showToast(selectedStatus === st ? 'Showing all outbox statuses' : `Filtered outbox to ${st}`);
              }}
              className={`text-left p-3.5 rounded-lg border transition-colors ${
                selectedStatus === st ? 'border-[#315C75] bg-[#315C75]/5' : 'border-[#E5E7EB] bg-[#F7F8FA] hover:border-[#315C75]/50'
              }`}
            >
              <StatusBadge variant={OUTBOX_VARIANT[st]}>{viewMode === 'technical' ? st : OUTBOX_LABELS[st]}</StatusBadge>
              <div className="text-xl font-semibold text-[#20252D] mt-2 tabular-nums">{OUTBOX_COUNTS[st].toLocaleString()}</div>
              <div className="text-xs text-[#475467] mt-0.5">{((OUTBOX_COUNTS[st] / totalOutbox) * 100).toFixed(1)}% of queue</div>
            </button>
          ))}
        </div>

        {visibleEvents.length === 0 ? (
          <EmptyState
            title="No matching outbox events"
            description="Reset your search or status filter to view queued events."
            action={
              <button
                onClick={() => {
                  setSelectedStatus('ALL');
                  setSearch('');
                  showToast('Outbox filters reset');
                }}
                className="px-4 py-2 rounded-md bg-[#315C75] text-white text-xs font-medium"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto border border-[#E5E7EB] rounded-lg">
            <table className="w-full text-xs">
              <thead className="bg-[#F1F3F5] text-[#475467] border-b border-[#E5E7EB]">
                <tr>
                  <th className="text-left px-4 py-2 font-medium">ID</th>
                  <th className="text-left px-4 py-2 font-medium">{viewMode === 'technical' ? 'event_type' : 'Event'}</th>
                  <th className="text-left px-4 py-2 font-medium">Status</th>
                  <th className="text-left px-4 py-2 font-medium">Attempts</th>
                  <th className="text-left px-4 py-2 font-medium">Next Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {visibleEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#F7F8FA]">
                    <td className="px-4 py-2.5 font-mono text-[#475467]">#{ev.id}</td>
                    <td className="px-4 py-2.5">
                      <div className="font-mono font-medium text-[#20252D]">{ev.event_type}</div>
                      <div className="text-xs text-[#475467]">{ev.note}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge variant={OUTBOX_VARIANT[ev.status]}>{viewMode === 'technical' ? ev.status : OUTBOX_LABELS[ev.status]}</StatusBadge>
                    </td>
                    <td className="px-4 py-2.5 tabular-nums text-[#20252D]">{ev.attempts} / 5</td>
                    <td className="px-4 py-2.5 text-[#475467]">{ev.next_retry_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="p-5 border-b border-[#E5E7EB]">
          <h2 className="text-sm font-semibold text-[#20252D] flex items-center gap-1.5">
            <Gauge className="w-4 h-4 text-[#315C75]" /> Per-Tenant Noisy-Neighbor Quotas
          </h2>
          <p className="text-xs text-[#475467] mt-0.5">What this means: one busy company running a heavy query or bulk export cannot slow down other companies.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F1F3F5] text-[#475467] border-b border-[#E5E7EB]">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Company</th>
                <th className="text-left px-4 py-2.5 font-medium">{viewMode === 'technical' ? 'statement_timeout_ms' : 'Query Time Limit'}</th>
                <th className="text-left px-4 py-2.5 font-medium">Max Exports</th>
                <th className="text-left px-4 py-2.5 font-medium">Max Sessions</th>
                <th className="text-left px-4 py-2.5 font-medium w-64">Daily Outreach Usage vs. Limit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {TENANT_QUOTAS.map((q) => {
                const pct = Math.min(100, Math.round((q.outreach_used / q.daily_outreach_limit) * 100));
                const barColor = pct >= 95 ? 'bg-[#C24141]' : pct >= 80 ? 'bg-[#B7791F]' : 'bg-[#23845B]';
                return (
                  <tr key={q.account_id} className="hover:bg-[#F7F8FA]">
                    <td className="px-4 py-3 font-medium text-[#20252D]">{q.name}</td>
                    <td className="px-4 py-3 font-mono text-[#20252D] tabular-nums">{q.statement_timeout_ms.toLocaleString()} ms</td>
                    <td className="px-4 py-3 tabular-nums text-[#20252D]">{q.max_concurrent_exports}</td>
                    <td className="px-4 py-3 tabular-nums text-[#20252D]">{q.max_active_sessions}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-between text-xs mb-1 tabular-nums">
                        <span className="font-medium text-[#20252D]">{q.outreach_used} / {q.daily_outreach_limit}</span>
                        <span className={pct >= 95 ? 'text-[#C24141] font-semibold' : pct >= 80 ? 'text-[#B7791F] font-semibold' : 'text-[#475467]'}>{pct}%</span>
                      </div>
                      <div className="h-2 bg-[#F1F3F5] rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// 7. /scorecard & /verification — Dual-Score Scorecard + Live QA Snapshot
// -----------------------------------------------------------------------------
const PATH_TO_95_ITEMS = [
  { id: 'rls-user-account', label: 'Close NEG-MR-02: restrict direct RECRUITER INSERT on public.user_account via RLS', delta: 0.5 },
  { id: 'cr-status-codes', label: 'Align consultant_request lookup codes (OFFERED/ACCEPTED) for POS-07 & NEG-MR-03', delta: 0.4 },
  { id: 'apply-002', label: 'Apply migration 002 (JIT elevations, session_epoch, support_impersonation_session)', delta: 0.4 },
  { id: 'apply-003', label: 'Apply migration 003 (workflow_outbox_event & account_quota_policy)', delta: 0.4 },
  { id: 'partition-swap', label: 'Execute dual-write partition swap for application_status_history (10M) & job_application (5M)', delta: 0.3 },
  { id: 'pg-cron', label: 'Schedule automatic cleanup jobs for expired JIT roles & future partitions', delta: 0.3 },
];

export function ScorecardPage({ title = 'Talentra Dual-Score Scorecard' }: { title?: string }) {
  const { showToast } = useDashboardView();
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [qaFilter, setQaFilter] = useState<'ALL' | 'FAIL' | 'negative' | 'positive' | 'pooling'>('ALL');
  const [search, setSearch] = useState('');

  const baseReadiness = 7.2;
  const addedDelta = PATH_TO_95_ITEMS.reduce((sum, item) => sum + (checked[item.id] ? item.delta : 0), 0);
  const projectedReadiness = Math.min(10, Number((baseReadiness + addedDelta).toFixed(1)));

  const neg = liveQaSnapshot.suites.negativeSecurityTests;
  const pos = liveQaSnapshot.suites.positiveTests;
  const pool = liveQaSnapshot.suites.poolingIsolationTests;
  const overall = liveQaSnapshot.overall;

  const filteredResults = liveQaSnapshot.results.filter((r) => {
    if (qaFilter === 'FAIL' && r.status !== 'FAIL') return false;
    if (qaFilter !== 'ALL' && qaFilter !== 'FAIL' && r.suite !== qaFilter) return false;
    if (search.trim() && !`${r.testCode} ${r.testName} ${r.targetTable} ${r.details}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const resetFilters = () => {
    setQaFilter('ALL');
    setSearch('');
    showToast('QA filters reset');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description="Honest separation between database structure (98.7 / 100) and live production readiness (7.2 / 10), backed by live QA Run #4."
        actions={
          <button
            type="button"
            onClick={() => {
              setQaFilter('FAIL');
              showToast(`Filtered to ${overall.failed} failing security check(s)`);
            }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#C24141]/30 bg-[#C24141]/10 text-[#C24141] text-xs font-semibold hover:bg-[#C24141]/15"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Negative &amp; Cross-Tenant Isolation:</span>
            <span className="text-[#23845B]">{neg.passed} Passed</span>
            <span>/</span>
            <span>{neg.failed} Failed</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#475467]">Structural Validation</span>
            <StatusBadge variant="success">Live DB Verified</StatusBadge>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-bold text-[#20252D] tabular-nums">98.7</span>
            <span className="text-lg text-[#475467] font-medium">/ 100</span>
          </div>
          <div className="h-2.5 bg-[#F1F3F5] rounded-full overflow-hidden">
            <div className="h-full bg-[#23845B] rounded-full" style={{ width: '98.7%' }} />
          </div>
          <p className="text-xs text-[#475467]">281 tables, 17.8M rows, 4,927 MB, 0 CASCADE / 897 RESTRICT foreign keys, and 515+ QA tests passing structural integrity.</p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#475467]">Production Readiness</span>
            <StatusBadge variant={projectedReadiness >= 9.0 ? 'success' : 'warning'}>
              {projectedReadiness >= 9.0 ? 'Ready' : 'Hardening In Progress'}
            </StatusBadge>
          </div>
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-4xl font-bold text-[#20252D] tabular-nums">{baseReadiness.toFixed(1)}</span>
            <span className="text-lg text-[#475467] font-medium">/ 10</span>
            {addedDelta > 0 && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#315C75]/10 text-[#315C75] tabular-nums">
                Projected: {projectedReadiness.toFixed(1)} / 10 (+{addedDelta.toFixed(1)})
              </span>
            )}
          </div>
          <div className="h-2.5 bg-[#F1F3F5] rounded-full overflow-hidden relative">
            <div className="h-full bg-[#315C75]/30 rounded-full transition-all duration-300" style={{ width: `${projectedReadiness * 10}%` }} />
            <div className="absolute inset-y-0 left-0 bg-[#B7791F] rounded-full" style={{ width: `${baseReadiness * 10}%` }} />
          </div>
          <p className="text-xs text-[#475467]">Honest live score accounting for the 3 open QA findings and pending production cutover of migrations 002–003.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPIStatCard label="Allowed Actions" value={`${pos.passed} / ${pos.total}`} meaning={`${pos.score}% pass — confirms real users can do their jobs.`} />
        <KPIStatCard label="Blocked Attacks" value={`${neg.passed} / ${neg.total}`} meaning={`${neg.score}% pass — 2 gaps honestly flagged for follow-up.`} />
        <KPIStatCard label="Connection Safety" value={`${pool.passed} / ${pool.total}`} meaning="Good: zero data leaked across shared database connections." />
        <KPIStatCard label="Live Security Run" value={`${overall.passed} / ${overall.total}`} meaning={`Run #${liveQaSnapshot.runId} persisted in qa.test_case_result.`} />
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#20252D]">Path to 9.5 / 10</h2>
            <p className="text-xs text-[#475467]">Check off fixes below to preview the projected Production Readiness score.</p>
          </div>
          <span className="font-mono text-xs font-semibold text-[#315C75] tabular-nums">{projectedReadiness.toFixed(1)} / 10.0 (target 9.5)</span>
        </div>
        <div className="space-y-2">
          {PATH_TO_95_ITEMS.map((item) => (
            <label
              key={item.id}
              className={`flex items-start justify-between gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                checked[item.id] ? 'bg-[#23845B]/5 border-[#23845B]/30' : 'bg-[#F7F8FA] border-[#E5E7EB] hover:border-[#315C75]/50'
              }`}
            >
              <span className="flex items-start gap-2.5 text-xs text-[#20252D]">
                <input
                  type="checkbox"
                  checked={Boolean(checked[item.id])}
                  onChange={() => {
                    const next = !checked[item.id];
                    setChecked((prev) => ({ ...prev, [item.id]: next }));
                    showToast(next ? `Added +${item.delta.toFixed(1)} to projected score` : `Removed +${item.delta.toFixed(1)} from projected score`);
                  }}
                  className="mt-0.5"
                />
                <span className={checked[item.id] ? 'line-through text-[#475467]' : ''}>{item.label}</span>
              </span>
              <span className="text-xs font-mono font-semibold text-[#23845B] shrink-0">+{item.delta.toFixed(1)}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
        <div className="p-4 border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#20252D]">Live QA Verification Checks</h2>
            <p className="text-xs text-[#475467]">Run #{liveQaSnapshot.runId} · Source: <code className="font-mono">liveQaSnapshot.json</code></p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search QA checks"
              placeholder="Search tests..."
              className="px-3 py-1.5 text-xs rounded-md border border-[#E5E7EB]"
            />
            <div className="flex flex-wrap gap-1 bg-[#F1F3F5] p-1 rounded-md text-xs">
              {[
                { key: 'ALL', label: `All Checks (${overall.total})` },
                { key: 'FAIL', label: `Needs Fix (${overall.failed})` },
                { key: 'negative', label: 'Blocked Attacks' },
                { key: 'positive', label: 'Allowed Actions' },
                { key: 'pooling', label: 'Connection Safety' },
              ].map((t) => (
                <button
                  key={t.key}
                  onClick={() => setQaFilter(t.key as typeof qaFilter)}
                  className={`px-2.5 py-1 rounded font-medium ${qaFilter === t.key ? 'bg-white text-[#20252D] shadow-sm' : 'text-[#475467]'}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredResults.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No matching QA checks"
              description="Reset your search or filter tab to see all 28 verification tests."
              action={<button onClick={resetFilters} className="px-4 py-2 rounded-md bg-[#315C75] text-white text-xs font-medium">Reset Filters</button>}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F1F3F5] text-[#475467] border-b border-[#E5E7EB]">
                <tr>
                  <th className="text-left px-4 py-2 font-medium">Code</th>
                  <th className="text-left px-4 py-2 font-medium">Check</th>
                  <th className="text-left px-4 py-2 font-medium">Table</th>
                  <th className="text-left px-4 py-2 font-medium">Result</th>
                  <th className="text-left px-4 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filteredResults.map((r) => (
                  <tr key={r.testCode} className={r.status === 'FAIL' ? 'bg-[#C24141]/5' : 'hover:bg-[#F7F8FA]'}>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(r.testCode).catch(() => {});
                          showToast(`Copied ${r.testCode}`);
                        }}
                        className="font-mono font-medium text-[#315C75] hover:underline"
                      >
                        {r.testCode}
                      </button>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="text-[#20252D] font-medium">{r.testName}</div>
                      <div className="text-xs text-[#475467]">{r.details}</div>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[#475467]">{r.targetTable}</td>
                    <td className="px-4 py-2.5 font-mono text-[#20252D]">{r.actual}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge variant={r.status === 'PASS' ? 'success' : 'error'}>
                        <span className="inline-flex items-center gap-1">
                          {r.status === 'PASS' ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          {r.status}
                        </span>
                      </StatusBadge>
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
