import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';

export type ViewMode = 'simple' | 'technical';
export type ThemeMode = 'light' | 'dark';

interface DashboardViewContextValue {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  showToast: (message: string) => void;
}

const DashboardViewContext = createContext<DashboardViewContextValue | null>(null);

export function DashboardViewProvider({ children }: { children: React.ReactNode }) {
  const [viewMode, setViewModeState] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem('talentra_view_mode');
      return saved === 'technical' ? 'technical' : 'simple';
    } catch {
      return 'simple';
    }
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('talentra_theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('talentra_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const setViewMode = useCallback((mode: ViewMode) => {
    setViewModeState(mode);
    try {
      localStorage.setItem('talentra_view_mode', mode);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const showToast = useCallback((message: string) => {
    const id = Date.now();
    setToast({ id, message });
    window.setTimeout(() => {
      setToast((cur) => (cur && cur.id === id ? null : cur));
    }, 2600);
  }, []);

  return (
    <DashboardViewContext.Provider value={{ viewMode, setViewMode, theme, toggleTheme, showToast }}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-[80] flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#20252D] dark:bg-[#fafafa] text-white dark:text-[#09090b] text-xs font-medium shadow-lg border border-white/10 dark:border-black/10"
        >
          <CheckCircle2 className="w-4 h-4 text-[#23845B] shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}
    </DashboardViewContext.Provider>
  );
}

export function useDashboardView(): DashboardViewContextValue {
  const ctx = useContext(DashboardViewContext);
  if (!ctx) {
    throw new Error('useDashboardView must be used inside DashboardViewProvider');
  }
  return ctx;
}
