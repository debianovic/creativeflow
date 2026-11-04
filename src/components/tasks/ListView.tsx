import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react';
import type { Stage, Task } from '@/types';
import { PRIORITIES, STAGES } from '@/lib/constants';
import { useLookups } from '@/hooks/useDerived';
import { useStudio } from '@/store/studio';
import { useUi } from '@/store/ui';
import { Avatar, PriorityFlag, ServiceTag, stageTile } from '@/components/ui';
import { cn, daysUntil, dueLabel, fmtMinutes } from '@/lib/utils';

type SortKey = 'title' | 'due' | 'priority' | 'est' | 'tracked' | 'delta';
const prioRank = Object.fromEntries(PRIORITIES.map((p, i) => [p.id, i]));

export function ListView({ tasks }: { tasks: Task[] }) {
  const { projects, members, clients, tracked } = useLookups();
  const { moveTask } = useStudio();
  const { openTask } = useUi();
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'due', dir: 1 });
  const [collapsed, setCollapsed] = useState<Set<Stage>>(new Set());

  const sorted = useMemo(() => {
    const val = (t: Task): number | string => {
      const sp = tracked.get(t.id) ?? 0;
      switch (sort.key) {
        case 'title': return t.title.toLowerCase();
        case 'due': return t.dueDate;
        case 'priority': return prioRank[t.priority];
        case 'est': return t.estimateMinutes;
        case 'tracked': return sp;
        case 'delta': return sp - t.estimateMinutes;
      }
    };
    return [...tasks].sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * sort.dir);
  }, [tasks, sort, tracked]);

  const H = ({ k, children, className }: { k?: SortKey; children: React.ReactNode; className?: string }) => (
    <th className={cn('eyebrow h-9 px-3 text-left font-medium whitespace-nowrap', className)}>
      {k ? (
        <button className="inline-flex items-center gap-1 hover:text-neutral-900 dark:hover:text-neutral-100" onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : 1 }))}>
          {children}
          {sort.key === k && (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
        </button>
      ) : (
        children
      )}
    </th>
  );

  return (
    <>
    {/* Phone & small tablet: grouped cards */}
    <div className="space-y-6 md:hidden">
      {STAGES.map((s) => {
        const rows = sorted.filter((t) => t.stage === s.id);
        if (!rows.length) return null;
        return (
          <section key={s.id}>
            <h3 className="mb-2 flex items-center gap-2 px-1 text-[15px] font-bold">
              <span className={cn('tile-ink num flex size-7 items-center justify-center rounded-lg text-[12px]', stageTile(s.id))}>{rows.length}</span>
              {s.label}
            </h3>
            <div className="card divide-y divide-line overflow-hidden">
              {rows.map((t) => {
                const c = clients.get(projects.get(t.projectId)?.clientId ?? '');
                const late = daysUntil(t.dueDate) < 0 && t.stage !== 'approved';
                return (
                  <button key={t.id} onClick={() => openTask(t.id)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-card-2">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: c?.accent }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] font-semibold">{t.title}</span>
                      <span className="mt-0.5 flex items-center gap-2 text-[12.5px] text-ink-3">
                        <span className="truncate">{c?.company}</span>·<span className={cn('num shrink-0', late && 'font-semibold text-rose-ink')}>{dueLabel(t.dueDate)}</span>
                      </span>
                    </span>
                    <PriorityFlag priority={t.priority} />
                    <Avatar member={t.assigneeId ? members.get(t.assigneeId) : null} size="xs" />
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>

    <div className="card hidden overflow-x-auto md:block">
      <table className="w-full min-w-[980px] border-collapse text-[13px]">
        <thead className="border-b border-line">
          <tr>
            <H k="title" className="w-[34%] pl-4">Task</H>
            <H>Project</H>
            <H>Service</H>
            <H k="priority">Priority</H>
            <H>Owner</H>
            <H k="due">Due</H>
            <H k="est" className="text-right">Est.</H>
            <H k="tracked" className="text-right">Tracked</H>
            <H k="delta" className="pr-4 text-right">Δ</H>
          </tr>
        </thead>
        {STAGES.map((s) => {
          const rows = sorted.filter((t) => t.stage === s.id);
          const isCollapsed = collapsed.has(s.id);
          return (
            <tbody key={s.id}>
              <tr className="border-b border-line bg-card-2/60">
                <td colSpan={9} className="h-8 px-4">
                  <button
                    onClick={() => setCollapsed((c) => { const n = new Set(c); n.has(s.id) ? n.delete(s.id) : n.add(s.id); return n; })}
                    className="flex items-center gap-2 text-[12px] font-semibold"
                  >
                    <ChevronRight className={cn('size-3.5 text-neutral-400 transition-transform', !isCollapsed && 'rotate-90')} />
                    <span className="num font-mono text-[11px] font-normal text-neutral-400">{s.index}</span>
                    {s.label}
                    <span className="num font-normal text-neutral-500">{rows.length}</span>
                  </button>
                </td>
              </tr>
              {!isCollapsed &&
                rows.map((t) => {
                  const p = projects.get(t.projectId);
                  const c = p ? clients.get(p.clientId) : undefined;
                  const sp = tracked.get(t.id) ?? 0;
                  const delta = sp - t.estimateMinutes;
                  const late = daysUntil(t.dueDate) < 0 && t.stage !== 'approved';
                  return (
                    <tr
                      key={t.id}
                      onClick={() => openTask(t.id)}
                      className="group cursor-pointer border-b border-line transition-colors last:border-b-0 hover:bg-card-2"
                    >
                      <td className="h-12 py-0 pr-3 pl-4">
                        <div className="flex items-center gap-2.5">
                          <select
                            value={t.stage}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => moveTask(t.id, e.target.value as Stage)}
                            className="num w-9 shrink-0 cursor-pointer appearance-none bg-transparent font-mono text-[11px] text-neutral-400 outline-none hover:text-accent"
                            title="Change stage"
                          >
                            {STAGES.map((x) => (
                              <option key={x.id} value={x.id}>{x.index} {x.label}</option>
                            ))}
                          </select>
                          <span className="truncate font-medium">{t.title}</span>
                        </div>
                      </td>
                      <td className="px-3">
                        <span className="flex items-center gap-2 text-neutral-600 dark:text-neutral-400">
                          <span className="size-1.5 shrink-0" style={{ background: c?.accent }} />
                          <span className="truncate">{c?.company}</span>
                        </span>
                      </td>
                      <td className="px-3"><ServiceTag service={t.service} /></td>
                      <td className="px-3"><PriorityFlag priority={t.priority} showLabel /></td>
                      <td className="px-3"><Avatar member={t.assigneeId ? members.get(t.assigneeId) : null} size="xs" /></td>
                      <td className={cn('num px-3 whitespace-nowrap', late ? 'text-urgent' : 'text-neutral-600 dark:text-neutral-400')}>{dueLabel(t.dueDate)}</td>
                      <td className="num px-3 text-right text-neutral-500">{fmtMinutes(t.estimateMinutes)}</td>
                      <td className="num px-3 text-right">{fmtMinutes(sp)}</td>
                      <td className={cn('num pr-4 pl-3 text-right', delta > 0 ? 'text-urgent' : 'text-neutral-400')}>
                        {delta > 0 ? '+' : delta < 0 ? '−' : ''}
                        {fmtMinutes(Math.abs(delta))}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          );
        })}
      </table>
    </div>
    </>
  );
}
