import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { DashboardViewProvider } from './context/DashboardViewContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './pages/portal/HomePage';
import { PublicJobsPage, PublicJobDetailPage } from './pages/portal/PublicJobsPage';
import { PublicCompaniesPage, PublicCompanyDetailPage } from './pages/portal/PublicCompaniesPage';
import {
  LoginPage,
  RegisterPage,
  ChangePasswordPage,
  ForgotPasswordPage,
} from './pages/auth/AuthPages';
import {
  SuperAdminOrgsPage,
  OrgProfilePage,
  OrgRecruitersPage,
  LiveOnboardingForm,
} from './pages/OrgWorkflowPages';
import {
  LiveSuperAdminDashboard,
  LiveAdminDashboard,
  LiveOrganisationDashboard,
  LiveRecruiterDashboard,
  LiveConsultantDashboard,
} from './pages/RoleDashboards';
import {
  JobsListPage,
  ApplicationsPipelinePage,
  InterviewsPage,
  ConsultantRequestsPage,
} from './pages/RecruitmentPages';
import { AnalyticsPage } from './pages/AnalyticsPage';
import {
  SuperAdminUsersPage,
  SuperAdminSubscriptionsPage,
  SuperAdminSecurityPage,
  SuperAdminAuditLogsPage,
} from './pages/SuperAdminPages';
import {
  AdminOperationsPage,
  CandidateSkillsPage,
  CandidateLearningPage,
  CandidateAnalyticsPage,
  OrgEmployeesPage,
  OrgSettingsPage,
  RecruiterCandidatesPage,
  RecruiterAnalyticsPage,
  ConsultantProfilePage,
  ConsultantClientsPage,
  ConsultantCandidatesPage,
  ConsultantPlacementsPage,
  ConsultantAnalyticsPage,
} from './pages/RoleWorkspaces';
import { CandidateProfileStudio } from './pages/candidate/CandidateProfileStudio';
import {
  SavedJobsPage,
  NotificationsPage,
  AccountSettingsPage,
  CandidateDashboardRedesign,
} from './pages/candidate/CandidateExtras';
import { RecruiterApplicantPage } from './pages/recruiter/RecruiterApplicantPage';
import { AdminOrganisationDetailPage, AdminUserDetailPage } from './pages/admin/AdminDetailPages';
import { GigMarketplacePage } from './pages/gig/GigMarketplacePage';
import {
  EmployerDashboardPage,
  PlacementOfficerDashboardPage,
  CandidatePrivacyPage,
} from './pages/RoleGovernancePages';
import {
  AccountSeatsPage,
  EmployerSourcingPage,
  CandidateOffersPage,
  ConsultantOpennessPage,
} from './pages/RoleWorkflowHub';
import {
  SafeguardsRouteShell,
  OverviewDashboardPage,
  EntitiesExplorerPage,
  RelationsGraphPage,
  ScaleExtrapolatorPage,
  GovernanceSafeguardsPage,
  OperationalSafeguardsPage,
  ScorecardPage,
} from './pages/PlatformSafeguardsPages';

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <DashboardViewProvider>
        <AuthProvider>
          <BrowserRouter>
          <Routes>
            {/* Public Job Portal & Workforce Directory */}
            <Route path="/" element={<HomePage />} />
            <Route path="/jobs" element={<PublicJobsPage />} />
            <Route path="/jobs/:id" element={<PublicJobDetailPage />} />
            <Route path="/companies" element={<PublicCompaniesPage />} />
            <Route path="/companies/:id" element={<PublicCompanyDetailPage />} />
            <Route path="/talent" element={<Navigate to="/login" replace />} />
            <Route path="/talent/:id" element={<Navigate to="/login" replace />} />

            {/* Auth & Onboarding Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/organisation/onboarding" element={<LiveOnboardingForm type="organisation" />} />
            <Route path="/consultancy/onboarding" element={<LiveOnboardingForm type="consultancy" />} />
            <Route
              path="/change-password"
              element={
                <ProtectedRoute allowPasswordChange>
                  <ChangePasswordPage />
                </ProtectedRoute>
              }
            />

            {/* Super Admin */}
            <Route
              path="/super-admin/*"
              element={
                <ProtectedRoute allowedRoles={['SYSTEM_ADMIN']}>
                  <AppShell>
                    <Routes>
                      <Route path="dashboard" element={<LiveSuperAdminDashboard />} />
                      <Route path="users" element={<SuperAdminUsersPage />} />
                      <Route path="users/:id" element={<AdminUserDetailPage />} />
                      <Route path="organisations" element={<SuperAdminOrgsPage typeFilter="EMPLOYER" title="Organisations" description="Approve, verify, and manage employer organisations." canVerify />} />
                      <Route path="organisations/:id" element={<AdminOrganisationDetailPage />} />
                      <Route path="consultancies" element={<SuperAdminOrgsPage typeFilter="CONSULTANCY" title="Consultancies" description="Manage consultancy onboarding and verification." canVerify />} />
                      <Route path="analytics" element={<AnalyticsPage title="Platform Analytics" description="Global hiring funnel trends from analytics.agg_hiring_funnel_daily." />} />
                      <Route path="subscriptions" element={<SuperAdminSubscriptionsPage />} />
                      <Route path="gigs" element={<GigMarketplacePage />} />
                      <Route path="security" element={<SuperAdminSecurityPage />} />
                      <Route path="audit-logs" element={<SuperAdminAuditLogsPage />} />
                    </Routes>
                  </AppShell>
                </ProtectedRoute>
              }
            />

            {/* Admin (Scoped) */}
            <Route
              path="/admin/*"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'SUPPORT', 'AUDITOR', 'ANALYST', 'SYSTEM_ADMIN']}>
                  <AppShell>
                    <Routes>
                      <Route path="dashboard" element={<LiveAdminDashboard />} />
                      <Route path="users" element={<SuperAdminUsersPage />} />
                      <Route path="approvals" element={<SuperAdminOrgsPage title="Pending Approvals" description="Organisation and consultancy verification queue." canVerify defaultVerification="PENDING" />} />
                      <Route path="organisations/:id" element={<AdminOrganisationDetailPage />} />
                      <Route path="operations" element={<AdminOperationsPage />} />
                      <Route path="analytics" element={<AnalyticsPage title="Operational Analytics" description="Scoped administrative hiring funnel trends." />} />
                    </Routes>
                  </AppShell>
                </ProtectedRoute>
              }
            />

            {/* Candidate */}
            <Route
              path="/candidate/*"
              element={
                <ProtectedRoute allowedRoles={['CANDIDATE', 'GIG_WORKER']}>
                  <AppShell>
                    <Routes>
                      <Route path="dashboard" element={<CandidateDashboardRedesign />} />
                      <Route path="profile" element={<CandidateProfileStudio />} />
                      <Route path="saved-jobs" element={<SavedJobsPage />} />
                      <Route path="gigs" element={<GigMarketplacePage />} />
                      <Route path="applications" element={<ApplicationsPipelinePage />} />
                      <Route path="offers" element={<CandidateOffersPage />} />
                      <Route path="interviews" element={<InterviewsPage />} />
                      <Route path="notifications" element={<NotificationsPage />} />
                      <Route path="skills" element={<CandidateSkillsPage />} />
                      <Route path="learning" element={<CandidateLearningPage />} />
                      <Route path="privacy" element={<CandidatePrivacyPage />} />
                      <Route path="analytics" element={<CandidateAnalyticsPage />} />
                      <Route path="settings" element={<AccountSettingsPage />} />
                    </Routes>
                  </AppShell>
                </ProtectedRoute>
              }
            />

            {/* Organisation Admin */}
            <Route
              path="/organisation/*"
              element={
                <ProtectedRoute allowedRoles={['ACCOUNT_ADMIN']}>
                  <AppShell>
                    <Routes>
                      <Route path="dashboard" element={<LiveOrganisationDashboard />} />
                      <Route path="profile" element={<OrgProfilePage />} />
                      <Route path="employees" element={<OrgEmployeesPage />} />
                      <Route path="seats" element={<AccountSeatsPage />} />
                      <Route path="recruiters" element={<OrgRecruitersPage />} />
                      <Route path="jobs" element={<JobsListPage />} />
                      <Route path="gigs" element={<GigMarketplacePage />} />
                      <Route path="applications" element={<ApplicationsPipelinePage canTransition />} />
                      <Route path="interviews" element={<InterviewsPage />} />
                      <Route path="analytics" element={<AnalyticsPage title="Organisation Analytics" description="Tenant-scoped hiring funnel and conversion trends." />} />
                      <Route path="settings" element={<OrgSettingsPage />} />
                    </Routes>
                  </AppShell>
                </ProtectedRoute>
              }
            />

            {/* Employer (Organisation Hiring Lead) */}
            <Route
              path="/employer/*"
              element={
                <ProtectedRoute allowedRoles={['EMPLOYER', 'HIRING_MANAGER']}>
                  <AppShell>
                    <Routes>
                      <Route path="dashboard" element={<EmployerDashboardPage />} />
                      <Route path="jobs" element={<JobsListPage />} />
                      <Route path="sourcing" element={<EmployerSourcingPage />} />
                      <Route path="applications" element={<ApplicationsPipelinePage canTransition />} />
                      <Route path="interviews" element={<InterviewsPage />} />
                      <Route path="organisation" element={<OrgProfilePage />} />
                      <Route path="analytics" element={<AnalyticsPage title="Employer Hiring Analytics" description="Organisation-scoped hiring pipeline metrics." />} />
                    </Routes>
                  </AppShell>
                </ProtectedRoute>
              }
            />

            {/* Placement Officer (TPO) */}
            <Route
              path="/tpo/*"
              element={
                <ProtectedRoute allowedRoles={['PLACEMENT_OFFICER']}>
                  <AppShell>
                    <Routes>
                      <Route path="dashboard" element={<PlacementOfficerDashboardPage />} />
                      <Route path="drives" element={<JobsListPage />} />
                      <Route path="interviews" element={<InterviewsPage />} />
                      <Route path="analytics" element={<AnalyticsPage title="Campus Placement Analytics" description="Read-only campus cohort and offer statistics." />} />
                    </Routes>
                  </AppShell>
                </ProtectedRoute>
              }
            />

            {/* Recruiter */}
            <Route
              path="/recruiter/*"
              element={
                <ProtectedRoute allowedRoles={['RECRUITER']}>
                  <AppShell>
                    <Routes>
                      <Route path="dashboard" element={<LiveRecruiterDashboard />} />
                      <Route path="jobs" element={<JobsListPage />} />
                      <Route path="candidates" element={<RecruiterCandidatesPage />} />
                      <Route path="pipeline" element={<ApplicationsPipelinePage canTransition />} />
                      <Route path="applications/:id" element={<RecruiterApplicantPage />} />
                      <Route path="interviews" element={<InterviewsPage />} />
                      <Route path="organisation" element={<OrgProfilePage />} />
                      <Route path="notifications" element={<NotificationsPage />} />
                      <Route path="analytics" element={<RecruiterAnalyticsPage />} />
                      <Route path="settings" element={<AccountSettingsPage />} />
                    </Routes>
                  </AppShell>
                </ProtectedRoute>
              }
            />

            {/* Consultant */}
            <Route
              path="/consultant/*"
              element={
                <ProtectedRoute allowedRoles={['CONSULTANT']}>
                  <AppShell>
                    <Routes>
                      <Route path="dashboard" element={<LiveConsultantDashboard />} />
                      <Route path="profile" element={<ConsultantProfilePage />} />
                      <Route path="openness" element={<ConsultantOpennessPage />} />
                      <Route path="clients" element={<ConsultantClientsPage />} />
                      <Route path="requirements" element={<ConsultantRequestsPage />} />
                      <Route path="candidates" element={<ConsultantCandidatesPage />} />
                      <Route path="submissions" element={<ConsultantRequestsPage />} />
                      <Route path="placements" element={<ConsultantPlacementsPage />} />
                      <Route path="analytics" element={<ConsultantAnalyticsPage />} />
                    </Routes>
                  </AppShell>
                </ProtectedRoute>
              }
            />

            {/* Universal authenticated routes (accessible to every signed-in role) */}
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <NotificationsPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <AccountSettingsPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />

            {/* Platform Safeguards & 8-Page Analytics Suite */}
            <Route path="/overview" element={<SafeguardsRouteShell><OverviewDashboardPage /></SafeguardsRouteShell>} />
            <Route path="/entities" element={<SafeguardsRouteShell><EntitiesExplorerPage /></SafeguardsRouteShell>} />
            <Route path="/relations" element={<SafeguardsRouteShell><RelationsGraphPage /></SafeguardsRouteShell>} />
            <Route path="/scorecard" element={<SafeguardsRouteShell><ScorecardPage /></SafeguardsRouteShell>} />
            <Route path="/scale" element={<SafeguardsRouteShell><ScaleExtrapolatorPage /></SafeguardsRouteShell>} />
            <Route path="/verification" element={<SafeguardsRouteShell><ScorecardPage title="Live Security & QA Verification" /></SafeguardsRouteShell>} />
            <Route path="/benchmarks" element={<SafeguardsRouteShell><OperationalSafeguardsPage /></SafeguardsRouteShell>} />
            <Route path="/governance" element={<SafeguardsRouteShell><GovernanceSafeguardsPage /></SafeguardsRouteShell>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
      </DashboardViewProvider>
    </QueryClientProvider>
  );
}
