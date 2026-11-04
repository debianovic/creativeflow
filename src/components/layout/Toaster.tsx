import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';
import { useToast } from '@/store/toast';
import { cn } from '@/lib/utils';

export function Toaster() {
  const { toasts, dismiss } = useToast();
  return (
    <div aria-live="polite" className="pointer-events-none fixed right-4 bottom-4 left-4 z-[70] flex flex-col items-end gap-2 sm:left-auto">
      {toasts.map((t) => {
        const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? CircleAlert : Info;
        return (
          <div
            key={t.id}
            className="animate-in pointer-events-auto flex w-full items-start gap-3 border border-neutral-800 bg-neutral-900 py-2.5 pr-2 pl-3 text-neutral-100 shadow-2xl shadow-black/30 sm:w-[340px] dark:border-neutral-700 dark:bg-neutral-100 dark:text-neutral-900"
          >
            <Icon className={cn('mt-0.5 size-4 shrink-0', t.tone === 'success' && 'text-emerald-400 dark:text-emerald-600', t.tone === 'error' && 'text-red-400 dark:text-red-600', t.tone === 'default' && 'text-accent')} strokeWidth={2} />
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
                className="h-6 px-2 text-[12px] font-semibold text-accent hover:underline"
              >
                {t.action.label}
              </button>
            )}
            <button onClick={() => dismiss(t.id)} className="flex size-6 items-center justify-center opacity-50 hover:opacity-100" aria-label="Dismiss">
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
