import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { Stage, Task } from '@/types';
import { STAGES } from '@/lib/constants';
import { useStudio } from '@/store/studio';
import { useUi } from '@/store/ui';
import { cn, fmtMinutes, sum } from '@/lib/utils';
import { stageTile } from '@/components/ui';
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
    <div className="-mx-4 snap-x snap-mandatory overflow-x-auto scroll-px-4 px-4 pb-4 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6">
      <div className="grid w-max grid-flow-col auto-cols-[82vw] gap-3 sm:auto-cols-[320px] 2xl:w-full 2xl:min-w-[1320px] 2xl:auto-cols-fr">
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
              className={cn('flex min-h-[60vh] snap-start flex-col rounded-[26px] bg-card-2/70 p-2.5 transition-colors dark:bg-neutral-900/50', isTarget && dragId && 'bg-lav')}
            >
              <header className="mb-2.5 flex items-center gap-2.5 px-1.5 pt-1">
                <span className={cn('tile-ink num flex size-8 shrink-0 items-center justify-center rounded-xl text-[13px] font-bold', stageTile(s.id))}>{col.length}</span>
                <div className="min-w-0 flex-1 leading-tight">
                  <h2 className="truncate text-[14px] font-bold tracking-tight">{s.label}</h2>
                  <p className="num text-[11.5px] text-ink-3">{est ? `${fmtMinutes(est)} estimated` : 'No estimate'}</p>
                </div>
                <button
                  onClick={() => openComposer({ stage: s.id, projectId })}
                  className="flex size-8 items-center justify-center rounded-full bg-card text-ink-2 shadow-soft hover:text-accent"
                  aria-label={`Add task to ${s.label}`}
                >
                  <Plus className="size-4" />
                </button>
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
                    className="flex h-24 items-center justify-center rounded-[22px] border-2 border-dashed border-line text-[13px] font-medium text-ink-3 hover:border-accent hover:text-accent"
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

const DropLine = () => <div className="my-1 h-1 w-full rounded-full bg-accent" />;
