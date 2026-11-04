import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Moon, Plus, Search, Sun } from 'lucide-react';
import { useUi } from '@/store/ui';
import { useStudio } from '@/store/studio';
import { useLookups } from '@/hooks/useDerived';
import { Avatar, Button, IconButton, Kbd } from '@/components/ui';
import { TimerWidget } from '@/components/time/TimerWidget';
import { isMac } from '@/hooks/useHotkeys';
import { cn } from '@/lib/utils';

export function Topbar() {
  const { setPaletteOpen, theme, toggleTheme, openComposer, sidebarCollapsed } = useUi();
  const { mode, status, data, me } = useStudio();
  const { members } = useLookups();
  const loc = useLocation();
  const nav = useNavigate();
  const meMember = members.get(me);
  const unread = data.comments.filter((c) => c.authorRole === 'client' && !c.resolved && c.versionId).length;
  const isHome = loc.pathname === '/';

  return (
    <header
      className={cn(
        'pt-safe fixed top-0 right-0 left-0 z-20 bg-canvas/85 backdrop-blur-xl transition-[left] duration-200',
        'md:left-[92px]',
        !sidebarCollapsed && 'lg:left-[264px]',
      )}
    >
      <div className="flex h-[68px] items-center gap-2.5 px-4 sm:px-6 md:h-[76px]">
        {/* Phone: greeting like the reference; larger screens: search field */}
        <Link to="/settings" className="flex min-w-0 items-center gap-3 md:hidden">
          <Avatar member={meMember} size="md" />
          <span className="min-w-0 leading-tight">
            <span className="block text-[12px] text-ink-3">{isHome ? 'Welcome back' : 'CreativeFlow'}</span>
            <span className="block truncate text-[15px] font-bold">{meMember?.name ?? 'Studio'}</span>
          </span>
        </Link>

        <button
          onClick={() => setPaletteOpen(true)}
          className="hidden h-11 w-full max-w-[380px] min-w-0 items-center gap-2.5 rounded-full bg-card px-4 text-left text-[14px] text-ink-3 shadow-soft transition-colors hover:text-ink-2 md:flex"
        >
          <Search className="size-4 shrink-0" strokeWidth={2} />
          <span className="flex-1 truncate">Search tasks, clients, files…</span>
          <span className="hidden items-center gap-0.5 lg:flex">
            <Kbd>{isMac ? '⌘' : 'Ctrl'}</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>

        <div className="ml-auto flex items-center gap-2">
          <TimerWidget />
          <span
            className="hidden items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-[12px] font-medium text-ink-3 shadow-soft xl:flex"
            title={mode === 'mock' ? 'Demo mode — data is saved in this browser' : 'Connected to Supabase'}
          >
            <span className={cn('size-1.5 rounded-full', status === 'error' ? 'bg-urgent' : mode === 'supabase' ? 'bg-mint-ink' : 'bg-lemon-ink')} />
            {mode === 'supabase' ? 'Live' : 'Local'}
          </span>
          <IconButton icon={Search} label="Search" className="md:hidden" onClick={() => setPaletteOpen(true)} />
          <IconButton icon={theme === 'dark' ? Sun : Moon} label="Toggle theme" className="max-md:hidden" onClick={toggleTheme} />
          <IconButton icon={Bell} label="Client feedback" badge={unread} onClick={() => nav('/review')} />
          <Button variant="primary" icon={Plus} onClick={() => openComposer()} className="max-md:hidden">
            New task
          </Button>
        </div>
      </div>
    </header>
  );
}
