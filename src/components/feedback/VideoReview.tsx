import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Pause, Play, Rewind, FastForward, Volume2, VolumeX, Maximize } from 'lucide-react';
import type { Comment } from '@/types';
import { cn, fmtTimecode } from '@/lib/utils';

export interface VideoHandle {
  seek: (t: number) => void;
  pause: () => void;
}

/**
 * Review player with comment markers on the scrubber.
 * If the media can't load (offline, expired share link) it falls back to a
 * virtual clock so timestamped feedback still works.
 */
export const VideoReview = forwardRef<
  VideoHandle,
  {
    src: string;
    duration: number | null;
    comments: Comment[];
    activeId: string | null;
    onTime: (t: number) => void;
    onMarker: (c: Comment) => void;
  }
>(function VideoReview({ src, duration: hintDuration, comments, activeId, onTime, onMarker }, ref) {
  const video = useRef<HTMLVideoElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(hintDuration ?? 0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [virtual, setVirtual] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const raf = useRef<number>(0);
  const vStart = useRef<{ wall: number; t: number } | null>(null);

  const report = useCallback(
    (x: number) => {
      setT(x);
      onTime(x);
    },
    [onTime],
  );

  // virtual clock fallback
  useEffect(() => {
    if (!virtual || !playing) return;
    vStart.current = { wall: performance.now(), t };
    const tick = () => {
      const x = vStart.current!.t + (performance.now() - vStart.current!.wall) / 1000;
      if (x >= dur) {
        report(dur);
        setPlaying(false);
        return;
      }
      report(x);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [virtual, playing]);

  const seek = useCallback(
    (x: number) => {
      const c = Math.max(0, Math.min(dur || 0, x));
      if (!virtual && video.current) video.current.currentTime = c;
      if (virtual && vStart.current) vStart.current = { wall: performance.now(), t: c };
      report(c);
    },
    [dur, virtual, report],
  );

  const toggle = useCallback(() => {
    if (virtual) return setPlaying((p) => !p);
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => setVirtual(true));
    else v.pause();
  }, [virtual]);

  useImperativeHandle(ref, () => ({
    seek,
    pause: () => {
      if (virtual) setPlaying(false);
      else video.current?.pause();
    },
  }));

  // keyboard: space / ←→ / J K L, when player or page has focus (not inputs)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return;
      if (e.key === ' ' || e.key === 'k') (e.preventDefault(), toggle());
      else if (e.key === 'ArrowLeft' || e.key === 'j') (e.preventDefault(), seek(t - (e.shiftKey ? 5 : 1)));
      else if (e.key === 'ArrowRight' || e.key === 'l') (e.preventDefault(), seek(t + (e.shiftKey ? 5 : 1)));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, seek, t]);

  const pct = dur ? (t / dur) * 100 : 0;
  const scrubFromEvent = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * dur;
  };

  return (
    <div ref={wrap} className="flex h-full flex-col bg-black">
      <div className="relative flex min-h-0 flex-1 items-center justify-center" onClick={toggle}>
        {!virtual ? (
          <video
            ref={video}
            src={src}
            muted={muted}
            playsInline
            preload="metadata"
            className="max-h-full max-w-full"
            onLoadedMetadata={(e) => setDur(e.currentTarget.duration || hintDuration || 0)}
            onTimeUpdate={(e) => report(e.currentTarget.currentTime)}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onError={() => setVirtual(true)}
          />
        ) : (
          <div className="flex aspect-video w-full max-w-full flex-col items-center justify-center gap-2 bg-neutral-900 text-neutral-500">
            <span className="num font-mono text-[40px] text-neutral-300">{fmtTimecode(t)}</span>
            <span className="text-[12px]">Preview unavailable — virtual playhead active</span>
          </div>
        )}
        {!playing && (
          <span className="pointer-events-none absolute flex size-14 items-center justify-center bg-white/90 text-black">
            <Play className="size-6 translate-x-0.5 fill-current" />
          </span>
        )}
        {/* burn-in style timecode */}
        <span className="num pointer-events-none absolute top-3 left-3 bg-black/70 px-1.5 py-0.5 font-mono text-[11px] text-white">
          TC {fmtTimecode(t)}.{String(Math.floor((t % 1) * 30)).padStart(2, '0')}
        </span>
      </div>

      {/* Controls */}
      <div className="shrink-0 border-t border-neutral-800 bg-neutral-950 px-3 pt-3 pb-2.5 text-neutral-300">
        {/* Scrubber with markers */}
        <div
          className="group relative h-6 cursor-pointer touch-none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            seek(scrubFromEvent(e));
          }}
          onPointerMove={(e) => {
            setHover(scrubFromEvent(e));
            if (e.buttons === 1) seek(scrubFromEvent(e));
          }}
          onPointerLeave={() => setHover(null)}
        >
          <div className="absolute inset-x-0 top-[15px] h-[3px] bg-neutral-800">
            <div className="h-full bg-accent" style={{ width: `${pct}%` }} />
          </div>
          <div className="absolute top-[11px] size-[11px] -translate-x-1/2 bg-white" style={{ left: `${pct}%` }} />
          {hover != null && (
            <span className="num pointer-events-none absolute -top-5 -translate-x-1/2 bg-neutral-800 px-1 font-mono text-[10px] text-white" style={{ left: `${(hover / (dur || 1)) * 100}%` }}>
              {fmtTimecode(hover)}
            </span>
          )}
          {comments
            .filter((c) => c.timecode != null)
            .map((c) => (
              <button
                key={c.id}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onMarker(c);
                }}
                title={`${fmtTimecode(c.timecode!)} — ${c.body}`}
                className={cn(
                  'absolute top-0 h-[10px] w-[3px] -translate-x-1/2 transition-transform hover:scale-y-150',
                  c.resolved ? 'bg-neutral-600' : c.internal ? 'bg-amber-500' : 'bg-accent',
                  activeId === c.id && 'scale-y-150 bg-white',
                )}
                style={{ left: `${(c.timecode! / (dur || 1)) * 100}%` }}
              />
            ))}
        </div>

        <div className="mt-1 flex items-center gap-1">
          <CtrlBtn label="Back 1s (J / ←)" onClick={() => seek(t - 1)}><Rewind className="size-4" /></CtrlBtn>
          <CtrlBtn label="Play / pause (Space)" onClick={toggle}>
            {playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
          </CtrlBtn>
          <CtrlBtn label="Forward 1s (L / →)" onClick={() => seek(t + 1)}><FastForward className="size-4" /></CtrlBtn>
          <span className="num ml-2 font-mono text-[12px]">
            <span className="text-white">{fmtTimecode(t)}</span>
            <span className="text-neutral-500"> / {fmtTimecode(dur)}</span>
          </span>
          <span className="ml-auto" />
          {!virtual && (
            <CtrlBtn label={muted ? 'Unmute' : 'Mute'} onClick={() => setMuted((m) => !m)}>
              {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
            </CtrlBtn>
          )}
          <CtrlBtn label="Fullscreen" onClick={() => wrap.current?.requestFullscreen?.().catch(() => {})}><Maximize className="size-4" /></CtrlBtn>
        </div>
      </div>
    </div>
  );
});

const CtrlBtn = ({ children, label, onClick }: { children: React.ReactNode; label: string; onClick: () => void }) => (
  <button onClick={onClick} title={label} aria-label={label} className="flex size-8 items-center justify-center text-neutral-400 hover:bg-neutral-800 hover:text-white">
    {children}
  </button>
);
