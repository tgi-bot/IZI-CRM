/**
 * DataTable - Opinionated UI component for displaying structured data
 *
 * Positioning:
 * - Used for standard tables with automatic formatting
 * - NOT used for complex custom tables (use Table + custom logic)
 * - Knows HOW to display, but not WHY (no business logic)
 *
 * Component boundaries:
 * ✅ Data formatting by type
 * ✅ Column and cell rendering
 * ✅ UX management (buttons vs dropdown)
 * ✅ Basic states (loading, error, empty)
 * ❌ Business logic (roles, statuses, conditions)
 * ❌ Complex customization (use Table directly)
 *
 * Known limitations:
 * - Sticky columns + Dropdown: ensure Table container has overflow-auto
 */

import React from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Table as TableIcon, RefreshCw } from 'lucide-react';
import { cn } from '@/src/components';
import { Button } from '@/src/components';
import { Spin } from 'antd';
import { useIntl } from 'react-intl';
import { useFormatters } from '@/src/components/formatters';
import { EmptyState } from '../../states/empty-state/EmptyState';
import {
  Table,
  TableHeader,
  TableBodyWithStates,
  TableRow,
  TableHead,
  TableCell,
  TablePagination,
  TableFooter,
} from './table';
import { logger } from '@/src/core';
import type { DataTableAction, DataTableColumn, DataTableProps } from './types';
import { getCellValue } from './utils';
import { getAlignClass, getStickyCellClass, getStickyHeaderClass } from './styles';
import { renderDataTableCellContent } from './cell';
import { renderActionsButtons, renderActionsDropdown } from './actions';

export type {
  DataTableAction,
  DataTableActionType,
  DataTableColumn,
  DataTableColumnType,
  DataTableProps,
} from './types';

// (Types + pure helpers extracted into sibling modules: types.ts, utils.ts, styles.ts, cell.tsx, actions.tsx)

/**
 * DataTable component
 * Reusable table component with automatic formatting, pagination, and actions
 */
