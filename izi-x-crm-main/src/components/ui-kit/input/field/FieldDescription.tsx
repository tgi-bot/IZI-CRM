import * as React from 'react';
import type { ComponentProps } from 'react';
import { cn } from '@/src/components';

/**
 * FieldDescription component
 * Description/help text for form fields
 * Can render as label (with htmlFor) or paragraph
 */
export function FieldDescription({
  className,
  htmlFor,
  ...props
}: (ComponentProps<'p'> | ComponentProps<'label'>) & { htmlFor?: string }) {
  if (htmlFor) {
    return (
      <label
        data-slot="field-description"
        htmlFor={htmlFor}
        className={cn(
          'text-muted-foreground text-sm font-normal leading-normal group-has-[[data-orientation=horizontal]]/field:text-balance',
          'nth-last-2:-mt-1 last:mt-0 [[data-variant=legend]+&]:-mt-1.5',
          '[&>a:hover]:text-primary [&>a]:underline [&>a]:underline-offset-4',
          'cursor-pointer',
          className
        )}
        {...(props as ComponentProps<'label'>)}
      />
    );
  }

  return (
    <p
      data-slot="field-description"
      className={cn(
        'text-muted-foreground text-sm font-normal leading-normal group-has-[[data-orientation=horizontal]]/field:text-balance',
        'nth-last-2:-mt-1 last:mt-0 [[data-variant=legend]+&]:-mt-1.5',
        '[&>a:hover]:text-primary [&>a]:underline [&>a]:underline-offset-4',
        className
      )}
      {...(props as ComponentProps<'p'>)}
    />
  );
}
