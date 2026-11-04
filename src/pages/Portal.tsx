import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Download, Eye, Moon, ShieldCheck, Sun } from 'lucide-react';
import { useStudio } from '@/store/studio';
import { useUi } from '@/store/ui';
import { usePackageFinance } from '@/hooks/useDerived';
import { STAGES, STAGE_BY_ID, MILESTONE_LABEL, stageProgress } from '@/lib/constants';
import { resolvePreview } from '@/lib/artwork';
import { FeedbackWorkspace } from '@/components/feedback/FeedbackWorkspace';
import { IconButton, Progress, Skeleton, StageBadge, stageTile } from '@/components/ui';
import { cn, dueLabel, fmtDate, fmtMoney, relTime } from '@/lib/utils';

/**
 * Client-facing portal. Read-mostly, no internal notes, no hours, no rates.
 * In Supabase Mode the same filtering is enforced server-side by RLS.
 */
export default function Portal() {
  const { clientId } = useParams();
  const [params, setParams] = useSearchParams();
  const { data, status, studioName, viewer } = useStudio();
  const { theme, toggleTheme } = useUi();
  const finance = usePackageFinance();
  const client = data.clients.find((c) => c.id === clientId);
  const assetParam = params.get('asset');

  const view = useMemo(() => {
    if (!client) return null;
    const projects = data.projects.filter((p) => p.clientId === client.id);
    const pids = new Set(projects.map((p) => p.id));
    const tasks = data.tasks.filter((t) => pids.has(t.projectId));
    const assets = data.assets.filter((a) => pids.has(a.projectId));
    const versionsOf = (aid: string) => data.asset_versions.filter((v) => v.assetId === aid).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const awaiting = assets.filter((a) => {
      const t = tasks.find((x) => x.id === a.taskId);
      return t?.stage === 'review' && !versionsOf(a.id)[0]?.isFinal;
    });
    const finals = assets.flatMap((a) => versionsOf(a.id).filter((v) => v.isFinal).map((v) => ({ a, v })));
    return { projects, tasks, assets, versionsOf, awaiting, finals };
  }, [client, data]);

  if (status === 'loading')
    return (
      <div className="mx-auto max-w-5xl space-y-4 p-6">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-40" />
        <Skeleton className="h-64" />
      </div>
    );

  if (!client || !view) return <div className="grid min-h-dvh place-items-center text-[13px] text-neutral-500">This portal link is invalid or has expired.</div>;

  const activeAsset = view.assets.find((a) => a.id === assetParam);
  const pkgRows = finance.filter((f) => f.pkg.clientId === client.id);
  const isStudioPreview = viewer.kind === 'studio';

  return (
    <div className="min-h-dvh bg-canvas">
      {isStudioPreview && (
        <div className="pt-safe flex min-h-9 items-center justify-center gap-3 bg-accent px-4 py-2 text-[12.5px] text-white">
          <Eye className="size-3.5" />
          <span className="truncate">Previewing as <b>{client.company}</b> — internal notes, hours and rates are hidden.</span>
          <Link to={`/clients/${client.id}`} className="inline-flex shrink-0 items-center gap-1 font-semibold underline-offset-2 hover:underline">
            <ArrowLeft className="size-3" /> Studio
          </Link>
        </div>
      )}

      <header className="pt-safe">
        <div className="mx-auto mt-3 flex h-16 max-w-6xl items-center gap-3 rounded-full bg-card px-3 shadow-soft max-sm:mx-3 sm:px-4">
          <div className="relative size-6 bg-neutral-900 dark:bg-neutral-100">
            <span className="absolute top-1 left-1 h-4 w-1.5 bg-accent" />
          </div>
          <span className="text-[13px] font-semibold">{studioName}</span>
          <span className="text-neutral-300 dark:text-neutral-700">×</span>
          <span className="flex items-center gap-1.5 text-[13px]">
            <span className="size-2" style={{ background: client.accent }} />
            {client.company}
          </span>
          <span className="eyebrow ml-auto hidden sm:inline">Client portal</span>
          <IconButton icon={theme === 'dark' ? Sun : Moon} label="Toggle theme" onClick={toggleTheme} />
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-12">
        {activeAsset ? (
          <section className="space-y-4">
            <button onClick={() => setParams({})} className="inline-flex items-center gap-1.5 text-[12.5px] text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100">
              <ArrowLeft className="size-3.5" /> All deliverables
            </button>
            <h1 className="text-[24px] font-semibold tracking-tight">{activeAsset.title}</h1>
            <FeedbackWorkspace asset={activeAsset} role="client" authorName={client.name} />
          </section>
        ) : (
          <>
            <section>
              <p className="eyebrow mb-2">Your projects</p>
              <h1 className="max-w-3xl text-[34px] leading-[1.05] font-semibold tracking-[-0.035em] sm:text-[44px]">
                Hello {client.name.split(' ')[0]}.{' '}
                <span className="text-neutral-400">
                  {view.awaiting.length
                    ? `${view.awaiting.length} deliverable${view.awaiting.length > 1 ? 's are' : ' is'} waiting for your review.`
                    : 'Everything is moving — nothing needs you right now.'}
                </span>
              </h1>
            </section>

            {view.awaiting.length > 0 && (
              <section>
                <h2 className="mb-3 text-[19px] font-bold tracking-tight">Awaiting your review</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {view.awaiting.map((a) => {
                    const v = view.versionsOf(a.id)[0];
                    const open = data.comments.filter((c) => c.versionId === v?.id && !c.internal && !c.resolved).length;
                    return (
                      <button key={a.id} onClick={() => setParams({ asset: a.id })} className="group card p-4 text-left transition-transform hover:-translate-y-0.5">
                        <div className="relative mb-3 aspect-[16/10] overflow-hidden rounded-2xl bg-card-2">
                          {a.kind === 'image' && v && <img src={resolvePreview(v.previewUrl)} alt="" className="size-full object-cover" />}
                          {a.kind === 'video' && v && <video src={resolvePreview(v.previewUrl) + '#t=19'} muted preload="metadata" className="size-full object-cover" />}
                          <span className="num absolute top-2 right-2 bg-white px-1.5 py-0.5 font-mono text-[10.5px] text-neutral-900">{v?.label}</span>
                        </div>
                        <p className="text-[14px] font-medium">{a.title}</p>
                        <p className="mt-1 flex items-center justify-between text-[12px] text-neutral-500">
                          <span>{open} open note{open === 1 ? '' : 's'} · {relTime(v!.createdAt)}</span>
                          <span className="inline-flex items-center gap-1 font-medium text-accent">Review <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" /></span>
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            <section>
              <h2 className="mb-3 text-[19px] font-bold tracking-tight">Project status</h2>
              <div className="space-y-6">
                {view.projects.map((p) => {
                  const ts = view.tasks.filter((t) => t.projectId === p.id).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
                  const progress = ts.length ? ts.reduce((s, t) => s + stageProgress(t.stage), 0) / ts.length : 0;
                  return (
                    <div key={p.id} className="card overflow-hidden">
                      <div className="flex flex-wrap items-end gap-4 p-4 sm:p-5">
                        <div className="min-w-0 flex-1">
                          <h2 className="text-[18px] font-semibold tracking-tight">{p.name}</h2>
                          <p className="num mt-0.5 text-[12.5px] text-neutral-500">Target delivery {fmtDate(p.dueDate, { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                        </div>
                        <p className="num text-[32px] leading-none font-semibold tracking-tight">{Math.round(progress * 100)}<span className="text-[16px] text-neutral-400">%</span></p>
                      </div>
                      <Progress value={progress} />
                      {/* stage strip */}
                      <div className="hidden grid-cols-6 gap-2 px-4 py-4 sm:grid sm:px-5">
                        {STAGES.map((s) => {
                          const n = ts.filter((t) => t.stage === s.id).length;
                          return (
                            <div key={s.id} className={cn('rounded-2xl px-3 py-2.5', stageTile(s.id))}>
                              <p className={cn('tile-ink num text-[22px] font-bold', !n && 'opacity-40')}>{n}</p>
                              <p className="truncate text-[12px] font-medium text-ink-2">{s.clientLabel}</p>
                            </div>
                          );
                        })}
                      </div>
                      <ul>
                        {ts.map((t) => (
                          <li key={t.id} className="flex min-h-12 items-center gap-3 border-t border-line px-4 py-2 text-[13.5px] sm:px-5">
                            {t.stage === 'approved' ? <CheckCircle2 className="size-4 shrink-0 text-emerald-500" /> : <span className="size-4 shrink-0 rounded-full border-2 border-neutral-300 dark:border-neutral-700" style={{ borderTopColor: client.accent }} />}
                            <span className={cn('flex-1 truncate', t.stage === 'approved' && 'text-neutral-500')}>{t.title}</span>
                            <StageBadge stage={t.stage} client />
                            <span className="num hidden w-24 text-right text-[12px] text-neutral-500 sm:inline">{t.stage === 'approved' ? 'Done' : dueLabel(t.dueDate)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>

            <section>
              <h2 className="mb-3 text-[19px] font-bold tracking-tight">Final files</h2>
              {view.finals.length === 0 ? (
                <p className="card px-4 py-10 text-center text-[13.5px] text-ink-3">Final files will appear here once approved.</p>
              ) : (
                <ul className="card divide-y divide-line overflow-hidden">
                  {view.finals.map(({ a, v }) => (
                    <li key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 sm:px-5">
                      <ShieldCheck className="size-4 text-emerald-500" />
                      <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{a.title}</span>
                      <span className="num text-[12px] text-neutral-500">{v.sizeLabel}</span>
                      <span className="num w-20 text-[12px] text-neutral-500">{relTime(v.createdAt)}</span>
                      <a href={v.url} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-pill px-4 text-[13px] font-semibold text-pill-ink">
                        <Download className="size-3.5" /> Download
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {pkgRows.length > 0 && (
              <section>
                <h2 className="mb-3 text-[19px] font-bold tracking-tight">Package & payments</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {pkgRows.map(({ pkg, milestones, paid }) => (
                    <div key={pkg.id} className="card p-5">
                      <p className="text-[14px] font-medium">{pkg.name}</p>
                      <p className="num mt-1 text-[12.5px] text-neutral-500">{fmtMoney(paid, pkg.currency)} of {fmtMoney(pkg.price, pkg.currency)} received</p>
                      <ul className="mt-3 space-y-1.5">
                        {milestones.map((m) => (
                          <li key={m.id} className="flex items-center gap-3 text-[12.5px]">
                            <span className={cn('size-1.5', m.status === 'paid' ? 'bg-emerald-500' : m.status === 'due' ? 'bg-urgent' : 'bg-neutral-300 dark:bg-neutral-700')} />
                            <span className="flex-1">{m.label}</span>
                            <span className="num text-neutral-500">{fmtMoney((pkg.price * m.percent) / 100, pkg.currency)}</span>
                            <span className={cn('w-20 text-right', m.status === 'due' && 'font-medium text-urgent')}>{MILESTONE_LABEL[m.status]}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
      <footer className="pb-safe">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 text-[11.5px] text-neutral-500 sm:px-6">
          <span>{studioName} · Secure client portal</span>
          <span className="num">Stage key: {STAGES.map((s) => STAGE_BY_ID[s.id].index).join(' ')}</span>
        </div>
      </footer>
    </div>
  );
}
