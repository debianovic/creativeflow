import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Minus, Plus, Send } from 'lucide-react';
import type { Milestone } from '@/types';
import { useStudio } from '@/store/studio';
import { useToast } from '@/store/toast';
import { useLookups, usePackageFinance } from '@/hooks/useDerived';
import { MILESTONE_LABEL } from '@/lib/constants';
import { Button, Label, Modal, PageHeader, Progress, Segmented, Skeleton } from '@/components/ui';
import { addDays, cn, daysUntil, dueLabel, fmtMoney, sum, toISODate, uid } from '@/lib/utils';

export default function Packages() {
  const { status, setMilestoneStatus, upsert } = useStudio();
  const { clients } = useLookups();
  const rows = usePackageFinance();
  const [tab, setTab] = useState<'open' | 'settled' | 'all'>('open');
  const [adding, setAdding] = useState(false);

  const visible = rows.filter((r) => (tab === 'all' ? true : tab === 'settled' ? r.outstanding <= 0 : r.outstanding > 0));
  const contracted = sum(rows, (r) => r.pkg.price);
  const received = sum(rows, (r) => r.paid);
  const due = sum(rows, (r) => r.due);
  const pending = contracted - received - due;

  return (
    <div className="space-y-6">
      <PageHeader
        index="06 — Finance"
        title="Production packages"
        meta="Fixed-price bundles and their payment milestones."
        actions={<Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>New package</Button>}
      />

      {/* Summary + stacked bar */}
      <section className="hairline surface border">
        <dl className="grid grid-cols-2 md:grid-cols-4">
          {[
            ['Contracted', contracted, 'text-neutral-900 dark:text-neutral-100'],
            ['Received', received, 'text-emerald-600 dark:text-emerald-400'],
            ['Balance due', due, 'text-urgent'],
            ['Scheduled', pending, 'text-neutral-500'],
          ].map(([label, v, cls], i) => (
            <div key={label as string} className={cn('hairline p-4', i < 3 && 'md:border-r', i % 2 === 0 && 'border-r', i < 2 && 'border-b md:border-b-0')}>
              <dt className="eyebrow mb-2">{label}</dt>
              <dd className={cn('num text-[26px] leading-none font-semibold tracking-tight', cls as string)}>{fmtMoney(v as number)}</dd>
            </div>
          ))}
        </dl>
        <div className="flex h-2">
          <div className="bg-emerald-500" style={{ width: `${(received / (contracted || 1)) * 100}%` }} />
          <div className="bg-urgent" style={{ width: `${(due / (contracted || 1)) * 100}%` }} />
          <div className="flex-1 bg-neutral-200 dark:bg-neutral-800" />
        </div>
      </section>

      <Segmented value={tab} onChange={setTab} options={[{ value: 'open', label: 'Open balance' }, { value: 'settled', label: 'Settled' }, { value: 'all', label: 'All' }]} className="[&_span]:!inline" />

      {status === 'loading' && <Skeleton className="h-72" />}
      <div className="grid gap-4 xl:grid-cols-2">
        {visible.map(({ pkg, milestones, paid, progress }) => {
          const c = clients.get(pkg.clientId);
          return (
            <article key={pkg.id} className="hairline surface flex flex-col border">
              <header className="hairline flex items-start gap-3 border-b p-4">
                <span className="mt-1 size-2.5 shrink-0" style={{ background: c?.accent }} />
                <div className="min-w-0 flex-1">
                  <Link to={`/clients/${pkg.clientId}`} className="eyebrow hover:text-accent">{c?.company}</Link>
                  <h3 className="mt-1 text-[16px] leading-snug font-semibold tracking-tight">{pkg.name}</h3>
                </div>
                <div className="text-right">
                  <p className="num text-[20px] leading-none font-semibold tracking-tight">{fmtMoney(pkg.price, pkg.currency)}</p>
                  <p className="num mt-1 text-[11.5px] text-neutral-500">{fmtMoney(paid, pkg.currency)} received</p>
                </div>
              </header>

              {/* Deliverable items */}
              <div className="hairline border-b p-4">
                <div className="mb-2 flex items-baseline justify-between">
                  <p className="eyebrow">Deliverables</p>
                  <p className="num text-[12px] text-neutral-500">{Math.round(progress * 100)}%</p>
                </div>
                <Progress value={progress} tone="neutral" className="mb-3" />
                <ul className="space-y-1">
                  {pkg.items.map((it, i) => (
                    <li key={i} className="flex h-7 items-center gap-2 text-[13px]">
                      <span className={cn('flex-1 truncate', it.done >= it.qty && 'text-neutral-400 line-through')}>{it.label}</span>
                      <button
                        className="flex size-6 items-center justify-center text-neutral-400 hover:text-neutral-900 disabled:opacity-30 dark:hover:text-neutral-100"
                        disabled={it.done <= 0}
                        onClick={() => upsert('packages', { ...pkg, items: pkg.items.map((x, j) => (j === i ? { ...x, done: x.done - 1 } : x)) })}
                        aria-label="Decrease"
                      >
                        <Minus className="size-3" />
                      </button>
                      <span className="num w-12 text-center font-mono text-[12px]">{it.done}/{it.qty}</span>
                      <button
                        className="flex size-6 items-center justify-center text-neutral-400 hover:text-neutral-900 disabled:opacity-30 dark:hover:text-neutral-100"
                        disabled={it.done >= it.qty}
                        onClick={() => upsert('packages', { ...pkg, items: pkg.items.map((x, j) => (j === i ? { ...x, done: x.done + 1 } : x)) })}
                        aria-label="Increase"
                      >
                        <Plus className="size-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Milestones */}
              <div className="flex-1 p-4">
                <p className="eyebrow mb-2">Payment milestones</p>
                <div className="mb-3 flex h-1.5 gap-px">
                  {milestones.map((m) => (
                    <div key={m.id} className={cn(m.status === 'paid' ? 'bg-emerald-500' : m.status === 'due' ? 'bg-urgent' : 'bg-neutral-200 dark:bg-neutral-800')} style={{ width: `${m.percent}%` }} title={`${m.label} · ${m.percent}%`} />
                  ))}
                </div>
                <ul>
                  {milestones.map((m) => (
                    <MilestoneRow key={m.id} m={m} amount={(pkg.price * m.percent) / 100} currency={pkg.currency} onStatus={(s) => setMilestoneStatus(m.id, s)} />
                  ))}
                </ul>
              </div>
            </article>
          );
        })}
      </div>
      <NewPackageModal open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

function MilestoneRow({ m, amount, currency, onStatus }: { m: Milestone; amount: number; currency: string; onStatus: (s: Milestone['status']) => void }) {
  const overdue = m.status === 'due' && daysUntil(m.dueDate) < 0;
  return (
    <li className="hairline flex h-11 items-center gap-3 border-b text-[13px] last:border-b-0">
      <span className="num w-9 font-mono text-[11px] text-neutral-400">{m.percent}%</span>
      <span className="min-w-0 flex-1 truncate">{m.label}</span>
      <span className="num hidden w-24 text-right text-[12px] text-neutral-500 sm:inline">{fmtMoney(amount, currency)}</span>
      <span className={cn('num w-24 text-right text-[12px]', overdue ? 'font-medium text-urgent' : 'text-neutral-500')}>
        {m.status === 'paid' ? 'Paid' : dueLabel(m.dueDate)}
      </span>
      <span className="flex w-[118px] justify-end">
        {m.status === 'paid' ? (
          <button onClick={() => onStatus('due')} className="inline-flex h-7 items-center gap-1 px-2 text-[12px] font-medium text-emerald-600 dark:text-emerald-400" title="Undo payment">
            <Check className="size-3.5" /> {MILESTONE_LABEL.paid}
          </button>
        ) : m.status === 'due' ? (
          <Button size="sm" variant="primary" onClick={() => onStatus('paid')}>Mark paid</Button>
        ) : (
          <Button size="sm" icon={Send} onClick={() => onStatus('due')}>Invoice</Button>
        )}
      </span>
    </li>
  );
}

const TEMPLATES: Record<string, [string, number][]> = {
  '40 / 30 / 30': [['Deposit', 40], ['Midpoint approval', 30], ['Final balance', 30]],
  '50 / 50': [['Deposit', 50], ['Final balance', 50]],
  '30 / 30 / 40': [['Deposit', 30], ['Rough cut approval', 30], ['Final balance', 40]],
};

function NewPackageModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, upsert } = useStudio();
  const { toast } = useToast();
  const [clientId, setClientId] = useState('');
  const [name, setName] = useState('');
  const [price, setPrice] = useState('12000');
  const [items, setItems] = useState('1 × Brand identity system\n10 × Social reels');
  const [tpl, setTpl] = useState('40 / 30 / 30');
  const cid = clientId || data.clients.find((c) => c.status !== 'archived')?.id || '';

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !cid) return;
    const id = uid();
    const parsed = items
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const m = /^(\d+)\s*[×x*]\s*(.+)$/i.exec(l);
        return m ? { qty: Number(m[1]), label: m[2].trim(), done: 0 } : { qty: 1, label: l, done: 0 };
      });
    upsert('packages', { id, clientId: cid, name: name.trim(), price: Number(price) || 0, currency: 'USD', items: parsed, createdAt: new Date().toISOString() });
    TEMPLATES[tpl].forEach(([label, percent], i) =>
      upsert('milestones', { id: uid(), packageId: id, label, percent, status: i === 0 ? 'due' : 'pending', dueDate: toISODate(addDays(new Date(), i * 21 + 3)), paidAt: null, position: i }),
    );
    toast('Package created', { tone: 'success', detail: `${name} · deposit invoice issued` });
    setName('');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="New production package">
      <form onSubmit={submit} className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Client</Label>
            <select className="field" value={cid} onChange={(e) => setClientId(e.target.value)}>
              {data.clients.filter((c) => c.status !== 'archived').map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}
            </select>
          </div>
          <div>
            <Label>Fixed price (USD)</Label>
            <input className="field num" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
        </div>
        <div>
          <Label>Package name</Label>
          <input autoFocus className="field" placeholder="Full Brand Identity + 10 Social Reels" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <Label>Deliverables — one per line, “qty × item”</Label>
          <textarea className="field resize-none font-mono text-[12px]" rows={4} value={items} onChange={(e) => setItems(e.target.value)} />
        </div>
        <div>
          <Label>Payment schedule</Label>
          <Segmented value={tpl} onChange={setTpl} options={Object.keys(TEMPLATES).map((k) => ({ value: k, label: k }))} className="[&_span]:!inline" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!name.trim()}>Create package</Button>
        </div>
      </form>
    </Modal>
  );
}
