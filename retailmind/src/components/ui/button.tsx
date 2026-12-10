import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Check, Loader2 } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn.ts';

// Hover/press use CSS transitions (150ms) per the motion spec: cheap and interruptible.
const buttonVariants = cva(
  'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[var(--ease-out)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-50 active:translate-y-px [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-brand text-white shadow-[var(--shadow-card)] hover:bg-brand-600 hover:shadow-[var(--shadow-raised)] hover:-translate-y-px',
        /** Electric lime with midnight text: the signature call to action, mainly on dark surfaces. */
        accent: 'bg-accent text-ink font-semibold hover:bg-accent-600 hover:-translate-y-px hover:shadow-[0_8px_24px_-8px_rgb(197_243_106/0.45)]',
        /** Outline button for midnight and deep-teal surfaces. */
        'ghost-dark': 'border border-white/20 text-white hover:border-white/40 hover:bg-white/5',
        dark: 'bg-ink text-white hover:bg-ink-800 hover:-translate-y-px hover:shadow-[var(--shadow-raised)]',
        secondary: 'border border-line bg-surface text-ink shadow-[var(--shadow-card)] hover:border-line-strong hover:bg-canvas',
        ghost: 'text-ink hover:bg-ink/5',
        subtle: 'bg-soft text-brand hover:bg-[#d6e5e3]',
        danger: 'bg-error text-white hover:bg-error-ink',
        link: 'text-brand underline-offset-4 hover:underline px-0 h-auto',
      },
      size: {
        sm: 'h-8 px-3 text-[13px]',
        md: 'h-9 px-4 text-sm',
        lg: 'h-11 px-5 text-[15px]',
        icon: 'size-9',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  /** Shows a check for a moment after a confirmed success. */
  success?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild, loading, success, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    if (asChild) {
      return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props}>{children}</Comp>;
    }
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? <Loader2 className="animate-spin" aria-hidden /> : success ? <Check aria-hidden /> : null}
        {children}
      </button>
    );
  },
);
Button.displayName = 'Button';

export { buttonVariants };
