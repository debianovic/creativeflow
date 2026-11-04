/* Minimal, type-led charts. HTML/CSS bars so they inherit theme tokens
   and stay crisp at any size. */
import { useState } from 'react';
import { cn } from '@/lib/utils';

export function ColumnChart({
  data,
  format,
  height = 160,
  highlightLast = true,
}: {
  data: { label: string; value: number }[];
  format: (n: number) => string;
  height?: number;
  highlightLast?: boolean;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  // three gridlines at nice fractions
  const ticks = [1, 0.5, 0];
  return (
    <div className="relative" style={{ height: height + 22 }}>
      <div className="absolute inset-x-0 top-0" style={{ height }}>
        {ticks.map((t) => (
          <div key={t} className="hairline absolute inset-x-0 border-t border-dashed" style={{ top: `${(1 - t) * 100}%` }}>
            <span className="num absolute -top-2 right-0 bg-white pl-1 text-[10px] text-neutral-400 dark:bg-neutral-900">{t ? format(max * t) : ''}</span>
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 top-0 flex items-end gap-[6%] pr-12" style={{ height }}>
        {data.map((d, i) => {
          const last = highlightLast && i === data.length - 1;
          return (
            <div key={d.label} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              {hover === i && (
                <span className="num absolute left-1/2 z-10 -translate-x-1/2 bg-neutral-900 px-1.5 py-0.5 text-[11px] whitespace-nowrap text-white dark:bg-neutral-100 dark:text-neutral-900" style={{ bottom: `calc(${(d.value / max) * 100}% + 6px)` }}>
                  {format(d.value)}
                </span>
              )}
              <div
                className={cn('w-full transition-[height,background] duration-500', last ? 'bg-accent' : 'bg-neutral-900 dark:bg-neutral-200', hover !== null && hover !== i && 'opacity-40')}
                style={{ height: `${Math.max(d.value ? 2 : 0, (d.value / max) * 100)}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex gap-[6%] pr-12">
        {data.map((d) => (
          <span key={d.label} className="eyebrow flex-1 text-center">{d.label}</span>
        ))}
      </div>
    </div>
  );
}

/** Horizontal utilisation bar with a capacity marker at 100%. */
export function LoadBar({ value, capacity, label, sub }: { value: number; capacity: number; label: string; sub?: string }) {
  const ratio = capacity ? value / capacity : 0;
  const scaleMax = Math.max(1.25, ratio);
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="truncate text-[13px] font-medium">{label}</span>
        <span className={cn('num text-[12px]', ratio > 1 ? 'font-medium text-urgent' : 'text-neutral-500')}>
          {Math.round(ratio * 100)}%{sub && <span className="text-neutral-400"> · {sub}</span>}
        </span>
      </div>
      <div className="relative h-2 bg-neutral-100 dark:bg-neutral-800/70">
        <div className={cn('h-full transition-[width] duration-700', ratio > 1 ? 'bg-urgent' : ratio > 0.85 ? 'bg-accent' : 'bg-neutral-900 dark:bg-neutral-300')} style={{ width: `${(Math.min(ratio, scaleMax) / scaleMax) * 100}%` }} />
        <span className="absolute -top-1 -bottom-1 w-px bg-neutral-400" style={{ left: `${(1 / scaleMax) * 100}%` }} title="Capacity" />
      </div>
    </div>
  );
}

/** Paired bars: estimate (outline) vs tracked (solid). */
export function CompareBar({ est, actual, max }: { est: number; actual: number; max: number }) {
  return (
    <div className="relative h-3 w-full">
      <div className="absolute inset-y-0 left-0 border border-neutral-300 dark:border-neutral-700" style={{ width: `${(est / max) * 100}%` }} />
      <div className={cn('absolute top-[3px] bottom-[3px] left-0', actual > est ? 'bg-urgent' : 'bg-neutral-900 dark:bg-neutral-200')} style={{ width: `${(Math.min(actual, max) / max) * 100}%` }} />
    </div>
  );
}
