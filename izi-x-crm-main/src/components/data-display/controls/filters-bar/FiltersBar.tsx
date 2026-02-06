import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { FC } from 'react';
import { Input, Popover } from 'antd';
import { Button } from '@/src/components';
import { X } from 'lucide-react';
import { cn } from '@/src/components';
import { useIntl } from 'react-intl';
import { useDebounce } from '@/src/hooks/useDebounce';
import type { FiltersBarConfig, FiltersBarItem } from './FiltersBar.types';

type FilterItemWithKey = FiltersBarItem & { key: string };

interface FilterItemProps {
  filter: FilterItemWithKey;
}

const FilterItem: FC<FilterItemProps> = ({ filter }) => {
  const style = useMemo(() => {
    if (filter.width === 'auto') {
      return undefined;
    }

    const width = filter.width ?? 200;

    return { width: `${width}px`, minWidth: `${width}px` };
  }, [filter.width]);

  return (
    <div className={cn('shrink-0', filter.className)} style={style}>
      {filter.label && <div className="text-xs text-muted-foreground mb-1.5">{filter.label}</div>}
      {filter.element}
    </div>
  );
};

export const FiltersBar: FC<FiltersBarConfig> = (config) => {
  const intl = useIntl();
  const [visibleCount, setVisibleCount] = useState<number | null>(null);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const defaultDebounceMs = config.debounceMs ?? 300;
  const searchDebounceMs = config.search?.debounceMs ?? defaultDebounceMs;

  const [searchInputValue, setSearchInputValue] = useState(config.search?.value ?? '');
  const debouncedSearchValue = useDebounce(searchInputValue, searchDebounceMs);

  useEffect(() => {
    if (config.search && debouncedSearchValue !== config.search.value) {
      config.search.onChange(debouncedSearchValue);
    }
  }, [debouncedSearchValue]);

  useEffect(() => {
    if (config.search && config.search.value !== searchInputValue) {
      setSearchInputValue(config.search.value);
    }
  }, [config.search?.value]);

  const filtersWithKeys = useMemo((): FilterItemWithKey[] => {
    return config.filters.map((filter, index) => ({
      ...filter,
      key: filter.key ?? String(index),
    }));
  }, [config.filters]);

  const visibleFilters = useMemo(() => {
    if (visibleCount === null) {
      return filtersWithKeys;
    }

    return filtersWithKeys.slice(0, visibleCount);
  }, [filtersWithKeys, visibleCount]);

  const overflowFilters = useMemo(() => {
    if (visibleCount === null) {
      return [];
    }

    return filtersWithKeys.slice(visibleCount);
  }, [filtersWithKeys, visibleCount]);

  const activeOverflowCount = useMemo(() => {
    return overflowFilters.filter((f) => Boolean(f.isActive)).length;
  }, [overflowFilters]);

  const hasActiveFilters = useMemo(() => {
    return filtersWithKeys.some((f) => Boolean(f.isActive));
  }, [filtersWithKeys]);

  useLayoutEffect(() => {
    if (!containerRef.current || config.filters.length === 0) {
      return;
    }

    const container = containerRef.current;

    const checkOverflow = () => {
      const parentContainer = container.parentElement;

      if (!parentContainer) {
        return;
      }

      const parentWidth = parentContainer.offsetWidth;

      if (parentWidth === 0) {
        return;
      }

      const GAP = 10;

      const searchContainer = parentContainer.querySelector('.search-container') as HTMLElement;
      const searchWidth = config.search?.width
        ? config.search.width + 16
        : searchContainer
          ? searchContainer.offsetWidth + 16
          : 0;

      const resetButtonElement = container.querySelector('.reset-button') as HTMLElement;
      const hasActiveFiltersNow = filtersWithKeys.some((f) => Boolean(f.isActive));
      const resetButtonWidth =
        hasActiveFiltersNow && resetButtonElement ? resetButtonElement.offsetWidth + GAP : 0;

      const moreButtonElement = container.querySelector('.more-button') as HTMLElement;
      const moreButtonWidth = moreButtonElement ? moreButtonElement.offsetWidth + GAP : 90 + GAP;

      const filterElements = Array.from(container.children).filter((child) => {
        const el = child as HTMLElement;

        if (el.querySelector('.more-button') || el.querySelector('.reset-button')) {
          return false;
        }

        return true;
      }) as HTMLElement[];

      const getFilterWidth = (filter: FilterItemWithKey, index: number): number => {
        if (filter.width && filter.width !== 'auto' && typeof filter.width === 'number') {
          return filter.width;
        }

        const filterElement = filterElements[index];

        if (filterElement) {
          const rect = filterElement.getBoundingClientRect();

          if (rect.width > 0) {
            return rect.width;
          }
        }

        return 200;
      };

      let totalWidthUsed = searchWidth + resetButtonWidth;
      let fittedCount = 0;

      for (let i = 0; i < filtersWithKeys.length; i++) {
        const filterWidth = getFilterWidth(filtersWithKeys[i], i);
        const filterGap = fittedCount > 0 ? GAP : 0;
        const nextWidth = filterWidth + filterGap;
        const widthWithMoreButton = totalWidthUsed + nextWidth + moreButtonWidth;

        if (widthWithMoreButton <= parentWidth) {
          totalWidthUsed += nextWidth;
          fittedCount = i + 1;
        } else {
          break;
        }
      }

      if (fittedCount !== visibleCount) {
        setVisibleCount(fittedCount);
      }
    };

    const observer = new ResizeObserver(() => {
      checkOverflow();
    });

    observer.observe(container);
    if (container.parentElement) {
      observer.observe(container.parentElement);
    }

    const handleWindowResize = () => {
      checkOverflow();
    };

    window.addEventListener('resize', handleWindowResize);

    checkOverflow();

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleWindowResize);
    };
  }, [filtersWithKeys, config.search?.width]);

  const searchWidth = config.search?.width ?? 320;

  const searchElement = config.search && (
    <div
      className="shrink-0 search-container"
      style={{ width: `${searchWidth}px`, minWidth: `${searchWidth}px` }}
    >
      <Input.Search
        value={searchInputValue}
        onChange={(e) => setSearchInputValue(e.target.value)}
        onSearch={(value) => {
          setSearchInputValue(value);
          config.search.onChange(value);
        }}
        placeholder={config.search.placeholder || intl.formatMessage({ id: 'formFields.search' })}
        allowClear
        style={{ width: '100%' }}
      />
    </div>
  );

  const filtersElement = (
    <div className="flex flex-wrap items-end gap-2.5 min-w-0 flex-1 relative" ref={containerRef}>
      {visibleFilters.map((filter) => (
        <FilterItem key={filter.key} filter={filter} />
      ))}

      <div className="flex items-center gap-2 flex-shrink-0">
        {overflowFilters.length > 0 && (
          <Popover
            content={
              <div className="w-full p-4">
                <div className="space-y-4">
                  {overflowFilters.map((filter) => (
                    <FilterItem key={filter.key} filter={filter} />
                  ))}
                </div>
              </div>
            }
            trigger="click"
            open={isMoreOpen}
            onOpenChange={setIsMoreOpen}
            placement="bottomRight"
          >
            <Button
              variant="outline"
              className={cn(
                'h-10 px-3 more-button',
                (isMoreOpen || activeOverflowCount > 0) && 'bg-accent border-primary text-primary'
              )}
            >
              <span>{intl.formatMessage({ id: 'dataTable.actions.more' })}</span>
              {activeOverflowCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-blue-500 text-white text-[10px] rounded-md font-black">
                  +{activeOverflowCount}
                </span>
              )}
            </Button>
          </Popover>
        )}
        {hasActiveFilters && config.onReset && (
          <Button
            variant="outline"
            size="icon"
            onClick={config.onReset}
            title={intl.formatMessage({ id: 'headerFilters.resetFilters' })}
            className="h-10 w-10 border-dashed shrink-0 reset-button"
          >
            <X size={16} />
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4',
        config.className
      )}
    >
      <div
        className={cn(
          'flex items-end gap-4 flex-1 w-full min-w-0',
          config.variant === 'reversed' && 'flex-row-reverse justify-between'
        )}
      >
        {searchElement}
        {filtersElement}
      </div>
      {config.actions && (
        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          {config.actions}
        </div>
      )}
    </div>
  );
};
