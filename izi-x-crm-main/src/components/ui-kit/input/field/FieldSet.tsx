import * as React from 'react';
import type { ComponentProps } from 'react';
import { cn } from '@/src/components';

/**
 * FieldSet component
 * Wrapper for grouping related form fields
 */
export function FieldSet({ className, ...props }: ComponentProps<'fieldset'>) {
  return (
    <fieldset data-slot="field-set" className={cn('flex flex-col gap-3', className)} {...props} />
  );
}
