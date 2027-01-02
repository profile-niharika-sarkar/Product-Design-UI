import type { LucideIcon } from 'lucide-react';
import { LoaderCircle } from 'lucide-react';
import type { ButtonHTMLAttributes, Ref } from 'react';
import { Link, type LinkProps } from 'react-router';
import { cx } from '@/utils/cx';
import { Tooltip } from './Tooltip';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface StyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconEnd?: LucideIcon;
}

const variants: Record<ButtonVariant, string> = {
  primary: 'glowing bg-accent bg-linear-to-r from-brand-from to-brand-to text-accent-ink enabled-hover:from-brand-to enabled-hover:to-accent-hover',
  secondary: 'border border-control bg-raised text-ink enabled-hover:border-muted enabled-hover:bg-line',
  ghost: 'text-muted enabled-hover:bg-raised enabled-hover:text-ink',
  danger: 'bg-danger text-danger-ink enabled-hover:bg-danger-hover',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-3',
  md: 'h-10 gap-2 px-4',
  lg: 'h-12 gap-2 px-6 text-reading',
};

const base =
  'pressable tap-target inline-flex shrink-0 items-center justify-center rounded-md font-semibold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 cramped:h-auto cramped:min-h-11 cramped:max-w-full cramped:py-2 cramped:whitespace-normal';

const classes = (variant: ButtonVariant, size: ButtonSize, className?: string) =>
  cx(base, variants[variant], sizes[size], className);

export interface ButtonProps extends StyleProps, ButtonHTMLAttributes<HTMLButtonElement> {
  /** Shows a spinner and blocks repeat clicks while keeping the label and keyboard focus. */
  loading?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  iconEnd: IconEnd,
  loading = false,
  className,
  children,
  onClick,
  type = 'button',
  ...rest
}: ButtonProps) {
  const Leading = loading ? LoaderCircle : Icon;
  return (
    <button
      type={type}
      className={classes(variant, size, className)}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      onClick={loading ? (event) => event.preventDefault() : onClick}
      {...rest}
    >
      {Leading && <Leading aria-hidden size={16} className={loading ? 'animate-spin' : undefined} />}
      {children}
      {IconEnd && <IconEnd aria-hidden size={16} className="go" />}
    </button>
  );
}

/** Looks like a button, behaves like a link. Use it whenever the result is a new page. */
export function ButtonLink({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  iconEnd: IconEnd,
  className,
  children,
  ...rest
}: StyleProps & LinkProps) {
  return (
    <Link className={classes(variant, size, className as string)} {...rest}>
      {Icon && <Icon aria-hidden size={16} />}
      {children}
      {IconEnd && <IconEnd aria-hidden size={16} className="go" />}
    </Link>
  );
}

interface IconButtonProps extends Omit<ButtonProps, 'icon' | 'iconEnd' | 'children' | 'loading'> {
  icon: LucideIcon;
  /** Required: it is the accessible name and the tooltip. */
  label: string;
}

export function IconButton({
  icon: Icon,
  label,
  variant = 'ghost',
  size = 'md',
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  const square = { sm: 'size-8', md: 'size-10', lg: 'size-12' }[size];
  return (
    <Tooltip label={label}>
      <button type={type} aria-label={label} className={cx(base, variants[variant], square, className)} {...rest}>
        <Icon aria-hidden size={size === 'sm' ? 16 : 20} />
      </button>
    </Tooltip>
  );
}
