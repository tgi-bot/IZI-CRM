import React, { forwardRef } from 'react';
import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@/src/components';

export const Table = forwardRef<
  HTMLTableElement,
  HTMLAttributes<HTMLTableElement> & { containerClassName?: string }
>(({ className, containerClassName, ...props }, ref) => (
  <div
    className={cn(
      'relative w-full min-w-0 overflow-x-auto overflow-y-auto bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border rounded-[12px] shadow-sm',
      containerClassName
    )}
  >
    <table
      ref={ref}
      className={cn('min-w-full w-max caption-bottom text-sm border-collapse', className)}
      {...props}
    />
  </div>
));

Table.displayName = 'Table';

export const TableHeader = forwardRef<
  HTMLTableSectionElement,
  HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn(
      'bg-gray-50 dark:bg-[#1A1A1A] border-b border-gray-100 dark:border-dark-border',
      className
    )}
    {...props}
  />
));

TableHeader.displayName = 'TableHeader';

export const TableBody = forwardRef<
  HTMLTableSectionElement,
  HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn('divide-y divide-gray-100 dark:divide-dark-border', className)}
    {...props}
  />
));

TableBody.displayName = 'TableBody';

export const TableFooter = forwardRef<
  HTMLTableSectionElement,
  HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={cn('border-t bg-muted/50 font-medium [&>tr]:last:border-b-0', className)}
    {...props}
  />
));

TableFooter.displayName = 'TableFooter';

export const TableRow = forwardRef<HTMLTableRowElement, HTMLAttributes<HTMLTableRowElement>>(
  ({ className, ...props }, ref) => (
    <tr
      ref={ref}
      className={cn('group hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors', className)}
      {...props}
    />
  )
);

TableRow.displayName = 'TableRow';

export const TableHead = forwardRef<HTMLTableCellElement, ThHTMLAttributes<HTMLTableCellElement>>(
  ({ className, style, ...props }, ref) => (
    <th
      ref={ref}
      className={cn(
        'px-6 py-5 text-start align-middle text-[13px] font-bold tracking-tight text-gray-500 dark:text-dark-muted sticky top-0 bg-gray-50 dark:bg-[#1A1A1A] [&:has([role=checkbox])]:pr-0',
        className
      )}
      style={style}
      {...props}
    />
  )
);

TableHead.displayName = 'TableHead';

export const TableCell = forwardRef<HTMLTableCellElement, TdHTMLAttributes<HTMLTableCellElement>>(
  ({ className, ...props }, ref) => {
    const classNameStr = typeof className === 'string' ? className : '';
    const hasStickyColumn =
      classNameStr.includes('sticky left-') || classNameStr.includes('sticky right-');

    return (
      <td
        ref={ref}
        className={cn(
          'px-6 py-5 align-middle [&:has([role=checkbox])]:pr-0 [overflow-wrap:anywhere]',
          hasStickyColumn && 'group transition-colors',
          className
        )}
        {...props}
      />
    );
  }
);

TableCell.displayName = 'TableCell';

export const TableCaption = forwardRef<
  HTMLTableCaptionElement,
  HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption ref={ref} className={cn('mt-4 text-sm text-muted-foreground', className)} {...props} />
));

TableCaption.displayName = 'TableCaption';
