import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Loader2 } from 'lucide-react';
import type { SelectProps as AntSelectProps } from 'antd';
import type { MessageKey } from '@/src/generated/messages';
import { useDebounce } from '@/src/hooks/useDebounce';
import { handleSelectBlur } from '@/src/components';
import { Select } from '../select/Select';

const DEFAULT_SCROLL_THRESHOLD = 0.8;
const DEFAULT_DEBOUNCE_MS = 300;
const DEFAULT_MIN_SEARCH_CHARS = 2;

type LazyLoadPageArgs = { offset: number; search?: string };
type LazyLoadPageResult = { items: NonNullable<AntSelectProps['options']>; hasMore: boolean };

type BaseLazyLoadSelectProps = Omit<
  AntSelectProps,
  'getPopupContainer' | 'onPopupScroll' | 'onSearch' | 'searchValue' | 'notFoundContent'
> & {
  /**
   * Only needed when you want to clear options/search when the dropdown closes.
   * Defaults to false; pass true explicitly.
   */
  clearOnClose?: true;

  /**
   * Error handler for loadPage failures.
   */
  onError?: (error: unknown) => void;

  notFoundContent?: ReactNode;
};

type LazyLoadSelectWithRemoteData = {
  /**
   * If provided, LazyLoadSelect will manage search + pagination internally.
   * Must return options and a reliable hasMore flag.
   */
  loadPage: (args: LazyLoadPageArgs) => Promise<LazyLoadPageResult>;

  /**
   * Required for good UX: resolve a single option by value for rendering selected labels
   * when the selected value is not present in the currently loaded pages.
   */
  loadOne: (value: string) => Promise<NonNullable<AntSelectProps['options']>[number] | null>;
};

type LazyLoadSelectWithoutRemoteData = {
  loadPage?: undefined;
  loadOne?: undefined;
};

export type LazyLoadSelectProps = BaseLazyLoadSelectProps &
  (LazyLoadSelectWithRemoteData | LazyLoadSelectWithoutRemoteData);

function getOptionValue(option: unknown): string | null {
  if (typeof option !== 'object' || option === null) return null;
  if (!('value' in option)) return null;
  const value = (option as { value?: unknown }).value;

  if (value === null || value === undefined) return null;

  return String(value);
}

function mergeOptions(params: {
  loaded: NonNullable<AntSelectProps['options']>;
  resolved: NonNullable<AntSelectProps['options']>;
  staticOptions: NonNullable<AntSelectProps['options']>;
  value: AntSelectProps['value'];
  missingValueLabel: string;
}): NonNullable<AntSelectProps['options']> {
  const map = new Map<string, NonNullable<AntSelectProps['options']>[number]>();

  const push = (opt: NonNullable<AntSelectProps['options']>[number]) => {
    const v = getOptionValue(opt);

    if (!v) return;
    map.set(v, opt);
  };

  // Static options first (so loaded ones can override)
  params.staticOptions.forEach(push);
  params.loaded.forEach(push);
  params.resolved.forEach(push);

  // Ensure current value(s) exist in options for stable rendering.
  const current = params.value;
  const arr = Array.isArray(current) ? current : current ? [current] : [];

  arr.forEach((v) => {
    const s = String(v);

    if (map.has(s)) return;
    map.set(s, { value: s, label: params.missingValueLabel });
  });

  return Array.from(map.values());
}

