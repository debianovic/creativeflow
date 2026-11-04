import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Clock } from 'lucide-react';
import { useStudio } from '@/store/studio';
import { useUi } from '@/store/ui';
import { useLookups, usePackageFinance, useRevenueSeries } from '@/hooks/useDerived';
import { STAGES } from '@/lib/constants';
import { Avatar, Panel, PriorityFlag, Skeleton } from '@/components/ui';
import { ColumnChart, LoadBar } from '@/components/charts/Charts';
import { addDays, cn, daysUntil, dueLabel, fmtMoney, fmtTimecode, relTime, sum } from '@/lib/utils';

export default function Dashboard() {
  const { data, status, me } = useStudio();
  const { openTask } = useUi();
  const { members, projects, clients, tracked } = useLookups();
  const revenue = useRevenueSeries(6);
  const finance = usePackageFinance();

  const m = useMemo(() => {
    const active = data.projects.filter((p) => p.status === 'active');
    const inReview = data.tasks.filter((t) => t.stage === 'review');
    const openClientNotes = data.comments.filter((c) => c.authorRole === 'client' && !c.resolved && c.versionId);
    const thisMonth = revenue[revenue.length - 1]?.value ?? 0;
    const last3 = revenue.slice(-4, -1);
    const runRate = last3.length ? sum(last3, (r) => r.value) / last3.length : 0;
    const weekAgo = addDays(new Date(), -7);
    const weekMin = sum(data.time_entries.filter((e) => new Date(e.startedAt) >= weekAgo), (e) => e.minutes);
    const capacity = sum(data.members, (x) => x.weeklyCapacity) * 60;
    const due = data.tasks
      .filter((t) => t.stage !== 'approved' && daysUntil(t.dueDate) <= 7)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || (a.priority === 'urgent' ? -1 : 1));
    const balanceDue = finance.flatMap((f) => f.milestones.filter((x) => x.status === 'due').map((x) => ({ m: x, f })));
    // workload = remaining estimate on open tasks due in the next 14 days
    const load = data.members.map((mem) => {
      const open = data.tasks.filter((t) => t.assigneeId === mem.id && t.stage !== 'approved' && daysUntil(t.dueDate) <= 14);
      const remaining = sum(open, (t) => Math.max(0, t.estimateMinutes - (tracked.get(t.id) ?? 0)));
      return { mem, remaining, cap: mem.weeklyCapacity * 2 * 60, count: open.length };
    });
    const stageCounts = STAGES.map((s) => ({ s, n: data.tasks.filter((t) => t.stage === s.id && projects.get(t.projectId)?.status !== 'delivered').length }));
    return { active, inReview, openClientNotes, thisMonth, runRate, weekMin, capacity, due, balanceDue, load, stageCounts };
  }, [data, revenue, finance, tracked, projects]);

  const meMember = members.get(me);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const totalStage = sum(m.stageCounts, (x) => x.n) || 1;
  const loading = status === 'loading';

  return (
    <div className="space-y-8">
      <header className="hairline grid gap-6 border-b pb-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="eyebrow num mb-2">01 — {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}</p>
          <h1 className="text-[32px] leading-[1.02] font-semibold tracking-[-0.035em] sm:text-[44px]">
            {greet}, {meMember?.name.split(' ')[0] ?? 'there'}.
            <br />
            <span className="text-neutral-400 dark:text-neutral-500">
              {loading ? '…' : `${m.due.length} deliverables due this week, ${m.inReview.length} with clients.`}
            </span>
          </h1>
        </div>
      </header>

      {/* KPI strip */}
      <section className="hairline grid grid-cols-2 border-y lg:grid-cols-4 lg:border">
        <Kpi i={0} loading={loading} label="Active projects" value={String(m.active.length)} sub={`${data.tasks.filter((t) => t.stage !== 'approved').length} open tasks`} to="/work" />
        <Kpi i={1} loading={loading} label="Pending approvals" value={String(m.inReview.length)} sub={`${m.openClientNotes.length} open client notes`} to="/review" accent={m.inReview.length > 0} />
        <Kpi i={2} loading={loading} label="Monthly run-rate" value={fmtMoney(m.runRate, 'USD', true)} sub={`${fmtMoney(m.thisMonth, 'USD', true)} billed this month`} to="/packages" />
        <Kpi i={3} loading={loading} label="Studio load · 7d" value={`${Math.round((m.weekMin / (m.capacity || 1)) * 100)}%`} sub={`${Math.round(m.weekMin / 60)}h of ${Math.round(m.capacity / 60)}h capacity`} to="/time" />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel title="Revenue billed · 6 months" action={<Link to="/packages" className="text-[12px] text-accent hover:underline">Packages</Link>} bodyClass="p-5">
          {loading ? <Skeleton className="h-[182px]" /> : <ColumnChart data={revenue} format={(n) => fmtMoney(n, 'USD', true)} />}
        </Panel>

        <Panel title="Workload · next 14 days" bodyClass="space-y-4 p-5">
          {loading
            ? Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-7" />)
            : m.load.map(({ mem, remaining, cap, count }) => (
                <LoadBar key={mem.id} label={mem.name} value={remaining} capacity={cap} sub={`${Math.round(remaining / 60)}h · ${count} tasks`} />
              ))}
        </Panel>
      </div>

      {/* Pipeline */}
      <Panel title="Pipeline distribution" bodyClass="p-5">
        <div className="flex h-9 gap-px">
          {m.stageCounts.map(({ s, n }) => (
            <Link
              key={s.id}
              to="/work"
              className={cn('group relative flex items-center px-2 transition-[filter] hover:brightness-110', s.id === 'review' ? 'bg-accent text-white' : s.id === 'approved' ? 'bg-neutral-300 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200' : 'bg-neutral-900 text-white dark:bg-neutral-200 dark:text-neutral-900')}
              style={{ width: `${(n / totalStage) * 100}%`, opacity: n ? 1 : 0.2, minWidth: n ? 28 : 4 }}
              title={`${s.label}: ${n}`}
            >
              {n > 0 && <span className="num text-[12px] font-semibold">{n}</span>}
            </Link>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-x-4 gap-y-1.5 sm:grid-cols-6">
          {m.stageCounts.map(({ s, n }) => (
            <p key={s.id} className="text-[11.5px] text-neutral-500">
              <span className="num font-mono text-neutral-400">{s.index}</span> {s.short} <span className="num font-medium text-neutral-900 dark:text-neutral-100">{n}</span>
            </p>
          ))}
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Due this week" action={<Link to="/work?view=calendar" className="text-[12px] text-accent hover:underline">Calendar</Link>} className="lg:col-span-1">
          <ul>
            {loading && <li className="p-4"><Skeleton className="h-40" /></li>}
            {m.due.slice(0, 8).map((t) => {
              const late = daysUntil(t.dueDate) < 0;
              const c = clients.get(projects.get(t.projectId)?.clientId ?? '');
              return (
                <li key={t.id}>
                  <button onClick={() => openTask(t.id)} className="hairline flex h-11 w-full items-center gap-3 border-b px-4 text-left text-[13px] hover:bg-neutral-50 dark:hover:bg-neutral-900">
                    <span className="size-1.5 shrink-0" style={{ background: c?.accent }} />
                    <span className="min-w-0 flex-1 truncate">{t.title}</span>
                    <PriorityFlag priority={t.priority} />
                    <span className={cn('num w-20 text-right text-[12px]', late ? 'font-medium text-urgent' : 'text-neutral-500')}>{dueLabel(t.dueDate)}</span>
                    <Avatar member={members.get(t.assigneeId ?? '')} size="xs" />
                  </button>
                </li>
              );
            })}
            {!loading && m.due.length === 0 && <li className="px-4 py-8 text-center text-[13px] text-neutral-500">Clear week.</li>}
          </ul>
        </Panel>

        <Panel title="Latest client feedback" action={<Link to="/review" className="text-[12px] text-accent hover:underline">Review</Link>}>
          <ul>
            {loading && <li className="p-4"><Skeleton className="h-40" /></li>}
            {m.openClientNotes
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .slice(0, 5)
              .map((c) => {
                const v = data.asset_versions.find((x) => x.id === c.versionId);
                const a = data.assets.find((x) => x.id === v?.assetId);
                return (
                  <li key={c.id}>
                    <Link to={`/review/${a?.id}`} className="hairline block border-b px-4 py-3 hover:bg-neutral-50 dark:hover:bg-neutral-900">
                      <p className="mb-1 flex items-center gap-2 text-[11.5px] text-neutral-500">
                        {c.timecode != null && <span className="num bg-accent/15 px-1 font-mono text-[10.5px] text-accent">{fmtTimecode(c.timecode)}</span>}
                        <span className="truncate">{a?.title} · {v?.label}</span>
                        <span className="ml-auto shrink-0">{relTime(c.createdAt)}</span>
                      </p>
                      <p className="line-clamp-2 text-[13px]">“{c.body}”</p>
                      <p className="mt-1 text-[11.5px] text-neutral-500">— {c.authorName}</p>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </Panel>

        <Panel title="Balance due" action={<Link to="/packages" className="text-[12px] text-accent hover:underline">Finance</Link>}>
          <ul>
            {loading && <li className="p-4"><Skeleton className="h-40" /></li>}
            {m.balanceDue.map(({ m: ms, f }) => (
              <li key={ms.id} className="hairline flex items-center gap-3 border-b px-4 py-3 text-[13px]">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{clients.get(f.pkg.clientId)?.company}</p>
                  <p className="truncate text-[12px] text-neutral-500">{ms.label} · {f.pkg.name}</p>
                </div>
                <div className="text-right">
                  <p className="num font-semibold">{fmtMoney((f.pkg.price * ms.percent) / 100, f.pkg.currency)}</p>
                  <p className={cn('num text-[11.5px]', daysUntil(ms.dueDate) < 0 ? 'text-urgent' : 'text-neutral-500')}>{dueLabel(ms.dueDate)}</p>
                </div>
              </li>
            ))}
            {!loading && m.balanceDue.length === 0 && <li className="px-4 py-8 text-center text-[13px] text-neutral-500">All invoices settled.</li>}
          </ul>
          {!loading && (
            <Link to="/time" className="flex items-center gap-2 px-4 py-3 text-[12px] text-neutral-500 hover:text-accent">
              <Clock className="size-3.5" /> Billable this week:{' '}
              <span className="num font-medium text-neutral-900 dark:text-neutral-100">
                {fmtMoney(sum(data.time_entries.filter((e) => e.billable && new Date(e.startedAt) >= addDays(new Date(), -7)), (e) => (e.minutes / 60) * (members.get(e.memberId)?.hourlyRate ?? 0)))}
              </span>
              <ArrowRight className="ml-auto size-3.5" />
            </Link>
          )}
        </Panel>
      </div>
    </div>
  );
}

function Kpi({ label, value, sub, to, accent, loading, i }: { label: string; value: string; sub: string; to: string; accent?: boolean; loading: boolean; i: number }) {
  return (
    <Link
      to={to}
      className={cn(
        'hairline group relative p-5 transition-colors hover:bg-white dark:hover:bg-neutral-900',
        i % 2 === 0 && 'border-r',
        i < 2 && 'border-b lg:border-b-0',
        i === 1 && 'lg:border-r',
        i === 2 && 'lg:border-r',
      )}
    >
      <p className="eyebrow mb-3 flex items-center justify-between">
        {label}
        <ArrowUpRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
      </p>
      {loading ? (
        <Skeleton className="h-9 w-24" />
      ) : (
        <p className={cn('num text-[34px] leading-none font-semibold tracking-[-0.03em] sm:text-[40px]', accent && 'text-accent')}>{value}</p>
      )}
      <p className="num mt-2 text-[12px] text-neutral-500">{loading ? ' ' : sub}</p>
    </Link>
  );
}
