import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, CheckCircle2, Clock, Download, FileText, Lock, MapPin, RotateCcw, X } from 'lucide-react';
import type { Asset, Comment } from '@/types';
import { useStudio } from '@/store/studio';
import { useToast } from '@/store/toast';
import { resolvePreview } from '@/lib/artwork';
import { Avatar, Button, Segmented } from '@/components/ui';
import { cn, fmtTimecode, relTime } from '@/lib/utils';
import { VideoReview, type VideoHandle } from './VideoReview';
import { ImageReview } from './ImageReview';

/**
 * The review surface shared by the studio and the client portal.
 *  role="studio" → sees internal notes, can approve versions.
 *  role="client" → internal notes are filtered out; posts as the client.
 */
export function FeedbackWorkspace({ asset, role, authorName }: { asset: Asset; role: 'studio' | 'client'; authorName: string }) {
  const { data, addComment, toggleResolved, upsert, moveTask } = useStudio();
  const { toast } = useToast();

  const versions = useMemo(
    () => data.asset_versions.filter((v) => v.assetId === asset.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [data.asset_versions, asset.id],
  );
  const [versionId, setVersionId] = useState<string>(() => versions[versions.length - 1]?.id ?? '');
  useEffect(() => {
    if (!versions.find((v) => v.id === versionId)) setVersionId(versions[versions.length - 1]?.id ?? '');
  }, [versions, versionId]);
  const version = versions.find((v) => v.id === versionId);

  const [time, setTime] = useState(0);
  const [pending, setPending] = useState<{ x: number; y: number } | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'open' | 'all'>('open');
  const [attachTime, setAttachTime] = useState(true);
  const [body, setBody] = useState('');
  const [internal, setInternal] = useState(false);
  const player = useRef<VideoHandle>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const allComments = useMemo(
    () =>
      data.comments
        .filter((c) => c.versionId === versionId && (role === 'studio' || !c.internal))
        .sort((a, b) =>
          asset.kind === 'video' ? (a.timecode ?? 1e9) - (b.timecode ?? 1e9) || a.createdAt.localeCompare(b.createdAt) : a.createdAt.localeCompare(b.createdAt),
        ),
    [data.comments, versionId, role, asset.kind],
  );
  const comments = filter === 'open' ? allComments.filter((c) => !c.resolved) : allComments;
  const pinNumbers = useMemo(() => {
    const m = new Map<string, number>();
    [...allComments].filter((c) => c.pinX != null).sort((a, b) => a.createdAt.localeCompare(b.createdAt)).forEach((c, i) => m.set(c.id, i + 1));
    return m;
  }, [allComments]);
  const openCount = allComments.filter((c) => !c.resolved).length;

  const focusComment = (c: Comment) => {
    setActiveId(c.id);
    if (c.timecode != null) {
      player.current?.seek(c.timecode);
      player.current?.pause();
    }
    listRef.current?.querySelector(`[data-cid="${c.id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const submit = () => {
    if (!body.trim() || !version) return;
    addComment({
      taskId: null,
      versionId: version.id,
      authorName,
      authorRole: role,
      body: body.trim(),
      internal: role === 'studio' && internal,
      timecode: asset.kind === 'video' && attachTime ? Math.floor(time) : null,
      pinX: pending?.x ?? null,
      pinY: pending?.y ?? null,
    });
    setBody('');
    setPending(null);
    toast(role === 'client' ? 'Feedback sent to the studio' : 'Comment added', {
      tone: 'success',
      detail: asset.kind === 'video' && attachTime ? `at ${fmtTimecode(time)}` : undefined,
    });
  };

  const approve = () => {
    if (!version) return;
    upsert('asset_versions', { ...version, isFinal: true, label: version.label });
    if (asset.taskId) moveTask(asset.taskId, 'approved');
    toast(role === 'client' ? 'Approved — thank you!' : 'Version approved', { tone: 'success', detail: `${asset.title} · ${version.label}` });
  };

  const requestChanges = () => {
    if (!asset.taskId) return;
    moveTask(asset.taskId, 'production');
  };

  if (!version)
    return <p className="p-6 text-[13px] text-neutral-500">No versions uploaded yet.</p>;

  const preview = resolvePreview(version.previewUrl);
  const task = asset.taskId ? data.tasks.find((t) => t.id === asset.taskId) : undefined;

  return (
    <div className="card grid grid-cols-1 overflow-hidden lg:h-[calc(100dvh-190px)] lg:min-h-[600px] lg:grid-cols-[minmax(0,1fr)_380px]">
      {/* Viewer */}
      <div className="flex min-h-[380px] min-w-0 flex-col">
        <div className="flex shrink-0 flex-wrap items-center gap-2 p-3">
          <Segmented value={versionId} onChange={setVersionId} options={versions.map((v) => ({ value: v.id, label: v.label }))} className="[&_span]:!inline" />
          <span className="num hidden truncate pl-2 text-[11.5px] text-neutral-500 sm:inline">{version.notes}</span>
          <div className="ml-auto flex items-center gap-2">
            {version.isFinal && (
              <span className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-3.5" /> Approved
              </span>
            )}
            {!version.isFinal && role === 'studio' && task && task.stage === 'review' && (
              <Button size="sm" variant="ghost" icon={RotateCcw} onClick={requestChanges}>Back to production</Button>
            )}
            {!version.isFinal && (
              <Button size="sm" variant="primary" icon={Check} onClick={approve}>
                {role === 'client' ? 'Approve this version' : 'Mark approved'}
              </Button>
            )}
          </div>
        </div>
        <div className="mx-3 mb-3 min-h-[260px] flex-1 overflow-hidden rounded-2xl sm:min-h-[360px] lg:min-h-0">
          {asset.kind === 'video' ? (
            <VideoReview
              ref={player}
              src={preview}
              duration={version.durationSeconds}
              comments={allComments}
              activeId={activeId}
              onTime={setTime}
              onMarker={focusComment}
            />
          ) : asset.kind === 'image' ? (
            <ImageReview
              src={preview}
              comments={allComments}
              activeId={activeId}
              pending={pending}
              pinNumbers={pinNumbers}
              onPin={focusComment}
              onPlace={(p) => {
                setPending(p);
                setActiveId(null);
                setTimeout(() => inputRef.current?.focus(), 0);
              }}
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-10 text-center">
              <FileText className="size-8 text-neutral-400" strokeWidth={1.25} />
              <p className="text-[14px] font-medium">{asset.title}</p>
              <p className="num text-[12px] text-neutral-500">{version.sizeLabel}</p>
              <a href={version.url} target="_blank" rel="noreferrer"><Button icon={Download}>Open file</Button></a>
            </div>
          )}
        </div>
      </div>

      {/* Comments */}
      <aside className="flex min-h-[420px] flex-col border-t border-line lg:min-h-0 lg:border-t-0 lg:border-l">
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-4">
          <p className="eyebrow">Feedback</p>
          <span className="num text-[12px] text-neutral-500">{openCount} open</span>
          <Segmented
            className="ml-auto"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'open', label: 'Open' },
              { value: 'all', label: 'All' },
            ]}
          />
        </div>
        <ul ref={listRef} className="min-h-0 flex-1 overflow-y-auto">
          {comments.length === 0 && (
            <li className="px-4 py-10 text-center text-[12.5px] text-neutral-500">
              {filter === 'open' && allComments.length ? 'All feedback resolved.' : asset.kind === 'video' ? 'Pause anywhere and leave a timestamped note.' : 'Click the artboard to pin a comment.'}
            </li>
          )}
          {comments.map((c) => (
            <li
              key={c.id}
              data-cid={c.id}
              onClick={() => focusComment(c)}
              className={cn(
                'hairline group cursor-pointer border-b px-4 py-3 transition-colors',
                activeId === c.id ? 'bg-accent/[0.06]' : 'hover:bg-neutral-50 dark:hover:bg-neutral-900',
                c.resolved && 'opacity-55',
              )}
            >
              <div className="mb-1 flex items-center gap-2 text-[12px]">
                {c.timecode != null && (
                  <span className={cn('num px-1 font-mono text-[11px] font-medium', c.internal ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400' : 'bg-accent/15 text-accent')}>
                    {fmtTimecode(c.timecode)}
                  </span>
                )}
                {pinNumbers.has(c.id) && (
                  <span className={cn('num flex size-[18px] items-center justify-center rounded-full rounded-bl-none text-[10px] font-semibold text-white', c.internal ? 'bg-amber-500' : 'bg-accent')}>
                    {pinNumbers.get(c.id)}
                  </span>
                )}
                <span className="font-medium">{c.authorName}</span>
                {c.authorRole === 'client' && role === 'studio' && <span className="text-[10.5px] text-neutral-400 uppercase">Client</span>}
                {c.internal && <Lock className="size-3 text-amber-600 dark:text-amber-500" aria-label="Internal" />}
                <span className="ml-auto text-[11px] text-neutral-400">{relTime(c.createdAt)}</span>
              </div>
              <p className="text-[13px] leading-relaxed text-neutral-700 dark:text-neutral-300">{c.body}</p>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleResolved(c.id);
                }}
                className="mt-1.5 inline-flex items-center gap-1 text-[11.5px] text-neutral-500 opacity-0 group-hover:opacity-100 hover:text-accent focus:opacity-100"
              >
                <Check className="size-3" /> {c.resolved ? 'Reopen' : 'Resolve'}
              </button>
            </li>
          ))}
        </ul>

        {/* Composer */}
        <div className="shrink-0 border-t border-line p-3">
          <div className={cn('rounded-2xl border border-line bg-card-2 focus-within:border-accent', internal && role === 'studio' && 'border-lemon-ink/50')}>
            <div className="flex flex-wrap items-center gap-1.5 px-2.5 pt-2">
              {asset.kind === 'video' && (
                <button
                  onClick={() => setAttachTime((v) => !v)}
                  className={cn('num inline-flex h-6 items-center gap-1 px-1.5 font-mono text-[11px]', attachTime ? 'bg-accent/15 text-accent' : 'text-neutral-400 line-through')}
                  title="Attach current timecode"
                >
                  <Clock className="size-3" /> {fmtTimecode(time)}
                </button>
              )}
              {asset.kind === 'image' &&
                (pending ? (
                  <span className="inline-flex h-6 items-center gap-1 bg-accent/15 px-1.5 text-[11px] text-accent">
                    <MapPin className="size-3" /> Pin placed
                    <button onClick={() => setPending(null)} aria-label="Remove pin"><X className="size-3" /></button>
                  </span>
                ) : (
                  <span className="inline-flex h-6 items-center gap-1 text-[11px] text-neutral-400"><MapPin className="size-3" /> General comment</span>
                ))}
            </div>
            <textarea
              ref={inputRef}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onFocus={() => player.current?.pause()}
              onKeyDown={(e) => e.key === 'Enter' && (e.metaKey || e.ctrlKey) && submit()}
              placeholder={asset.kind === 'video' ? 'e.g. Fix colour grading here' : 'Leave feedback…'}
              rows={2}
              className="block w-full resize-none bg-transparent px-2.5 py-1.5 text-[13px] outline-none placeholder:text-neutral-400"
            />
            <div className="flex items-center gap-2 px-2 pb-2">
              {role === 'studio' ? (
                <button onClick={() => setInternal((v) => !v)} className={cn('inline-flex h-6 items-center gap-1 px-1.5 text-[11.5px]', internal ? 'text-amber-600 dark:text-amber-500' : 'text-neutral-500')}>
                  <Lock className="size-3" /> {internal ? 'Internal note' : 'Visible to client'}
                </button>
              ) : (
                <Avatar name={authorName} size="xs" />
              )}
              <span className="ml-auto text-[11px] text-neutral-400">⌘↵</span>
              <Button size="sm" variant="primary" onClick={submit} disabled={!body.trim()}>Comment</Button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
