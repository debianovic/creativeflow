import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { storage } from '@/lib/storage';
import type { Stage } from '@/types';

type Theme = 'dark' | 'light';

interface UiApi {
  theme: Theme;
  toggleTheme: () => void;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (v: boolean) => void;
  paletteOpen: boolean;
  setPaletteOpen: (v: boolean) => void;
  /** Task detail drawer */
  openTaskId: string | null;
  openTask: (id: string | null) => void;
  /** New-task composer; optional preset stage/project */
  composer: { stage?: Stage; projectId?: string; dueDate?: string } | null;
  openComposer: (preset?: { stage?: Stage; projectId?: string; dueDate?: string }) => void;
  closeComposer: () => void;
}

const Ctx = createContext<UiApi | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return localStorage.getItem('cf.theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [sidebarCollapsed, setCollapsed] = useState(() => storage.get('sidebar', false));
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [openTaskId, openTask] = useState<string | null>(null);
  const [composer, setComposer] = useState<UiApi['composer']>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0a0a0a' : '#fafafa');
    try {
      localStorage.setItem('cf.theme', theme);
    } catch {
      /* noop */
    }
  }, [theme]);

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  const toggleSidebar = useCallback(
    () =>
      setCollapsed((c) => {
        storage.set('sidebar', !c);
        return !c;
      }),
    [],
  );

  const value = useMemo<UiApi>(
    () => ({
      theme,
      toggleTheme,
      sidebarCollapsed,
      toggleSidebar,
      mobileNavOpen,
      setMobileNavOpen,
      paletteOpen,
      setPaletteOpen,
      openTaskId,
      openTask,
      composer,
      openComposer: (preset = {}) => setComposer(preset),
      closeComposer: () => setComposer(null),
    }),
    [theme, toggleTheme, sidebarCollapsed, toggleSidebar, mobileNavOpen, paletteOpen, openTaskId, composer],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useUi = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useUi outside UiProvider');
  return c;
};
