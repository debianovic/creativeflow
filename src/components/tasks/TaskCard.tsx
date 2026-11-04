import { memo } from 'react';
import { MessageSquare } from 'lucide-react';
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
        'group hairline relative cursor-pointer border bg-white p-3 transition-[border,box-shadow,opacity,transform] duration-150 select-none hover:border-neutral-300 hover:shadow-[0_1px_0_0_rgba(0,0,0,0.04)] dark:bg-neutral-900 dark:hover:border-neutral-700',
        dragging && 'scale-[0.98] opacity-40',
        running && 'border-accent/60 dark:border-accent/60',
      )}
    >
      {task.priority === 'urgent' && <span className="absolute inset-y-0 left-0 w-[2px] bg-urgent" />}
      <div className="mb-2 flex items-center gap-2 text-[11px] text-neutral-500">
        <span className="size-1.5 shrink-0" style={{ background: client?.accent }} />
        <span className="num truncate font-mono">{project?.code}</span>
        <span className="ml-auto">
          <PriorityFlag priority={task.priority} />
        </span>
      </div>
      <h3 className="mb-3 text-[13px] leading-snug font-medium tracking-[-0.01em] text-neutral-900 dark:text-neutral-100">{task.title}</h3>

      {task.estimateMinutes > 0 && (
        <div className="mb-3">
          <div className="mb-1 flex justify-between text-[10.5px] text-neutral-500">
            <span className="num">
              {fmtMinutes(spent)} <span className="text-neutral-400 dark:text-neutral-600">/ {fmtMinutes(task.estimateMinutes)}</span>
            </span>
            {over && <span className="num font-medium text-urgent">+{fmtMinutes(spent - task.estimateMinutes)}</span>}
          </div>
          <div className="h-[2px] w-full bg-neutral-100 dark:bg-neutral-800">
            <div className={cn('h-full', over ? 'bg-urgent' : 'bg-neutral-900 dark:bg-neutral-300')} style={{ width: `${Math.min(1, ratio) * 100}%` }} />
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        <ServiceTag service={task.service} />
        {comments > 0 && (
          <span className="num inline-flex items-center gap-1 text-[11px] text-neutral-500">
            <MessageSquare className="size-3" strokeWidth={1.75} />
            {comments}
          </span>
        )}
        {running && <span className="size-1.5 animate-pulse rounded-full bg-accent" title="Timer running" />}
        <span className={cn('num ml-auto text-[11px]', late ? 'font-medium text-urgent' : d <= 1 && task.stage !== 'approved' ? 'text-neutral-900 dark:text-neutral-100' : 'text-neutral-500')}>
          {task.stage === 'approved' ? '✓' : dueLabel(task.dueDate)}
        </span>
        <Avatar member={task.assigneeId ? members.get(task.assigneeId) : null} size="xs" />
      </div>
    </article>
  );
});
