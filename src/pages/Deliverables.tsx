import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, ChevronRight, Cloud, Copy, Download, HardDrive, Link2, MessageSquare, Plus, ShieldCheck } from 'lucide-react';
import type { AssetKind, AssetVersion, Provider } from '@/types';
import { useStudio } from '@/store/studio';
import { useToast } from '@/store/toast';
import { useLookups } from '@/hooks/useDerived';
import { Button, Label, Modal, PageHeader, Skeleton } from '@/components/ui';
import { cn, fmtDateTime, uid } from '@/lib/utils';

const PROVIDER: Record<Provider, { label: string; icon: typeof Cloud }> = {
  drive: { label: 'Google Drive', icon: Cloud },
  dropbox: { label: 'Dropbox', icon: Cloud },
  direct: { label: 'Direct', icon: HardDrive },
};

/** Suggests the next label: v1.0 → v1.1; Final stays Final. */
const nextLabel = (vs: AssetVersion[]) => {
  const nums = vs.map((v) => /^v(\d+)\.(\d+)$/.exec(v.label)).filter(Boolean) as RegExpExecArray[];
  if (!nums.length) return 'v1.0';
  const [maj, min] = nums.map((m) => [Number(m[1]), Number(m[2])]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).pop()!;
  return `v${maj}.${min + 1}`;
};

export const portalUrl = (clientId: string) => `${location.origin}${location.pathname}#/portal/${clientId}`;

