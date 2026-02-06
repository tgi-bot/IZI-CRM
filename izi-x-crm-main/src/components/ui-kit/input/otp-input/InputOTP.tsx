import React, { createContext, forwardRef, useContext } from 'react';
import type { ComponentPropsWithoutRef, ComponentRef, ReactNode } from 'react';
import { OTPInput, OTPInputContext } from 'input-otp';
import { Minus } from 'lucide-react';
import { cn } from '@/src/components';

const InputOTPInvalidContext = createContext<boolean>(false);

export interface InputOTPProps {
  maxLength: number;
  value?: string;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  disabled?: boolean;
  pattern?: string;
  textAlign?: 'center' | 'left' | 'right';
  className?: string;
  containerClassName?: string;
  isInvalid?: boolean;
  children: ReactNode;
}

const InputOTP = forwardRef<ComponentRef<typeof OTPInput>, InputOTPProps>(
  ({ className, containerClassName, isInvalid = false, ...props }, ref) => (
    <InputOTPInvalidContext.Provider value={isInvalid}>
      <OTPInput
        ref={ref}
        containerClassName={cn(
          'flex items-center gap-2 has-[:disabled]:opacity-50',
          containerClassName
        )}
        className={cn('disabled:cursor-not-allowed', className)}
        {...props}
      />
    </InputOTPInvalidContext.Provider>
  )
);

InputOTP.displayName = 'InputOTP';

const InputOTPGroup = forwardRef<ComponentRef<'div'>, ComponentPropsWithoutRef<'div'>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex items-center', className)} {...props} />
  )
);

InputOTPGroup.displayName = 'InputOTPGroup';

const InputOTPSlot = forwardRef<
  ComponentRef<'div'>,
  ComponentPropsWithoutRef<'div'> & { index: number }
>(({ index, className, ...props }, ref) => {
  const inputOTPContext = useContext(OTPInputContext);
  const { char, hasFakeCaret, isActive } = inputOTPContext.slots[index] ?? {};
  const isInvalid = useContext(InputOTPInvalidContext);

  return (
    <div
      ref={ref}
      className={cn(
        'relative flex h-10 w-10 items-center justify-center border-y border-e border-input text-sm transition-all first:rounded-s-xl first:border-s last:rounded-e-xl',
        isActive && 'ring-2 ring-ring ring-offset-background',
        isInvalid && 'border-destructive',
        isActive && isInvalid && 'ring-destructive',
        className
      )}
      {...props}
    >
      {char}
      {hasFakeCaret && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="h-4 w-px animate-caret-blink bg-foreground duration-1000" />
        </div>
      )}
    </div>
  );
});

InputOTPSlot.displayName = 'InputOTPSlot';

const InputOTPSeparator = forwardRef<ComponentRef<'div'>, ComponentPropsWithoutRef<'div'>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} role="separator" className={cn('flex items-center', className)} {...props}>
      <Minus className="h-4 w-4 text-muted-foreground" />
    </div>
  )
);

InputOTPSeparator.displayName = 'InputOTPSeparator';

export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator };
