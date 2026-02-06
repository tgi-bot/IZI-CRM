import * as React from 'react';
import type { ComponentPropsWithoutRef } from 'react';
import * as LabelPrimitive from '@radix-ui/react-label';
import { cn } from '@/src/components';

/**
 * FieldLabel component
 * Label for form fields with accessibility support
 */
export function FieldLabel({
  className,
  ...props
}: ComponentPropsWithoutRef<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="field-label"
      className={cn(
        'text-sm font-semibold leading-normal peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
        'text-foreground/90 dark:text-foreground/80',
        'group/field-label peer/field-label flex w-fit gap-2 leading-snug group-data-[disabled=true]/field:opacity-50',
        'has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col has-[>[data-slot=field]]:rounded-md has-[>[data-slot=field]]:border [&>[data-slot=field]]:p-4',
        'has-data-[state=checked]:bg-primary/5 has-data-[state=checked]:border-primary dark:has-data-[state=checked]:bg-primary/10',
        'cursor-pointer',
        className
      )}
      {...props}
    />
  );
}

FieldLabel.displayName = LabelPrimitive.Root.displayName;
