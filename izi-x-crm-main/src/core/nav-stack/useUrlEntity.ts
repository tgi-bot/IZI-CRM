import { useCallback } from 'react';
import { useNavStack } from './NavStackContext';
import { EntityType } from './entityTypes';
import { entityRegistry } from '@/src/entities/registry';

/**
 * Parameters for useUrlEntity hook
 */
export interface UseUrlEntityParams {
  /**
   * Entity type to open
   */
  entityType: EntityType;
}
/**
 * Return type of useUrlEntity hook
 * Type is narrowed based on entityType parameter
 */
export type UseUrlEntityReturn<T extends EntityType = EntityType> = {
  /**
   * Function to open entity
   * Receives full entity object, TypeScript automatically checks type compatibility
   * The entity type is inferred from the entityType passed to useUrlEntity
   */
  openEntity: (entity: Parameters<(typeof entityRegistry)[T]['encodeEntity']>[0]) => void;
};
/**
 * Hook for opening entities on click
 * Provides openEntity function that can be passed directly to table components
 * NavStack automatically reads search params and opens entities on mount
 *
 * @example
 * ```tsx
 * const { openEntity } = useUrlEntity({
 *   entityType: EntityType.AUDIT_LOG,
 * });
 *
 * // openEntity always receives JSON object
 * <AuditLogTableView onAuditLogClick={(auditLog) => openEntity({ auditLogId: auditLog.id })} />
 * ```
 */
export function useUrlEntity<T extends EntityType>(
  params: UseUrlEntityParams & { entityType: T }
): UseUrlEntityReturn<T> {
  const { entityType } = params;
  const { push } = useNavStack();

  const openEntity = useCallback(
    (entity: Parameters<(typeof entityRegistry)[T]['encodeEntity']>[0]) => {
      push(entityType, entity);
    },
    [entityType, push]
  );

  return { openEntity };
}
