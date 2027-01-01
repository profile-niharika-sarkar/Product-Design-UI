import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';
import { cx } from '@/utils/cx';
import { IconButton } from './Button';

type ToastTone = 'info' | 'success' | 'danger';

interface Toast {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

type Notify = (toast: { title: string; description?: string; tone?: ToastTone; id?: string }) => void;

const ToastContext = createContext<Notify>(() => {});
export const useToast = () => use(ToastContext);

const looks = {
  info: { icon: Info, color: 'text-info-text' },
  success: { icon: CircleCheck, color: 'text-success-text' },
  danger: { icon: CircleAlert, color: 'text-danger-text' },
};

const visible = 3;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  /** Repeating an id, or the same title, replaces the earlier toast instead of stacking up. */
  const notify = useCallback<Notify>(({ tone = 'info', id, ...toast }) => {
    const key = id ?? toast.title;
    setToasts((current) => [...current.filter((item) => item.id !== key), { ...toast, tone, id: key }].slice(-visible));
  }, []);
  const dismiss = useCallback((id: string) => setToasts((current) => current.filter((item) => item.id !== id)), []);

  return (
    <ToastContext value={notify}>
      {children}
      <section
        aria-label="Notifications"
        aria-live="polite"
        aria-relevant="additions"
        className="pointer-events-none fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] left-4 z-50 flex flex-col gap-2 md:right-6 md:bottom-6 md:left-auto md:w-96"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </section>
    </ToastContext>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const [paused, setPaused] = useState(false);
  const { icon: Icon, color } = looks[toast.tone];

  // Errors stay until dismissed. Others leave after 6 seconds unless someone is reading them.
  useEffect(() => {
    if (paused || toast.tone === 'danger') return;
    const timer = setTimeout(() => onDismiss(toast.id), 6000);
    return () => clearTimeout(timer);
  }, [paused, toast, onDismiss]);

  return (
    <div
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="pointer-events-auto flex animate-overlay items-start gap-3 rounded-md border border-line bg-raised p-3 pl-4 shadow-overlay"
    >
      <Icon aria-hidden size={20} className={cx('mt-1.5 shrink-0', color)} />
      <div className="grid flex-1 gap-0.5 py-1.5">
        <p className="font-semibold">{toast.title}</p>
        {toast.description && <p className="text-muted">{toast.description}</p>}
      </div>
      <IconButton icon={X} label="Dismiss" size="sm" onClick={() => onDismiss(toast.id)} />
    </div>
  );
}
