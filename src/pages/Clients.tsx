import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import type { ClientStatus } from '@/types';
import { useStudio } from '@/store/studio';
import { useToast } from '@/store/toast';
import { usePackageFinance } from '@/hooks/useDerived';
import { Button, Label, Modal, PageHeader, Segmented, Skeleton } from '@/components/ui';
import { CHANNEL_LABEL } from '@/lib/constants';
import { cn, fmtMoney, relTime, sum, uid } from '@/lib/utils';

export function useClientStats() {
  const { data } = useStudio();
  const finance = usePackageFinance();
  return useMemo(() => {
    const m = new Map<string, { active: number; total: number; billed: number; outstanding: number; lastLog?: { at: string; channel: string } }>();
    data.clients.forEach((c) => {
      const ps = data.projects.filter((p) => p.clientId === c.id);
      const fs = finance.filter((f) => f.pkg.clientId === c.id);
      const logs = data.client_logs.filter((l) => l.clientId === c.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      m.set(c.id, {
        active: ps.filter((p) => p.status === 'active').length,
        total: ps.length,
        billed: sum(fs, (f) => f.paid),
        outstanding: sum(fs, (f) => f.outstanding),
        lastLog: logs[0] ? { at: logs[0].createdAt, channel: CHANNEL_LABEL[logs[0].channel] } : undefined,
      });
    });
    return m;
  }, [data, finance]);
}

export default function Clients() {
  const { data, status } = useStudio();
  const stats = useClientStats();
  const [tab, setTab] = useState<ClientStatus | 'all'>('active');
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);

  const list = data.clients
    .filter((c) => tab === 'all' || c.status === tab)
    .filter((c) => !q || `${c.company} ${c.name} ${c.email}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (stats.get(b.id)?.billed ?? 0) - (stats.get(a.id)?.billed ?? 0));

  const totalBilled = sum(data.clients, (c) => stats.get(c.id)?.billed ?? 0);

  return (
    <div className="space-y-6">
      <PageHeader
        index="05 — CRM"
        title="Clients"
        meta={<span className="num">{data.clients.filter((c) => c.status === 'active').length} active · {fmtMoney(totalBilled)} billed lifetime</span>}
        actions={<Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add client</Button>}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'active', label: 'Active' },
            { value: 'lead', label: 'Leads' },
            { value: 'archived', label: 'Archive' },
            { value: 'all', label: 'All' },
          ]}
          className="[&_span]:!inline"
        />
        <div className="relative ml-auto">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-neutral-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clients" className="field h-8 w-56 pl-8" />
        </div>
      </div>

      <div className="grid grid-cols-1 hairline border-t border-l md:grid-cols-2 xl:grid-cols-3">
        {status === 'loading' && Array.from({ length: 6 }, (_, i) => <div key={i} className="hairline border-r border-b bg-white p-5 dark:bg-neutral-950"><Skeleton className="mb-4 h-5 w-1/2" /><Skeleton className="h-16" /></div>)}
        {list.map((c) => {
          const s = stats.get(c.id)!;
          return (
            <Link key={c.id} to={`/clients/${c.id}`} className="group hairline border-r border-b bg-white p-5 transition-colors hover:bg-neutral-50 dark:bg-neutral-950 dark:hover:bg-neutral-900">
              <div className="mb-5 flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center text-[15px] font-semibold text-white" style={{ background: c.accent }}>
                  {c.company[0]}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-[15px] font-semibold tracking-tight group-hover:text-accent">{c.company}</h3>
                  <p className="truncate text-[12.5px] text-neutral-500">{c.name} · {c.email}</p>
                </div>
                <span className={cn('eyebrow', c.status === 'lead' && 'text-accent')}>{c.status}</span>
              </div>
              <dl className="grid grid-cols-3 gap-4">
                <Stat label="Active" value={String(s.active)} sub={`${s.total} total`} />
                <Stat label="Billed" value={fmtMoney(s.billed, 'USD', true)} />
                <Stat label="Open" value={fmtMoney(s.outstanding, 'USD', true)} accent={s.outstanding > 0} />
              </dl>
              <p className="hairline mt-5 border-t pt-3 text-[11.5px] text-neutral-500">
                {s.lastLog ? <>Last contact · {s.lastLog.channel} · {relTime(s.lastLog.at)}</> : 'No contact logged'}
              </p>
            </Link>
          );
        })}
        {status === 'ready' && list.length === 0 && <div className="col-span-full hairline border-r border-b bg-white p-10 text-center text-[13px] text-neutral-500 dark:bg-neutral-950">No clients match.</div>}
      </div>
      <AddClientModal open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

const Stat = ({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) => (
  <div>
    <dt className="eyebrow mb-1">{label}</dt>
    <dd className={cn('num text-[20px] leading-none font-semibold tracking-tight', accent && 'text-accent')}>{value}</dd>
    {sub && <dd className="num mt-1 text-[11px] text-neutral-500">{sub}</dd>}
  </div>
);

const ACCENTS = ['#6366f1', '#f59e0b', '#22d3ee', '#f43f5e', '#a78bfa', '#10b981', '#e5e5e5'];

function AddClientModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { upsert } = useStudio();
  const { toast } = useToast();
  const [f, setF] = useState({ company: '', name: '', email: '', phone: '', status: 'lead' as ClientStatus, accent: ACCENTS[0] });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.company.trim()) return;
    upsert('clients', { id: uid(), ...f, company: f.company.trim(), createdAt: new Date().toISOString() });
    toast('Client added', { tone: 'success', detail: f.company });
    setF({ company: '', name: '', email: '', phone: '', status: 'lead', accent: ACCENTS[0] });
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Add client">
      <form onSubmit={submit} className="space-y-3 p-4">
        <div>
          <Label>Company</Label>
          <input autoFocus className="field" value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Contact name</Label><input className="field" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div>
            <Label>Status</Label>
            <select className="field" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as ClientStatus })}>
              <option value="lead">Lead</option>
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div><Label>Email</Label><input type="email" className="field" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div><Label>Phone</Label><input className="field" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
        </div>
        <div>
          <Label>Colour</Label>
          <div className="flex gap-1.5">
            {ACCENTS.map((a) => (
              <button type="button" key={a} onClick={() => setF({ ...f, accent: a })} className={cn('size-7 border-2', f.accent === a ? 'border-neutral-900 dark:border-white' : 'border-transparent')} style={{ background: a }} aria-label={a} />
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!f.company.trim()}>Add client</Button>
        </div>
      </form>
    </Modal>
  );
}
