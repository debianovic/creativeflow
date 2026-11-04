import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileText, Film, MessageSquare } from 'lucide-react';
import { useStudio } from '@/store/studio';
import { useLookups } from '@/hooks/useDerived';
import { resolvePreview } from '@/lib/artwork';
import { PageHeader, Segmented, Skeleton } from '@/components/ui';
import { cn, relTime } from '@/lib/utils';

export default function Review() {
  const { data, status } = useStudio();
  const { projects, clients } = useLookups();
  const [filter, setFilter] = useState<'open' | 'all' | 'approved'>('open');

  const rows = useMemo(
    () =>
      data.assets
        .map((a) => {
          const vs = data.asset_versions.filter((v) => v.assetId === a.id).sort((x, y) => x.createdAt.localeCompare(y.createdAt));
          const latest = vs[vs.length - 1];
          const cs = data.comments.filter((c) => c.versionId === latest?.id);
          return { a, latest, versions: vs.length, open: cs.filter((c) => !c.resolved).length, approved: !!latest?.isFinal };
        })
        .filter((r) => r.latest)
        .filter((r) => (filter === 'all' ? true : filter === 'approved' ? r.approved : !r.approved))
        .sort((x, y) => y.latest!.createdAt.localeCompare(x.latest!.createdAt)),
    [data, filter],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        index="03 — Feedback loop"
        title="Review"
        meta="Timestamped notes on cuts, pin-point markers on artboards."
        actions={
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'open', label: 'In review' },
              { value: 'approved', label: 'Approved' },
              { value: 'all', label: 'All' },
            ]}
          />
        }
      />
      <div className="grid grid-cols-1 hairline border-t border-l sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {status === 'loading' &&
          Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="hairline border-r border-b bg-white p-4 dark:bg-neutral-950">
              <Skeleton className="mb-3 aspect-[16/10]" />
              <Skeleton className="mb-2 h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          ))}
        {rows.map(({ a, latest, versions, open, approved }) => {
          const p = projects.get(a.projectId);
          const c = p ? clients.get(p.clientId) : undefined;
          const preview = resolvePreview(latest!.previewUrl);
          return (
            <Link key={a.id} to={`/review/${a.id}`} className="group hairline border-r border-b bg-white p-4 transition-colors hover:bg-neutral-50 dark:bg-neutral-950 dark:hover:bg-neutral-900">
              <div className="relative mb-3 aspect-[16/10] overflow-hidden bg-neutral-100 dark:bg-neutral-900">
                {a.kind === 'image' && <img src={preview} alt="" className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
                {a.kind === 'video' && (
                  <>
                    <video src={preview + '#t=19'} muted preload="metadata" className="size-full object-cover" />
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 bg-black/75 px-1.5 py-0.5 text-[10.5px] text-white">
                      <Film className="size-3" /> Video
                    </span>
                  </>
                )}
                {a.kind === 'file' && (
                  <div className="flex size-full items-center justify-center">
                    <FileText className="size-8 text-neutral-400" strokeWidth={1.25} />
                  </div>
                )}
                <span className="num absolute top-2 right-2 bg-white px-1.5 py-0.5 font-mono text-[10.5px] text-neutral-900">{latest!.label}</span>
              </div>
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[14px] font-medium tracking-tight">{a.title}</h3>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-neutral-500">
                    <span className="size-1.5" style={{ background: c?.accent }} />
                    {c?.company} · {versions} version{versions > 1 ? 's' : ''} · {relTime(latest!.createdAt)}
                  </p>
                </div>
                {approved ? (
                  <CheckCircle2 className="mt-0.5 size-4 text-emerald-500" />
                ) : (
                  <span className={cn('num mt-0.5 inline-flex items-center gap-1 text-[12px]', open ? 'font-medium text-accent' : 'text-neutral-400')}>
                    <MessageSquare className="size-3.5" />
                    {open}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
        {status === 'ready' && rows.length === 0 && <div className="col-span-full hairline border-r border-b bg-white p-10 text-center text-[13px] text-neutral-500 dark:bg-neutral-950">Nothing here.</div>}
      </div>
    </div>
  );
}
