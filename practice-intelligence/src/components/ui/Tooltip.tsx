import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cx } from '@/utils/cx';

interface TooltipProps {
  label: string;
  side?: 'bottom' | 'right';
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * A visual label for icon-only controls, on hover and keyboard focus. It is hidden from screen
 * readers because the control inside must already carry the same name.
 */
export function Tooltip({ label, side = 'bottom', disabled = false, className, children }: TooltipProps) {
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!point) return;
    const hide = () => setPoint(null);
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && hide();
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', hide, true);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', hide, true);
    };
  }, [point]);

  const show = (element: HTMLElement) => {
    const box = element.getBoundingClientRect();
    const half = label.length * 3.5 + 12;
    setPoint(
      side === 'right'
        ? { x: box.right + 8, y: box.top + box.height / 2 }
        : { x: Math.min(Math.max(box.left + box.width / 2, half), window.innerWidth - half), y: box.bottom + 8 },
    );
  };

  return (
    <span
      className={cx('inline-flex', className)}
      onPointerEnter={(event) => event.pointerType === 'mouse' && show(event.currentTarget)}
      onPointerLeave={() => setPoint(null)}
      onPointerDown={() => setPoint(null)}
      onFocus={(event) => event.target.matches(':focus-visible') && show(event.currentTarget)}
      onBlur={() => setPoint(null)}
    >
      {children}
      {point &&
        !disabled &&
        createPortal(
          <span
            aria-hidden
            data-tooltip
            style={{ left: point.x, top: point.y }}
            className={cx(
              'pointer-events-none fixed z-50 rounded-sm border border-line bg-raised px-2 py-1 text-caption font-medium whitespace-nowrap text-ink shadow-overlay',
              side === 'right' ? '-translate-y-1/2' : '-translate-x-1/2',
            )}
          >
            {label}
          </span>,
          document.body,
        )}
    </span>
  );
}
