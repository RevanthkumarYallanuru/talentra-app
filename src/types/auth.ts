export type PrimaryRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'CANDIDATE'
  | 'ORGANISATION_ADMIN'
  | 'EMPLOYER'
  | 'RECRUITER'
  | 'CONSULTANT'
  | 'TPO';

export interface RoleAssignment {
  roleCode: string;
  accountId: number | null;
  accountName?: string | null;
  organisationId: number | null;
  organisationName?: string | null;
  organisationType?: string | null;
  verificationStatus?: string | null;
}

export interface AuthUser {
  sessionId: number;
  userId: number;
  email: string;
  displayName: string | null;
  roleCode: string;
  roles?: RoleAssignment[];
  accountId: number | null;
  organisationId: number | null;
  organisationType?: string | null;
  mustChangePassword: boolean;
  permissions: string[];
}

export function getHomeRouteForRole(roleCode: string, organisationType?: string | null): string {
  switch (roleCode) {
    case 'SYSTEM_ADMIN':
      return '/super-admin/dashboard';
    case 'SUPPORT':
    case 'AUDITOR':
    case 'ANALYST':
      return '/admin/dashboard';
    case 'ACCOUNT_ADMIN':
      return '/account/overview';
    case 'HIRING_MANAGER':
      return organisationType === 'PUBLIC_SECTOR' ? '/tpo/dashboard' : '/employer/dashboard';
    case 'RECRUITER':
      return '/recruiter/dashboard';
    case 'CONSULTANT':
      return '/consultant/dashboard';
    case 'CANDIDATE':
    case 'GIG_WORKER':
    default:
      return '/candidate/dashboard';
  }
}

export function getRoleDisplayLabel(roleCode: string, organisationType?: string | null): string {
  if (roleCode === 'HIRING_MANAGER') {
    return organisationType === 'PUBLIC_SECTOR' ? 'Placement Officer (TPO)' : 'Employer';
  }
  const labels: Record<string, string> = {
    SYSTEM_ADMIN: 'Super Admin',
    ACCOUNT_ADMIN: 'Account Admin',
    RECRUITER: 'Recruiter',
    CANDIDATE: 'Candidate',
    GIG_WORKER: 'Gig Worker',
    CONSULTANT: 'Consultant',
    AUDITOR: 'Auditor',
    SUPPORT: 'Admin / Support',
    ANALYST: 'Analyst',
  };
  return labels[roleCode] || roleCode;
}