export function LazyLoadSelect({
  loadPage,
  loadOne,
  clearOnClose,
  onError,
  notFoundContent,
  onChange,
  mode,
  optionRender,
  ...selectProps
}: LazyLoadSelectProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const [open, setOpen] = useState(false);
  const [loadedOptions, setLoadedOptions] = useState<NonNullable<AntSelectProps['options']>>([]);
  const [resolvedOptionsByValue, setResolvedOptionsByValue] = useState<
    Map<string, NonNullable<AntSelectProps['options']>[number]>
  >(() => new Map());
  const [loadingFirst, setLoadingFirst] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);

  const [searchValue, setSearchValue] = useState('');
  const debouncedSearch = useDebounce(searchValue, DEFAULT_DEBOUNCE_MS);
  const search = useMemo(() => {
    const s = debouncedSearch.trim();

    return s.length >= DEFAULT_MIN_SEARCH_CHARS ? s : undefined;
  }, [debouncedSearch]);

  const reqIdRef = useRef(0);
  const resolvingRef = useRef<Set<string>>(new Set());

  const hardReset = useCallback(() => {
    setLoadedOptions([]);
    setOffset(0);
    setHasMore(true);
  }, []);

  useEffect(() => {
    if (!loadPage || !loadOne) return;

    const current = selectProps.value;
    const selected = Array.isArray(current) ? current : current ? [current] : [];
    const selectedValues = selected.map((v) => String(v)).filter(Boolean);

    setResolvedOptionsByValue((prev) => {
      // Keep only selected values to avoid unbounded growth.
      const next = new Map<string, NonNullable<AntSelectProps['options']>[number]>();

      selectedValues.forEach((v) => {
        const existing = prev.get(v);

        if (existing) {
          next.set(v, existing);
        }
      });

      // If trimming doesn't change the map content, return prev to avoid re-render loops.
      let returnPrev = false;

      if (prev.size === next.size) {
        returnPrev = true;
        for (const [k, v] of next) {
          if (prev.get(k) !== v) {
            returnPrev = false;
            break;
          }
        }
      }

      return returnPrev ? prev : next;
    });

    const known = new Set<string>();

    (selectProps.options ?? []).forEach((o) => {
      const v = getOptionValue(o);

      if (v) known.add(v);
    });
    loadedOptions.forEach((o) => {
      const v = getOptionValue(o);

      if (v) known.add(v);
    });
    resolvedOptionsByValue.forEach((_o, v) => known.add(v));

    const missing = selectedValues.filter((v) => !known.has(v) && !resolvingRef.current.has(v));

    if (missing.length === 0) return;

    missing.forEach((v) => resolvingRef.current.add(v));

    void Promise.all(
      missing.map(async (v) => {
        try {
          const opt = await loadOne(v);

          return opt ? { value: v, opt } : null;
        } catch {
          return null;
        } finally {
          resolvingRef.current.delete(v);
        }
      })
    ).then((results) => {
      const found = results.filter(Boolean) as Array<{
        value: string;
        opt: NonNullable<AntSelectProps['options']>[number];
      }>;

      if (found.length === 0) return;

      setResolvedOptionsByValue((prev) => {
        const next = new Map(prev);

        found.forEach(({ value, opt }) => next.set(value, opt));

        return next;
      });
    });
  }, [
    loadPage,
    loadOne,
    selectProps.value,
    selectProps.options,
    loadedOptions,
    resolvedOptionsByValue,
  ]);

  const loadFirstPage = useCallback(() => {
    if (!loadPage) return;
    if (!open) return;

    const myReqId = ++reqIdRef.current;

    setLoadingFirst(true);
    setLoadingMore(false);
    hardReset();

    void loadPage({ offset: 0, search })
      .then((res) => {
        if (reqIdRef.current !== myReqId) return;
        setLoadedOptions(res.items);
        setOffset(res.items.length);
        setHasMore(res.hasMore);
      })
      .catch((err) => {
        if (reqIdRef.current !== myReqId) return;
        setHasMore(false);
        onError?.(err);
      })
      .finally(() => {
        if (reqIdRef.current !== myReqId) return;
        setLoadingFirst(false);
      });
  }, [loadPage, open, search, hardReset, onError]);

  useEffect(() => {
    if (!loadPage) return;
    if (!open) return;
    loadFirstPage();
  }, [loadPage, open, search, loadFirstPage]);

  useEffect(() => {
    if (open) return;

    reqIdRef.current++;
    setLoadingFirst(false);
    setLoadingMore(false);

    if (clearOnClose) {
      hardReset();
      setSearchValue('');
    }
  }, [open, clearOnClose, hardReset]);

  const loadMore = useCallback(async () => {
    if (!loadPage) return;
    if (!open || loadingFirst || loadingMore || !hasMore) return;

    const myReqId = ++reqIdRef.current;

    setLoadingMore(true);

    try {
      const res = await loadPage({ offset, search });

      if (reqIdRef.current !== myReqId) return;

      setLoadedOptions((prev) => [...prev, ...res.items]);
      setOffset((prev) => prev + res.items.length);
      setHasMore(res.hasMore);
    } catch (err) {
      if (reqIdRef.current !== myReqId) return;
      setHasMore(false);
      onError?.(err);
    } finally {
      if (reqIdRef.current === myReqId) setLoadingMore(false);
    }
  }, [loadPage, open, loadingFirst, loadingMore, hasMore, offset, search, onError]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      handleSelectBlur(open);
      if (open && loadPage) {
        // Policy: reset search on open.
        setSearchValue('');
      }

      setOpen(open);
    },
    [loadPage]
  );

  const handleChange = useCallback(
    (value: unknown, option: unknown) => {
      onChange?.(value, option);

      if (mode === 'multiple' && loadPage) {
        setSearchValue('');
      }
    },
    [onChange, mode, loadPage]
  );

  const mergedOptions = useMemo(() => {
    const staticOptions = selectProps.options ?? [];

    return loadPage
      ? mergeOptions({
          loaded: loadedOptions,
          resolved: Array.from(resolvedOptionsByValue.values()),
          staticOptions,
          value: selectProps.value,
          missingValueLabel: loadOne ? t('common.loading') : '',
        })
      : staticOptions;
  }, [
    loadPage,
    loadOne,
    loadedOptions,
    resolvedOptionsByValue,
    selectProps.options,
    selectProps.value,
    t,
  ]);

  const showSearch = loadPage
    ? {
        onSearch: setSearchValue,
        searchValue,
        filterOption: false,
      }
    : selectProps.showSearch;

  return (
    <Select
      {...selectProps}
      mode={mode}
      onChange={handleChange}
      optionRender={optionRender}
      onOpenChange={handleOpenChange}
      options={mergedOptions}
      loading={loadPage ? loadingFirst || loadingMore : selectProps.loading}
      notFoundContent={
        loadPage && (loadingFirst || loadingMore) ? (
          <div className="py-4 flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('common.loading')}
          </div>
        ) : (
          notFoundContent
        )
      }
      showSearch={showSearch}
      onPopupScroll={
        loadPage
          ? (e) => {
              const el = e.currentTarget;

              if (el.scrollTop + el.clientHeight < el.scrollHeight * DEFAULT_SCROLL_THRESHOLD) {
                return;
              }

              void loadMore();
            }
          : undefined
      }
    />
  );
}
