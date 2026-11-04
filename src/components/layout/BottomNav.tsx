import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Clapperboard, Clock, FolderDown, House, KanbanSquare, LayoutGrid, Moon, Plus, Settings, Sun, Users, Wallet } from 'lucide-react';
import { useUi } from '@/store/ui';
import { Modal } from '@/components/ui';
import { cn } from '@/lib/utils';

/** Phone navigation: floating pill bar with a central "+" — as in the reference designs. */
export function BottomNav() {
  const { openComposer, theme, toggleTheme } = useUi();
  const [more, setMore] = useState(false);
  const nav = useNavigate();

  const item = (to: string, Icon: typeof House, label: string) => (
    <NavLink
      to={to}
      end={to === '/'}
      aria-label={label}
      className={({ isActive }) =>
        cn('flex h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] font-semibold transition-colors', isActive ? 'text-accent' : 'text-ink-3')
      }
    >
      {({ isActive }) => (
        <>
          <Icon className="size-[21px]" strokeWidth={isActive ? 2.3 : 1.8} />
          <span>{label}</span>
        </>
      )}
    </NavLink>
  );

  const go = (to: string) => {
    setMore(false);
    nav(to);
  };

  return (
    <>
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 md:hidden">
        <div className="mx-3 mb-3 flex h-[68px] items-center gap-1 rounded-[34px] bg-card/95 px-2 shadow-float backdrop-blur-xl">
          {item('/', House, 'Home')}
          {item('/work', KanbanSquare, 'Tasks')}
          <button
            onClick={() => openComposer()}
            aria-label="New task"
            className="mx-1 flex size-[52px] shrink-0 items-center justify-center rounded-[20px] bg-pill text-pill-ink shadow-[0_10px_24px_-8px_rgba(0,0,0,0.5)] transition-transform active:scale-95"
          >
            <Plus className="size-6" strokeWidth={2.4} />
          </button>
          {item('/review', Clapperboard, 'Review')}
          <button onClick={() => setMore(true)} aria-label="More" className="flex h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold text-ink-3">
            <LayoutGrid className="size-[21px]" strokeWidth={1.8} />
            <span>More</span>
          </button>
        </div>
      </nav>

      <Modal open={more} onClose={() => setMore(false)} title="Menu">
        <div className="grid grid-cols-3 gap-3 px-5 pb-6">
          {[
            ['/clients', Users, 'Clients', 'tile-lav'],
            ['/packages', Wallet, 'Packages', 'tile-mint'],
            ['/time', Clock, 'Time', 'tile-peach'],
            ['/deliverables', FolderDown, 'Handover', 'tile-sky'],
            ['/settings', Settings, 'Settings', 'tile-lemon'],
          ].map(([to, Icon, label, tone]) => {
            const I = Icon as typeof House;
            return (
              <button key={to as string} onClick={() => go(to as string)} className={cn('flex aspect-square flex-col items-center justify-center gap-2 rounded-[22px] text-[13px] font-semibold', tone as string)}>
                <I className="tile-ink size-6" strokeWidth={1.9} />
                {label as string}
              </button>
            );
          })}
          <button onClick={toggleTheme} className="tile-rose flex aspect-square flex-col items-center justify-center gap-2 rounded-[22px] text-[13px] font-semibold">
            {theme === 'dark' ? <Sun className="tile-ink size-6" /> : <Moon className="tile-ink size-6" />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </Modal>
    </>
  );
}
