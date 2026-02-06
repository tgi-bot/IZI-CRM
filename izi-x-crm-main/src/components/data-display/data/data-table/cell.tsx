import React from 'react';
import type { ReactNode } from 'react';
import { Tag } from 'antd';
import type { useIntl } from 'react-intl';
import type { useFormatters } from '@/src/components/formatters';
import type { DataTableColumn } from './types';
import { formatValue } from './utils';

export function renderDataTableCellContent<T>({
  column,
  row,
  value,
  intl,
  formatters,
}: {
  column: DataTableColumn<T>;
  row: T;
  value: unknown;
  intl: ReturnType<typeof useIntl>;
  formatters: ReturnType<typeof useFormatters>;
}): ReactNode {
  if (column.render) {
    const renderResult = column.render(value, row);

    // If render returns a primitive (string/number) and column type is tag/boolean, wrap in Tag
    if (
      (column.type === 'tag' || column.type === 'boolean') &&
      (typeof renderResult === 'string' || typeof renderResult === 'number')
    ) {
      if (column.type === 'boolean') {
        return (
          <Tag color={value ? 'success' : undefined} variant="outlined" className="text-xs">
            {String(renderResult)}
          </Tag>
        );
      }

      return (
        <Tag variant="outlined" className="text-xs">
          {String(renderResult)}
        </Tag>
      );
    }

    // If render returns a primitive for text column, wrap in span
    if (typeof renderResult === 'string' || typeof renderResult === 'number') {
      return <span className="text-sm">{String(renderResult)}</span>;
    }

    return renderResult;
  }

  const formattedValue = formatValue(value, column.type, intl, formatters);

  if (column.type === 'tag') {
    // Handle arrays of tags - render multiple tags
    if (Array.isArray(value)) {
      const tags = value.filter((tag) => tag != null && tag !== '');

      if (tags.length === 0) {
        return <span className="text-sm text-muted-foreground">—</span>;
      }

      return (
        <div className="flex gap-1 flex-wrap">
          {tags.map((tag, idx) => (
            <Tag key={idx} className="text-xs">
              {String(tag)}
            </Tag>
          ))}
        </div>
      );
    }

    // Handle single tag value
    return (
      <Tag variant="outlined" className="text-xs">
        {formattedValue}
      </Tag>
    );
  }

  if (column.type === 'boolean') {
    return (
      <Tag color={value ? 'success' : undefined} variant="outlined" className="text-xs">
        {formattedValue}
      </Tag>
    );
  }

  return <span className="text-sm">{formattedValue}</span>;
}