export default function Deliverables() {
  const { data, status } = useStudio();
  const { clients } = useLookups();
  const { toast } = useToast();
  const [open, setOpen] = useState<Set<string>>(new Set(['a-film', 'a-logo']));
  const [addFor, setAddFor] = useState<string | null>(null);
  const [newAsset, setNewAsset] = useState(false);

  const groups = useMemo(
    () =>
      data.projects
        .map((p) => ({ p, assets: data.assets.filter((a) => a.projectId === p.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }))
        .filter((g) => g.assets.length),
    [data.projects, data.assets],
  );

  const copy = (text: string, what: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    toast(`${what} copied`, { tone: 'success', detail: text.length > 60 ? text.slice(0, 60) + '…' : text });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        index="04 — Secure handover"
        title="Handover hub"
        meta="Versioned high-res delivery. Clients see every Final in their portal."
        actions={<Button variant="primary" icon={Plus} onClick={() => setNewAsset(true)}>New deliverable</Button>}
      />

      {status === 'loading' && <Skeleton className="h-64" />}
      {groups.map(({ p, assets }) => {
        const c = clients.get(p.clientId);
        return (
          <section key={p.id} className="card overflow-hidden">
            <header className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
              <span className="size-2.5 rounded-full" style={{ background: c?.accent }} />
              <div className="min-w-0">
                <h2 className="text-[14px] font-semibold tracking-tight">{p.name}</h2>
                <p className="num font-mono text-[11px] text-neutral-500">{p.code} · {c?.company}</p>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <Button size="sm" variant="ghost" icon={Link2} onClick={() => c && copy(portalUrl(c.id), 'Client portal link')}>Copy portal link</Button>
                {c && (
                  <Link to={`/portal/${c.id}`}>
                    <Button size="sm" icon={ArrowUpRight}>Open portal</Button>
                  </Link>
                )}
              </div>
            </header>
            <ul>
              {assets.map((a) => {
                const vs = data.asset_versions.filter((v) => v.assetId === a.id).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
                const isOpen = open.has(a.id);
                const latest = vs[0];
                const final = vs.find((v) => v.isFinal);
                return (
                  <li key={a.id} className="hairline border-b last:border-b-0">
                    <button
                      onClick={() => setOpen((s) => { const n = new Set(s); n.has(a.id) ? n.delete(a.id) : n.add(a.id); return n; })}
                      className="flex h-12 w-full items-center gap-3 px-4 text-left hover:bg-neutral-50 dark:hover:bg-neutral-900"
                    >
                      <ChevronRight className={cn('size-3.5 shrink-0 text-neutral-400 transition-transform', isOpen && 'rotate-90')} />
                      <span className="flex-1 truncate text-[13.5px] font-medium">{a.title}</span>
                      <span className="eyebrow hidden sm:inline">{a.kind}</span>
                      {final ? (
                        <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-emerald-600 dark:text-emerald-400"><ShieldCheck className="size-3.5" /> Final delivered</span>
                      ) : (
                        <span className="text-[11.5px] text-neutral-500">In progress</span>
                      )}
                      <span className="num w-12 text-right font-mono text-[11.5px] text-neutral-500">{latest?.label}</span>
                    </button>
                    {isOpen && (
                      <div className="animate-in px-4 pb-4 sm:pl-10">
                        <ol className="hairline relative border-l">
                          {vs.map((v, i) => {
                            const P = PROVIDER[v.provider];
                            const cs = data.comments.filter((c) => c.versionId === v.id);
                            return (
                              <li key={v.id} className="relative flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 pl-5">
                                <span className={cn('absolute top-1/2 -left-[4.5px] size-2 -translate-y-1/2', v.isFinal ? 'bg-emerald-500' : i === 0 ? 'bg-accent' : 'bg-neutral-300 dark:bg-neutral-700')} />
                                <span className={cn('num w-12 font-mono text-[12px] font-medium', v.isFinal && 'text-emerald-600 dark:text-emerald-400')}>{v.label}</span>
                                <span className="num w-[118px] text-[12px] text-neutral-500">{fmtDateTime(v.createdAt)}</span>
                                <span className="inline-flex w-[110px] items-center gap-1.5 text-[12px] text-neutral-600 dark:text-neutral-400"><P.icon className="size-3.5" strokeWidth={1.75} />{P.label}</span>
                                <span className="num w-[110px] text-[12px] text-neutral-500">{v.sizeLabel}</span>
                                <span className="min-w-0 flex-1 truncate text-[12px] text-neutral-500">{v.notes}</span>
                                <span className="flex items-center gap-1">
                                  {cs.length > 0 && (
                                    <Link to={`/review/${a.id}`} className="num inline-flex h-7 items-center gap-1 px-2 text-[11.5px] text-neutral-500 hover:text-accent">
                                      <MessageSquare className="size-3" />{cs.length}
                                    </Link>
                                  )}
                                  {a.kind !== 'file' && (
                                    <Link to={`/review/${a.id}`}><Button size="sm" variant="ghost">Review</Button></Link>
                                  )}
                                  <Button size="sm" variant="ghost" icon={Copy} onClick={() => copy(v.url, 'Download link')} aria-label="Copy link" />
                                  <a href={v.url} target="_blank" rel="noreferrer"><Button size="sm" icon={Download}>Get</Button></a>
                                </span>
                              </li>
                            );
                          })}
                        </ol>
                        <Button size="sm" variant="ghost" icon={Plus} className="mt-1 ml-3 text-accent" onClick={() => setAddFor(a.id)}>Upload new version</Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <AddVersionModal assetId={addFor} onClose={() => setAddFor(null)} suggest={(id) => nextLabel(data.asset_versions.filter((v) => v.assetId === id))} />
      <NewAssetModal open={newAsset} onClose={() => setNewAsset(false)} onCreated={(id) => { setOpen((s) => new Set(s).add(id)); setAddFor(id); }} />
    </div>
  );
}

function AddVersionModal({ assetId, onClose, suggest }: { assetId: string | null; onClose: () => void; suggest: (id: string) => string }) {
  const { data, upsert } = useStudio();
  const { toast } = useToast();
  const asset = data.assets.find((a) => a.id === assetId);
  const [f, setF] = useState({ label: '', url: '', provider: 'drive' as Provider, size: '', notes: '', final: false });
  const [prevId, setPrevId] = useState<string | null>(null);
  if (assetId !== prevId) {
    setPrevId(assetId);
    if (assetId) setF({ label: suggest(assetId), url: '', provider: 'drive', size: '', notes: '', final: false });
  }
  if (!asset) return null;
  const prev = data.asset_versions.filter((v) => v.assetId === asset.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const url = f.url.trim() || '#';
    upsert('asset_versions', {
      id: uid(),
      assetId: asset.id,
      label: f.final ? 'Final' : f.label,
      url,
      // reuse the previous preview so review keeps working in demo mode; a real
      // upload would point this at the new render / proxy file
      previewUrl: /\.(mp4|webm|mov|png|jpe?g|gif|webp|svg)(\?|$)/i.test(url) ? url : (prev?.previewUrl ?? ''),
      provider: f.provider,
      sizeLabel: f.size,
      durationSeconds: prev?.durationSeconds ?? null,
      notes: f.notes,
      isFinal: f.final,
      createdAt: new Date().toISOString(),
    });
    toast(`${f.final ? 'Final' : f.label} uploaded`, { tone: 'success', detail: asset.title });
    onClose();
  };

  return (
    <Modal open={!!assetId} onClose={onClose} title={`New version — ${asset.title}`}>
      <form onSubmit={submit} className="space-y-3 p-4">
        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label>Label</Label>
            <input className="field num font-mono" value={f.final ? 'Final' : f.label} disabled={f.final} onChange={(e) => setF({ ...f, label: e.target.value })} />
          </div>
          <div className="col-span-2">
            <Label>Source</Label>
            <select className="field" value={f.provider} onChange={(e) => setF({ ...f, provider: e.target.value as Provider })}>
              <option value="drive">Google Drive link</option>
              <option value="dropbox">Dropbox link</option>
              <option value="direct">Direct download URL</option>
            </select>
          </div>
        </div>
        <div>
          <Label>Share / download URL</Label>
          <input className="field" placeholder="https://drive.google.com/file/d/…" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <Label>Size</Label>
            <input className="field" placeholder="2.4 GB" value={f.size} onChange={(e) => setF({ ...f, size: e.target.value })} />
          </div>
          <div className="col-span-2">
            <Label>Change notes</Label>
            <input className="field" placeholder="What changed since the last version?" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-[12.5px]">
          <input type="checkbox" className="accent-[#6366f1]" checked={f.final} onChange={(e) => setF({ ...f, final: e.target.checked })} />
          Mark as Final delivery (visible as a download in the client portal)
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" icon={Check}>Publish version</Button>
        </div>
      </form>
    </Modal>
  );
}

function NewAssetModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { data, upsert } = useStudio();
  const [title, setTitle] = useState('');
  const [projectId, setProjectId] = useState('');
  const [kind, setKind] = useState<AssetKind>('video');
  const [taskId, setTaskId] = useState('');
  const pid = projectId || data.projects.find((p) => p.status === 'active')?.id || '';
  const tasks = data.tasks.filter((t) => t.projectId === pid);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !pid) return;
    const id = uid();
    upsert('assets', { id, projectId: pid, taskId: taskId || null, title: title.trim(), kind, createdAt: new Date().toISOString() });
    setTitle('');
    onClose();
    onCreated(id);
  };

  return (
    <Modal open={open} onClose={onClose} title="New deliverable">
      <form onSubmit={submit} className="space-y-3 p-4">
        <div>
          <Label>Title</Label>
          <input autoFocus className="field" placeholder="15s Reels cutdown" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Project</Label>
            <select className="field" value={pid} onChange={(e) => { setProjectId(e.target.value); setTaskId(''); }}>
              {data.projects.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
            </select>
          </div>
          <div>
            <Label>Type</Label>
            <select className="field" value={kind} onChange={(e) => setKind(e.target.value as AssetKind)}>
              <option value="video">Video / motion</option>
              <option value="image">Image / artboard</option>
              <option value="file">File package</option>
            </select>
          </div>
        </div>
        <div>
          <Label>Linked task</Label>
          <select className="field" value={taskId} onChange={(e) => setTaskId(e.target.value)}>
            <option value="">None</option>
            {tasks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!title.trim()}>Create & add version</Button>
        </div>
      </form>
    </Modal>
  );
}
