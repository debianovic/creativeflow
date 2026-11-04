/* Memoised selectors over the studio collections. */
import { useMemo } from 'react';
import { useStudio } from '@/store/studio';
import type { Client, Member, Package, Project, Task } from '@/types';
import { sum } from '@/lib/utils';

export function useLookups() {
  const { data } = useStudio();
  return useMemo(() => {
    const byId = <T extends { id: string }>(arr: T[]) => new Map(arr.map((x) => [x.id, x]));
    const tracked = new Map<string, number>();
    data.time_entries.forEach((e) => tracked.set(e.taskId, (tracked.get(e.taskId) ?? 0) + e.minutes));
    const commentCount = new Map<string, number>();
    data.comments.forEach((c) => c.taskId && commentCount.set(c.taskId, (commentCount.get(c.taskId) ?? 0) + 1));
    return {
      members: byId<Member>(data.members),
      clients: byId<Client>(data.clients),
      projects: byId<Project>(data.projects),
      tasks: byId<Task>(data.tasks),
      packages: byId<Package>(data.packages),
      tracked, // taskId → minutes
      commentCount,
    };
  }, [data]);
}

/** Revenue billed = sum of paid milestones. */
export function usePackageFinance() {
  const { data } = useStudio();
  return useMemo(() => {
    const rows = data.packages.map((p) => {
      const ms = data.milestones.filter((m) => m.packageId === p.id).sort((a, b) => a.position - b.position);
      const paid = sum(ms.filter((m) => m.status === 'paid'), (m) => (p.price * m.percent) / 100);
      const due = sum(ms.filter((m) => m.status === 'due'), (m) => (p.price * m.percent) / 100);
      const itemsTotal = sum(p.items, (i) => i.qty);
      const itemsDone = sum(p.items, (i) => i.done);
      return { pkg: p, milestones: ms, paid, due, outstanding: p.price - paid, progress: itemsTotal ? itemsDone / itemsTotal : 0 };
    });
    return rows;
  }, [data.packages, data.milestones]);
}

/** Monthly revenue (paid milestones) for the last `months` months, oldest first. */
export function useRevenueSeries(months = 6) {
  const { data } = useStudio();
  return useMemo(() => {
    const now = new Date();
    const buckets = Array.from({ length: months }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString('en-GB', { month: 'short' }), value: 0 };
    });
    const pkg = new Map(data.packages.map((p) => [p.id, p]));
    data.milestones.forEach((m) => {
      if (m.status !== 'paid' || !m.paidAt) return;
      const d = new Date(m.paidAt);
      const b = buckets.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      const p = pkg.get(m.packageId);
      if (b && p) b.value += (p.price * m.percent) / 100;
    });
    return buckets;
  }, [data.milestones, data.packages, months]);
}
