import type { entityRegistry } from '@/src/entities';
import type { EntityType } from './entityTypes';

type WithClubId<T> = T & { clubId?: string };

/**
 * Navigation Entry
 * Represents a single entity in the navigation stack
 * id is a JSON object with ID fields (result of encodeEntity)
 */
export interface NavigationEntry<T extends EntityType = EntityType> {
  type: T;
  id: WithClubId<ReturnType<(typeof entityRegistry)[T]['encodeEntity']>>; // JSON object with ID (e.g., { playerTariffId: "pt-30", clubId?: "..." })
}
/**
 * Union type for all possible NavigationEntry types
 * Used when the exact entity type is not known at compile time
 */
export type NavigationEntryUnion = {
  [K in EntityType]: NavigationEntry<K>;
}[EntityType];
