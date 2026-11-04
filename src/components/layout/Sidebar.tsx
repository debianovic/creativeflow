import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Clapperboard,
  Clock,
  FolderDown,
  House,
  KanbanSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useStudio } from '@/store/studio';
import { useUi } from '@/store/ui';
import { useLookups } from '@/hooks/useDerived';
import { ROLE_LABEL } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/ui';

export const NAV: { to: string; label: string; icon: LucideIcon; index: string }[] = [
  { to: '/', label: 'Home', icon: House, index: '01' },
  { to: '/work', label: 'Tasks', icon: KanbanSquare, index: '02' },
  { to: '/review', label: 'Review', icon: Clapperboard, index: '03' },
  { to: '/deliverables', label: 'Handover', icon: FolderDown, index: '04' },
  { to: '/clients', label: 'Clients', icon: Users, index: '05' },
  { to: '/packages', label: 'Packages', icon: Wallet, index: '06' },
  { to: '/time', label: 'Time', icon: Clock, index: '07' },
];

export function Logo({ small }: { small?: boolean }) {
  return (
    <span className={cn('relative flex shrink-0 items-center justify-center rounded-[12px] bg-pill', small ? 'size-8' : 'size-9')}>
      <span className="absolute top-[9px] left-[9px] h-[45%] w-[22%] rounded-[3px] bg-accent" />
      <span className="absolute top-[9px] right-[9px] size-[22%] rounded-full bg-pill-ink" />
    </span>
  );
}

/**
 * Desktop & tablet navigation.
 *  - md (tablet): 76px icon rail
 *  - lg+ (laptop): full sidebar, collapsible to the rail
 *  - < md (phone): hidden — BottomNav takes over
 */
export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUi();
  const { data, me, studioName, status } = useStudio();
  const { members, clients } = useLookups();
  const nav = useNavigate();
  const loc = useLocation();
  const meMember = members.get(me);
  const activeProjects = data.projects.filter((p) => p.status === 'active');
  const currentProject = new URLSearchParams(loc.search).get('project');
  // rail on tablet always; on desktop only when collapsed
  const rail = (extra: string) => cn(extra, 'md:max-lg:hidden', sidebarCollapsed && 'lg:hidden');

  return (
    <aside
      className={cn(
        'fixed inset-y-3 left-3 z-30 hidden flex-col rounded-[28px] bg-card shadow-soft transition-[width] duration-200 md:flex',
        'w-[76px]',
        !sidebarCollapsed && 'lg:w-[248px]',
      )}
    >
      <div className={cn('flex h-[76px] shrink-0 items-center gap-3 px-5', 'max-lg:justify-center max-lg:px-0', sidebarCollapsed && 'lg:justify-center lg:px-0')}>
        <Logo />
        <div className={rail('min-w-0 leading-tight')}>
          <p className="truncate text-[15px] font-bold tracking-tight">CreativeFlow</p>
          <p className="truncate text-[12px] text-ink-3">{studioName}</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-3">
        <ul className="space-y-1">
          {NAV.map((n) => (
            <li key={n.to}>
              <NavLink
                to={n.to}
                end={n.to === '/'}
                title={n.label}
                className={({ isActive }) =>
                  cn(
                    'flex h-11 items-center gap-3 rounded-2xl px-3.5 text-[14px] font-semibold transition-colors',
                    'max-lg:justify-center max-lg:px-0',
                    sidebarCollapsed && 'lg:justify-center lg:px-0',
                    isActive ? 'bg-pill text-pill-ink' : 'text-ink-2 hover:bg-card-2 hover:text-ink',
                  )
                }
              >
                <n.icon className="size-[19px] shrink-0" strokeWidth={1.9} />
                <span className={rail('truncate')}>{n.label}</span>
              </NavLink>
            </li>
          ))}
        </ul>

        <div className={rail('mt-7')}>
          <p className="caps mb-2 px-3.5">Active projects</p>
          <ul className="space-y-0.5">
            {status === 'loading'
              ? [0, 1, 2].map((i) => <li key={i} className="mx-3 my-3 h-3 animate-shimmer rounded-full bg-card-2" />)
              : activeProjects.map((p) => {
                  const c = clients.get(p.clientId);
                  const active = loc.pathname === '/work' && currentProject === p.id;
                  return (
                    <li key={p.id}>
                      <button
                        onClick={() => nav(`/work?project=${p.id}`)}
                        className={cn(
                          'flex h-10 w-full items-center gap-3 rounded-2xl px-3.5 text-left text-[13.5px] transition-colors',
                          active ? 'bg-card-2 font-semibold text-ink' : 'text-ink-2 hover:bg-card-2 hover:text-ink',
                        )}
                      >
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: c?.accent }} />
                        <span className="flex-1 truncate">{p.name}</span>
                      </button>
                    </li>
                  );
                })}
          </ul>
        </div>
      </nav>

      <div className="shrink-0 space-y-1 p-3">
        <NavLink
          to="/settings"
          title="Settings"
          className={({ isActive }) =>
            cn(
              'flex h-11 items-center gap-3 rounded-2xl px-3.5 text-[14px] font-semibold',
              'max-lg:justify-center max-lg:px-0',
              sidebarCollapsed && 'lg:justify-center lg:px-0',
              isActive ? 'bg-pill text-pill-ink' : 'text-ink-2 hover:bg-card-2 hover:text-ink',
            )
          }
        >
          <Settings className="size-[19px]" strokeWidth={1.9} />
          <span className={rail('')}>Settings</span>
        </NavLink>
        <div className={cn('flex items-center gap-3 rounded-2xl bg-card-2 p-2.5', 'max-lg:justify-center max-lg:bg-transparent max-lg:p-1', sidebarCollapsed && 'lg:justify-center lg:bg-transparent lg:p-1')}>
          <Avatar member={meMember} size="md" />
          <div className={rail('min-w-0 flex-1 leading-tight')}>
            <p className="truncate text-[13.5px] font-semibold">{meMember?.name ?? '—'}</p>
            <p className="truncate text-[12px] text-ink-3">{meMember ? ROLE_LABEL[meMember.role] : ''}</p>
          </div>
          <button onClick={toggleSidebar} className={rail('flex size-8 items-center justify-center rounded-full text-ink-3 hover:bg-card hover:text-ink')} aria-label="Collapse sidebar" title="Collapse  [">
            <PanelLeftClose className="size-4" />
          </button>
        </div>
        {sidebarCollapsed && (
          <button onClick={toggleSidebar} className="mx-auto hidden size-10 items-center justify-center rounded-full text-ink-3 hover:bg-card-2 hover:text-ink lg:flex" aria-label="Expand sidebar" title="Expand  [">
            <PanelLeftOpen className="size-4" />
          </button>
        )}
      </div>
    </aside>
  );
}
