import { useEffect, useState } from 'react';
import type { Priority, Service, Stage } from '@/types';
import { useUi } from '@/store/ui';
import { useStudio } from '@/store/studio';
import { PRIORITIES, SERVICES, STAGES } from '@/lib/constants';
import { Button, Label, Modal } from '@/components/ui';
import { addDays, parseISODate, toISODate, today } from '@/lib/utils';
import { cn } from '@/lib/utils';

export function TaskComposer() {
  const { composer, closeComposer, openTask } = useUi();
  const { data, createTask, me } = useStudio();
  const projects = data.projects.filter((p) => p.status !== 'delivered');

  const blank = () => ({
    title: '',
    description: '',
    projectId: composer?.projectId ?? projects[0]?.id ?? '',
    stage: (composer?.stage ?? 'briefing') as Stage,
    service: 'video' as Service,
    priority: 'normal' as Priority,
    assigneeId: me as string | null,
    dueDate: composer?.dueDate ?? toISODate(addDays(new Date(), 7)),
    estimateHours: '4',
  });
  const [f, setF] = useState(blank);

  useEffect(() => {
    if (composer) setF(blank());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composer]);

  const set = <K extends keyof ReturnType<typeof blank>>(k: K, v: ReturnType<typeof blank>[K]) => setF((x) => ({ ...x, [k]: v }));

  const submit = (e: React.FormEvent, openAfter = false) => {
    e.preventDefault();
    if (!f.title.trim() || !f.projectId) return;
    const due = f.dueDate || today();
    const start = toISODate(addDays(parseISODate(due), -Math.max(1, Math.round((Number(f.estimateHours) || 4) / 6))));
    const t = createTask({
      title: f.title.trim(),
      description: f.description,
      projectId: f.projectId,
      stage: f.stage,
      service: f.service,
      priority: f.priority,
      assigneeId: f.assigneeId,
      startDate: start < today() ? today() : start,
      dueDate: due,
      estimateMinutes: Math.round((Number(f.estimateHours) || 0) * 60),
    });
    closeComposer();
    if (openAfter) openTask(t.id);
  };

  return (
    <Modal open={!!composer} onClose={closeComposer} title="New task" width="max-w-xl">
      <form onSubmit={submit}>
        <div className="space-y-4 p-4">
          <input
            autoFocus
            value={f.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="Task title — e.g. 15s cutdown for Reels"
            className="w-full bg-transparent text-[18px] font-semibold tracking-tight outline-none placeholder:text-neutral-400"
          />
          <textarea
            value={f.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Brief, specs, deliverable formats…"
            rows={2}
            className="w-full resize-none bg-transparent text-[13px] text-neutral-600 outline-none placeholder:text-neutral-400 dark:text-neutral-400"
          />

          <div>
            <Label>Service</Label>
            <div className="flex flex-wrap gap-1.5">
              {SERVICES.map((s) => (
                <button
                  type="button"
                  key={s.id}
                  onClick={() => set('service', s.id)}
                  className={cn(
                    'hairline inline-flex h-7 items-center gap-1.5 border px-2.5 text-[12px] transition-colors',
                    f.service === s.id ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900' : 'hover:border-neutral-400',
                  )}
                >
                  <span className="size-1.5" style={{ background: s.hue }} />
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="col-span-2 sm:col-span-1">
              <Label>Project</Label>
              <select className="field" value={f.projectId} onChange={(e) => set('projectId', e.target.value)}>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
              </select>
            </div>
            <div>
              <Label>Stage</Label>
              <select className="field" value={f.stage} onChange={(e) => set('stage', e.target.value as Stage)}>
                {STAGES.map((s) => <option key={s.id} value={s.id}>{s.index} {s.label}</option>)}
              </select>
            </div>
            <div>
              <Label>Priority</Label>
              <select className="field" value={f.priority} onChange={(e) => set('priority', e.target.value as Priority)}>
                {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </div>
            <div>
              <Label>Owner</Label>
              <select className="field" value={f.assigneeId ?? ''} onChange={(e) => set('assigneeId', e.target.value || null)}>
                <option value="">Unassigned</option>
                {data.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div>
              <Label>Due</Label>
              <input type="date" className="field num" value={f.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
            </div>
            <div>
              <Label>Estimate (h)</Label>
              <input className="field num" inputMode="decimal" value={f.estimateHours} onChange={(e) => set('estimateHours', e.target.value)} />
            </div>
          </div>
        </div>
        <div className="hairline flex items-center justify-end gap-2 border-t px-4 py-3">
          <Button type="button" variant="ghost" onClick={closeComposer}>Cancel</Button>
          <Button type="button" onClick={(e) => submit(e, true)} disabled={!f.title.trim()}>Create & open</Button>
          <Button type="submit" variant="primary" disabled={!f.title.trim()}>Create task</Button>
        </div>
      </form>
    </Modal>
  );
}
