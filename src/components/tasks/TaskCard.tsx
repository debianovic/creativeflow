import { memo } from 'react';
import { CalendarDays, MessageSquare } from 'lucide-react';
import type { Task } from '@/types';
import { Avatar, PriorityFlag, ServiceTag } from '@/components/ui';
import { useLookups } from '@/hooks/useDerived';
import { useStudio } from '@/store/studio';
import { cn, daysUntil, dueLabel, fmtMinutes } from '@/lib/utils';

export const TaskCard = memo(function TaskCard({
  task,
  onOpen,
  dragging,
  draggable,
  onDragStart,
  onDragEnd,
}: {
  task: Task;
  onOpen: () => void;
  dragging?: boolean;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: () => void;
}) {
  const { projects, members, clients, tracked, commentCount } = useLookups();
  const { timer } = useStudio();
  const project = projects.get(task.projectId);
  const client = project ? clients.get(project.clientId) : undefined;
  const spent = tracked.get(task.id) ?? 0;
  const ratio = task.estimateMinutes ? spent / task.estimateMinutes : 0;
  const over = ratio > 1;
  const d = daysUntil(task.dueDate);
  const late = d < 0 && task.stage !== 'approved';
  const running = timer?.taskId === task.id;
  const comments = commentCount.get(task.id) ?? 0;

  return (
    <article
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen())}
      tabIndex={0}
      className={cn(
        'group card relative cursor-pointer p-4 transition-[box-shadow,opacity,transform] duration-150 select-none hover:-translate-y-0.5 hover:shadow-float active:scale-[0.99]',
        dragging && 'scale-[0.97] opacity-40',
        running && 'ring-2 ring-accent',
      )}
    >
      <div className="mb-2.5 flex items-center gap-2">
        <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-card-2 px-2.5 py-1 text-[11.5px] font-medium text-ink-2">
          <span className="size-2 shrink-0 rounded-full" style={{ background: client?.accent }} />
          <span className="truncate">{client?.company}</span>
        </span>
        <span className="ml-auto">
          <PriorityFlag priority={task.priority} />
        </span>
      </div>
      <h3 className="text-[14.5px] leading-snug font-semibold tracking-[-0.01em]">{task.title}</h3>

      {task.estimateMinutes > 0 && (
        <div className="mt-3">
          <div className="mb-1.5 flex justify-between text-[11.5px] text-ink-3">
            <span className="num">
              {fmtMinutes(spent)} / {fmtMinutes(task.estimateMinutes)}
            </span>
            {over && <span className="num font-semibold text-rose-ink">+{fmtMinutes(spent - task.estimateMinutes)}</span>}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-card-2 dark:bg-neutral-800">
            <div className={cn('h-full rounded-full', over ? 'bg-rose-ink' : 'bg-accent')} style={{ width: `${Math.min(1, ratio) * 100}%` }} />
          </div>
        </div>
      )}

      <div className="mt-3.5 flex items-center gap-2">
        <ServiceTag service={task.service} />
        {comments > 0 && (
          <span className="num inline-flex items-center gap-1 text-[11.5px] text-ink-3">
            <MessageSquare className="size-3.5" strokeWidth={1.9} />
            {comments}
          </span>
        )}
        {running && <span className="size-2 animate-pulse rounded-full bg-accent" title="Timer running" />}
        <span className={cn('num ml-auto inline-flex items-center gap-1 text-[11.5px] font-medium', late ? 'text-rose-ink' : 'text-ink-3')}>
          {task.stage === 'approved' ? 'Done' : <><CalendarDays className="size-3.5" />{dueLabel(task.dueDate)}</>}
        </span>
        <Avatar member={task.assigneeId ? members.get(task.assigneeId) : null} size="xs" />
      </div>
    </article>
  );
});
