import type { ComponentType, ReactNode } from 'react';

export interface DataTableFooterCell {
  content: ReactNode;
  className?: string;
  colSpan?: number;
}

export interface DataTableFooterRow {
  cells: DataTableFooterCell[];
  rowClassName?: string;
}

/**
 * Column type for automatic formatting
 */
export type DataTableColumnType =
  | 'text'
  | 'tag'
  | 'boolean'
  | 'datetime'
  | 'number'
  | 'date'
  | 'time'
  | 'currency'
  | 'phone';

/**
 * DataTable column definition
 */
export interface DataTableColumn<T> {
  /** Unique key for the column (supports dot notation like 'user.name') */
  key: string;
  /** Column label (string or ReactNode for custom header) */
  label: string | ReactNode;
  /** Column type for automatic formatting */
  type?: DataTableColumnType;
  /** Fixed width in px or % (e.g., '200px', '20%') */
  width?: string;
  /** Minimum width in px or % (e.g., '180px', '20%') */
  minWidth?: string;
  /** Column alignment */
  align?: 'left' | 'center' | 'right';
  /** Custom render function (overrides automatic formatting) - can return string, number, or ReactNode */
  render?: (value: unknown, row: T) => ReactNode | string | number;
  /** Function to determine if column is visible for this row */
  visible?: (row: T) => boolean;
  /** Sticky column (left or right) */
  sticky?: 'left' | 'right';
  /** Custom className for header */
  headerClassName?: string;
  /** Custom className for cell */
  cellClassName?: string;
}

/**
 * DataTable action type
 */
export type DataTableActionType = 'watch' | 'edit' | 'delete' | 'repeat' | 'more';

/**
 * DataTable action definition
 */
export interface DataTableAction<T> {
  /** Action type */
  type: DataTableActionType;
  /** Action click handler - can be sync or async */
  onClick: (row: T) => void | Promise<void>;
  /** Function to determine if action is visible for this row */
  visible?: (row: T) => boolean;
  /** Custom icon component */
  icon?: ComponentType<{ size?: number; className?: string }>;
  /** Custom label for tooltip/aria-label */
  label?: string;
  /** Customization for delete confirmation dialog */
  confirm?: {
    /** Dialog title */
    title?: string;
    /** Dialog description */
    description?: string;
    /** Confirm button label */
    confirmLabel?: string;
    /** Cancel button label */
    cancelLabel?: string;
    /** Confirm button variant */
    confirmVariant?: 'destructive' | 'default';
  };
  /** Alternative: custom confirmation logic (returns Promise<boolean>) */
  onConfirm?: (row: T) => Promise<boolean>;
}

/**
 * DataTable component props
 */
export interface DataTableProps<T> {
  /** Column definitions */
  columns: DataTableColumn<T>[];
  /** Data rows */
  data: T[];
  /** Loading state */
  loading?: boolean;
  /** Error state */
  error?: Error | null;
  /** Total count of items (for pagination) */
  totalCount: number;
  /** Current page (1-based) */
  page: number;
  /** Page size */
  pageSize: number;
  /** Callback when page changes */
  onPageChange: (page: number) => void;
  /** Callback when page size changes */
  onPageSizeChange: (pageSize: number) => void;
  /** Action definitions */
  actions?: DataTableAction<T>[];
  /** Mode for displaying actions */
  actionsMode?: 'buttons' | 'dropdown' | 'auto';
  /** Threshold for automatic mode (default: 2) */
  actionsDropdownThreshold?: number;
  /** Make actions column sticky (right). Use column.sticky for regular columns */
  actionsColumnSticky?: boolean;
  /** Row click handler */
  onRowClick?: (row: T) => void;
  /** Empty state message */
  emptyMessage?: string;
  /** Empty state title */
  emptyTitle?: string;
  /** Empty state description */
  emptyDescription?: string;
  /** Empty state action */
  emptyAction?: ReactNode;
  /** Loading message */
  loadingMessage?: string;
  /** Error message */
  errorMessage?: string;
  /** Callback to retry loading data on error */
  onRetry?: () => void;
  /** Callback to reload data (always visible reload button) */
  onReload?: () => void;
  /** Page size options */
  pageSizeOptions?: number[];
  /** Hide table header */
  hideHeader?: boolean;
  /** Hide pagination */
  hidePagination?: boolean;
  /** Container className */
  containerClassName?: string;
  /** Table className */
  tableClassName?: string;

  /**
   * Optional footer rows rendered inside <tfoot>.
   * Useful for totals/summaries (e.g., count + sum).
   *
   * NOTE: Footer is rendered for the current visible columns set + optional actions column.
   */
  footerRows?: DataTableFooterRow[];
}
