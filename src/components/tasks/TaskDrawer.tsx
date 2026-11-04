import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clapperboard, EyeOff, Lock, Trash2, X } from 'lucide-react';
import type { Priority, Service, Stage } from '@/types';
import { useUi } from '@/store/ui';
import { useStudio } from '@/store/studio';
import { useLookups } from '@/hooks/useDerived';
import { PRIORITIES, SERVICES, STAGES } from '@/lib/constants';
import { Avatar, Button, Drawer, IconButton, Label, Progress, StageBadge } from '@/components/ui';
import { TaskTimerButton } from '@/components/time/TimerWidget';
import { cn, fmtDate, fmtDateTime, fmtMinutes, relTime, today } from '@/lib/utils';

export function TaskDrawer() {
  const { openTaskId, openTask } = useUi();
  return (
    <Drawer open={!!openTaskId} onClose={() => openTask(null)} label="Task details">
      {openTaskId && <TaskDetail id={openTaskId} onClose={() => openTask(null)} />}
    </Drawer>
  );
}

function TaskDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, updateTask, moveTask, deleteTask, remove, logTime, addComment, me } = useStudio();
  const { projects, clients, members, tracked } = useLookups();
  const task = data.tasks.find((t) => t.id === id);
  const [title, setTitle] = useState(task?.title ?? '');
  const [desc, setDesc] = useState(task?.description ?? '');

  useEffect(() => {
    setTitle(task?.title ?? '');
    setDesc(task?.description ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const entries = useMemo(
    () => data.time_entries.filter((e) => e.taskId === id).sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
    [data.time_entries, id],
  );
  const comments = useMemo(
    () => data.comments.filter((c) => c.taskId === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [data.comments, id],
  );
  const assets = data.assets.filter((a) => a.taskId === id);

  if (!task) return <p className="p-6 text-[13px] text-neutral-500">This task no longer exists.</p>;

  const project = projects.get(task.projectId);
  const client = project ? clients.get(project.clientId) : undefined;
  const spent = tracked.get(task.id) ?? 0;
  const ratio = task.estimateMinutes ? spent / task.estimateMinutes : 0;
  const meMember = members.get(me);

  return (
    <>
      <div className="hairline flex h-12 shrink-0 items-center gap-2 border-b px-4">
        <span className="size-2" style={{ background: client?.accent }} />
        <span className="num font-mono text-[11.5px] text-neutral-500">{project?.code}</span>
        <span className="truncate text-[12px] text-neutral-500">· {client?.company}</span>
        <div className="ml-auto flex items-center gap-1">
          <IconButton
            icon={Trash2}
            label="Delete task"
            onClick={() => {
              deleteTask(task.id);
              onClose();
            }}
          />
          <IconButton icon={X} label="Close" onClick={onClose} />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-5 pt-5 pb-4">
          <StageBadge stage={task.stage} />
          <textarea
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => title.trim() && title !== task.title && updateTask(task.id, { title: title.trim() })}
            rows={1}
            className="mt-3 w-full resize-none bg-transparent text-[22px] leading-tight font-semibold tracking-[-0.02em] outline-none [field-sizing:content]"
          />
          <textarea
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            onBlur={() => desc !== task.description && updateTask(task.id, { description: desc })}
            placeholder="Add a brief, specs, references…"
            rows={2}
            className="mt-1 w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-neutral-600 outline-none placeholder:text-neutral-400 [field-sizing:content] dark:text-neutral-400"
          />
        </div>

        {/* Properties */}
        <dl className="hairline grid grid-cols-2 border-y text-[13px]">
          <Prop label="Stage">
            <select className="prop" value={task.stage} onChange={(e) => moveTask(task.id, e.target.value as Stage)}>
              {STAGES.map((s) => <option key={s.id} value={s.id}>{s.index} · {s.label}</option>)}
            </select>
          </Prop>
          <Prop label="Service">
            <select className="prop" value={task.service} onChange={(e) => updateTask(task.id, { service: e.target.value as Service })}>
              {SERVICES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </Prop>
          <Prop label="Priority">
            <select className="prop" value={task.priority} onChange={(e) => updateTask(task.id, { priority: e.target.value as Priority })}>
              {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </Prop>
          <Prop label="Owner">
            <select className="prop" value={task.assigneeId ?? ''} onChange={(e) => updateTask(task.id, { assigneeId: e.target.value || null })}>
              <option value="">Unassigned</option>
              {data.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Prop>
          <Prop label="Start">
            <input type="date" className="prop num" value={task.startDate} onChange={(e) => e.target.value && updateTask(task.id, { startDate: e.target.value })} />
          </Prop>
          <Prop label="Due">
            <input type="date" className="prop num" value={task.dueDate} onChange={(e) => e.target.value && updateTask(task.id, { dueDate: e.target.value })} />
          </Prop>
        </dl>

        {/* Time */}
        <section className="hairline border-b px-5 py-5">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <p className="eyebrow mb-1">Tracked vs. quoted</p>
              <p className="num text-[26px] leading-none font-semibold tracking-tight">
                {fmtMinutes(spent)}
                <span className="text-[15px] font-normal text-neutral-400"> / </span>
                <EstimateInput minutes={task.estimateMinutes} onChange={(m) => updateTask(task.id, { estimateMinutes: m })} />
              </p>
            </div>
            <TaskTimerButton taskId={task.id} />
          </div>
          <Progress value={ratio} tone={ratio > 1 ? 'warn' : 'neutral'} />
          <p className="num mt-1.5 text-[11.5px] text-neutral-500">
            {task.estimateMinutes === 0
              ? 'No estimate set'
              : ratio > 1
                ? `${fmtMinutes(spent - task.estimateMinutes)} over budget`
                : `${fmtMinutes(task.estimateMinutes - spent)} remaining · ${Math.round(ratio * 100)}% used`}
          </p>

          <ManualLog onLog={(minutes, date, note, billable) => logTime({ taskId: task.id, memberId: me, minutes, startedAt: new Date(date + 'T12:00:00').toISOString(), note, billable, source: 'manual' })} />

          {entries.length > 0 && (
            <ul className="hairline mt-4 border-t">
              {entries.slice(0, 8).map((e) => (
                <li key={e.id} className="hairline group flex h-9 items-center gap-3 border-b text-[12.5px]">
                  <Avatar member={members.get(e.memberId)} size="xs" />
                  <span className="num w-[92px] shrink-0 text-neutral-500">{fmtDate(e.startedAt.slice(0, 10), { day: '2-digit', month: 'short', year: '2-digit' })}</span>
                  <span className="flex-1 truncate text-neutral-600 dark:text-neutral-400">{e.note || <span className="text-neutral-400">—</span>}</span>
                  {!e.billable && <span className="text-[10.5px] text-neutral-400 uppercase">non-bill</span>}
                  <span className="num font-mono text-[11px] text-neutral-400">{e.source === 'timer' ? 'TMR' : 'MAN'}</span>
                  <span className="num w-14 text-right font-medium">{fmtMinutes(e.minutes)}</span>
                  <button onClick={() => remove('time_entries', e.id)} className="text-neutral-400 opacity-0 group-hover:opacity-100 hover:text-urgent" aria-label="Delete entry">
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
              {entries.length > 8 && <li className="num pt-2 text-[11.5px] text-neutral-500">+ {entries.length - 8} earlier entries</li>}
            </ul>
          )}
        </section>

        {/* Deliverables */}
        {assets.length > 0 && (
          <section className="hairline border-b px-5 py-4">
            <p className="eyebrow mb-2">Deliverables</p>
            <ul className="space-y-1">
              {assets.map((a) => {
                const vs = data.asset_versions.filter((v) => v.assetId === a.id);
                const latest = vs.sort((x, y) => y.createdAt.localeCompare(x.createdAt))[0];
                const open = data.comments.filter((c) => vs.some((v) => v.id === c.versionId) && !c.resolved).length;
                return (
                  <li key={a.id}>
                    <Link to={`/review/${a.id}`} onClick={onClose} className="hairline flex h-10 items-center gap-3 border px-3 text-[13px] hover:border-accent">
                      <Clapperboard className="size-4 text-neutral-400" strokeWidth={1.75} />
                      <span className="flex-1 truncate">{a.title}</span>
                      {open > 0 && <span className="num text-[11.5px] text-accent">{open} open</span>}
                      <span className="num font-mono text-[11px] text-neutral-500">{latest?.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Discussion */}
        <section className="px-5 py-5">
          <p className="eyebrow mb-3">Discussion</p>
          <ul className="space-y-4">
            {comments.length === 0 && <li className="text-[12.5px] text-neutral-500">No notes yet.</li>}
            {comments.map((c) => (
              <li key={c.id} className="flex gap-3">
                <Avatar name={c.authorName} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-[12px]">
                    <span className="font-medium">{c.authorName}</span>
                    <span className="text-neutral-400">{relTime(c.createdAt)}</span>
                    {c.internal && (
                      <span className="inline-flex items-center gap-1 text-[10.5px] text-amber-600 uppercase dark:text-amber-500">
                        <Lock className="size-2.5" /> Internal
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-neutral-700 dark:text-neutral-300">{c.body}</p>
                </div>
              </li>
            ))}
          </ul>
          <CommentComposer onSubmit={(body, internal) => addComment({ taskId: task.id, versionId: null, authorName: meMember?.name ?? 'Studio', authorRole: 'studio', body, internal, timecode: null, pinX: null, pinY: null })} />
          <p className="mt-4 text-[11px] text-neutral-400">Created {fmtDateTime(task.createdAt)}</p>
        </section>
      </div>
    </>
  );
}

function Prop({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="hairline flex h-11 items-center gap-3 border-b px-5 odd:border-r [&:nth-last-child(-n+2)]:border-b-0 [&_.prop]:w-full [&_.prop]:min-w-0 [&_.prop]:cursor-pointer [&_.prop]:bg-transparent [&_.prop]:text-[13px] [&_.prop]:outline-none [&_.prop:hover]:text-accent">
      <dt className="eyebrow w-14 shrink-0">{label}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}

function EstimateInput({ minutes, onChange }: { minutes: number; onChange: (m: number) => void }) {
  const [v, setV] = useState(String(minutes / 60));
  useEffect(() => setV(String(Math.round((minutes / 60) * 100) / 100)), [minutes]);
  return (
    <span className="text-[15px] font-normal text-neutral-500">
      <input
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => {
          const h = Number(v);
          if (!Number.isNaN(h) && h >= 0) onChange(Math.round(h * 60));
        }}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        className="num w-10 border-b border-dashed border-neutral-300 bg-transparent text-right outline-none focus:border-accent dark:border-neutral-700"
        aria-label="Estimate in hours"
      />
      h est.
    </span>
  );
}

function ManualLog({ onLog }: { onLog: (minutes: number, date: string, note: string, billable: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [h, setH] = useState('1');
  const [m, setM] = useState('0');
  const [date, setDate] = useState(today());
  const [note, setNote] = useState('');
  const [billable, setBillable] = useState(true);
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="mt-3 text-[12px] font-medium text-accent hover:underline">
        + Log time manually
      </button>
    );
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const minutes = (Number(h) || 0) * 60 + (Number(m) || 0);
    if (minutes <= 0) return;
    onLog(minutes, date, note, billable);
    setNote('');
    setOpen(false);
  };
  return (
    <form onSubmit={submit} className="hairline animate-in mt-3 grid grid-cols-[1fr_64px_64px] gap-2 border p-3">
      <div>
        <Label>Date</Label>
        <input type="date" className="field num" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div>
        <Label>Hours</Label>
        <input className="field num" inputMode="numeric" value={h} onChange={(e) => setH(e.target.value)} />
      </div>
      <div>
        <Label>Min</Label>
        <input className="field num" inputMode="numeric" value={m} onChange={(e) => setM(e.target.value)} />
      </div>
      <input className="field col-span-3" placeholder="What did you work on?" value={note} onChange={(e) => setNote(e.target.value)} />
      <label className="col-span-3 flex items-center gap-2 text-[12px] text-neutral-600 dark:text-neutral-400">
        <input type="checkbox" checked={billable} onChange={(e) => setBillable(e.target.checked)} className="accent-[#6366f1]" /> Billable
        <span className="ml-auto flex gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button type="submit" size="sm" variant="primary">Log time</Button>
        </span>
      </label>
    </form>
  );
}

export function CommentComposer({
  onSubmit,
  allowInternal = true,
  placeholder = 'Write a note…',
  prefix,
}: {
  onSubmit: (body: string, internal: boolean) => void;
  allowInternal?: boolean;
  placeholder?: string;
  prefix?: React.ReactNode;
}) {
  const [body, setBody] = useState('');
  const [internal, setInternal] = useState(true);
  const submit = () => {
    if (!body.trim()) return;
    onSubmit(body.trim(), allowInternal && internal);
    setBody('');
  };
  return (
    <div className={cn('hairline mt-4 border bg-white focus-within:border-accent dark:bg-neutral-950', internal && allowInternal && 'border-amber-500/40')}>
      <div className="flex items-start gap-2 px-3 pt-2.5">
        {prefix}
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submit();
          }}
          placeholder={placeholder}
          rows={2}
          className="min-h-[44px] flex-1 resize-none bg-transparent text-[13px] outline-none placeholder:text-neutral-400 [field-sizing:content]"
        />
      </div>
      <div className="flex items-center gap-2 px-2 pb-2">
        {allowInternal && (
          <button
            type="button"
            onClick={() => setInternal((v) => !v)}
            className={cn('inline-flex h-6 items-center gap-1.5 px-1.5 text-[11.5px]', internal ? 'text-amber-600 dark:text-amber-500' : 'text-neutral-500')}
            title="Internal notes are never shown in the client portal"
          >
            {internal ? <EyeOff className="size-3" /> : <span className="size-3 rounded-full border border-current" />}
            {internal ? 'Internal only' : 'Visible to client'}
          </button>
        )}
        <span className="ml-auto text-[11px] text-neutral-400">⌘↵</span>
        <Button size="sm" variant="primary" onClick={submit} disabled={!body.trim()}>
          Post
        </Button>
      </div>
    </div>
  );
}
