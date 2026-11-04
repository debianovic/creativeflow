import { Square } from 'lucide-react';
import { useStudio } from '@/store/studio';
import { useUi } from '@/store/ui';
import { useNow } from '@/hooks/useHotkeys';
import { fmtStopwatch } from '@/lib/utils';

/** Global running-timer pill shown in the top bar. */
export function TimerWidget() {
  const { timer, stopTimer, data } = useStudio();
  const { openTask } = useUi();
  const now = useNow(!!timer);
  if (!timer) return null;
  const task = data.tasks.find((t) => t.id === timer.taskId);
  return (
    <div className="animate-in flex h-8 items-center gap-0 overflow-hidden rounded-[3px] border border-accent/40 bg-accent/10">
      <button onClick={() => openTask(timer.taskId)} className="flex h-full items-center gap-2 pr-2 pl-2.5 text-left hover:bg-accent/10">
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
          <span className="relative inline-flex size-2 rounded-full bg-accent" />
        </span>
        <span className="num font-mono text-[12px] font-medium text-accent">{fmtStopwatch(now - timer.startedAt)}</span>
        <span className="hidden max-w-[160px] truncate text-[12px] text-neutral-600 md:inline dark:text-neutral-300">{task?.title}</span>
      </button>
      <button onClick={() => stopTimer()} className="flex h-full items-center border-l border-accent/30 px-2 text-accent hover:bg-accent hover:text-white" aria-label="Stop timer" title="Stop & log time">
        <Square className="size-3 fill-current" />
      </button>
    </div>
  );
}

/** Inline start/stop control for a single task. */
export function TaskTimerButton({ taskId, compact }: { taskId: string; compact?: boolean }) {
  const { timer, startTimer, stopTimer } = useStudio();
  const running = timer?.taskId === taskId;
  const now = useNow(running);
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        if (running) stopTimer();
        else startTimer(taskId);
      }}
      className={
        running
          ? 'inline-flex h-8 items-center gap-2 rounded-[3px] bg-accent px-3 text-[12px] font-medium text-white hover:bg-accent-hover'
          : 'inline-flex h-8 items-center gap-2 rounded-[3px] border border-neutral-200 px-3 text-[12px] font-medium hover:border-accent hover:text-accent dark:border-neutral-800'
      }
    >
      {running ? <Square className="size-3 fill-current" /> : <span className="size-0 border-y-[5px] border-l-[8px] border-y-transparent border-l-current" />}
      {running ? <span className="num font-mono">{fmtStopwatch(now - timer!.startedAt)}</span> : compact ? 'Start' : 'Start timer'}
    </button>
  );
}
