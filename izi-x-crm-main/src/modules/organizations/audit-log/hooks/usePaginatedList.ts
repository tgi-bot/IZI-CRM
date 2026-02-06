import { useState, useEffect, useMemo, startTransition } from 'react';

/**
 * Configuration for extracting data from GraphQL response
 */
export interface PaginatedListDataExtractor<TItem, TQueryData> {
  /**
   * Extract items array from query data
   * @example (data) => data?.auditLogs?.items ?? []
   */
  extractItems: (data: TQueryData | null | undefined) => TItem[];

  /**
   * Extract total count from query data
   * @example (data) => data?.auditLogs?.totalCount ?? 0
   */
  extractTotalCount: (data: TQueryData | null | undefined) => number;
}

/**
 * Query hook function type
 * Should return { data, loading, error } like Apollo Client useQuery
 */
export type QueryHookFunction<TQueryData, TQueryParams> = (params: TQueryParams) => {
  data: TQueryData | null | undefined;
  loading: boolean;
  error: Error | null;
};

/**
 * Parameters for usePaginatedList hook
 */
export interface UsePaginatedListParams<
  TItem,
  TFilters,
  TQueryData,
  TQueryParams extends { filters: TFilters; limit: number; offset: number },
> {
  /** Initial filter values */
  initialFilters: TFilters;

  /** Function to check if filters are active */
  isFiltersActive: (filters: TFilters) => boolean;

  /**
   * Optional function to transform filters before passing to query
   * Useful for cleaning undefined values or transforming structure
   */
  transformFilters?: (filters: TFilters) => TFilters;

  /** Query hook function (e.g., useMockAuditLogsQuery) */
  useQuery: QueryHookFunction<TQueryData, TQueryParams>;

  /** Data extractor configuration */
  dataExtractor: PaginatedListDataExtractor<TItem, TQueryData>;

  /** Default page size @default 50 */
  defaultLimit?: number;

  /**
   * Additional query parameters (besides filters, limit, offset)
   * These will be merged with the standard params
   */
  additionalQueryParams?: Omit<TQueryParams, 'filters' | 'limit' | 'offset'>;
}

/**
 * Return type of usePaginatedList hook
 */
export interface UsePaginatedListReturn<TItem, TFilters> {
  filters: TFilters;
  patchFilters: (patch: Partial<TFilters>) => void;
  resetFilters: () => void;
  hasActiveFilters: boolean;
  graphqlFilters: TFilters;
  items: TItem[];
  loading: boolean;
  error: Error | null;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
}

/**
 * Local (audit-log) hook for paginated lists with filters.
 */
export function usePaginatedList<
  TItem,
  TFilters,
  TQueryData,
  TQueryParams extends { filters: TFilters; limit: number; offset: number },
>(
  params: UsePaginatedListParams<TItem, TFilters, TQueryData, TQueryParams>
): UsePaginatedListReturn<TItem, TFilters> {
  const {
    initialFilters,
    isFiltersActive,
    transformFilters,
    useQuery,
    dataExtractor,
    defaultLimit = 50,
    additionalQueryParams,
  } = params;

  const [filters, setFilters] = useState<TFilters>(initialFilters);
  const [paginationState, setPaginationState] = useState({
    page: 1,
    limit: defaultLimit,
  });

  const graphqlFilters = useMemo(() => {
    return transformFilters ? transformFilters(filters) : filters;
  }, [filters, transformFilters]);

  const hasActiveFilters = useMemo(() => isFiltersActive(filters), [filters, isFiltersActive]);

  useEffect(() => {
    startTransition(() => {
      setPaginationState((p) => ({ ...p, page: 1 }));
    });
  }, [graphqlFilters]);

  const offset = useMemo(
    () => (paginationState.page - 1) * paginationState.limit,
    [paginationState.page, paginationState.limit]
  );

  const queryParams = useMemo(
    () =>
      ({
        filters: graphqlFilters,
        limit: paginationState.limit,
        offset,
        ...additionalQueryParams,
      }) as TQueryParams,
    [graphqlFilters, paginationState.limit, offset, additionalQueryParams]
  );

  const { data, loading, error } = useQuery(queryParams);

  const items = useMemo(() => dataExtractor.extractItems(data), [data, dataExtractor]);
  const totalCount = useMemo(() => dataExtractor.extractTotalCount(data), [data, dataExtractor]);

  const pagination = useMemo(() => {
    const totalPages = Math.ceil(totalCount / paginationState.limit);

    return {
      total: totalCount,
      page: paginationState.page,
      limit: paginationState.limit,
      totalPages,
    };
  }, [totalCount, paginationState.page, paginationState.limit]);

  const patchFilters = (patch: Partial<TFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const resetFilters = () => {
    setFilters({ ...initialFilters });
  };

  const setPage = (page: number) => {
    setPaginationState((p) => ({ ...p, page }));
  };

  const setLimit = (limit: number) => {
    setPaginationState((p) => ({ ...p, limit, page: 1 }));
  };

  return {
    filters,
    patchFilters,
    resetFilters,
    hasActiveFilters,
    graphqlFilters,
    items,
    loading,
    error,
    pagination,
    setPage,
    setLimit,
  };
}
