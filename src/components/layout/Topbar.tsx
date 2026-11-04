import { Menu, Moon, Plus, Search, Sun } from 'lucide-react';
import { useUi } from '@/store/ui';
import { useStudio } from '@/store/studio';
import { Button, IconButton, Kbd } from '@/components/ui';
import { TimerWidget } from '@/components/time/TimerWidget';
import { isMac } from '@/hooks/useHotkeys';
import { cn } from '@/lib/utils';

export function Topbar() {
  const { setPaletteOpen, theme, toggleTheme, openComposer, setMobileNavOpen, sidebarCollapsed } = useUi();
  const { mode, status } = useStudio();
  return (
    <header
      className={cn(
        'hairline fixed top-0 right-0 left-0 z-20 flex h-14 items-center gap-2 border-b bg-neutral-50/85 px-3 backdrop-blur-md sm:px-5 dark:bg-neutral-950/85',
        sidebarCollapsed ? 'lg:left-[60px]' : 'lg:left-[232px]',
      )}
    >
      <IconButton icon={Menu} label="Open navigation" className="lg:hidden" onClick={() => setMobileNavOpen(true)} />

      <button
        onClick={() => setPaletteOpen(true)}
        className="hairline flex h-8 w-full max-w-[340px] min-w-0 items-center gap-2 rounded-[3px] border bg-white px-2.5 text-left text-[13px] text-neutral-400 transition-colors hover:border-neutral-300 dark:bg-neutral-900 dark:hover:border-neutral-700"
      >
        <Search className="size-3.5 shrink-0" strokeWidth={1.75} />
        <span className="flex-1 truncate">Search or jump to…</span>
        <span className="hidden items-center gap-0.5 sm:flex">
          <Kbd>{isMac ? '⌘' : 'Ctrl'}</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      <div className="ml-auto flex items-center gap-2">
        <TimerWidget />
        <span
          className="hidden items-center gap-1.5 px-2 text-[11px] text-neutral-500 md:flex"
          title={mode === 'mock' ? 'Mock Mode — data persists in this browser. Add Supabase env vars to go live.' : 'Connected to Supabase realtime'}
        >
          <span className={cn('size-1.5 rounded-full', status === 'error' ? 'bg-urgent' : mode === 'supabase' ? 'bg-emerald-500' : 'bg-amber-500')} />
          {mode === 'supabase' ? 'Live' : 'Mock'}
        </span>
        <IconButton icon={theme === 'dark' ? Sun : Moon} label="Toggle theme" onClick={toggleTheme} />
        <Button variant="primary" icon={Plus} onClick={() => openComposer()} className="max-sm:w-8 max-sm:px-0">
          <span className="hidden sm:inline">New task</span>
        </Button>
      </div>
    </header>
  );
}
