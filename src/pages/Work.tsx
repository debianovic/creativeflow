import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, ChevronDown, ExternalLink, KanbanSquare, Rows3, Search, X } from 'lucide-react';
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
        index={project ? project.code : 'All projects'}
        title={project ? project.name : 'Tasks'}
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

      {/* Filters — one swipeable row of chips on phones */}
      <div className="scroll-x -mx-4 items-center px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        <div className="relative shrink-0">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-3" />
          <input value={q} onChange={(e) => set('q', e.target.value)} placeholder="Filter tasks" className="h-10 w-44 rounded-full bg-card pr-4 pl-10 text-[13.5px] shadow-soft outline-none placeholder:text-ink-3 focus:ring-2 focus:ring-accent sm:w-56" />
        </div>
        <button onClick={() => set('mine', mine ? '' : '1')} className={cn('chip h-10 shrink-0 shadow-soft', mine && 'chip-on')}>
          My tasks
        </button>
        <ChipSelect value={projectId} onChange={(v) => set('project', v)} placeholder="All projects" options={data.projects.map((p) => ({ value: p.id, label: p.name }))} />
        <ChipSelect value={service} onChange={(v) => set('service', v)} placeholder="Any service" options={SERVICES.map((s) => ({ value: s.id, label: s.label }))} />
        <ChipSelect value={priority} onChange={(v) => set('priority', v)} placeholder="Any priority" options={PRIORITIES.map((p) => ({ value: p.id, label: p.label }))} />
        {filtersActive && (
          <Button size="md" variant="ghost" icon={X} onClick={() => setParams(projectId ? { project: projectId, ...(view !== 'board' ? { view } : {}) } : view !== 'board' ? { view } : {})}>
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

function ChipSelect({ value, onChange, placeholder, options }: { value: string; onChange: (v: string) => void; placeholder: string; options: { value: string; label: string }[] }) {
  return (
    <span className="relative shrink-0">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn('chip h-10 cursor-pointer appearance-none pr-9 shadow-soft outline-none', value && 'chip-on')}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown className={cn('pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2', value ? 'text-pill-ink' : 'text-ink-3')} />
    </span>
  );
}

function BoardSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-8" />
          {Array.from({ length: 3 - (i % 2) }, (_, j) => <Skeleton key={j} className="h-[150px] rounded-[22px]" />)}
        </div>
      ))}
    </div>
  );
}
