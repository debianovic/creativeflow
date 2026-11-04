/* Soft charts: hatched tracks, rounded bars, highlighted current value. */
import { useState } from 'react';
import { cn } from '@/lib/utils';

const HATCH = 'repeating-linear-gradient(135deg, var(--line) 0 2px, transparent 2px 6px)';

/** Vertical rounded bars over a hatched track; last bar (current period) is highlighted. */
export function BarsChart({
  data,
  format,
  height = 170,
}: {
  data: { label: string; value: number }[];
  format: (n: number) => string;
  height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const active = hover ?? data.length - 1;
  return (
    <div className="mt-4">
      <div className="flex items-end gap-2 sm:gap-3" style={{ height: height + 22 }}>
        {data.map((d, i) => {
          const on = i === active;
          const h = (d.value / max) * height;
          return (
            <div key={d.label + i} className="flex h-full flex-1 flex-col items-center justify-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <span className={cn('num mb-1.5 text-[11px] font-semibold whitespace-nowrap transition-opacity', on ? 'text-ink opacity-100' : 'text-ink-3 opacity-0 sm:opacity-100')}>
                {d.value ? format(d.value) : ''}
              </span>
              <div className="relative w-full max-w-[34px] overflow-hidden rounded-full" style={{ height, background: HATCH }}>
                <div
                  className={cn('absolute inset-x-0 bottom-0 rounded-full transition-[height,background] duration-700', on ? 'bg-accent' : 'bg-lav dark:bg-lav-ink/40')}
                  style={{ height: Math.max(d.value ? 8 : 0, h) }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">
        {data.map((d, i) => (
          <span key={d.label + i} className={cn('flex-1 text-center text-[11.5px] font-medium', i === active ? 'font-bold text-ink' : 'text-ink-3')}>
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Backwards-compatible alias. */
export const ColumnChart = BarsChart;

/** Horizontal utilisation bar with a capacity marker at 100%. */
export function LoadBar({ value, capacity, label, sub }: { value: number; capacity: number; label: string; sub?: string }) {
  const ratio = capacity ? value / capacity : 0;
  const scaleMax = Math.max(1.25, ratio);
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="truncate text-[13.5px] font-semibold">{label}</span>
        <span className={cn('num text-[12px]', ratio > 1 ? 'font-semibold text-rose-ink' : 'text-ink-3')}>
          {Math.round(ratio * 100)}%{sub && <span className="text-ink-3"> · {sub}</span>}
        </span>
      </div>
      <div className="relative h-2 rounded-full bg-card-2 dark:bg-neutral-800">
        <div
          className={cn('h-full rounded-full transition-[width] duration-700', ratio > 1 ? 'bg-rose-ink' : ratio > 0.85 ? 'bg-peach-ink' : 'bg-accent')}
          style={{ width: `${(Math.min(ratio, scaleMax) / scaleMax) * 100}%` }}
        />
        <span className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-ink-3/50" style={{ left: `${(1 / scaleMax) * 100}%` }} title="Capacity" />
      </div>
    </div>
  );
}

/** Paired bars: estimate (hatched) vs tracked (solid). */
export function CompareBar({ est, actual, max }: { est: number; actual: number; max: number }) {
  return (
    <div className="relative h-3 w-full">
      <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(est / max) * 100}%`, background: HATCH }} />
      <div className={cn('absolute top-[3px] bottom-[3px] left-0 rounded-full', actual > est ? 'bg-rose-ink' : 'bg-accent')} style={{ width: `${(Math.min(actual, max) / max) * 100}%` }} />
    </div>
  );
}
