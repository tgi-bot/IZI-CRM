import { useEffect } from 'react';
import { useStorage, useStorageState } from '@/src/core';

const STORAGE_KEY = 'showPrototypes';
const HOTKEY_SEQUENCE = ['i', 'z', 'i'] as const;

let activeSubscribers = 0;
let currentIndex = 0;
let resetTimer: number | null = null;

function resetProgress() {
  currentIndex = 0;
  if (resetTimer !== null) {
    window.clearTimeout(resetTimer);
    resetTimer = null;
  }
}

export function useShowPrototypes(): [boolean, (next: boolean) => void] {
  const storage = useStorage();

  // Default is false on init (if nothing stored).
  const [showPrototypes, setShowPrototypes] = useStorageState<boolean>(
    STORAGE_KEY,
    storage.get(STORAGE_KEY, false)
  );

  useEffect(() => {
    activeSubscribers += 1;

    if (activeSubscribers !== 1) {
      return () => {
        activeSubscribers -= 1;
      };
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.ctrlKey) return;

      const target = e.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable === true;

      if (isEditable) return;

      const key = e.key.toLowerCase();
      const expected = HOTKEY_SEQUENCE[currentIndex];

      if (key === expected) {
        currentIndex += 1;

        if (resetTimer !== null) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(resetProgress, 1000);

        if (currentIndex >= HOTKEY_SEQUENCE.length) {
          resetProgress();
          setShowPrototypes(true);
        }

        return;
      }

      // Restart sequence if user presses first key.
      if (key === HOTKEY_SEQUENCE[0]) {
        currentIndex = 1;
        if (resetTimer !== null) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(resetProgress, 1000);

        return;
      }

      resetProgress();
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      activeSubscribers -= 1;

      if (activeSubscribers === 0) {
        window.removeEventListener('keydown', onKeyDown);
        resetProgress();
      }
    };
  }, [setShowPrototypes]);

  return [showPrototypes, setShowPrototypes];
}
