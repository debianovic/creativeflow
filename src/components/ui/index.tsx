/* Design-system primitives — soft cards, pill controls, pastel tiles. */

import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronRight, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SERVICE_BY_ID, STAGE_BY_ID } from '@/lib/constants';
import type { Member, Priority, Service, Stage } from '@/types';

/* ── Buttons ─────────────────────────────────────────────────── */

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';

export function Button({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; icon?: LucideIcon }) {
  return (
    <button
      {...rest}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap transition-[background,color,border,transform,box-shadow] duration-150 active:scale-[0.97] disabled:opacity-40',
        size === 'sm' && 'h-8 px-3 text-[12.5px]',
        size === 'md' && 'h-10 px-4 text-[13.5px]',
        size === 'lg' && 'h-12 px-6 text-[15px]',
        variant === 'primary' && 'bg-pill text-pill-ink hover:opacity-90',
        variant === 'accent' && 'bg-accent text-white shadow-[0_8px_20px_-8px_rgba(99,102,241,0.7)] hover:bg-accent-hover',
        variant === 'secondary' && 'border border-line bg-card text-ink hover:bg-card-2',
        variant === 'ghost' && 'text-ink-2 hover:bg-card-2 hover:text-ink',
        variant === 'danger' && 'bg-rose text-rose-ink hover:opacity-90',
        className,
      )}
    >
      {Icon && <Icon className={size === 'sm' ? 'size-3.5' : 'size-4'} strokeWidth={2} />}
      {children}
    </button>
  );
}

export function IconButton({
  icon: Icon,
  label,
  className,
  active,
  badge,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string; active?: boolean; badge?: number }) {
  return (
    <button
      {...rest}
      aria-label={label}
      title={label}
      className={cn(
        'relative inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-line bg-card text-ink-2 transition-colors hover:text-ink',
        active && 'border-pill bg-pill text-pill-ink hover:text-pill-ink',
        className,
      )}
    >
      <Icon className="size-[18px]" strokeWidth={1.9} />
      {!!badge && (
        <span className="num absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-peach px-1 text-[10px] font-bold text-peach-ink">
          {badge}
        </span>
      )}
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
    <div role="tablist" className={cn('inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-card p-1 shadow-soft [scrollbar-width:none]', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors',
            value === o.value ? 'bg-pill text-pill-ink' : 'text-ink-3 hover:text-ink',
          )}
        >
          {o.icon && <o.icon className="size-4" strokeWidth={2} />}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ── Tags & flags ────────────────────────────────────────────── */

const SERVICE_TILE: Record<Service, string> = {
  graphic: 'tile-lemon',
  video: 'tile-lav',
  motion: 'tile-sky',
  smm: 'tile-peach',
  '3d': 'tile-mint',
  branding: 'tile-rose',
};

export function ServiceTag({ service, full }: { service: Service; full?: boolean }) {
  const s = SERVICE_BY_ID[service];
  return (
    <span className={cn('tile-ink inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold', SERVICE_TILE[service])}>
      {full ? s.label : s.label.split(' ')[0]}
    </span>
  );
}

export function PriorityFlag({ priority, showLabel }: { priority: Priority; showLabel?: boolean }) {
  const cls = priority === 'urgent' ? 'bg-rose-ink' : priority === 'normal' ? 'bg-lemon-ink' : 'bg-ink-3';
  return (
    <span className="inline-flex items-center gap-1.5" title={`${priority} priority`}>
      <span className={cn('size-2 rounded-full', cls)} />
      {showLabel && <span className="text-[12.5px] text-ink-2 capitalize">{priority}</span>}
    </span>
  );
}

const STAGE_TILE: Record<Stage, string> = {
  briefing: 'tile-lemon',
  storyboard: 'tile-sky',
  production: 'tile-lav',
  grading: 'tile-peach',
  review: 'tile-rose',
  approved: 'tile-mint',
};
export const stageTile = (s: Stage) => STAGE_TILE[s];

export function StageBadge({ stage, client }: { stage: Stage; client?: boolean }) {
  const s = STAGE_BY_ID[stage];
  return (
    <span className={cn('tile-ink inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold whitespace-nowrap', STAGE_TILE[stage])}>
      <span className="size-1.5 rounded-full bg-current" />
      {client ? s.clientLabel : s.label}
    </span>
  );
}

const AVATAR_TILES = ['tile-lav', 'tile-peach', 'tile-sky', 'tile-mint', 'tile-lemon', 'tile-rose'];
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function Avatar({ member, size = 'sm', name, ring }: { member?: Member | null; size?: 'xs' | 'sm' | 'md' | 'lg'; name?: string; ring?: boolean }) {
  const label = member?.name ?? name;
  const initials = member?.initials ?? (name ? name.split(' ').map((p) => p[0]).slice(0, 2).join('') : '');
  return (
    <span
      title={label ?? 'Unassigned'}
      className={cn(
        'tile-ink inline-flex shrink-0 items-center justify-center rounded-full font-bold',
        size === 'xs' && 'size-6 text-[9.5px]',
        size === 'sm' && 'size-8 text-[11px]',
        size === 'md' && 'size-10 text-[13px]',
        size === 'lg' && 'size-12 text-[15px]',
        ring && 'ring-2 ring-card',
        label ? AVATAR_TILES[hash(label) % AVATAR_TILES.length] : 'border border-dashed border-ink-3/50 text-ink-3',
      )}
    >
      {initials || '?'}
    </span>
  );
}

export function Progress({ value, tone = 'accent', className }: { value: number; tone?: 'accent' | 'neutral' | 'warn' | 'mint'; className?: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-card-2 dark:bg-neutral-800', className)}>
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-700',
          tone === 'accent' && 'bg-accent',
          tone === 'neutral' && 'bg-pill',
          tone === 'warn' && 'bg-rose-ink',
          tone === 'mint' && 'bg-mint-ink',
        )}
        style={{ width: `${v * 100}%` }}
      />
    </div>
  );
}

