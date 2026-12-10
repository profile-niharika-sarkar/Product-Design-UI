import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn.ts';
import { duration, ease, t } from '@/motion/tokens.ts';
import { Button } from './button.tsx';

/**
 * Modal and Drawer share Radix Dialog for focus trapping, Escape to close,
 * scroll locking and focus return; Framer Motion handles enter/exit.
 */
interface OverlayProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

function Backdrop() {
  return (
    <DialogPrimitive.Overlay asChild forceMount>
      <motion.div
        className="fixed inset-0 z-50 bg-ink/30 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: duration.modal, ease: ease.out }}
      />
    </DialogPrimitive.Overlay>
  );
}

export function Modal({ open, onOpenChange, title, description, children, footer, className }: OverlayProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <Backdrop />
            <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
              <DialogPrimitive.Content asChild forceMount aria-describedby={description ? undefined : undefined}>
                <motion.div
                  className={cn('relative w-full max-w-lg rounded-[var(--radius-xl)] border border-line bg-surface shadow-[var(--shadow-overlay)]', className)}
                  initial={{ opacity: 0, scale: 0.97, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98, y: 4, transition: { duration: duration.dropdown, ease: ease.in } }}
                  transition={t.modal}
                >
                  <div className="flex items-start justify-between gap-4 px-6 pt-5">
                    <div>
                      <DialogPrimitive.Title className="font-display text-lg font-semibold">{title}</DialogPrimitive.Title>
                      {description ? (
                        <DialogPrimitive.Description className="mt-1 text-sm text-muted">{description}</DialogPrimitive.Description>
                      ) : (
                        <DialogPrimitive.Description className="sr-only">Dialog</DialogPrimitive.Description>
                      )}
                    </div>
                    <DialogPrimitive.Close asChild>
                      <Button variant="ghost" size="icon-sm" aria-label="Close">
                        <X />
                      </Button>
                    </DialogPrimitive.Close>
                  </div>
                  <div className="px-6 py-4">{children}</div>
                  {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
                </motion.div>
              </DialogPrimitive.Content>
            </div>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

export function Drawer({ open, onOpenChange, title, description, children, footer, className }: OverlayProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <Backdrop />
            <DialogPrimitive.Content asChild forceMount>
              <motion.aside
                className={cn(
                  'fixed inset-y-0 right-0 z-50 flex w-full max-w-[560px] flex-col border-l border-line bg-surface shadow-[var(--shadow-overlay)]',
                  className,
                )}
                initial={{ x: '100%', opacity: 0.6 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: '100%', opacity: 0.6, transition: { duration: duration.modal, ease: ease.in } }}
                transition={{ duration: duration.page, ease: ease.out }}
              >
                <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
                  <div className="min-w-0">
                    <DialogPrimitive.Title className="font-display text-lg font-semibold">{title}</DialogPrimitive.Title>
                    {description ? (
                      <DialogPrimitive.Description asChild>
                        <div className="mt-0.5 text-sm text-muted">{description}</div>
                      </DialogPrimitive.Description>
                    ) : (
                      <DialogPrimitive.Description className="sr-only">Details panel</DialogPrimitive.Description>
                    )}
                  </div>
                  <DialogPrimitive.Close asChild>
                    <Button variant="ghost" size="icon-sm" aria-label="Close panel">
                      <X />
                    </Button>
                  </DialogPrimitive.Close>
                </div>
                <div className="scrollbar-thin flex-1 overflow-y-auto px-6 py-5">{children}</div>
                {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
              </motion.aside>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  loading,
  tone = 'primary',
  children,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  loading?: boolean;
  tone?: 'primary' | 'danger';
  children?: ReactNode;
}) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}
