import { createContext, use, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, LoaderCircle, X, XCircle } from 'lucide-react';

export const cx = (...c) => c.filter(Boolean).join(' ');

const VARIANTS = {
  primary: 'bg-granite text-white hover:bg-shadow',
  secondary: 'border border-line bg-white text-ink hover:border-sage hover:bg-mist',
  ghost: 'text-muted hover:bg-mist hover:text-ink',
  danger: 'bg-danger text-white hover:brightness-90',
};
export function buttonClass(variant = 'primary', size = 'md') {
  return cx('inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-55',
    size === 'sm' ? 'min-h-8 px-2.5 text-[13px]' : 'min-h-10 px-4 text-sm', VARIANTS[variant]);
}
export function Button({ variant, size, busy, icon: Icon, children, className, disabled, type = 'button', ...p }) {
  return (
    <button type={type} className={cx(buttonClass(variant, size), className)} disabled={disabled || busy} aria-busy={busy || undefined} {...p}>
      {busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : Icon && <Icon size={16} aria-hidden />}
      {children}
    </button>
  );
}
export function IconButton({ icon: Icon, label, className, danger, ...p }) {
  return (
    <button type="button" aria-label={label} title={label} className={cx('inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-mist disabled:opacity-35', danger ? 'hover:text-danger' : 'hover:text-ink', className)} {...p}>
      <Icon size={16} aria-hidden />
    </button>
  );
}

export function Card({ title, action, children, className, as: Tag = 'section' }) {
  return (
    <Tag className={cx('min-w-0 rounded-xl border border-line bg-white p-5', className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-bold">{title}</h2>{action}
        </div>
      )}
      {children}
    </Tag>
  );
}

export function PageHeader({ title, description, children }) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-[15px] text-muted">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

const control = 'w-full rounded-lg border border-[#cbd5e1] bg-white px-3 text-sm text-ink placeholder:text-[#6b7690] focus:border-sea focus:outline-2 focus:outline-offset-0 focus:outline-sea/30 aria-invalid:border-danger disabled:bg-mist';
export function Input({ className, ...p }) { return <input className={cx(control, 'h-10', className)} {...p} />; }
export function Select({ className, children, ...p }) { return <select className={cx(control, 'h-10 pr-8', className)} {...p}>{children}</select>; }
export function Textarea({ className, ...p }) { return <textarea className={cx(control, 'py-2 leading-relaxed', className)} {...p} />; }

/** Label, hint and error wired to one control. children receives the control's props. */
export function Field({ label, hint, error, optional, children, className }) {
  const id = useId();
  const described = [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold">{label}{optional && <span className="font-normal text-muted"> (optional)</span>}</label>
      {children({ id, 'aria-describedby': described, 'aria-invalid': error ? true : undefined })}
      {hint && <p id={`${id}-h`} className="mt-1 text-[13px] text-muted">{hint}</p>}
      {error && <p id={`${id}-e`} className="mt-1 text-[13px] font-medium text-danger">{error}</p>}
    </div>
  );
}

const TONES = {
  neutral: 'bg-mist text-muted', good: 'bg-leaf text-granite', warn: 'bg-warn-soft text-warn', bad: 'bg-danger-soft text-danger', dark: 'bg-shadow text-white',
};
export function Badge({ tone = 'neutral', children }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[13px] font-medium', TONES[tone])}>{children}</span>;
}

const NOTICE = { info: [Info, 'border-line bg-mist'], good: [CheckCircle2, 'border-sage bg-leaf'], warn: [AlertTriangle, 'border-[#ecd9ad] bg-warn-soft'], bad: [XCircle, 'border-[#efc7c4] bg-danger-soft'] };
export function Notice({ tone = 'info', title, children, action, className }) {
  const [Icon, style] = NOTICE[tone];
  return (
    <div role={tone === 'bad' ? 'alert' : undefined} className={cx('flex items-start gap-3 rounded-xl border p-4 text-sm', style, className)}>
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">{title && <p className="font-semibold">{title}</p>}<div className="[overflow-wrap:anywhere]">{children}</div></div>
      {action}
    </div>
  );
}

