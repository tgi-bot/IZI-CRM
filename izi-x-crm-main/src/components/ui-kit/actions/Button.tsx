import React, { forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/src/components';
import { useIntl } from 'react-intl';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline: 'border border-input bg-background hover:bg-accent hover:text-accent-foreground',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 hover:underline',
        brand:
          'bg-brand text-black hover:bg-brand-hover shadow-lg shadow-[0_0_20px_rgba(199,247,66,0.2)] dark:shadow-[0_0_20px_rgba(199,247,66,0.2)]',
        amber: 'border border-amber-500 bg-amber-500/10 text-amber-400',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 rounded-xl px-3',
        lg: 'h-11 rounded-xl px-8',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  active?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, asChild = false, loading, active, children, disabled, ...props },
    ref
  ) => {
    const intl = useIntl();

    if (asChild) {
      return (
        <Slot className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props}>
          {children}
        </Slot>
      );
    }

    const renderContent = () => {
      if (loading) {
        return (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {intl.formatMessage({ id: 'common.loading' })}
          </>
        );
      }

      return children;
    };

    // Условная логика для amber варианта с active состоянием
    const getAmberClasses = () => {
      if (variant !== 'amber') return '';

      return active
        ? 'border-amber-500 bg-amber-500/10 text-amber-400 shadow-lg shadow-amber-600/10'
        : 'bg-secondary border-border text-muted-foreground hover:border-muted-foreground';
    };

    return (
      <button
        className={cn(
          buttonVariants({ variant, size }),
          variant === 'amber' && getAmberClasses(),
          className
        )}
        ref={ref}
        disabled={loading || disabled}
        {...props}
      >
        {renderContent()}
      </button>
    );
  }
);

Button.displayName = 'Button';

export { Button, buttonVariants };
