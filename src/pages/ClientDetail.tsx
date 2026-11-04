import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Archive, ArrowLeft, ArrowUpRight, Link2, Mail, MessageCircle, Phone, Plus, Users, Video, Hash, type LucideIcon } from 'lucide-react';
import type { Channel } from '@/types';
import { useStudio } from '@/store/studio';
import { useToast } from '@/store/toast';
import { useLookups, usePackageFinance } from '@/hooks/useDerived';
import { CHANNEL_LABEL, stageProgress } from '@/lib/constants';
import { Button, Panel, Progress, Skeleton } from '@/components/ui';
import { cn, fmtDate, fmtDateTime, fmtMinutes, fmtMoney, sum, uid } from '@/lib/utils';
import { portalUrl } from './Deliverables';
import { useClientStats } from './Clients';

const CHANNEL_ICON: Record<Channel, LucideIcon> = { email: Mail, call: Phone, meeting: Video, slack: Hash, whatsapp: MessageCircle };

export default function ClientDetail() {
  const { clientId } = useParams();
  const { data, status, upsert } = useStudio();
  const { tracked } = useLookups();
  const finance = usePackageFinance();
  const stats = useClientStats();
  const { toast } = useToast();
  const client = data.clients.find((c) => c.id === clientId);
  const [channel, setChannel] = useState<Channel>('email');
  const [summary, setSummary] = useState('');

  const projects = useMemo(() => data.projects.filter((p) => p.clientId === clientId).sort((a, b) => b.startDate.localeCompare(a.startDate)), [data.projects, clientId]);
  const logs = useMemo(() => data.client_logs.filter((l) => l.clientId === clientId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [data.client_logs, clientId]);

  if (status === 'loading') return <Skeleton className="h-96" />;
  if (!client) return <p className="text-[13px] text-neutral-500">Client not found.</p>;

  const s = stats.get(client.id)!;
  const pkgs = finance.filter((f) => f.pkg.clientId === client.id);
  const hours = sum(data.tasks.filter((t) => projects.some((p) => p.id === t.projectId)), (t) => tracked.get(t.id) ?? 0);

  const addLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    upsert('client_logs', { id: uid(), clientId: client.id, channel, summary: summary.trim(), createdAt: new Date().toISOString() });
    setSummary('');
    toast('Logged', { tone: 'success', detail: `${CHANNEL_LABEL[channel]} with ${client.name}` });
  };

  return (
    <div className="space-y-6">
      <Link to="/clients" className="inline-flex items-center gap-1.5 text-[12.5px] text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100">
        <ArrowLeft className="size-3.5" /> Clients
      </Link>

      <header className="hairline flex flex-col gap-5 border-b pb-6 lg:flex-row lg:items-end">
        <span className="flex size-16 shrink-0 items-center justify-center text-[26px] font-semibold text-white" style={{ background: client.accent }}>{client.company[0]}</span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow mb-1.5">05 — Client · {client.status} · since {fmtDate(client.createdAt.slice(0, 10), { month: 'short', year: 'numeric' })}</p>
          <h1 className="text-[34px] leading-none font-semibold tracking-[-0.03em]">{client.company}</h1>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-neutral-500">
            <span>{client.name}</span>
            <a href={`mailto:${client.email}`} className="hover:text-accent">{client.email}</a>
            <a href={`tel:${client.phone}`} className="num hover:text-accent">{client.phone}</a>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            icon={Archive}
            variant="ghost"
            onClick={() => {
              const next = client.status === 'archived' ? 'active' : 'archived';
              upsert('clients', { ...client, status: next });
              toast(next === 'archived' ? 'Client archived' : 'Client restored', { detail: client.company });
            }}
          >
            {client.status === 'archived' ? 'Restore' : 'Archive'}
          </Button>
          <Button size="sm" icon={Link2} onClick={() => { navigator.clipboard?.writeText(portalUrl(client.id)).catch(() => {}); toast('Portal link copied', { tone: 'success' }); }}>Copy portal link</Button>
          <Link to={`/portal/${client.id}`}><Button size="sm" variant="primary" icon={ArrowUpRight}>Open client portal</Button></Link>
        </div>
      </header>

      <dl className="hairline grid grid-cols-2 border-y md:grid-cols-4 md:border">
        {[
          ['Active projects', String(s.active), `${s.total} lifetime`],
          ['Revenue billed', fmtMoney(s.billed), 'paid milestones'],
          ['Outstanding', fmtMoney(s.outstanding), `${pkgs.length} package${pkgs.length === 1 ? '' : 's'}`],
          ['Hours tracked', fmtMinutes(hours), 'all projects'],
        ].map(([l, v, sub], i) => (
          <div key={l} className={cn('hairline p-4', i % 2 === 0 && 'border-r', i < 2 && 'border-b md:border-b-0', i === 1 && 'md:border-r', i === 2 && 'md:border-r')}>
            <dt className="eyebrow mb-2">{l}</dt>
            <dd className="num text-[24px] leading-none font-semibold tracking-tight">{v}</dd>
            <dd className="mt-1 text-[11.5px] text-neutral-500">{sub}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Panel title="Projects">
            {projects.length === 0 && <p className="p-6 text-[13px] text-neutral-500">No projects yet.</p>}
            <ul>
              {projects.map((p) => {
                const ts = data.tasks.filter((t) => t.projectId === p.id);
                const prog = ts.length ? sum(ts, (t) => stageProgress(t.stage)) / ts.length : 0;
                return (
                  <li key={p.id} className="hairline border-b last:border-b-0">
                    <Link to={`/work?project=${p.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-neutral-50 dark:hover:bg-neutral-900">
                      <span className="num w-16 font-mono text-[11.5px] text-neutral-500">{p.code}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-medium">{p.name}</p>
                        <Progress value={prog} className="mt-2 max-w-xs" tone={p.status === 'delivered' ? 'neutral' : 'accent'} />
                      </div>
                      <span className={cn('eyebrow', p.status === 'delivered' && 'text-emerald-600 dark:text-emerald-400')}>{p.status}</span>
                      <span className="num w-20 text-right text-[12px] text-neutral-500">{fmtDate(p.dueDate)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title="Packages" action={<Link to="/packages" className="text-[12px] text-accent hover:underline">Open tracker</Link>}>
            {pkgs.length === 0 && <p className="p-6 text-[13px] text-neutral-500">No packages.</p>}
            {pkgs.map(({ pkg, paid, progress }) => (
              <div key={pkg.id} className="hairline flex items-center gap-4 border-b px-4 py-3 last:border-b-0">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13.5px] font-medium">{pkg.name}</p>
                  <p className="num mt-0.5 text-[12px] text-neutral-500">{Math.round(progress * 100)}% delivered</p>
                </div>
                <p className="num text-right text-[13px]">
                  {fmtMoney(paid, pkg.currency)} <span className="text-neutral-400">/ {fmtMoney(pkg.price, pkg.currency)}</span>
                </p>
              </div>
            ))}
          </Panel>
        </div>

        <Panel title="Communication log" bodyClass="p-4">
          <form onSubmit={addLog} className="mb-5">
            <div className="mb-2 flex gap-1">
              {(Object.keys(CHANNEL_LABEL) as Channel[]).map((ch) => {
                const I = CHANNEL_ICON[ch];
                return (
                  <button
                    type="button"
                    key={ch}
                    onClick={() => setChannel(ch)}
                    title={CHANNEL_LABEL[ch]}
                    className={cn('hairline flex h-7 flex-1 items-center justify-center border', channel === ch ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900' : 'text-neutral-500 hover:border-neutral-400')}
                  >
                    <I className="size-3.5" />
                  </button>
                );
              })}
            </div>
            <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={2} placeholder={`Log a ${CHANNEL_LABEL[channel].toLowerCase()}…`} className="field resize-none" />
            <Button size="sm" variant="primary" icon={Plus} className="mt-2 w-full" disabled={!summary.trim()}>Add to log</Button>
          </form>
          <ol className="hairline relative ml-2 border-l">
            {logs.length === 0 && <li className="pl-5 text-[12.5px] text-neutral-500">No history yet.</li>}
            {logs.map((l) => {
              const I = CHANNEL_ICON[l.channel] ?? Users;
              return (
                <li key={l.id} className="relative pb-5 pl-6 last:pb-0">
                  <span className="hairline absolute top-0 -left-[11px] flex size-[22px] items-center justify-center border bg-white dark:bg-neutral-950">
                    <I className="size-3 text-neutral-500" />
                  </span>
                  <p className="num text-[11px] text-neutral-500">{CHANNEL_LABEL[l.channel]} · {fmtDateTime(l.createdAt)}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed">{l.summary}</p>
                </li>
              );
            })}
          </ol>
        </Panel>
      </div>
    </div>
  );
}