export function Loading({ label = 'Loading' }) {
  return <div role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-muted"><LoaderCircle size={18} className="animate-spin" aria-hidden />{label}…</div>;
}
export function LoadError({ error, onRetry }) {
  return <Notice tone="bad" title="This could not be loaded" action={onRetry && <Button size="sm" variant="secondary" onClick={onRetry}>Try again</Button>}>{error.message}</Notice>;
}
/** Renders children(data) once a useApi result is ready. */
export function Loaded({ state, children, label }) {
  if (state.loading) return <Loading label={label} />;
  if (!state.data) return <LoadError error={state.error} onRetry={state.reload} />;
  return children(state.data);
}
export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      {Icon && <Icon size={26} className="mb-3 text-sea" aria-hidden />}
      <p className="font-semibold">{title}</p>
      {children && <p className="mt-1 max-w-md text-sm text-muted">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer, wide }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={id} onClose={onClose} onCancel={onClose} className={cx('max-h-[92dvh] w-[calc(100%-2rem)] rounded-2xl bg-white p-0 text-ink shadow-xl', wide ? 'max-w-5xl' : 'max-w-lg')}>
      {open && (
        <div className="flex max-h-[92dvh] flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5"><h2 id={id} className="font-bold">{title}</h2><IconButton icon={X} label="Close" onClick={onClose} /></div>
          <div className="overflow-y-auto p-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3.5">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

export function Tabs({ tabs, value, onChange, label }) {
  const move = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = tabs[(tabs.findIndex((t) => t.id === value) + step + tabs.length) % tabs.length];
    onChange(next.id);
    e.currentTarget.querySelector(`[data-tab="${next.id}"]`).focus();
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={move} className="flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" data-tab={t.id} aria-selected={t.id === value} tabIndex={t.id === value ? 0 : -1} onClick={() => onChange(t.id)}
          className={cx('-mb-px border-b-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap -outline-offset-2', t.id === value ? 'border-sea text-ink' : 'border-transparent text-muted hover:text-ink')}>
          {t.label}{t.count !== undefined && <span className="ml-1.5 font-normal text-muted">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Horizontal magnitude bar: one hue, direct label, and the value as text. */
export function Meter({ label, value, note }) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between gap-3 text-sm"><span>{label}{note && <span className="text-muted"> {note}</span>}</span><span className="font-semibold tabular-nums">{value === null ? 'Not in job' : `${value}%`}</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-line" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value ?? 0} aria-valuetext={value === null ? 'Not mentioned in the job' : `${value}%`}>
        <div className="h-full rounded-r bg-sea transition-[width]" style={{ width: `${value ?? 0}%` }} />
      </div>
    </div>
  );
}
export function ScoreRing({ score, size = 132 }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Estimated ATS compatibility ${score}%`}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="8" className="stroke-line" />
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="8" strokeLinecap={score ? 'round' : 'butt'} className="stroke-sea transition-[stroke-dasharray]" strokeDasharray={`${(c * score) / 100} ${c}`} />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-bold" style={{ fontSize: size * 0.22 }}>{score}%</span>
    </div>
  );
}

const ToastContext = createContext(null);
/** toast(message, tone) and confirm({ title, body, action }) -> Promise<boolean> */
export const useFeedback = () => use(ToastContext);
export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [ask, setAsk] = useState(null);
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback((message, tone = 'good') => {
    const id = crypto.randomUUID();
    setToasts((t) => [...t.slice(-2), { id, message, tone }]);
    setTimeout(() => dismiss(id), tone === 'bad' ? 9000 : 4500);
  }, [dismiss]);
  const confirm = useCallback((q) => new Promise((resolve) => { setAsk({ ...q, resolve }); }), []);
  const value = useMemo(() => ({ toast, confirm, fail: (e) => toast(e.message, 'bad') }), [toast, confirm]);
  const answer = (v) => { ask?.resolve(v); setAsk(null); };
  return (
    <ToastContext value={value}>
      {children}
      <Modal open={Boolean(ask)} onClose={() => answer(false)} title={ask?.title}
        footer={<><Button variant="secondary" onClick={() => answer(false)}>Cancel</Button><Button variant={ask?.danger === false ? 'primary' : 'danger'} onClick={() => answer(true)}>{ask?.action}</Button></>}>
        <p className="text-sm">{ask?.body}</p>
      </Modal>
      <div aria-live="polite" className="fixed right-4 bottom-4 z-50 flex w-[min(24rem,calc(100%-2rem))] flex-col gap-2">
        {toasts.map((t) => (
          <Notice key={t.id} tone={t.tone} className="shadow-lg" action={<button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)}><X size={16} /></button>}>{t.message}</Notice>
        ))}
      </div>
    </ToastContext>
  );
}
