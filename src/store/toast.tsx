import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { uid } from '@/lib/utils';

export type ToastTone = 'default' | 'success' | 'error';

export interface Toast {
  id: string;
  title: string;
  detail?: string;
  tone: ToastTone;
  action?: { label: string; run: () => void };
}

interface ToastApi {
  toasts: Toast[];
  toast: (title: string, opts?: Partial<Omit<Toast, 'id' | 'title'>>) => void;
  dismiss: (id: string) => void;
}

const Ctx = createContext<ToastApi | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef(new Map<string, number>());

  const dismiss = useCallback((id: string) => {
    setToasts((t) => t.filter((x) => x.id !== id));
    const h = timers.current.get(id);
    if (h) window.clearTimeout(h);
    timers.current.delete(id);
  }, []);

  const toast = useCallback<ToastApi['toast']>(
    (title, opts = {}) => {
      const id = uid();
      setToasts((t) => [...t.slice(-3), { id, title, tone: 'default', ...opts }]);
      timers.current.set(id, window.setTimeout(() => dismiss(id), opts.action ? 6000 : 3600));
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toasts, toast, dismiss }), [toasts, toast, dismiss]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useToast = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error('useToast outside ToastProvider');
  return c;
};
