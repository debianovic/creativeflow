import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CalendarDays, Clapperboard, Flag, MessageSquareQuote, Palette, PenTool, Sparkles, Wand2, type LucideIcon } from 'lucide-react';
import type { Stage } from '@/types';
import { useStudio } from '@/store/studio';
import { useUi } from '@/store/ui';
import { useLookups, usePackageFinance, useRevenueSeries } from '@/hooks/useDerived';
import { STAGE_BY_ID, stageProgress } from '@/lib/constants';
import { Avatar, Panel, Ring, Skeleton, StatTile, SectionTitle, stageTile } from '@/components/ui';
import { BarsChart, LoadBar } from '@/components/charts/Charts';
import { addDays, cn, daysUntil, dueLabel, fmtDate, fmtMoney, fmtTimecode, parseISODate, relTime, sum, toISODate } from '@/lib/utils';

const STAGE_ICON: Record<Stage, LucideIcon> = {
  briefing: Flag,
  storyboard: PenTool,
  production: Palette,
  grading: Wand2,
  review: Bell,
  approved: Sparkles,
};

export default function Dashboard() {
  const { data, status, me } = useStudio();
  const { openTask } = useUi();
  const { members, projects, clients, tracked } = useLookups();
  const revenue = useRevenueSeries(7);
  const finance = usePackageFinance();
  const [day, setDay] = useState(() => toISODate(new Date()));
  const loading = status === 'loading';

  const m = useMemo(() => {
    const open = data.tasks.filter((t) => t.stage !== 'approved' && projects.get(t.projectId)?.status !== 'delivered');
    const active = data.projects.filter((p) => p.status === 'active');
    const inReview = data.tasks.filter((t) => t.stage === 'review');
    const clientNotes = data.comments.filter((c) => c.authorRole === 'client' && !c.resolved && c.versionId);
    const thisMonth = revenue[revenue.length - 1]?.value ?? 0;
    const last3 = revenue.slice(-4, -1);
    const runRate = last3.length ? sum(last3, (r) => r.value) / last3.length : 0;
    const dueWeek = open.filter((t) => daysUntil(t.dueDate) <= 7);
    const balanceDue = finance.flatMap((f) => f.milestones.filter((x) => x.status === 'due').map((x) => ({ m: x, f })));
    const load = data.members.map((mem) => {
      const mine = open.filter((t) => t.assigneeId === mem.id && daysUntil(t.dueDate) <= 14);
      const remaining = sum(mine, (t) => Math.max(0, t.estimateMinutes - (tracked.get(t.id) ?? 0)));
      return { mem, remaining, cap: mem.weeklyCapacity * 2 * 60, count: mine.length };
    });
    // 7-day task-due trend for squiggles
    const trend = (pred: (iso: string) => number) => Array.from({ length: 7 }, (_, i) => pred(toISODate(addDays(new Date(), i - 3))));
    return {
      open,
      active,
      inReview,
      clientNotes,
      thisMonth,
      runRate,
      dueWeek,
      balanceDue,
      load,
      trendDue: trend((d) => open.filter((t) => t.dueDate === d).length),
      trendStart: trend((d) => data.tasks.filter((t) => t.startDate === d).length + 1),
      trendRev: revenue.map((r) => r.value),
      trendNotes: trend((d) => data.comments.filter((c) => c.createdAt.slice(0, 10) <= d).length),
    };
  }, [data, revenue, finance, tracked, projects]);

  const week = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 2));
  const dayTasks = m.open
    .filter((t) => (day === toISODate(new Date()) ? daysUntil(t.dueDate) <= 0 : t.dueDate === day))
    .sort((a, b) => (a.priority === 'urgent' ? -1 : 1) - (b.priority === 'urgent' ? -1 : 1) || a.dueDate.localeCompare(b.dueDate));
  const busyDays = new Set(m.open.map((t) => t.dueDate));
  const meMember = members.get(me);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-7">
      {/* Greeting — desktop/tablet (phone shows it in the top bar) */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow mb-1 hidden md:block">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="text-[28px] leading-[1.1] font-bold tracking-[-0.03em] sm:text-[36px]">
            <span className="hidden md:inline">{greet}, {meMember?.name.split(' ')[0]}.</span>
            <span className="md:hidden">Overview</span>
          </h1>
          <p className="mt-1 text-[14px] text-ink-3">{loading ? 'Loading your studio…' : `${m.dueWeek.length} deliverables due this week · ${m.inReview.length} with clients`}</p>
        </div>
      </header>

      {/* One grid so the agenda sits right after the tiles on phones/tablets, and in a side column on wide screens */}
      <div className="grid gap-7 xl:grid-cols-[minmax(0,1fr)_380px] xl:items-start">
          {/* Stat tiles */}
          <section className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4 xl:col-start-1 xl:row-start-1">
            <StatTile tone="lav" loading={loading} value={m.dueWeek.length} label="Due this week" sub={`${m.open.filter((t) => daysUntil(t.dueDate) < 0).length} overdue`} trend={m.trendDue} href="/work?view=calendar" />
            <StatTile tone="peach" loading={loading} value={m.inReview.length} label="With clients" sub={`${m.clientNotes.length} open notes`} trend={m.trendNotes} href="/review" />
            <StatTile tone="sky" loading={loading} value={m.active.length} label="Projects" sub={`${m.open.length} open tasks`} trend={m.trendStart} href="/work" />
            <StatTile tone="mint" loading={loading} value={fmtMoney(m.runRate, 'USD', true)} label="Monthly run-rate" sub={`${fmtMoney(m.thisMonth, 'USD', true)} this month`} trend={m.trendRev} href="/packages" />
          </section>

          {/* Projects */}
          <section className="min-w-0 xl:col-start-1 xl:row-start-2">
            <SectionTitle to="/clients">Projects</SectionTitle>
            <div className="scroll-x -mx-4 px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 2xl:grid-cols-4">
              {loading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-[178px] w-[78%] shrink-0 sm:w-auto" />)}
              {m.active.map((p) => {
                const c = clients.get(p.clientId);
                const ts = data.tasks.filter((t) => t.projectId === p.id);
                const prog = ts.length ? sum(ts, (t) => stageProgress(t.stage)) / ts.length : 0;
                const openN = ts.filter((t) => t.stage !== 'approved').length;
                const review = ts.filter((t) => t.stage === 'review').length;
                return (
                  <Link key={p.id} to={`/work?project=${p.id}`} className="card flex w-[78%] shrink-0 flex-col p-4 transition-transform active:scale-[0.98] sm:w-auto">
                    <div className="flex items-start justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-card-2 px-3 py-1.5 text-[12px] font-medium text-ink-2">
                        <CalendarDays className="size-3.5" /> {fmtDate(p.dueDate, { day: 'numeric', month: 'short' })}
                      </span>
                      <Ring value={prog} size={44} stroke={5} tone={c?.accent}>
                        <span className="num text-[10.5px] font-bold">{Math.round(prog * 100)}</span>
                      </Ring>
                    </div>
                    <h3 className="mt-3 text-[16px] leading-snug font-bold tracking-[-0.015em]">{p.name}</h3>
                    <p className="mt-0.5 text-[12.5px] text-ink-3">{c?.company}</p>
                    <div className="mt-auto flex items-center gap-4 pt-4 text-[12.5px] font-medium text-ink-2">
                      <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-accent" /> Tasks: {openN}</span>
                      <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-mint-ink" /> Review: {review}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Revenue + workload */}
          <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] xl:col-start-1 xl:row-start-3">
            <Panel
              title="Revenue billed"
              action={<span className="num text-[13px] font-semibold text-ink-3">{fmtMoney(sum(revenue, (r) => r.value), 'USD', true)} · 7 mo</span>}
              bodyClass="px-5 pb-5"
            >
              <p className="num text-[30px] font-bold tracking-[-0.03em]">
                {fmtMoney(m.thisMonth)} <span className="text-[14px] font-medium text-ink-3">this month</span>
              </p>
              {loading ? <Skeleton className="mt-3 h-[180px]" /> : <BarsChart data={revenue} format={(n) => fmtMoney(n, 'USD', true)} />}
            </Panel>
            <Panel title="Team workload" action={<span className="text-[12.5px] text-ink-3">next 14 days</span>} bodyClass="space-y-4 px-5 pt-2 pb-5">
              {loading
                ? Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-8" />)
                : m.load.map(({ mem, remaining, cap, count }) => (
                    <div key={mem.id} className="flex items-center gap-3">
                      <Avatar member={mem} size="sm" />
                      <div className="min-w-0 flex-1">
                        <LoadBar label={mem.name.split(' ')[0]} value={remaining} capacity={cap} sub={`${Math.round(remaining / 60)}h · ${count}`} />
                      </div>
                    </div>
                  ))}
            </Panel>
          </div>

        {/* Agenda — second on phones, right column on desktop */}
        <aside className="row-start-2 min-w-0 space-y-7 xl:col-start-2 xl:row-span-3 xl:row-start-1">
          <section className="card p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[17px] font-bold tracking-[-0.015em]">{parseISODate(day).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2>
              <Link to="/work?view=calendar" className="text-[13px] font-medium text-ink-3 hover:text-accent">Calendar</Link>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {week.map((d) => {
                const iso = toISODate(d);
                const on = iso === day;
                return (
                  <button
                    key={iso}
                    onClick={() => setDay(iso)}
                    className={cn('flex flex-col items-center gap-1 rounded-2xl py-2.5 transition-colors', on ? 'bg-accent text-white shadow-[0_10px_20px_-10px_rgba(99,102,241,0.9)]' : 'bg-card-2 text-ink-2 hover:text-ink')}
                  >
                    <span className={cn('text-[11px] font-medium', on ? 'text-white/80' : 'text-ink-3')}>{d.toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 2)}</span>
                    <span className="num text-[16px] font-bold">{d.getDate()}</span>
                    <span className={cn('size-1 rounded-full', busyDays.has(iso) ? (on ? 'bg-white' : 'bg-accent') : 'bg-transparent')} />
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <SectionTitle to="/work?view=list">{day === toISODate(new Date()) ? "Today's tasks" : fmtDate(day, { weekday: 'long', day: 'numeric', month: 'short' })}</SectionTitle>
            <div className="card divide-y divide-line overflow-hidden">
              {loading && <div className="p-4"><Skeleton className="h-40" /></div>}
              {!loading && dayTasks.length === 0 && <p className="px-5 py-10 text-center text-[13.5px] text-ink-3">Nothing due — enjoy the space.</p>}
              {dayTasks.slice(0, 6).map((t) => {
                const I = STAGE_ICON[t.stage];
                const late = daysUntil(t.dueDate) < 0;
                return (
                  <button key={t.id} onClick={() => openTask(t.id)} className="flex w-full items-start gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-card-2 sm:px-5">
                    <span className={cn('tile-ink mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-2xl', stageTile(t.stage))}>
                      <I className="size-[18px]" strokeWidth={2} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] text-ink-3">{STAGE_BY_ID[t.stage].label}</span>
                      <span className="block text-[14.5px] leading-snug font-semibold">{t.title}</span>
                      <span className={cn('num mt-1 block text-[12.5px]', late ? 'font-semibold text-rose-ink' : 'text-ink-3')}>
                        {dueLabel(t.dueDate)} · {clients.get(projects.get(t.projectId)?.clientId ?? '')?.company}
                      </span>
                    </span>
                    <Avatar member={members.get(t.assigneeId ?? '')} size="xs" />
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <SectionTitle to="/review">Client feedback</SectionTitle>
            <div className="space-y-3">
              {m.clientNotes
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .slice(0, 3)
                .map((c) => {
                  const v = data.asset_versions.find((x) => x.id === c.versionId);
                  const a = data.assets.find((x) => x.id === v?.assetId);
                  return (
                    <Link key={c.id} to={`/review/${a?.id}`} className="card flex gap-3 p-4 transition-transform active:scale-[0.99]">
                      <span className="tile-peach tile-ink flex size-10 shrink-0 items-center justify-center rounded-2xl">
                        {c.timecode != null ? <Clapperboard className="size-[18px]" /> : <MessageSquareQuote className="size-[18px]" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-[12px] text-ink-3">
                          <span className="truncate">{a?.title}</span>
                          {c.timecode != null && <span className="num shrink-0 rounded-full bg-lav px-2 font-mono text-[11px] text-lav-ink">{fmtTimecode(c.timecode)}</span>}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[14px] font-medium">{c.body}</span>
                        <span className="mt-1 block text-[12px] text-ink-3">{c.authorName} · {relTime(c.createdAt)}</span>
                      </span>
                    </Link>
                  );
                })}
            </div>
          </section>

          {m.balanceDue.length > 0 && (
            <section className="rounded-[22px] bg-pill p-5 text-pill-ink">
              <p className="text-[13px] opacity-60">Balance due</p>
              <p className="num mt-1 text-[30px] font-bold tracking-[-0.03em]">{fmtMoney(sum(m.balanceDue, ({ m: x, f }) => (f.pkg.price * x.percent) / 100))}</p>
              <ul className="mt-3 space-y-2">
                {m.balanceDue.map(({ m: x, f }) => (
                  <li key={x.id} className="flex items-center gap-3 text-[13px]">
                    <span className="flex-1 truncate opacity-80">{clients.get(f.pkg.clientId)?.company} · {x.label}</span>
                    <span className={cn('num font-semibold', daysUntil(x.dueDate) < 0 && 'text-rose-ink')}>{dueLabel(x.dueDate)}</span>
                  </li>
                ))}
              </ul>
              <Link to="/packages" className="mt-4 flex h-11 items-center justify-center rounded-full bg-pill-ink text-[14px] font-semibold text-pill">Open finance</Link>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
