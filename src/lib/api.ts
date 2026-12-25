import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export class ApiClientError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface ActiveScope {
  roleCode?: string;
  accountId?: number | null;
  organisationId?: number | null;
}

const SCOPE_STORAGE_KEY = 'talentra_active_scope';
let memoryScope: ActiveScope | null = null;

export function getActiveScope(): ActiveScope | null {
  if (memoryScope) return memoryScope;
  try {
    const raw = sessionStorage.getItem(SCOPE_STORAGE_KEY);
    if (!raw) return null;
    memoryScope = JSON.parse(raw) as ActiveScope;
    return memoryScope;
  } catch {
    return null;
  }
}

export function setActiveScope(scope: ActiveScope | null): void {
  memoryScope = scope;
  try {
    if (scope) {
      sessionStorage.setItem(SCOPE_STORAGE_KEY, JSON.stringify(scope));
    } else {
      sessionStorage.removeItem(SCOPE_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearActiveScope(): void {
  setActiveScope(null);
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const scope = getActiveScope();
  const scopeHeaders: Record<string, string> = {};
  if (scope?.roleCode) scopeHeaders['X-Active-Role'] = scope.roleCode;
  if (scope?.accountId != null) scopeHeaders['X-Account-Id'] = String(scope.accountId);
  if (scope?.organisationId != null) scopeHeaders['X-Organisation-Id'] = String(scope.organisationId);

  const res = await fetch(`/api/v1${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...scopeHeaders,
      ...(options.headers || {}),
    },
  });

  let payload: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!res.ok) {
    const errObj = (payload as { error?: string; message?: string }) || {};
    throw new ApiClientError(
      res.status,
      errObj.error || 'REQUEST_FAILED',
      errObj.message || `Request failed (${res.status})`
    );
  }

  return payload as T;
}
