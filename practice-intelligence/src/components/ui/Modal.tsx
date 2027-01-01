import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cx } from '@/utils/cx';
import { Button, IconButton } from './Button';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** `drawer` slides in from the left edge at full height; used for mobile navigation. */
  placement?: 'centre' | 'top' | 'drawer';
  size?: 'sm' | 'md';
  hideTitle?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

const placements = {
  centre: 'm-auto max-h-[calc(100dvh-32px)] w-[calc(100vw-32px)] rounded-lg border animate-overlay',
  top: 'mx-auto mt-[12vh] mb-auto max-h-[76dvh] w-[calc(100vw-32px)] rounded-lg border animate-overlay',
  drawer: 'my-0 mr-auto ml-0 h-dvh max-h-dvh w-80 max-w-[calc(100vw-48px)] border-r pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] animate-drawer',
};

/**
 * Built on the native <dialog>, which supplies the focus trap, Escape, the inert background and
 * returning focus to the trigger. Put `data-autofocus` on whatever should receive focus first.
 */
export function Modal({ open, onClose, title, placement = 'centre', size = 'sm', hideTitle = false, children, footer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
      className={cx(
        'overflow-hidden border-line bg-card p-0 text-ink shadow-overlay backdrop:bg-scrim open:flex',
        placements[placement],
        placement !== 'drawer' && (size === 'sm' ? 'max-w-[480px]' : 'max-w-[640px]'),
      )}
    >
      {open && (
        <div className="flex min-h-0 w-full flex-col">
          <header className={cx('flex items-center justify-between gap-4 p-4 pl-6', hideTitle && 'sr-only')}>
            <h2 id={titleId} className="text-heading">
              {title}
            </h2>
            {!hideTitle && <IconButton icon={X} label="Close" size="sm" onClick={onClose} />}
          </header>
          <div className={cx('min-h-0 flex-1 overflow-y-auto', !hideTitle && 'px-6 pb-6')}>{children}</div>
          {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-line p-4">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}

interface ConfirmProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  /** Name the action ("Reset environment"), never just "OK". */
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  children: ReactNode;
}

export function ConfirmDialog({ open, onClose, onConfirm, title, confirmLabel, cancelLabel = 'Cancel', destructive, children }: ConfirmProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button data-autofocus={destructive || undefined} onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            data-autofocus={!destructive || undefined}
            variant={destructive ? 'danger' : 'primary'}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-muted">{children}</div>
    </Modal>
  );
}
