import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { Stage, Task } from '@/types';
import { STAGES } from '@/lib/constants';
import { useStudio } from '@/store/studio';
import { useUi } from '@/store/ui';
import { cn, fmtMinutes, sum } from '@/lib/utils';
import { TaskCard } from './TaskCard';

/**
 * Native HTML5 drag & drop with an insertion indicator.
 * Drop target = (stage, beforeTaskId | null = end of column).
 */
export function KanbanBoard({ tasks, projectId }: { tasks: Task[]; projectId?: string }) {
  const { moveTask } = useStudio();
  const { openTask, openComposer } = useUi();
  const [dragId, setDragId] = useState<string | null>(null);
  const [target, setTarget] = useState<{ stage: Stage; before: string | null } | null>(null);

  const byStage = (s: Stage) => tasks.filter((t) => t.stage === s).sort((a, b) => a.position - b.position);

  const onCardDragOver = (e: React.DragEvent, stage: Stage, task: Task) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const after = e.clientY > rect.top + rect.height / 2;
    const col = byStage(stage);
    const i = col.findIndex((t) => t.id === task.id);
    const before = after ? (col[i + 1]?.id ?? null) : task.id;
    if (target?.stage !== stage || target.before !== before) setTarget({ stage, before });
  };

  const drop = (e: React.DragEvent) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || dragId;
    if (id && target && target.before !== id) moveTask(id, target.stage, target.before);
    setDragId(null);
    setTarget(null);
  };

  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
      <div className="grid min-w-[1140px] grid-cols-6 gap-2.5">
        {STAGES.map((s) => {
          const col = byStage(s.id);
          const est = sum(col, (t) => t.estimateMinutes);
          const isTarget = target?.stage === s.id;
          return (
            <section
              key={s.id}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (!isTarget || target?.before !== null) {
                  // over empty column area → append to end (cards override this)
                  if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.colbody) setTarget({ stage: s.id, before: null });
                }
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setTarget((t) => (t?.stage === s.id ? null : t));
              }}
              onDrop={drop}
              className={cn('flex min-h-[60vh] flex-col transition-colors', isTarget && dragId && 'bg-accent/[0.04]')}
            >
              <header className="hairline mb-3 border-t-2 border-t-neutral-900 pt-2.5 dark:border-t-neutral-100">
                <div className="flex items-baseline gap-2">
                  <span className="num font-mono text-[11px] text-neutral-400">{s.index}</span>
                  <h2 className="flex-1 truncate text-[12.5px] font-semibold tracking-tight">{s.label}</h2>
                  <span className="num text-[12px] text-neutral-500">{col.length}</span>
                  <button
                    onClick={() => openComposer({ stage: s.id, projectId })}
                    className="flex size-5 items-center justify-center text-neutral-400 hover:text-accent"
                    aria-label={`Add task to ${s.label}`}
                  >
                    <Plus className="size-3.5" />
                  </button>
                </div>
                <p className="num mt-0.5 pl-6 text-[11px] text-neutral-400">{est ? `${fmtMinutes(est)} est.` : '—'}</p>
              </header>
              <div data-colbody="1" className="flex flex-1 flex-col gap-2">
                {col.map((t) => (
                  <div key={t.id} onDragOver={(e) => onCardDragOver(e, s.id, t)}>
                    {isTarget && target?.before === t.id && dragId !== t.id && <DropLine />}
                    <TaskCard
                      task={t}
                      draggable
                      dragging={dragId === t.id}
                      onOpen={() => openTask(t.id)}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', t.id);
                        e.dataTransfer.effectAllowed = 'move';
                        setDragId(t.id);
                      }}
                      onDragEnd={() => {
                        setDragId(null);
                        setTarget(null);
                      }}
                    />
                  </div>
                ))}
                {isTarget && target?.before === null && dragId && <DropLine />}
                {col.length === 0 && !dragId && (
                  <button
                    onClick={() => openComposer({ stage: s.id, projectId })}
                    className="hairline flex h-20 items-center justify-center border border-dashed text-[12px] text-neutral-400 hover:border-accent hover:text-accent"
                  >
                    Drop or add task
                  </button>
                )}
                <div data-colbody="1" className="min-h-12 flex-1" />
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

const DropLine = () => <div className="my-1 h-[2px] w-full bg-accent shadow-[0_0_0_2px_rgba(99,102,241,0.15)]" />;
