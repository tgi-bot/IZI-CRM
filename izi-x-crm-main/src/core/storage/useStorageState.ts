import { useCallback, useState } from 'react';
import castArray from 'lodash/castArray';
import { useStorage, type StorageKey } from './useStorage';

type StorageCandidateValue = null | undefined | '';
type StorageCandidate<T> = T | StorageCandidateValue;
type StorageCandidates<T> = StorageCandidate<T> | Array<StorageCandidate<T>>;

function firstNonEmpty<T>(candidates?: StorageCandidates<T>): T | null {
  const items = candidates === undefined ? [] : castArray(candidates);

  const found = items.find((v): v is T => v !== null && v !== undefined && v !== '');

  return found ?? null;
}

export function useStorageState<T>(
  key: StorageKey,
  candidates?: StorageCandidates<T>
): [T | null, (value: T | null) => void] {
  const storage = useStorage();

  const [value, setValue] = useState<T | null>(() => {
    const picked = firstNonEmpty<T>(candidates);

    if (picked !== null) {
      storage.set(key, picked);

      return picked;
    }

    return storage.get<T | null>(key, null);
  });

  const set = useCallback(
    (nextValue: T | null): void => {
      storage.set(key, nextValue);
      setValue(nextValue);
    },
    [key, storage]
  );

  return [value, set];
}
