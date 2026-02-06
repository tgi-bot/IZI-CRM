import { useMemo } from 'react';
import type { ComponentProps } from 'react';
import * as React from 'react';
import { cn } from '@/src/components';

/**
 * FieldError component
 * Displays validation errors for form fields
 * Can render as label (with htmlFor) or div
 */
export function FieldError({
  className,
  children,
  errors,
  htmlFor,
  ...props
}: (ComponentProps<'div'> | ComponentProps<'label'>) & {
  errors?: Array<{ message?: string } | undefined>;
  htmlFor?: string;
}) {
  const content = useMemo(() => {
    if (children) {
      return children;
    }

    if (!errors) {
      return null;
    }

    if (errors?.length === 1 && errors[0]?.message) {
      return errors[0].message;
    }

    return (
      <ul className="ms-4 flex list-disc flex-col gap-1">
        {errors.map((error, index) => error?.message && <li key={index}>{error.message}</li>)}
      </ul>
    );
  }, [children, errors]);

  if (!content) {
    return null;
  }

  if (htmlFor) {
    return (
      <label
        data-slot="field-error"
        htmlFor={htmlFor}
        className={cn('text-destructive text-sm font-normal cursor-pointer', className)}
        {...(props as ComponentProps<'label'>)}
      >
        {content}
      </label>
    );
  }

  return (
    <div
      role="alert"
      data-slot="field-error"
      className={cn('text-destructive text-sm font-normal', className)}
      {...(props as ComponentProps<'div'>)}
    >
      {content}
    </div>
  );
}
