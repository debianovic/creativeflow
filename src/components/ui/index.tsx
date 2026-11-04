/* Design-system primitives — Swiss: hairlines, square-ish corners,
   type-led hierarchy, one accent. */

import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SERVICE_BY_ID, STAGE_BY_ID } from '@/lib/constants';
import type { Member, Priority, Service, Stage } from '@/types';

/* ── Buttons ─────────────────────────────────────────────────── */

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md'; icon?: LucideIcon }) {
  return (
    <button
      {...rest}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[3px] font-medium whitespace-nowrap transition-[background,color,border,transform] duration-150 active:scale-[0.98] disabled:opacity-40',
        size === 'sm' ? 'h-7 px-2.5 text-[12px]' : 'h-8 px-3 text-[13px]',
        variant === 'primary' && 'bg-accent text-white hover:bg-accent-hover',
        variant === 'secondary' &&
          'border border-neutral-200 bg-white text-neutral-800 hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-700 dark:hover:bg-neutral-800/70',
        variant === 'ghost' && 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/70 dark:hover:text-neutral-100',
        variant === 'danger' && 'border border-red-500/30 text-red-600 hover:bg-red-500/10 dark:text-red-400',
        className,
      )}
    >
      {Icon && <Icon className={size === 'sm' ? 'size-3.5' : 'size-4'} strokeWidth={1.75} />}
      {children}
    </button>
  );
}

export function IconButton({
  icon: Icon,
  label,
  className,
  active,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string; active?: boolean }) {
  return (
    <button
      {...rest}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-[3px] text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-800/70 dark:hover:text-neutral-100',
        active && 'bg-neutral-100 text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100',
        className,
      )}
    >
      <Icon className="size-4" strokeWidth={1.75} />
    </button>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: LucideIcon }[];
  className?: string;
}) {
  return (
    <div role="tablist" className={cn('inline-flex rounded-[3px] border border-neutral-200 p-0.5 dark:border-neutral-800', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex h-7 items-center gap-1.5 rounded-[2px] px-2.5 text-[12px] font-medium transition-colors',
            value === o.value
              ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
              : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100',
          )}
        >
          {o.icon && <o.icon className="size-3.5" strokeWidth={1.75} />}
          <span className="hidden sm:inline">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ── Tags & flags ────────────────────────────────────────────── */

export function ServiceTag({ service, full }: { service: Service; full?: boolean }) {
  const s = SERVICE_BY_ID[service];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[2px] border border-neutral-200 px-1.5 py-px text-[10.5px] font-medium tracking-wide text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
      <span className="size-1.5" style={{ background: s.hue }} />
      {full ? s.label : s.code}
    </span>
  );
}

export function PriorityFlag({ priority, showLabel }: { priority: Priority; showLabel?: boolean }) {
  const bars = priority === 'urgent' ? 3 : priority === 'normal' ? 2 : 1;
  return (
    <span className="inline-flex items-center gap-1.5" title={`${priority} priority`}>
      <span className="flex h-3 items-end gap-[2px]">
        {[1, 2, 3].map((b) => (
          <span
            key={b}
            className={cn(
              'w-[3px]',
              b === 1 ? 'h-1.5' : b === 2 ? 'h-2.5' : 'h-3',
              b <= bars ? (priority === 'urgent' ? 'bg-urgent' : 'bg-neutral-500 dark:bg-neutral-400') : 'bg-neutral-200 dark:bg-neutral-800',
            )}
          />
        ))}
      </span>
      {showLabel && <span className="text-[12px] capitalize text-neutral-600 dark:text-neutral-400">{priority}</span>}
    </span>
  );
}

export function StageBadge({ stage, client }: { stage: Stage; client?: boolean }) {
  const s = STAGE_BY_ID[stage];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[2px] px-1.5 py-px text-[11px] font-medium',
        stage === 'approved'
          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          : stage === 'review'
            ? 'bg-accent/10 text-accent'
            : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800/80 dark:text-neutral-300',
      )}
    >
      <span className="num font-mono text-[10px] opacity-60">{s.index}</span>
      {client ? s.clientLabel : s.label}
    </span>
  );
}

