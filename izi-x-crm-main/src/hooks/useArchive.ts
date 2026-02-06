import { useState } from 'react';
import { useSnackbar } from '@/src/components';

export type UseArchiveConfig<TItem> = {
  /**
   * Optional: by default tries `item.id` as string.
   * Provide for shapes without `id` (e.g. ClubPlayer uses playerId).
   */
  getId?: (item: TItem) => string;
  archive: (item: TItem) => Promise<unknown> | unknown;
  restore: (item: TItem) => Promise<unknown> | unknown;
};

export function useArchive<TItem>(config: UseArchiveConfig<TItem>) {
  const snackbar = useSnackbar();
  const [loadingItemId, setLoadingItemId] = useState<string | null>(null);

  const getId = (item: TItem): string => {
    if (config.getId) return config.getId(item);
    const maybeId = (item as { id?: unknown }).id;

    if (typeof maybeId === 'string') return maybeId;
    throw new Error('useArchive: item has no string `id`; provide config.getId');
  };

  const archive = async (item: TItem) => {
    const id = getId(item);

    setLoadingItemId(id);
    try {
      await config.archive(item);
      snackbar.success('Успешная архивация');
    } finally {
      setLoadingItemId(null);
    }
  };

  const restore = async (item: TItem) => {
    const id = getId(item);

    setLoadingItemId(id);
    try {
      await config.restore(item);
      snackbar.success('Успешное восстановление');
    } finally {
      setLoadingItemId(null);
    }
  };

  return {
    archive,
    restore,
    loadingItemId,
  };
}
