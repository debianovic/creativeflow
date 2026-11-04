export const cn = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

export const uid = (prefix = '') =>
  prefix +
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36));

/* ── Dates (all task dates are local yyyy-mm-dd strings) ─────── */

export const toISODate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const parseISODate = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

export const addDays = (d: Date, n: number) => {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
};

export const today = () => toISODate(new Date());

export const daysUntil = (iso: string) => {
  const a = parseISODate(toISODate(new Date())).getTime();
  const b = parseISODate(iso).getTime();
  return Math.round((b - a) / 86_400_000);
};

export const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short' }) =>
  parseISODate(iso).toLocaleDateString('en-GB', opts);

export const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export const relTime = (iso: string) => {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return fmtDate(iso.slice(0, 10));
};

export const dueLabel = (iso: string) => {
  const n = daysUntil(iso);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  if (n < 0) return `${-n}d overdue`;
  if (n < 7) return `in ${n}d`;
  return fmtDate(iso);
};

/* ── Durations ───────────────────────────────────────────────── */

/** 135 → "2h 15m" */
export const fmtMinutes = (min: number) => {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${r}m`;
  if (r === 0) return `${h}h`;
  return `${h}h ${String(r).padStart(2, '0')}m`;
};

/** ms → "01:02:03" */
export const fmtStopwatch = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, '0')).join(':');
};

/** seconds → "00:14" or "1:02:14" (video timecode) */
export const fmtTimecode = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(r).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

/** "1:02" | "00:14" | "74" → seconds */
export const parseTimecode = (s: string): number | null => {
  const parts = s.trim().split(':').map((p) => Number(p));
  if (!parts.length || parts.some((p) => Number.isNaN(p) || p < 0)) return null;
  return parts.reduce((acc, p) => acc * 60 + p, 0);
};

/* ── Money ───────────────────────────────────────────────────── */

export const fmtMoney = (n: number, currency = 'USD', compact = false) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: compact && Math.abs(n) >= 10_000 ? 1 : 0,
    notation: compact && Math.abs(n) >= 10_000 ? 'compact' : 'standard',
  }).format(n);

export const pct = (n: number) => `${Math.round(n * 100)}%`;

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export const sum = <T>(arr: T[], fn: (t: T) => number) => arr.reduce((a, t) => a + fn(t), 0);

export const groupBy = <T, K extends string>(arr: T[], fn: (t: T) => K) =>
  arr.reduce(
    (acc, t) => {
      (acc[fn(t)] ||= []).push(t);
      return acc;
    },
    {} as Record<K, T[]>,
  );
