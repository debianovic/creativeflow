import { useMemo, useState } from 'react';
import { Play, Square, X } from 'lucide-react';
import { useStudio } from '@/store/studio';
import { useUi } from '@/store/ui';
import { useToast } from '@/store/toast';
import { useLookups } from '@/hooks/useDerived';
import { useNow } from '@/hooks/useHotkeys';
import { Avatar, Button, Label, PageHeader, Panel, Segmented, Skeleton } from '@/components/ui';
import { CompareBar } from '@/components/charts/Charts';
import { addDays, cn, fmtDate, fmtMinutes, fmtMoney, fmtStopwatch, sum, toISODate, today } from '@/lib/utils';

export default function Time() {
  const { data, status, timer, startTimer, stopTimer, logTime, me, remove } = useStudio();
  const { tasks, projects, clients, members, tracked } = useLookups();
  const { openTask } = useUi();
  const now = useNow(!!timer);
  const [pick, setPick] = useState('');
  const [range, setRange] = useState<'7' | '30'>('7');

  const openTasks = data.tasks.filter((t) => t.stage !== 'approved');
  const days = Number(range);
  const since = addDays(new Date(), -(days - 1));
  since.setHours(0, 0, 0, 0);

  const inRange = useMemo(() => data.time_entries.filter((e) => new Date(e.startedAt) >= since), [data.time_entries, since.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = sum(inRange, (e) => e.minutes);
  const billable = sum(inRange.filter((e) => e.billable), (e) => e.minutes);
  const value = sum(inRange.filter((e) => e.billable), (e) => (e.minutes / 60) * (members.get(e.memberId)?.hourlyRate ?? 0));

  // timesheet: members × last 7 days
  const week = Array.from({ length: 7 }, (_, i) => toISODate(addDays(new Date(), i - 6)));
  const sheet = data.members.map((m) => ({
    m,
    cells: week.map((d) => sum(data.time_entries.filter((e) => e.memberId === m.id && toISODate(new Date(e.startedAt)) === d), (e) => e.minutes)),
  }));

  // est vs tracked accuracy across tasks with estimates and time
  const accuracy = data.tasks
    .filter((t) => t.estimateMinutes > 0 && (tracked.get(t.id) ?? 0) > 0)
    .map((t) => ({ t, est: t.estimateMinutes, act: tracked.get(t.id) ?? 0 }))
    .sort((a, b) => b.act / b.est - a.act / a.est);
  const maxBar = Math.max(1, ...accuracy.map((a) => Math.max(a.est, a.act)));
  const overruns = accuracy.filter((a) => a.act > a.est).length;

  const recent = [...data.time_entries].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).slice(0, 12);
  const running = timer ? tasks.get(timer.taskId) : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        index="07 — Time"
        title="Time & profitability"
        meta="Stopwatch, manual logs and quoted-vs-actual for every task."
        actions={<Segmented value={range} onChange={setRange} options={[{ value: '7', label: 'Last 7 days' }, { value: '30', label: 'Last 30 days' }]} className="[&_span]:!inline" />}
      />

      <dl className="hairline grid grid-cols-2 border-y md:grid-cols-4 md:border">
        {[
          ['Tracked', fmtMinutes(total), `${inRange.length} entries`],
          ['Billable', `${total ? Math.round((billable / total) * 100) : 0}%`, fmtMinutes(billable)],
          ['Billable value', fmtMoney(value), 'at member rates'],
          ['Over estimate', `${overruns}/${accuracy.length}`, 'tasks with time'],
        ].map(([l, v, s], i) => (
          <div key={l} className={cn('hairline p-4', i % 2 === 0 && 'border-r', i < 2 && 'border-b md:border-b-0', i === 1 && 'md:border-r', i === 2 && 'md:border-r')}>
            <dt className="eyebrow mb-2">{l}</dt>
            <dd className="num text-[26px] leading-none font-semibold tracking-tight">{v}</dd>
            <dd className="num mt-1 text-[11.5px] text-neutral-500">{s}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-[400px_minmax(0,1fr)]">
        <div className="space-y-6">
          {/* Stopwatch */}
          <Panel title="Stopwatch" bodyClass="p-5">
            <p className={cn('num font-mono text-[48px] leading-none font-medium tracking-tight', timer ? 'text-accent' : 'text-neutral-300 dark:text-neutral-700')}>
              {fmtStopwatch(timer ? now - timer.startedAt : 0)}
            </p>
            <p className="mt-2 h-5 truncate text-[13px] text-neutral-500">
              {running ? (
                <button className="hover:text-accent" onClick={() => openTask(running.id)}>{running.title} · {projects.get(running.projectId)?.code}</button>
              ) : (
                'No timer running'
              )}
            </p>
            <div className="mt-4 flex gap-2">
              {timer ? (
                <Button variant="primary" icon={Square} className="flex-1" onClick={() => stopTimer()}>Stop & log</Button>
              ) : (
                <>
                  <select className="field flex-1" value={pick} onChange={(e) => setPick(e.target.value)}>
                    <option value="">Choose a task…</option>
                    {openTasks.map((t) => <option key={t.id} value={t.id}>{projects.get(t.projectId)?.code} · {t.title}</option>)}
                  </select>
                  <Button variant="primary" icon={Play} disabled={!pick} onClick={() => startTimer(pick)}>Start</Button>
                </>
              )}
            </div>
          </Panel>

          <ManualLogger onLog={logTime} me={me} />
        </div>

        {/* Timesheet */}
        <Panel title="Weekly timesheet">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-[13px]">
              <thead>
                <tr className="hairline border-b">
                  <th className="eyebrow h-9 px-4 text-left font-medium">Member</th>
                  {week.map((d) => (
                    <th key={d} className={cn('eyebrow num h-9 px-2 text-right font-medium', d === today() && 'text-accent')}>
                      {fmtDate(d, { weekday: 'short' })} {fmtDate(d, { day: '2-digit' })}
                    </th>
                  ))}
                  <th className="eyebrow h-9 px-4 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {status === 'loading' && <tr><td colSpan={9} className="p-4"><Skeleton className="h-32" /></td></tr>}
                {sheet.map(({ m, cells }) => {
                  const tot = sum(cells, (c) => c);
                  return (
                    <tr key={m.id} className="hairline border-b last:border-b-0">
                      <td className="h-11 px-4">
                        <span className="flex items-center gap-2"><Avatar member={m} size="xs" />{m.name.split(' ')[0]}</span>
                      </td>
                      {cells.map((c, i) => (
                        <td key={i} className="num px-2 text-right">
                          {c ? (
                            <span className="inline-flex items-center justify-end gap-1.5">
                              <span className="h-3 bg-accent/70" style={{ width: Math.min(28, (c / 480) * 28) }} />
                              {(c / 60).toFixed(1)}
                            </span>
                          ) : (
                            <span className="text-neutral-300 dark:text-neutral-700">—</span>
                          )}
                        </td>
                      ))}
                      <td className={cn('num px-4 text-right font-semibold', tot / 60 > m.weeklyCapacity && 'text-urgent')}>{(tot / 60).toFixed(1)}h</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Quoted vs. actual" action={<span className="flex items-center gap-3 text-[11px] text-neutral-500"><span className="inline-flex items-center gap-1"><span className="size-2.5 border border-neutral-400" /> est.</span><span className="inline-flex items-center gap-1"><span className="size-2.5 bg-neutral-900 dark:bg-neutral-200" /> tracked</span></span>}>
          <ul>
            {accuracy.slice(0, 10).map(({ t, est, act }) => (
              <li key={t.id}>
                <button onClick={() => openTask(t.id)} className="hairline grid w-full grid-cols-[minmax(0,1fr)_120px_64px] items-center gap-3 border-b px-4 py-2.5 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900">
                  <span className="min-w-0">
                    <span className="block truncate text-[13px]">{t.title}</span>
                    <span className="num font-mono text-[11px] text-neutral-500">{projects.get(t.projectId)?.code} · {clients.get(projects.get(t.projectId)?.clientId ?? '')?.company}</span>
                  </span>
                  <CompareBar est={est} actual={act} max={maxBar} />
                  <span className={cn('num text-right text-[12px]', act > est ? 'font-medium text-urgent' : 'text-neutral-500')}>{Math.round((act / est) * 100)}%</span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Recent entries">
          <ul>
            {recent.map((e) => {
              const t = tasks.get(e.taskId);
              return (
                <li key={e.id} className="hairline group flex h-11 items-center gap-3 border-b px-4 text-[13px] last:border-b-0">
                  <Avatar member={members.get(e.memberId)} size="xs" />
                  <button onClick={() => t && openTask(t.id)} className="min-w-0 flex-1 truncate text-left hover:text-accent">
                    {t?.title ?? 'Deleted task'}
                    {e.note && <span className="text-neutral-500"> — {e.note}</span>}
                  </button>
                  <span className="num hidden w-16 text-[12px] text-neutral-500 sm:inline">{fmtDate(e.startedAt.slice(0, 10))}</span>
                  <span className="num font-mono text-[10.5px] text-neutral-400">{e.source === 'timer' ? 'TMR' : 'MAN'}</span>
                  <span className="num w-14 text-right font-medium">{fmtMinutes(e.minutes)}</span>
                  <button onClick={() => remove('time_entries', e.id)} className="text-neutral-400 opacity-0 group-hover:opacity-100 hover:text-urgent" aria-label="Delete entry"><X className="size-3.5" /></button>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function ManualLogger({ onLog, me }: { onLog: ReturnType<typeof useStudio>['logTime']; me: string }) {
  const { data } = useStudio();
  const { toast } = useToast();
  const [taskId, setTaskId] = useState('');
  const [memberId, setMemberId] = useState(me);
  const [date, setDate] = useState(today());
  const [dur, setDur] = useState('1:30');
  const [note, setNote] = useState('');
  const [billable, setBillable] = useState(true);

  const minutes = (() => {
    const s = dur.trim();
    if (s.includes(':')) {
      const [h, m] = s.split(':').map(Number);
      return (h || 0) * 60 + (m || 0);
    }
    const n = Number(s.replace(/h$/i, ''));
    return Number.isNaN(n) ? 0 : Math.round(n * 60);
  })();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskId || minutes <= 0) return;
    onLog({ taskId, memberId, startedAt: new Date(date + 'T12:00:00').toISOString(), minutes, note, billable, source: 'manual' });
    toast(`Logged ${fmtMinutes(minutes)}`, { tone: 'success', detail: data.tasks.find((t) => t.id === taskId)?.title });
    setNote('');
  };

  return (
    <Panel title="Manual log" bodyClass="p-5">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <Label>Task</Label>
          <select className="field" value={taskId} onChange={(e) => setTaskId(e.target.value)}>
            <option value="">Choose a task…</option>
            {data.tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-1">
            <Label>Who</Label>
            <select className="field" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
              {data.members.map((m) => <option key={m.id} value={m.id}>{m.initials}</option>)}
            </select>
          </div>
          <div>
            <Label>Date</Label>
            <input type="date" className="field num px-1.5" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label>Duration</Label>
            <input className="field num font-mono" value={dur} onChange={(e) => setDur(e.target.value)} placeholder="1:30 or 1.5" />
          </div>
        </div>
        <input className="field" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-[12.5px] text-neutral-600 dark:text-neutral-400">
            <input type="checkbox" className="accent-[#6366f1]" checked={billable} onChange={(e) => setBillable(e.target.checked)} /> Billable
          </label>
          <span className="num ml-auto text-[12px] text-neutral-500">{minutes > 0 ? fmtMinutes(minutes) : '—'}</span>
          <Button type="submit" variant="primary" disabled={!taskId || minutes <= 0}>Log</Button>
        </div>
      </form>
    </Panel>
  );
}
