import React, { useEffect, useRef, useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { cn } from '../../lib/api';

export function InfoTip({ term, text }: { term?: string; text: string }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <span
      ref={wrapRef}
      className="relative inline-flex items-center align-middle"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={term ? `Explain ${term}` : 'More info'}
        aria-expanded={open}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-[#475467] hover:text-[#315C75] hover:bg-[#315C75]/10 transition-colors"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 rounded-lg bg-[#20252D] text-white text-xs leading-relaxed p-2.5 shadow-xl border border-white/10 pointer-events-none"
        >
          {term && <span className="block font-semibold text-[#7dd3fc] mb-0.5">{term}</span>}
          {text}
        </span>
      )}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#E5E7EB]">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#20252D]">{title}</h1>
        {description && <p className="text-sm text-[#667085] mt-1">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function KPIStatCard({
  label,
  value,
  meta,
  meaning,
  infoTip,
  icon,
}: {
  label: string;
  value: string | number;
  meta?: string;
  meaning?: string;
  infoTip?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-[#E5E7EB] rounded-lg p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#475467]">
          {label}
          {infoTip && <InfoTip term={label} text={infoTip} />}
        </span>
        {icon && <span className="text-[#667085] shrink-0">{icon}</span>}
      </div>
      <div className="text-2xl font-semibold text-[#20252D] mt-2 tabular-nums">{value}</div>
      {meaning && <div className="text-xs text-[#475467] mt-1 leading-snug">{meaning}</div>}
      {meta && <div className="text-xs text-[#667085] mt-1">{meta}</div>}
    </div>
  );
}

const BADGE_VARIANTS: Record<string, string> = {
  success: 'bg-[#23845B]/10 text-[#23845B] border-[#23845B]/20',
  warning: 'bg-[#B7791F]/10 text-[#B7791F] border-[#B7791F]/20',
  error: 'bg-[#C24141]/10 text-[#C24141] border-[#C24141]/20',
  info: 'bg-[#3B6FB6]/10 text-[#3B6FB6] border-[#3B6FB6]/20',
  neutral: 'bg-[#F1F3F5] text-[#667085] border-[#E5E7EB]',
};

export function StatusBadge({
  children,
  variant = 'neutral',
}: {
  children: React.ReactNode;
  variant?: keyof typeof BADGE_VARIANTS;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border whitespace-nowrap',
        BADGE_VARIANTS[variant]
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-[#E5E7EB] rounded-lg p-10 text-center">
      {icon && <div className="flex justify-center text-[#98A2B3] mb-3">{icon}</div>}
      <h3 className="text-sm font-semibold text-[#20252D]">{title}</h3>
      <p className="text-xs text-[#667085] mt-1 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-12 skeleton-shimmer rounded-lg" />
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading analytics dashboard">
      {/* Header shimmer */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-6 w-56 skeleton-shimmer rounded-md" />
          <div className="h-3.5 w-80 skeleton-shimmer rounded-md" />
        </div>
        <div className="h-8 w-64 skeleton-shimmer rounded-md" />
      </div>

      {/* 4 KPI cards shimmer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-white border border-[#E5E7EB] rounded-lg p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="h-3 w-24 skeleton-shimmer rounded" />
              <div className="h-4 w-4 skeleton-shimmer rounded" />
            </div>
            <div className="h-7 w-28 skeleton-shimmer rounded-md" />
            <div className="h-2.5 w-32 skeleton-shimmer rounded" />
          </div>
        ))}
      </div>

      {/* Main Chart + Funnel row shimmer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4">
          <div className="flex justify-between items-center">
            <div className="h-4 w-48 skeleton-shimmer rounded" />
            <div className="h-5 w-44 skeleton-shimmer rounded" />
          </div>
          <div className="h-72 skeleton-shimmer rounded-lg" />
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4">
          <div className="h-4 w-36 skeleton-shimmer rounded" />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex justify-between">
                <div className="h-3 w-20 skeleton-shimmer rounded" />
                <div className="h-3 w-16 skeleton-shimmer rounded" />
              </div>
              <div className="h-2.5 w-full skeleton-shimmer rounded-full" />
            </div>
          ))}
        </div>
      </div>

      {/* Growth + Doughnut row shimmer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
          <div className="h-4 w-52 skeleton-shimmer rounded" />
          <div className="h-64 skeleton-shimmer rounded-lg" />
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col items-center justify-center space-y-3">
          <div className="h-4 w-40 skeleton-shimmer rounded self-start" />
          <div className="w-44 h-44 rounded-full skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="bg-[#C24141]/5 border border-[#C24141]/25 rounded-lg p-6">
      <h3 className="text-sm font-semibold text-[#C24141]">{title}</h3>
      <p className="text-xs text-[#667085] mt-1">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-3 px-3 py-1.5 rounded-md text-xs font-medium bg-white border border-[#E5E7EB] text-[#20252D] hover:bg-[#F1F3F5]"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function PaginationBar({
  page,
  totalPages,
  totalCount,
  hasPrev,
  hasMore,
  onPrev,
  onNext,
}: {
  page: number;
  totalPages: number;
  totalCount?: number;
  hasPrev: boolean;
  hasMore: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
      <div className="text-xs text-[#667085] tabular-nums">
        {typeof totalCount === 'number' && (
          <span>{totalCount.toLocaleString()} total records · </span>
        )}
        <span className="font-medium text-[#20252D]">
          Page {page.toLocaleString()} / {Math.max(1, totalPages).toLocaleString()}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={onPrev}
          disabled={!hasPrev}
          className="px-3 py-1.5 text-xs font-medium bg-white border border-[#E5E7EB] rounded-md text-[#20252D] hover:bg-[#F1F3F5] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          ← Previous
        </button>
        <span className="px-3 py-1.5 text-xs font-mono font-semibold text-[#315C75] bg-[#315C75]/10 border border-[#315C75]/20 rounded-md tabular-nums">
          {page.toLocaleString()} / {Math.max(1, totalPages).toLocaleString()}
        </span>
        <button
          onClick={onNext}
          disabled={!hasMore}
          className="px-3 py-1.5 text-xs font-medium bg-[#315C75] text-white rounded-md hover:bg-[#274B60] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next →
        </button>
      </div>
    </div>
  );
}

export function FormField({
  label,
  htmlFor,
  required,
  hint,
  error,
  rightLabel,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  rightLabel?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('space-y-1', className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="block text-xs font-medium text-[#344054]">
          {label}
          {required && <span className="text-[#C24141] ml-0.5">*</span>}
        </label>
        {rightLabel}
      </div>
      {children}
      {error ? (
        <p className="text-[11px] text-[#C24141]">{error}</p>
      ) : hint ? (
        <p className="text-[11px] text-[#667085]">{hint}</p>
      ) : null}
    </div>
  );
}
