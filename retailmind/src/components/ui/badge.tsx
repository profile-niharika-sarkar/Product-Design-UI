import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn.ts';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors duration-200 [&_svg]:size-3',
  {
    variants: {
      tone: {
        neutral: 'border-line bg-canvas text-muted',
        brand: 'border-transparent bg-soft text-brand',
        success: 'border-transparent bg-success-soft text-[#1d6b4c]',
        warning: 'border-transparent bg-warning-soft text-[#8a5a12]',
        error: 'border-transparent bg-error-soft text-[#a33434]',
        info: 'border-transparent bg-info-soft text-[#2a62a6]',
        dark: 'border-transparent bg-ink text-white',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>['tone']>;

export function Badge({ className, tone, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
