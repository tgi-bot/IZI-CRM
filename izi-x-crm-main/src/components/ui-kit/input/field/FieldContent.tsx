import * as React from 'react';
import type { ComponentProps } from 'react';
import { cn } from '@/src/components';

/**
 * FieldContent component
 * Container for field input/content area
 */
export function FieldContent({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-content"
      className={cn('group/field-content flex flex-1 flex-col gap-1.5 leading-snug', className)}
      {...props}
    />
  );
}
