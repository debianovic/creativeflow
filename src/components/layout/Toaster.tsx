import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';
import { useToast } from '@/store/toast';
import { cn } from '@/lib/utils';

export function Toaster() {
  const { toasts, dismiss } = useToast();
  return (
    <div aria-live="polite" className="pointer-events-none fixed right-4 bottom-[100px] left-4 z-[70] md:bottom-5 flex flex-col items-end gap-2 sm:left-auto">
      {toasts.map((t) => {
        const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? CircleAlert : Info;
        return (
          <div
            key={t.id}
            className="animate-in pointer-events-auto flex w-full items-center gap-3 rounded-2xl bg-pill py-3 pr-2 pl-4 text-pill-ink shadow-float sm:w-[360px]"
          >
            <Icon className={cn('size-5 shrink-0', t.tone === 'success' && 'text-emerald-400 dark:text-emerald-600', t.tone === 'error' && 'text-red-400 dark:text-red-600', t.tone === 'default' && 'text-accent')} strokeWidth={2} />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium">{t.title}</p>
              {t.detail && <p className="truncate text-[12px] opacity-60">{t.detail}</p>}
            </div>
            {t.action && (
              <button
                onClick={() => {
                  t.action!.run();
                  dismiss(t.id);
                }}
                className="h-8 rounded-full bg-pill-ink/10 px-3 text-[12.5px] font-semibold text-accent"
              >
                {t.action.label}
              </button>
            )}
            <button onClick={() => dismiss(t.id)} className="flex size-8 items-center justify-center rounded-full opacity-50 hover:opacity-100" aria-label="Dismiss">
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
