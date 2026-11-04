import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clapperboard,
  CornerDownLeft,
  ExternalLink,
  FolderKanban,
  Moon,
  Play,
  Plus,
  Square,
  SquareCheckBig,
  User,
  type LucideIcon,
} from 'lucide-react';
import { useUi } from '@/store/ui';
import { useStudio } from '@/store/studio';
import { useLookups } from '@/hooks/useDerived';
import { useHotkey } from '@/hooks/useHotkeys';
import { NAV } from './Sidebar';
import { STAGE_BY_ID } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Kbd } from '@/components/ui';

interface Item {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  keywords?: string;
  run: () => void;
}

/** Fuzzy-ish scoring: contiguous match beats subsequence; prefix beats middle. */
function score(q: string, text: string) {
  if (!q) return 1;
  const t = text.toLowerCase();
  const i = t.indexOf(q);
  if (i === 0) return 100;
  if (i > 0) return 80 - Math.min(i, 40);
  let ti = 0;
  for (const ch of q) {
    ti = t.indexOf(ch, ti);
    if (ti < 0) return 0;
    ti++;
  }
  return 10;
}

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen, openComposer, openTask, toggleTheme, toggleSidebar } = useUi();
  const { data, timer, startTimer, stopTimer } = useStudio();
  const { clients } = useLookups();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useHotkey('mod+k', () => setPaletteOpen(!paletteOpen));
  useHotkey('c', () => openComposer());
  useHotkey('[', () => toggleSidebar());

  useEffect(() => {
    if (paletteOpen) {
      setQ('');
      setSel(0);
    }
  }, [paletteOpen]);

  const close = () => setPaletteOpen(false);
  const go = (to: string) => () => navigate(to);

  const items = useMemo<Item[]>(() => {
    const actions: Item[] = [
      { id: 'new-task', group: 'Actions', label: 'Create new task', hint: 'C', icon: Plus, run: () => openComposer() },
      timer
        ? { id: 'stop', group: 'Actions', label: 'Stop running timer', icon: Square, run: () => stopTimer() }
        : null,
      { id: 'theme', group: 'Actions', label: 'Toggle light / dark', icon: Moon, run: toggleTheme },
    ].filter(Boolean) as Item[];
    const nav: Item[] = NAV.map((n) => ({ id: 'nav' + n.to, group: 'Navigate', label: `Go to ${n.label}`, icon: n.icon, hint: n.index, run: go(n.to) }));
    const tasks: Item[] = data.tasks.map((t) => ({
      id: 't' + t.id,
      group: 'Tasks',
      label: t.title,
      hint: STAGE_BY_ID[t.stage].short,
      icon: SquareCheckBig,
      run: () => openTask(t.id),
    }));
    const timers: Item[] = data.tasks
      .filter((t) => t.stage !== 'approved')
      .map((t) => ({ id: 'tm' + t.id, group: 'Start timer', label: `Track time on ${t.title}`, icon: Play, keywords: 'timer start track', run: () => startTimer(t.id) }));
    const projects: Item[] = data.projects.map((p) => ({
      id: 'p' + p.id,
      group: 'Projects',
      label: p.name,
      hint: p.code,
      icon: FolderKanban,
      keywords: clients.get(p.clientId)?.company,
      run: go(`/work?project=${p.id}`),
    }));
    const people: Item[] = data.clients.flatMap((c) => [
      { id: 'c' + c.id, group: 'Clients', label: c.company, hint: c.name, icon: User, run: go(`/clients/${c.id}`) },
      { id: 'cp' + c.id, group: 'Clients', label: `Open ${c.company} client portal`, icon: ExternalLink, keywords: 'portal client view', run: go(`/portal/${c.id}`) },
    ]);
    const assets: Item[] = data.assets.map((a) => ({ id: 'a' + a.id, group: 'Review', label: a.title, icon: Clapperboard, run: go(`/review/${a.id}`) }));
    return [...actions, ...nav, ...projects, ...tasks, ...assets, ...people, ...timers];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, timer, clients]);

  const results = useMemo(() => {
    const query = q.trim().toLowerCase();
    if (!query) return items.filter((i) => i.group === 'Actions' || i.group === 'Navigate' || i.group === 'Projects');
    return items
      .map((i) => ({ i, s: Math.max(score(query, i.label), score(query, i.keywords ?? '') * 0.6, score(query, i.group) * 0.3) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 40)
      .map((x) => x.i);
  }, [q, items]);

  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${sel}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [sel]);

  if (!paletteOpen) return null;

  const runItem = (i: Item) => {
    close();
    i.run();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSel((s) => Math.min(results.length - 1, s + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSel((s) => Math.max(0, s - 1));
    } else if (e.key === 'Enter' && results[sel]) {
      e.preventDefault();
      runItem(results[sel]);
    } else if (e.key === 'Escape') close();
  };

  let lastGroup = '';
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-neutral-950/50 p-4 pt-[12vh] backdrop-blur-[2px]" onMouseDown={close}>
      <div
        role="dialog"
        aria-label="Command palette"
        onMouseDown={(e) => e.stopPropagation()}
        className="hairline animate-in w-full max-w-[600px] overflow-hidden border bg-white shadow-2xl shadow-black/40 dark:bg-neutral-900"
      >
        <div className="hairline flex items-center gap-3 border-b px-4">
          <ArrowRight className="size-4 text-accent" strokeWidth={2} />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="Type a command, task, project or client…"
            className="h-12 flex-1 bg-transparent text-[15px] outline-none placeholder:text-neutral-400"
          />
          <Kbd>esc</Kbd>
        </div>
        <div ref={listRef} className="max-h-[50vh] overflow-y-auto py-1.5">
          {results.length === 0 && <p className="px-4 py-8 text-center text-[13px] text-neutral-500">No results for “{q}”</p>}
          {results.map((r, idx) => {
            const header = r.group !== lastGroup ? r.group : null;
            lastGroup = r.group;
            return (
              <div key={r.id}>
                {header && <p className="eyebrow px-4 pt-2.5 pb-1">{header}</p>}
                <button
                  data-idx={idx}
                  onMouseMove={() => setSel(idx)}
                  onClick={() => runItem(r)}
                  className={cn('flex h-9 w-full items-center gap-3 px-4 text-left text-[13px]', idx === sel ? 'bg-neutral-100 dark:bg-neutral-800' : '')}
                >
                  <r.icon className={cn('size-4 shrink-0', idx === sel ? 'text-accent' : 'text-neutral-400')} strokeWidth={1.75} />
                  <span className="flex-1 truncate">{r.label}</span>
                  {r.hint && <span className="num font-mono text-[11px] text-neutral-400">{r.hint}</span>}
                  {idx === sel && <CornerDownLeft className="size-3.5 text-neutral-400" />}
                </button>
              </div>
            );
          })}
        </div>
        <div className="hairline flex items-center gap-4 border-t px-4 py-2 text-[11px] text-neutral-500">
          <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> navigate</span>
          <span className="flex items-center gap-1"><Kbd>↵</Kbd> open</span>
          <span className="ml-auto flex items-center gap-1"><Kbd>C</Kbd> new task</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