export function Avatar({ member, size = 'sm', name }: { member?: Member | null; size?: 'xs' | 'sm' | 'md'; name?: string }) {
  const initials = member?.initials ?? (name ? name.split(' ').map((p) => p[0]).slice(0, 2).join('') : '—');
  return (
    <span
      title={member?.name ?? name ?? 'Unassigned'}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight',
        size === 'xs' && 'size-5 text-[9px]',
        size === 'sm' && 'size-6 text-[10px]',
        size === 'md' && 'size-8 text-[11px]',
        member || name
          ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
          : 'border border-dashed border-neutral-300 text-neutral-400 dark:border-neutral-700',
      )}
    >
      {initials}
    </span>
  );
}

export function Progress({ value, tone = 'accent', className }: { value: number; tone?: 'accent' | 'neutral' | 'warn'; className?: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className={cn('h-[3px] w-full bg-neutral-200 dark:bg-neutral-800', className)}>
      <div
        className={cn(
          'h-full transition-[width] duration-500',
          tone === 'accent' && 'bg-accent',
          tone === 'neutral' && 'bg-neutral-900 dark:bg-neutral-100',
          tone === 'warn' && 'bg-urgent',
        )}
        style={{ width: `${v * 100}%` }}
      />
    </div>
  );
}

export const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-[2px] border border-neutral-200 px-1 font-mono text-[10px] text-neutral-500 dark:border-neutral-700">
    {children}
  </kbd>
);

/* ── Loading & empty ─────────────────────────────────────────── */

export const Skeleton = ({ className }: { className?: string }) => (
  <div className={cn('animate-shimmer rounded-[2px] bg-neutral-200 dark:bg-neutral-800/80', className)} />
);

export function EmptyState({ icon: Icon, title, hint, action }: { icon: LucideIcon; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <Icon className="size-5 text-neutral-400" strokeWidth={1.5} />
      <p className="text-[13px] font-medium">{title}</p>
      {hint && <p className="max-w-xs text-[12px] text-neutral-500">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/* ── Layout ──────────────────────────────────────────────────── */

export function PageHeader({ index, title, meta, actions }: { index: string; title: string; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="hairline flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <p className="eyebrow num mb-2">{index}</p>
        <h1 className="text-[28px] leading-none font-semibold tracking-[-0.03em] sm:text-[34px]">{title}</h1>
        {meta && <div className="mt-2.5 text-[13px] text-neutral-500">{meta}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Panel({ title, action, children, className, bodyClass }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn('hairline surface border', className)}>
      {title && (
        <div className="hairline flex h-10 items-center justify-between border-b px-4">
          <h2 className="eyebrow">{title}</h2>
          {action}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="eyebrow mb-1.5 block">
      {children}
    </label>
  );
}

/* ── Overlays ────────────────────────────────────────────────── */

function useEscape(onClose: () => void, open: boolean) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
}

export function Modal({ open, onClose, title, children, width = 'max-w-lg' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; width?: string }) {
  useEscape(onClose, open);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-neutral-950/50 p-4 pt-[10vh] backdrop-blur-[2px]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={cn('hairline animate-in w-full border bg-white shadow-2xl shadow-black/20 dark:bg-neutral-900', width)}
      >
        <div className="hairline flex h-11 items-center justify-between border-b px-4">
          <h2 className="text-[13px] font-semibold">{title}</h2>
          <IconButton icon={X} label="Close" onClick={onClose} className="-mr-2 size-7" />
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function Drawer({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  useEscape(onClose, open);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-40 flex justify-end bg-neutral-950/30" onMouseDown={onClose}>
      <aside
        role="dialog"
        aria-label={label}
        onMouseDown={(e) => e.stopPropagation()}
        className="hairline animate-drawer flex h-full w-full max-w-[560px] flex-col border-l bg-white shadow-2xl shadow-black/30 dark:bg-[#0f0f0f]"
      >
        {children}
      </aside>
    </div>,
    document.body,
  );
}