/** Progress ring — used for project completion. */
export function Ring({ value, size = 56, stroke = 6, children, tone = 'var(--color-accent)' }: { value: number; size?: number; stroke?: number; children?: ReactNode; tone?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-black/[0.06] dark:text-white/10" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, value)))} style={{ transition: 'stroke-dashoffset 700ms' }} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">{children}</span>
    </span>
  );
}

/** Hand-drawn style squiggle sparkline (reference: stat tiles). */
export function Squiggle({ values, className }: { values: number[]; className?: string }) {
  const w = 72;
  const h = 26;
  const max = Math.max(1, ...values);
  const min = Math.min(...values, 0);
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * w, h - 3 - ((v - min) / (max - min || 1)) * (h - 6)]);
  const d = pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = pts[i - 1];
    const cx = (px + x) / 2;
    return `${acc} C${cx},${py} ${cx},${y} ${x},${y}`;
  }, '');
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} className={cn('tile-ink overflow-visible', className)} aria-hidden>
      <path d={d} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}

export const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-line bg-card-2 px-1 font-mono text-[10px] text-ink-3">{children}</kbd>
);

/* ── Loading & empty ─────────────────────────────────────────── */

export const Skeleton = ({ className }: { className?: string }) => <div className={cn('animate-shimmer rounded-2xl bg-card-2 dark:bg-neutral-800/70', className)} />;

