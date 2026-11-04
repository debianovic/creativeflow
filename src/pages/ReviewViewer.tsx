import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useStudio } from '@/store/studio';
import { useLookups } from '@/hooks/useDerived';
import { FeedbackWorkspace } from '@/components/feedback/FeedbackWorkspace';
import { Button, Skeleton, StageBadge } from '@/components/ui';
import { useUi } from '@/store/ui';

export default function ReviewViewer() {
  const { assetId } = useParams();
  const { data, status, me } = useStudio();
  const { projects, clients, members, tasks } = useLookups();
  const { openTask } = useUi();
  const asset = data.assets.find((a) => a.id === assetId);

  if (status === 'loading') return <Skeleton className="h-[70vh]" />;
  if (!asset) return <p className="text-[13px] text-neutral-500">Asset not found. <Link className="text-accent" to="/review">Back to review</Link></p>;

  const p = projects.get(asset.projectId);
  const c = p ? clients.get(p.clientId) : undefined;
  const task = asset.taskId ? tasks.get(asset.taskId) : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/review" className="inline-flex items-center gap-1.5 text-[12.5px] text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100">
          <ArrowLeft className="size-3.5" /> Review
        </Link>
        <span className="text-neutral-300 dark:text-neutral-700">/</span>
        <span className="num font-mono text-[12px] text-neutral-500">{p?.code}</span>
        <h1 className="text-[18px] font-semibold tracking-tight">{asset.title}</h1>
        {task && (
          <button onClick={() => openTask(task.id)} className="hover:opacity-80">
            <StageBadge stage={task.stage} />
          </button>
        )}
        <div className="ml-auto">
          {c && (
            <Link to={`/portal/${c.id}?asset=${asset.id}`}>
              <Button size="sm" icon={ExternalLink}>Preview as {c.company}</Button>
            </Link>
          )}
        </div>
      </div>
      <FeedbackWorkspace asset={asset} role="studio" authorName={members.get(me)?.name ?? 'Studio'} />
    </div>
  );
}
