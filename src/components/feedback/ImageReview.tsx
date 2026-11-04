import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Scan } from 'lucide-react';
import type { Comment } from '@/types';
import { cn } from '@/lib/utils';

/**
 * Artboard canvas with pin-point comment markers.
 * Coordinates are stored relative (0–1) so pins survive any render size.
 */
export function ImageReview({
  src,
  comments,
  activeId,
  pending,
  onPlace,
  onPin,
  pinNumbers,
}: {
  src: string;
  comments: Comment[];
  activeId: string | null;
  pending: { x: number; y: number } | null;
  onPlace: (p: { x: number; y: number }) => void;
  onPin: (c: Comment) => void;
  pinNumbers: Map<string, number>;
}) {
  const [zoom, setZoom] = useState(1);
  const [aspect, setAspect] = useState(1);
  const [box, setBox] = useState({ w: 800, h: 600 });
  const scroller = useRef<HTMLDivElement>(null);

  // "Fit" = whole artboard visible; zoom multiplies that.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const pad = box.w < 640 ? 24 : 64;
  const fitW = Math.max(120, Math.min(box.w - pad, (box.h - pad) * aspect));
  const pins = comments.filter((c) => c.pinX != null && c.pinY != null);

  return (
    <div className="relative flex h-full flex-col bg-neutral-100 dark:bg-[#141414]">
      <div ref={scroller} className="min-h-0 flex-1 overflow-auto [background-image:radial-gradient(rgba(127,127,127,0.18)_1px,transparent_1px)] [background-size:16px_16px]">
        <div className="flex min-h-full w-max min-w-full items-center justify-center p-3 sm:p-8">
          <div className="relative shadow-[0_20px_60px_-20px_rgba(0,0,0,0.5)]" style={{ width: fitW * zoom }}>
            <img
              src={src}
              alt="Artboard under review"
              draggable={false}
              className="block w-full cursor-crosshair select-none"
              onLoad={(e) => setAspect(e.currentTarget.naturalWidth / (e.currentTarget.naturalHeight || 1))}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                onPlace({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
              }}
            />
            {pins.map((c) => (
              <button
                key={c.id}
                onClick={() => onPin(c)}
                title={c.body}
                className={cn(
                  'num absolute flex size-6 -translate-x-1/2 -translate-y-full items-center justify-center rounded-full rounded-bl-none text-[11px] font-semibold text-white shadow-lg ring-2 ring-white transition-transform hover:scale-110',
                  c.resolved ? 'bg-neutral-500' : c.internal ? 'bg-amber-500' : 'bg-accent',
                  activeId === c.id && 'z-10 scale-125',
                )}
                style={{ left: `${c.pinX! * 100}%`, top: `${c.pinY! * 100}%`, transformOrigin: 'bottom left' }}
              >
                {pinNumbers.get(c.id)}
              </button>
            ))}
            {pending && (
              <span
                className="absolute flex size-6 -translate-x-1/2 -translate-y-full animate-pulse items-center justify-center rounded-full rounded-bl-none bg-neutral-900 text-[12px] font-semibold text-white ring-2 ring-white"
                style={{ left: `${pending.x * 100}%`, top: `${pending.y * 100}%` }}
              >
                +
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="hairline absolute right-3 bottom-3 flex items-center border bg-white dark:bg-neutral-900">
        <button className="flex size-8 items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} aria-label="Zoom out"><Minus className="size-3.5" /></button>
        <span className="num w-12 text-center text-[11.5px]">{Math.round(zoom * 100)}%</span>
        <button className="flex size-8 items-center justify-center hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => setZoom((z) => Math.min(3, z + 0.25))} aria-label="Zoom in"><Plus className="size-3.5" /></button>
        <button className="hairline flex size-8 items-center justify-center border-l hover:bg-neutral-100 dark:hover:bg-neutral-800" onClick={() => setZoom(1)} aria-label="Fit"><Scan className="size-3.5" /></button>
      </div>
      <p className="pointer-events-none absolute bottom-3 left-3 bg-white/90 px-2 py-1 text-[11.5px] text-neutral-600 dark:bg-neutral-900/90 dark:text-neutral-400">Click anywhere on the artboard to drop a pin</p>
    </div>
  );
}