export function EmptyState({ icon: Icon, title, hint, action }: { icon: LucideIcon; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <span className="tile-lav tile-ink flex size-12 items-center justify-center rounded-2xl">
        <Icon className="size-5" strokeWidth={1.8} />
      </span>
      <p className="mt-1 text-[14px] font-semibold">{title}</p>
      {hint && <p className="max-w-xs text-[13px] text-ink-3">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/* ── Layout ──────────────────────────────────────────────────── */

export function PageHeader({ index, title, meta, actions }: { index?: string; title: string; meta?: ReactNode; actions?: ReactNode }) {
  const eyebrow = index?.includes('—') ? index.split('—').slice(1).join('—').trim() : index;
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h1 className="text-[26px] leading-tight font-bold tracking-[-0.025em] sm:text-[32px]">{title}</h1>
        {meta && <div className="mt-1.5 text-[13.5px] text-ink-3">{meta}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function SectionTitle({ children, action, to }: { children: ReactNode; action?: ReactNode; to?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-[19px] font-bold tracking-[-0.02em]">{children}</h2>
      {action ?? (to && (
        <a href={`#${to}`} className="text-[13px] font-medium text-ink-3 hover:text-accent">
          See all
        </a>
      ))}
    </div>
  );
}

export function Panel({ title, action, children, className, bodyClass }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn('card overflow-hidden', className)}>
      {title && (
        <div className="flex min-h-14 items-center justify-between gap-3 px-5 pt-4 pb-1">
          <h2 className="text-[16px] font-bold tracking-[-0.015em]">{title}</h2>
          {action}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

/** Pastel KPI tile with squiggle — the signature element of the new UI. */
export function StatTile({
  value,
  label,
  sub,
  tone,
  trend,
  onClick,
  href,
  loading,
}: {
  value: ReactNode;
  label: string;
  sub?: ReactNode;
  tone: 'lav' | 'peach' | 'sky' | 'mint' | 'lemon' | 'rose';
  trend?: number[];
  onClick?: () => void;
  href?: string;
  loading?: boolean;
}) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-2">
        {loading ? <Skeleton className="h-9 w-16 bg-white/50" /> : <p className="num min-w-0 truncate text-[28px] leading-none font-bold tracking-[-0.03em] text-ink sm:text-[32px]">{value}</p>}
        {trend && !(typeof value === 'string' && value.length > 4) && <Squiggle values={trend} className="mt-1 hidden shrink-0 min-[380px]:block" />}
      </div>
      <div className="mt-5 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-semibold text-ink">{label}</p>
          {sub && <p className="num mt-0.5 truncate text-[12px] text-ink-2">{sub}</p>}
        </div>
        <ChevronRight className="size-4 shrink-0 text-ink-2" />
      </div>
    </>
  );
  const cls = cn(`tile-${tone} block rounded-[22px] p-4 text-left transition-transform active:scale-[0.98] sm:p-5`);
  if (href) return <a href={`#${href}`} className={cls}>{inner}</a>;
  return <button onClick={onClick} className={cn(cls, 'w-full')}>{inner}</button>;
}

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-[12.5px] font-semibold text-ink-2">
      {children}
    </label>
  );
}

/* ── Overlays — bottom sheets on phones, centred / side panels on larger screens ── */

function useOverlay(onClose: () => void, open: boolean) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', h);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
}

export function Modal({ open, onClose, title, children, width = 'sm:max-w-lg' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; width?: string }) {
  useOverlay(onClose, open);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-neutral-950/40 backdrop-blur-[3px] sm:items-start sm:p-4 sm:pt-[8vh]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal
        aria-label={title}
        onMouseDown={(e) => e.stopPropagation()}
        className={cn(
          'animate-sheet flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-card shadow-float sm:max-h-[84dvh] sm:animate-in sm:rounded-[28px]',
          width,
        )}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-line sm:hidden" />
        <div className="flex h-14 shrink-0 items-center justify-between px-5">
          <h2 className="text-[17px] font-bold tracking-[-0.015em]">{title}</h2>
          <IconButton icon={X} label="Close" onClick={onClose} className="-mr-1 size-9" />
        </div>
        <div className="pb-safe min-h-0 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function Drawer({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  useOverlay(onClose, open);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-end bg-neutral-950/35 backdrop-blur-[2px] md:items-stretch md:p-3" onMouseDown={onClose}>
      <aside
        role="dialog"
        aria-label={label}
        onMouseDown={(e) => e.stopPropagation()}
        className="animate-sheet md:animate-drawer flex h-[94dvh] w-full flex-col overflow-hidden rounded-t-[28px] bg-card shadow-float md:h-auto md:max-w-[540px] md:rounded-[28px]"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-line md:hidden" />
        {children}
      </aside>
    </div>,
    document.body,
  );
}
