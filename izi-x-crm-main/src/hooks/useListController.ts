import { useEffect, useRef, useState, type SetStateAction } from 'react';

export type ListController<TFilters extends Record<string, unknown>> = {
  // filters
  filters: TFilters;
  setFilters: (next: SetStateAction<TFilters>) => void;
  patchFilters: (patch: Partial<TFilters>) => void;
  setFilter: <K extends keyof TFilters>(key: K, value: TFilters[K]) => void;
  resetFilters: () => void;

  // pagination
  page: number;
  pageSize: number;
  offset: number;
  setPage: (p: number) => void;
  setPageSize: (n: number) => void;
  resetPage: () => void;

  // post-fetch guard
  clampPageToTotal: (args: { totalCount: number; loading?: boolean }) => void;
};

type EmptyFilters = Record<string, never>;

type UseListControllerWithFilters<TFilters extends Record<string, unknown>> = {
  defaults: TFilters;
  makeKey: (filters: TFilters) => string;
  defaultPageSize?: number;
  defaultPage?: number;
  resetPageOnKeyChange?: boolean; // default true
};

type UseListControllerEmpty = {
  makeKey: () => string;
  defaultPageSize?: number;
  defaultPage?: number;
  resetPageOnKeyChange?: boolean; // default true
};

export function useListController(opts: UseListControllerEmpty): ListController<EmptyFilters>;
export function useListController<TFilters extends Record<string, unknown>>(
  opts: UseListControllerWithFilters<TFilters>
): ListController<TFilters>;
export function useListController<TFilters extends Record<string, unknown>>(
  opts: UseListControllerWithFilters<TFilters> | UseListControllerEmpty
): ListController<TFilters | EmptyFilters> {
  const defaultPageSize = opts.defaultPageSize ?? 50;
  const defaultPage = opts.defaultPage ?? 1;
  const resetPageOnKeyChange = opts.resetPageOnKeyChange ?? true;

  const isWithFilters = 'defaults' in opts;
  const defaults = (isWithFilters ? opts.defaults : ({} as EmptyFilters)) as
    | TFilters
    | EmptyFilters;

  const makeKey = (
    isWithFilters
      ? (opts as UseListControllerWithFilters<TFilters>).makeKey
      : () => (opts as UseListControllerEmpty).makeKey()
  ) as (filters: TFilters | EmptyFilters) => string;

  // defaults are "initial only" by contract
  const defaultsRef = useRef(defaults);
  const makeKeyRef = useRef(makeKey);

  makeKeyRef.current = makeKey;

  const [filters, setFilters] = useState<TFilters | EmptyFilters>(() => defaultsRef.current);
  const [page, setPageState] = useState<number>(defaultPage);
  const [pageSize, setPageSizeState] = useState<number>(defaultPageSize);

  const offset = (page - 1) * pageSize;

  const paramsKey = makeKeyRef.current(filters);
  const prevKeyRef = useRef<string>(paramsKey);

  useEffect(() => {
    if (!resetPageOnKeyChange) return;

    if (prevKeyRef.current !== paramsKey) {
      prevKeyRef.current = paramsKey;
      setPageState(1);
    }
  }, [paramsKey, resetPageOnKeyChange]);

  const patchFilters = (patch: Partial<TFilters | EmptyFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }) as TFilters | EmptyFilters);
  };

  const setFilter = <K extends keyof (TFilters | EmptyFilters)>(
    key: K,
    value: (TFilters | EmptyFilters)[K]
  ) => {
    setFilters((prev) => ({ ...prev, [key]: value }) as TFilters | EmptyFilters);
  };

  const resetPage = () => setPageState(1);

  const setPage = (p: number) => {
    setPageState(Math.max(1, p));
  };

  const setPageSize = (n: number) => {
    setPageSizeState(Math.max(1, n));
    setPageState(1);
  };

  const resetFilters = () => {
    setFilters(defaultsRef.current);
    setPageState(1);
  };

  const clampPageToTotal = ({ totalCount, loading }: { totalCount: number; loading?: boolean }) => {
    if (loading) return;
    if (page <= 1) return;
    if (totalCount === 0 || offset >= totalCount) {
      setPageState(1);
    }
  };

  return {
    filters,
    setFilters,
    patchFilters,
    setFilter,
    resetFilters,

    page,
    pageSize,
    offset,
    setPage,
    setPageSize,
    resetPage,

    clampPageToTotal,
  };
}
