import { AnimatePresence, motion } from 'framer-motion';
import { AlertOctagon, AlertTriangle, BellOff, CheckCircle2, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button.tsx';
import { Drawer } from '@/components/ui/overlay.tsx';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states.tsx';
import { useMarkAllNotifications, useMarkNotification, useNotifications } from '@/data/queries.ts';
import { fmt } from '@/domain/format.ts';
import type { Severity } from '@/domain/types.ts';
import { cn } from '@/lib/cn.ts';
import { t } from '@/motion/tokens.ts';

export const SEVERITY_META: Record<Severity, { icon: typeof Info; label: string; className: string }> = {
  critical: { icon: AlertOctagon, label: 'Critical', className: 'bg-error-soft text-error' },
  warning: { icon: AlertTriangle, label: 'Warning', className: 'bg-warning-soft text-warning' },
  success: { icon: CheckCircle2, label: 'Success', className: 'bg-success-soft text-brand' },
  info: { icon: Info, label: 'Information', className: 'bg-info-soft text-info' },
};

export function NotificationPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const q = useNotifications();
  const mark = useMarkNotification();
  const markAll = useMarkAllNotifications();
  const navigate = useNavigate();
  const unread = q.data?.filter((n) => !n.readAt).length ?? 0;

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      className="max-w-[440px]"
      title="Notifications"
      description={unread ? `${unread} unread` : 'You’re all caught up'}
      footer={
        <Button variant="secondary" size="sm" disabled={!unread} loading={markAll.isPending} onClick={() => markAll.mutate()}>
          Mark all as read
        </Button>
      }
    >
      {q.isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : q.error ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data?.length ? (
        <EmptyState icon={BellOff} title="No notifications" description="Alerts about stock, deliveries and reports will appear here." />
      ) : (
        <ul className="-mx-2 flex flex-col gap-1.5">
          <AnimatePresence initial={false}>
            {q.data.map((n) => {
              const meta = SEVERITY_META[n.severity];
              const isUnread = !n.readAt;
              return (
                <motion.li
                  key={n.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={t.card}
                  className={cn(
                    'relative flex gap-3 rounded-[var(--radius-lg)] p-3 transition-colors duration-200',
                    isUnread ? 'bg-soft/60' : 'hover:bg-canvas',
                  )}
                >
                  <span className={cn('grid size-8 shrink-0 place-items-center rounded-full', meta.className)}>
                    <meta.icon className="size-4" aria-hidden />
                    <span className="sr-only">{meta.label}</span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <p className={cn('flex-1 text-sm', isUnread ? 'font-semibold text-ink' : 'font-medium text-ink/80')}>{n.title}</p>
                      <AnimatePresence>
                        {isUnread && (
                          <motion.span
                            className="mt-1.5 size-2 shrink-0 rounded-full bg-brand"
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            transition={t.card}
                            aria-label="Unread"
                          />
                        )}
                      </AnimatePresence>
                    </div>
                    <p className="mt-0.5 text-[13px] text-muted">{n.body}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                      <time className="text-muted" dateTime={n.createdAt}>
                        {fmt.relative(n.createdAt)}
                      </time>
                      {n.href && (
                        <button
                          className="font-medium text-brand hover:underline"
                          onClick={() => {
                            if (isUnread) mark.mutate({ id: n.id, read: true });
                            onOpenChange(false);
                            navigate(n.href!);
                          }}
                        >
                          {n.actionLabel ?? 'Open'}
                        </button>
                      )}
                      <button className="text-muted hover:text-ink hover:underline" onClick={() => mark.mutate({ id: n.id, read: isUnread })}>
                        Mark as {isUnread ? 'read' : 'unread'}
                      </button>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </Drawer>
  );
}
