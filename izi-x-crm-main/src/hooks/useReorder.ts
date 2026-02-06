import { generateKeyBetween } from 'fractional-indexing';

export type ItemWithSortOrder = {
  id: string;
  sortOrder: string;
};

export function sortBySortOrder<T extends ItemWithSortOrder>(items: T[]): T[] {
  return [...items].sort((a, b) => a.sortOrder.localeCompare(b.sortOrder));
}

/**
 * Computes new `sortOrder` for an item moved from `fromIndex` to `toIndex`.
 *
 * Important: indices must match the order of `items` (usually sorted by `sortOrder`).
 */
export function calculateNewSortOrder<T extends ItemWithSortOrder>(
  items: T[],
  fromIndex: number,
  toIndex: number
): { newSortOrder: string; moved: T } | null {
  if (fromIndex === toIndex) return null;

  const moved = items[fromIndex];

  if (!moved) return null;

  // Simulate the same move semantics as our DnD UIs (remove -> insert).
  const nextItems = [...items];

  nextItems.splice(fromIndex, 1);
  nextItems.splice(toIndex, 0, moved);

  const prev = nextItems[toIndex - 1] ?? null;
  const next = nextItems[toIndex + 1] ?? null;

  const newSortOrder = generateKeyBetween(prev?.sortOrder ?? null, next?.sortOrder ?? null);

  if (!newSortOrder || newSortOrder === moved.sortOrder) return null;

  return { newSortOrder, moved };
}
