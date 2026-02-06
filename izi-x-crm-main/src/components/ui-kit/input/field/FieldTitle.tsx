import * as React from 'react';
import type { ComponentProps } from 'react';
import { cn } from '@/src/components';

/**
 * FieldTitle component
 * Title/label variant for fields (non-interactive)
 */
export function FieldTitle({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-label"
      className={cn(
        'flex w-fit items-center gap-2 text-sm font-medium leading-snug group-data-[disabled=true]/field:opacity-50',
        className
      )}
      {...props}
    />
  );
}
