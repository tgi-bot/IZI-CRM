import { useCallback } from 'react';
import type { DependencyList, ReactNode } from 'react';
import { getSelectOptionData } from './getSelectOptionData';

export function useSelectOptionRender<T extends { value?: unknown }>(
  render: (data: T) => ReactNode,
  deps: DependencyList,
  options?: { fallback?: ReactNode | ((option: unknown) => ReactNode) }
): (option: unknown) => ReactNode {
  // WHY: AntD's Select `optionRender` input shape isn't stable; centralize parsing and memoize handler.
  return useCallback(
    (option: unknown) => {
      const data = getSelectOptionData<T>(option);

      if (!data?.value) {
        const fallback = options?.fallback;

        if (typeof fallback === 'function') return fallback(option);

        return fallback ?? <span />;
      }

      return render(data);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [options?.fallback, render, ...deps]
  );
}
