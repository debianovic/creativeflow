import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Clapperboard,
  Clock,
  FolderDown,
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
  { to: '/', label: 'Overview', icon: BarChart3, index: '01' },
  { to: '/work', label: 'Work', icon: KanbanSquare, index: '02' },
  { to: '/review', label: 'Review', icon: Clapperboard, index: '03' },
  { to: '/deliverables', label: 'Handover', icon: FolderDown, index: '04' },
  { to: '/clients', label: 'Clients', icon: Users, index: '05' },
  { to: '/packages', label: 'Packages', icon: Wallet, index: '06' },
  { to: '/time', label: 'Time', icon: Clock, index: '07' },
];

export function Sidebar() {
  const { sidebarCollapsed: collapsed, toggleSidebar, mobileNavOpen, setMobileNavOpen } = useUi();
  const { data, me, studioName, status } = useStudio();
  const { members, clients } = useLookups();
  const nav = useNavigate();
  const loc = useLocation();
  const meMember = members.get(me);
  const activeProjects = data.projects.filter((p) => p.status === 'active');
  const currentProject = new URLSearchParams(loc.search).get('project');

  return (
    <>
      {mobileNavOpen && <div className="fixed inset-0 z-30 bg-neutral-950/40 lg:hidden" onClick={() => setMobileNavOpen(false)} />}
      <aside
        className={cn(
          'hairline fixed inset-y-0 left-0 z-40 flex flex-col border-r bg-neutral-50 transition-[width,transform] duration-200 dark:bg-neutral-950',
          collapsed ? 'lg:w-[60px]' : 'lg:w-[232px]',
          'w-[248px]',
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        {/* Brand */}
        <div className={cn('hairline flex h-14 items-center border-b', collapsed ? 'lg:justify-center lg:px-0' : '', 'gap-2.5 px-4')}>
          <div className="relative size-6 shrink-0 bg-neutral-900 dark:bg-neutral-100">
            <span className="absolute top-1 left-1 h-4 w-1.5 bg-accent" />
            <span className="absolute top-1 right-1 size-1.5 bg-white dark:bg-neutral-900" />
          </div>
          <div className={cn('min-w-0 leading-tight', collapsed && 'lg:hidden')}>
            <p className="truncate text-[13px] font-semibold tracking-tight">CreativeFlow</p>
            <p className="truncate text-[11px] text-neutral-500">{studioName}</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3">
          <ul className="space-y-px">
            {NAV.map((n) => (
              <li key={n.to}>
                <NavLink
                  to={n.to}
                  end={n.to === '/'}
                  onClick={() => setMobileNavOpen(false)}
                  title={collapsed ? n.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'group flex h-8 items-center gap-2.5 rounded-[3px] px-2 text-[13px] transition-colors',
                      collapsed && 'lg:justify-center lg:px-0',
                      isActive
                        ? 'bg-white font-medium text-neutral-900 shadow-[inset_2px_0_0_#6366f1] dark:bg-neutral-900 dark:text-neutral-50'
                        : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-100',
                    )
                  }
                >
                  <n.icon className="size-4 shrink-0" strokeWidth={1.75} />
                  <span className={cn('flex-1 truncate', collapsed && 'lg:hidden')}>{n.label}</span>
                  <span className={cn('num font-mono text-[10px] text-neutral-400 dark:text-neutral-600', collapsed && 'lg:hidden')}>{n.index}</span>
                </NavLink>
              </li>
            ))}
          </ul>

          <div className={cn('mt-6', collapsed && 'lg:hidden')}>
            <p className="eyebrow mb-2 px-2">Active projects</p>
            <ul className="space-y-px">
              {status === 'loading'
                ? [0, 1, 2].map((i) => <li key={i} className="mx-2 my-2 h-3 animate-shimmer bg-neutral-200 dark:bg-neutral-800" />)
                : activeProjects.map((p) => {
                    const c = clients.get(p.clientId);
                    const active = loc.pathname === '/work' && currentProject === p.id;
                    return (
                      <li key={p.id}>
                        <button
                          onClick={() => {
                            nav(`/work?project=${p.id}`);
                            setMobileNavOpen(false);
                          }}
                          className={cn(
                            'flex h-7 w-full items-center gap-2.5 rounded-[3px] px-2 text-left text-[12.5px] transition-colors',
                            active
                              ? 'bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-50'
                              : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-neutral-100',
                          )}
                        >
                          <span className="size-2 shrink-0" style={{ background: c?.accent }} />
                          <span className="flex-1 truncate">{p.name}</span>
                          <span className="num font-mono text-[10px] text-neutral-400 dark:text-neutral-600">{p.code.split('-')[0]}</span>
                        </button>
                      </li>
                    );
                  })}
            </ul>
          </div>
        </nav>

        {/* Footer: settings + profile + collapse */}
        <div className="hairline border-t p-2">
          <NavLink
            to="/settings"
            onClick={() => setMobileNavOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex h-8 items-center gap-2.5 rounded-[3px] px-2 text-[13px] text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-900',
                collapsed && 'lg:justify-center lg:px-0',
                isActive && 'bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-50',
              )
            }
          >
            <Settings className="size-4" strokeWidth={1.75} />
            <span className={cn(collapsed && 'lg:hidden')}>Settings</span>
          </NavLink>
          <div className={cn('mt-1 flex items-center gap-2.5 px-2 py-1.5', collapsed && 'lg:justify-center lg:px-0')}>
            <Avatar member={meMember} size="md" />
            <div className={cn('min-w-0 flex-1 leading-tight', collapsed && 'lg:hidden')}>
              <p className="truncate text-[12.5px] font-medium">{meMember?.name ?? '—'}</p>
              <p className="truncate text-[11px] text-neutral-500">{meMember ? ROLE_LABEL[meMember.role] : ''}</p>
            </div>
            <button
              onClick={toggleSidebar}
              className={cn('hidden size-7 items-center justify-center rounded-[3px] text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 lg:flex dark:hover:bg-neutral-900 dark:hover:text-neutral-100', collapsed && 'lg:hidden')}
              aria-label="Collapse sidebar"
              title="Collapse sidebar  ["
            >
              <PanelLeftClose className="size-4" strokeWidth={1.75} />
            </button>
          </div>
          {collapsed && (
            <button
              onClick={toggleSidebar}
              className="mx-auto mt-1 hidden size-8 items-center justify-center rounded-[3px] text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 lg:flex dark:hover:bg-neutral-900"
              aria-label="Expand sidebar"
              title="Expand sidebar  ["
            >
              <PanelLeftOpen className="size-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
