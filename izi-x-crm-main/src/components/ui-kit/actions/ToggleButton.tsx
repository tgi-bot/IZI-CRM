import React, { forwardRef, useState } from 'react';
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/src/components';

export interface ToggleButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onClick' | 'onPressedChange'
> {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  icon?: LucideIcon;
  children?: ReactNode;
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

const sizeClasses = {
  default: 'h-10 px-4 py-2 rounded-xl',
  sm: 'h-9 px-3 rounded-xl',
  lg: 'h-11 px-8 rounded-xl',
  icon: 'h-10 w-10 rounded-xl',
};

const ToggleButton = forwardRef<HTMLButtonElement, ToggleButtonProps>(
  (
    {
      className,
      pressed,
      defaultPressed = false,
      onPressedChange,
      icon: Icon,
      children,
      onClick,
      size = 'default',
      disabled,
      ...props
    },
    ref
  ) => {
    const [internalPressed, setInternalPressed] = useState(defaultPressed);
    const isControlled = pressed !== undefined;
    const isPressed = isControlled ? pressed : internalPressed;

    const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
      if (disabled) return;

      if (!isControlled) {
        setInternalPressed(!internalPressed);
      }

      onPressedChange?.(!isPressed);
      onClick?.(e);
    };

    return (
      <button
        ref={ref}
        type="button"
        onClick={handleClick}
        disabled={disabled}
        data-state={isPressed ? 'on' : 'off'}
        aria-pressed={isPressed}
        className={cn(
          'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold',
          'ring-offset-background transition-all duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'cursor-pointer',
          sizeClasses[size],
          'border',
          isPressed
            ? 'bg-brand text-black border-brand hover:bg-brand-hover shadow-lg shadow-[0_0_20px_rgba(199,247,66,0.2)] dark:shadow-[0_0_20px_rgba(199,247,66,0.2)]'
            : 'bg-background border-border text-foreground hover:bg-accent hover:text-accent-foreground',
          className
        )}
        {...props}
      >
        {Icon && <Icon size={16} className="pointer-events-none shrink-0" />}
        {children}
      </button>
    );
  }
);

ToggleButton.displayName = 'ToggleButton';

export { ToggleButton };
