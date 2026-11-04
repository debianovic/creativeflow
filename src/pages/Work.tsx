import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, ExternalLink, KanbanSquare, Rows3, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Priority, Service } from '@/types';
import { useStudio } from '@/store/studio';
import { useLookups } from '@/hooks/useDerived';
import { PRIORITIES, SERVICES } from '@/lib/constants';
import { Button, PageHeader, Segmented, Skeleton } from '@/components/ui';
import { KanbanBoard } from '@/components/tasks/KanbanBoard';
import { ListView } from '@/components/tasks/ListView';
import { CalendarView } from '@/components/tasks/CalendarView';
import { cn, fmtDate, fmtMinutes, sum } from '@/lib/utils';

type View = 'board' | 'calendar' | 'list';

export default function Work() {
  const { data, status, me } = useStudio();
  const { clients, tracked } = useLookups();
  const [params, setParams] = useSearchParams();

  const view = (params.get('view') as View) || 'board';
  const projectId = params.get('project') || '';
  const q = params.get('q') || '';
  const service = (params.get('service') as Service) || '';
  const priority = (params.get('priority') as Priority) || '';
  const mine = params.get('mine') === '1';

  const set = (k: string, v: string) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        if (v) n.set(k, v);
        else n.delete(k);
        return n;
      },
      { replace: true },
    );

  const project = data.projects.find((p) => p.id === projectId);
  const client = project ? clients.get(project.clientId) : undefined;

  const tasks = useMemo(() => {
    const ql = q.toLowerCase();
    return data.tasks.filter(
      (t) =>
        (!projectId || t.projectId === projectId) &&
        (!service || t.service === service) &&
        (!priority || t.priority === priority) &&
        (!mine || t.assigneeId === me) &&
        (!ql || t.title.toLowerCase().includes(ql) || t.description.toLowerCase().includes(ql)) &&
        // hide archived/delivered projects from the global board unless selected
        (projectId || data.projects.find((p) => p.id === t.projectId)?.status !== 'delivered'),
    );
  }, [data.tasks, data.projects, projectId, service, priority, mine, me, q]);

  const est = sum(tasks, (t) => t.estimateMinutes);
  const spent = sum(tasks, (t) => tracked.get(t.id) ?? 0);
  const filtersActive = !!(q || service || priority || mine);

  return (
    <div className="space-y-5">
      <PageHeader
        index={project ? `02 — ${project.code}` : '02 — All projects'}
        title={project ? project.name : 'Production board'}
        meta={
          <span className="num flex flex-wrap items-center gap-x-4 gap-y-1">
            {client && (
              <span className="flex items-center gap-1.5">
                <span className="size-2" style={{ background: client.accent }} />
                {client.company}
              </span>
            )}
            <span>{tasks.length} tasks</span>
            <span>{fmtMinutes(spent)} tracked of {fmtMinutes(est)} quoted</span>
            {project && <span>Due {fmtDate(project.dueDate, { day: '2-digit', month: 'short', year: 'numeric' })}</span>}
          </span>
        }
        actions={
          <>
            {client && (
              <Link to={`/portal/${client.id}`}>
                <Button icon={ExternalLink} size="sm">Client view</Button>
              </Link>
            )}
            <Segmented
              value={view}
              onChange={(v) => set('view', v === 'board' ? '' : v)}
              options={[
                { value: 'board', label: 'Board', icon: KanbanSquare },
                { value: 'calendar', label: 'Calendar', icon: CalendarDays },
                { value: 'list', label: 'List', icon: Rows3 },
              ]}
            />
          </>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-neutral-400" />
          <input value={q} onChange={(e) => set('q', e.target.value)} placeholder="Filter tasks" className="field h-8 w-48 pl-8" />
        </div>
        <select className="field h-8 w-auto" value={projectId} onChange={(e) => set('project', e.target.value)}>
          <option value="">All projects</option>
          {data.projects.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
        </select>
        <select className="field h-8 w-auto" value={service} onChange={(e) => set('service', e.target.value)}>
          <option value="">Any service</option>
          {SERVICES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <select className="field h-8 w-auto" value={priority} onChange={(e) => set('priority', e.target.value)}>
          <option value="">Any priority</option>
          {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
        <button
          onClick={() => set('mine', mine ? '' : '1')}
          className={cn(
            'hairline h-8 border px-3 text-[12.5px] transition-colors',
            mine ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900' : 'hover:border-neutral-400',
          )}
        >
          My tasks
        </button>
        {filtersActive && (
          <Button size="sm" variant="ghost" icon={X} onClick={() => setParams(projectId ? { project: projectId, ...(view !== 'board' ? { view } : {}) } : view !== 'board' ? { view } : {})}>
            Clear
          </Button>
        )}
      </div>

      {status === 'loading' ? (
        <BoardSkeleton />
      ) : view === 'board' ? (
        <KanbanBoard tasks={tasks} projectId={projectId || undefined} />
      ) : view === 'calendar' ? (
        <CalendarView tasks={tasks} projectId={projectId || undefined} />
      ) : (
        <ListView tasks={tasks} />
      )}
    </div>
  );
}

function BoardSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-8" />
          {Array.from({ length: 3 - (i % 2) }, (_, j) => <Skeleton key={j} className="h-[118px]" />)}
        </div>
      ))}
    </div>
  );
}