export function DataTable<T extends object>({
  columns,
  data,
  loading = false,
  error = null,
  totalCount,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  actions = [],
  actionsMode = 'auto',
  actionsDropdownThreshold = 2,
  actionsColumnSticky = false,
  onRowClick,
  emptyMessage,
  emptyTitle,
  emptyDescription,
  emptyAction,
  loadingMessage,
  errorMessage,
  onRetry,
  onReload,
  pageSizeOptions = [20, 50, 100],
  hideHeader = false,
  hidePagination = false,
  containerClassName,
  tableClassName,
  footerRows,
}: DataTableProps<T>): ReactNode {
  const intl = useIntl();
  const formatters = useFormatters();

  // Use localized defaults
  const localizedEmptyMessage = emptyMessage ?? intl.formatMessage({ id: 'dataTable.empty' });
  const localizedLoadingMessage = loadingMessage ?? intl.formatMessage({ id: 'common.loading' });
  const localizedErrorMessage = errorMessage ?? intl.formatMessage({ id: 'dataTable.error' });

  /**
   * Get visible columns for row
   */
  const getVisibleColumns = (row: T): DataTableColumn<T>[] =>
    columns.filter((col) => (col.visible ? col.visible(row) : true));

  /**
   * Get visible actions for row
   */
  const getVisibleActions = (row: T): DataTableAction<T>[] =>
    actions.filter((action) => (action.visible ? action.visible(row) : true));

  const onAction = (action: DataTableAction<T>, row: T) => {
    const result = action.onClick(row);

    if (result && typeof result === 'object' && 'then' in result) {
      void (result as Promise<void>).catch((error) => {
        logger.error(
          'Error in action',
          'DataTable',
          error instanceof Error ? error : new Error(String(error)),
          { action: action.type }
        );
      });
    }
  };

  const hasActions = actions.length > 0;
  const visibleColumns = data.length > 0 ? getVisibleColumns(data[0]!) : columns;
  const footerColumnCount = visibleColumns.length + (hasActions ? 1 : 0);
  const totalPages = totalCount !== undefined ? Math.ceil(totalCount / pageSize) : 0;
  const isEmpty =
    data.length === 0 && !loading && !error && totalCount !== undefined && totalCount === 0;
  // Show pagination if totalCount is defined (even if 0) or if loading (to show current page info)
  const shouldShowPagination = !hidePagination && (totalCount !== undefined || loading);

  return (
    <>
      <div
        className={cn(
          'flex flex-col min-w-0',
          containerClassName?.includes('flex-1') ? 'h-full' : 'space-y-4'
        )}
      >
        <div className="relative flex-1 min-h-0 min-w-0">
          {loading && (
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{ zIndex: 1 }}
            >
              <div className="flex flex-col items-center gap-3">
                <Spin />
                <p className="text-sm text-muted-foreground">
                  {loadingMessage || intl.formatMessage({ id: 'common.loading' })}
                </p>
              </div>
            </div>
          )}
          {isEmpty && (
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{ zIndex: 1 }}
            >
              <EmptyState
                icon={TableIcon}
                title={emptyTitle || intl.formatMessage({ id: 'dataTable.empty' })}
                description={emptyDescription}
                action={emptyAction}
              />
            </div>
          )}

          <Table
            containerClassName={cn(
              containerClassName,
              'h-full',
              containerClassName?.includes('flex-1') && 'min-h-0 min-w-0'
            )}
            className={tableClassName}
          >
            {!hideHeader && (
              <TableHeader>
                <TableRow>
                  {visibleColumns.map((column) => {
                    const style: CSSProperties = {};

                    if (column.width) {
                      style.width = column.width;
                      style.minWidth = column.width;
                      style.maxWidth = column.width;
                    }

                    if (column.minWidth) {
                      style.minWidth = column.minWidth;
                    }

                    return (
                      <TableHead
                        key={column.key}
                        className={cn(
                          'text-start',
                          getStickyHeaderClass(column.sticky),
                          column.headerClassName
                        )}
                        style={{ ...style, zIndex: 1 }}
                      >
                        {typeof column.label === 'string' ? column.label : column.label}
                      </TableHead>
                    );
                  })}
                  {hasActions && (
                    <TableHead
                      className={cn(
                        'text-right',
                        actionsColumnSticky && 'sticky right-0',
                        actionsColumnSticky &&
                          'shadow-[-4px_0_4px_-2px_rgba(0,0,0,0.05),inset_1px_0_0_0_hsl(var(--border))]'
                      )}
                      style={{
                        width: '120px',
                        minWidth: '120px',
                        zIndex: '1',
                      }}
                    >
                      {intl.formatMessage({ id: 'dataTable.actions.action' })}
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
            )}
            <TableBodyWithStates
              colSpan={visibleColumns.length + (hasActions ? 1 : 0)}
              loading={false}
              error={error}
              empty={false}
              loadingMessage={localizedLoadingMessage}
              errorMessage={localizedErrorMessage}
              emptyMessage={localizedEmptyMessage}
              emptyTitle={emptyTitle}
              emptyDescription={emptyDescription}
              emptyAction={emptyAction}
              onRetry={onRetry}
            >
              {data.map((row, index) => {
                const rowVisibleColumns = getVisibleColumns(row);
                const rowVisibleActions = getVisibleActions(row);

                const shouldUseDropdown =
                  actionsMode === 'dropdown' ||
                  (actionsMode === 'auto' && rowVisibleActions.length > actionsDropdownThreshold);

                return (
                  <TableRow
                    key={index}
                    onClick={
                      onRowClick
                        ? (): void => {
                            onRowClick(row);
                          }
                        : undefined
                    }
                    className={onRowClick ? 'cursor-pointer' : ''}
                  >
                    {rowVisibleColumns.map((column) => {
                      const value = getCellValue(row, column.key);
                      const style: CSSProperties = {};

                      if (column.width) {
                        style.width = column.width;
                        style.minWidth = column.width;
                        style.maxWidth = column.width;
                      }

                      if (column.minWidth) {
                        style.minWidth = column.minWidth;
                      }

                      return (
                        <TableCell
                          key={column.key}
                          className={cn(
                            getAlignClass(column.align),
                            getStickyCellClass(column.sticky),
                            column.cellClassName
                          )}
                          style={style}
                        >
                          {renderDataTableCellContent({ column, row, value, intl, formatters })}
                        </TableCell>
                      );
                    })}
                    {hasActions && (
                      <TableCell
                        className={cn(
                          'text-right',
                          actionsColumnSticky && 'sticky right-0',
                          actionsColumnSticky &&
                            'shadow-[-4px_0_4px_-2px_rgba(0,0,0,0.05),inset_1px_0_0_0_hsl(var(--border))]'
                        )}
                      >
                        {shouldUseDropdown
                          ? renderActionsDropdown({
                              row,
                              visibleActions: rowVisibleActions,
                              intl,
                              onAction,
                            })
                          : renderActionsButtons({
                              row,
                              visibleActions: rowVisibleActions,
                              onAction,
                            })}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBodyWithStates>

            {!!footerRows?.length && (
              <TableFooter>
                {footerRows.map((footerRow, footerRowIndex) => {
                  const cells: ReactNode[] = [];
                  let colIndex = 0;

                  for (const [cellIndex, cell] of footerRow.cells.entries()) {
                    if (colIndex >= footerColumnCount) break;

                    const span = Math.max(
                      1,
                      Math.min(cell.colSpan ?? 1, footerColumnCount - colIndex)
                    );

                    cells.push(
                      <TableCell
                        key={`${footerRowIndex}-${cellIndex}`}
                        colSpan={span}
                        className={cell.className}
                      >
                        {cell.content}
                      </TableCell>
                    );
                    colIndex += span;
                  }

                  // Fill remaining columns to keep layout stable

                  while (colIndex < footerColumnCount) {
                    cells.push(
                      <TableCell key={`${footerRowIndex}-pad-${colIndex}`} colSpan={1}>
                        {null}
                      </TableCell>
                    );
                    colIndex += 1;
                  }

                  return (
                    <TableRow key={footerRowIndex} className={footerRow.rowClassName}>
                      {cells}
                    </TableRow>
                  );
                })}
              </TableFooter>
            )}
          </Table>
        </div>

        {(shouldShowPagination || onReload) && (
          <div className="flex items-center justify-between gap-4">
            {onReload && (
              <Button
                variant="outline"
                size="sm"
                onClick={onReload}
                disabled={loading}
                className="gap-2"
              >
                <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
                {intl.formatMessage({ id: 'dataTable.reload' })}
              </Button>
            )}
            {shouldShowPagination && (
              <div className={cn('flex-1', !onReload && 'flex justify-center')}>
                <TablePagination
                  page={page}
                  totalPages={totalPages || 1}
                  total={totalCount}
                  onPageChange={onPageChange}
                  pageSize={pageSize}
                  onPageSizeChange={(newPageSize) => {
                    onPageSizeChange(newPageSize);
                    onPageChange(1);
                  }}
                  pageSizeOptions={pageSizeOptions}
                />
              </div>
            )}
            {onReload && !shouldShowPagination && <div className="flex-1" />}
          </div>
        )}
      </div>
    </>
  );
}
