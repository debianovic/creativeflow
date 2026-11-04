import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Task } from '@/types';
import { useLookups } from '@/hooks/useDerived';
import { useStudio } from '@/store/studio';
import { useUi } from '@/store/ui';
import { useToast } from '@/store/toast';
import { Avatar, Button, IconButton, Segmented } from '@/components/ui';
import { STAGE_BY_ID } from '@/lib/constants';
import { addDays, cn, parseISODate, toISODate } from '@/lib/utils';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

export function CalendarView({ tasks, projectId }: { tasks: Task[]; projectId?: string }) {
  const [mode, setMode] = useState<'month' | 'timeline'>('month');
  const [cursor, setCursor] = useState(() => new Date());

  const shift = (n: number) =>
    setCursor((c) => (mode === 'month' ? new Date(c.getFullYear(), c.getMonth() + n, 1) : addDays(c, n * 14)));

  const title =
    mode === 'month'
      ? cursor.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
      : `${mondayOf(addDays(cursor, -7)).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} — ${addDays(mondayOf(addDays(cursor, -7)), 41).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-[19px] font-bold tracking-tight md:mr-2">{title}</h2>
        <IconButton icon={ChevronLeft} label="Previous" onClick={() => shift(-1)} />
        <IconButton icon={ChevronRight} label="Next" onClick={() => shift(1)} />
        <Button size="sm" onClick={() => setCursor(new Date())}>Today</Button>
        <Segmented
          className="ml-auto max-md:hidden"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'month', label: 'Month' },
            { value: 'timeline', label: 'Timeline' },
          ]}
        />
      </div>
      <div className="md:hidden">
        <CompactMonth tasks={tasks} cursor={cursor} />
      </div>
      <div className="hidden md:block">
        {mode === 'month' ? <Month tasks={tasks} cursor={cursor} projectId={projectId} /> : <Timeline tasks={tasks} cursor={cursor} />}
      </div>
    </div>
  );
}

function Month({ tasks, cursor, projectId }: { tasks: Task[]; cursor: Date; projectId?: string }) {
  const { updateTask } = useStudio();
  const { openTask, openComposer } = useUi();
  const { projects, clients } = useLookups();
  const { toast } = useToast();
  const [over, setOver] = useState<string | null>(null);

  const days = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = mondayOf(first);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [cursor]);

  const byDay = useMemo(() => {
    const m = new Map<string, Task[]>();
    tasks.forEach((t) => m.set(t.dueDate, [...(m.get(t.dueDate) ?? []), t]));
    return m;
  }, [tasks]);

  const todayIso = toISODate(new Date());

  const reschedule = (id: string, iso: string) => {
    const t = tasks.find((x) => x.id === id);
    if (!t || t.dueDate === iso) return;
    const dur = parseISODate(t.dueDate).getTime() - parseISODate(t.startDate).getTime();
    const start = toISODate(new Date(parseISODate(iso).getTime() - dur));
    updateTask(id, { dueDate: iso, startDate: start });
    toast('Rescheduled', { detail: `${t.title} → ${parseISODate(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}` });
  };

  return (
    <div className="card overflow-x-auto">
      <div className="min-w-[760px]">
        <div className="hairline grid grid-cols-7 border-b">
          {WEEKDAYS.map((d) => (
            <div key={d} className="eyebrow hairline border-r px-2 py-2 last:border-r-0">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d) => {
            const iso = toISODate(d);
            const inMonth = d.getMonth() === cursor.getMonth();
            const list = (byDay.get(iso) ?? []).sort((a, b) => a.position - b.position);
            const isToday = iso === todayIso;
            const weekend = d.getDay() === 0 || d.getDay() === 6;
            return (
              <div
                key={iso}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(iso);
                }}
                onDragLeave={() => setOver((o) => (o === iso ? null : o))}
                onDrop={(e) => {
                  e.preventDefault();
                  setOver(null);
                  reschedule(e.dataTransfer.getData('text/plain'), iso);
                }}
                onDoubleClick={() => openComposer({ dueDate: iso, projectId })}
                className={cn(
                  'hairline group relative min-h-[112px] border-r border-b p-1.5 transition-colors [&:nth-child(7n)]:border-r-0',
                  !inMonth && 'bg-neutral-50/70 dark:bg-neutral-950/60',
                  weekend && inMonth && 'bg-neutral-50/40 dark:bg-neutral-900/30',
                  over === iso && 'bg-lav',
                )}
              >
                <div className="mb-1 flex items-center justify-between px-0.5">
                  <span
                    className={cn(
                      'num flex h-5 min-w-5 items-center justify-center text-[11.5px]',
                      isToday ? 'rounded-full bg-accent px-1.5 font-semibold text-white' : inMonth ? 'text-neutral-700 dark:text-neutral-300' : 'text-neutral-400 dark:text-neutral-600',
                    )}
                  >
                    {d.getDate()}
                  </span>
                  <button
                    onClick={() => openComposer({ dueDate: iso, projectId })}
                    className="text-[14px] leading-none text-neutral-400 opacity-0 group-hover:opacity-100 hover:text-accent"
                    aria-label="Add task on this day"
                  >
                    +
                  </button>
                </div>
                <div className="space-y-1">
                  {list.slice(0, 3).map((t) => {
                    const c = clients.get(projects.get(t.projectId)?.clientId ?? '');
                    return (
                      <button
                        key={t.id}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)}
                        onClick={() => openTask(t.id)}
                        className={cn(
                          'flex w-full items-center gap-1.5 truncate rounded-lg border-l-[3px] bg-card-2 px-2 py-1 text-left text-[11.5px] font-medium hover:bg-lav',
                          t.stage === 'approved' && 'text-neutral-400 line-through decoration-neutral-400/60',
                        )}
                        style={{ borderLeftColor: c?.accent }}
                        title={`${t.title} · ${STAGE_BY_ID[t.stage].label}`}
                      >
                        {t.priority === 'urgent' && <span className="size-1 shrink-0 rounded-full bg-urgent" />}
                        <span className="truncate">{t.title}</span>
                      </button>
                    );
                  })}
                  {list.length > 3 && <p className="num px-1.5 text-[11px] text-neutral-500">+{list.length - 3} more</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Timeline({ tasks, cursor }: { tasks: Task[]; cursor: Date }) {
  const { openTask } = useUi();
  const { projects, clients, members } = useLookups();
  const start = mondayOf(addDays(cursor, -7));
  const DAYS = 42;
  const end = addDays(start, DAYS);
  const dayW = 100 / DAYS;
  const todayOff = (parseISODate(toISODate(new Date())).getTime() - start.getTime()) / 86_400_000;

  const groups = useMemo(() => {
    const visible = tasks.filter((t) => parseISODate(t.dueDate) >= start && parseISODate(t.startDate) < end);
    const ids = [...new Set(visible.map((t) => t.projectId))];
    return ids.map((id) => ({ project: projects.get(id)!, tasks: visible.filter((t) => t.projectId === id).sort((a, b) => a.startDate.localeCompare(b.startDate)) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, cursor, projects]);

  return (
    <div className="card overflow-x-auto">
      <div className="min-w-[1000px]">
        <div className="hairline flex border-b">
          <div className="hairline w-[220px] shrink-0 border-r px-3 py-2"><span className="eyebrow">Project / task</span></div>
          <div className="relative flex flex-1">
            {Array.from({ length: DAYS / 7 }, (_, w) => (
              <div key={w} className="hairline flex-1 border-r px-2 py-2 last:border-r-0">
                <span className="eyebrow num">{addDays(start, w * 7).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</span>
              </div>
            ))}
          </div>
        </div>
        {groups.length === 0 && <p className="px-4 py-10 text-center text-[13px] text-neutral-500">Nothing scheduled in this window.</p>}
        {groups.map(({ project, tasks: ts }) => {
          const c = clients.get(project.clientId);
          return (
            <div key={project.id} className="hairline border-b last:border-b-0">
              <div className="flex h-8 items-center gap-2 bg-neutral-50/70 px-3 dark:bg-neutral-900/40">
                <span className="size-2" style={{ background: c?.accent }} />
                <span className="text-[12px] font-semibold">{project.name}</span>
                <span className="num font-mono text-[11px] text-neutral-400">{project.code}</span>
              </div>
              {ts.map((t) => {
                const s = Math.max(0, (parseISODate(t.startDate).getTime() - start.getTime()) / 86_400_000);
                const e = Math.min(DAYS, (parseISODate(t.dueDate).getTime() - start.getTime()) / 86_400_000 + 1);
                return (
                  <div key={t.id} className="flex h-9 items-center">
                    <div className="hairline flex h-full w-[220px] shrink-0 items-center border-r px-3">
                      <button onClick={() => openTask(t.id)} className="truncate text-left text-[12.5px] hover:text-accent">{t.title}</button>
                    </div>
                    <div className="relative h-full flex-1">
                      {Array.from({ length: DAYS / 7 - 1 }, (_, w) => (
                        <span key={w} className="hairline absolute inset-y-0 border-r" style={{ left: `${(w + 1) * 7 * dayW}%` }} />
                      ))}
                      {todayOff >= 0 && todayOff <= DAYS && <span className="absolute inset-y-0 w-px bg-accent" style={{ left: `${todayOff * dayW}%` }} />}
                      <button
                        onClick={() => openTask(t.id)}
                        className={cn(
                          'absolute top-1.5 flex h-6 items-center gap-1.5 overflow-hidden px-2 text-[11px] font-medium whitespace-nowrap transition-[filter] hover:brightness-110',
                          t.stage === 'approved' ? 'bg-neutral-200 text-neutral-500 dark:bg-neutral-800' : 'text-white',
                        )}
                        style={{ left: `${s * dayW}%`, width: `calc(${Math.max(1, e - s) * dayW}% - 2px)`, background: t.stage === 'approved' ? undefined : c?.accent }}
                        title={`${t.title} · ${STAGE_BY_ID[t.stage].label}`}
                      >
                        <span className="num font-mono opacity-70">{STAGE_BY_ID[t.stage].index}</span>
                        <span className="truncate">{members.get(t.assigneeId ?? '')?.initials ?? ''}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Phone calendar: compact month with busy-day dots + agenda for the picked day. */
function CompactMonth({ tasks, cursor }: { tasks: Task[]; cursor: Date }) {
  const { openTask, openComposer } = useUi();
  const { projects, clients, members } = useLookups();
  const [sel, setSel] = useState(() => toISODate(new Date()));
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const start = mondayOf(first);
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i)).filter((d, i) => i < 35 || d.getMonth() === cursor.getMonth());
  const busy = new Map<string, number>();
  tasks.forEach((t) => busy.set(t.dueDate, (busy.get(t.dueDate) ?? 0) + 1));
  const todayIso = toISODate(new Date());
  const list = tasks.filter((t) => t.dueDate === sel).sort((a, b) => a.position - b.position);
  return (
    <div className="space-y-5">
      <div className="card p-4">
        <div className="mb-2 grid grid-cols-7 text-center text-[12px] font-medium text-ink-3">
          {WEEKDAYS.map((w) => <span key={w}>{w.slice(0, 2)}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {days.map((d) => {
            const iso = toISODate(d);
            const n = busy.get(iso) ?? 0;
            const on = iso === sel;
            const inMonth = d.getMonth() === cursor.getMonth();
            return (
              <button key={iso} onClick={() => setSel(iso)} className="flex flex-col items-center py-1">
                <span
                  className={cn(
                    'num flex size-10 items-center justify-center rounded-full text-[15px] font-semibold transition-colors',
                    on ? 'bg-pill text-pill-ink' : iso === todayIso ? 'text-accent' : inMonth ? 'text-ink' : 'text-ink-3/60',
                  )}
                >
                  {d.getDate()}
                </span>
                <span className={cn('mt-0.5 size-1 rounded-full', n ? (n > 1 ? 'bg-rose-ink' : 'bg-accent') : 'bg-transparent')} />
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[19px] font-bold tracking-tight">{sel === todayIso ? "Today's tasks" : parseISODate(sel).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}</h3>
          <button onClick={() => openComposer({ dueDate: sel })} className="flex size-10 items-center justify-center rounded-2xl bg-accent text-white shadow-[0_10px_20px_-10px_rgba(99,102,241,0.9)]" aria-label="Add task on this day">
            <span className="text-[22px] leading-none">+</span>
          </button>
        </div>
        <div className="card divide-y divide-line overflow-hidden">
          {list.length === 0 && <p className="px-5 py-10 text-center text-[13.5px] text-ink-3">Nothing due on this day.</p>}
          {list.map((t) => {
            const c = clients.get(projects.get(t.projectId)?.clientId ?? '');
            return (
              <button key={t.id} onClick={() => openTask(t.id)} className="flex w-full items-start gap-3.5 px-4 py-3.5 text-left active:bg-card-2">
                <span className="mt-1.5 size-3 shrink-0 rounded-full border-[3px]" style={{ borderColor: c?.accent }} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] text-ink-3">{STAGE_BY_ID[t.stage].label}</span>
                  <span className="block text-[14.5px] font-semibold">{t.title}</span>
                  <span className="mt-0.5 block text-[12.5px] text-ink-3">{c?.company}</span>
                </span>
                <Avatar member={members.get(t.assigneeId ?? '')} size="xs" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
